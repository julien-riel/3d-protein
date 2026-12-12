// Mode « Ta séquence » : logique pure (sans DOM), séparée de l'affichage (src/ui/your-sequence.js).
//
// 1. parseDna(texte)      : validation de la saisie (A, C, G, T, casse indifférente, espaces ignorés) ;
// 2. analyze(adn)         : brin codant, brin matrice, ARNm, premier AUG, codons lus jusqu'au premier stop ;
// 3. buildSteps(analyse)  : liste des étapes affichées ;
// 4. stateAt(analyse, étapes, k) : ce qu'il faut montrer à l'étape k (fonction pure de k).
// Les textes sont rendus sous forme { key, params } : l'interface les traduit (tools.seq.*).
import {
  START_CODON, STOP, codingDnaToRna, complement, readCodons, anticodonFor,
} from '../data/genetic-code.js';

/** Longueur maximale acceptée (nucléotides). */
export const MAX_NT = 300;
/** Nombre maximal de caractères refusés cités dans le message d'erreur. */
const MAX_BAD_SHOWN = 3;

const DNA = new Set(['A', 'C', 'G', 'T']);

/** Caractère lisible dans un message : invisible ou de contrôle → « U+XXXX ». */
export function printableChar(ch) {
  if (/[\p{C}\p{Z}]/u.test(ch)) return `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
  return ch;
}

/**
 * Valide une saisie d'ADN (brin codant, 5′→3′).
 * Renvoie { ok, seq, length, errors } : seq en majuscules sans espaces (vide si erreur) ;
 * errors : [{ code, params }] parmi 'empty', 'rnaU', 'invalid', 'tooLong'. Pour 'invalid' : chars (au plus
 * trois caractères distincts cités), more (d'autres caractères distincts ne sont pas cités), count (caractères
 * refusés en tout), pos (position du premier, espaces non comptés, comme le compteur de nucléotides).
 */
export function parseDna(input, { max = MAX_NT } = {}) {
  const text = typeof input === 'string' ? input : '';
  const errors = [];
  const raw = [...text];
  let length = 0, hasU = false, badCount = 0, firstBad = -1;
  const bad = new Set();
  raw.forEach((ch) => {
    if (/\s/u.test(ch)) return; // espaces, tabulations, retours à la ligne : ignorés
    length++;
    const up = ch.toUpperCase();
    if (DNA.has(up)) return;
    if (up === 'U') { hasU = true; return; }
    badCount++;
    if (firstBad < 0) firstBad = length;
    bad.add(ch);
  });
  if (length === 0) return { ok: false, seq: '', length: 0, errors: [{ code: 'empty', params: {} }] };
  if (hasU) errors.push({ code: 'rnaU', params: {} });
  if (badCount > 0) {
    const distinct = [...bad];
    errors.push({ code: 'invalid', params: { chars: distinct.slice(0, MAX_BAD_SHOWN).map(printableChar), more: distinct.length > MAX_BAD_SHOWN, count: badCount, pos: firstBad } });
  }
  if (length > max) errors.push({ code: 'tooLong', params: { n: length, max } });
  if (errors.length) return { ok: false, seq: '', length, errors };
  const seq = raw.filter((ch) => !/\s/u.test(ch)).join('').toUpperCase();
  return { ok: true, seq, length, errors };
}

/**
 * Analyse d'un brin codant (ADN, 5′→3', majuscules A C G T).
 * - template : brin matrice écrit base à base sous le brin codant, donc de 3′ vers 5′ ;
 * - mrna : ARNm 5′→3′ (même séquence que le brin codant, U à la place de T) ;
 * - start : indice (0) du premier AUG, −1 s'il n'y en a pas ;
 * - codons : [{ n, pos, codon, aa, stop, anticodon }] lus depuis l'AUG jusqu'au premier stop compris ;
 * - stopped : lecture arrêtée par un codon stop ; after : nucléotides non lus après le dernier codon lu
 *   (après le stop : région 3′ non traduite ; sans stop : 0 à 2 nt qui ne forment pas un codon complet).
 */
export function analyze(coding) {
  const template = complement(coding);
  const mrna = codingDnaToRna(coding);
  const start = mrna.indexOf(START_CODON);
  if (start < 0) return { coding, template, mrna, start, codons: [], stopped: false, end: mrna.length, after: 0 };
  const { protein, stopped } = readCodons(mrna, { start });
  const codons = [...protein].map((aa, i) => {
    const pos = start + 3 * i, codon = mrna.slice(pos, pos + 3);
    return { n: i + 1, pos, codon, aa, stop: aa === STOP, anticodon: anticodonFor(codon) };
  });
  const end = start + 3 * codons.length;
  return { coding, template, mrna, start, codons, stopped, end, after: mrna.length - end };
}

/** Taille d'une étape de transcription (multiple de 3, au plus ≈ 10 étapes). */
export function transcriptionChunk(n) {
  return Math.max(3, Math.ceil(Math.ceil(n / 10) / 3) * 3);
}

/**
 * Étapes affichées, dans l'ordre : brin codant, brin matrice, transcription par tranches, recherche de l'AUG,
 * un codon par étape (le stop compris), fin sans stop le cas échéant, bilan.
 */
export function buildSteps(a) {
  const steps = [{ kind: 'coding' }, { kind: 'template' }];
  const n = a.mrna.length, chunk = transcriptionChunk(n);
  for (let from = 0; from < n; from += chunk) steps.push({ kind: 'transcribe', from, to: Math.min(n, from + chunk) });
  steps.push({ kind: 'scan' });
  a.codons.forEach((c, i) => steps.push({ kind: c.stop ? 'stop' : 'codon', codon: i }));
  if (a.start >= 0 && !a.stopped) steps.push({ kind: 'noStop' });
  steps.push({ kind: 'end' });
  return steps;
}

/**
 * État affiché à l'étape k (bornée à [0, étapes − 1]) : fonction pure de k.
 * { k, step, template (brin matrice montré), rna (nucléotides d'ARN montrés), reading ({ from, to } lu à cette
 *   étape, ou null), start (AUG trouvé et montré), codon (rang du codon courant, ou −1), chain (acides aminés de
 *   la chaîne), released (chaîne libérée au stop), message: { key, params } }
 */
export function stateAt(a, steps, k) {
  const K = Math.max(0, Math.min(steps.length - 1, Math.round(Number(k) || 0)));
  const step = steps[K];
  const n = a.mrna.length;
  const out = { k: K, step, template: K >= 1, rna: 0, reading: null, start: false, codon: -1, chain: 0, released: false, message: null };
  const lastTranscribe = steps.findLastIndex((s) => s.kind === 'transcribe');
  out.rna = K >= lastTranscribe ? n : steps.slice(0, K + 1).filter((s) => s.kind === 'transcribe').reduce((m, s) => Math.max(m, s.to), 0);
  const scanAt = steps.findIndex((s) => s.kind === 'scan');
  out.start = a.start >= 0 && K >= scanAt;
  // codons lus jusqu'à l'étape k (le stop ne donne pas d'acide aminé)
  const codonSteps = steps.slice(0, K + 1).filter((s) => s.kind === 'codon' || s.kind === 'stop');
  const aaCount = codonSteps.filter((s) => s.kind === 'codon').length;
  out.chain = aaCount;
  out.released = codonSteps.some((s) => s.kind === 'stop');
  switch (step.kind) {
    case 'coding':
      out.message = { key: 'tools.seq.step.coding', params: { n } };
      break;
    case 'template':
      out.message = { key: 'tools.seq.step.template', params: {} };
      break;
    case 'transcribe':
      out.reading = { from: step.from, to: step.to };
      out.message = { key: step.to - step.from === 1 ? 'tools.seq.step.transcribeOne' : 'tools.seq.step.transcribe', params: { from: step.from + 1, to: step.to, n } };
      break;
    case 'scan':
      if (a.start > 0) out.message = { key: 'tools.seq.step.scanFound', params: { pos: a.start + 1, skipped: a.start } };
      else if (a.start === 0) out.message = { key: 'tools.seq.step.scanFoundFirst', params: {} };
      else out.message = { key: 'tools.seq.step.scanNone', params: {} };
      if (a.start >= 0) out.reading = { from: a.start, to: a.start + 3 };
      break;
    case 'codon': {
      const c = a.codons[step.codon];
      out.codon = step.codon;
      out.reading = { from: c.pos, to: c.pos + 3 };
      out.message = { key: c.n === 1 ? 'tools.seq.step.first' : 'tools.seq.step.codon', params: { n: c.n, codon: c.codon, aa: c.aa, anticodon: [...c.anticodon].reverse().join(''), length: aaCount } };
      break;
    }
    case 'stop': {
      const c = a.codons[step.codon];
      out.codon = step.codon;
      out.reading = { from: c.pos, to: c.pos + 3 };
      out.message = { key: 'tools.seq.step.stop', params: { n: c.n, codon: c.codon, length: aaCount } };
      break;
    }
    case 'noStop':
      out.message = { key: a.after > 0 ? 'tools.seq.step.noStopRest' : 'tools.seq.step.noStop', params: { length: aaCount, rest: a.after } };
      break;
    default: { // bilan
      let key;
      if (a.start < 0) key = 'tools.seq.step.endNoStart';
      else {
        // variantes sans « 0 nucléotide » : région 5′ absente (AUG en tête), rien après le cadre
        const no5 = a.start === 0, no3 = a.after === 0;
        const base = a.stopped ? 'tools.seq.step.endStopped' : 'tools.seq.step.endNoStop';
        const v = no5 && no3 ? 'None' : no5 ? 'No5' : no3 ? (a.stopped ? 'No3' : 'Exact') : '';
        key = base + v;
      }
      out.message = { key, params: { length: aaCount, utr5: Math.max(0, a.start), after: a.after, n } };
    }
  }
  return out;
}
