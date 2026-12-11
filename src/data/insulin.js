// FICHIER GÉNÉRÉ — NE PAS ÉDITER À LA MAIN.
// Généré par tools/gen-insulin-data.mjs à partir de docs/SCIENCE.md
// (sha256 f04dfffa335770c52b75f8f44139a4947c3f6cd08e0e4ceb8c6b517aa9a2c4f7).
// Source : NM_000207.3 (CDS 60..392), NP_000198.1, UniProt P01308 (sequence v1).
// Régénérer : node tools/gen-insulin-data.mjs

// Gel profond : les chapitres lisent ces données sans pouvoir les modifier.
function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

// Provenance des données.
export const SOURCE = deepFreeze({
  document: "docs/SCIENCE.md",
  documentSha256: "f04dfffa335770c52b75f8f44139a4947c3f6cd08e0e4ceb8c6b517aa9a2c4f7",
  mrna: "NM_000207.3",
  cds: "60..392",
  protein: "NP_000198.1",
  uniprot: "P01308 (sequence v1)",
});

// Identifiants des bases (avec version).
export const IDS = deepFreeze({
  ncbiGene: 3630,
  hgnc: "HGNC:6081",
  omim: "176730",
  genomic: "NC_000011.10 (GRCh38.p14)",
  refSeqGene: "NG_007114.1",
  mrna: "NM_000207.3",
  ensemblTranscript: "ENST00000381330.5",
  ensemblProtein: "ENSP00000370731.5",
  protein: "NP_000198.1",
  ccds: "CCDS7729.1",
  uniprot: "P01308",
  uniprotName: "INS_HUMAN",
  uniprotSequenceVersion: 1,
  uniprotEntryVersion: 285,
  pdb: "1MSO",
  pdbAssembly: 1,
});

