/**
 * Échelle de la bibliothèque de molécules (docs/SCIENCE.md §5).
 *
 * Module pur (sans three, sans DOM) : s'importe sous Node pour les tests.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   SCENE_UNITS_PER_NM          unités de scène par nanomètre (un ribosome 80S ≈ 5 unités, comme le prototype)
 *   nm(x)                       x nanomètres → unités de scène
 *   toNm(u)                     unités de scène → nanomètres
 *   SIZES                       tailles réelles tirées de src/data/facts.js : { id: { factId, nm, range?, dims?, unit, verified } }
 *   MOLECULE_SIZE_FACT          molécule de la bibliothèque → identifiant de SIZES (null : taille non documentée, forme stylisée)
 *   NT_SPACING, CODON_SPACING   pas d'un nucléotide d'ARN simple brin et d'un codon (unités) — TRICHERIE, voir SCALE_CHEATS
 *   AA_SPACING, AA_RADIUS       pas et rayon d'une perle d'acide aminé de chaîne naissante (unités) — TRICHERIE
 *   DNA                         géométrie de l'ADN B (unités) : rayon, montée par pb, pb par tour, déphasage des sillons
 *   SCALE_CHEATS                tricheries délibérées : [{ id, key, params }], à afficher par t(key, params)
 *                               dans le panneau « simplifications assumées »
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import { fact } from '../data/facts.js';
import { GENE, PREPRO_LENGTH } from '../data/insulin.js';
import { SIGNAL_REGIONS } from '../data/signal-peptide.js';

/** Unités de scène par nm. Le prototype (art-directions/) dessine un ribosome d'environ 5 unités. */
export const SCENE_UNITS_PER_NM = 0.18;

export const nm = (x) => x * SCENE_UNITS_PER_NM;
export const toNm = (u) => u / SCENE_UNITS_PER_NM;

// Valeur représentative d'un fait : la valeur, le milieu d'un intervalle, ou la plus grande dimension.
function representative(f) {
  if (f.value !== undefined) return f.value;
  if (f.range) return (f.range[0] + f.range[1]) / 2;
  return Math.max(...f.dims);
}

function size(factId) {
  const f = fact(factId);
  const s = { factId, nm: representative(f), unit: f.unit, verified: f.verified, key: f.key, caveat: f.caveat ?? null };
  if (f.unit === 'um') s.nm = representative(f) * 1000;
  if (f.range) s.range = f.range;
  if (f.dims) s.dims = f.dims;
  return Object.freeze(s);
}

/** Tailles réelles (src/data/facts.js). `nm` : valeur représentative en nm (les µm sont convertis). */
export const SIZES = Object.freeze({
  dnaDiameter: size('dnaDiameter'),
  dnaRisePerBp: size('dnaRisePerBp'),
  nucleosome: size('nucleosomeDiameter'),
  polII: size('polIISize'),
  ribosome80S: size('ribosome80sSize'),
  trna: size('trnaSize'),
  trnaAnticodonToAminoAcid: size('trnaAnticodonToAminoAcid'),
  insulinMonomer: size('insulinMonomerSize'),
  insulinHexamer: size('insulinHexamerSize'),
  proinsulin: size('proinsulinSize'),
  nuclearPore: size('nuclearPoreDiameter'),
  nuclearPoreChannel: size('nuclearPoreChannel'),
  granule: size('granuleDiameter'),
  granuleCore: size('granuleCoreDiameter'),
  betaCell: size('betaCellDiameter'),
  nucleus: size('nucleusDiameter'),
});

/** Longueur du transcrit naissant montré au chapitre 1 (nt) : exon 1 et début de l'intron 1 (donneur GU…). */
export const TRANSCRIPT_SHOWN_NT = 48;

/** Nombre de paires de bases par tour (fait du dossier, valeur de manuel). */
const BP_PER_TURN = fact('dnaBpPerTurn').value;

/**
 * Molécule de la bibliothèque → taille de référence (clé de SIZES), ou null quand le dossier ne
 * donne pas de taille : la forme et la taille sont alors stylisées (SCALE_CHEATS « factorsStylized »).
 */
