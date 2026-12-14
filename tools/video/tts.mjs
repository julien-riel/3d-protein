#!/usr/bin/env node
// Voix de la narration, segment par segment, par ecurie (synthèse locale), EN SÉRIE : un job à la fois.
//
//   node tools/video/tts.mjs --lang fr [--script video/narration.fr.json] [--short short-ribosome]
//        [--only b05,b06] [--limit 3] [--force] [--no-check] [--out video/out/voice/fr]
//        [--variant …] [--voice …] [--speed 1] [--gap 0.25]
//
// Unité de synthèse : la phrase (`parts` si le segment en donne, sinon les phrases de `say`, à défaut de `text`),
// 400 caractères au plus par appel. Cache par empreinte (texte prononcé + modèle + voix + vitesse) : une phrase
// inchangée n'est jamais régénérée. Silence de tête et de queue retiré (seuil prudent, 60 ms gardées), aucune
// normalisation (un seul gain, au mixage : compose.mjs).
//
// Sorties (video/out/voice/<lang>/) :
//   phrases/<empreinte>.wav      une phrase, détourée
//   <id>.wav                     le segment : ses phrases séparées de --gap s (écoute ; plan.mjs place les phrases)
//   index.json                   { segments: { id: { file, duration, text, say, fingerprint, chunks: [...] } } }
//   check.md                     contrôle de justesse : chaque phrase retranscrite (speech-to-text d'ecurie) ; une
//                                prise trahissant une amorce parasite (mots ajoutés en tête ou en queue) ou un écart
//                                net est refaite avec une autre graine (--tries 3), la meilleure est gardée
import { existsSync, mkdirSync, writeFileSync, readFileSync, rmSync, renameSync, openSync, closeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, run, mediaDuration } from './lib.mjs';
import { loadScript, spokenChunks, shownPerChunk, readWav, writeWav, trimSilence, joinWavs, compareSpoken } from './voice.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ECURIE = process.env.ECURIE_DIR ?? join(homedir(), 'src/ecurie');
const OUTPUTS = process.env.ECURIE_OUTPUTS ?? join(homedir(), '.ecurie/outputs');
// voix retenues
const VOICES = {
  en: { variant: 'kokoro-82m@bf16', voice: 'af_heart' },
  fr: { variant: 'voxtral-4b-tts@6bit-mlx', voice: 'fr_female' },
};
const STT = 'moss-transcribe@bf16';
const MAX_CHARS = 400;

const args = parseArgs(process.argv.slice(2));
const lang = args.lang === 'en' ? 'en' : args.lang === 'fr' ? 'fr' : null;
if (!lang) {
  console.error('usage : node tools/video/tts.mjs --lang fr|en [--script f.json] [--short id] [--only ids] [--limit n] [--force] [--no-check]');
  process.exit(2);
}
const V = { ...VOICES[lang], speed: Number(args.speed ?? 1) };
if (args.variant) V.variant = args.variant;
if (args.voice) V.voice = args.voice;
const script = resolve(args.script ?? (args.short ? 'video/shorts.json' : `video/narration.${lang}.json`));
const outDir = resolve(args.out ?? join(ROOT, 'video/out/voice', lang));
const gap = Number(args.gap ?? 0.25);
const doCheck = !args['no-check'];
mkdirSync(join(outDir, 'phrases'), { recursive: true });

// un seul tts à la fois sur la machine (les modèles se partagent la mémoire)
const lockFile = join(dirname(outDir), '.tts.lock');
let lock;
try { lock = openSync(lockFile, 'wx'); } catch {
  console.error(`un autre tts.mjs tourne (${lockFile}) ; supprimer ce fichier s'il est orphelin`);
  process.exit(1);
}
const unlock = () => { try { closeSync(lock); rmSync(lockFile); } catch { /* déjà fait */ } };
process.on('exit', unlock);
process.on('SIGINT', () => { unlock(); process.exit(130); });
process.on('SIGTERM', () => { unlock(); process.exit(143); });

const { segments: all } = loadScript(script, { lang, short: args.short ?? null });
let segs = all;
if (args.only) { const ids = new Set(String(args.only).split(',')); segs = all.filter((s) => ids.has(s.id)); }
if (args.limit) segs = segs.slice(0, Number(args.limit));
if (!segs.length) { console.error('aucun segment retenu'); process.exit(1); }