// Les 111 codons du CDS (110 sens + stop UAG), §2.5.
// index 1–111 ; preproPos 1–110 (null pour le stop) ; proPos 1–86 (null : signal, stop) ;
// chain 'S'|'B'|'C'|'A' et chainIndex/chainLabel (null : paires dibasiques, stop) ;
// dnaCodon : brin codant 5'→3' ; rnaCodon : ARNm 5'→3' ; mrnaStart/mrnaEnd : positions dans NM_000207.3 ;
// cdsStart : 1er nt dans le CDS ; exons : exon(s) d'origine ; intronSplit : codon coupé par un intron.
export const CODONS = deepFreeze([
  { index: 1, preproPos: 1, proPos: null, chain: "S", chainIndex: 1, chainLabel: "S1", region: "signal", dnaCodon: "ATG", rnaCodon: "AUG", aa3: "Met", aa1: "M", mrnaStart: 60, mrnaEnd: 62, cdsStart: 1, exons: [2], intronSplit: null },
  { index: 2, preproPos: 2, proPos: null, chain: "S", chainIndex: 2, chainLabel: "S2", region: "signal", dnaCodon: "GCC", rnaCodon: "GCC", aa3: "Ala", aa1: "A", mrnaStart: 63, mrnaEnd: 65, cdsStart: 4, exons: [2], intronSplit: null },
  { index: 3, preproPos: 3, proPos: null, chain: "S", chainIndex: 3, chainLabel: "S3", region: "signal", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 66, mrnaEnd: 68, cdsStart: 7, exons: [2], intronSplit: null },
  { index: 4, preproPos: 4, proPos: null, chain: "S", chainIndex: 4, chainLabel: "S4", region: "signal", dnaCodon: "TGG", rnaCodon: "UGG", aa3: "Trp", aa1: "W", mrnaStart: 69, mrnaEnd: 71, cdsStart: 10, exons: [2], intronSplit: null },
  { index: 5, preproPos: 5, proPos: null, chain: "S", chainIndex: 5, chainLabel: "S5", region: "signal", dnaCodon: "ATG", rnaCodon: "AUG", aa3: "Met", aa1: "M", mrnaStart: 72, mrnaEnd: 74, cdsStart: 13, exons: [2], intronSplit: null },
  { index: 6, preproPos: 6, proPos: null, chain: "S", chainIndex: 6, chainLabel: "S6", region: "signal", dnaCodon: "CGC", rnaCodon: "CGC", aa3: "Arg", aa1: "R", mrnaStart: 75, mrnaEnd: 77, cdsStart: 16, exons: [2], intronSplit: null },
  { index: 7, preproPos: 7, proPos: null, chain: "S", chainIndex: 7, chainLabel: "S7", region: "signal", dnaCodon: "CTC", rnaCodon: "CUC", aa3: "Leu", aa1: "L", mrnaStart: 78, mrnaEnd: 80, cdsStart: 19, exons: [2], intronSplit: null },
  { index: 8, preproPos: 8, proPos: null, chain: "S", chainIndex: 8, chainLabel: "S8", region: "signal", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 81, mrnaEnd: 83, cdsStart: 22, exons: [2], intronSplit: null },
  { index: 9, preproPos: 9, proPos: null, chain: "S", chainIndex: 9, chainLabel: "S9", region: "signal", dnaCodon: "CCC", rnaCodon: "CCC", aa3: "Pro", aa1: "P", mrnaStart: 84, mrnaEnd: 86, cdsStart: 25, exons: [2], intronSplit: null },
  { index: 10, preproPos: 10, proPos: null, chain: "S", chainIndex: 10, chainLabel: "S10", region: "signal", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 87, mrnaEnd: 89, cdsStart: 28, exons: [2], intronSplit: null },
  { index: 11, preproPos: 11, proPos: null, chain: "S", chainIndex: 11, chainLabel: "S11", region: "signal", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 90, mrnaEnd: 92, cdsStart: 31, exons: [2], intronSplit: null },
  { index: 12, preproPos: 12, proPos: null, chain: "S", chainIndex: 12, chainLabel: "S12", region: "signal", dnaCodon: "GCG", rnaCodon: "GCG", aa3: "Ala", aa1: "A", mrnaStart: 93, mrnaEnd: 95, cdsStart: 34, exons: [2], intronSplit: null },
  { index: 13, preproPos: 13, proPos: null, chain: "S", chainIndex: 13, chainLabel: "S13", region: "signal", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 96, mrnaEnd: 98, cdsStart: 37, exons: [2], intronSplit: null },
  { index: 14, preproPos: 14, proPos: null, chain: "S", chainIndex: 14, chainLabel: "S14", region: "signal", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 99, mrnaEnd: 101, cdsStart: 40, exons: [2], intronSplit: null },
  { index: 15, preproPos: 15, proPos: null, chain: "S", chainIndex: 15, chainLabel: "S15", region: "signal", dnaCodon: "GCC", rnaCodon: "GCC", aa3: "Ala", aa1: "A", mrnaStart: 102, mrnaEnd: 104, cdsStart: 43, exons: [2], intronSplit: null },
  { index: 16, preproPos: 16, proPos: null, chain: "S", chainIndex: 16, chainLabel: "S16", region: "signal", dnaCodon: "CTC", rnaCodon: "CUC", aa3: "Leu", aa1: "L", mrnaStart: 105, mrnaEnd: 107, cdsStart: 46, exons: [2], intronSplit: null },
  { index: 17, preproPos: 17, proPos: null, chain: "S", chainIndex: 17, chainLabel: "S17", region: "signal", dnaCodon: "TGG", rnaCodon: "UGG", aa3: "Trp", aa1: "W", mrnaStart: 108, mrnaEnd: 110, cdsStart: 49, exons: [2], intronSplit: null },
  { index: 18, preproPos: 18, proPos: null, chain: "S", chainIndex: 18, chainLabel: "S18", region: "signal", dnaCodon: "GGA", rnaCodon: "GGA", aa3: "Gly", aa1: "G", mrnaStart: 111, mrnaEnd: 113, cdsStart: 52, exons: [2], intronSplit: null },
  { index: 19, preproPos: 19, proPos: null, chain: "S", chainIndex: 19, chainLabel: "S19", region: "signal", dnaCodon: "CCT", rnaCodon: "CCU", aa3: "Pro", aa1: "P", mrnaStart: 114, mrnaEnd: 116, cdsStart: 55, exons: [2], intronSplit: null },
  { index: 20, preproPos: 20, proPos: null, chain: "S", chainIndex: 20, chainLabel: "S20", region: "signal", dnaCodon: "GAC", rnaCodon: "GAC", aa3: "Asp", aa1: "D", mrnaStart: 117, mrnaEnd: 119, cdsStart: 58, exons: [2], intronSplit: null },
  { index: 21, preproPos: 21, proPos: null, chain: "S", chainIndex: 21, chainLabel: "S21", region: "signal", dnaCodon: "CCA", rnaCodon: "CCA", aa3: "Pro", aa1: "P", mrnaStart: 120, mrnaEnd: 122, cdsStart: 61, exons: [2], intronSplit: null },
  { index: 22, preproPos: 22, proPos: null, chain: "S", chainIndex: 22, chainLabel: "S22", region: "signal", dnaCodon: "GCC", rnaCodon: "GCC", aa3: "Ala", aa1: "A", mrnaStart: 123, mrnaEnd: 125, cdsStart: 64, exons: [2], intronSplit: null },
  { index: 23, preproPos: 23, proPos: null, chain: "S", chainIndex: 23, chainLabel: "S23", region: "signal", dnaCodon: "GCA", rnaCodon: "GCA", aa3: "Ala", aa1: "A", mrnaStart: 126, mrnaEnd: 128, cdsStart: 67, exons: [2], intronSplit: null },
  { index: 24, preproPos: 24, proPos: null, chain: "S", chainIndex: 24, chainLabel: "S24", region: "signal", dnaCodon: "GCC", rnaCodon: "GCC", aa3: "Ala", aa1: "A", mrnaStart: 129, mrnaEnd: 131, cdsStart: 70, exons: [2], intronSplit: null },
  { index: 25, preproPos: 25, proPos: 1, chain: "B", chainIndex: 1, chainLabel: "B1", region: "bChain", dnaCodon: "TTT", rnaCodon: "UUU", aa3: "Phe", aa1: "F", mrnaStart: 132, mrnaEnd: 134, cdsStart: 73, exons: [2], intronSplit: null },
  { index: 26, preproPos: 26, proPos: 2, chain: "B", chainIndex: 2, chainLabel: "B2", region: "bChain", dnaCodon: "GTG", rnaCodon: "GUG", aa3: "Val", aa1: "V", mrnaStart: 135, mrnaEnd: 137, cdsStart: 76, exons: [2], intronSplit: null },
  { index: 27, preproPos: 27, proPos: 3, chain: "B", chainIndex: 3, chainLabel: "B3", region: "bChain", dnaCodon: "AAC", rnaCodon: "AAC", aa3: "Asn", aa1: "N", mrnaStart: 138, mrnaEnd: 140, cdsStart: 79, exons: [2], intronSplit: null },
  { index: 28, preproPos: 28, proPos: 4, chain: "B", chainIndex: 4, chainLabel: "B4", region: "bChain", dnaCodon: "CAA", rnaCodon: "CAA", aa3: "Gln", aa1: "Q", mrnaStart: 141, mrnaEnd: 143, cdsStart: 82, exons: [2], intronSplit: null },
  { index: 29, preproPos: 29, proPos: 5, chain: "B", chainIndex: 5, chainLabel: "B5", region: "bChain", dnaCodon: "CAC", rnaCodon: "CAC", aa3: "His", aa1: "H", mrnaStart: 144, mrnaEnd: 146, cdsStart: 85, exons: [2], intronSplit: null },
  { index: 30, preproPos: 30, proPos: 6, chain: "B", chainIndex: 6, chainLabel: "B6", region: "bChain", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 147, mrnaEnd: 149, cdsStart: 88, exons: [2], intronSplit: null },
  { index: 31, preproPos: 31, proPos: 7, chain: "B", chainIndex: 7, chainLabel: "B7", region: "bChain", dnaCodon: "TGC", rnaCodon: "UGC", aa3: "Cys", aa1: "C", mrnaStart: 150, mrnaEnd: 152, cdsStart: 91, exons: [2], intronSplit: null },
  { index: 32, preproPos: 32, proPos: 8, chain: "B", chainIndex: 8, chainLabel: "B8", region: "bChain", dnaCodon: "GGC", rnaCodon: "GGC", aa3: "Gly", aa1: "G", mrnaStart: 153, mrnaEnd: 155, cdsStart: 94, exons: [2], intronSplit: null },
  { index: 33, preproPos: 33, proPos: 9, chain: "B", chainIndex: 9, chainLabel: "B9", region: "bChain", dnaCodon: "TCA", rnaCodon: "UCA", aa3: "Ser", aa1: "S", mrnaStart: 156, mrnaEnd: 158, cdsStart: 97, exons: [2], intronSplit: null },
  { index: 34, preproPos: 34, proPos: 10, chain: "B", chainIndex: 10, chainLabel: "B10", region: "bChain", dnaCodon: "CAC", rnaCodon: "CAC", aa3: "His", aa1: "H", mrnaStart: 159, mrnaEnd: 161, cdsStart: 100, exons: [2], intronSplit: null },
  { index: 35, preproPos: 35, proPos: 11, chain: "B", chainIndex: 11, chainLabel: "B11", region: "bChain", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 162, mrnaEnd: 164, cdsStart: 103, exons: [2], intronSplit: null },
  { index: 36, preproPos: 36, proPos: 12, chain: "B", chainIndex: 12, chainLabel: "B12", region: "bChain", dnaCodon: "GTG", rnaCodon: "GUG", aa3: "Val", aa1: "V", mrnaStart: 165, mrnaEnd: 167, cdsStart: 106, exons: [2], intronSplit: null },
  { index: 37, preproPos: 37, proPos: 13, chain: "B", chainIndex: 13, chainLabel: "B13", region: "bChain", dnaCodon: "GAA", rnaCodon: "GAA", aa3: "Glu", aa1: "E", mrnaStart: 168, mrnaEnd: 170, cdsStart: 109, exons: [2], intronSplit: null },
  { index: 38, preproPos: 38, proPos: 14, chain: "B", chainIndex: 14, chainLabel: "B14", region: "bChain", dnaCodon: "GCT", rnaCodon: "GCU", aa3: "Ala", aa1: "A", mrnaStart: 171, mrnaEnd: 173, cdsStart: 112, exons: [2], intronSplit: null },
  { index: 39, preproPos: 39, proPos: 15, chain: "B", chainIndex: 15, chainLabel: "B15", region: "bChain", dnaCodon: "CTC", rnaCodon: "CUC", aa3: "Leu", aa1: "L", mrnaStart: 174, mrnaEnd: 176, cdsStart: 115, exons: [2], intronSplit: null },
  { index: 40, preproPos: 40, proPos: 16, chain: "B", chainIndex: 16, chainLabel: "B16", region: "bChain", dnaCodon: "TAC", rnaCodon: "UAC", aa3: "Tyr", aa1: "Y", mrnaStart: 177, mrnaEnd: 179, cdsStart: 118, exons: [2], intronSplit: null },
  { index: 41, preproPos: 41, proPos: 17, chain: "B", chainIndex: 17, chainLabel: "B17", region: "bChain", dnaCodon: "CTA", rnaCodon: "CUA", aa3: "Leu", aa1: "L", mrnaStart: 180, mrnaEnd: 182, cdsStart: 121, exons: [2], intronSplit: null },
  { index: 42, preproPos: 42, proPos: 18, chain: "B", chainIndex: 18, chainLabel: "B18", region: "bChain", dnaCodon: "GTG", rnaCodon: "GUG", aa3: "Val", aa1: "V", mrnaStart: 183, mrnaEnd: 185, cdsStart: 124, exons: [2], intronSplit: null },
  { index: 43, preproPos: 43, proPos: 19, chain: "B", chainIndex: 19, chainLabel: "B19", region: "bChain", dnaCodon: "TGC", rnaCodon: "UGC", aa3: "Cys", aa1: "C", mrnaStart: 186, mrnaEnd: 188, cdsStart: 127, exons: [2], intronSplit: null },
  { index: 44, preproPos: 44, proPos: 20, chain: "B", chainIndex: 20, chainLabel: "B20", region: "bChain", dnaCodon: "GGG", rnaCodon: "GGG", aa3: "Gly", aa1: "G", mrnaStart: 189, mrnaEnd: 191, cdsStart: 130, exons: [2], intronSplit: null },
  { index: 45, preproPos: 45, proPos: 21, chain: "B", chainIndex: 21, chainLabel: "B21", region: "bChain", dnaCodon: "GAA", rnaCodon: "GAA", aa3: "Glu", aa1: "E", mrnaStart: 192, mrnaEnd: 194, cdsStart: 133, exons: [2], intronSplit: null },
  { index: 46, preproPos: 46, proPos: 22, chain: "B", chainIndex: 22, chainLabel: "B22", region: "bChain", dnaCodon: "CGA", rnaCodon: "CGA", aa3: "Arg", aa1: "R", mrnaStart: 195, mrnaEnd: 197, cdsStart: 136, exons: [2], intronSplit: null },
  { index: 47, preproPos: 47, proPos: 23, chain: "B", chainIndex: 23, chainLabel: "B23", region: "bChain", dnaCodon: "GGC", rnaCodon: "GGC", aa3: "Gly", aa1: "G", mrnaStart: 198, mrnaEnd: 200, cdsStart: 139, exons: [2], intronSplit: null },
  { index: 48, preproPos: 48, proPos: 24, chain: "B", chainIndex: 24, chainLabel: "B24", region: "bChain", dnaCodon: "TTC", rnaCodon: "UUC", aa3: "Phe", aa1: "F", mrnaStart: 201, mrnaEnd: 203, cdsStart: 142, exons: [2], intronSplit: null },
  { index: 49, preproPos: 49, proPos: 25, chain: "B", chainIndex: 25, chainLabel: "B25", region: "bChain", dnaCodon: "TTC", rnaCodon: "UUC", aa3: "Phe", aa1: "F", mrnaStart: 204, mrnaEnd: 206, cdsStart: 145, exons: [2], intronSplit: null },
  { index: 50, preproPos: 50, proPos: 26, chain: "B", chainIndex: 26, chainLabel: "B26", region: "bChain", dnaCodon: "TAC", rnaCodon: "UAC", aa3: "Tyr", aa1: "Y", mrnaStart: 207, mrnaEnd: 209, cdsStart: 148, exons: [2], intronSplit: null },
  { index: 51, preproPos: 51, proPos: 27, chain: "B", chainIndex: 27, chainLabel: "B27", region: "bChain", dnaCodon: "ACA", rnaCodon: "ACA", aa3: "Thr", aa1: "T", mrnaStart: 210, mrnaEnd: 212, cdsStart: 151, exons: [2], intronSplit: null },
  { index: 52, preproPos: 52, proPos: 28, chain: "B", chainIndex: 28, chainLabel: "B28", region: "bChain", dnaCodon: "CCC", rnaCodon: "CCC", aa3: "Pro", aa1: "P", mrnaStart: 213, mrnaEnd: 215, cdsStart: 154, exons: [2], intronSplit: null },
  { index: 53, preproPos: 53, proPos: 29, chain: "B", chainIndex: 29, chainLabel: "B29", region: "bChain", dnaCodon: "AAG", rnaCodon: "AAG", aa3: "Lys", aa1: "K", mrnaStart: 216, mrnaEnd: 218, cdsStart: 157, exons: [2], intronSplit: null },
  { index: 54, preproPos: 54, proPos: 30, chain: "B", chainIndex: 30, chainLabel: "B30", region: "bChain", dnaCodon: "ACC", rnaCodon: "ACC", aa3: "Thr", aa1: "T", mrnaStart: 219, mrnaEnd: 221, cdsStart: 160, exons: [2], intronSplit: null },
  { index: 55, preproPos: 55, proPos: 31, chain: null, chainIndex: null, chainLabel: null, region: "bcJunction", dnaCodon: "CGC", rnaCodon: "CGC", aa3: "Arg", aa1: "R", mrnaStart: 222, mrnaEnd: 224, cdsStart: 163, exons: [2], intronSplit: null },
  { index: 56, preproPos: 56, proPos: 32, chain: null, chainIndex: null, chainLabel: null, region: "bcJunction", dnaCodon: "CGG", rnaCodon: "CGG", aa3: "Arg", aa1: "R", mrnaStart: 225, mrnaEnd: 227, cdsStart: 166, exons: [2], intronSplit: null },
  { index: 57, preproPos: 57, proPos: 33, chain: "C", chainIndex: 1, chainLabel: "C1", region: "cPeptide", dnaCodon: "GAG", rnaCodon: "GAG", aa3: "Glu", aa1: "E", mrnaStart: 228, mrnaEnd: 230, cdsStart: 169, exons: [2], intronSplit: null },
  { index: 58, preproPos: 58, proPos: 34, chain: "C", chainIndex: 2, chainLabel: "C2", region: "cPeptide", dnaCodon: "GCA", rnaCodon: "GCA", aa3: "Ala", aa1: "A", mrnaStart: 231, mrnaEnd: 233, cdsStart: 172, exons: [2], intronSplit: null },
  { index: 59, preproPos: 59, proPos: 35, chain: "C", chainIndex: 3, chainLabel: "C3", region: "cPeptide", dnaCodon: "GAG", rnaCodon: "GAG", aa3: "Glu", aa1: "E", mrnaStart: 234, mrnaEnd: 236, cdsStart: 175, exons: [2], intronSplit: null },
  { index: 60, preproPos: 60, proPos: 36, chain: "C", chainIndex: 4, chainLabel: "C4", region: "cPeptide", dnaCodon: "GAC", rnaCodon: "GAC", aa3: "Asp", aa1: "D", mrnaStart: 237, mrnaEnd: 239, cdsStart: 178, exons: [2], intronSplit: null },
  { index: 61, preproPos: 61, proPos: 37, chain: "C", chainIndex: 5, chainLabel: "C5", region: "cPeptide", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 240, mrnaEnd: 242, cdsStart: 181, exons: [2], intronSplit: null },
  { index: 62, preproPos: 62, proPos: 38, chain: "C", chainIndex: 6, chainLabel: "C6", region: "cPeptide", dnaCodon: "CAG", rnaCodon: "CAG", aa3: "Gln", aa1: "Q", mrnaStart: 243, mrnaEnd: 245, cdsStart: 184, exons: [2], intronSplit: null },
  { index: 63, preproPos: 63, proPos: 39, chain: "C", chainIndex: 7, chainLabel: "C7", region: "cPeptide", dnaCodon: "GTG", rnaCodon: "GUG", aa3: "Val", aa1: "V", mrnaStart: 246, mrnaEnd: 248, cdsStart: 187, exons: [2, 3], intronSplit: { intron: 2, phase: 1, ntBefore: 1, ntAfter: 2 } },
  { index: 64, preproPos: 64, proPos: 40, chain: "C", chainIndex: 8, chainLabel: "C8", region: "cPeptide", dnaCodon: "GGG", rnaCodon: "GGG", aa3: "Gly", aa1: "G", mrnaStart: 249, mrnaEnd: 251, cdsStart: 190, exons: [3], intronSplit: null },
  { index: 65, preproPos: 65, proPos: 41, chain: "C", chainIndex: 9, chainLabel: "C9", region: "cPeptide", dnaCodon: "CAG", rnaCodon: "CAG", aa3: "Gln", aa1: "Q", mrnaStart: 252, mrnaEnd: 254, cdsStart: 193, exons: [3], intronSplit: null },
  { index: 66, preproPos: 66, proPos: 42, chain: "C", chainIndex: 10, chainLabel: "C10", region: "cPeptide", dnaCodon: "GTG", rnaCodon: "GUG", aa3: "Val", aa1: "V", mrnaStart: 255, mrnaEnd: 257, cdsStart: 196, exons: [3], intronSplit: null },
  { index: 67, preproPos: 67, proPos: 43, chain: "C", chainIndex: 11, chainLabel: "C11", region: "cPeptide", dnaCodon: "GAG", rnaCodon: "GAG", aa3: "Glu", aa1: "E", mrnaStart: 258, mrnaEnd: 260, cdsStart: 199, exons: [3], intronSplit: null },
  { index: 68, preproPos: 68, proPos: 44, chain: "C", chainIndex: 12, chainLabel: "C12", region: "cPeptide", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 261, mrnaEnd: 263, cdsStart: 202, exons: [3], intronSplit: null },
  { index: 69, preproPos: 69, proPos: 45, chain: "C", chainIndex: 13, chainLabel: "C13", region: "cPeptide", dnaCodon: "GGC", rnaCodon: "GGC", aa3: "Gly", aa1: "G", mrnaStart: 264, mrnaEnd: 266, cdsStart: 205, exons: [3], intronSplit: null },
  { index: 70, preproPos: 70, proPos: 46, chain: "C", chainIndex: 14, chainLabel: "C14", region: "cPeptide", dnaCodon: "GGG", rnaCodon: "GGG", aa3: "Gly", aa1: "G", mrnaStart: 267, mrnaEnd: 269, cdsStart: 208, exons: [3], intronSplit: null },
  { index: 71, preproPos: 71, proPos: 47, chain: "C", chainIndex: 15, chainLabel: "C15", region: "cPeptide", dnaCodon: "GGC", rnaCodon: "GGC", aa3: "Gly", aa1: "G", mrnaStart: 270, mrnaEnd: 272, cdsStart: 211, exons: [3], intronSplit: null },
  { index: 72, preproPos: 72, proPos: 48, chain: "C", chainIndex: 16, chainLabel: "C16", region: "cPeptide", dnaCodon: "CCT", rnaCodon: "CCU", aa3: "Pro", aa1: "P", mrnaStart: 273, mrnaEnd: 275, cdsStart: 214, exons: [3], intronSplit: null },
  { index: 73, preproPos: 73, proPos: 49, chain: "C", chainIndex: 17, chainLabel: "C17", region: "cPeptide", dnaCodon: "GGT", rnaCodon: "GGU", aa3: "Gly", aa1: "G", mrnaStart: 276, mrnaEnd: 278, cdsStart: 217, exons: [3], intronSplit: null },
  { index: 74, preproPos: 74, proPos: 50, chain: "C", chainIndex: 18, chainLabel: "C18", region: "cPeptide", dnaCodon: "GCA", rnaCodon: "GCA", aa3: "Ala", aa1: "A", mrnaStart: 279, mrnaEnd: 281, cdsStart: 220, exons: [3], intronSplit: null },
  { index: 75, preproPos: 75, proPos: 51, chain: "C", chainIndex: 19, chainLabel: "C19", region: "cPeptide", dnaCodon: "GGC", rnaCodon: "GGC", aa3: "Gly", aa1: "G", mrnaStart: 282, mrnaEnd: 284, cdsStart: 223, exons: [3], intronSplit: null },
  { index: 76, preproPos: 76, proPos: 52, chain: "C", chainIndex: 20, chainLabel: "C20", region: "cPeptide", dnaCodon: "AGC", rnaCodon: "AGC", aa3: "Ser", aa1: "S", mrnaStart: 285, mrnaEnd: 287, cdsStart: 226, exons: [3], intronSplit: null },
  { index: 77, preproPos: 77, proPos: 53, chain: "C", chainIndex: 21, chainLabel: "C21", region: "cPeptide", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 288, mrnaEnd: 290, cdsStart: 229, exons: [3], intronSplit: null },
  { index: 78, preproPos: 78, proPos: 54, chain: "C", chainIndex: 22, chainLabel: "C22", region: "cPeptide", dnaCodon: "CAG", rnaCodon: "CAG", aa3: "Gln", aa1: "Q", mrnaStart: 291, mrnaEnd: 293, cdsStart: 232, exons: [3], intronSplit: null },
  { index: 79, preproPos: 79, proPos: 55, chain: "C", chainIndex: 23, chainLabel: "C23", region: "cPeptide", dnaCodon: "CCC", rnaCodon: "CCC", aa3: "Pro", aa1: "P", mrnaStart: 294, mrnaEnd: 296, cdsStart: 235, exons: [3], intronSplit: null },
  { index: 80, preproPos: 80, proPos: 56, chain: "C", chainIndex: 24, chainLabel: "C24", region: "cPeptide", dnaCodon: "TTG", rnaCodon: "UUG", aa3: "Leu", aa1: "L", mrnaStart: 297, mrnaEnd: 299, cdsStart: 238, exons: [3], intronSplit: null },
  { index: 81, preproPos: 81, proPos: 57, chain: "C", chainIndex: 25, chainLabel: "C25", region: "cPeptide", dnaCodon: "GCC", rnaCodon: "GCC", aa3: "Ala", aa1: "A", mrnaStart: 300, mrnaEnd: 302, cdsStart: 241, exons: [3], intronSplit: null },
  { index: 82, preproPos: 82, proPos: 58, chain: "C", chainIndex: 26, chainLabel: "C26", region: "cPeptide", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 303, mrnaEnd: 305, cdsStart: 244, exons: [3], intronSplit: null },
  { index: 83, preproPos: 83, proPos: 59, chain: "C", chainIndex: 27, chainLabel: "C27", region: "cPeptide", dnaCodon: "GAG", rnaCodon: "GAG", aa3: "Glu", aa1: "E", mrnaStart: 306, mrnaEnd: 308, cdsStart: 247, exons: [3], intronSplit: null },
  { index: 84, preproPos: 84, proPos: 60, chain: "C", chainIndex: 28, chainLabel: "C28", region: "cPeptide", dnaCodon: "GGG", rnaCodon: "GGG", aa3: "Gly", aa1: "G", mrnaStart: 309, mrnaEnd: 311, cdsStart: 250, exons: [3], intronSplit: null },
  { index: 85, preproPos: 85, proPos: 61, chain: "C", chainIndex: 29, chainLabel: "C29", region: "cPeptide", dnaCodon: "TCC", rnaCodon: "UCC", aa3: "Ser", aa1: "S", mrnaStart: 312, mrnaEnd: 314, cdsStart: 253, exons: [3], intronSplit: null },
  { index: 86, preproPos: 86, proPos: 62, chain: "C", chainIndex: 30, chainLabel: "C30", region: "cPeptide", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 315, mrnaEnd: 317, cdsStart: 256, exons: [3], intronSplit: null },
  { index: 87, preproPos: 87, proPos: 63, chain: "C", chainIndex: 31, chainLabel: "C31", region: "cPeptide", dnaCodon: "CAG", rnaCodon: "CAG", aa3: "Gln", aa1: "Q", mrnaStart: 318, mrnaEnd: 320, cdsStart: 259, exons: [3], intronSplit: null },
  { index: 88, preproPos: 88, proPos: 64, chain: null, chainIndex: null, chainLabel: null, region: "caJunction", dnaCodon: "AAG", rnaCodon: "AAG", aa3: "Lys", aa1: "K", mrnaStart: 321, mrnaEnd: 323, cdsStart: 262, exons: [3], intronSplit: null },
  { index: 89, preproPos: 89, proPos: 65, chain: null, chainIndex: null, chainLabel: null, region: "caJunction", dnaCodon: "CGT", rnaCodon: "CGU", aa3: "Arg", aa1: "R", mrnaStart: 324, mrnaEnd: 326, cdsStart: 265, exons: [3], intronSplit: null },
  { index: 90, preproPos: 90, proPos: 66, chain: "A", chainIndex: 1, chainLabel: "A1", region: "aChain", dnaCodon: "GGC", rnaCodon: "GGC", aa3: "Gly", aa1: "G", mrnaStart: 327, mrnaEnd: 329, cdsStart: 268, exons: [3], intronSplit: null },
  { index: 91, preproPos: 91, proPos: 67, chain: "A", chainIndex: 2, chainLabel: "A2", region: "aChain", dnaCodon: "ATT", rnaCodon: "AUU", aa3: "Ile", aa1: "I", mrnaStart: 330, mrnaEnd: 332, cdsStart: 271, exons: [3], intronSplit: null },
  { index: 92, preproPos: 92, proPos: 68, chain: "A", chainIndex: 3, chainLabel: "A3", region: "aChain", dnaCodon: "GTG", rnaCodon: "GUG", aa3: "Val", aa1: "V", mrnaStart: 333, mrnaEnd: 335, cdsStart: 274, exons: [3], intronSplit: null },
  { index: 93, preproPos: 93, proPos: 69, chain: "A", chainIndex: 4, chainLabel: "A4", region: "aChain", dnaCodon: "GAA", rnaCodon: "GAA", aa3: "Glu", aa1: "E", mrnaStart: 336, mrnaEnd: 338, cdsStart: 277, exons: [3], intronSplit: null },
  { index: 94, preproPos: 94, proPos: 70, chain: "A", chainIndex: 5, chainLabel: "A5", region: "aChain", dnaCodon: "CAA", rnaCodon: "CAA", aa3: "Gln", aa1: "Q", mrnaStart: 339, mrnaEnd: 341, cdsStart: 280, exons: [3], intronSplit: null },
  { index: 95, preproPos: 95, proPos: 71, chain: "A", chainIndex: 6, chainLabel: "A6", region: "aChain", dnaCodon: "TGC", rnaCodon: "UGC", aa3: "Cys", aa1: "C", mrnaStart: 342, mrnaEnd: 344, cdsStart: 283, exons: [3], intronSplit: null },
  { index: 96, preproPos: 96, proPos: 72, chain: "A", chainIndex: 7, chainLabel: "A7", region: "aChain", dnaCodon: "TGT", rnaCodon: "UGU", aa3: "Cys", aa1: "C", mrnaStart: 345, mrnaEnd: 347, cdsStart: 286, exons: [3], intronSplit: null },
  { index: 97, preproPos: 97, proPos: 73, chain: "A", chainIndex: 8, chainLabel: "A8", region: "aChain", dnaCodon: "ACC", rnaCodon: "ACC", aa3: "Thr", aa1: "T", mrnaStart: 348, mrnaEnd: 350, cdsStart: 289, exons: [3], intronSplit: null },
  { index: 98, preproPos: 98, proPos: 74, chain: "A", chainIndex: 9, chainLabel: "A9", region: "aChain", dnaCodon: "AGC", rnaCodon: "AGC", aa3: "Ser", aa1: "S", mrnaStart: 351, mrnaEnd: 353, cdsStart: 292, exons: [3], intronSplit: null },
  { index: 99, preproPos: 99, proPos: 75, chain: "A", chainIndex: 10, chainLabel: "A10", region: "aChain", dnaCodon: "ATC", rnaCodon: "AUC", aa3: "Ile", aa1: "I", mrnaStart: 354, mrnaEnd: 356, cdsStart: 295, exons: [3], intronSplit: null },
  { index: 100, preproPos: 100, proPos: 76, chain: "A", chainIndex: 11, chainLabel: "A11", region: "aChain", dnaCodon: "TGC", rnaCodon: "UGC", aa3: "Cys", aa1: "C", mrnaStart: 357, mrnaEnd: 359, cdsStart: 298, exons: [3], intronSplit: null },
  { index: 101, preproPos: 101, proPos: 77, chain: "A", chainIndex: 12, chainLabel: "A12", region: "aChain", dnaCodon: "TCC", rnaCodon: "UCC", aa3: "Ser", aa1: "S", mrnaStart: 360, mrnaEnd: 362, cdsStart: 301, exons: [3], intronSplit: null },
  { index: 102, preproPos: 102, proPos: 78, chain: "A", chainIndex: 13, chainLabel: "A13", region: "aChain", dnaCodon: "CTC", rnaCodon: "CUC", aa3: "Leu", aa1: "L", mrnaStart: 363, mrnaEnd: 365, cdsStart: 304, exons: [3], intronSplit: null },
  { index: 103, preproPos: 103, proPos: 79, chain: "A", chainIndex: 14, chainLabel: "A14", region: "aChain", dnaCodon: "TAC", rnaCodon: "UAC", aa3: "Tyr", aa1: "Y", mrnaStart: 366, mrnaEnd: 368, cdsStart: 307, exons: [3], intronSplit: null },
  { index: 104, preproPos: 104, proPos: 80, chain: "A", chainIndex: 15, chainLabel: "A15", region: "aChain", dnaCodon: "CAG", rnaCodon: "CAG", aa3: "Gln", aa1: "Q", mrnaStart: 369, mrnaEnd: 371, cdsStart: 310, exons: [3], intronSplit: null },
  { index: 105, preproPos: 105, proPos: 81, chain: "A", chainIndex: 16, chainLabel: "A16", region: "aChain", dnaCodon: "CTG", rnaCodon: "CUG", aa3: "Leu", aa1: "L", mrnaStart: 372, mrnaEnd: 374, cdsStart: 313, exons: [3], intronSplit: null },
  { index: 106, preproPos: 106, proPos: 82, chain: "A", chainIndex: 17, chainLabel: "A17", region: "aChain", dnaCodon: "GAG", rnaCodon: "GAG", aa3: "Glu", aa1: "E", mrnaStart: 375, mrnaEnd: 377, cdsStart: 316, exons: [3], intronSplit: null },
  { index: 107, preproPos: 107, proPos: 83, chain: "A", chainIndex: 18, chainLabel: "A18", region: "aChain", dnaCodon: "AAC", rnaCodon: "AAC", aa3: "Asn", aa1: "N", mrnaStart: 378, mrnaEnd: 380, cdsStart: 319, exons: [3], intronSplit: null },
  { index: 108, preproPos: 108, proPos: 84, chain: "A", chainIndex: 19, chainLabel: "A19", region: "aChain", dnaCodon: "TAC", rnaCodon: "UAC", aa3: "Tyr", aa1: "Y", mrnaStart: 381, mrnaEnd: 383, cdsStart: 322, exons: [3], intronSplit: null },
  { index: 109, preproPos: 109, proPos: 85, chain: "A", chainIndex: 20, chainLabel: "A20", region: "aChain", dnaCodon: "TGC", rnaCodon: "UGC", aa3: "Cys", aa1: "C", mrnaStart: 384, mrnaEnd: 386, cdsStart: 325, exons: [3], intronSplit: null },
  { index: 110, preproPos: 110, proPos: 86, chain: "A", chainIndex: 21, chainLabel: "A21", region: "aChain", dnaCodon: "AAC", rnaCodon: "AAC", aa3: "Asn", aa1: "N", mrnaStart: 387, mrnaEnd: 389, cdsStart: 328, exons: [3], intronSplit: null },
  { index: 111, preproPos: null, proPos: null, chain: null, chainIndex: null, chainLabel: null, region: "stop", dnaCodon: "TAG", rnaCodon: "UAG", aa3: "Stop", aa1: "*", mrnaStart: 390, mrnaEnd: 392, cdsStart: 331, exons: [3], intronSplit: null },
]);

