// Exemples préremplis du mode « Ta séquence » (brin codant d'ADN, 5′→3′).
// - insulin : début de l'ARNm de l'insuline (NM_000207.3, src/data/insulin.js) réécrit en ADN (T à la place de U) :
//   la 5′UTR, puis les codons du peptide signal ; la suite de l'ARNm n'est pas reprise (pas de codon stop).
// - short, noStart, noStop : séquences inventées pour l'exemple, sans réalité biologique (cas d'un stop suivi de
//   nucléotides non lus, d'une séquence sans AUG, d'un cadre sans codon stop).
import { MRNA, REGIONS, SEQUENCES } from './insulin.js';
import { rnaToCodingDna } from './genetic-code.js';

const signal = REGIONS.find((r) => r.id === 'signal');
const insulinEnd = MRNA.cds.start - 1 + 3 * signal.codons.end;

export const SEQUENCE_EXAMPLES = Object.freeze([
  Object.freeze({ id: 'insulin', key: 'tools.seq.examples.insulin', dna: rnaToCodingDna(SEQUENCES.mrna.seq.slice(0, insulinEnd)), params: Object.freeze({ utr: MRNA.utr5.end, codons: signal.codons.end }) }),
  Object.freeze({ id: 'short', key: 'tools.seq.examples.short', dna: 'CCATGAAACCCGGGTTTTAGCC', params: Object.freeze({}) }),
  Object.freeze({ id: 'noStart', key: 'tools.seq.examples.noStart', dna: 'GGCTTACCGTAAGC', params: Object.freeze({}) }),
  Object.freeze({ id: 'noStop', key: 'tools.seq.examples.noStop', dna: 'GCATGCCCGGGAAATTTCC', params: Object.freeze({}) }),
]);
