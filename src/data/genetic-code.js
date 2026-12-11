// Code génétique standard et opérations sur les brins (module pur, sans DOM).
//
// Source de la table : NCBI, code génétique standard (transl_table = 1),
// https://ftp.ncbi.nih.gov/entrez/misc/data/gc.prt, chaîne « ncbieaa » recopiée
// telle quelle (bases dans l'ordre T, C, A, G). Contrôlée par tests/data.test.js :
// la traduction du CDS de NM_000207.3 redonne NP_000198.1.
//
// Conventions, sans exception dans ce module :
// - toute séquence est une chaîne majuscule écrite de 5' vers 3', sauf mention
//   explicite d'une orientation THREE_TO_FIVE ;
// - l'ADN ne contient que A, C, G, T ; l'ARN que A, C, G, U ;
// - brin codant : même séquence que l'ARNm (T au lieu de U) ;
// - brin matrice : brin lu par l'ARN polymérase (de 3' vers 5') ; l'ARN lui est
//   complémentaire et antiparallèle.

/** Orientation 5'→3' (gauche = extrémité 5'). */
export const FIVE_TO_THREE = '5to3';
/** Orientation 3'→5' (gauche = extrémité 3'), par ex. brin matrice aligné sous le brin codant. */
export const THREE_TO_FIVE = '3to5';

export const DNA_BASES = Object.freeze(['A', 'C', 'G', 'T']);
export const RNA_BASES = Object.freeze(['A', 'C', 'G', 'U']);

/** Code 1 lettre du stop dans ce module. */
export const STOP = '*';
export const START_CODON = 'AUG';
export const STOP_CODONS = Object.freeze(['UAA', 'UAG', 'UGA']);

// Table NCBI 1, ordre T C A G sur chaque position.
const NCBI_ORDER = 'UCAG';
const NCBI_EAA = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';

function buildCode() {
  const code = {};
  let i = 0;
  for (const b1 of NCBI_ORDER) {
    for (const b2 of NCBI_ORDER) {
      for (const b3 of NCBI_ORDER) code[b1 + b2 + b3] = NCBI_EAA[i++];
    }
  }
  return Object.freeze(code);
}

/** Les 64 codons ARN → acide aminé (code 1 lettre, '*' pour stop). */
export const GENETIC_CODE = buildCode();

/** Les 64 codons ARN, dans l'ordre U, C, A, G (ordre des tables de manuel). */
export const CODONS = Object.freeze(Object.keys(GENETIC_CODE));

const DNA_RE = /^[ACGT]*$/;
const RNA_RE = /^[ACGU]*$/;

export function isDna(seq) {
  return typeof seq === 'string' && DNA_RE.test(seq);
}

export function isRna(seq) {
  return typeof seq === 'string' && RNA_RE.test(seq);
}

function assertDna(seq, what = 'séquence') {
  if (!isDna(seq)) throw new TypeError(`${what} : ADN attendu (A, C, G, T majuscules), reçu « ${seq} »`);
}

function assertRna(seq, what = 'séquence') {
  if (!isRna(seq)) throw new TypeError(`${what} : ARN attendu (A, C, G, U majuscules), reçu « ${seq} »`);
}

function reverse(seq) {
  return [...seq].reverse().join('');
}

const DNA_PAIR = Object.freeze({ A: 'T', T: 'A', G: 'C', C: 'G' });
const RNA_PAIR = Object.freeze({ A: 'U', U: 'A', G: 'C', C: 'G' });
// Base de l'ADN matrice → ribonucléotide incorporé en face par la polymérase.
const TEMPLATE_TO_RNA = Object.freeze({ A: 'U', T: 'A', G: 'C', C: 'G' });

/**
 * Complément base à base d'un ADN, SANS inversion.
 * Le résultat garde l'alignement : si l'entrée est lue 5'→3', le résultat se lit 3'→5'.
 */
export function complement(dna) {
  assertDna(dna, 'complement');
  let out = '';
  for (const b of dna) out += DNA_PAIR[b];
  return out;
}

/** Complément inverse d'un ADN : brin opposé, écrit lui aussi de 5' vers 3'. */
export function reverseComplement(dna) {
  return reverse(complement(dna));
}

/** Complément base à base d'un ARN (A↔U, G↔C), sans inversion. */
export function complementRna(rna) {
  assertRna(rna, 'complementRna');
  let out = '';
  for (const b of rna) out += RNA_PAIR[b];
  return out;
}

