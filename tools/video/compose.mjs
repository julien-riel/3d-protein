#!/usr/bin/env node
// Vidéo finale : vidéo muette (render.mjs) + narration horodatée + musique de fond facultative (atténuée sous la
// voix) + sous-titres (.srt séparé pour YouTube ; incrustation facultative, rendue par la page) ; son normalisé à
// −14 LUFS, AAC 48 kHz, +faststart.
//   node tools/video/compose.mjs --video video/out/x.mp4 --narration narration.json [--out video/out/x-final.mp4]
//        [--srt x.srt] [--burn] [--music musique.mp3] [--music-db -16] [--bed] [--bed-db -26] [--format wide|tall]
//        [--lang fr|en] [--base http://localhost:5173] [--crf 19 --maxrate 24M --preset medium]
// --tail-bed S [--tail-bed-db -30] : la même nappe, très bas, sur les S dernières secondes seulement (carton de fin) ;
// --sfx effets.wav [--sfx-db -14] : effets sonores aux interactions moléculaires (tools/video/sfx.mjs), bien sous la voix ;
// --bed : nappe synthétisée par ffmpeg (désactivée par défaut) ; --burn : sous-titres incrustés après coup (préférer
// plan.mjs --burn, qui les fait rendre par la page avec le reste des incrustations)
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { FFMPEG, FORMATS, cuesFrom, loadNarration, mediaDuration, openCapture, parseArgs, run, toSrt } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));

// Nappe de fond synthétisée (--bed) : accord tenu très doux (la, mi, la, do, mi graves), chaque note doublée d'un
// léger désaccord (battements lents), amplitudes qui respirent sur 14 à 25 s, gauche et droite décalées ; passe-bas,
// écho diffus, fondus d'entrée et de sortie. Entièrement calculée par ffmpeg : aucun fichier, aucun droit.
function bedSource(D) {
  const notes = [[110, 0.22, 0.041], [164.81, 0.16, 0.057], [220, 0.12, 0.049], [261.63, 0.07, 0.067], [329.63, 0.05, 0.073]];
  const ch = (side) => notes.map(([f, a, lfo], i) => {
    const d = side ? 0.18 + i * 0.05 : -(0.15 + i * 0.04);
    const ph = (side ? 1.3 : 0.4) + i;
    return `${a}*(0.55+0.45*sin(2*PI*${lfo}*t+${ph}))*(sin(2*PI*${f}*t)+0.6*sin(2*PI*${(f + d).toFixed(2)}*t))`;
  }).join('+');
  return `aevalsrc=exprs='${ch(0)}'|'${ch(1)}':s=48000:d=${(D + 1).toFixed(2)}`;
}
function bedFilter(D, db) {
  const fo = Math.max(0, D - 4).toFixed(2);
  return `lowpass=f=700,lowpass=f=1400,aecho=0.8:0.6:90|170:0.25|0.18,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,afade=t=in:d=3,afade=t=out:st=${fo}:d=4,volume=${db}dB`;
}
if (!args.video || !args.narration) {
  console.error('usage : node tools/video/compose.mjs --video muette.mp4 --narration narration.json [--out x.mp4] [--burn] [--music m.mp3]');
  process.exit(2);
}
const video = resolve(args.video);
const out = resolve(args.out ?? video.replace(/\.mp4$/, '-final.mp4'));
const srt = resolve(args.srt ?? out.replace(/\.mp4$/, '.srt'));
const tmp = `${out}.tmp`;
mkdirSync(tmp, { recursive: true });
const D = mediaDuration(video);
const narration = loadNarration(args.narration);
const cues = cuesFrom(narration, { max: Number(args['line-chars'] ?? (args.format === 'tall' ? 24 : 42)), lang: args.lang ?? null, strict: !!args['sub-strict'] });

// 1. sous-titres .srt (YouTube)
writeFileSync(srt, toSrt(cues));
console.log(`sous-titres : ${srt} (${cues.length} blocs)`);