export const MOLECULE_SIZE_FACT = Object.freeze({
  dna: 'dnaDiameter',
  rna: null,
  polII: 'polII',
  ribosome: 'ribosome80S',
  trna: 'trna',
  synthetase: null,
  aminoAcid: null,
  polypeptide: null,
  capComplex: null,
  initiationFactors: null,
  eef1a: null,
  erf1: 'trna', // forme et taille d'un ARNt qu'il imite ; aucune mesure propre dans le dossier
  srp: null,
  sec61: null,
  signalPeptidase: null,
  pdi: null,
  pc13: null,
  cpe: null,
  nuclearPore: 'nuclearPore',
  nuclearEnvelope: 'nuclearPore',
  erMembrane: null,
  golgi: null,
  granule: 'granule',
  betaCell: 'betaCell',
  insulinMonomer: 'insulinMonomer',
  insulinHexamer: 'insulinHexamer',
});

// ── Pas de dessin (choix de lisibilité, pas des faits) ────────────────────────────────────────

/** Pas d'un nucléotide d'ARN simple brin à l'écran (nm). Étiré pour lire les codons (§5.2). */
export const NT_SPACING_NM = 1.1;
export const NT_SPACING = nm(NT_SPACING_NM);
export const CODON_SPACING = 3 * NT_SPACING;

/** Perles d'acides aminés de la chaîne naissante : pas et rayon (nm), grossis pour la lecture. */
export const AA_SPACING_NM = 1.5;
export const AA_RADIUS_NM = 0.8;
export const AA_SPACING = nm(AA_SPACING_NM);
export const AA_RADIUS = nm(AA_RADIUS_NM);

/** Rayon d'une perle de nucléotide (purine) en nm ; pyrimidine ≈ 0,7 × purine (DIRECTION-ARTISTIQUE §2.2). */
export const PURINE_RADIUS_NM = 0.42;
export const PYRIMIDINE_RATIO = 0.7;

/** ADN B (unités) : rayon, montée, pas, et déphasage des deux squelettes (sillons majeur/mineur). */
export const DNA = Object.freeze({
  radius: nm(SIZES.dnaDiameter.nm / 2),
  rise: nm(SIZES.dnaRisePerBp.nm),
  bpPerTurn: BP_PER_TURN,
  // Les deux squelettes ne sont pas diamétralement opposés : l'écart angulaire inégal crée un
  // sillon large et un sillon étroit. Valeur stylisée (le dossier ne la donne pas).
  grooveOffset: (150 / 180) * Math.PI,
});

/**
 * Dessin de la cellule β (membranes.js, createBetaCell) : pores en tores de rayon
 * poreOfNucleus × rayon du noyau (tube relatif poreTube), ribosomes en icosaèdres de rayon ribosomeOfCell ×
 * rayon de la cellule. Grossis pour rester visibles : SCALE_CHEATS « betaCellDetails » en donne les facteurs.
 */
export const BETA_CELL_DRAW = Object.freeze({
  poreOfNucleus: 0.035, poreTube: 0.45, poreCount: 70, ribosomeOfCell: 0.0075, ribosomeCount: 700,
  // pore traversé par la caméra (chapitre 0) : rayon du trou en fraction du diamètre de la cellule, tube de l'anneau
  pathPoreHoleOfCell: 0.01125, pathPoreTube: 0.28,
});
/** Particules de proinsuline dessinées dans un granule immature (membranes.js, createGranule). */
export const GRANULE_PARTICLES = 220;
/** Particule de proinsuline d'un granule immature : diamètre dessiné (nm), ≈ taille d'une proinsuline repliée. */
export const GRANULE_PARTICLE_NM = SIZES.proinsulin.nm;
/**
 * Golgi de la planche (membranes.js, createGolgi) : rayon de la plus grande citerne (unités) et diamètre réel
 * d'une citerne (nm ; ordre de grandeur NON VÉRIFIÉ, docs/SCIENCE.md §5.1) : le Golgi est dessiné réduit
 * (SCALE_CHEATS golgiScale).
 */
