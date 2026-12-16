#!/usr/bin/env node
// Effets sonores discrets aux interactions moléculaires, calculés (aucun fichier téléchargé) et posés sur le montage :
//   arrimage d'un ARNt au site A et liaison peptidique (élongation), formation d'un pont disulfure (repliement),
//   coupures de PC1/3 et départs de la CPE (maturation finale).
//
//   node tools/video/sfx.mjs video/out/plan/<nom>.json [--out video/out/plan/<nom>.sfx.wav] [--base http://localhost:5173]
//
// Les instants viennent des horloges pures des chapitres (src/chapters : cycles d'élongation, ponts, coupes), en
// secondes du chapitre, ramenées sur la piste par le début de chaque chapitre (window.__capture.info(), mode capture),
// puis sur la vidéo par le montage (planMontage : seulement là où la piste avance, jamais pendant un gel ni à
// rebours). Sortie : WAV mono 48 kHz (crêtes ≈ −12 dBFS, mixé plus bas par compose.mjs --sfx), et <nom>.sfx.json (liste
// des sons, pour contrôle). Sons : fonctions pures du temps, bruit tiré d'un générateur à graine (déterministe).
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openCapture, parseArgs, planMontage, readJson } from './lib.mjs';
import { writeWav } from './voice.mjs';
import { ELONGATION_TIMES } from '../../src/chapters/06-elongation.js';
import { bridgesAt, FOLDING_STEPS } from '../../src/chapters/09-folding.js';
import { MATURATION_STEPS_C10 } from '../../src/chapters/10-final-maturation.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const file = args._[0];
if (!file) { console.error('usage : node tools/video/sfx.mjs montage.json [--out x.sfx.wav]'); process.exit(2); }
const montage = readJson(resolve(file));
const out = resolve(args.out ?? resolve(file).replace(/\.json$/, '.sfx.wav'));
const RATE = 48000;

// ——— 1. instants des interactions, en secondes de chapitre ———
const cap = await openCapture({ base: args.base, format: montage.format ?? 'wide', lang: montage.lang ?? 'fr' });
const info = cap.info;
await cap.close();
const startOf = (id) => info.chapters.find((c) => c.id === id)?.start;
const cues = [];
const add = (chapter, s, kind) => { const T = startOf(chapter); if (T != null) cues.push({ track: T + s, kind, chapter }); };
// élongation : arrivée de l'ARNt chargé au site A (fin de l'étape « arrivée »), puis transfert peptidyle (milieu)
for (const c of ELONGATION_TIMES.CYCLES) {
  add('elongation', c.steps[0][1], 'dock');
  add('elongation', (c.steps[4][0] + c.steps[4][1]) / 2, 'bond');
}
// repliement : chaque pont disulfure, quand il apparaît à moitié (bridgesAt, pas de 10 ms)
{
  const dur = info.chapters.find((c) => c.id === 'folding');
  const len = dur ? dur.end - dur.start : 0;
  let prev = bridgesAt(0);
  for (let s = 0.01; s <= len; s += 0.01) {
    const now = bridgesAt(s);
    now.forEach((v, i) => { if (prev[i] < 0.5 && v >= 0.5) add('folding', s, 'bridge'); });
    prev = now;
  }
}
// maturation : coupes de PC1/3 (jonctions B/C puis C/A), puis départs des résidus basiques retirés par la CPE
// (mêmes constantes que le chapitre : CUT_AT = 3,3 s après le début de l'étape ; TRIM_STEPS 2,0 et 3,2 s)
{
  const S = MATURATION_STEPS_C10;
  for (const k of ['pc13BC', 'pc13CA']) if (Number.isFinite(S[k])) add('finalMaturation', S[k] + 3.3, 'cut');
  for (const k of ['cpeBC', 'cpeCA']) if (Number.isFinite(S[k])) for (const d of [2.0, 3.2]) add('finalMaturation', S[k] + d, 'trim');
}

// ——— 2. piste → vidéo : chaque passage de la piste sur un instant, en avançant ———
const plan = planMontage(montage);
const hits = [];
for (const seg of plan.segments) {
  const f = seg.frames;
  for (let i = 0; i + 1 < f.length; i++) {
    const a = f[i], b = f[i + 1];
    if (!(b.track > a.track)) continue;
    for (const c of cues) {
      if (c.track > a.track && c.track <= b.track) hits.push({ ...c, video: a.video + ((c.track - a.track) / (b.track - a.track)) * (b.video - a.video), seg: seg.id });
    }
  }
}
hits.sort((x, y) => x.video - y.video);
// deux sons à moins de 90 ms : le second est retiré (lecture très accélérée)
const keep = hits.filter((h, i) => !hits.slice(0, i).some((p) => h.video - p.video < 0.09));

