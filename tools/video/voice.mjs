// Outils communs de la voix : lecture des scénarios (narration, shorts), découpe en phrases, WAV PCM 16 bits.
import { readFileSync, writeFileSync } from 'node:fs';
import { readJson } from './lib.mjs';

/**
 * Segments d'un scénario. `file` : narration.<lang>.json (tableau de segments, ou { segments }) ou shorts.json
 * (avec `short` : identifiant du short ; segments de short[lang]). Champs facultatifs tolérés absents.
 * Renvoie { segments, meta } ; meta : champs du short dans la langue (hook, hookOnScreen, title…) ou {}.
 */
export function loadScript(file, { lang, short = null } = {}) {
  const raw = readJson(file);
  if (Array.isArray(raw)) return { segments: raw.map(clean), meta: {} };
  if (Array.isArray(raw.segments)) return { segments: raw.segments.map(clean), meta: {} };
  if (Array.isArray(raw.shorts)) {
    const s = short ? raw.shorts.find((x) => x.id === short) : null;
    if (!s) throw new Error(`short ${short ?? '(absent)'} introuvable dans ${file} : ${raw.shorts.map((x) => x.id).join(', ')}`);
    const L = s[lang] ?? {};
    const { segments = [], ...meta } = L;
    return { segments: segments.map(clean), meta: { id: s.id, ...meta } };
  }
  throw new Error(`${file} : format de scénario inconnu`);
}

function clean(s, i) {
  if (!s || typeof s !== 'object') throw new Error(`segment ${i + 1} : objet attendu`);
  const id = String(s.id ?? `seg-${i + 1}`);
  if (typeof s.text !== 'string' || !s.text.trim()) throw new Error(`segment ${id} : texte absent`);
  if (!(Number.isFinite(s.from) && Number.isFinite(s.to) && s.to >= s.from)) throw new Error(`segment ${id} : from/to invalides`);
  return { ...s, id };
}

/** Phrases d'un texte : coupure après . ! ? (guillemets fermants compris) suivis d'une espace, après … suivis d'une
 * majuscule ; « 5.6 » reste entier. */
export function sentences(text) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return [];
  // points de suspension suivis d'une minuscule (« trois ponts… et se fait découper ») : même phrase
  return s.split(/(?<=[.!?][»"”’)]*)\s+(?=\S)|(?<=…[»"”’)]*)\s+(?=[«"“(]?\p{Lu})/u).map((x) => x.trim()).filter(Boolean);
}

/** Texte prononcé d'un segment, en morceaux d'au plus `max` caractères : parts, sinon phrases de say | text. */
export function spokenChunks(seg, max = 400) {
  const base = Array.isArray(seg.parts) && seg.parts.length ? seg.parts.map(String) : sentences(seg.say ?? seg.text);
  return base.flatMap((p) => splitLong(p.replace(/\s+/g, ' ').trim(), max)).filter(Boolean);
}

// phrase trop longue : coupée à un signe (; : ,) proche du milieu, récursivement
function splitLong(s, max) {
  if (s.length <= max) return [s];
  const mid = s.length / 2;
  let best = -1;
  for (const m of s.matchAll(/[;:,—–]\s/g)) if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
  if (best < 0) for (const m of s.matchAll(/\s/g)) if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
  return [...splitLong(s.slice(0, best + 1).trim(), max), ...splitLong(s.slice(best + 1).trim(), max)];
}

/**
 * Texte affiché (phrases de `text`, jamais de `say`) réparti sur les morceaux prononcés : un pour un si les nombres
 * concordent, sinon chaque phrase va au morceau qui couvre son milieu (en parts de caractères).
 */
export function shownPerChunk(seg, chunks) {
  const shown = sentences(seg.text);
  if (shown.length === chunks.length) return shown;
  const out = chunks.map(() => []);
  const tot = (a) => a.reduce((n, x) => n + x.length, 0) || 1;
  const T = tot(shown), C = tot(chunks);
  const ends = []; let acc = 0;
  for (const c of chunks) { acc += c.length; ends.push(acc / C); }
  acc = 0;
  for (const s of shown) {
    const mid = (acc + s.length / 2) / T;
    acc += s.length;
    out[Math.max(0, ends.findIndex((e) => mid <= e + 1e-9))].push(s);
  }
  return out.map((a) => a.join(' '));
}

/** WAV PCM 16 bits : { rate, channels, samples (Int16Array) }. */
export function readWav(file) {
  const b = readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`${file} : WAV attendu`);
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), n = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { format: b.readUInt16LE(p + 8), channels: b.readUInt16LE(p + 10), rate: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === 'data') data = b.subarray(p + 8, p + 8 + Math.min(n, b.length - p - 8));
    p += 8 + n + (n & 1);
  }
  if (!fmt || !data || fmt.format !== 1 || fmt.bits !== 16) throw new Error(`${file} : PCM 16 bits attendu`);
  const samples = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + (data.length & ~1)));
  return { rate: fmt.rate, channels: fmt.channels, samples };
}