/** Brin matrice (5'→3') correspondant à un brin codant (5'→3'). */
export function templateFromCoding(codingDna) {
  return reverseComplement(codingDna);
}

/** Brin codant (5'→3') correspondant à un brin matrice (5'→3'). */
export function codingFromTemplate(templateDna) {
  return reverseComplement(templateDna);
}

/**
 * Ribonucléotide que l'ARN polymérase place en face d'une base du brin matrice
 * (A→U, T→A, G→C, C→G).
 */
export function rnaBaseForTemplateBase(base) {
  const r = TEMPLATE_TO_RNA[base];
  if (!r) throw new TypeError(`rnaBaseForTemplateBase : base d'ADN attendue, reçu « ${base} »`);
  return r;
}

/**
 * Transcription : ARN (5'→3') synthétisé à partir du BRIN MATRICE.
 * Par défaut le brin matrice est donné 5'→3' ; avec { templateDirection: THREE_TO_FIVE },
 * il est donné 3'→5' (aligné sous le brin codant), et la lecture se fait alors de gauche à droite.
 */
export function transcribe(templateDna, { templateDirection = FIVE_TO_THREE } = {}) {
  assertDna(templateDna, 'transcribe');
  let read; // brin matrice écrit 3'→5', dans le sens de lecture de la polymérase
  if (templateDirection === FIVE_TO_THREE) read = reverse(templateDna);
  else if (templateDirection === THREE_TO_FIVE) read = templateDna;
  else throw new RangeError(`transcribe : orientation inconnue « ${templateDirection} »`);
  let out = '';
  for (const b of read) out += TEMPLATE_TO_RNA[b];
  return out;
}

/** Équivalence d'écriture : brin codant (ADN) → même séquence en ARN (T→U). */
export function codingDnaToRna(codingDna) {
  assertDna(codingDna, 'codingDnaToRna');
  return codingDna.replaceAll('T', 'U');
}

/** Équivalence d'écriture : ARN → brin codant (U→T). */
export function rnaToCodingDna(rna) {
  assertRna(rna, 'rnaToCodingDna');
  return rna.replaceAll('U', 'T');
}

/** Traduit un codon d'ARN (3 nt, U et non T) en code 1 lettre ('*' pour stop). */
export function translate(codon) {
  assertRna(codon, 'translate');
  if (codon.length !== 3) throw new RangeError(`translate : codon de 3 nt attendu, reçu « ${codon} »`);
  return GENETIC_CODE[codon];
}

export function isStopCodon(codon) {
  return translate(codon) === STOP;
}

/** Comportements possibles devant un codon final incomplet (1 ou 2 nt restants). */
export const INCOMPLETE_CODON = Object.freeze({ IGNORE: 'ignore', THROW: 'throw' });

/**
 * Lecture codon par codon d'un ARN 5'→3' à partir de `start` (indice 0), avec le détail de la lecture.
 * Ne cherche pas d'AUG : la lecture commence exactement à `start`.
 * Renvoie { protein, stopped, remainder } :
 * - protein : acides aminés en code 1 lettre, le stop inclus sous forme '*' s'il a été lu ;
 * - stopped : true si la lecture s'est arrêtée sur un codon stop (avec `stopAtStop`) ;
 * - remainder : nucléotides en fin de lecture qui ne forment pas un codon complet ('' si aucun ;
 *   toujours '' quand la lecture s'arrête sur un stop).
 * `incomplete` : INCOMPLETE_CODON.IGNORE (défaut : le reste est rendu dans `remainder`, sans erreur)
 * ou INCOMPLETE_CODON.THROW (RangeError si un reste de 1 ou 2 nt subsiste).
 */
export function readCodons(rna, { start = 0, stopAtStop = true, incomplete = INCOMPLETE_CODON.IGNORE } = {}) {
  assertRna(rna, 'readCodons');
  if (!Number.isInteger(start) || start < 0) throw new RangeError(`readCodons : indice de départ entier ≥ 0 attendu, reçu « ${start} »`);
  if (!Object.values(INCOMPLETE_CODON).includes(incomplete)) {
    throw new RangeError(`readCodons : option incomplete inconnue « ${incomplete} »`);
  }
  let protein = '';
  let i = start;
  for (; i + 3 <= rna.length; i += 3) {
    const aa = GENETIC_CODE[rna.slice(i, i + 3)];
    protein += aa;
    if (stopAtStop && aa === STOP) return { protein, stopped: true, remainder: '' };
  }
  const remainder = rna.slice(Math.min(i, rna.length));
  if (remainder && incomplete === INCOMPLETE_CODON.THROW) {
    throw new RangeError(`readCodons : codon final incomplet « ${remainder} » (${remainder.length} nt)`);
  }
  return { protein, stopped: false, remainder };
}

