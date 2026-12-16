#!/usr/bin/env node
// Contrôle qualité des vidéos livrées (video/out/final/) :
//   format (ffprobe : taille, 30 i/s, durée, débit, AAC 48 kHz), niveau intégré (−14 LUFS ± 0,5) et crête vraie
//   (≤ −1 dBTP), synchronisation phrase / sous-titre (début de chaque phrase mesuré à l’énergie de la piste son, consonnes soufflées comprises,
//   comparé au début de son bloc .srt, ± 100 ms), images noires et images figées de plus de 2 s hors plans fixes
//   voulus (gel, carton), planche-contact (une image toutes les 20 s des longues, 5 s des shorts).
//
//   node tools/video/qc.mjs [--only noms] [--every 20] [--no-sheet] [--res 1080|1440|2160]
// Rapport : video/out/final/qc.md ; planches : video/out/final/qc/<nom>-*.jpg (--res 2160 : video/out/final-2160p/).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, FFPROBE, parseArgs } from './lib.mjs';
import { readWav } from './voice.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const res = Number(args.res ?? 1080);
if (![1080, 1440, 2160].includes(res)) { console.error(`--res : 1080, 1440 ou 2160 (${args.res})`); process.exit(2); }
const FINAL = join(ROOT, `video/out/final${res === 1080 ? '' : `-${res}p`}`);
// poids maximal (octets) : 2 Go et 100 Mo en 1080p, au prorata des plafonds de débit de production.mjs au-delà
const MAX = { 1080: { long: 2e9, short: 100e6 }, 1440: { long: 3e9, short: 180e6 }, 2160: { long: 4.5e9, short: 250e6 } }[res];
const QC = join(FINAL, 'qc');
mkdirSync(QC, { recursive: true });
const only = args.only ? new Set(String(args.only).split(',')) : null;
const names = readdirSync(FINAL).filter((f) => f.endsWith('.mp4')).map((f) => f.replace(/\.mp4$/, '')).filter((n) => !only || only.has(n)).sort();

