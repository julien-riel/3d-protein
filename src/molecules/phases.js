/**
 * Phases ordonnées des cycles moléculaires : un seul paramètre par cycle, découpé en sous-étapes dans
 * l'ordre biologique (docs/SCIENCE.md §3). Fonctions pures, sans three ; les chapitres et la planche
 * les utilisent telles quelles. Aucun état interdit n'est atteignable (tests/molecules.test.js), y
 * compris par les anciens paramètres séparés, qui passent par les fonctions bound*().
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   Chaque fonction renvoie { phase, total, step, stepIndex, local, place, … } :
 *     step  : id de la sous-étape courante (texte : molecules.step.<cycle>.<step>) ;
 *     local : avancement 0..1 dans la sous-étape ; place : lieu (ambiance) où elle se passe.
 *
 *   elongationCycle(phase, { reject = false })   phase ∈ [0, total] ; total = 7 (10 avec reject)
 *     [rejet, si reject : wrongArrival → wrongCheck → rejection : un ARNt NON APPARIÉ arrive avec eEF1A,
 *      ne s'apparie pas, repart avec eEF1A ; puis le bon ARNt :]
 *     arrival (complexe ternaire côté A) → codonCheck (état A/T : anticodon sur le codon, CCA tenu par
 *     eEF1A hors du PTC) → gtpHydrolysis (départ d'eEF1A) → accommodation (CCA dans le PTC) →
 *     peptidylTransfer (chaîne de P vers A, n + 1) → translocation (eEF2 ; ARNm et ARNt avancent d'un
 *     codon) → eExit (l'ARNt désacylé quitte le site E). À la fin : état initial, un codon plus loin.
 *     Sorties : wrong { arrive, reject } | null, arrive, accommodate, transfer, translocate (0..3 nt),
 *     eExit, eef1a (1 accroché → 0), eef2 (présence 0..1), ratchet (rad), residuesAdded (0 | 1).
 *
 *   boundElongation({ arrive, accommodate, transfer, translocate, eExit, reject }) → mêmes champs,
 *     bornés : pas d'accommodation pendant l'approche, pas de transfert avant l'accommodation complète,
 *     pas de translocation sans transfert, rien après un rejet.
 *
 *   splicingPhase(phase)   phase ∈ [0, 4] : approach → branching → ligation → release (lieu : noyau)
 *     Sorties : branch, ligate, gone (paramètres de createRna state.splice).
 *   boundSplice({ branch, ligate, gone }) → ligature seulement après la 1re transestérification
 *     (branch ≥ 0,5), départ du lasso seulement après la ligature complète.
 *
 *   maturationPhase(phase)  phase ∈ [0, 9] :
 *     extended (RE, chaîne étendue avec signal) → signalCleavage (lumière du RE) → folding → disulfides
 *     → transport (Golgi) → pc13BC (granule) → cpeBC → pc13CA → cpeCA → cPeptideRelease.
 *     Sorties : signalCut, fold, bridges, cuts (positions de la préproinsuline après lesquelles la
 *     liaison est rompue : createPolypeptide state.cut), trimBC, trimCA (doublets retirés par la CPE),
 *     cMove (peptide C qui s'éloigne).
 *   boundMaturation({ signalCut, fold, bridges, cut, trim, cMove }) → idem, bornés par l'ordre.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import { REGIONS } from '../data/insulin.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

/** Sous-étape d'une phase découpée en intervalles d'une unité. */
function locate(steps, phase) {
  const total = steps.length;
  const p = Math.min(total, Math.max(0, Number.isFinite(phase) ? phase : 0));
  const stepIndex = Math.min(total - 1, Math.floor(p));
  return { phase: p, total, stepIndex, step: steps[stepIndex].id, local: p - stepIndex, place: steps[stepIndex].place, at: (id) => clamp01(p - steps.findIndex((s) => s.id === id)) };
}

// ── Élongation ────────────────────────────────────────────────────────────────────────────────
const ELONGATION = ['arrival', 'codonCheck', 'gtpHydrolysis', 'accommodation', 'peptidylTransfer', 'translocation', 'eExit'];
const REJECTION = ['wrongArrival', 'wrongCheck', 'rejection'];
export const ELONGATION_STEPS = Object.freeze(ELONGATION.map((id) => Object.freeze({ id, place: 'cytoplasm' })));
export const REJECTION_STEPS = Object.freeze(REJECTION.map((id) => Object.freeze({ id, place: 'cytoplasm' })));

