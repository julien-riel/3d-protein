#!/usr/bin/env node
// Rendu d'une vidéo muette à partir d'un montage JSON (voir tools/video/README.md) :
//   node tools/video/render.mjs montage.json [--out video/out/x.mp4] [--base http://localhost:5173] [--jobs 3]
//        [--force] [--only id1,id2] [--png] [--crf 16] [--preset medium] [--allow-software] [--res 1080|1440|2160]
// --res 2160 : même page CSS à l'échelle 3 (16:9 → 3840 × 2160 ; 9:16 → 2160 × 3840), segments dans leur propre dossier.
// Chaque segment est rendu dans son propre fichier (reprise : un segment déjà rendu, de même empreinte, n'est pas
// refait), puis les segments sont mis bout à bout sans réencodage.
import { createHash } from 'node:crypto';
import { existsSync, linkSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, formatAt, openCapture, parseArgs, planMontage, readJson, run, spawnEncoder } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const file = args._[0];
if (!file) {
  console.error('usage : node tools/video/render.mjs montage.json [--out x.mp4] [--jobs N] [--force] [--only ids] [--png]');
  process.exit(2);
}
const montage = readJson(file);
const format = montage.format ?? 'wide', lang = montage.lang ?? 'fr';
const res = Number(args.res ?? 1080);
const F = formatAt(format, res);
const name = basename(file).replace(/\.json$/, '');
const out = resolve(args.out ?? join(ROOT, 'video/out', `${name}.mp4`));
const work = resolve(args.work ?? join(ROOT, 'video/out/segments', `${name}-${format}-${lang}${res === 1080 ? '' : `-${res}p`}`));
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
const mode = { burn: !!montage.mode?.burn };

// Titres de chapitre : posés là où aucune étiquette 3D n'est dessous (bas à gauche, en haut, bas à droite), sinon
// retirés. Instants de la piste échantillonnés toutes les 0,5 s sur la durée du titre ; résultat mis en cache.
async function placeTitles() {
  const want = overlays.map((o, i) => ({ o, i })).filter(({ o }) => o.type === 'chapter' && !o.pos);
  if (!want.length) return;
  const cacheFile = join(work, 'titles.json');
  const cache = existsSync(cacheFile) ? readJson(cacheFile) : {};
  const frames = plan.segments.flatMap((s) => s.frames);
  const jobsTodo = want.map(({ o, i }) => {
    const times = frames.filter((f) => f.video >= o.start && f.video < o.end).filter((_, k) => k % Math.round(plan.fps / 2) === 0).map((f) => f.track);
    const key = createHash('sha1').update(JSON.stringify({ src, format, lang, mode, o, times, list: overlays })).digest('hex');
    return { o, i, times, key };
  });
  const missing = jobsTodo.filter((j) => !(j.key in cache));
  if (missing.length) {
    const cap = await openCapture({ base: args.base, format, lang, allowSoftware: !!args['allow-software'], res });
    try {
      await cap.page.evaluate(([m, list]) => { window.__capture.setMode(m); window.__capture.setOverlays(list); }, [mode, overlays]);
      for (const j of missing) cache[j.key] = await cap.page.evaluate(([i, times]) => window.__capture.placeTitle(i, times), [j.i, j.times]);
    } finally { await cap.close(); }
    writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
  }
  for (const j of jobsTodo) {
    const pos = cache[j.key];
    if (pos) overlays[j.i] = { ...j.o, pos };
    else { overlays[j.i] = { ...j.o, omit: true }; console.warn(`titre « ${j.o.text ?? j.o.chapter} » (${j.o.start.toFixed(1)} s) retiré : une étiquette 3D est dessous partout`); }
  }
  for (const j of jobsTodo) if (j.o.pos == null && overlays[j.i].pos && overlays[j.i].pos !== 'bottom-left') console.log(`titre « ${j.o.text ?? j.o.chapter} » : ${overlays[j.i].pos}`);
  overlays.splice(0, overlays.length, ...overlays.filter((o) => !o.omit));
}
await placeTitles();