// Séquences complètes. direction '5to3' : gauche = 5' ; '3to5' : gauche = 3' ; 'NtoC' : protéine.
// cdsTemplateDna : brin matrice écrit 5'→3' (complément inverse du brin codant) ;
// cdsTemplateDnaAligned : le même brin écrit 3'→5', base à base sous le brin codant.
export const SEQUENCES = deepFreeze({
  cdsCodingDna: {
    seq: "ATGGCCCTGTGGATGCGCCTCCTGCCCCTGCTGGCGCTGCTGGCCCTCTGGGGACCTGACCCAGCCGCAGCCTTTGTGAACCAACACCTGTGCGGCTCACACCTGGTGGAAGCTCTCTACCTAGTGTGCGGGGAACGAGGCTTCTTCTACACACCCAAGACCCGCCGGGAGGCAGAGGACCTGCAGGTGGGGCAGGTGGAGCTGGGCGGGGGCCCTGGTGCAGGCAGCCTGCAGCCCTTGGCCCTGGAGGGGTCCCTGCAGAAGCGTGGCATTGTGGAACAATGCTGTACCAGCATCTGCTCCCTCTACCAGCTGGAGAACTACTGCAACTAG",
    molecule: "DNA",
    strand: "coding",
    direction: "5to3",
  },
  cdsTemplateDna: {
    seq: "CTAGTTGCAGTAGTTCTCCAGCTGGTAGAGGGAGCAGATGCTGGTACAGCATTGTTCCACAATGCCACGCTTCTGCAGGGACCCCTCCAGGGCCAAGGGCTGCAGGCTGCCTGCACCAGGGCCCCCGCCCAGCTCCACCTGCCCCACCTGCAGGTCCTCTGCCTCCCGGCGGGTCTTGGGTGTGTAGAAGAAGCCTCGTTCCCCGCACACTAGGTAGAGAGCTTCCACCAGGTGTGAGCCGCACAGGTGTTGGTTCACAAAGGCTGCGGCTGGGTCAGGTCCCCAGAGGGCCAGCAGCGCCAGCAGGGGCAGGAGGCGCATCCACAGGGCCAT",
    molecule: "DNA",
    strand: "template",
    direction: "5to3",
  },
  cdsTemplateDnaAligned: {
    seq: "TACCGGGACACCTACGCGGAGGACGGGGACGACCGCGACGACCGGGAGACCCCTGGACTGGGTCGGCGTCGGAAACACTTGGTTGTGGACACGCCGAGTGTGGACCACCTTCGAGAGATGGATCACACGCCCCTTGCTCCGAAGAAGATGTGTGGGTTCTGGGCGGCCCTCCGTCTCCTGGACGTCCACCCCGTCCACCTCGACCCGCCCCCGGGACCACGTCCGTCGGACGTCGGGAACCGGGACCTCCCCAGGGACGTCTTCGCACCGTAACACCTTGTTACGACATGGTCGTAGACGAGGGAGATGGTCGACCTCTTGATGACGTTGATC",
    molecule: "DNA",
    strand: "template",
    direction: "3to5",
  },
  cdsMrna: {
    seq: "AUGGCCCUGUGGAUGCGCCUCCUGCCCCUGCUGGCGCUGCUGGCCCUCUGGGGACCUGACCCAGCCGCAGCCUUUGUGAACCAACACCUGUGCGGCUCACACCUGGUGGAAGCUCUCUACCUAGUGUGCGGGGAACGAGGCUUCUUCUACACACCCAAGACCCGCCGGGAGGCAGAGGACCUGCAGGUGGGGCAGGUGGAGCUGGGCGGGGGCCCUGGUGCAGGCAGCCUGCAGCCCUUGGCCCUGGAGGGGUCCCUGCAGAAGCGUGGCAUUGUGGAACAAUGCUGUACCAGCAUCUGCUCCCUCUACCAGCUGGAGAACUACUGCAACUAG",
    molecule: "RNA",
    direction: "5to3",
  },
  mrna: {
    seq: "AGCCCUCCAGGACAGGCUGCAUCAGAAGAGGCCAUCAAGCAGAUCACUGUCCUUCUGCCAUGGCCCUGUGGAUGCGCCUCCUGCCCCUGCUGGCGCUGCUGGCCCUCUGGGGACCUGACCCAGCCGCAGCCUUUGUGAACCAACACCUGUGCGGCUCACACCUGGUGGAAGCUCUCUACCUAGUGUGCGGGGAACGAGGCUUCUUCUACACACCCAAGACCCGCCGGGAGGCAGAGGACCUGCAGGUGGGGCAGGUGGAGCUGGGCGGGGGCCCUGGUGCAGGCAGCCUGCAGCCCUUGGCCCUGGAGGGGUCCCUGCAGAAGCGUGGCAUUGUGGAACAAUGCUGUACCAGCAUCUGCUCCCUCUACCAGCUGGAGAACUACUGCAACUAGACGCAGCCCGCAGGCAGCCCCACACCCGCCGCCUCCUGCACCGAGAGAGAUGGAAUAAAGCCCUUGAACCAGC",
    molecule: "RNA",
    direction: "5to3",
    excludes: ["cap", "polyATail"],
  },
  preproinsulin: {
    seq: "MALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKTRREAEDLQVGQVELGGGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCN",
    molecule: "protein",
    direction: "NtoC",
  },
  proinsulin: {
    seq: "FVNQHLCGSHLVEALYLVCGERGFFYTPKTRREAEDLQVGQVELGGGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCN",
    molecule: "protein",
    direction: "NtoC",
  },
  signalPeptide: { seq: "MALWMRLLPLLALLALWGPDPAAA", molecule: "protein", direction: "NtoC" },
  bChain: { seq: "FVNQHLCGSHLVEALYLVCGERGFFYTPKT", molecule: "protein", direction: "NtoC" },
  cPeptide: { seq: "EAEDLQVGQVELGGGPGAGSLQPLALEGSLQ", molecule: "protein", direction: "NtoC" },
  aChain: { seq: "GIVEQCCTSICSLYQLENYCN", molecule: "protein", direction: "NtoC" },
});

