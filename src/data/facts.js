// Ordres de grandeur chiffrés de docs/SCIENCE.md que l'animation peut afficher.
//
// Chaque fait : id ; key (libellé i18n) ; une seule forme de valeur parmi
//   value (nombre), range ([min, max]) ou dims ([a, b] ou [a, b, c] pour des dimensions) ;
// unit (identifiant, null pour un nombre sans unité) et unitKey ;
// qualifier : 'approx' (≈), 'exact', 'lt' (<), 'upTo' (≤, « jusqu'à »), 'atLeast' (≥) ;
// section : renvoi à docs/SCIENCE.md ; source : référence citée par le dossier ;
// verified : false si le dossier marque la valeur « non vérifié » (ou valeur de manuel non
//   re-vérifiée, ou calculée à partir d'une telle valeur) ;
// caveat (facultatif) : réserve explicite du dossier, avec caveatKey.
//
// Les longueurs tirées de la séquence (gène 1 431 pb, ARNm 465 nt, introns, 110 aa…) ne sont pas
// ici : elles viennent de src/data/insulin.js (GENE, MRNA, REGIONS).

const UNITS = [
  'nm', 'um', 'MDa', 'kbPerMin', 'ntPerS', 'aaPerS', 'ms', 's', 'min', 'h', 'day',
  'nt', 'bp', 'aa', 'codons', 'percent', 'fold', 'moleculesPerS', 'molecules', 'gPerMl', 'pH', 'deg',
];

/** Identifiant d'unité → clé i18n. */
export const UNIT_KEYS = Object.freeze(Object.fromEntries(UNITS.map((u) => [u, `data.unit.${u}`])));

const CAVEATS = [
  'rodentData', // îlots de rat et lignée murine MIN6 (§0 point 1)
  'mouseData',
  'yeastInVitro',
  'secondarySource', // source secondaire citée par le dossier (Wikipédia, BioNumbers)
  'citedViaReview', // valeur citée par une revue, source primaire non consultée
  'derivedFromUnverified', // calcul fondé sur une valeur « non vérifié »
  'inconsistentSources', // le dossier signale des sources discordantes
  'measuredOnAnalog', // mesuré sur un analogue (2KQP)
  'abstractOnly', // seul le résumé a été consulté
  'noCitation', // valeur sans référence dans le dossier
  'drosophilaData', // mesuré chez la drosophile (gènes de choc thermique), d'après le résumé
  'mouseBetaActin', // ARNm de la β-actine, fibroblastes embryonnaires de souris (PMID 20844488)
  'reporterGene', // gène rapporteur (β-globine) dans des cellules humaines, d'après le résumé
  'bacterialModel', // modèle tiré du ribosome 70S d'E. coli (bactérie), d'après le résumé
];

/** Identifiant de réserve → clé i18n. */
export const CAVEAT_KEYS = Object.freeze(Object.fromEntries(CAVEATS.map((c) => [c, `data.caveat.${c}`])));

