// Exemples préremplis du mode « Ta séquence » (brin codant d'ADN, 5′→3′).
// - insulin : début de l'ARNm de l'insuline (NM_000207.3, src/data/insulin.js) réécrit en ADN (T à la place de U),
//   c'est-à-dire un ADNc : l'intron 1 du gène (dans la 5′UTR) n'y est pas. La 5′UTR, puis les codons du peptide
//   signal ; la suite de l'ARNm n'est pas reprise (pas de codon stop : dans l'ARNm réel, la lecture continue
//   jusqu'au codon stop, dernier codon de CODONS). `note` : phrases propres à cet exemple
//   (étape « brin codant », encadré des simplifications, bilan), avec leurs paramètres.
// - short, noStart, noStop : séquences inventées pour l'exemple, sans réalité biologique (cas d'un stop suivi de
//   nucléotides non lus, d'une séquence sans AUG, d'un cadre sans codon stop).
import { MRNA, REGIONS, SEQUENCES, GENE, CODON_COUNT } from './insulin.js';
import { rnaToCodingDna } from './genetic-code.js';

const signal = REGIONS.find((r) => r.id === 'signal');
const insulinEnd = MRNA.cds.start - 1 + 3 * signal.codons.end;
const intron1 = GENE.segments.find((s) => s.type === 'intron' && s.number === 1);
const [junctionA, junctionB] = MRNA.exonJunctions[0];

export const SEQUENCE_EXAMPLES = Object.freeze([
  Object.freeze({
    id: 'insulin', key: 'tools.seq.examples.insulin',
    dna: rnaToCodingDna(SEQUENCES.mrna.seq.slice(0, insulinEnd)),
    params: Object.freeze({ utr: MRNA.utr5.end, codons: signal.codons.end }),
    note: Object.freeze({
      coding: 'tools.seq.examples.insulinCoding', box: 'tools.seq.examples.insulinNote', end: 'tools.seq.examples.insulinEnd',
      params: Object.freeze({ intron: intron1.length, a: junctionA, b: junctionB, codons: signal.codons.end, stopN: CODON_COUNT, stop: MRNA.stopCodon.codon }),
    }),
  }),
  Object.freeze({ id: 'short', key: 'tools.seq.examples.short', dna: 'CCATGAAACCCGGGTTTTAGCC', params: Object.freeze({}) }),
  Object.freeze({ id: 'noStart', key: 'tools.seq.examples.noStart', dna: 'GGCTTACCGTAAGC', params: Object.freeze({}) }),
  Object.freeze({ id: 'noStop', key: 'tools.seq.examples.noStop', dna: 'GCATGCCCGGGAAATTTCC', params: Object.freeze({}) }),
]);