// ARNm mature NM_000207.3 (sans coiffe ni queue poly(A)), positions 1-based incluses.
export const MRNA = deepFreeze({
  accession: "NM_000207.3",
  length: 465,
  utr5: { start: 1, end: 59, key: "data.region.utr5" },
  cds: { start: 60, end: 392, key: "data.region.cds" },
  utr3: { start: 393, end: 465, key: "data.region.utr3" },
  startCodon: { start: 60, end: 62, codon: "AUG" },
  stopCodon: { start: 390, end: 392, codon: "UAG" },
  polyASignal: { motif: "AAUAAA", start: 446, end: 451, key: "data.molecule.polyASignal" },
  polyASite: 465,
  exonJunctions: [[42, 43], [246, 247]],
  cap: { position: "fivePrimeEnd", inSequence: false, key: "data.molecule.cap" },
  polyATail: {
    position: "afterPolyASite",
    inSequence: false,
    key: "data.molecule.polyATail",
    lengthFact: "polyATailLength",
  },
  kozak: { minus3: "G", plus4: "G" },
});

// Gène INS (brin −, GRCh38) : segments de 5' à 3' du gène ; chr.from > chr.to car le gène est sur le brin −.
// Dans l'orientation de la référence, la polymérase avance vers les coordonnées décroissantes ; le brin matrice est le brin + de la référence.
// donor/acceptor : 6 premiers / 6 derniers nt de l'intron sur le brin codant (5'→3') ; donorRna/acceptorRna : idem dans le pré-ARNm.
// tataBox.from/to : positions relatives au nt 1 de l'ARNm (−1 = nt juste en amont).
export const GENE = deepFreeze({
  symbol: "INS",
  ncbiGeneId: 3630,
  hgnc: "HGNC:6081",
  omim: "176730",
  chromosome: "11",
  band: "11p15.5",
  assembly: "GRCh38.p14",
  accession: "NC_000011.10",
  start: 2159779,
  end: 2161209,
  strand: "-",
  length: 1431,
  refSeqGene: { accession: "NG_007114.1", length: 8416, start: 4986, end: 6416 },
  transcriptionDirection: "decreasingCoordinates",
  templateStrandOnReference: "+",
  primaryTranscriptLength: 1431,
  exonCount: 3,
  intronCount: 2,
  segments: [
    {
      type: "exon",
      number: 1,
      length: 42,
      mrna: { start: 1, end: 42 },
      chr: { from: 2161209, to: 2161168 },
      key: "data.gene.exon1",
    },
    {
      type: "intron",
      number: 1,
      length: 179,
      mrna: null,
      chr: { from: 2161167, to: 2160989 },
      donor: "GTCTGT",
      acceptor: "TCCCAG",
      inUtr5: true,
      head: "GTCTGTTCCAAGGGCCTTTGCGTCAGGTGGGCTCAGGA",
      key: "data.gene.intron1",
      donorRna: "GUCUGU",
      acceptorRna: "UCCCAG",
      split: null,
      headRna: "GUCUGUUCCAAGGGCCUUUGCGUCAGGUGGGCUCAGGA",
    },
    {
      type: "exon",
      number: 2,
      length: 204,
      mrna: { start: 43, end: 246 },
      chr: { from: 2160988, to: 2160785 },
      key: "data.gene.exon2",
    },
    {
      type: "intron",
      number: 2,
      length: 787,
      mrna: null,
      chr: { from: 2160784, to: 2159998 },
      donor: "GTGAGC",
      acceptor: "TGGCAG",
      split: { codon: 63, phase: 1 },
      inUtr5: false,
      key: "data.gene.intron2",
      donorRna: "GUGAGC",
      acceptorRna: "UGGCAG",
    },
    {
      type: "exon",
      number: 3,
      length: 219,
      mrna: { start: 247, end: 465 },
      chr: { from: 2159997, to: 2159779 },
      key: "data.gene.exon3",
    },
  ],
  intron2Split: { intron: 2, codonIndex: 63, phase: 1, afterMrnaPos: 246, codonRna: "GUG", rnaBefore: "G", rnaAfter: "UG" },
  tataBox: { motif: "TATAAA", from: -30, to: -25, relativeTo: "mrnaPos1", key: "data.gene.tataBox" },
  promoter: { from: -34, to: -1, seq: "AGACTATAAAGCCAGCGGGGGCCCAGCAGCCCTC", relativeTo: "mrnaPos1" },
  intronSequencesAvailable: false,
});

