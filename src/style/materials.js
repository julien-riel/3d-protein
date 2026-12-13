// Matériau « gelée » de la variante 09, porté de art-directions/js/materials.js (mode JELLY).
// Lumière enveloppée + lumière transmise (« éclairé de l'intérieur ») + liseré de Fresnel + reflet,
// micro-relief façon MEB et bords éclairés en option. Gère InstancedMesh (instanceColor) et le brouillard.
import * as THREE from 'three';
import { ACES_IN_INV, ACES_OUT_INV } from './color.js';

const EXPOSURE = 1.25; // POST_09.exposure (post.js importe ce module : pas d'import circulaire)


// Matrices de l'inverse d'ACES (lignes), injectées dans le GLSL.
const row = (r) => `vec3(${r.map((v) => v.toFixed(7)).join(', ')})`;
const ACES_GLSL = /* glsl */`
const vec3 OI0 = ${row(ACES_OUT_INV[0])}, OI1 = ${row(ACES_OUT_INV[1])}, OI2 = ${row(ACES_OUT_INV[2])};
const vec3 II0 = ${row(ACES_IN_INV[0])}, II1 = ${row(ACES_IN_INV[1])}, II2 = ${row(ACES_IN_INV[2])};
float rrtInv(float y) {
  float A = 0.983729 * y - 1.0, B = 0.432951 * y - 0.0245786, C = 0.238081 * y + 0.000090537;
  return (-B - sqrt(max(B * B - 4.0 * A * C, 0.0))) / (2.0 * A);
}
// couleur à donner avant le rendu des tons (ACES, exposition ${EXPOSURE}) pour afficher lin
vec3 acesInv(vec3 lin) {
  lin = min(max(lin, 0.0), vec3(0.95));
  vec3 v = max(vec3(dot(OI0, lin), dot(OI1, lin), dot(OI2, lin)), 0.0);
  vec3 x = max(vec3(rrtInv(v.r), rrtInv(v.g), rrtInv(v.b)), 0.0);
  return max(vec3(dot(II0, x), dot(II1, x), dot(II2, x)), 0.0) * 0.6 / ${EXPOSURE.toFixed(4)};
}
vec3 toOklab(vec3 c) {
  vec3 lms = vec3(dot(vec3(0.4122214708, 0.5363325363, 0.0514459929), c),
                  dot(vec3(0.2119034982, 0.6806995451, 0.1073969566), c),
                  dot(vec3(0.0883024619, 0.2817188376, 0.6299787005), c));
  lms = pow(max(lms, 0.0), vec3(1.0 / 3.0));
  return vec3(dot(vec3(0.2104542553, 0.7936177850, -0.0040720468), lms),
              dot(vec3(1.9779984951, -2.4285922050, 0.4505937099), lms),
              dot(vec3(0.0259040371, 0.7827717662, -0.8086757660), lms));
}
vec3 fromOklab(vec3 o) {
  float l = o.x + 0.3963377774 * o.y + 0.2158037573 * o.z;
  float m = o.x - 0.1055613458 * o.y - 0.0638541728 * o.z;
  float s = o.x - 0.0894841775 * o.y - 1.2914855480 * o.z;
  vec3 lms = vec3(l * l * l, m * m * m, s * s * s);
  return max(vec3(dot(vec3(4.0767416621, -3.3077115913, 0.2309699292), lms),
                  dot(vec3(-1.2684380046, 2.6097574011, -0.3413193965), lms),
                  dot(vec3(-0.0041960863, -0.7034186147, 1.7076147010), lms)), 0.0);
}
float lumB(vec3 c) { return dot(c, vec3(0.2126729, 0.7151522, 0.0721750)); } // luminance du filtre du bloom (three)
`;

