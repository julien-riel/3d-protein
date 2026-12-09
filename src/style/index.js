/**
 * Style du site : variante 09 « Synthèse douce » (docs/DIRECTION-ARTISTIQUE.md fait foi).
 *
 * Les chapitres et les molécules ne créent jamais leurs couleurs ni leurs matériaux : ils les
 * demandent ici par RÔLE moléculaire. Changer de direction artistique ne touche que ce dossier.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   import { style } from '../style/index.js';
 *
 *   style.palette                      { rôle: '#hex' } — palette finale (§2), lecture seule
 *   style.roleClass(rôle)              'actor' | 'shell' | 'glow' | 'membrane' | 'decor' | 'particle'
 *   style.color(rôle, { emphasis })    THREE.Color (espace de travail linéaire) pour setColorAt()
 *   style.material(rôle, options)      THREE.ShaderMaterial « gelée » réglé pour ce rôle
 *   style.mesh(géométrie, rôle, options)               THREE.Mesh prêt à l'emploi (ordre de dessin réglé)
 *   style.instanced(géométrie, rôle, nombre, options)  THREE.InstancedMesh prêt à l'emploi
 *   style.createDecor(options)         foule + neige marine du lieu ({ group, update(s, motion), dispose() })
 *   style.shapes                       { blobGeometry, membraneGeometry, ringGeometry } formes bosselées
 *   style.places                       ambiances par lieu (§4) : nucleus, pore, cytoplasm, erLumen, golgi, granule
 *   style.ui                           couleurs de l'interface (§7.2)
 *   style.lightDir                     direction de la lumière unique, en espace vue (§3.3)
 *   style.quality                      { decorScale } réglé par la qualité adaptative (lecture seule)
 *   style.setHighlight(objet, valeur)  repère #FFD166 (§7.2) sur un objet et ses enfants : 0 rien,
 *                                      ~0,5 survol, 1 sélection (appelé par l'application, pas par les chapitres)
 *
 * Ajouts rétrocompatibles (décembre) :
 *   - createDecor({ views, avoid, foreground }) : foule placée dans le champ des plans (voir decor.js) ;
 *     sans `views`, comportement d'origine.
 *   - Couleurs très claires : lumière diffuse et transmise modérées automatiquement (pas de surface brûlée).
 *   - Fonds de lieu affichés exactement aux hex du §4 (inverse du rendu des tons), fondus en OKLCh.
 *
 * Rôles (palette.js) :
 *   ADN/ARN  dnaTemplate dnaCoding mrna baseA baseG baseU baseC baseT
 *   machines rnaPolII ribosome40S ribosome60S trna srp sec61 nuclearPore
 *   insuline signalPeptide chainB cPeptide chainA disulfide disulfideHalo
 *   chimie   aaHydrophobic aaPolar aaBasic aaAcidic aaCysteine
 *   membranes nuclearEnvelope erMembrane golgiMembrane granuleMembrane granuleCore
 *   décor    crowd particle
 *   Un rôle inconnu lève une erreur : ajouter d'abord la couleur dans palette.js (après palette_check.py).
 *
 * Options de material / mesh / instanced :
 *   emphasis: 'actor' (défaut, saturé) | 'known' (molécule déjà vue, désaturée d'environ 50 %, §2.1)
 *   instanceColors: true   couleur de base blanche : la couleur vient de setColorAt(i, style.color(…))
 *   opacity: nombre         remplace l'opacité de la classe (à éviter : la classe suit la direction)
 *   class: 'actor' | …      force la classe (ex. une perle de chaîne en 'glow' le temps d'un geste)
 *
 * Classes et ordre de dessin (corrige le prototype où le décor masquait l'ARNm) :
 *   actor (0) → shell (1, ribosome, Pol II, pore, translocon : dessinés APRÈS ce qu'ils enveloppent)
 *   → decor/particle (2) → membrane (3). Les acteurs et enveloppes reçoivent le liseré d'encre
 *   quand ils sont nets ; le décor et les membranes jamais.
 *
 * Règles :
 *   - Ne jamais placer une membrane entre la caméra et l'acteur net (elle écrit la profondeur).
 *   - Libérer dans exit() : geometry.dispose(), material.dispose() (chaque appel crée un matériau neuf).
 *   - Pour la mise au point, le chapitre déclare un point focal (voir src/core/camera-rig.js).
 *
 * Exemple :
 *   const geo = style.shapes.blobGeometry({ detail: 20, radii: [2.4, 1.7, 2], seed: 11 });
 *   const ribo = style.mesh(geo, 'ribosome60S');
 *   const bases = style.instanced(beadGeo, 'mrna', 120, { instanceColors: true });
 *   bases.setColorAt(0, style.color('baseA'));
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { PALETTE, PLACES, UI_COLORS, roleClass } from './palette.js';
import { CLASS_PARAMS, LIGHT_DIR, jellyMaterial, setMicroRelief } from './materials.js';
import { AMBIENT_UNIFORMS, Ambience } from './ambience.js';
import { blobGeometry, membraneGeometry, ringGeometry } from './shapes.js';
import { createDecor } from './decor.js';

export { Ambience } from './ambience.js';
export { PostPipeline, POST_09 } from './post.js';
export { PALETTE, PLACES, PLACE_IDS, UI_COLORS } from './palette.js';

const _gray = new THREE.Color();

function color(role, { emphasis = 'actor' } = {}) {
  const hex = PALETTE[role];
  if (!hex) throw new Error(`style : rôle inconnu « ${role} »`);
  const c = new THREE.Color(hex);
  if (emphasis === 'known') {
    // désaturation d'environ 50 % vers la luminance (§2.1, principe 2)
    const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    c.lerp(_gray.setRGB(l, l, l), 0.5);
  }
  return c;
}

/** Luminance (linéaire) au-delà de laquelle l'intensité lumineuse d'un acteur est modérée. */
const BRIGHT_LUM = 0.3;