// Régions de la préproinsuline (§2.4), plus le codon stop.
export const REGIONS = deepFreeze([
  {
    id: "signal",
    key: "data.region.signal",
    chain: "S",
    prepro: { start: 1, end: 24 },
    pro: null,
    length: 24,
    sequence: "MALWMRLLPLLALLALWGPDPAAA",
    codons: { start: 1, end: 24 },
  },
  {
    id: "bChain",
    key: "data.region.bChain",
    chain: "B",
    prepro: { start: 25, end: 54 },
    pro: { start: 1, end: 30 },
    length: 30,
    sequence: "FVNQHLCGSHLVEALYLVCGERGFFYTPKT",
    codons: { start: 25, end: 54 },
  },
  {
    id: "bcJunction",
    key: "data.region.bcJunction",
    chain: null,
    prepro: { start: 55, end: 56 },
    pro: { start: 31, end: 32 },
    length: 2,
    sequence: "RR",
    codons: { start: 55, end: 56 },
  },
  {
    id: "cPeptide",
    key: "data.region.cPeptide",
    chain: "C",
    prepro: { start: 57, end: 87 },
    pro: { start: 33, end: 63 },
    length: 31,
    sequence: "EAEDLQVGQVELGGGPGAGSLQPLALEGSLQ",
    codons: { start: 57, end: 87 },
  },
  {
    id: "caJunction",
    key: "data.region.caJunction",
    chain: null,
    prepro: { start: 88, end: 89 },
    pro: { start: 64, end: 65 },
    length: 2,
    sequence: "KR",
    codons: { start: 88, end: 89 },
  },
  {
    id: "aChain",
    key: "data.region.aChain",
    chain: "A",
    prepro: { start: 90, end: 110 },
    pro: { start: 66, end: 86 },
    length: 21,
    sequence: "GIVEQCCTSICSLYQLENYCN",
    codons: { start: 90, end: 110 },
  },
  {
    id: "stop",
    key: "data.region.stop",
    chain: null,
    prepro: null,
    pro: null,
    length: 0,
    sequence: "",
    codons: { start: 111, end: 111 },
  },
]);