const indexFile = join(outDir, 'index.json');
const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
index.lang = lang; index.model = V; index.segments ??= {};
const save = () => writeFileSync(indexFile, `${JSON.stringify(index, null, 2)}\n`);
const sha = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 16);

/** Un job ecurie (texte brut) ; un nouvel essai en cas d'échec, puis arrêt avec le message d'ecurie. */
async function ecurie(variant, params, seed = null) {
  const argv = ['run', '--directory', ECURIE, 'ecurie', 'run', variant, ...(seed != null ? ['--seed', String(seed)] : []),
    ...Object.entries(params).flatMap(([k, v]) => ['-p', `${k}=${v}`]), '--json'];
  let last = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    let res = null;
    try {
      const { out } = await run('uv', argv, { cwd: ECURIE });
      res = JSON.parse(out.slice(out.indexOf('{')));
    } catch (e) {
      last = e.message.split('\n').slice(-6).join('\n');
    }
    if (res?.ok && res.job_id) return res;
    if (res) last = res.error ?? JSON.stringify(res).slice(0, 600);
    if (attempt === 1) console.warn(`  échec (${variant}), nouvel essai : ${last}`);
  }
  console.error(`\nArrêt : ecurie a échoué deux fois (${variant}).\n${last}`);
  process.exit(1);
}

/** Transcription d'un fichier (speech-to-text d'ecurie) : texte, début de la première parole, fin de la dernière.
 *  Le son est encadré de 0,5 s de silence : sans blanc de tête, le transcripteur avale souvent le premier mot. */
const STT_PAD = 0.5;
async function transcribe(file) {
  const w = readWav(file), n = Math.round(STT_PAD * w.rate) * w.channels;
  const padded = `${file.replace(/\.wav$/, '')}.stt.wav`;
  const samples = new w.samples.constructor(w.samples.length + 2 * n);
  samples.set(w.samples, n);
  writeWav(padded, { ...w, samples });
  const res = await ecurie(STT, { audio: padded, language: lang });
  rmSync(padded, { force: true });
  const dir = join(OUTPUTS, res.job_id);
  const segs = res.output.segments && existsSync(join(dir, res.output.segments)) ? JSON.parse(readFileSync(join(dir, res.output.segments), 'utf8')) : [];
  const dur = w.samples.length / w.channels / w.rate, at = (x) => Math.min(dur, Math.max(0, x - STT_PAD));
  return { heard: readFileSync(join(dir, res.output.text), 'utf8').trim(), speech: segs.length ? [at(segs[0].start), at(segs[segs.length - 1].end)] : null, stt: 2 };
}
const PAD = 0.8; // s de son non transcrit en tête ou en queue au-delà desquelles la prise est suspecte (amorce marmonnée)

// Note d'une prise : écart au texte, et surtout mots ajoutés en tête ou en queue (amorce parasite de la synthèse)
function grade(c, duration) {
  const pad = !!c.speech && (c.speech[0] > PAD || duration - c.speech[1] > PAD);
  const edge = pad || c.issues.some((i) => i.at !== 'mid' && i.heard && i.heard.split(' ').length >= (i.expected ? i.expected.split(' ').length + 1 : 1));
  return { edge, pad, score: c.wer + (edge ? 1 : 0) + c.sensitive.filter((x) => !x.ok).length * 0.2 };
}