const ff = (argv) => { try { return execFileSync(FFMPEG, argv, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString(); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
// ffmpeg écrit ses mesures sur stderr, même quand tout va bien
const measure = (argv) => { const r = spawnSync(FFMPEG, argv, { encoding: 'utf8', maxBuffer: 1 << 28 }); return `${r.stdout ?? ''}${r.stderr ?? ''}`; };

const ts = (x) => { const [h, m, s] = x.trim().replace(',', '.').split(':'); return +h * 3600 + +m * 60 + +s; };
const L = ['# Contrôle qualité des vidéos livrées', ''];
const summary = [];
for (const name of names) {
  const file = join(FINAL, `${name}.mp4`);
  const base = name.replace(/-bed$/, '');
  const short = name.startsWith('short-');
  const out = [];
  let ok = true;
  const bad = (msg) => { ok = false; out.push(`- **À corriger** : ${msg}`); };

  // 1. format
  const probe = JSON.parse(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration,bit_rate,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels,bit_rate', '-of', 'json', file]).toString());
  const v = probe.streams.find((s) => s.codec_type === 'video'), a = probe.streams.find((s) => s.codec_type === 'audio');
  const dur = Number(probe.format.duration), size = Number(probe.format.size), mbps = Number(probe.format.bit_rate) / 1e6;
  const fps = v.r_frame_rate.split('/').reduce((p, q) => p / q);
  out.push(`- ${v.width}×${v.height}, ${fps.toFixed(2)} i/s, ${v.codec_name} ; ${a?.codec_name} ${a?.sample_rate} Hz ${a?.channels} canaux ; durée ${dur.toFixed(2)} s ; ${(size / 1e6).toFixed(1)} Mo ; ${mbps.toFixed(1)} Mb/s`);
  const k = res / 1080, wantW = Math.round((short ? 1080 : 1920) * k), wantH = Math.round((short ? 1920 : 1080) * k);
  if (v.width !== wantW || v.height !== wantH) bad(`taille ${v.width}×${v.height}`);
  if (Math.abs(fps - 30) > 0.01) bad(`cadence ${fps}`);
  if (a?.codec_name !== 'aac' || Number(a?.sample_rate) !== 48000) bad('son : AAC 48 kHz attendu');
  if (short && dur >= 60) bad(`short de ${dur.toFixed(2)} s (≥ 60 s)`);
  if (short && size >= MAX.short) bad(`short de ${(size / 1e6).toFixed(1)} Mo (≥ ${MAX.short / 1e6} Mo)`);
  if (!short && size >= MAX.long) bad(`${(size / 1e9).toFixed(2)} Go (≥ ${MAX.long / 1e9} Go)`);

  // 2. niveau et crête vraie
  const eb = measure(['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const sumTxt = eb.slice(eb.lastIndexOf('Summary:'));
  const I = Number(sumTxt.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
  const TP = Number(sumTxt.match(/True peak:\s+Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
  out.push(`- niveau intégré ${I.toFixed(1)} LUFS ; crête vraie ${TP.toFixed(1)} dBTP`);
  if (!(Math.abs(I + 14) <= 0.5)) bad(`niveau ${I} LUFS`);
  if (!(TP <= -1)) bad(`crête vraie ${TP} dBTP`);

  // 3. synchronisation : début de chaque phrase (narration du plan) mesuré dans la piste finale
  const narrFile = join(ROOT, 'video/out/plan', `${base}.narration.json`);
  const srtFile = join(FINAL, `${base}.srt`);
  // variante avec nappe : même voix et mêmes sous-titres que la version sans nappe ; la nappe fausse la mesure du début
  if (name !== base) out.push(`- synchronisation : identique à ${base} (même voix, même .srt ; non mesurée sous la nappe)`);
  else if (existsSync(narrFile) && existsSync(srtFile)) {
    const tmp = join(QC, `${name}.wav`);
    ff(['-v', 'error', '-y', '-i', file, '-vn', '-ac', '1', '-ar', '24000', '-c:a', 'pcm_s16le', tmp]);
    const w = readWav(tmp), win = Math.round(w.rate * 0.01);
    const db = (t) => { const i = Math.round(t * w.rate); let e = 0; for (let k = i; k < i + win && k < w.samples.length; k++) e += w.samples[k] ** 2; return 10 * Math.log10(e / win / 32768 ** 2 + 1e-12); };
    const cues = readFileSync(srtFile, 'utf8').trim().split(/\n\n+/).map((b) => { const l = b.split('\n'); const [x, y] = l[1].split('-->'); return { start: ts(x), end: ts(y) }; });
    const narr = JSON.parse(readFileSync(narrFile, 'utf8'));
    let worst = 0, worstId = '', n = 0, missing = 0;
    narr.forEach((it, i) => {
      const cue = cues.reduce((b, c) => (Math.abs(c.start - it.start) < Math.abs(b.start - it.start) ? c : b));
      let peak = -200;
      for (let t = it.start; t < it.end; t += 0.01) peak = Math.max(peak, db(t));
      let on = null;
      // recherche à partir de 0,22 s avant la phrase, mais jamais dans la phrase précédente (pauses de 0,15 s)
      const from = Math.max(it.start - 0.22, i ? narr[i - 1].end + 0.02 : 0);
      for (let t = from; t < it.start + 0.6; t += 0.01) if (db(t) > peak - 32) { on = t; break; }  // −32 dB : les consonnes soufflées (f, h, s) comptent
      if (on == null) { missing++; return; }
      const d = Math.abs(on - cue.start);
      n++;
      if (d > worst) { worst = d; worstId = `${it.id} (${it.start.toFixed(2)} s)`; }
    });
    rmSync(tmp, { force: true });
    out.push(`- synchronisation : ${n} phrases ; écart maximal parole / sous-titre ${(worst * 1000).toFixed(0)} ms (${worstId})${missing ? ` ; ${missing} début(s) non mesuré(s)` : ''}`);
    if (worst > 0.1) bad(`synchronisation : ${(worst * 1000).toFixed(0)} ms sur ${worstId}`);
  }

  // 4. images noires, images figées (hors gels et cartons du montage)
  const det = measure(['-hide_banner', '-nostats', '-i', file, '-an', '-vf', 'blackdetect=d=0.5:pix_th=0.06,freezedetect=n=-55dB:d=2', '-f', 'null', '-']);
  const blacks = [...det.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const frz = [...det.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const montage = existsSync(join(ROOT, 'video/out/plan', `${base}.json`)) ? JSON.parse(readFileSync(join(ROOT, 'video/out/plan', `${base}.json`), 'utf8')) : null;
  const wanted = [];
  if (montage) {
    let t = 0;
    for (const s of montage.segments) {
      const d = (s.duration ?? 0) + (s.hold ?? 0);
      if (s.from === s.to) wanted.push([t, t + d]); else if (s.hold) wanted.push([t + s.duration, t + d]);
      t += d;
    }
  }
  const inWanted = ([a, b]) => wanted.some(([x, y]) => a >= x - 0.2 && b <= y + 0.2);
  const badFreeze = frz.filter((f) => !inWanted(f));
  out.push(`- images noires : ${blacks.length ? blacks.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s`).join(', ') : 'aucune'} ; images figées > 2 s : ${frz.length ? frz.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s${inWanted([x, y]) ? ' (voulue)' : ''}`).join(', ') : 'aucune'}`);
  // noir voulu : fondus au noir et carton de fin du montage
  const wantedBlack = (montage?.overlays ?? []).filter((o) => o.type === 'black' || o.type === 'end').map((o) => [o.start, o.end]);
  const okBlack = ([x, y]) => wantedBlack.some(([a, b]) => x >= a - 0.2 && y <= b + 0.2);
  out[out.length - 1] = out[out.length - 1].replace(/images noires : ([^;]*);/, (m, list) => `images noires : ${blacks.length ? blacks.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s${okBlack([x, y]) ? ' (voulue : fondu ou carton)' : ''}`).join(', ') : 'aucune'} ;`);
  if (blacks.some(([x, y]) => y - x > 1.2 && !okBlack([x, y]))) bad('image noire de plus de 1,2 s hors fondu et carton');
  if (badFreeze.length) bad(`image figée non voulue : ${badFreeze.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)} s`).join(', ')}`);

  // 5. planche-contact
  if (!args['no-sheet'] && !name.endsWith('-bed')) {
    const every = Number(args.every ?? (short ? 5 : 20));
    const cols = short ? 6 : 5, rows = short ? 2 : 3, per = cols * rows;
    const times = [];
    for (let t = Math.min(1, dur / 2); t < dur; t += every) times.push(t);
    const tw = short ? 270 : 384; // planche à la même taille quelle que soit la résolution
    for (let p = 0; p * per < times.length; p++) {
      const chunk = times.slice(p * per, (p + 1) * per);
      const dir = join(QC, `${name}-tmp`);
      mkdirSync(dir, { recursive: true });
      chunk.forEach((t, k) => ff(['-v', 'error', '-y', '-ss', t.toFixed(2), '-i', file, '-frames:v', '1', '-vf', `scale=${tw}:-2`, join(dir, `${String(k).padStart(2, '0')}.png`)]));
      ff(['-v', 'error', '-y', '-framerate', '1', '-i', join(dir, '%02d.png'), '-vf', `tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', join(QC, `${name}-${String(p + 1).padStart(2, '0')}.jpg`)]);
      rmSync(dir, { recursive: true, force: true });
    }
    out.push(`- planches : ${FINAL.slice(ROOT.length + 1)}/qc/${name}-*.jpg (${times.length} images, toutes les ${every} s : ${times.map((t) => t.toFixed(0)).join(', ')} s)`);
  }
  L.push(`## ${name}`, '', ...out, '');
  summary.push(`| ${name} | ${dur.toFixed(1)} s | ${(size / 1e6).toFixed(0)} Mo | ${ok ? 'conforme' : 'à corriger'} |`);
  console.log(`${name} : ${ok ? 'conforme' : 'À CORRIGER'}\n  ${out.join('\n  ')}`);
}
L.splice(2, 0, '| vidéo | durée | taille | contrôle |', '|---|---:|---:|---|', ...summary, '');
writeFileSync(join(FINAL, 'qc.md'), `${L.join('\n')}\n`);
console.log(`rapport : ${FINAL.slice(ROOT.length + 1)}/qc.md`);