// Couleur très claire : toute la lumière (diffuse, transmise, liseré de Fresnel, bords MEB) est
// multipliée par un même gain, ce qui garde la teinte de l'hex et les rapports du §3.1 (back reste 0,9)
// tout en laissant la surface sous le seuil du bloom (§3.6). Le reflet spéculaire n'est pas touché.
function compensateBrightness(m, c, cls) {
  if (cls === 'membrane') return;
  const lum = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
  if (cls === 'glow') { // les lueurs passent le seuil exprès : modération plus douce (cœur du granule)
    const g = Math.min(1, Math.pow(0.45 / Math.max(lum, 1e-3), 0.8));
    m.uniforms.uCore.value *= g;
    m.uniforms.uBack.value *= Math.max(g, 0.6);
    m.uniforms.uRim.value *= Math.max(g, 0.7);
    return;
  }
  m.uniforms.uGain.value = Math.min(1, Math.pow(BRIGHT_LUM / Math.max(lum, 1e-3), 0.85));
}

function material(role, { emphasis = 'actor', instanceColors = false, opacity, class: forced } = {}) {
  if (!PALETTE[role]) throw new Error(`style : rôle inconnu « ${role} »`);
  const cls = forced ?? roleClass(role);
  const p = CLASS_PARAMS[cls];
  if (!p) throw new Error(`style : classe inconnue « ${cls} »`);
  const m = jellyMaterial({ ...p, opacity: opacity ?? p.opacity });
  if (cls === 'decor' || cls === 'particle') {
    // teinte partagée avec l'ambiance : la foule change de couleur avec le lieu
    m.uniforms.uColor = cls === 'decor' ? AMBIENT_UNIFORMS.crowdTint : AMBIENT_UNIFORMS.particleTint;
  } else if (!instanceColors) {
    const c = color(role, { emphasis });
    m.uniforms.uColor.value.copy(c);
    // Couleurs très claires (ARNm ivoire, SRP, peptide C, chaîne A…) : la lumière diffuse et
    // transmise est ramenée à celle d'une couleur de luminance BRIGHT_LUM, pour que la surface reste
    // sous le seuil du bloom (§3.6) et garde sa teinte après ACES. Le liseré est intact.
    compensateBrightness(m, c, cls);
  }
  m.name = `style:${role}`;
  m.userData = { role, styleClass: cls, mask: p.mask, order: p.order };
  return m;
}

function mesh(geometry, role, options) {
  const m = new THREE.Mesh(geometry, material(role, options));
  m.renderOrder = m.material.userData.order;
  m.userData.role = role;
  return m;
}

function instanced(geometry, role, count, options = {}) {
  const m = new THREE.InstancedMesh(geometry, material(role, options), count);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (options.instanceColors) {
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
  }
  m.frustumCulled = false; // les instances bougent : pas de sphère englobante fixe
  m.renderOrder = m.material.userData.order;
  m.userData.role = role;
  return m;
}

export const style = {
  palette: PALETTE,
  places: PLACES,
  ui: UI_COLORS,
  lightDir: LIGHT_DIR,
  quality: { decorScale: 1 },
  roleClass,
  color,
  material,
  mesh,
  instanced,
  createDecor: (options) => createDecor(style, options),
  setHighlight(object, amount = 1) {
    object?.traverse?.((o) => {
      const u = o.material?.uniforms?.uHighlight;
      if (u && o.material.userData?.styleClass !== 'membrane') u.value = amount;
    });
  },
  shapes: { blobGeometry, membraneGeometry, ringGeometry },
  /** Réservé au moteur (qualité adaptative, §6.2). */
  _setQuality({ decorScale, microRelief }) {
    if (decorScale !== undefined) style.quality.decorScale = decorScale;
    if (microRelief !== undefined) setMicroRelief(microRelief);
  },
  /** Réservé au moteur : crée l'ambiance (fond + brouillard) dans une scène. */
  _createAmbience: (scene) => new Ambience(scene),
};

export default style;
