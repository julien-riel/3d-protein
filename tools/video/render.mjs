#!/usr/bin/env node
// Rendu d'une vidéo muette à partir d'un montage JSON (voir tools/video/README.md) :
//   node tools/video/render.mjs montage.json [--out video/out/x.mp4] [--base http://localhost:5173] [--jobs 3]
//        [--force] [--only id1,id2] [--png] [--crf 16] [--preset medium] [--allow-software]
// Chaque segment est rendu dans son propre fichier (reprise : un segment déjà rendu, de même empreinte, n'est pas
// refait), puis les segments sont mis bout à bout sans réencodage.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, FORMATS, openCapture, parseArgs, planMontage, readJson, run, spawnEncoder } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const file = args._[0];
if (!file) {
  console.error('usage : node tools/video/render.mjs montage.json [--out x.mp4] [--jobs N] [--force] [--only ids] [--png]');
  process.exit(2);
}
const montage = readJson(file);
const format = montage.format ?? 'wide', lang = montage.lang ?? 'fr';
const F = FORMATS[format];
if (!F) throw new Error(`format inconnu : ${format}`);
const name = basename(file).replace(/\.json$/, '');
const out = resolve(args.out ?? join(ROOT, 'video/out', `${name}.mp4`));
const work = resolve(args.work ?? join(ROOT, 'video/out/segments', `${name}-${format}-${lang}`));
mkdirSync(work, { recursive: true });
mkdirSync(dirname(out), { recursive: true });
const plan = planMontage(montage);
const png = !!args.png;
const crf = Number(args.crf ?? 16), preset = args.preset ?? 'medium';
const jobs = Math.max(1, Number(args.jobs ?? 3));
const only = args.only ? new Set(String(args.only).split(',')) : null;

// empreinte du code de la page (src/, index.html) : une retouche du site invalide les segments déjà rendus
function sourceHash() {
  const h = createHash('sha1');
  const walk = (d) => {
    for (const f of readdirSync(d).sort()) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p); else h.update(p).update(readFileSync(p));
    }
  };
  walk(join(ROOT, 'src'));
  h.update(readFileSync(join(ROOT, 'index.html')));
  return h.digest('hex');
}
const src = sourceHash();
// incrustations : celles du montage (temps vidéo) ; adresse du dépôt du montage par défaut pour le carton de fin
const overlays = (montage.overlays ?? []).map((o) => (o.type === 'end' && !o.repo && montage.repo ? { ...o, repo: montage.repo } : o));

const tasks = plan.segments.map((s) => {
  const ov = overlays.filter((o) => o.start < s.end && o.end > s.start);
  const sig = createHash('sha1').update(JSON.stringify({ v: 1, src, spec: s.spec, start: s.start, fps: plan.fps, format, lang, ov, png, crf, preset })).digest('hex');
  const stem = join(work, `${String(s.index + 1).padStart(3, '0')}-${s.id.replace(/[^\w.-]+/g, '_')}`);
  const done = existsSync(`${stem}.mp4`) && existsSync(`${stem}.json`) && readJson(`${stem}.json`).sig === sig;
  // à faire : segment absent ou périmé ; --only id… : ces segments refaits ; --force : tous refaits
  return { s, sig, stem, todo: !done || (only ? only.has(s.id) : !!args.force) };
});
// fichiers de segments d'un montage précédent qui ne servent plus : retirés
const keep = new Set(tasks.flatMap((t) => [`${t.stem}.mp4`, `${t.stem}.json`]));
for (const f of readdirSync(work)) if (/^\d{3}-.*\.(mp4|json)$/.test(f) && !keep.has(join(work, f))) unlinkSync(join(work, f));

const todo = tasks.filter((t) => t.todo);
const totalFrames = todo.reduce((n, t) => n + t.s.frames.length, 0);
console.log(`montage ${name} : ${format} ${lang}, ${plan.segments.length} segments, ${plan.duration.toFixed(2)} s de vidéo, ${plan.fps} i/s`);
console.log(`à rendre : ${todo.length} segment(s), ${totalFrames} images ; déjà faits : ${tasks.length - todo.length}`);

let rendered = 0;
const t0 = Date.now();
if (todo.length) {
  const queue = [...todo];
  const workers = [];
  let info = null;
  for (let w = 0; w < Math.min(jobs, todo.length); w++) {
    workers.push((async () => {
      const cap = await openCapture({ base: args.base, format, lang, allowSoftware: !!args['allow-software'] });
      if (!info) { info = cap.info; console.log(`WebGL : ${info.renderer} ; page ${info.size.width}×${info.size.height} × ${info.size.dpr}`); }
      await cap.page.evaluate((list) => window.__capture.setOverlays(list), overlays);
      try {
        for (let task = queue.shift(); task; task = queue.shift()) {
          const enc = spawnEncoder(`${task.stem}.tmp.mp4`, {
            fps: plan.fps, size: F.out, crf, preset,
            input: ['-f', 'image2pipe', '-c:v', png ? 'png' : 'mjpeg', '-framerate', String(plan.fps), '-i', '-'],
            inMatrix: png ? null : 'bt601',
          });
          for (const fr of task.s.frames) {
            await enc.write(await cap.shot(fr.track, fr.video, { png }));
            rendered++;
          }
          await enc.end();
          await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', `${task.stem}.tmp.mp4`, '-c', 'copy', '-movflags', '+faststart', `${task.stem}.mp4`]);
          unlinkSync(`${task.stem}.tmp.mp4`);
          writeFileSync(`${task.stem}.json`, JSON.stringify({ sig: task.sig, id: task.s.id, frames: task.s.frames.length, start: task.s.start, end: task.s.end }, null, 2));
          const el = (Date.now() - t0) / 1000;
          console.log(`  ${task.s.id} : ${task.s.frames.length} images — ${rendered}/${totalFrames} en ${el.toFixed(1)} s (${(rendered / el).toFixed(2)} i/s)`);
        }
        if (cap.problems.length) console.warn(`console de la page :\n  ${cap.problems.join('\n  ')}`);
      } finally {
        await cap.close();
      }
    })());
  }
  await Promise.all(workers);
}

// assemblage
const list = join(work, 'concat.txt');
writeFileSync(list, tasks.map((t) => `file '${t.stem}.mp4'`).join('\n') + '\n');
await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
const el = (Date.now() - t0) / 1000;
console.log(`vidéo : ${out}`);
if (rendered) {
  const rate = rendered / el;
  console.log(`débit : ${rate.toFixed(2)} images/s (${rendered} images en ${el.toFixed(1)} s, ${jobs} page(s)) ; ` +
    `rendu complet de 9 min (${9 * 60 * plan.fps} images) ≈ ${((9 * 60 * plan.fps) / rate / 60).toFixed(0)} min`);
}