export const GOLGI_DRAW_RADIUS = 9;
export const GOLGI_CISTERNA_NM = 700;
/** Grossissement de la proinsuline dans la vue d'ensemble du chapitre 10 (SCALE_CHEATS maturationStylized). */
export const MATURATION_CARGO_ENLARGE = 1.6;
/** Rayon d'un ion zinc dessiné (nm) : insulin-mature.js. */
export const ZINC_RADIUS_NM = 0.28;
/** Pas moyen des carbones α de 1MSO (nm ; mesuré sur la trace, vérifié par les tests). */
export const CA_SPACING_NM = 0.38;
/** Perles de la vue moléculaire du chapitre 10 : un peu réduites (l'hexamère se lit). */
export const MATURATION_BEAD = 0.85;
/** Taille relative des perles de la chaîne A (second indice des chaînes A et B, sans la couleur : DA §2.8). */
export const A_CHAIN_BEAD = 0.65; // (0,76 jusqu'à la revue C6 C10-08 : écart de taille trop faible en deutéranopie)

const round1 = (x) => Math.round(x * 10) / 10;
const SIGNAL_AA = 24; // longueur du peptide signal : vérifiée contre src/data/insulin.js (PRO_OFFSET) par les tests
const tunnelRange = fact('exitTunnelCapacity').range;

/**
 * Tricheries d'échelle délibérées, pour le panneau « simplifications assumées ».
 * Chaque entrée : id ; key (texte i18n, molecules.cheat.<id>) ; params (valeurs insérées dans le texte).
 */
/** Nucléotides d'ARN dessinés en aval du site de clivage (chapitre 2 ; SCALE_CHEATS cleavageStylized). */
export const CLEAVAGE_DOWNSTREAM_NT = 70;
/**
 * Ralenti de la traversée du pore (chapitre 3 ; SCALE_CHEATS exportPath) : choix de mise en scène. Les durées
 * d'accrochage, de passage et de libération à l'écran en découlent (faits mrnaExport*Time × EXPORT_SLOW).
 */
export const EXPORT_SLOW = 50;
/**
 * Passage du canal (5–20 ms) : à ×EXPORT_SLOW, il durerait moins de 1 s, trop bref pour être vu. Il est ralenti
 * davantage, d'un facteur rond (dizaine supérieure) calculé pour qu'il dure au moins EXPORT_PASS_MIN_S à l'écran ;
 * le facteur est affiché pendant le passage (chapitre 3).
 */
export const EXPORT_PASS_MIN_S = 2;
export const EXPORT_PASS_SLOW = Math.max(EXPORT_SLOW,
  Math.ceil((EXPORT_PASS_MIN_S * 1000) / fact('mrnaExportTransportTime').range[1] / 10) * 10);

/**
 * Ralenti du balayage de la 5′UTR (chapitre 5 ; SCALE_CHEATS initiationStylized) : choix de mise en scène.
 * Le facteur est affiché pendant le balayage ; la durée à l'écran en découle (fait scanningRate).
 */
export const SCAN_SLOW = 10;
/** Nucléotides de l'ARNm dessinés au chapitre 5, depuis l'extrémité 5′ (SCALE_CHEATS initiationStylized). */
export const INIT_MRNA_NT = 90;
/**
 * Ellipse de l'élongation (chapitre 6 ; SCALE_CHEATS elongationPace) : codons lus hors champ, de `from` à `to` ; le
 * dernier cycle montré lit le codon to + 1, qui fait sortir du tunnel tout le peptide signal (24 aa + capacité retenue).
 */
export const ELONGATION_ELLIPSIS = Object.freeze({ from: 9, to: SIGNAL_AA + Math.round((tunnelRange[0] + tunnelRange[1]) / 2) - 1 });
/** Codons décodés à l'écran au chapitre 7, après le codon qui fait sortir le peptide signal (choix de mise en scène). */
export const TRANSLOCATION_CODONS_SHOWN = 12;
/** Codons décodés à l'écran au début du chapitre 8, avant l'ellipse (le temps du raccord sans voile avec le chapitre 7). */
export const TERMINATION_LEAD_CODONS = 5;
export const TERMINATION_ELLIPSIS = Object.freeze({ from: ELONGATION_ELLIPSIS.to + 2 + TRANSLOCATION_CODONS_SHOWN + TERMINATION_LEAD_CODONS, to: PREPRO_LENGTH - 2 });
const regionText = (r) => `${r.from}–${r.to}`;

