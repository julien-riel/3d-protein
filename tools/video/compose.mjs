#!/usr/bin/env node
// Vidéo finale : vidéo muette (render.mjs) + narration horodatée + musique de fond facultative (atténuée sous la
// voix) + sous-titres (.srt séparé pour YouTube ; incrustation facultative, rendue par la page) ; son normalisé à
// −14 LUFS, AAC 48 kHz, +faststart.
//   node tools/video/compose.mjs --video video/out/x.mp4 --narration narration.json [--out video/out/x-final.mp4]
//        [--srt x.srt] [--burn] [--music musique.mp3] [--music-db -16] [--format wide|tall] [--lang fr|en]
//        [--base http://localhost:5173]
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { FFMPEG, FORMATS, cuesFrom, loadNarration, mediaDuration, openCapture, parseArgs, run, toSrt } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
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
const cues = cuesFrom(narration, { max: Number(args['line-chars'] ?? (args.format === 'tall' ? 32 : 42)) });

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
  parts.push(`${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length}:normalize=0:dropout_transition=0[voice]`);
  voice = '[voice]';
}
let mix;
if (args.music) {
  const m = voices.length;
  inputs.push('-stream_loop', '-1', '-i', resolve(args.music));
  parts.push(`[${m}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${Number(args['music-db'] ?? -16)}dB[mus]`);
  if (voice) {
    parts.push('[voice]asplit=2[vo][sc]', '[mus][sc]sidechaincompress=threshold=0.015:ratio=10:attack=30:release=600:makeup=1[duck]',
      '[vo][duck]amix=inputs=2:normalize=0:dropout_transition=0[mix]');
  } else parts.push('[mus]anull[mix]');
  mix = '[mix]';
} else if (voice) mix = voice;
else {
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
const enc = vf
  ? ['-filter_complex', vf, '-map', '[vout]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']
  : ['-map', '0:v', '-c:v', 'copy'];
const aIndex = vf ? 2 : 1;
await run(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...vInputs, '-i', raw, ...enc,
  '-map', `${aIndex}:a`, '-af', norm, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-t', D.toFixed(3), '-movflags', '+faststart', out]);
rmSync(tmp, { recursive: true, force: true });
console.log(`vidéo finale : ${out}`);
