// Glossaire bilingue : identifiants des entrées de docs/SCIENCE.md §8, dans l'ordre du tableau.
// Les textes (terme et définition d'une ligne, FR et EN) sont dans src/i18n/{fr,en}/data.js,
// repris tels quels du dossier ; tests/data.test.js vérifie qu'ils n'ont pas dérivé.

const IDS = [
  'gene', 'dna', 'mrna', 'preMrna', 'templateStrand', 'codingStrand', 'promoter', 'tataBox',
  'transcriptionFactor', 'rnaPolymeraseII', 'transcription', 'exon', 'intron', 'splicing', 'lariat',
  'branchPoint', 'spliceosome', 'cap5', 'polyATail', 'polyASignal', 'utr', 'nuclearPoreComplex', 'mrnp', 'cleavageSite',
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
 * Premier moment de la visite où la molécule ou la notion d'un terme est nommée à l'écran (étiquette de la scène,
 * étape ou résumé du chapitre) : chapitre et secondes depuis son début (lien « voir dans la visite » du glossaire).
 * Relevé dans la page, pas de 0,5 s. Exceptions : traduction, ribosome, codon et codon initiateur renvoient à
 * l'initiation (avant, ils ne sont que cités en passant) ; sites A, P et E : début de l'élongation (sites étiquetés
 * dans le bandeau) ; codon stop : UAG au site A avec eRF1 (335 s) ; complexe de pré-initiation : début de
 * l'initiation (189 s) ; intermédiaire des-31,32 : nommé dans le bandeau de la maturation finale.
 * Règle : le lien mène à un instant de la visite où le terme est à l'écran. Un terme cité seulement dans un volet
 * « aller plus loin » (GLUT, canal KATP au chapitre 1) ou jamais nommé n'a pas de lien : le saut ne déplierait pas
 * ce volet.
 */
export const GLOSSARY_MOMENTS = Object.freeze({
  betaCell: { chapter: 'betaCell', s: 0 },
  islet: { chapter: 'betaCell', s: 0 },
  glycemia: { chapter: 'betaCell', s: 0 },
  golgi: { chapter: 'betaCell', s: 0 },
  roughEr: { chapter: 'betaCell', s: 0 },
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
  templateStrand: { chapter: 'transcription', s: 0 },
  rnaPolymeraseII: { chapter: 'transcription', s: 0 },
  transcriptionBubble: { chapter: 'transcription', s: 6.5 },
  codingStrand: { chapter: 'transcription', s: 8 },
  ntp: { chapter: 'transcription', s: 11 },
  rnaDnaHybrid: { chapter: 'transcription', s: 24.5 },
  preMrna: { chapter: 'transcription', s: 33 },
  exon: { chapter: 'transcription', s: 33 },
  intron: { chapter: 'transcription', s: 33 },
  nascentRna: { chapter: 'transcription', s: 33 },
  cap5: { chapter: 'processing', s: 0 },
  polyATail: { chapter: 'processing', s: 0 },
  splicing: { chapter: 'processing', s: 14 },
  lariat: { chapter: 'processing', s: 14 },
  branchPoint: { chapter: 'processing', s: 14 },
  spliceosome: { chapter: 'processing', s: 14 },
  utr: { chapter: 'processing', s: 14 },
  cPeptide: { chapter: 'processing', s: 26.5 },
  polyASignal: { chapter: 'processing', s: 35.5 },
  cleavageSite: { chapter: 'processing', s: 36.5 },
  mrnp: { chapter: 'export', s: 0 },
  nuclearPoreComplex: { chapter: 'export', s: 12 },
  trna: { chapter: 'trnaCharging', s: 0 },
  aminoacylTrnaSynthetase: { chapter: 'trnaCharging', s: 0 },
  anticodon: { chapter: 'trnaCharging', s: 0 },
  aminoacylation: { chapter: 'trnaCharging', s: 0 },
  inosine: { chapter: 'trnaCharging', s: 10 },
  basePairing: { chapter: 'trnaCharging', s: 10 },
  initiatorTrna: { chapter: 'trnaCharging', s: 14.5 },
  apeSites: { chapter: 'elongation', s: 0 },
  initiationFactor: { chapter: 'trnaCharging', s: 23.5 },
  preinitiationComplex: { chapter: 'initiation', s: 0 },
  translation: { chapter: 'initiation', s: 0 },
  ribosome: { chapter: 'initiation', s: 0 },
  scanning: { chapter: 'initiation', s: 6 },
  kozakContext: { chapter: 'initiation', s: 13 },
  startCodon: { chapter: 'initiation', s: 16 },
  codon: { chapter: 'initiation', s: 16 },
  signalPeptide: { chapter: 'elongation', s: 0 },
  stopCodon: { chapter: 'termination', s: 17 },
  elongationFactor: { chapter: 'elongation', s: 5 },
  peptidylTransferase: { chapter: 'elongation', s: 15 },
  ribozyme: { chapter: 'elongation', s: 19.5 },
  srp: { chapter: 'erTargeting', s: 4.5 },
  cytosol: { chapter: 'erTargeting', s: 4.5 },
  sec61Translocon: { chapter: 'erTargeting', s: 22.5 },
  releaseFactor: { chapter: 'termination', s: 0 },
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
