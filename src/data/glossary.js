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