export function writeWav(file, { rate, channels = 1, samples }) {
  const n = samples.length * 2, b = Buffer.alloc(44 + n);
  b.write('RIFF', 0, 'ascii'); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8, 'ascii');
  b.write('fmt ', 12, 'ascii'); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * channels * 2, 28); b.writeUInt16LE(channels * 2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36, 'ascii'); b.writeUInt32LE(n, 40);
  Buffer.from(samples.buffer, samples.byteOffset, n).copy(b, 44);
  writeFileSync(file, b);
}

/**
 * Silence de tête et de queue retiré : fenêtres de 10 ms, seuil prudent (−50 dBFS efficaces, les consonnes douces
 * passent au-dessus), `keep` s gardées de part et d'autre. Aucune normalisation.
 */
export function trimSilence(wav, { thresholdDb = -50, relDb = 35, keep = 0.06 } = {}) {
  const { rate, channels, samples } = wav;
  const win = Math.round(rate * 0.01) * channels;
  const rms = (i) => {
    let e = 0;
    const end = Math.min(samples.length, i + win);
    for (let k = i; k < end; k++) e += samples[k] * samples[k];
    return Math.sqrt(e / Math.max(1, end - i));
  };
  // seuil : absolu (−50 dBFS) ou, s'il est plus haut, relatif à la crête (souffle de tête d'une prise forte)
  let peak = 0;
  for (let i = 0; i < samples.length; i += win) peak = Math.max(peak, rms(i));
  const lim = Math.max(32768 * 10 ** (thresholdDb / 20), peak * 10 ** (-relDb / 20));
  const loud = (i) => rms(i) > lim;
  let a = 0, z = samples.length;
  while (a < samples.length && !loud(a)) a += win;
  while (z > a && !loud(Math.max(0, z - win))) z -= win;
  if (a >= z) return { ...wav, trimmed: [0, 0] };
  const k = Math.round(rate * keep) * channels;
  const s0 = Math.max(0, a - k), s1 = Math.min(samples.length, z + k);
  return { rate, channels, samples: samples.slice(s0, s1), trimmed: [s0 / channels / rate, (samples.length - s1) / channels / rate] };
}

/** Morceaux mis bout à bout, `gap` s de silence entre eux. */
export function joinWavs(list, gap) {
  const { rate, channels } = list[0];
  const g = Math.round(rate * gap) * channels;
  const n = list.reduce((s, w) => s + w.samples.length, 0) + g * (list.length - 1);
  const out = new Int16Array(n);
  let p = 0;
  list.forEach((w, i) => { out.set(w.samples, p); p += w.samples.length + (i + 1 < list.length ? g : 0); });
  return { rate, channels, samples: out };
}

// ——— Contrôle de justesse : texte prononcé comparé à la transcription ———

const EN_U = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_T = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const FR_U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix sept', 'dix huit', 'dix neuf'];
const FR_T = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre vingt', 'quatre vingt'];

/** Entier (0 à 9 999) en toutes lettres, sans traits d'union ; null au-delà. */
function intWords(n, lang) {
  if (!Number.isInteger(n) || n < 0 || n > 9999) return null;
  if (lang === 'fr') {
    const lt100 = (x) => {
      if (x < 20) return FR_U[x];
      const d = Math.floor(x / 10), u = x % 10;
      if (d === 7 || d === 9) return `${FR_T[d]} ${u === 1 && d === 7 ? 'et ' : ''}${FR_U[10 + u]}`;
      if (u === 0) return d === 8 ? 'quatre vingts' : FR_T[d];
      return `${FR_T[d]} ${u === 1 && d !== 8 ? 'et un' : FR_U[u]}`;
    };
    const lt1000 = (x) => {
      const c = Math.floor(x / 100), r = x % 100;
      if (!c) return lt100(r);
      const h = c === 1 ? 'cent' : `${FR_U[c]} cent${r ? '' : 's'}`;
      return r ? `${h} ${lt100(r)}` : h;
    };
    const k = Math.floor(n / 1000), r = n % 1000;
    if (!k) return lt1000(r);
    return `${k === 1 ? 'mille' : `${lt1000(k)} mille`}${r ? ` ${lt1000(r)}` : ''}`;
  }
  const lt100 = (x) => (x < 20 ? EN_U[x] : `${EN_T[Math.floor(x / 10)]}${x % 10 ? ` ${EN_U[x % 10]}` : ''}`);
  const lt1000 = (x) => (x < 100 ? lt100(x) : `${EN_U[Math.floor(x / 100)]} hundred${x % 100 ? ` ${lt100(x % 100)}` : ''}`);
  const k = Math.floor(n / 1000), r = n % 1000;
  return k ? `${lt1000(k)} thousand${r ? ` ${lt1000(r)}` : ''}` : lt1000(r);
}

