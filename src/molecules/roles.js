/**
 * Rôles de style des molécules.
 *
 * Les molécules ne créent ni couleur ni matériau : elles demandent un rôle à src/style/. Certains
 * acteurs n'ont pas encore de rôle dans la palette (facteurs, enzymes, zinc, membrane plasmique…).
 * En attendant, on emprunte un rôle existant choisi pour ne pas heurter les autres acteurs de la
 * même scène ; la forme (silhouette) reste l'indice principal. Dès que src/style/palette.js
 * définit le rôle logique (même nom), il est utilisé automatiquement, avec sa classe propre.
 *
 *   resolveRole(style, logical)        → { role, options }  options à passer à style.material/mesh/instanced
 *   roleMesh(style, geo, logical, o)   → THREE.Mesh
 *   roleInstanced(style, geo, logical, n, o) → THREE.InstancedMesh
 *   MISSING_ROLES                      table des emprunts (depuis la revue 3, tous ces rôles sont dans la
 *                                      palette : la table ne sert plus que de filet si un rôle disparaissait)
 *   AA_CLASS_ROLE, REGION_ROLE, BASE_ROLE  correspondances données → rôles de la palette
 *   DENSE, AA_FINISH, aminoAcidOptions(forme)  options des perles : lisses (relief 0), fini mat / lisse
 */

/** Rôle logique manquant → rôle emprunté et classe imposée. */
export const MISSING_ROLES = Object.freeze({
  // noms exacts annoncés pour src/style/palette.js (bascule automatique dès qu'ils existent)
  eif: { fallback: 'granuleMembrane', class: 'actor' },     // initiation (eIF4F, eIF3) : or ; aucun granule dans ces scènes
  eef1a: { fallback: 'golgiMembrane', class: 'actor' },     // élongation : lavande, distinct de l'ARNt et du ribosome
  eef2: { fallback: 'nuclearEnvelope', class: 'actor' },    // translocation : bleu acier
  erf1: { fallback: 'aaPolar', class: 'actor' },            // terminaison : menthe (la chaîne y est colorée par région)
  aars: { fallback: 'rnaPolII', class: 'actor' },           // cytosol : la Pol II n'y est jamais
  signalPeptidase: { fallback: 'nuclearEnvelope', class: 'actor' },
  pdi: { fallback: 'rnaPolII', class: 'actor' },            // lumière du RE
  pc13: { fallback: 'sec61', class: 'actor' },              // granule : pas de Sec61
  cpe: { fallback: 'nuclearEnvelope', class: 'actor' },     // granule
  zinc: { fallback: 'nuclearPore', class: 'glow' },         // ion métallique : gris argent lumineux
  clathrin: { fallback: 'nuclearPore', class: 'actor' },    // manteau du granule immature
  spliceosome: { fallback: 'golgiMembrane', class: 'shell' }, // noyau : masse translucide autour de l'intron
  nxf1: { fallback: 'granuleMembrane', class: 'actor' },    // export : or (pas de granule dans le noyau)
  intron: { fallback: 'signalPeptide', class: 'actor' },    // gris neutre : séquence intérieure non montrée
  cap: { fallback: 'disulfideHalo', class: 'actor' },       // coiffe 5' : perle dorée distincte de l'ARNm ivoire
  rrna: { fallback: 'ribosome60S', class: 'actor' },        // repère du centre peptidyl-transférase
  plasmaMembrane: { fallback: 'crowd', class: 'membrane' }, // membrane plasmique de la vue d'ensemble
  nucleoplasm: { fallback: 'nuclearEnvelope', class: 'membrane' },
  ribosomeMarker: { fallback: 'ribosome60S', class: 'actor' }, // ribosomes en points sur le RE de la vue d'ensemble
  // sans rôle annoncé : emprunts durables
  erf3: { fallback: 'eef1a', class: 'actor' },              // GTPase homologue d'eEF1A, jamais présente en même temps
  srpReceptor: { fallback: 'nuclearPore', class: 'actor' }, // récepteur de la SRP (sur la membrane du RE)
  dibasic: { fallback: 'aaBasic', class: 'actor' },        // sites dibasiques RR / KR (désormais dans la palette)
});

/** Classe physico-chimique (src/data/amino-acids.js) → rôle de la lentille « chimie ». */
export const AA_CLASS_ROLE = Object.freeze({
  hydrophobic: 'aaHydrophobic', polar: 'aaPolar', basic: 'aaBasic', acidic: 'aaAcidic', cysteine: 'aaCysteine',
});

/** Classe physico-chimique → forme de perle (second indice que la couleur, DIRECTION-ARTISTIQUE §2.5). */
export const AA_SHAPE = Object.freeze({
  hydrophobic: 'knobbly', polar: 'smooth', basic: 'long', acidic: 'flat', cysteine: 'sulfur',
});

/** Région (src/data/insulin.js REGIONS) → rôle de la lentille par défaut (segments). */
export const REGION_ROLE = Object.freeze({
  signal: 'signalPeptide', bChain: 'chainB', bcJunction: 'dibasic', cPeptide: 'cPeptide',
  caJunction: 'dibasic', aChain: 'chainA',
});

/** Base → rôle. */
export const BASE_ROLE = Object.freeze({ A: 'baseA', G: 'baseG', C: 'baseC', U: 'baseU', T: 'baseT', I: 'baseI' });

/** Rôle effectif et options de matériau pour un rôle logique. */
export function resolveRole(style, logical, options = {}) {
  if (style.palette[logical]) return { role: logical, options };
  const miss = MISSING_ROLES[logical];
  if (!miss) throw new Error(`molecules : rôle inconnu « ${logical} »`);
  // l'emprunt peut lui-même être un rôle logique en attente (erf3 → eef1a → …)
  const r = resolveRole(style, miss.fallback, options);
  return { role: r.role, options: { ...r.options, class: miss.class, ...options } };
}

export function roleMesh(style, geometry, logical, options) {
  const { role, options: o } = resolveRole(style, logical, options);
  const m = style.mesh(geometry, role, o);
  m.userData.role = role;
  m.userData.logicalRole = logical;
  return m;
}

export function roleInstanced(style, geometry, logical, count, options) {
  const { role, options: o } = resolveRole(style, logical, options);
  const m = style.instanced(geometry, role, count, o);
  m.userData.logicalRole = logical;
  return m;
}

export function roleColor(style, logical, options) {
  const { role } = resolveRole(style, logical);
  return style.color(role, options);
}

/**
 * Couleur d'instance d'un rôle logique (emprunts de MISSING_ROLES résolus). src/style/ compense désormais
 * les couleurs claires dans le shader, y compris par instance : la couleur est rendue telle quelle.
 */
export function instanceColor(style, role, { emphasis = 'actor' } = {}, out) {
  // (screen : compensation à l'écran des couleurs d'instance, src/style/)
  const c = style.color(resolveRole(style, role).role, { emphasis, screen: true });
  return out ? out.copy(c) : c;
}

/** Options communes des assemblages de perles serrées : variante « dense », sans micro-relief (perles lisses). */
export const DENSE = Object.freeze({ dense: true, relief: 0 });

/** Fini de surface par forme de perle (troisième indice après couleur et forme, §2.5) : hydrophobe mat, polaire lisse. */
export const AA_FINISH = Object.freeze({ knobbly: 'matte', smooth: 'smooth', sulfur: 'sulfur' });

/** Options d'une perle d'acide aminé de forme `shape` (DENSE + fini). */
export const aminoAcidOptions = (shape) => (AA_FINISH[shape] ? { ...DENSE, finish: AA_FINISH[shape] } : DENSE);