/**
 * Traduit un ARN 5'→3' codon par codon à partir de `start` (indice 0) et renvoie la seule chaîne protéique.
 * S'arrête après le premier stop si `stopAtStop` (le stop est inclus sous forme '*').
 * Codon final incomplet : ignoré par défaut (les 1 ou 2 nt restants ne sont pas traduits) ;
 * avec { incomplete: INCOMPLETE_CODON.THROW }, lève une RangeError. Pour connaître le reste, voir readCodons.
 */
export function translateSequence(rna, { start = 0, stopAtStop = true, incomplete = INCOMPLETE_CODON.IGNORE } = {}) {
  assertRna(rna, 'translateSequence');
  return readCodons(rna, { start, stopAtStop, incomplete }).protein;
}

// Codes 3 lettres → 1 lettre (pour codonsFor).
const THREE_TO_ONE = Object.freeze({
  Ala: 'A', Arg: 'R', Asn: 'N', Asp: 'D', Cys: 'C', Gln: 'Q', Glu: 'E', Gly: 'G', His: 'H', Ile: 'I',
  Leu: 'L', Lys: 'K', Met: 'M', Phe: 'F', Pro: 'P', Ser: 'S', Thr: 'T', Trp: 'W', Tyr: 'Y', Val: 'V',
  Stop: '*', Ter: '*',
});

/** Codons ARN qui codent `aa` (code 1 lettre, code 3 lettres, ou '*' / 'Stop'). */
export function codonsFor(aa) {
  if (typeof aa !== 'string' || aa.length === 0) throw new RangeError(`codonsFor : acide aminé inconnu « ${aa} »`);
  const one = aa.length === 1 ? aa.toUpperCase() : THREE_TO_ONE[aa[0].toUpperCase() + aa.slice(1).toLowerCase()];
  if (!one) throw new RangeError(`codonsFor : acide aminé inconnu « ${aa} »`);
  const list = CODONS.filter((c) => GENETIC_CODE[c] === one);
  if (list.length === 0) throw new RangeError(`codonsFor : acide aminé inconnu « ${aa} »`);
  return list;
}

/**
 * Anticodon strictement complémentaire d'un codon, écrit 5'→3'.
 * Simplification : ignore l'appariement bancal (wobble) et les bases modifiées des ARNt réels.
 * Codon 5'-AUG-3' → anticodon 5'-CAU-3'.
 * Renvoie null pour un codon stop (UAA, UAG, UGA) : aucun ARNt ne le lit, c'est une protéine,
 * le facteur de terminaison eRF1, qui le reconnaît (docs/SCIENCE.md §3 étape 5c, §6 n° 11).
 */
export function anticodonFor(codon) {
  assertRna(codon, 'anticodonFor');
  if (codon.length !== 3) throw new RangeError(`anticodonFor : codon de 3 nt attendu, reçu « ${codon} »`);
  if (isStopCodon(codon)) return null;
  return reverse(complementRna(codon));
}

/**
 * Anticodons réels de quelques ARNt humains (docs/SCIENCE.md §3 étape 4) : `gene` est l'anticodon codé par le
 * gène (5'→3', GtRNAdb, génome hg38), `mature` celui de l'ARNt mûr, base 34 modifiée comprise (I : inosine,
 * désamination de A34 par ADAT2/ADAT3 ; Torres et al. 2015, PMID 25916855). Aucun gène d'ARNt-Ala d'anticodon GGC
 * jugé fonctionnel chez l'humain (ensemble de haute confiance de GtRNAdb) : le codon GCC est lu par l'ARNt-Ala(AGC), dont l'inosine 34 s'apparie au C (appariement bancal).
 */