// [id, valeur, unité, qualifier, section, source, verified, caveat]
// valeur : nombre, { range: [a, b] } ou { dims: [a, b] | [a, b, c] }
const RAW = [
  // Cellule β et glucose (§0, §3 étape 0)
  ['glucoseTranslationFold1h', 6, 'fold', 'approx', '§0 point 1 ; §3 étape 0', 'PMID 12928442 ; PMID 6985712', true, 'rodentData'],
  ['glucoseMrnaFold24h', 2, 'fold', 'approx', '§0 point 1 ; §3 étape 0', 'PMID 12928442 ; PMID 6985712 ; PMID 8522057', true, 'rodentData'],
  ['secretedFromOldStores', 80, 'percent', 'approx', '§0 point 1 ; §3 étape 0', 'PMID 30230185', true, 'citedViaReview'],
  ['preproinsulinSynthesisRate', 6000, 'moleculesPerS', 'approx', '§3 étape 0 ; §5.3', 'PMID 30230185', true, 'citedViaReview'],
  ['betaCellDiameter', { range: [10, 15] }, 'um', 'approx', '§3 étape 0 ; §5.1', null, false, null],
  ['nucleusDiameter', { range: [5, 10] }, 'um', 'approx', '§5.1', null, false, null],

  // Transcription (§3 étape 1, §5.3)
  ['polIISubunits', 12, null, 'exact', '§3 étape 1 ; §8', null, false, null], // source non relue : démarqué (revue C1)
  ['polIICtdRepeats', 52, null, 'exact', '§3 étape 1', 'UniProt P24928', true, null],
  ['polIIElongationRateMean', 2, 'kbPerMin', 'approx', '§3 étape 1', 'PMID 24843027', true, 'mouseData'],
  ['polIIElongationRateMeanNtPerS', 33, 'ntPerS', 'approx', '§3 étape 1', 'PMID 24843027', true, 'mouseData'],
  ['polIIElongationRateRange', { range: [0.5, 2.4] }, 'kbPerMin', 'approx', '§3 étape 1 ; §5.3', 'PMID 24843027', true, null],
  ['polIIElongationRateRangeNtPerS', { range: [8, 40] }, 'ntPerS', 'approx', '§5.3', 'PMID 24843027', true, 'mouseData'], // cellules souches embryonnaires de souris
  ['polIISingleGeneRates', { range: [1, 4] }, 'kbPerMin', 'approx', '§3 étape 1', 'PMID 24843027', true, 'mouseData'],
  ['insTranscriptionTime', { range: [40, 180] }, 's', 'approx', '§3 étape 1 ; §5.3', 'PMID 24843027 (calcul)', true, null],
  ['polIISize', { range: [15, 16] }, 'nm', 'approx', '§3 étape 1 ; §5.1', 'PDB 1I50 ; 5FLM (mesure)', true, null],
  ['rnaDnaHybridLength', { range: [8, 9] }, 'bp', 'approx', '§3 étape 1', 'PMID 11313499', true, null],

  // Maturation du pré-ARNm (§3 étape 2)
  ['capAddedAtLength', { range: [20, 30] }, 'nt', 'approx', '§3 étape 2', 'PMID 8367444 (drosophile, gènes hsp)', true, 'drosophilaData'],
  ['ejcUpstreamOfJunction', { range: [20, 24] }, 'nt', 'approx', '§3 étape 2', null, false, null],
  ['cleavageAfterPolyASignal', { range: [10, 30] }, 'nt', 'approx', '§3 étapes 1 et 2', 'Wikipédia « Polyadenylation » (Liu 2006)', true, 'secondarySource'],
  // Longueur à l'ajout dans le noyau ; à l'équilibre, la queue est bien plus courte (fait suivant).
  ['polyATailLength', 250, 'nt', 'approx', '§3 étape 2', 'Wikipédia « Polyadenylation » (Wahle 1995 ; Viphakone 2008)', true, 'secondarySource'],
  ['polyATailMedianSteadyState', { range: [67, 96] }, 'nt', 'approx', '§3 étape 2', 'PMID 24476825', true, null],
  ['splicingTime', { range: [20, 30] }, 's', 'approx', '§3 étape 2 ; §5.3', 'PMID 24035393 ; PMID 20921136', true, 'reporterGene'],

  // Export (§3 étape 3)
  ['mrnaExportTotalTime', 180, 'ms', 'approx', '§3 étape 3 ; §5.3', 'PMID 20844488', true, 'mouseBetaActin'],
  ['mrnaExportDockingTime', 80, 'ms', 'approx', '§3 étape 3', 'PMID 20844488', true, 'mouseBetaActin'],
  ['mrnaExportTransportTime', { range: [5, 20] }, 'ms', 'approx', '§3 étape 3', 'PMID 20844488', true, 'mouseBetaActin'],
  ['mrnaExportReleaseTime', 80, 'ms', 'approx', '§3 étape 3', 'PMID 20844488', true, 'mouseBetaActin'],
  ['mrnpTravelToPoreTime', { range: [5, 40] }, 'min', 'approx', '§3 étape 3 ; §7.1 n° 30', 'PMID 20453848', true, 'abstractOnly'],
  ['nuclearPoreDiameter', { range: [100, 120] }, 'nm', 'approx', '§3 étape 3 ; §5.1', 'PMID 20844488 ; PMID 41943216', true, null],
  ['nuclearPoreChannel', { range: [40, 60] }, 'nm', 'approx', '§3 étape 3 ; §5.1', 'PMID 20844488 ; PMID 41943216', true, null],
  ['nuclearPoreMass', 125, 'MDa', 'approx', '§3 étape 3 ; §5.1', 'PMID 20844488 ; PMID 41943216', true, null],
  ['nucleoporinTypes', 30, null, 'approx', '§3 étape 3', 'PMID 20844488 ; PMID 41943216', true, null],
  ['nuclearPoreSymmetry', 8, null, 'exact', '§3 étape 3', 'PMID 20844488 ; PMID 41943216', true, null],

  // ARNt et aaRS (§3 étape 4)
  ['trnaLength', { range: [76, 90] }, 'nt', 'approx', '§3 étape 4', null, true, 'noCitation'],
  ['trnaSize', { dims: [8, 6] }, 'nm', 'approx', '§3 étape 4 ; §5.1', 'PDB 1EHZ (mesure)', true, null],
  ['trnaAnticodonToAminoAcid', 7, 'nm', 'approx', '§3 étape 4', 'PDB 1EHZ (mesure)', true, null],
  ['aminoacylationErrorRate', { range: [1e-5, 1e-4] }, null, 'approx', '§3 étape 4', null, false, null],
  ['minimumTrnasForSenseCodons', 31, null, 'exact', '§3 étape 4', 'Wikipédia « Transfer RNA » (Crick)', true, 'secondarySource'],
  ['senseCodons', 61, null, 'exact', '§3 étape 4', null, true, null],

  // Traduction (§3 étape 5, §5.3)
  ['scanningRate', 100, 'ntPerS', 'approx', '§3 étape 5a ; §5.3', 'PMID 36334590', true, 'yeastInVitro'],
  ['utr5ScanTime', 1, 's', 'lt', '§3 étape 5a', 'PMID 36334590 (calcul)', true, 'yeastInVitro'],
  ['translationElongationRate', 5.6, 'aaPerS', 'approx', '§3 étape 5b ; §5.3', 'PMID 22056041', true, null],
  ['humanDecodingSlowerThanBacteria', 10, 'fold', 'approx', '§3 étape 5b', 'PMID 37020024', true, null],
  ['preproinsulinTranslationTime', 20, 's', 'lt', '§3 étape 5b ; §5.3', 'PMID 30230185', true, null],
  ['elongationCycles', 109, null, 'exact', '§3 étape 5b', 'NM_000207.3 (calcul)', true, null],
  ['exitTunnelCapacity', { range: [30, 40] }, 'aa', 'approx', '§3 étapes 5b et 6', 'PMID 5458992 (borne haute ≈ 39 aa ; borne basse non vérifiée)', false, null],
  ['translationErrorRate', 1e-4, null, 'approx', '§3 étape 5b', null, false, null],

  // Adressage au RE (§3 étape 6)
  ['srpRnaLength', 300, 'nt', 'approx', '§3 étape 6', 'UniProt P61011 ; NR_002715 (RN7SL1 : 299 nt)', true, null],
  ['srpProteins', 6, null, 'exact', '§3 étape 6', 'UniProt P61011', true, null],
  ['signalPeptidaseEarliestTranslocated', 80, 'aa', 'approx', '§3 étape 6', 'PMID 34769302 ; PMID 34388369', true, null],
  ['signalEmergesAfterCodons', { range: [54, 64] }, 'codons', 'approx', '§3 étape 6', 'déduction du dossier', false, 'derivedFromUnverified'],
  ['srpWindowCodons', { range: [46, 56] }, 'codons', 'approx', '§3 étape 6', 'déduction du dossier', false, 'derivedFromUnverified'],
  ['srpWindowTime', { range: [8, 10] }, 's', 'approx', '§3 étape 6', 'déduction du dossier', false, 'derivedFromUnverified'],
  ['untranslocatedAfter10min', { range: [5, 15] }, 'percent', 'approx', '§0 point 5 ; §3 étape 6', 'PMID 30230185', true, null],
  ['untranslocatedAfter5min', 40, 'percent', 'upTo', '§0 point 5 ; §3 étape 6', 'PMID 30230185', true, null],

  // Golgi, granules, maturation (§3 étape 8)
  ['granuleAcidificationTime', 30, 'min', 'approx', '§3 étape 8 ; §5.3', 'PMID 33146746', true, null],
  ['granuleMaturationTime', 3, 'h', 'approx', '§3 étape 8 ; §5.3', 'PMID 33146746 (cite Davidson, Rhodes & Hutton 1988)', true, 'citedViaReview'],
  ['storedInsulinHalfLife', 3, 'day', 'approx', '§3 étape 8 ; §5.3', 'PMID 33146746 (cite Marsh et al. 2007)', true, 'citedViaReview'],
  ['storageBeforeReleaseMouse', 96, 'h', 'approx', '§3 étape 8', 'PMID 32736074', true, 'mouseData'],
  ['proinsulinHalfConversionTime', 45, 'min', 'approx', '§3 étape 8', 'PMID 8495816', true, 'abstractOnly'],
  ['insulinHalfAppearanceTime', 100, 'min', 'approx', '§3 étape 8', 'PMID 8495816', true, 'abstractOnly'],
  ['des3132At75min', 29, 'percent', 'approx', '§3 étape 8', 'PMID 8495816', true, 'abstractOnly'],
  ['des6465Max', 5, 'percent', 'approx', '§3 étape 8', 'PMID 8495816', true, 'abstractOnly'],
  ['proinsulinConvertedFraction', 99, 'percent', 'atLeast', '§3 étape 8', 'PMID 32291281 ; PMID 34436456', true, null],
  ['convertasePhOptimum', 5.5, 'pH', 'approx', '§3 étape 8', 'PMID 34436456', true, null],
  ['immatureGranulePh', 5.7, 'pH', 'approx', '§3 étape 8', 'PMID 34436456 (estimation)', true, null],
  ['matureGranulePh', 5.2, 'pH', 'approx', '§3 étape 8', 'PMID 34436456 (estimation)', true, null],
  ['pc2FullActivityPh', 5.2, 'pH', 'approx', '§3 étape 8', 'PMID 34436456', true, null],
  ['granuleDiameter', 300, 'nm', 'approx', '§3 étape 8 ; §5.1', 'PMID 12879249', true, null],
  ['granuleModelDiameter', 320, 'nm', 'exact', '§3 étape 8', 'PMID 37529283', true, null],
  ['granuleCoreDiameter', 200, 'nm', 'approx', '§3 étape 8 ; §5.1', 'PMID 37529283', true, null],
  ['insulinPerGranule', { range: [200000, 1000000] }, 'molecules', 'approx', '§0 point 8 ; §3 étape 8', 'PMID 37529283', true, null],
  ['granulesPerBetaCell', 10000, null, 'approx', '§3 étape 8', null, false, null],
  ['granulesPerMouseBetaCell', 13000, null, 'approx', '§3 étape 8', null, false, 'mouseData'],
  ['readilyReleasablePool', { range: [50, 200] }, null, 'approx', '§3 étape 8 ; §7.1', null, false, null],

  // Échelles (§5.1, §5.2)
  ['dnaDiameter', 2, 'nm', 'approx', '§5.1', null, false, null],
  ['dnaRisePerBp', 0.34, 'nm', 'exact', '§5.1', null, false, null],
  ['dnaBpPerTurn', 10.5, 'bp', 'approx', '§5.1', null, false, null],
  ['insGeneExtendedLength', 0.49, 'um', 'approx', '§5.1', 'calcul : 1 431 × 0,34 nm', false, 'derivedFromUnverified'],
  ['nucleosomeDiameter', 11, 'nm', 'approx', '§4.2 ; §5.1', null, false, null],
  ['nucleosomeBp', 147, 'bp', 'exact', '§5.1', 'PDB 1KX5', true, null],
  // tours de superhélice (gauche) de l'ADN autour de l'octamère : géométrie des nucléosomes dessinés (chapitre 0)
  ['trnaPlaneAngleAP', 45, 'deg', 'approx', '§3 étape 5', 'PMID 10688361 (configurations R et S définies : PMID 1614849)', true, 'bacterialModel'],
  ['nucleosomeTurns', 1.65, null, 'approx', '§5.1', 'PMID 21195232 (citant Luger et al. 1997, PMID 9305837) ; superhélice gauche : PMID 30266901', true, 'citedViaReview'],
  ['ribosome80sSize', { range: [26, 30] }, 'nm', 'approx', '§0 point 8 ; §5.1', 'PDB 6QZP (mesure)', true, null],
  ['ribosome80sMass', 4.3, 'MDa', 'approx', '§5.1', 'PMC3973290 (Fig. 1)', false, 'inconsistentSources'],
  ['insulinMonomerSize', 3, 'nm', 'approx', '§0 point 8 ; §5.1', 'PDB 2HIU (mesure)', true, null],
  ['insulinHexamerSize', { dims: [5, 5, 4] }, 'nm', 'approx', '§5.1', 'PDB 1ZNJ ; 1MSO (mesure)', true, null],
  ['proinsulinSize', { range: [5, 6] }, 'nm', 'approx', '§5.1', 'PDB 2KQP (mesure)', true, 'measuredOnAnalog'],
  ['cytosolCrowdingModel', { range: [0.06, 0.2] }, 'gPerMl', 'exact', '§5.2', 'PMID 37529283', true, null],

  // Rapports d'échelle (§5.1), dérivés des tailles
  ['ratioRibosomeToHexamer', 6, 'fold', 'approx', '§0 point 8 ; §5.1', 'calcul', true, null],
  ['ratioRibosomeToMonomer', 10, 'fold', 'approx', '§5.1', 'calcul', true, null],
  ['ratioRibosomeToTrna', 3.5, 'fold', 'approx', '§5.1', 'calcul', true, null],
  ['ratioRibosomeToPolII', 2, 'fold', 'approx', '§5.1', 'calcul', true, null],
  ['ratioPoreToRibosome', 4, 'fold', 'approx', '§5.1', 'calcul', true, null],
  ['ratioGranuleToRibosome', 10, 'fold', 'approx', '§5.1', 'calcul', true, null],
  ['ratioCellToGranule', 40, 'fold', 'approx', '§5.1', 'calcul', false, 'derivedFromUnverified'],
  // OBSOLÈTE : remplacé par ratioRibosomeToDnaWidth (un rapport < 1 s'afficherait « 0,067 × »).
  // Gardé tant que d'autres modules peuvent l'utiliser ; à retirer ensuite.
  ['ratioDnaWidthToRibosome', 1 / 15, 'fold', 'approx', '§5.1', 'calcul', false, 'derivedFromUnverified'],
  ['ratioRibosomeToDnaWidth', 15, 'fold', 'approx', '§5.1', 'calcul', false, 'derivedFromUnverified'],
];

function toFact([id, v, unit, qualifier, section, source, verified, caveat]) {
  const f = { id, key: `data.fact.${id}` };
  if (typeof v === 'number') f.value = v;
  else if (v.range) f.range = Object.freeze(v.range);
  else f.dims = Object.freeze(v.dims);
  f.unit = unit;
  f.unitKey = unit ? UNIT_KEYS[unit] : null;
  f.qualifier = qualifier;
  f.section = section;
  f.source = source;
  f.verified = verified;
  f.caveat = caveat;
  f.caveatKey = caveat ? CAVEAT_KEYS[caveat] : null;
  return Object.freeze(f);
}

/** Tous les faits, dans l'ordre du parcours. */
export const FACTS = Object.freeze(RAW.map(toFact));

const BY_ID = new Map(FACTS.map((f) => [f.id, f]));

/** Fait par identifiant (lève une erreur si inconnu, pour détecter les fautes de frappe). */
export function fact(id) {
  const f = BY_ID.get(id);
  if (!f) throw new RangeError(`fact : identifiant inconnu « ${id} »`);
  return f;
}