/** Mots normalisés : minuscules, ponctuation retirée, nombres en lettres, lettres épelées (« R N A ») recollées. */
export function words(text, lang) {
  // sigle suivi d'une lettre (« ARN T », « ARN-T », « ARNt ») : un seul mot
  let s = String(text ?? '').normalize('NFC').replace(/\b(\p{Lu}{2,})[\s-]?([\p{Lu}t])\b/gu, (m, a, c) => `${a}${c.toUpperCase()}`).toLowerCase()
    .replace(/[’′']/g, ' ').replace(/[-‑–—]/g, ' ')
    .replace(/(\d)[\s  ](?=\d{3}\b)/g, '$1');
  // décimaux : 5.6 / 5,6 → « 5 point 6 » / « 5 virgule 6 »
  s = s.replace(/(\d+)[.,](\d+)/g, (m, a, b) => `${a} ${lang === 'fr' ? 'virgule' : 'point'} ${b}`);
  s = s.replace(/\d+/g, (m) => intWords(Number(m), lang) ?? m);
  if (lang !== 'fr') s = s.replace(/\band\b/g, ' ').replace(/\b(read)\b/g, 'red');
  // graphies de la transcription pour un même son : « la RN » pour « l'ARN »
  else s = s.replace(/\bla r n\b|\bla rn\b/g, 'l arn');
  const raw = s.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  // lettres isolées consécutives : un sigle épelé
  const out = [];
  for (const w of raw) {
    const prev = out[out.length - 1];
    if (w.length === 1 && prev && prev.spelled) { prev.w += w; continue; }
    out.push({ w, spelled: w.length === 1 && /\p{L}/u.test(w) });
  }
  // homophones que la transcription ne peut pas départager (participe ou infinitif en -er/-é, est/et, a/à, ses/ces…)
  const H = lang === 'fr'
    ? (w) => ({ est: 'et', à: 'a', ses: 'ces', où: 'ou', sont: 'son', peu: 'peut', peux: 'peut', cet: 'cette', ils: 'il', elles: 'elle', leurs: 'leur' }[w]
      ?? (w.length > 4 ? w.replace(/(ées|ée|és|er|ez)$/, 'é').replace(/([^aeiouyé])(ent|es|s)$/, '$1e').replace(/([aeiouyé])s$/, '$1') : w))
    : (w) => ({ its: 'it s', their: 'there', theyre: 'there', to: 'two', too: 'two' }[w] ?? w);
  return out.map((x) => H(x.w)).join(' ').split(' ');
}

/** Différence mot à mot (plus longue sous-suite commune) : [{ op: '=' | '-' | '+', w }]. */
export function diffWords(a, b) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ op: '=', w: a[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ op: '-', w: a[i++] });
    else out.push({ op: '+', w: b[j++] });
  }
  while (i < n) out.push({ op: '-', w: a[i++] });
  while (j < m) out.push({ op: '+', w: b[j++] });
  return out;
}

/**
 * Écarts entre le texte prononcé et la transcription : mots manquants, ajoutés, remplacés (groupés), et lecture des
 * nombres et sigles du texte d'origine (présents ou non dans la transcription). Taux d'erreur par mot (WER).
 */
export function compareSpoken(spoken, heard, lang) {
  const a = words(spoken, lang), b = words(heard, lang);
  const d = diffWords(a, b);
  const issues = [];
  for (let k = 0; k < d.length;) {
    if (d[k].op === '=') { k++; continue; }
    const miss = [], add = [];
    while (k < d.length && d[k].op !== '=') (d[k].op === '-' ? miss : add).push(d[k++].w);
    const at = !d.slice(0, k).some((x) => x.op === '=') ? 'start' : !d.slice(k).some((x) => x.op === '=') ? 'end' : 'mid';
    // confusion manifeste du transcripteur sur « l'ARN » (« la RN », « l'Aéren », « la hirène ») : signalée, pas comptée
    const stt = lang === 'fr' && /\barn/.test(miss.join(' ')) && add.length > 0 && add.length <= 3 && !/\barn\b/.test(add.join(' '));
    issues.push({ kind: miss.length && add.length ? 'remplacé' : miss.length ? 'manquant' : 'ajouté', expected: miss.join(' '), heard: add.join(' '), n: Math.max(miss.length, add.length), at, stt });
  }
  const errors = issues.filter((x) => !x.stt).reduce((n, x) => n + x.n, 0);
  // nombres et sigles du texte prononcé : à relire en priorité
  const tokens = [...String(spoken).matchAll(/\d+(?:[.,]\d+)?|\b\p{Lu}{2,}\p{Ll}?\b|\b(?:\p{Lu}[ ,]+){1,}\p{Lu}\b/gu)].map((m) => m[0]);
  const sensitive = tokens.map((tok) => {
    const w = words(tok, lang);
    const hit = w.length > 0 && b.join(' ').includes(w.join(' '));
    return { token: tok, ok: hit };
  });
  return { wer: a.length ? errors / a.length : 0, issues, sensitive, expectedWords: a.length };
}
