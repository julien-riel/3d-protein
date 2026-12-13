// Glossaire bilingue : identifiants des entrées de docs/SCIENCE.md §8, dans l'ordre du tableau.
// Les textes (terme et définition d'une ligne, FR et EN) sont dans src/i18n/{fr,en}/data.js,
// repris tels quels du dossier ; tests/data.test.js vérifie qu'ils n'ont pas dérivé.

const IDS = [
  'gene', 'dna', 'mrna', 'preMrna', 'templateStrand', 'codingStrand', 'promoter', 'tataBox',
  'transcriptionFactor', 'rnaPolymeraseII', 'transcription', 'exon', 'intron', 'splicing', 'lariat',
  'branchPoint', 'spliceosome', 'cap5', 'polyATail', 'polyASignal', 'utr', 'nuclearPoreComplex', 'poreChannel', 'mrnp', 'cleavageSite',
  'codon', 'anticodon', 'inosine', 'readingFrame', 'trna', 'aminoacylTrnaSynthetase', 'ribosome', 'apeSites',
  'startCodon', 'stopCodon', 'elongationFactor', 'releaseFactor', 'peptidylTransferase', 'ribozyme',
  'translation', 'polysome', 'signalPeptide', 'srp', 'sec61Translocon', 'roughEr', 'signalPeptidase', 'cytosol',
  'cotranslationalTranslocation', 'preproinsulin', 'proinsulin', 'cPeptide', 'abChains',
  'disulfideBond', 'pdi', 'molecularChaperone', 'golgi', 'tgn', 'secretoryGranule',
  'prohormoneConvertase', 'carboxypeptidaseE', 'immatureMatureGranule', 'des3132Proinsulin',
  'monomer', 'hexamer', 'exocytosis', 'betaCell', 'islet', 'glycemia', 'glut', 'glucokinase',
  'katpChannel', 'chromatin', 'nucleosome', 'chromosome', 'ntp', 'basePairing', 'transcriptionBubble',
  'rnaDnaHybrid',
  'nascentRna',
  'aminoacylation', 'initiatorTrna', 'initiationFactor', 'preinitiationComplex', 'scanning', 'kozakContext',
];

/** Entrées du glossaire : { id, termKey, definitionKey }. */
export const GLOSSARY = Object.freeze(
  IDS.map((id) =>
    Object.freeze({ id, termKey: `data.glossary.${id}.term`, definitionKey: `data.glossary.${id}.definition` }),
  ),
);

/**
 * Premier moment de la visite où la molécule ou la notion d'un terme est à l'écran (étiquette de la scène, étape ou
 * bandeau) : chapitre et secondes depuis son début (lien « voir dans la visite » du glossaire). Relevé dans la page,
 * pas de 0,5 s. s: null = instant d'entrée du chapitre (timeline.entryTime, voile levé), jamais l'image exacte du
 * début de chapitre (encore en fondu) ; sinon s ≥ 1 s (test).
 * Choix : traduction, ribosome, codon et codon initiateur renvoient à l'initiation (avant, ils ne sont que cités en
 * passant) ; anticodon : étiquette « Anticodon 3′-UAC-5′ » de l'initiation (205 s) ; synthétase : étiquette « MetRS
 * (synthétase) » (163 s) ; ARNt : étiquette « ARNt de l'alanine » (171 s) ; peptide signal : étiquette « Peptide
 * signal (aa 1–24) » à la sortie du tunnel (272,5 s) ; codon stop : UAG au site A, étiquette « Codon stop UAG »
 * (335 s) ; facteur de terminaison : eRF1 arrive au site A (étape 3, 337,5 s) ; peptide C : sa libération en fin de
 * maturation (491 s) ; intermédiaire des-31,32 : nommé dans le bandeau de la maturation finale.
 * Règle : un terme cité seulement dans un volet « aller plus loin » (GLUT, canal KATP au chapitre 1) ou jamais nommé
 * n'a pas de lien : le saut ne déplierait pas ce volet.
 */