// Coupures du cas montré (§0.6, §3 étapes 6 et 8, §9 A4) ; 'after' = coupure du côté C-terminal de ce résidu.
// order : ordre de présentation ; 'follows' : la CPE agit après la coupure nommée (le dossier ne fixe pas
// d'ordre strict entre cpeBC et pc13CA ; l'intermédiaire des-31,32 est le principal chez l'humain).
export const CLEAVAGES = deepFreeze([
  {
    id: "signalPeptidase",
    order: 1,
    enzyme: "signalPeptidase",
    enzymeKey: "data.actor.signalPeptidase",
    type: "endoproteolysis",
    after: { prepro: 24, pro: null, aa3: "Ala" },
    removes: { from: 1, to: 24, proFrom: null, proTo: null },
    place: "erLumen",
    placeKey: "data.place.erLumen",
    timing: "afterFullTranslocation",
    productKeys: ["data.molecule.proinsulin"],
  },
  {
    id: "pc13BC",
    order: 2,
    enzyme: "pc13",
    enzymeKey: "data.actor.pc13",
    type: "endoproteolysis",
    junction: "bcJunction",
    after: { prepro: 56, pro: 32, aa3: "Arg" },
    place: "immatureGranule",
    placeKey: "data.place.immatureGranule",
  },
  {
    id: "cpeBC",
    order: 3,
    enzyme: "cpe",
    enzymeKey: "data.actor.cpe",
    type: "trimming",
    junction: "bcJunction",
    follows: "pc13BC",
    removes: { from: 55, to: 56, proFrom: 31, proTo: 32 },
    place: "immatureGranule",
    placeKey: "data.place.immatureGranule",
    productKeys: ["data.molecule.des3132Proinsulin"],
  },
  {
    id: "pc13CA",
    order: 4,
    enzyme: "pc13",
    enzymeKey: "data.actor.pc13",
    type: "endoproteolysis",
    junction: "caJunction",
    after: { prepro: 89, pro: 65, aa3: "Arg" },
    place: "immatureGranule",
    placeKey: "data.place.immatureGranule",
  },
  {
    id: "cpeCA",
    order: 5,
    enzyme: "cpe",
    enzymeKey: "data.actor.cpe",
    type: "trimming",
    junction: "caJunction",
    follows: "pc13CA",
    removes: { from: 88, to: 89, proFrom: 64, proTo: 65 },
    place: "immatureGranule",
    placeKey: "data.place.immatureGranule",
    productKeys: ["data.molecule.insulin", "data.molecule.cPeptide"],
  },
]);

