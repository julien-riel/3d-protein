// Matériau « gelée » de la variante 09, porté de art-directions/js/materials.js (mode JELLY).
// Lumière enveloppée + lumière transmise (« éclairé de l'intérieur ») + liseré de Fresnel + reflet,
// micro-relief façon MEB et bords éclairés en option. Gère InstancedMesh (instanceColor) et le brouillard.
import * as THREE from 'three';

const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec3 vN;
varying vec3 vV;
varying vec3 vCol;
#ifdef USE_MICRO
varying vec3 vObj;
#endif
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
  vCol = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
    vCol = instanceColor;
  #endif
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  vV = -mvPosition.xyz;
  vN = normalize(normalMatrix * n);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform vec3 uColor;
uniform float uCore, uRim, uRimPow, uOpacity, uSpec, uBack, uWrap, uRimAlpha, uHighlight, uGain;
uniform vec3 uHlColor;
uniform vec3 uLightDir;
varying vec3 vN;
varying vec3 vV;
varying vec3 vCol;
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
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vV);
  if (!gl_FrontFacing) N = -N;
  #ifdef USE_MICRO
    vec3 q = vObj * uMicroFreq;
    float g = abs(vnoise3(q) - 0.5) * 2.0 + 0.5 * abs(vnoise3(q * 2.3 + 7.1) - 0.5) * 2.0;
    N = perturbNormal(-vV, N, g * uMicroAmp);
  #endif
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fr = pow(1.0 - ndv, uRimPow);
  vec3 base = uColor * vCol;
  vec3 L = normalize(uLightDir);
  float wrap = clamp((dot(N, L) + uWrap) / (1.0 + uWrap), 0.0, 1.0);
  float back = pow(clamp(dot(V, -L + N * 0.45), 0.0, 1.0), 2.5) * uBack;
  vec3 H = normalize(L + V);
  float sp = pow(max(dot(N, H), 0.0), 90.0) * uSpec;
  // uGain : intensité lumineuse de la couleur (< 1 pour les couleurs très claires, voir style.material)
  vec3 c = (base * (0.18 + 0.82 * wrap) * uCore + base * back + base * fr * uRim) * uGain + vec3(sp);
  #ifdef USE_SEM_EDGE
    c += mix(base, vec3(1.0), 0.6) * pow(1.0 - ndv, 3.0) * uSemEdge * uGain;
  #endif
  // repère de survol / sélection (§7.2, #FFD166) : liseré renforcé, teinté
  float hl = pow(1.0 - ndv, 2.2) * uHighlight;
  c = mix(c, uHlColor * 1.6, clamp(hl * 1.3, 0.0, 0.85));
  gl_FragColor = vec4(c, clamp(uOpacity + fr * uRimAlpha + sp + hl * 0.6, 0.0, 1.0));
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
 */
export const CLASS_PARAMS = Object.freeze({
  actor: { core: 0.75, rim: 1.6, rimPow: 2.4, opacity: 0.64, spec: 0.85, back: 0.9, wrap: 0.6, micro: 0.011, microFreq: 11, semEdge: 0.25, order: 0, mask: 1 },
  shell: { core: 0.75, rim: 1.6, rimPow: 2.4, opacity: 0.46, spec: 0.85, back: 0.9, wrap: 0.6, micro: 0.011, microFreq: 11, semEdge: 0.25, order: 1, mask: 1 },
  glow: { core: 0.62, rim: 0.9, rimPow: 2.2, opacity: 0.8, spec: 0.6, back: 0.55, wrap: 0.6, micro: 0, semEdge: 0, order: 0, mask: 1 },
  decor: { core: 0.7, rim: 1.3, rimPow: 2.4, opacity: 0.33, spec: 0.45, back: 0.8, wrap: 0.6, micro: 0, semEdge: 0, order: 2, mask: 0 },
  // neige marine : points doux, plus lumineux au centre qu'au bord (sinon le flou en fait des anneaux)
  particle: { core: 0.8, rim: 0.5, rimPow: 2.4, rimAlpha: 0, opacity: 0.45, spec: 0.15, back: 0.6, wrap: 0.6, micro: 0, semEdge: 0, order: 2, mask: 0 },
  membrane: { core: 0.5, rim: 1.0, rimPow: 2.2, rimAlpha: 0.3, opacity: 0.18, spec: 0.2, back: 0.5, wrap: 0.6, micro: 0, semEdge: 0, order: 3, mask: -1, side: THREE.DoubleSide },
});

// Matériaux vivants avec micro-relief : la qualité adaptative peut le couper (palier 6).
const microMaterials = new Set();
let microEnabled = true;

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
 * Crée un matériau gelée.
 * @param {object} p  core, rim, rimPow, opacity, spec, back, wrap, micro, microFreq, semEdge, side, color
 */
export function jellyMaterial(p) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uColor: { value: new THREE.Color(p.color ?? '#ffffff') },
    uCore: { value: p.core }, uRim: { value: p.rim }, uRimPow: { value: p.rimPow },
    uOpacity: { value: p.opacity }, uRimAlpha: { value: p.rimAlpha ?? 0.55 }, uSpec: { value: p.spec }, uBack: { value: p.back }, uWrap: { value: p.wrap },
    uLightDir: { value: new THREE.Vector3(...LIGHT_DIR) },
    uHighlight: { value: 0 }, uGain: { value: 1 }, uHlColor: { value: new THREE.Color(HIGHLIGHT_COLOR) },
    uMicroAmp: { value: p.micro ?? 0 }, uMicroFreq: { value: p.microFreq ?? 11 }, uSemEdge: { value: p.semEdge ?? 0 },
  }]);
  const defines = {};
  const wantsMicro = (p.micro ?? 0) > 0;
  if (wantsMicro && microEnabled) defines.USE_MICRO = '';
  if ((p.semEdge ?? 0) > 0) defines.USE_SEM_EDGE = '';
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