// reprise par empreinte : chaque segment rendu a aussi un lien by-sig/<empreinte>.mp4 ; un segment dont seul le rang
// a changé (morceau ajouté avant lui) est repris sans être refait. Un fichier remplacé est d'abord délié (le lien
// garde l'ancien contenu).
const bySig = join(work, 'by-sig');
mkdirSync(bySig, { recursive: true });
const relink = (from, to) => { if (existsSync(to)) unlinkSync(to); linkSync(from, to); };
for (const f of readdirSync(work).filter((x) => /^\d{3}-.*\.json$/.test(x))) {
  const j = readJson(join(work, f)), mp4 = join(work, f.replace(/\.json$/, '.mp4'));
  if (j.sig && existsSync(mp4) && !existsSync(join(bySig, `${j.sig}.mp4`))) linkSync(mp4, join(bySig, `${j.sig}.mp4`));
}
const tasks = plan.segments.map((s) => {
  const ov = overlays.filter((o) => o.start < s.end && o.end > s.start);
  // résolution dans l'empreinte hors 1080p seulement (les segments déjà rendus en 1080p restent valides)
  const sig = createHash('sha1').update(JSON.stringify({ v: 3, src, spec: s.spec, start: s.start, fps: plan.fps, format, lang, mode, ov, png, crf, preset, ...(res === 1080 ? {} : { res }) })).digest('hex');
  const stem = join(work, `${String(s.index + 1).padStart(3, '0')}-${s.id.replace(/[^\w.-]+/g, '_')}`);
  let done = existsSync(`${stem}.mp4`) && existsSync(`${stem}.json`) && readJson(`${stem}.json`).sig === sig;
  if (!done && existsSync(join(bySig, `${sig}.mp4`))) {
    relink(join(bySig, `${sig}.mp4`), `${stem}.mp4`);
    if (existsSync(`${stem}.json`)) unlinkSync(`${stem}.json`);
    writeFileSync(`${stem}.json`, JSON.stringify({ sig, id: s.id, frames: s.frames.length, start: s.start, end: s.end }, null, 2));
    done = true;
  }
  // à faire : segment absent ou périmé ; --only id… : ces segments refaits ; --force : tous refaits
  return { s, sig, stem, todo: !done || (only ? only.has(s.id) : !!args.force) };
});
// fichiers de segments d'un montage précédent qui ne servent plus : retirés
const keep = new Set(tasks.flatMap((t) => [`${t.stem}.mp4`, `${t.stem}.json`]));
for (const f of readdirSync(work)) if (/^\d{3}-.*\.(mp4|json)$/.test(f) && !keep.has(join(work, f))) unlinkSync(join(work, f));

const todo = tasks.filter((t) => t.todo);
const totalFrames = todo.reduce((n, t) => n + t.s.frames.length, 0);
console.log(`montage ${name} : ${format} ${lang} ${F.out.join('×')}, ${plan.segments.length} segments, ${plan.duration.toFixed(2)} s de vidéo, ${plan.fps} i/s`);
console.log(`à rendre : ${todo.length} segment(s), ${totalFrames} images ; déjà faits : ${tasks.length - todo.length}`);

let rendered = 0;
const t0 = Date.now();
if (todo.length) {
  const queue = [...todo];
  const workers = [];
  let info = null;
  for (let w = 0; w < Math.min(jobs, todo.length); w++) {
    workers.push((async () => {
      const cap = await openCapture({ base: args.base, format, lang, allowSoftware: !!args['allow-software'], res });
      if (!info) { info = cap.info; console.log(`WebGL : ${info.renderer} ; page ${info.size.width}×${info.size.height} × ${info.size.dpr} (rendu 3D × ${info.size.renderDpr}) → ${F.out.join('×')}`); }
      await cap.page.evaluate(([m, list]) => { window.__capture.setMode(m); window.__capture.setOverlays(list); }, [mode, overlays]);
      try {
        for (let task = queue.shift(); task; task = queue.shift()) {
          const enc = spawnEncoder(`${task.stem}.tmp.mp4`, {
            fps: plan.fps, size: F.out, crf, preset,
            input: ['-f', 'image2pipe', '-c:v', png ? 'png' : 'mjpeg', '-framerate', String(plan.fps), '-i', '-'],
            inMatrix: png ? null : 'bt601',
          });
          for (const fr of task.s.frames) {
            const pose = fr.zoom != null || fr.fx ? { zoom: fr.zoom ?? 1, focus: fr.focus ?? null, dx: fr.dx ?? 0, dy: fr.dy ?? 0, rot: fr.rot ?? 0, fx: fr.fx ?? null } : null;
            await enc.write(await cap.shot(fr.track, fr.video, { png, pose }));
            rendered++;
          }
          await enc.end();
          for (const x of [`${task.stem}.mp4`, `${task.stem}.json`]) if (existsSync(x)) unlinkSync(x);
          await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', `${task.stem}.tmp.mp4`, '-c', 'copy', '-movflags', '+faststart', `${task.stem}.mp4`]);
          unlinkSync(`${task.stem}.tmp.mp4`);
          relink(`${task.stem}.mp4`, join(bySig, `${task.sig}.mp4`));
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