const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
uniform vec3 uColor;
uniform float uComp, uCenterK, uCap, uLOffset, uChromaK;
uniform vec2 uOof;
// plan net (style.setFocus, partagé) : distance, demi-profondeur nette, gain du cercle de flou,
// FOCUS_CAP × luminance de l'hex de l'acteur net (0 : pas de limite)
uniform vec4 uFocus;
uniform float uDepthBias; // rapproche la profondeur (unités du monde, le long du rayon de vue), position à l'écran inchangée
varying vec2 vOof;
varying vec3 vN;
varying vec3 vV;
varying vec3 vBase;
varying vec3 vRimBase;
varying float vW;
#ifdef USE_GLOW
uniform float uPeak;
varying vec3 vC;     // espace vue : du centre de l'objet (ou de l'instance) au sommet
varying float vGlow; // gain du noyau : porte le centre de la lueur à uPeak × uCap
#endif
#ifdef USE_EDGE_FADE
attribute float edgeFade;
varying float vEdge;
#endif
#ifdef USE_MICRO
varying vec3 vObj;
#endif
${ACES_GLSL}
void main() {
  vec3 transformed = position;
  #ifdef USE_MICRO
    vObj = position;
  #endif
  vec3 n = normal;
  #ifdef USE_INSTANCING
    transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
    n = mat3(instanceMatrix) * n;
  #endif
  vec3 base = uColor;
  #ifdef USE_INSTANCING_COLOR
    base *= instanceColor;
  #endif
  // Couleurs claires (acteurs, enveloppes, lueurs) : la couleur de base est choisie pour que le centre
  // éclairé s'affiche à l'hex du rôle (OKLab, clarté -0,04), après rendu des tons ; si cela dépasse le
  // seuil du bloom (uCap), on baisse la clarté OKLab à a, b constants (teinte et chroma gardées).
  // Calcul par sommet : vaut aussi pour les couleurs par instance (setColorAt).
  float lum = dot(base, vec3(0.2126, 0.7152, 0.0722));
  // toutes les couleurs (sombres comprises : Pol II, ARNt) : le centre éclairé s'affiche à l'hex
  float w = uComp;
  vW = w;
  // hors foyer : par objet (uOof), ou par instance (uOof.x < 0) d'après la profondeur du centre de
  // l'instance, avec la formule de l'application (cercle de flou -> flou 0..1)
  vOof = uOof;
  #ifdef USE_INSTANCING
    if (uOof.x < 0.0) {
      float zi = max(0.1, -(modelViewMatrix * (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0))).z);
      float o = smoothstep(0.5, 1.6, uFocus.z * max(0.0, abs(zi - uFocus.x) - uFocus.y) / zi);
      float k = uFocus.w > 0.0 ? min(1.0, uFocus.w / max(1e-4, lum)) : 1.0;
      vOof = vec2(o, 1.0 + (k - 1.0) * o);
    }
  #endif
  #ifdef USE_GLOW
    vGlow = 1.0;
  #endif
  vBase = base;
  // liseré et lumière transmise : intensité modérée pour les couleurs claires (le contour ne brûle pas)
  vRimBase = base * mix(1.0, min(1.0, pow(0.3 / max(lum, 1e-3), 0.85)), w);
  if (w > 0.0) {
    vec3 lab = toOklab(base);
    lab.x = max(0.0, lab.x - uLOffset);
    // chroma relevée (acteurs +12 %, enveloppes +15 %) : compense la part de couleur perdue par
    // transparence (fond et intérieur, plus neutres) et par le liseré et la lumière transmise, plus pâles
    lab.yz *= uChromaK;
    vec3 pre = acesInv(fromOklab(lab));
    // plafond au centre éclairé (point de calibrage) : le côté le plus éclairé ne le dépasse que de peu
    float capC = uCap;
    if (lumB(pre) > capC) {
      float lo = 0.0, hi = lab.x;
      for (int i = 0; i < 8; i++) {
        float mid = 0.5 * (lo + hi);
        if (lumB(acesInv(fromOklab(vec3(mid, lab.yz)))) > capC) hi = mid; else lo = mid;
      }
      pre = acesInv(fromOklab(vec3(lo, lab.yz)));
    }
    vBase = mix(base, pre / uCenterK, w);
    #ifdef USE_GLOW
      vGlow = uPeak * capC / max(lumB(pre), 1e-4);
    #endif
  }
  #ifdef USE_EDGE_FADE
    vEdge = edgeFade;
  #endif
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  vV = -mvPosition.xyz;
  vN = normalize(normalMatrix * n);
  #ifdef USE_GLOW
    vec4 c0 = vec4(0.0, 0.0, 0.0, 1.0);
    #ifdef GLOW_AXIS
      c0.y = position.y; // bâtonnet (axe local y) : noyau le long de l'axe, pas au centre de la base
    #endif
    #ifdef USE_INSTANCING
      c0 = instanceMatrix * c0;
    #endif
    vC = mvPosition.xyz - (modelViewMatrix * c0).xyz;
  #endif
  if (uDepthBias > 0.0) mvPosition.xyz *= max(0.05, 1.0 - uDepthBias / max(1e-3, length(mvPosition.xyz)));
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uCore, uRim, uRimPow, uOpacity, uSpec, uBack, uWrap, uRimAlpha, uHighlight, uGain, uFade;
uniform float uPeak;
varying vec2 vOof;
uniform float uComp, uCap, uDesat, uBilayer, uOofDim, uRimLight;
uniform vec3 uLightDir;
varying vec3 vN;
varying vec3 vV;
varying vec3 vBase;
varying vec3 vRimBase;
varying float vW;
#ifdef USE_GLOW
varying vec3 vC;
varying float vGlow;
#endif
#ifdef USE_EDGE_FADE
varying float vEdge;
#endif
float lumB(vec3 c) { return dot(c, vec3(0.2126729, 0.7151522, 0.0721750)); }
#ifdef USE_MICRO
uniform float uMicroAmp, uMicroFreq;
varying vec3 vObj;
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise3(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Relief sans tangentes (méthode du gradient de surface, comme le bumpmap de three).
vec3 perturbNormal(vec3 pos, vec3 n, float h) {
  vec3 sx = dFdx(pos), sy = dFdy(pos);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec2 dh = vec2(dFdx(h), dFdy(h));
  vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
  return normalize(abs(det) * n - grad);
}
#endif
#ifdef USE_SEM_EDGE
uniform float uSemEdge;
#endif
uniform float uSpecCap;
// gros plan (0..1, réglé par l'application pour les rôles closeFade) : micro-relief, reflet et bords fondus
uniform float uClose;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vV);
  if (!gl_FrontFacing) N = -N;
  vec3 N0 = N;
  #ifdef USE_MICRO
    // le relief s'efface quand ses grains deviennent plus petits que ~2 px (grands objets, objets lointains) :
    // sinon il se lit comme des paillettes
    vec3 q = vObj * uMicroFreq;
    float cell = length(fwidth(q));
    float microFade = (1.0 - smoothstep(0.3, 0.8, cell)) * (1.0 - uClose);
    float g = abs(vnoise3(q) - 0.5) * 2.0 + 0.5 * abs(vnoise3(q * 2.3 + 7.1) - 0.5) * 2.0;
    N = perturbNormal(-vV, N, g * uMicroAmp * microFade);
  #endif
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  // liseré sur la normale non perturbée : le micro-relief ne dessine pas de veines claires
  float fr = pow(1.0 - clamp(dot(N0, V), 0.0, 1.0), uRimPow);
  vec3 base = vBase;
  vec3 L = normalize(uLightDir);
  float wrap = clamp((dot(N, L) + uWrap) / (1.0 + uWrap), 0.0, 1.0);
  float back = pow(clamp(dot(V, -L + N0 * 0.45), 0.0, 1.0), 2.5) * uBack; // lumière transmise : forme, pas relief
  // reflet : normale non perturbée (un lobe doux par forme, jamais un semis de plaques blanches)
  vec3 Ns = N0;
  vec3 H = normalize(L + V);
  // anti-paillettes : là où la normale varie vite d'un pixel à l'autre (petites bosses, objet lointain),
  // le reflet s'élargit et baisse (à énergie égale) au lieu de se réduire à des points blancs isolés
  float nv = length(fwidth(Ns));
  float pw = mix(90.0, 10.0, smoothstep(0.015, 0.2, nv));
  float sp = pow(max(dot(Ns, H), 0.0), pw) * uSpec * (pw + 8.0) / 98.0;
  // couleurs claires : reflet modéré (spec effectif <= ~0,4)
  sp *= mix(1.0, 0.45, vW) * mix(1.0, uGain, 0.7);
  // plafond : le reflet ne dépasse pas specCap (0,25 par défaut) × la luminance de la couleur de base (pas de plaque blanche)
  sp = min(sp, uSpecCap * lumB(base)) * (1.0 - 0.6 * uClose);
  // corps (diffus) : couleur compensée ; lumière transmise, liseré et bords : couleur d'origine modérée
  vec3 rb = vRimBase;
  // (rimLight : liseré éclairci vers un gris clair ; corps sombre lisible sur fond sombre par son contour, revue D5)
  vec3 c = (base * (0.18 + 0.82 * wrap) * uCore + rb * back + mix(rb, vec3(0.6), uRimLight) * fr * uRim) * uGain;
  #ifdef USE_SEM_EDGE
    c += mix(rb, vec3(1.0), 0.6) * pow(1.0 - ndv, 3.0) * uSemEdge * uGain * (1.0 - uClose);
  #endif
  // bicouche (membranes, option) : second liseré fin, en retrait du contour
  float band = uBilayer * exp(-pow((ndv - 0.32) / 0.07, 2.0));
  c += rb * band * uRim;
  float alpha = clamp(uOpacity + fr * uRimAlpha + band * 0.25, 0.0, 1.0);
  if (uComp > 0.5) {
    // jamais une surface entière au-dessus du seuil du bloom (§3.6) : genou doux sur la luminance
    float l = lumB(c), cap = uCap / max(alpha, 0.35), k0 = 0.7 * cap;
    if (l > k0) c *= (k0 + (cap - k0) * (1.0 - exp(-(l - k0) / (cap - k0)))) / l;
  }
  // hors foyer, décidé par acteur (style.setFocus, d'après la profondeur de ses sommets) ou, pour un
  // InstancedMesh, par instance (vertex shader) :
  // vOof.x = flou 0..1 ; vOof.y = facteur de luminance (≤ 1) qui garde l'acteur flou sous FOCUS_CAP × la
  // luminance de l'hex de l'acteur net. Échelle uniforme sur tout l'acteur : le dégradé est gardé, pas de trou.
  float oof = vOof.x;
  float oofW = step(0.001, uDesat) * oof;
  c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), uDesat * oof);
  c += vec3(sp) * (1.0 - 0.6 * oofW);
  c *= vOof.y;
  // (option par rôle) grande pièce claire hors foyer : assombrie en plus, pas d'aplat blanc devant le sujet
  c *= mix(1.0, uOofDim, oof);
  float aT = clamp(alpha + sp, 0.0, 1.0);
  if (uComp > 0.5) {
    // reflet compris : seul le cœur des reflets approche le seuil du bloom (§3.6), pas leur étendue
    float k0 = uCap / max(aT, 0.35), cap = uPeak * k0, l = lumB(c);
    if (l > k0) c *= (k0 + (cap - k0) * (1.0 - exp(-(l - k0) / (cap - k0)))) / l;
  }
  #ifdef USE_GLOW
    // lueur interne (classe glow) : le corps reste sous le seuil du bloom (uCap) ; seul le noyau, face à la
    // caméra, le passe (gain vGlow) et donne le halo. Étendue fixée par la forme (direction depuis le centre de
    // l'objet, pas la normale bosselée) : même part de surface quelle que soit la taille à l'écran, la lumière
    // ou la scène ; un voile (membrane) devant ne l'éteint pas (pic ≈ 1,6 × le seuil).
    float gk = smoothstep(GLOW_EDGE, 1.0, dot(normalize(vC), V));
    c *= mix(1.0, vGlow, gk * gk);
  #endif
  #ifdef USE_EDGE_FADE
    aT *= vEdge;
  #endif
  gl_FragColor = vec4(c, aT * uFade);
  #ifdef USE_FOG
    // acteurs nets : le brouillard est compensé (au plus 90 %), pour que le centre garde l'hex du rôle
    // (teinte et chroma) ; les acteurs flous restent dans le brouillard
    float ff = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    float fc = min(ff, 0.9) * vW * (1.0 - oof);
    if (fc > 0.0 && ff < 0.98) {
      vec3 want = mix(gl_FragColor.rgb, fogColor, ff - fc);
      gl_FragColor.rgb = max((want - ff * fogColor) / (1.0 - ff), 0.0);
    }
  #endif
  #include <fog_fragment>
}`;

/** Couleur du repère de mise en avant (§7.2). */
export const HIGHLIGHT_COLOR = '#FFD166';

/** Direction de la lumière unique, en espace vue : toujours d'en haut à droite de l'écran (§3.3). */
export const LIGHT_DIR = Object.freeze([0.4, 0.75, 0.55]);

/**
 * Réglages 09 par classe de matériau (§3.1, §3.2, §2.6).
 * order : renderOrder (acteurs, puis enveloppes, puis décor, puis membranes) ;
 * mask : 1 si l'objet reçoit le liseré d'encre quand il est net.
 * comp : couleurs claires affichées à leur hex au centre éclairé, sous le seuil `cap` (luminance avant
 * rendu des tons) ; desat : désaturation des objets hors du plan net.
 */
export const CLASS_PARAMS = Object.freeze({
  actor: { core: 0.75, rim: 1.6, rimPow: 2.4, opacity: 0.64, spec: 0.5, back: 0.9, wrap: 0.6, micro: 0.008, microFreq: 11, semEdge: 0.12, order: 0, mask: 1, comp: 1, cap: 0.62, desat: 0.4, lOffset: 0.02 },
  // (specCap 0,15 : reflet plafonné sur les grandes coques, revue D5 ; 0,25 par défaut)
  shell: { core: 0.75, rim: 1.6, rimPow: 2.4, opacity: 0.46, spec: 0.5, specCap: 0.15, back: 0.9, wrap: 0.6, micro: 0.008, microFreq: 11, semEdge: 0.12, order: 1, mask: 1, comp: 1, cap: 0.57, peak: 1.0, desat: 0.4, lOffset: 0.02, chromaK: 1.15 },
  // enveloppes : cap 0,57 pour que plusieurs couches empilées (60S) restent sous le seuil du bloom.
  // lueurs : corps à l'hex du rôle (clarté abaissée s'il le faut), sous le seuil du bloom (cap 0,62 < 0,75) ;
  // noyau face à la caméra porté à peak × cap ≈ 1,2 (≈ 1,6 × le seuil) : seul lui fait le halo. Pas de reflet
  // (sa taille dépendrait de la taille à l'écran). glow : active le noyau (USE_GLOW). Hors foyer, désaturée comme
  // les acteurs (revue C6 : zinc flou plus saturé que sa teinte).
  glow: { core: 0.62, rim: 0.9, rimPow: 2.2, opacity: 0.8, spec: 0, back: 0.55, wrap: 0.6, micro: 0, semEdge: 0, order: 0, mask: 1, comp: 1, cap: 0.62, peak: 1.9, glow: 1, lOffset: 0, desat: 0.4 },
  // foule : corps plein, liseré discret (un liseré fort sur un corps transparent se lit comme un anneau creux)
  decor: { core: 0.7, rim: 0.7, rimPow: 2.4, rimAlpha: 0.3, opacity: 0.4, spec: 0.45, back: 0.8, wrap: 0.6, micro: 0, semEdge: 0, order: 2, mask: 0 },
  // neige marine : points doux, plus lumineux au centre qu'au bord (sinon le flou en fait des anneaux)
  particle: { core: 0.8, rim: 0.5, rimPow: 2.4, rimAlpha: 0, opacity: 0.45, spec: 0.15, back: 0.6, wrap: 0.6, micro: 0, semEdge: 0, order: 2, mask: 0 },
  membrane: { core: 0.5, rim: 1.0, rimPow: 2.2, rimAlpha: 0.24, opacity: 0.13, spec: 0.2, back: 0.5, wrap: 0.6, micro: 0, semEdge: 0, order: 3, mask: -1, side: THREE.DoubleSide },
});

// Noyau des lueurs : début du fondu, en cosinus entre la direction centre -> surface et la direction de vue.
// 0,93 : le noyau passe le seuil du bloom sur ≈ 1,5 à 3 % de la surface vue de l'objet.
const GLOW_EDGE = 0.93;
// bâtonnet lumineux (glowAxis) : noyau plus large, ±40° autour de la direction de vue (un bâtonnet fin n'a que
// quelques pixels de large : à 0,93, son noyau n'en faisait qu'un ou deux)
const GLOW_AXIS_EDGE = 0.8;

// Matériaux vivants avec micro-relief : la qualité adaptative peut le couper (palier 6).
const microMaterials = new Set();
let microEnabled = true;

// Luminance maximale d'un acteur flou, en part de celle de l'hex de l'acteur net (§3.5) : assez sombre
// pour que le net domine, assez claire pour garder la matière (0,4 à 0,8 × le net mesuré à l'écran ; le
// flou de profondeur étale déjà un objet flou, d'où une valeur haute).
export const FOCUS_CAP = 0.7;
/** Plan net partagé par tous les matériaux gelée (style.setFocus) : voir uFocus dans le vertex shader. */
export const FOCUS_UNIFORM = { value: new THREE.Vector4(0, 0, 0, 0) };

/** Coupe ou rétablit le micro-relief sur tous les matériaux vivants (qualité adaptative). */
export function setMicroRelief(enabled) {
  if (enabled === microEnabled) return;
  microEnabled = enabled;
  for (const m of microMaterials) {
    if (enabled) m.defines.USE_MICRO = ''; else delete m.defines.USE_MICRO;
    m.needsUpdate = true;
  }
}

/**
 * Part de la couleur de base vue au centre éclairé (normale entre la caméra et la lumière) : opacité × cœur × diffus.
 * Sert à choisir la couleur de base qui affiche l'hex du rôle à cet endroit.
 */
function centerK(p) {
  const L = new THREE.Vector3(...LIGHT_DIR).normalize();
  // « centre éclairé » (§8.2) : normale entre la caméra et la lumière (V + 0,8 L), là où se lit la pipette
  const N = new THREE.Vector3(0, 0, 1).addScaledVector(L, 0.8).normalize();
  const wrap = Math.min(1, Math.max(0, (N.dot(L) + p.wrap) / (1 + p.wrap)));
  return Math.max(0.05, p.opacity * p.core * (0.18 + 0.82 * wrap));
}

/**
 * Crée un matériau gelée.
 * @param {object} p  core, rim, rimPow, opacity, spec, back, wrap, micro, microFreq, semEdge, side, color,
 *                   comp, cap, peak, glow, desat, bilayer, rimLight (0..1 : liseré éclairci vers le gris clair),
 *                   glowAxis (lueur en bâtonnet, axe local y : noyau le long de l'axe) ; uniforme uDepthBias
 */
export function jellyMaterial(p) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uColor: { value: new THREE.Color(p.color ?? '#ffffff') },
    uCore: { value: p.core }, uRim: { value: p.rim }, uRimPow: { value: p.rimPow },
    uOpacity: { value: p.opacity }, uRimAlpha: { value: p.rimAlpha ?? 0.55 }, uSpec: { value: p.spec }, uBack: { value: p.back }, uWrap: { value: p.wrap },
    uLightDir: { value: new THREE.Vector3(...LIGHT_DIR) },
    uHighlight: { value: 0 }, uGain: { value: 1 }, uFade: { value: 1 },
    // lueur plus transparente que sa classe (voile de lumière autour d'un cœur) : compensée comme le cœur, donc
    // n'ajoute que sa part (opacité / 0,8) au lieu d'afficher l'hex à elle seule (un second cœur qui brûle)
    uComp: { value: p.comp ?? 0 }, uCap: { value: p.cap ?? 0.42 },
    uCenterK: { value: centerK(p.glow ? { ...p, opacity: Math.max(p.opacity, CLASS_PARAMS.glow.opacity) } : p) }, uLOffset: { value: p.lOffset ?? 0.04 }, uChromaK: { value: p.chromaK ?? 1.12 },
    uDesat: { value: p.desat ?? 0 }, uBilayer: { value: p.bilayer ? 1 : 0 }, uOofDim: { value: p.oofDim ?? 1 }, uRimLight: { value: p.rimLight ?? 0 },
    uMicroAmp: { value: p.micro ?? 0 }, uMicroFreq: { value: p.microFreq ?? 11 }, uSemEdge: { value: p.semEdge ?? 0 }, uSpecCap: { value: p.specCap ?? 0.25 }, uPeak: { value: p.peak ?? 1.2 }, uOof: { value: new THREE.Vector2(0, 1) }, uClose: { value: 0 }, uDepthBias: { value: 0 },
  }]);
  uniforms.uFocus = FOCUS_UNIFORM; // partagé (merge copie les valeurs)
  const defines = {};
  const wantsMicro = (p.micro ?? 0) > 0;
  if (wantsMicro && microEnabled) defines.USE_MICRO = '';
  if ((p.semEdge ?? 0) > 0) defines.USE_SEM_EDGE = '';
  if (p.glow) { defines.USE_GLOW = ''; defines.GLOW_EDGE = GLOW_EDGE.toFixed(3); if (p.glowAxis) { defines.GLOW_AXIS = ''; defines.GLOW_EDGE = GLOW_AXIS_EDGE.toFixed(3); } }
  const m = new THREE.ShaderMaterial({
    uniforms, defines, vertexShader: VERT, fragmentShader: FRAG, fog: true,
    transparent: true, depthWrite: true, side: p.side ?? THREE.FrontSide,
  });
  if (wantsMicro) {
    microMaterials.add(m);
    m.addEventListener('dispose', () => microMaterials.delete(m));
  }
  return m;
}