// Modèle des rongeurs (PC2), contesté chez l'humain : « aller plus loin » seulement, jamais dans le cas principal.
export const ALTERNATIVE_CLEAVAGES = deepFreeze([
  {
    id: "pc2CARodent",
    enzyme: "pc2",
    enzymeKey: "data.actor.pc2",
    type: "endoproteolysis",
    junction: "caJunction",
    after: { prepro: 89, pro: 65, aa3: "Arg" },
    replaces: "pc13CA",
    model: "rodent",
    contestedInHumans: true,
    mainStory: false,
    labelKey: "data.note.pc2RodentContested",
  },
]);

// Ponts disulfure (§2.4) dans les trois numérotations.
export const DISULFIDES = deepFreeze([
  { id: "B7-A7", number: 1, type: "interchain", prepro: [31, 96], pro: [7, 72], chain: ["B7", "A7"] },
  { id: "B19-A20", number: 2, type: "interchain", prepro: [43, 109], pro: [19, 85], chain: ["B19", "A20"] },
  { id: "A6-A11", number: 3, type: "intrachain", prepro: [95, 100], pro: [71, 76], chain: ["A6", "A11"] },
]);

// Structure 3D recommandée (§4.1) et identifiants à ne pas utiliser.
export const STRUCTURE = deepFreeze({
  recommended: {
    id: "1MSO",
    assembly: 1,
    method: "X-ray",
    resolutionAngstrom: 1,
    conformation: "T6",
    chains: 12,
    asymmetricUnitChains: 4,
    zincRecordsInAssemblyFile: 6,
    zincDistinct: 2,
    dimensionsNm: [5, 4.9, 3.9],
    use: "granuleHexamer",
    sequence: "human",
    source: "syntheticPeptides",
    license: "CC0-1.0",
    caveats: ["useBiologicalAssemblyNotAsymmetricUnit", "showOnlyDistinctZincPositions"],
  },
  hexamer: {
    insulinMolecules: 6,
    chains: 12,
    zincIons: 2,
    hisB10PerZinc: 3,
    zincLigand: { chain: "B10", prepro: 34, pro: 10, aa3: "His" },
  },
  avoid: [
    { id: "1ZNJ", reason: "r6PhenolHexamer" },
    { id: "1EV6", reason: "r6PhenolHexamer" },
    { id: "4INS", reason: "porcineInsulin" },
  ],
  flagged: [
    { id: "2KQP", reason: "proinsulinAnalogNotNative" },
    { id: "AF-P01308-F1", reason: "predictedModelLowConfidence" },
    { id: "3W7Y", reason: "assembly1IsThreeMonomersNotHexamer" },
  ],
});