export const SCALE_CHEATS = Object.freeze([
  { id: 'rnaStretched', params: { nt: NT_SPACING_NM, dnaRise: SIZES.dnaRisePerBp.nm } },
  { id: 'aminoAcidBeads', params: { spacing: AA_SPACING_NM, diameter: 2 * AA_RADIUS_NM } },
  { id: 'nucleotideBeads', params: { ratio: PYRIMIDINE_RATIO } },
  { id: 'abcSitesOneCodon', params: { codon: Math.round(3 * NT_SPACING_NM * 10) / 10 } },
  { id: 'grooves', params: {} },
  { id: 'bubbleWidth', params: {} },
  { id: 'rnaDnaHybrid', params: { bp: fact('rnaDnaHybridLength').range[1], nt: NT_SPACING_NM } },
  { id: 'ribosomeRatchet', params: {} },
  { id: 'smallSubunitStylized', params: {} },
  { id: 'tunnelShortened', params: { capacity: Math.round((tunnelRange[0] + tunnelRange[1]) / 2), signal: SIGNAL_AA, min: SIGNAL_AA + tunnelRange[0], max: SIGNAL_AA + tunnelRange[1] } },
  { id: 'noPolysome', params: {} },
  { id: 'trnaEqualArms', params: {} },
  { id: 'factorsStylized', params: {} },
  { id: 'intronsShortened', params: {} },
  { id: 'splicingTogether', params: {} },
  { id: 'chainLaidOut', params: {} },
  { id: 'lariatBranchPoint', params: {} },
  { id: 'polyAShortened', params: { real: fact('polyATailLength').value, min: fact('polyATailMedianSteadyState').range[0], max: fact('polyATailMedianSteadyState').range[1] } },
  { id: 'membranesStylized', params: {} },
  { id: 'erRibosomeCount', params: {} },
  { id: 'granuleCore', params: { min: fact('insulinPerGranule').range[0], max: fact('insulinPerGranule').range[1] } },
  { id: 'immatureGranule', params: { drawn: GRANULE_PARTICLES, d: round1(GRANULE_PARTICLE_NM), min: fact('insulinPerGranule').range[0], max: fact('insulinPerGranule').range[1] } },
  { id: 'betaCellOwnScale', params: {} },
  { id: 'betaCellDetails', params: {
    // diamètre dessiné / diamètre réel, à l'échelle propre de la cellule
    pore: round1((2 * (1 + BETA_CELL_DRAW.poreTube) * BETA_CELL_DRAW.poreOfNucleus * SIZES.nucleus.nm / 2) / SIZES.nuclearPore.nm),
    pores: BETA_CELL_DRAW.poreCount,
    ribo: round1((2 * BETA_CELL_DRAW.ribosomeOfCell * SIZES.betaCell.nm / 2) / SIZES.ribosome80S.nm),
  } },
  { id: 'zincSphere', params: { d: 2 * ZINC_RADIUS_NM } },
  { id: 'insulinTrace', params: {} },
  { id: 'proinsulinFold', params: {} },
  { id: 'hybridStates', params: {} },
  { id: 'capBead', params: {} },
  { id: 'eif3Small', params: {} },
  { id: 'wobble', params: {} },
  { id: 'golgiScale', params: { factor: Math.round(GOLGI_CISTERNA_NM / toNm(2 * GOLGI_DRAW_RADIUS * 1.06)), real: GOLGI_CISTERNA_NM / 1000 } },
  { id: 'rnaFolded', params: {} },
  // chapitres 0 et 1 (jalon C1)
  { id: 'diveScale', params: {} },
  { id: 'chromatinStylized', params: { d: fact('nucleosomeDiameter').value, bp: fact('nucleosomeBp').value } },
  { id: 'exocytosisStylized', params: {} },
  { id: 'ntpStylized', params: {} },
  { id: 'transcriptionFactorsHidden', params: {} },
  { id: 'capLater', params: { min: fact('capAddedAtLength').range[0], max: fact('capAddedAtLength').range[1] } },
  { id: 'transcriptShort', params: { nt: TRANSCRIPT_SHOWN_NT, gene: GENE.primaryTranscriptLength } },
  { id: 'polIIStylized', params: {} },
  { id: 'nucleoplasmSparse', params: {} },
  { id: 'crossedPore', params: {
    // diamètre extérieur de l'anneau du pore traversé (arrondi à 10 nm) ; pore et canal réels
    d: Math.round((SIZES.betaCell.nm * BETA_CELL_DRAW.pathPoreHoleOfCell * 2 * (1 + BETA_CELL_DRAW.pathPoreTube)) / (1 - BETA_CELL_DRAW.pathPoreTube) / 10) * 10,
    min: fact('nuclearPoreDiameter').range[0], max: fact('nuclearPoreDiameter').range[1],
    cmin: fact('nuclearPoreChannel').range[0], cmax: fact('nuclearPoreChannel').range[1],
  } },
  { id: 'processingOrder', params: {} },
  { id: 'spliceosomeBlock', params: {} },
  { id: 'cleavageStylized', params: { nt: CLEAVAGE_DOWNSTREAM_NT } },
  { id: 'mrnpCoil', params: {} },
  // chapitres 4 et 5 (jalon C3)
  { id: 'trnaChargingStylized', params: {} },
  { id: 'initiationStylized', params: { slow: SCAN_SLOW, nt: INIT_MRNA_NT } },
  // chapitre 6 (jalon C4)
  { id: 'elongationStylized', params: {} },
  { id: 'elongationPace', params: {
    from: ELONGATION_ELLIPSIS.from, to: ELONGATION_ELLIPSIS.to, rate: fact('translationElongationRate').value,
    real: Math.round((ELONGATION_ELLIPSIS.to - ELONGATION_ELLIPSIS.from + 1) / fact('translationElongationRate').value),
  } },
  // chapitres 7 et 8 (jalon C5)
  { id: 'erTargetingStylized', params: { rate: fact('translationElongationRate').value } },
  { id: 'translocatedLoop', params: { n: regionText(SIGNAL_REGIONS.n), h: regionText(SIGNAL_REGIONS.h), c: regionText(SIGNAL_REGIONS.c) } },
  { id: 'terminationStylized', params: {
    from: TERMINATION_ELLIPSIS.from, to: TERMINATION_ELLIPSIS.to, rate: fact('translationElongationRate').value,
    real: Math.round((TERMINATION_ELLIPSIS.to - TERMINATION_ELLIPSIS.from + 1) / fact('translationElongationRate').value),
  } },
  { id: 'signalCleavageTiming', params: {} },
  // chapitres 9 et 10 (jalon C6)
  // (chaîne repliée agrandie au pas des perles : ≈ AA_SPACING / pas des Cα, au-delà de la barre d'échelle)
  { id: 'foldingStylized', params: { k: Math.round(AA_SPACING_NM / CA_SPACING_NM), aK: A_CHAIN_BEAD } },
  // (vue moléculaire : perles au pas réel des Cα, diamètre ≈ 2 AA_RADIUS / AA_SPACING × pas des Cα × réduction)
  { id: 'maturationStylized', params: { k: MATURATION_CARGO_ENLARGE, bead: Math.round(100 * 2 * AA_RADIUS_NM / AA_SPACING_NM * CA_SPACING_NM * MATURATION_BEAD) / 100, aBead: Math.round(100 * 2 * AA_RADIUS_NM / AA_SPACING_NM * CA_SPACING_NM * MATURATION_BEAD * A_CHAIN_BEAD) / 100 } },
  { id: 'exportPath', params: { total: fact('mrnaExportTotalTime').value, slow: EXPORT_SLOW, passSlow: EXPORT_PASS_SLOW, passMax: fact('mrnaExportTransportTime').range[1], min: fact('mrnpTravelToPoreTime').range[0], max: fact('mrnpTravelToPoreTime').range[1] } },
].map((c) => Object.freeze({ ...c, key: `molecules.cheat.${c.id}`, params: Object.freeze(c.params) })));