// 2. son : voix posées à leur instant, musique en boucle atténuée sous la voix (compression par la voix), complété en
//    silence jusqu'à la fin de la vidéo ; puis normalisation en deux passes (mesure, puis correction linéaire)
const voices = narration.filter((n) => n.file);
const inputs = [], parts = [];
voices.forEach((n, i) => {
  inputs.push('-i', n.file);
  const ms = Math.round(n.start * 1000);
  parts.push(`[${i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${ms}:all=1[v${i}]`);
});
let voice = null;
if (voices.length) {
  // voix complétée en silence jusqu'à la fin : la nappe, compressée par la voix, ne s'arrête pas à la dernière syllabe
  parts.push(`${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length}:normalize=0:dropout_transition=0,apad=whole_dur=${D.toFixed(3)}[voice]`);
  voice = '[voice]';
}
let mix;
if (args.music && args.bed) { console.error('--music ou --bed, pas les deux'); process.exit(2); }
if (args.music || args.bed) {
  const m = voices.length;
  if (args.music) {
    inputs.push('-stream_loop', '-1', '-i', resolve(args.music));
    parts.push(`[${m}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${Number(args['music-db'] ?? -16)}dB[mus]`);
  } else {
    inputs.push('-f', 'lavfi', '-i', bedSource(D));
    parts.push(`[${m}:a]${bedFilter(D, Number(args['bed-db'] ?? -26))}[mus]`);
  }
  if (voice) {
    parts.push('[voice]asplit=2[vo][sc]', '[mus][sc]sidechaincompress=threshold=0.015:ratio=10:attack=30:release=600:makeup=1[duck]',
      '[vo][duck]amix=inputs=2:normalize=0:dropout_transition=0[mix0]');
  } else parts.push('[mus]anull[mix0]');
  mix = '[mix0]';
} else if (voice) mix = voice;
if (mix && args.sfx) {
  // effets (crêtes ≈ −12 dBFS dans le fichier) abaissés de --sfx-db (−14 dB par défaut : moments ≈ 10 dB sous la voix moyenne) : ils passent sous la voix
  // (crêtes de la voix ≈ −3 à −6 dBFS avant normalisation), puis suivent la normalisation commune
  inputs.push('-i', resolve(String(args.sfx)));
  parts.push(`[${inputs.filter((x) => x === '-i').length - 1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${Number(args['sfx-db'] ?? -14)}dB[sfx]`,
    `${mix}[sfx]amix=inputs=2:normalize=0:dropout_transition=0[mixs]`);
  mix = '[mixs]';
}
if (voice && Number(args['tail-bed']) > 0) {
  // queue de nappe sous le carton de fin (--tail-bed S) : très discrète, pour ne pas finir en silence numérique ;
  // aussi sur la variante avec nappe (qui, elle, s'éteint en fondu sur ses 4 dernières secondes)
  const S = Math.min(D, Number(args['tail-bed']));
  inputs.push('-f', 'lavfi', '-i', bedSource(S));
  parts.push(`[${inputs.filter((x) => x === '-i').length - 1}:a]lowpass=f=700,lowpass=f=1400,aecho=0.8:0.6:90|170:0.25|0.18,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,`
    + `afade=t=in:d=2.5,afade=t=out:st=${Math.max(0, S - 3).toFixed(2)}:d=3,volume=${Number(args['tail-bed-db'] ?? -30)}dB,adelay=${Math.round((D - S) * 1000)}:all=1[tail]`,
  `${mix}[tail]amix=inputs=2:normalize=0:dropout_transition=0[mix]`);
  mix = '[mix]';
}
else if (!mix) {
  inputs.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
  parts.push('[0:a]anull[mix]');
  mix = '[mix]';
}
parts.push(`${mix}apad,atrim=0:${D.toFixed(3)},asetpts=N/SR/TB[out]`);
const raw = join(tmp, 'mix.wav');
await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', parts.join(';'), '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_f32le', raw]);
const LN = 'I=-14:TP=-1.5:LRA=11';
const { err } = await run(FFMPEG, ['-hide_banner', '-i', raw, '-af', `loudnorm=${LN}:print_format=json`, '-f', 'null', '-']);
const m = JSON.parse(err.slice(err.lastIndexOf('{'), err.lastIndexOf('}') + 1));
const silent = !Number.isFinite(Number(m.input_i)) || Number(m.input_i) < -70;
const norm = silent ? 'anull' : `loudnorm=${LN}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
console.log(silent ? 'son : silence (pas de normalisation)' : `son : ${m.input_i} LUFS mesurés → −14 LUFS`);

// 3. incrustation des sous-titres (facultative) : un PNG transparent par bloc, rendu par la page (mêmes polices et
//    couleurs que l'interface), posé sur la vidéo à ses instants ; la vidéo est alors réencodée (CRF 16)
const vInputs = ['-i', video];
let vf = null;
if (args.burn) {
  const format = args.format ?? 'wide', lang = args.lang ?? 'fr';
  const F = FORMATS[format];
  const cap = await openCapture({ base: args.base, format, lang, allowSoftware: true });
  await cap.page.evaluate(() => window.__capture.overlayOnly(true));
  const shot = async (list) => {
    await cap.page.evaluate((l) => window.__capture.setOverlays(l), list);
    await cap.page.evaluate(() => window.__capture.frame(0, { video: 1 }));
    return cap.grab(true, true);
  };
  writeFileSync(join(tmp, 'blank.png'), await shot([]));
  const lines = [];
  let t = 0;
  for (const [i, c] of cues.entries()) {
    const f = join(tmp, `sub-${String(i).padStart(4, '0')}.png`);
    writeFileSync(f, await shot([{ type: 'subtitle', text: c.text, start: 0, end: 1e9, fadeIn: 0, fadeOut: 0 }]));
    if (c.start > t) lines.push(`file '${join(tmp, 'blank.png')}'`, `duration ${(c.start - t).toFixed(3)}`);
    lines.push(`file '${f}'`, `duration ${(c.end - Math.max(t, c.start)).toFixed(3)}`);
    t = c.end;
  }
  lines.push(`file '${join(tmp, 'blank.png')}'`, `duration ${Math.max(0.1, D - t).toFixed(3)}`, `file '${join(tmp, 'blank.png')}'`);
  writeFileSync(join(tmp, 'subs.txt'), lines.join('\n') + '\n');
  await cap.close();
  vInputs.push('-f', 'concat', '-safe', '0', '-i', join(tmp, 'subs.txt'));
  const [w, h] = F.out;
  vf = `[1:v]scale=${w}:${h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuva420p[s];[0:v][s]overlay=0:0:format=yuv420:eof_action=pass,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[vout]`;
}

// 4. assemblage
// encodage de livraison (--crf 19 [--maxrate 24M]) : réencodage, débit plafonné pour tenir les tailles de téléversement
const crf = args.crf != null ? String(args.crf) : vf ? '16' : null;
const rate = args.maxrate ? ['-maxrate', String(args.maxrate), '-bufsize', `${parseFloat(args.maxrate) * 2}M`] : [];
const x264 = ['-c:v', 'libx264', '-preset', args.preset ?? 'medium', '-crf', crf ?? '16', ...rate, '-pix_fmt', 'yuv420p', '-r', '30', '-g', '60',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'];
const enc = vf
  ? ['-filter_complex', vf, '-map', '[vout]', ...x264]
  : crf ? ['-map', '0:v', ...x264] : ['-map', '0:v', '-c:v', 'copy'];
const aIndex = vf ? 2 : 1;
await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...vInputs, '-i', raw, ...enc,
  '-map', `${aIndex}:a`, '-af', norm, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  // langue de la piste audio (ISO 639-2 : fra, eng) : sinon « und »
  ...(args.lang ? ['-metadata:s:a:0', `language=${{ fr: 'fra', en: 'eng' }[args.lang] ?? args.lang}`] : []),
  '-t', D.toFixed(3), '-movflags', '+faststart', out]);
rmSync(tmp, { recursive: true, force: true });
console.log(`vidéo finale : ${out}`);