export const HUMAN_TRNA = Object.freeze({
  AlaGCC: Object.freeze({ aa: 'A', codon: 'GCC', gene: 'AGC', mature: 'IGC' }),
  // chapitre 6 (docs/SCIENCE.md §3 étape 5b, « ARNt montrés à l'élongation ») : clé = acide aminé + codon lu ;
  // `gene` en lettres d'ADN (GtRNAdb), `mature` en lettres d'ARN. A34 → I34 pour les ARNt ANN (PMID 25916855).
  AlaGCA: Object.freeze({ aa: 'A', codon: 'GCA', gene: 'AGC', mature: 'IGC' }), // I•A (appariement bancal)
  LeuCUG: Object.freeze({ aa: 'L', codon: 'CUG', gene: 'CAG', mature: 'CAG' }),
  LeuCUC: Object.freeze({ aa: 'L', codon: 'CUC', gene: 'AAG', mature: 'IAG' }), // aucun gène Leu-GAG (hg38)
  TrpUGG: Object.freeze({ aa: 'W', codon: 'UGG', gene: 'CCA', mature: 'CCA' }),
  MetAUG: Object.freeze({ aa: 'M', codon: 'AUG', gene: 'CAT', mature: 'CAU' }),  // ARNt-Met d'élongation
  ArgCGC: Object.freeze({ aa: 'R', codon: 'CGC', gene: 'ACG', mature: 'ICG' }), // aucun gène Arg-GCG (hg38)
  GluGAG: Object.freeze({ aa: 'E', codon: 'GAG', gene: 'CTC', mature: 'CUC' }),
  // ARNt essayés et rejetés au site A (lisent un autre codon)
  LysAAG: Object.freeze({ aa: 'K', codon: 'AAG', gene: 'CTT', mature: 'CUU' }),
  GlyGGC: Object.freeze({ aa: 'G', codon: 'GGC', gene: 'GCC', mature: 'GCC' }),
  GlnCAG: Object.freeze({ aa: 'Q', codon: 'CAG', gene: 'CTG', mature: 'CUG' }),
  CysUGC: Object.freeze({ aa: 'C', codon: 'UGC', gene: 'GCA', mature: 'GCA' }),
  // chapitres 7 et 8 (docs/SCIENCE.md §3 étape 5b, « ARNt montrés aux chapitres 7 et 8 ») ; Asp, Tyr et Asn : G34
  // dessiné non modifié (la queuosine Q34, partielle, lit aussi le C : PMID 30093495)
  AspGAC: Object.freeze({ aa: 'D', codon: 'GAC', gene: 'GTC', mature: 'GUC' }),
  ValGUG: Object.freeze({ aa: 'V', codon: 'GUG', gene: 'CAC', mature: 'CAC' }),
  GlyGGG: Object.freeze({ aa: 'G', codon: 'GGG', gene: 'CCC', mature: 'CCC' }),
  TyrUAC: Object.freeze({ aa: 'Y', codon: 'UAC', gene: 'GTA', mature: 'GUA' }),
  AsnAAC: Object.freeze({ aa: 'N', codon: 'AAC', gene: 'GTT', mature: 'GUU' }),
  // début du chapitre 8 (codons 72, 73 et 76) : Pro-AGG (I34, lit CCU), Gly-GCC (G34·U, lit GGU), Ser-GCT (lit AGC)
  ProCCU: Object.freeze({ aa: 'P', codon: 'CCU', gene: 'AGG', mature: 'IGG' }),
  GlyGGU: Object.freeze({ aa: 'G', codon: 'GGU', gene: 'GCC', mature: 'GCC' }),
  SerAGC: Object.freeze({ aa: 'S', codon: 'AGC', gene: 'GCT', mature: 'GCU' }),
});

/** Bases d'un anticodon mûr : celles de l'ARN, plus l'inosine (I). */
export const ANTICODON_BASES = Object.freeze([...RNA_BASES, 'I']);

/**
 * Appariement base à base d'un codon et d'un anticodon (5'→3') : Watson-Crick, ou bancal en position 3 du codon
 * (G•U ; I•U, I•C, I•A ; règle de Crick 1966). Renvoie, pour chaque position du codon, 'wc', 'wobble' ou null.
 */
export function pairing(codon, anticodon53) {
  const WC = { A: 'U', U: 'A', G: 'C', C: 'G' };
  const aligned = reverse(anticodon53); // base 34 face à la 3e base du codon
  return codon.split('').map((b, k) => {
    const a = aligned[k];
    if (WC[b] === a) return 'wc';
    if (k === 2 && ((a === 'G' && b === 'U') || (a === 'U' && b === 'G') || (a === 'I' && 'UCA'.includes(b)))) return 'wobble';
    return null;
  });
}
