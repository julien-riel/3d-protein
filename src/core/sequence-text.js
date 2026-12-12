// Mode « Ta séquence » : texte d'un message d'étape ({ key, params } de src/core/your-sequence.js), sans DOM.
// Noms d'acides aminés en milieu de phrase (initiale en minuscule), nombres accordés (tools.seq.unit.*, 0 et 1 au
// singulier en français) et mis en forme selon la langue. Utilisé par l'interface et par les tests.
import { aminoAcid } from '../data/amino-acids.js';

// paramètre → unité accordée, par message (défaut : tous les autres messages)
export const MESSAGE_UNITS = Object.freeze({
  'tools.seq.step.coding': { n: 'nt' },
  'tools.seq.step.endNoStart': { n: 'ntTranscribed' },
  'tools.seq.step.scanFound': { skipped: 'ntBefore' },
  'tools.seq.step.noStopRest': { rest: 'ntRest', length: 'aa' },
  default: { length: 'aa', utr5: 'nt', after: 'nt' },
});

/** Initiale en minuscule (nom commun en milieu de phrase). */
export const lowerFirst = (s, lang) => (s ? s.charAt(0).toLocaleLowerCase(lang) + s.slice(1) : s);

/**
 * @param {{ key: string, params: object }} m  message d'étape
 * @param {{ t: Function, tn: Function, fmt: Function, lang: string }} i  traduction, accord (tn(clé, n)), nombres
 */
export function stepMessage(m, { t, tn, fmt, lang }) {
  const p = { ...m.params };
  if (p.aa) { const a = aminoAcid(p.aa); p.name = lowerFirst(t(a.nameKey), lang); p.three = a.code3; }
  const units = MESSAGE_UNITS[m.key] ?? MESSAGE_UNITS.default;
  for (const [k, v] of Object.entries(p)) {
    if (typeof v !== 'number') continue;
    p[k] = units[k] ? tn(`tools.seq.unit.${units[k]}`, v) : fmt(v);
  }
  return t(m.key, p);
}