const TRIES = Number(args.tries ?? 3);
const fmt = (s) => s.toFixed(2).padStart(6);
const report = [];
let made = 0, reused = 0, retaken = 0;
const t0 = Date.now();
for (const seg of segs) {
  const spoken = spokenChunks(seg, MAX_CHARS);
  const shown = shownPerChunk(seg, spoken);
  const chunks = [];
  for (const [k, say] of spoken.entries()) {
    const fp = sha({ say, variant: V.variant, voice: V.voice, speed: V.speed });
    const file = join(outDir, 'phrases', `${fp}.wav`), meta = join(outDir, 'phrases', `${fp}.json`);
    let info = existsSync(file) && existsSync(meta) && !args.force ? JSON.parse(readFileSync(meta, 'utf8')) : null;
    // transcription absente, ou ancienne (sans blanc de tête) d'une prise douteuse : refaite sur la prise gardée
    if (info && doCheck && (info.heard == null || (info.stt !== 2 && info.clean === false))) {
      Object.assign(info, await transcribe(file));
      Object.assign(info, compareSpoken(say, info.heard, lang));
      writeFileSync(meta, JSON.stringify(info, null, 1));
    }
    const isClean = (x) => !x.edge && !x.issues.some((i) => !i.stt) && x.sensitive.every((y) => y.ok);
    if (info && doCheck) {
      // comparaison refaite (normalisation à jour), sans nouvelle transcription
      Object.assign(info, compareSpoken(say, info.heard, lang));
      Object.assign(info, grade(info, mediaDuration(file)));
      info.clean = isClean(info);
    }
    // prise en cache encore douteuse et graines non essayées (--tries relevé) : on continue
    const from = !info ? 1 : doCheck && !info.clean && !info.deterministic && (info.tried ?? info.seed ?? 1) < TRIES ? (info.tried ?? info.seed ?? 1) + 1 : 0;
    if (from) {
      // prises successives (graines from, from + 1, …) tant que la transcription trahit une amorce ou un écart
      let best = info ? { ...info, tmp: file, kept: true } : null, last = null, deterministic = false;
      let seed = from;
      for (; seed <= TRIES; seed++) {
        const t1 = Date.now();
        const res = await ecurie(V.variant, { voice: V.voice, speed: V.speed, text: say }, seed);
        const wav = trimSilence(readWav(join(OUTPUTS, res.job_id, res.output?.audio ?? 'audio.wav')));
        const tmp = join(outDir, 'phrases', `${fp}.take${seed}.wav`);
        writeWav(tmp, wav);
        const take = { seed, tmp, trimmed: wav.trimmed, job: res.job_id, duration: wav.samples.length / wav.channels / wav.rate };
        if (doCheck) {
          Object.assign(take, await transcribe(tmp));
          Object.assign(take, compareSpoken(say, take.heard, lang));
          Object.assign(take, grade(take, take.duration));
          take.clean = isClean(take);
        } else { take.score = 0; take.clean = true; }
        console.log(`  ${seg.id}.${k + 1} prise ${seed}  ${((Date.now() - t1) / 1000).toFixed(1)} s${doCheck ? `  WER ${(take.wer * 100).toFixed(0)} %${take.edge ? '  AMORCE' : ''}${take.clean ? '' : `  « ${take.heard.slice(0, 50)} »`}` : ''}  « ${say.slice(0, 50)}${say.length > 50 ? '…' : ''} »`);
        // modèle déterministe (la graine ne change rien) : inutile d'insister
        const ref = last ?? (best?.kept ? best : null);
        deterministic = !!ref && ref.heard === take.heard && Math.abs(ref.duration - take.duration) < 2e-3;
        last = take;
        if (!best || take.score < best.score) best = take;
        // critère : aucun mot ajouté, manquant ou faux (hors confusions du transcripteur sur « l'ARN »), sans amorce
        if (take.clean || deterministic) break;
        retaken++;
      }
      for (let k2 = from; k2 <= TRIES; k2++) {
        const tmp = join(outDir, 'phrases', `${fp}.take${k2}.wav`);
        if (tmp === best.tmp) renameSync(tmp, file); else rmSync(tmp, { force: true });
      }
      // son non transcrit qui subsiste en tête ou en queue : coupé à 0,15 s de la parole transcrite
      if (best.pad && !best.cut) {
        const w = readWav(file), dur = w.samples.length / w.channels / w.rate;
        const a = best.speech[0] > PAD ? best.speech[0] - 0.15 : 0, z = dur - best.speech[1] > PAD ? best.speech[1] + 0.15 : dur;
        writeWav(file, { ...w, samples: w.samples.slice(Math.round(a * w.rate) * w.channels, Math.round(z * w.rate) * w.channels) });
        best.cut = [a, dur - z];
        console.log(`  ${seg.id}.${k + 1} amorce coupée : ${a.toFixed(2)} s en tête, ${(dur - z).toFixed(2)} s en queue`);
      }
      const { tmp, score, kept, ...rest } = best;
      info = { say, ...rest, tried: Math.min(seed, TRIES), deterministic };
      writeFileSync(meta, JSON.stringify(info, null, 1));
      made++;
    } else reused++;
    chunks.push({ file: relative(outDir, file), fingerprint: fp, seed: info.seed ?? null, say, text: shown[k] ?? '', duration: mediaDuration(file), heard: info.heard ?? null, clean: info.clean ?? null, issues: info.issues ?? [] });
  }
  // segment entier, pour l'écoute
  const fp = sha({ chunks: chunks.map((c) => [c.fingerprint, c.seed]), gap });
  const file = join(outDir, `${seg.id}.wav`);
  const prev = index.segments[seg.id];
  if (!existsSync(file) || prev?.fingerprint !== fp) writeWav(file, joinWavs(chunks.map((c) => readWav(join(outDir, c.file))), gap));
  const entry = { file: `${seg.id}.wav`, duration: mediaDuration(file), gap, fingerprint: fp, text: seg.text, say: seg.say ?? null, chunks };
  if (doCheck && chunks.every((c) => c.heard != null)) {
    const heard = chunks.map((c) => c.heard).join(' ');
    entry.check = { heard, ...compareSpoken(chunks.map((c) => c.say).join(' '), heard, lang) };
  }
  index.segments[seg.id] = entry;
  save();
  console.log(`${seg.id.padEnd(10)} ${fmt(entry.duration)} s  ${chunks.length} phrase(s)  (estimé ${seg.estSeconds ?? '—'} s)`);
  if (entry.check) report.push({ seg, entry });
}