// ——— 3. synthèse ———
let seed = 0x2545f491;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 4294967296) * 2 - 1; };
const sine = (f, t) => Math.sin(2 * Math.PI * f * t);
// enveloppe : attaque linéaire `a` s, décroissance exponentielle de constante `d` s
const env = (t, a, d) => (t < 0 ? 0 : t < a ? t / a : Math.exp(-(t - a) / d));
// sons (amplitude crête ≈ 0,25, soit ≈ −12 dBFS) ; durée utile `len` s
const SOUNDS = {
  // arrimage d'un ARNt : « toc » boisé, grave, hauteur qui retombe un peu
  dock: { len: 0.35, at: (t) => 0.25 * env(t, 0.004, 0.06) * (sine(300 * (1 - 0.15 * Math.min(1, t / 0.08)), t) + 0.35 * sine(600, t)) },
  // liaison peptidique : « tic » clair, cristallin
  bond: { len: 0.5, at: (t) => 0.16 * env(t, 0.002, 0.09) * (sine(1318.5, t) + 0.45 * sine(1975.5, t) + 0.2 * sine(2637, t)) },
  // pont disulfure : deux notes liées, un peu plus longues
  bridge: { len: 1.0, at: (t) => 0.14 * (env(t, 0.005, 0.22) * sine(784, t) + env(t - 0.09, 0.005, 0.28) * (sine(1174.7, t) + 0.3 * sine(2349.3, t))) },
  // coupe (PC1/3) : « clic » sec, bruit filtré très court sur une note brève
  cut: { len: 0.25, noise: true, at: (t, n) => 0.22 * env(t, 0.001, 0.018) * n + 0.1 * env(t, 0.002, 0.05) * sine(1567.98, t) },
  // départ d'un résidu (CPE) : petit « pop » feutré
  trim: { len: 0.25, at: (t) => 0.14 * env(t, 0.003, 0.04) * sine(880 * (1 + 0.4 * Math.min(1, t / 0.05)), t) },
};
const D = plan.duration;
const buf = new Float32Array(Math.ceil((D + 1) * RATE));
// bruit filtré (passe-bande grossier : différence de deux passe-bas à un pôle) pour les coupes
const lp = (k) => { let y = 0; return (x) => (y += k * (x - y)); };
for (const h of keep) {
  const S = SOUNDS[h.kind];
  const i0 = Math.round(h.video * RATE), n = Math.round(S.len * RATE);
  const hi = lp(0.6), lo = lp(0.12);
  for (let k = 0; k < n && i0 + k < buf.length; k++) {
    const t = k / RATE;
    let x = 0;
    if (S.noise) { const w = rnd(); x = hi(w) - lo(w); }
    buf[i0 + k] += S.at(t, x);
  }
}
// fondu des 3 dernières ms de chaque son déjà assuré par les enveloppes ; garde-fou contre l'écrêtage
let peak = 0;
for (const x of buf) peak = Math.max(peak, Math.abs(x));
const g = peak > 0.5 ? 0.5 / peak : 1;
const samples = new Int16Array(buf.length);
for (let i = 0; i < buf.length; i++) samples[i] = Math.max(-32767, Math.min(32767, Math.round(buf[i] * g * 32767)));
writeWav(out, { rate: RATE, channels: 1, samples });
const list = out.replace(/\.wav$/, '.json');
writeFileSync(list, `${JSON.stringify(keep.map((h) => ({ video: +h.video.toFixed(3), track: +h.track.toFixed(3), kind: h.kind, seg: h.seg })), null, 1)}\n`);
const count = Object.fromEntries(Object.keys(SOUNDS).map((k) => [k, keep.filter((h) => h.kind === k).length]));
console.log(`effets : ${keep.length} sons (${Object.entries(count).map(([k, n]) => `${k} ${n}`).join(', ')}) ; crête ${(20 * Math.log10(peak * g || 1e-9)).toFixed(1)} dBFS`);
console.log(`son     ${out.replace(`${ROOT}/`, '')}\nliste   ${list.replace(`${ROOT}/`, '')}`);