export const GLOSSARY_MOMENTS = Object.freeze({
  betaCell: { chapter: 'betaCell', s: null },
  islet: { chapter: 'betaCell', s: null },
  glycemia: { chapter: 'betaCell', s: null },
  golgi: { chapter: 'betaCell', s: null },
  roughEr: { chapter: 'betaCell', s: null },
  secretoryGranule: { chapter: 'betaCell', s: 2.5 },
  exocytosis: { chapter: 'betaCell', s: 7 },
  mrna: { chapter: 'betaCell', s: 14 },
  gene: { chapter: 'betaCell', s: 20 },
  dna: { chapter: 'betaCell', s: 20 },
  transcription: { chapter: 'betaCell', s: 20 },
  chromatin: { chapter: 'betaCell', s: 26.5 },
  nucleosome: { chapter: 'betaCell', s: 26.5 },
  chromosome: { chapter: 'betaCell', s: 31 },
  promoter: { chapter: 'betaCell', s: 31 },
  tataBox: { chapter: 'betaCell', s: 31 },
  templateStrand: { chapter: 'transcription', s: null },
  rnaPolymeraseII: { chapter: 'transcription', s: null },
  transcriptionBubble: { chapter: 'transcription', s: 6.5 },
  codingStrand: { chapter: 'transcription', s: 8 },
  ntp: { chapter: 'transcription', s: 11 },
  rnaDnaHybrid: { chapter: 'transcription', s: 24.5 },
  preMrna: { chapter: 'transcription', s: 33 },
  exon: { chapter: 'transcription', s: 33 },
  intron: { chapter: 'transcription', s: 33 },
  nascentRna: { chapter: 'transcription', s: 33 },
  cap5: { chapter: 'processing', s: null },
  polyATail: { chapter: 'processing', s: null },
  splicing: { chapter: 'processing', s: 14 },
  lariat: { chapter: 'processing', s: 14 },
  branchPoint: { chapter: 'processing', s: 14 },
  spliceosome: { chapter: 'processing', s: 14 },
  utr: { chapter: 'processing', s: 14 },
  cPeptide: { chapter: 'finalMaturation', s: 70 },
  polyASignal: { chapter: 'processing', s: 35.5 },
  cleavageSite: { chapter: 'processing', s: 36.5 },
  mrnp: { chapter: 'export', s: null },
  nuclearPoreComplex: { chapter: 'export', s: 12 },
  poreChannel: { chapter: 'export', s: 17 }, // (étiquette « Canal central » à la traversée, 147,7 s)
  trna: { chapter: 'trnaCharging', s: 10 },
  aminoacylTrnaSynthetase: { chapter: 'trnaCharging', s: 2 },
  anticodon: { chapter: 'initiation', s: 16 },
  aminoacylation: { chapter: 'trnaCharging', s: null },
  inosine: { chapter: 'trnaCharging', s: 10 },
  basePairing: { chapter: 'trnaCharging', s: 10 },
  initiatorTrna: { chapter: 'trnaCharging', s: 14.5 },
  apeSites: { chapter: 'elongation', s: null },
  initiationFactor: { chapter: 'trnaCharging', s: 23.5 },
  preinitiationComplex: { chapter: 'initiation', s: null },
  translation: { chapter: 'initiation', s: null },
  ribosome: { chapter: 'initiation', s: null },
  scanning: { chapter: 'initiation', s: 6 },
  kozakContext: { chapter: 'initiation', s: 13 },
  startCodon: { chapter: 'initiation', s: 16 },
  codon: { chapter: 'initiation', s: 16 },
  signalPeptide: { chapter: 'elongation', s: 52.5 },
  stopCodon: { chapter: 'termination', s: 17 },
  elongationFactor: { chapter: 'elongation', s: 5 },
  peptidylTransferase: { chapter: 'elongation', s: 15 },
  ribozyme: { chapter: 'elongation', s: 19.5 },
  srp: { chapter: 'erTargeting', s: 4.5 },
  cytosol: { chapter: 'erTargeting', s: 4.5 },
  sec61Translocon: { chapter: 'erTargeting', s: 22.5 },
  releaseFactor: { chapter: 'termination', s: 19.5 },
  preproinsulin: { chapter: 'termination', s: 26 },
  signalPeptidase: { chapter: 'termination', s: 35 },
  proinsulin: { chapter: 'termination', s: 48.5 },
  molecularChaperone: { chapter: 'folding', s: 6.5 },
  pdi: { chapter: 'folding', s: 6.5 },
  disulfideBond: { chapter: 'folding', s: 13 },
  abChains: { chapter: 'folding', s: 13 },
  tgn: { chapter: 'finalMaturation', s: 8 },
  hexamer: { chapter: 'finalMaturation', s: 16 },
  immatureMatureGranule: { chapter: 'finalMaturation', s: 28.5 },
  prohormoneConvertase: { chapter: 'finalMaturation', s: 43 },
  carboxypeptidaseE: { chapter: 'finalMaturation', s: 50 },
  monomer: { chapter: 'finalMaturation', s: 89 },
  des3132Proinsulin: { chapter: 'finalMaturation', s: 53.5 },
});