export function elongationCycle(phase, { reject = false } = {}) {
  const steps = reject ? [...REJECTION_STEPS, ...ELONGATION_STEPS] : ELONGATION_STEPS;
  const L = locate(steps, phase);
  const at = L.at;
  // ARNt non apparié : arrive, n'est pas reconnu, repart avec eEF1A
  const wrong = reject ? { arrive: 0.9 * smooth(at('wrongArrival')) + 0.06 * smooth(at('wrongCheck')), reject: smooth(at('rejection')) } : null;
  const arrive = at('codonCheck') >= 1 ? 1 : 0.9 * smooth(at('arrival')) + 0.1 * smooth(at('codonCheck'));
  const gtp = at('gtpHydrolysis');
  const accommodate = 0.3 * smooth(gtp) + 0.7 * smooth(at('accommodation'));
  const transfer = smooth(at('peptidylTransfer'));
  const tl = at('translocation');
  const translocate = 3 * smooth(tl);
  const eExit = smooth(at('eExit'));
  // rotation relative des sous-unités : pendant le transfert (états hybrides), retour à la translocation
  const ratchet = 0.08 * (smooth(transfer) - smooth(tl));
  const eef2 = tl > 0 ? smooth(tl / 0.2) * (1 - smooth((tl - 0.8) / 0.2)) : 0;
  return { ...strip(L), wrong, arrive, accommodate, transfer, translocate, eExit, eef1a: 1 - smooth(gtp), eef2, ratchet, residuesAdded: transfer >= 0.5 ? 1 : 0 };
}

export function boundElongation({ arrive = 1, accommodate = 0, transfer = 0, translocate = 0, eExit = 0, reject = 0 } = {}) {
  const r = clamp01(reject);
  const a = clamp01(arrive);
  const acc = a >= 1 && r <= 0 ? clamp01(accommodate) : 0;
  const tr = acc >= 1 ? clamp01(transfer) : 0;
  const tl = tr >= 1 ? Math.min(3, Math.max(0, translocate)) : 0;
  const ex = tl >= 3 ? clamp01(eExit) : 0;
  return { arrive: a, accommodate: acc, transfer: tr, translocate: tl, eExit: ex, reject: acc > 0 ? 0 : r };
}

// ── Épissage ──────────────────────────────────────────────────────────────────────────────────
export const SPLICING_STEPS = Object.freeze(['approach', 'branching', 'ligation', 'release'].map((id) => Object.freeze({ id, place: 'nucleus' })));
const CHEM = 0.5; // même instant chimique que rna.js

export function splicingPhase(phase) {
  const L = locate(SPLICING_STEPS, phase);
  const at = L.at;
  // approche : 0 → juste avant la chimie ; branchement : à partir de la 1re transestérification
  const branch = at('branching') > 0 ? CHEM + (1 - CHEM) * smooth(at('branching')) : 0.49 * smooth(at('approach'));
  const ligate = smooth(at('ligation'));
  const gone = smooth(at('release'));
  return { ...strip(L), branch, ligate, gone };
}

export function boundSplice({ branch, ligate, gone, loop, excise } = {}) {
  const b = clamp01(branch ?? loop ?? 0);
  const l = b >= CHEM ? clamp01(ligate ?? excise ?? 0) : 0;
  const g = l >= 1 ? clamp01(gone ?? 0) : 0;
  return { branch: b, ligate: l, gone: g };
}

// ── Maturation de la protéine ─────────────────────────────────────────────────────────────────
export const MATURATION_STEPS = Object.freeze([
  { id: 'extended', place: 'erLumen' },
  { id: 'signalCleavage', place: 'erLumen' },
  { id: 'folding', place: 'erLumen' },
  { id: 'disulfides', place: 'erLumen' },
  { id: 'transport', place: 'golgi' },
  { id: 'pc13BC', place: 'granule' },
  { id: 'cpeBC', place: 'granule' },
  { id: 'pc13CA', place: 'granule' },
  { id: 'cpeCA', place: 'granule' },
  { id: 'cPeptideRelease', place: 'granule' },
].map((s) => Object.freeze(s)));

const region = (id) => REGIONS.find((r) => r.id === id).prepro;
/** Liaisons rompues par PC1/3 : juste après chaque doublet basique (numérotation préproinsuline). */
export const CLEAVAGE_AFTER = Object.freeze({ bc: region('bcJunction').end, ca: region('caJunction').end });

export function maturationPhase(phase) {
  const L = locate(MATURATION_STEPS, phase);
  const at = L.at;
  const cuts = [];
  if (at('pc13BC') >= 0.5) cuts.push(CLEAVAGE_AFTER.bc);
  if (at('pc13CA') >= 0.5) cuts.push(CLEAVAGE_AFTER.ca);
  return {
    ...strip(L),
    signalCut: smooth(at('signalCleavage')),
    fold: smooth(at('folding')),
    bridges: smooth(at('disulfides')),
    cuts,
    trimBC: smooth(at('cpeBC')),
    trimCA: smooth(at('cpeCA')),
    cMove: smooth(at('cPeptideRelease')),
  };
}

export function boundMaturation({ signalCut = 0, fold = 0, bridges = 0, cut = 0, trim = 0, cMove = 0 } = {}) {
  const s = clamp01(signalCut);
  const f = s >= 1 ? clamp01(fold) : 0;
  const b = Math.min(clamp01(bridges), f);
  const c = f >= 1 && b >= 1 ? clamp01(cut) : 0;
  const t = c >= 1 ? clamp01(trim) : 0;
  const m = c >= 1 ? clamp01(cMove) : 0;
  return { signalCut: s, fold: f, bridges: b, cut: c, trim: t, cMove: m };
}

function strip({ phase, total, stepIndex, step, local, place }) {
  return { phase, total, stepIndex, step, local, place };
}