// rapport de justesse : tous les segments de l'index (runs précédents compris)
report.length = 0;
for (const [id, entry] of Object.entries(index.segments)) if (entry.check) report.push({ seg: { id }, entry });
if (doCheck) {
  const L = [`# Contrôle de justesse de la voix (${lang})`, '',
    `Voix ${V.variant}, ${V.voice}, vitesse ${V.speed}. Transcription : ${STT}. Texte prononcé (\`say\`, sinon \`text\`) comparé mot à mot à la transcription, après normalisation (casse, ponctuation, nombres en lettres, sigles épelés recollés).`, '',
    '| segment | durée (s) | WER | écarts | nombres et sigles mal lus |', '|---|---:|---:|---|---|'];
  for (const { seg, entry } of report) {
    const c = entry.check;
    const bad = c.sensitive.filter((x) => !x.ok).map((x) => `« ${x.token} »`).join(', ');
    L.push(`| ${seg.id} | ${entry.duration.toFixed(2)} | ${(c.wer * 100).toFixed(0)} % | ${c.issues.length} | ${bad || '—'} |`);
  }
  for (const { seg, entry } of report) {
    const c = entry.check;
    L.push('', `## ${seg.id}`, '', `- Prononcé : ${entry.chunks.map((x) => x.say).join(' ')}`, `- Entendu : ${c.heard}`);
    if (!c.issues.length) L.push('- Aucun écart.');
    for (const i of c.issues) L.push(`- ${i.kind} : ${i.expected ? `« ${i.expected} »` : '—'}${i.heard ? ` → entendu « ${i.heard} »` : ''}`);
    const s = c.sensitive;
    if (s.length) L.push(`- Nombres et sigles : ${s.map((x) => `« ${x.token} » ${x.ok ? 'bien lu' : 'À VÉRIFIER'}`).join(' ; ')}`);
  }
  const doubt = [];
  for (const { seg, entry } of report) for (const c of entry.chunks) if (c.clean === false || (c.issues ?? []).some((i) => i.stt)) doubt.push({ id: seg.id, c });
  L.push('', '## Phrases à écouter', '', doubt.length ? `${doubt.length} phrase(s) : écart restant après toutes les prises, ou confusion probable du transcripteur (« l'ARN »).` : 'Aucune.', '');
  for (const { id, c } of doubt) {
    const what = (c.issues ?? []).map((i) => `${i.stt ? '(transcripteur) ' : ''}${i.kind} « ${i.expected || '—'} »${i.heard ? ` → « ${i.heard} »` : ''}`).join(' ; ') || 'amorce ou sigle';
    L.push(`- ${id} — \`${join(outDir, c.file)}\` — « ${c.say} » — entendu « ${c.heard} » — ${what}`);
  }
  L.push('', 'Un écart peut venir de la transcription autant que de la voix : écouter le segment avant de corriger `say`.');
  writeFileSync(join(outDir, 'check.md'), `${L.join('\n')}\n`);
}

const total = segs.reduce((s, x) => s + index.segments[x.id].duration, 0);
console.log(`\n${segs.length} segment(s), ${total.toFixed(1)} s de voix ; ${made} phrase(s) synthétisée(s) (${retaken} prise(s) refaite(s)), ${reused} reprise(s) du cache ; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`index : ${relative(ROOT, indexFile)}${doCheck ? ` ; contrôle : ${relative(ROOT, join(outDir, 'check.md'))}` : ''}`);