// ---------------------------------------------------------------- fonctions utilitaires (pures)

const REGION_BY_ID = new Map(REGIONS.map((r) => [r.id, r]));
const CODON_BY_CHAIN = new Map(CODONS.filter((c) => c.chainLabel).map((c) => [c.chainLabel, c]));

/** Nombre de codons (110 sens + 1 stop). */
export const CODON_COUNT = CODONS.length;
/** Nombre d'acides aminés de la préproinsuline. */
export const PREPRO_LENGTH = SEQUENCES.preproinsulin.seq.length;
/** Nombre d'acides aminés de la proinsuline. */
export const PRO_LENGTH = SEQUENCES.proinsulin.seq.length;
/** Décalage entre numérotations : préproinsuline = proinsuline + PRO_OFFSET. */
export const PRO_OFFSET = PREPRO_LENGTH - PRO_LENGTH;

function assertInt(n, min, max, what) {
  if (!Number.isInteger(n) || n < min || n > max) throw new RangeError(what + ' : entier ' + min + '–' + max + ' attendu, reçu ' + n);
}

/** Codon n° index (1–111, le 111e est le stop UAG). */
export function codonAt(index) {
  assertInt(index, 1, CODON_COUNT, 'codonAt');
  return CODONS[index - 1];
}

/** Codon d'un résidu, en numérotation de la préproinsuline (1–110). */
export function codonForResidue(preproPos) {
  assertInt(preproPos, 1, PREPRO_LENGTH, 'codonForResidue');
  return CODONS[preproPos - 1];
}

/** Région d'un résidu (numérotation préproinsuline 1–110). */
export function regionOf(preproPos) {
  return REGION_BY_ID.get(codonForResidue(preproPos).region);
}

/** Région d'un codon (1–111 ; le 111e donne la région 'stop'). */
export function regionOfCodon(index) {
  return REGION_BY_ID.get(codonAt(index).region);
}

/** Région par identifiant ('signal', 'bChain', 'bcJunction', 'cPeptide', 'caJunction', 'aChain', 'stop'). */
export function regionById(id) {
  return REGION_BY_ID.get(id) ?? null;
}

/** Préproinsuline (1–110) → proinsuline (1–86), ou null dans le peptide signal. */
export function preproToPro(preproPos) {
  return codonForResidue(preproPos).proPos;
}

/** Proinsuline (1–86) → préproinsuline (25–110). */
export function proToPrepro(proPos) {
  assertInt(proPos, 1, PRO_LENGTH, 'proToPrepro');
  return proPos + PRO_OFFSET;
}

/**
 * Préproinsuline → position dans la chaîne : { chain: 'S'|'B'|'C'|'A', index, label },
 * ou null pour les paires dibasiques (RR 55–56, KR 88–89), qui n'appartiennent à aucune chaîne.
 * 'S' = peptide signal, 'C' = peptide C (notation de docs/SCIENCE.md §2.5).
 */
export function preproToChain(preproPos) {
  const c = codonForResidue(preproPos);
  return c.chain ? { chain: c.chain, index: c.chainIndex, label: c.chainLabel } : null;
}

/**
 * Position dans la chaîne ('B7', ou ('B', 7)) → préproinsuline.
 * Casse et espaces indifférents ('b7', ' B 7 ') ; les zéros non significatifs sont refusés ('B07').
 */
export function chainToPrepro(chainOrLabel, index) {
  const raw = index === undefined ? String(chainOrLabel) : String(chainOrLabel) + index;
  const label = raw.replace(/\s+/g, '').toUpperCase();
  const c = CODON_BY_CHAIN.get(label);
  if (!c) throw new RangeError('chainToPrepro : position inconnue « ' + label + ' »');
  return c.preproPos;
}

/** Proinsuline → position dans la chaîne (null pour les paires dibasiques). */
export function proToChain(proPos) {
  return preproToChain(proToPrepro(proPos));
}

/** Position dans la chaîne → proinsuline (null pour le peptide signal). */
export function chainToPro(chainOrLabel, index) {
  return preproToPro(chainToPrepro(chainOrLabel, index));
}

/** Segment de l'ARNm mature à la position pos (1–465) : 'utr5', 'cds' ou 'utr3'. */
export function mrnaSegmentAt(pos) {
  assertInt(pos, 1, MRNA.length, 'mrnaSegmentAt');
  if (pos <= MRNA.utr5.end) return 'utr5';
  if (pos <= MRNA.cds.end) return 'cds';
  return 'utr3';
}

/** Codon contenant la position pos de l'ARNm (1–465), ou null dans les UTR. */
export function codonAtMrnaPos(pos) {
  if (mrnaSegmentAt(pos) !== 'cds') return null;
  return CODONS[Math.floor((pos - MRNA.cds.start) / 3)];
}

/** Exon (1–3) d'où provient la position pos de l'ARNm mature. */
export function exonAtMrnaPos(pos) {
  assertInt(pos, 1, MRNA.length, 'exonAtMrnaPos');
  return GENE.segments.find((s) => s.type === 'exon' && pos >= s.mrna.start && pos <= s.mrna.end).number;
}

/** Ponts disulfure qui engagent un résidu (numérotation préproinsuline, entier 1–110 ; sinon RangeError). */
export function disulfidesOf(preproPos) {
  assertInt(preproPos, 1, PREPRO_LENGTH, 'disulfidesOf');
  return DISULFIDES.filter((b) => b.prepro.includes(preproPos));
}
