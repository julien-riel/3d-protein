#!/usr/bin/env node
// Miniature YouTube (1280×720) ou couverture de short (1080×1920) tirée d'un instant de la piste : scène seule (ni
// étiquettes, ni bandeau, ni échelle), cadrage recadrable, 2 à 4 mots très gras à gauche, contour sombre.
//
//   node tools/video/thumb.mjs --t 262 --text "L'USINE À INSULINE" [--lang fr] [--format wide|tall]
//        [--zoom 1.3] [--dx -0.14] [--dy 0] [--focus rôle] [--variant a|b] [--name usine-fr] [--base …]
//
// Texte : coupé en lignes équilibrées (ou aux « | » donnés) ; variante a : dernière ligne en couleur d'accent ;
// b : lignes en jaune de mise au point, la première en blanc ; w : blanc ; y : jaune. dx < 0 pousse le sujet vers la
// droite (place du texte). --out : dossier de sortie. --text-pos low (9:16) : texte en bas, au-dessus de la réserve.
// Sorties (video/out/thumbs/) : <nom>.png (< 2 Mo), <nom>.jpg, <nom>-160.png (aperçu à 160 px de large : lisible ?).
import { mkdirSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, openCapture, parseArgs, run } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
if (args.t == null || !args.text) {
  console.error('usage : node tools/video/thumb.mjs --t 262 --text "L\'USINE À INSULINE" [--lang fr] [--format wide|tall] [--zoom z] [--dx x] [--dy y] [--focus rôle] [--variant a|b]');
  process.exit(2);
}
const format = args.format === 'tall' ? 'tall' : 'wide';
const lang = args.lang === 'en' ? 'en' : 'fr';
const size = format === 'tall' ? [1080, 1920] : [1280, 720];
const num = (k, d) => (args[k] != null && args[k] !== true ? Number(args[k]) : d);
const pose = { zoom: num('zoom', 1.25), dx: num('dx', format === 'tall' ? 0 : -0.14), dy: num('dy', format === 'tall' ? -0.08 : 0), focus: args.focus ?? null };
const variant = ['a', 'b', 'w', 'y'].includes(args.variant) ? args.variant : 'a';
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const name = args.name ?? `${slug(String(args.text))}-${format}-${variant}`;
const outDir = resolve(args.out ?? join(ROOT, 'video/out/thumbs'));
mkdirSync(outDir, { recursive: true });

// lignes : « | » explicites, sinon 2 lignes (3 pour 4 mots longs) de longueurs voisines
function lines(text) {
  if (text.includes('|')) return text.split('|').map((x) => x.trim()).filter(Boolean);
  const w = text.trim().split(/\s+/);
  if (w.length <= 1) return w;
  const n = w.length >= 4 && text.length > 18 ? 3 : 2;
  let best = null;
  const cut = (from, k) => {
    if (k === 1) return [[w.slice(from).join(' ')]];
    const out = [];
    for (let i = from + 1; i <= w.length - k + 1; i++) for (const rest of cut(i, k - 1)) out.push([w.slice(from, i).join(' '), ...rest]);
    return out;
  };
  // mot court isolé (« À », « THE ») : jamais seul en fin de ligne
  for (const c of cut(0, n)) {
    const score = Math.max(...c.map((l) => l.length)) + (c.some((l, i) => i < c.length - 1 && /\s\S{1,2}$/.test(l)) ? 4 : 0);
    if (!best || score < best.score) best = { score, c };
  }
  return best.c;
}
const L = lines(String(args.text));

const cap = await openCapture({ base: args.base, format, lang });
try {
  await cap.page.evaluate(([l, v, pos]) => {
    window.__capture.setMode({ thumb: true });
    window.__capture.setOverlays([{ type: 'thumb', lines: l, variant: v, pos, start: -1, end: 1e9, fadeIn: 0, fadeOut: 0 }]);
  }, [L, variant, args['text-pos'] === 'low' ? 'low' : 'top']);
  const t = Number(args.t);
  const png = await cap.shot(t, 0, { png: true, pose });
  const raw = join(outDir, `${name}.raw.png`);
  writeFileSync(raw, png);
  if (cap.problems.length) console.warn(`console de la page :\n  ${cap.problems.join('\n  ')}`);

  const [w, h] = size;
  const scale = `scale=${w}:${h}:flags=lanczos`;
  const out = join(outDir, `${name}.png`);
  await run(FFMPEG, ['-v', 'error', '-y', '-i', raw, '-vf', scale, '-compression_level', '9', out]);
  // > 2 Mo (grain du film) : palette de 256 couleurs, tramage léger
  if (statSync(out).size > 2e6) {
    await run(FFMPEG, ['-v', 'error', '-y', '-i', raw, '-filter_complex', `${scale},split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a`, out]);
  }
  await run(FFMPEG, ['-v', 'error', '-y', '-i', raw, '-vf', scale, '-q:v', '2', join(outDir, `${name}.jpg`)]);
  await run(FFMPEG, ['-v', 'error', '-y', '-i', raw, '-vf', 'scale=160:-1:flags=lanczos', join(outDir, `${name}-160.png`)]);
  rmSync(raw);
  const kb = (f) => `${(statSync(f).size / 1024).toFixed(0)} Ko`;
  console.log(`${out} (${w}×${h}, ${kb(out)}) ; ${join(outDir, `${name}.jpg`)} (${kb(join(outDir, `${name}.jpg`))}) ; aperçu ${join(outDir, `${name}-160.png`)}`);
  console.log(`texte : ${L.join(' / ')} ; instant ${t} s ; cadrage zoom ${pose.zoom}, dx ${pose.dx}, dy ${pose.dy}${pose.focus ? `, sur ${pose.focus}` : ''}`);
} finally {
  await cap.close();
}
