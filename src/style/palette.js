// Palette finale de la variante 09 « Synthèse douce » (docs/DIRECTION-ARTISTIQUE.md §2, §4, §7).
// Données pures (sans three) : hex sRGB par rôle moléculaire, ambiances par lieu, couleurs d'interface.
// Toute nouvelle couleur doit repasser art-directions/tools/palette_check.py.

/** Couleur de base de chaque rôle moléculaire (§2.2 à §2.7). */
export const PALETTE = Object.freeze({
  // Acides nucléiques (§2.2)
  dnaTemplate: '#8FA8F0', // brin matrice : ruban plus épais (×1,3), légèrement lumineux
  dnaCoding: '#6A80AA',   // brin codant : ruban fin et mat
  mrna: '#FFF1D6',        // squelette de l'ARNm (ivoire)
  baseA: '#F2CF3B',       // purine : perle grande
  baseG: '#F2713A',       // purine : perle grande
  baseU: '#6FD3FF',       // pyrimidine : perle petite (≈ 0,7 × purine)
  baseC: '#B57BFF',       // pyrimidine : perle petite
  baseT: '#2BD9A6',       // pyrimidine : ADN seulement
  // Machines moléculaires (§2.3)
  rnaPolII: '#6A5AE0',
  ribosome40S: '#2F9EE8',
  ribosome60S: '#46E0C8',
  trna: '#D04A94',
  srp: '#E0E0FF',
  sec61: '#5866F0',
  nuclearPore: '#B8C4D6',
  // Insuline, lentille par défaut (§2.4)
  signalPeptide: '#9AA0A8',
  chainB: '#F59E2A',
  cPeptide: '#D0B0FF',
  chainA: '#9DFF7A',
  disulfide: '#FFFFFF',
  disulfideHalo: '#FFE27A',
  // Acides aminés, lentille « chimie » (§2.5)
  aaHydrophobic: '#D8D2C4',
  aaPolar: '#7EE0B5',
  aaBasic: '#5AA9FF',
  aaAcidic: '#FF5F5F',
  aaCysteine: '#FFE14D',
  // Membranes et compartiments (§2.6)
  nuclearEnvelope: '#7FA3C8',
  erMembrane: '#9FB9C6',
  golgiMembrane: '#A89BD0',
  granuleMembrane: '#D9C27A',
  granuleCore: '#FFD27A',
  // Décor (§2.7, variante 09)
  crowd: '#48606C',     // teinte moyenne de la foule ; la teinte réelle suit le lieu (PLACES.*.crowd)
  particle: '#B8D8E0',  // neige marine
});

/**
 * Classe de matériau de chaque rôle :
 *  - actor    : gelée nette, micro-relief, liseré d'encre (acteurs de l'étape)
 *  - shell    : grande masse translucide dessinée après les acteurs qu'elle enveloppe (ribosome, Pol II, pore)
 *  - glow     : petit objet lumineux qui passe le seuil du bloom (ponts disulfure, cœur du granule)
 *  - membrane : voile translucide, liseré plus clair, double face
 *  - decor    : foule anonyme (dessinée après les acteurs, jamais de liseré)
 *  - particle : neige marine
 */
export const ROLE_CLASS = Object.freeze({
  rnaPolII: 'shell', ribosome40S: 'shell', ribosome60S: 'shell', nuclearPore: 'shell', sec61: 'shell',
  disulfide: 'glow', disulfideHalo: 'glow', granuleCore: 'glow',
  nuclearEnvelope: 'membrane', erMembrane: 'membrane', golgiMembrane: 'membrane', granuleMembrane: 'membrane',
  crowd: 'decor', particle: 'particle',
});

export const roleClass = (role) => ROLE_CLASS[role] ?? 'actor';

/** Couleurs de la foule de la variante 09 (§2.7) : servent de variations autour de la teinte du lieu. */
export const CROWD_09 = ['#3E6472', '#4B5D6E', '#43665F', '#535A72'];

/**
 * Ambiance par lieu (§4). bg : dégradé haut → bas ; fog : couleur et densité ;
 * glow : halo central du fond ; crowd : teinte moyenne de la foule (désaturée, dérivée du lieu).
 */
export const PLACES = Object.freeze({
  nucleus: { bgTop: '#1B1450', bgBottom: '#07051A', fog: '#120C2E', density: 0.05, glow: '#1A1448', crowd: '#4E4C78' },
  pore: { bgTop: '#16234A', bgBottom: '#050A1A', fog: '#0E1A33', density: 0.045, glow: '#16264E', crowd: '#4A5876' },
  cytoplasm: { bgTop: '#0A4256', bgBottom: '#020D1A', fog: '#04263A', density: 0.05, glow: '#0B3448', crowd: '#48606C' },
  erLumen: { bgTop: '#0B3A35', bgBottom: '#031512', fog: '#062A26', density: 0.05, glow: '#0A302C', crowd: '#41655D' },
  golgi: { bgTop: '#2A1E48', bgBottom: '#0B0718', fog: '#1A1230', density: 0.045, glow: '#241A40', crowd: '#5A5276' },
  granule: { bgTop: '#2E2108', bgBottom: '#0C0803', fog: '#1E1505', density: 0.055, glow: '#2A1E08', crowd: '#695A40' },
});

export const PLACE_IDS = Object.keys(PLACES);

/** Couleurs de l'interface 2D (§7.2, §7.3). */
export const UI_COLORS = Object.freeze({
  text: '#EAF6FA',
  textSecondary: '#A9C3CC',
  textTertiary: '#7E9AA5',
  accent: '#7FE3D2',
  focus: '#FFD166',
  panel: 'rgba(6, 20, 30, 0.72)',
  panelBorder: 'rgba(200, 240, 255, 0.12)',
  panelSolid: '#0A1C27',
  sequenceBand: '#07141C',
});
