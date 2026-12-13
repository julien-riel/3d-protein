// Post-traitement de la variante 09 (porté de art-directions/js/post.js) :
//   scène (MSAA + texture de profondeur) -> cercle de confusion + bokeh, en deux niveaux : petits flous à la
//   demi-résolution de l'image, grands flous à la demi-résolution CSS (dès que le pixel ratio dépasse 1)
//   -> composition net/flou -> bloom -> étalonnage (liseré d'encre masqué, voile, vignette, aberration, grain)
//   et rendu des tons (ACES + sRGB) vers l'écran, en une passe.
// Le plan focal est une distance en espace vue, fournie à chaque image par le moteur.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { acesInverse, hexToSrgb, srgbToLinear } from './color.js';

/** Réglages 09 (§3.5, §3.6). */
export const POST_09 = Object.freeze({
  toneMapping: THREE.ACESFilmicToneMapping,
  exposure: 1.25,
  dof: { aperture: 0.045, range: 1.0, maxBlur: 0.02 },
  bloom: { strength: 0.8, radius: 0.7, threshold: 0.75, knee: 0.1 },
  grade: {
    outline: 0.7, outlineWidth: 1.5, outlineColor: '#03111b', outlineFocusW: 3.5,
    chroma: 0.25, vignette: 0.5, vigColor: '#010812', grain: 0.032, highlightColor: '#FFD166',
  },
});

// Flou de profondeur en deux niveaux (pixels du niveau fin) : au-delà de DOF_SPLIT, le niveau réduit ;
// le niveau fin ne collecte que jusqu'à DOF_SMALL_R (au-delà, ses prises ne servent qu'aux grands flous).
const DOF_SPLIT = 4;
const DOF_SMALL_R = 6;

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const DEPTH_FN = /* glsl */`
uniform float uNear, uFar;
float linZ(float d) { return (uNear * uFar) / (uFar - d * (uFar - uNear)); }
`;

const COC_FN = /* glsl */`
uniform float uFocus, uRange, uAperture, uMaxR, uHalfH;
float cocAt(float z) {
  float dz = z - uFocus;
  dz = sign(dz) * max(abs(dz) - uRange, 0.0);
  return clamp(uAperture * dz / z * uHalfH, -uMaxR, uMaxR); // signé, en pixels de la passe réduite
}
`;

const PREPASS_FRAG = /* glsl */`
uniform sampler2D tColor, tDepth;
uniform vec2 uSrcTexel; // texel de la scène × (réduction de la passe) / 4
varying vec2 vUv;
${DEPTH_FN}
${COC_FN}
void main() {
  // moyenne de la zone couverte (4 lectures bilinéaires) : pas de scintillement quand la passe est 4 fois
  // plus petite que la scène ; à 2, identique à une lecture au centre
  vec3 c = 0.25 * (texture2D(tColor, vUv + uSrcTexel * vec2(-1.0, -1.0)).rgb + texture2D(tColor, vUv + uSrcTexel * vec2(1.0, -1.0)).rgb
    + texture2D(tColor, vUv + uSrcTexel * vec2(-1.0, 1.0)).rgb + texture2D(tColor, vUv + uSrcTexel * vec2(1.0, 1.0)).rgb);
  float z = linZ(texture2D(tDepth, vUv).x);
  gl_FragColor = vec4(c, cocAt(z));
}`;

// Bokeh « dispersion par collecte » sur une spirale d'angle d'or.
const GATHER_FRAG = /* glsl */`
uniform sampler2D tPre;
uniform vec2 uTexel;
uniform float uMaxR, uRLim, uOwnA;
varying vec2 vUv;
const float GOLDEN = 2.39996323;
// RAD_SCALE (define) : pas de la spirale, une prise pour ≈ 2π × RAD_SCALE pixels² ; 0,85 au niveau fin, plus
// serré au niveau réduit, où une petite source vive ne couvre qu'un pixel (sinon une étoile au lieu d'un disque)
void main() {
  vec4 c0 = texture2D(tPre, vUv);
  float cs = c0.a, cc = abs(cs);
  vec3 col = c0.rgb;
  float tot = 1.0, nearCov = 0.0;
  float r = RAD_SCALE, ang = 0.0;
  for (int i = 0; i < 200; i++) {
    if (r >= uRLim) break;
    vec4 s = texture2D(tPre, vUv + vec2(cos(ang), sin(ang)) * uTexel * r);
    float ss = abs(s.a);
    if (s.a > cs) ss = min(ss, cc * 2.0);           // le fond ne bave pas sur un premier plan plus net
    float m = smoothstep(r - 0.5, r + 0.5, ss);
    col += mix(col / tot, s.rgb, m);
    tot += 1.0;
    if (s.a < 0.0 && s.a < cs) nearCov = max(nearCov, m * ss); // premier plan flou qui déborde
    ang += GOLDEN;
    r += RAD_SCALE / r;
  }
  // alpha : flou propre et débord d'un premier plan flou ; niveau des grands flous (uOwnA = 0) : débord seul
  // (le flou propre est relu en pleine résolution), sinon l'interpolation de la passe réduite rognerait le
  // bord des objets nets
  gl_FragColor = vec4(col / tot, max(cc * uOwnA, nearCov));
}`;

const COMPOSITE_FRAG = /* glsl */`
uniform sampler2D tSharp, tBlur, tBlurL, tDepth;
uniform float uDof, uCocScale, uSplit, uLScale;
varying vec2 vUv;
${DEPTH_FN}
${COC_FN}
void main() {
  vec3 sharp = texture2D(tSharp, vUv).rgb;
  vec3 col = sharp;
  if (uDof > 0.5) {
    float z = linZ(texture2D(tDepth, vUv).x);
    float c = abs(cocAt(z));
    vec4 b = texture2D(tBlur, vUv);
    if (uSplit > 0.0) {
      // grands flous (au-delà de uSplit pixels de la passe fine) : niveau réduit ; débord converti
      vec4 bl = texture2D(tBlurL, vUv);
      float nl = bl.a * uLScale;
      b = vec4(mix(b.rgb, bl.rgb, smoothstep(uSplit - 1.0, uSplit, max(c, nl))), max(b.a, nl));
    }
    float w = smoothstep(0.35, 1.4, max(c, b.a) * uCocScale);
    col = mix(sharp, b.rgb, w);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const GRADE_FRAG = /* glsl */`
uniform sampler2D tColor, tDepth, tMask;
uniform vec2 uRes;
uniform float uTime, uOutlineFocusW, uOutlineOn, uCocScale, uHlOn, uHlWidth;
uniform vec3 uHlColor;
uniform float uChroma, uVignette, uGrain, uOutline, uOutlineWidth, uVeil;
uniform vec3 uOutlineColor, uVigColor, uVeilColor;
varying vec2 vUv;
${DEPTH_FN}
${COC_FN}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// Bord de profondeur en un point (différence relative avec les 4 voisins à px).
float edgeAt(vec2 uv, vec2 px) {
  float zc = linZ(texture2D(tDepth, uv).x);
  float e = abs(linZ(texture2D(tDepth, uv + vec2(px.x, 0.0)).x) - zc) + abs(linZ(texture2D(tDepth, uv - vec2(px.x, 0.0)).x) - zc)
          + abs(linZ(texture2D(tDepth, uv + vec2(0.0, px.y)).x) - zc) + abs(linZ(texture2D(tDepth, uv - vec2(0.0, px.y)).x) - zc);
  return smoothstep(0.025, 0.11, e / zc);
}
void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 dc = uv - 0.5;
  float zc = linZ(texture2D(tDepth, uv).x);
  float blurW = smoothstep(0.5, 1.6, abs(cocAt(zc)) * uCocScale); // 0 net, 1 flou
  vec3 col;
  if (uChroma > 0.0) { // aberration chromatique : en bord de cadre seulement (nulle sur le tiers central), et sur ce qui est flou
    vec2 off = dc * uChroma * 0.012 * blurW * smoothstep(0.3, 0.6, length(dc));
    col = vec3(texture2D(tColor, uv + off).r, texture2D(tColor, uv).g, texture2D(tColor, uv - off).b);
  } else col = texture2D(tColor, uv).rgb;

  if (uOutlineOn > 0.5 && uOutline > 0.0) { // liseré d'encre : acteurs nets uniquement
    vec2 px = uOutlineWidth / uRes;
    float m = texture2D(tMask, uv).r;
    m = max(m, max(texture2D(tMask, uv + vec2(px.x, 0.0)).r, texture2D(tMask, uv - vec2(px.x, 0.0)).r));
    m = max(m, max(texture2D(tMask, uv + vec2(0.0, px.y)).r, texture2D(tMask, uv - vec2(0.0, px.y)).r));
    if (m > 0.0) { // hors des acteurs : pas de lecture de profondeur
      float z1 = linZ(texture2D(tDepth, uv + vec2(px.x, 0.0)).x), z2 = linZ(texture2D(tDepth, uv - vec2(px.x, 0.0)).x);
      float z3 = linZ(texture2D(tDepth, uv + vec2(0.0, px.y)).x), z4 = linZ(texture2D(tDepth, uv - vec2(0.0, px.y)).x);
      float e0 = smoothstep(0.025, 0.11, (abs(z1 - zc) + abs(z2 - zc) + abs(z3 - zc) + abs(z4 - zc)) / zc);
      // second échantillon décalé d'un demi-pixel en diagonale : adoucit les marches d'escalier
      // de la profondeur (non lissée par le MSAA) pour un coût de 5 lectures
      float edge = 0.5 * (e0 + edgeAt(uv + 0.5 / uRes, px));
      float zmin = min(zc, min(min(z1, z2), min(z3, z4)));
      float fade = m * exp(-pow((zmin - uFocus) / uOutlineFocusW, 2.0));
      // jamais d'encre sur un objet flou : coupée dès ≈ 1 px de flou (§3.5 ; perles floues cerclées d'encre, revue D5
      // passe 2 ; avant : fondu de 0,5 à 1,6 px)
      fade *= 1.0 - smoothstep(0.4, 1.0, abs(cocAt(zmin)) * uCocScale);
      col = mix(col, uOutlineColor, edge * uOutline * fade);
    }
  }
  if (uHlOn > 0.5) { // repère de survol / sélection (§7.2) : contour #FFD166 plein autour de l'objet, sans le
    // recolorer ; survol (masque 0,5) : 1,5 px CSS, sélection (masque 1) : 2,5 px CSS (× densité de l'écran)
    vec2 px1 = uHlWidth / uRes;
    float h0 = texture2D(tMask, uv).g;
    float hs = 0.0, hh = 0.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853982;
      vec2 d = vec2(cos(a), sin(a));
      hs = max(hs, max(texture2D(tMask, uv + d * px1 * 2.5).g, texture2D(tMask, uv + d * px1 * 1.25).g));
      hh = max(hh, max(texture2D(tMask, uv + d * px1 * 1.5).g, texture2D(tMask, uv + d * px1 * 0.75).g));
    }
    float sel = step(0.75, hs) * step(h0, 0.74);               // anneau de sélection, hors de l'objet sélectionné
    float hov = step(0.25, hh) * step(h0 + 0.2, hh);           // anneau de survol, hors de l'objet survolé
    col = mix(col, uHlColor, max(sel, hov));
  }
  col = mix(col, uVeilColor, uVeil); // voile de transition entre chapitres
  vec2 dv = dc * vec2(aspect, 1.0);
  float r = length(dv);
  col = mix(col, uVigColor, smoothstep(0.35, 1.05, r) * uVignette);
  if (uGrain > 0.0) {
    float n = hash(uv * uRes + fract(uTime * 7.13) * 100.0) - 0.5;
    col += n * uGrain * (0.25 + sqrt(max(lum(col), 0.0)));
  }
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  // rendu des tons (ACES, exposition du renderer) et sRGB : ajoutés par three, rendu vers l'écran
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Masque des acteurs (blanc = acteur qui peut recevoir le liseré, noir = décor), avec occlusion.
const MASK_VERT = /* glsl */`
#include <common>
#ifdef USE_EDGE_FADE
attribute float edgeFade;
varying float vEdge;
#endif
void main() {
  vec3 p = position;
  #ifdef USE_EDGE_FADE
    vEdge = edgeFade;
  #endif
  #ifdef USE_INSTANCING
    p = (instanceMatrix * vec4(p, 1.0)).xyz;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
// r : 1 acteur (liseré possible), 0 décor ; g : repère de survol / sélection (§7.2), 0..1.
// fade : géométrie à bords fondus (attribut edgeFade) : la partie presque effacée n'entre pas dans le masque, sinon
// le liseré dessine le contour d'un objet devenu invisible (bras de chromatine au départ du gène)
const maskMaterial = (v, hl = 0, fade = false) => new THREE.ShaderMaterial({
  defines: fade ? { USE_EDGE_FADE: '' } : {},
  vertexShader: MASK_VERT,
  fragmentShader: `${fade ? 'varying float vEdge;' : ''}
void main(){ ${fade ? 'if (vEdge < 0.5) discard;' : ''} gl_FragColor = vec4(${v.toFixed(1)}, ${hl.toFixed(3)}, 0.0, 1.0); }`,
});

export class PostPipeline {
  constructor(renderer, settings = POST_09) {
    this.renderer = renderer;
    this.settings = settings;
    const hf = { type: THREE.HalfFloatType };
    this.sceneRT = new THREE.WebGLRenderTarget(1, 1, { ...hf, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.halfA = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.halfB = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.lowA = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false }); // niveau des grands flous
    this.lowB = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.fullA = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.maskRT = new THREE.WebGLRenderTarget(1, 1);
    this.maskOn = maskMaterial(1);
    this.maskOff = maskMaterial(0);
    this.maskFade = [maskMaterial(0, 0, true), maskMaterial(1, 0, true)];
    this._clear = new THREE.Color();
    this._hidden = [];
    this._swapped = [];

    const shared = {
      uNear: { value: 0.1 }, uFar: { value: 100 }, uFocus: { value: 10 }, uRange: { value: settings.dof.range },
      uAperture: { value: settings.dof.aperture }, uMaxR: { value: 12 }, uHalfH: { value: 500 },
      uCocScale: { value: 1 },
    };
    this.shared = shared;
    // own : uniformes propres au niveau des grands flous (résolution et rayon maximal en pixels de ce niveau)
    const mat = (frag, uniforms, own = {}) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, uniforms: { ...uniforms, ...shared, ...own },
      depthTest: false, depthWrite: false,
    });
    this.low = { uHalfH: { value: 250 }, uMaxR: { value: 9 } };
    const pre = () => ({ tColor: { value: null }, tDepth: { value: null }, uSrcTexel: { value: new THREE.Vector2() } });
    const gather = (ownA) => ({ tPre: { value: null }, uTexel: { value: new THREE.Vector2() }, uRLim: { value: 18 }, uOwnA: { value: ownA } });
    this.preMat = mat(PREPASS_FRAG, pre());
    this.gatherMat = mat(GATHER_FRAG, gather(1));
    this.gatherMat.defines = { RAD_SCALE: '0.85' };
    this.preLowMat = mat(PREPASS_FRAG, pre(), this.low);
    this.gatherLowMat = mat(GATHER_FRAG, gather(0), this.low);
    this.gatherLowMat.defines = { RAD_SCALE: '0.3' };
    this.compMat = mat(COMPOSITE_FRAG, {
      tSharp: { value: null }, tBlur: { value: null }, tBlurL: { value: null }, tDepth: { value: null }, uDof: { value: 1 },
      uSplit: { value: 0 }, uLScale: { value: 1 },
    });
    const g = settings.grade;
    this.gradeMat = mat(GRADE_FRAG, {
      tColor: { value: null }, tDepth: { value: null }, tMask: { value: null },
      uRes: { value: new THREE.Vector2() }, uTime: { value: 0 },
      uOutline: { value: g.outline }, uOutlineWidth: { value: g.outlineWidth }, uOutlineColor: { value: new THREE.Color(g.outlineColor) },
      uOutlineFocusW: { value: g.outlineFocusW }, uOutlineOn: { value: 1 },
      uChroma: { value: g.chroma }, uVignette: { value: g.vignette }, uVigColor: { value: new THREE.Color(g.vigColor) },
      uGrain: { value: g.grain }, uVeil: { value: 0 }, uVeilColor: { value: new THREE.Color() },
      uHlOn: { value: 0 }, uHlWidth: { value: 2 }, uHlColor: { value: new THREE.Color(...acesInverse(srgbToLinear(hexToSrgb(g.highlightColor)), settings.exposure)) },
    });
    this.gradeMat.toneMapped = true; // seule passe rendue vers l'écran : rendu des tons et sRGB
    for (const m of [this.preMat, this.gatherMat, this.preLowMat, this.gatherLowMat, this.compMat]) m.toneMapped = false;
    this.quad = new FullScreenQuad(this.preMat);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), settings.bloom.strength, settings.bloom.radius, settings.bloom.threshold);
    // genou doux du seuil : la contribution au halo monte de 0 à 1 entre seuil et seuil + knee
    this.bloom.highPassUniforms.smoothWidth.value = settings.bloom.knee ?? 0.01;
    this.size = new THREE.Vector2(1, 1);
    // Qualité (§6.2) : réglée par le moteur, ne remonte jamais.
    this.dofDiv = 2;       // grands flous à 1/dofDiv de la résolution CSS (2, puis 4 au palier « dof 1/4 »)
    this.dpr = 1;
    this.outlineOn = true;
  }

  /**
   * @param {number} w  largeur en pixels de l'image ; h : hauteur
   * @param {number} [dpr]  pixel ratio : les grands flous sont calculés à 1/dofDiv de la résolution CSS
   */
  setSize(w, h, dpr = this.dpr) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    this.size.set(w, h);
    this.dpr = dpr;
    this.sceneRT.setSize(w, h);
    this.fullA.setSize(w, h);
    this.maskRT.setSize(w, h);
    // niveau fin : demi-résolution de l'image (référence des seuils de netteté, en pixels de ce niveau)
    const hw = Math.max(1, Math.round(w / 2)), hh = Math.max(1, Math.round(h / 2));
    this.halfA.setSize(hw, hh);
    this.halfB.setSize(hw, hh);
    this.preMat.uniforms.uSrcTexel.value.set(0.5 / w, 0.5 / h);
    this.gatherMat.uniforms.uTexel.value.set(1 / hw, 1 / hh);
    this.shared.uHalfH.value = hh;
    this.shared.uCocScale.value = 1;
    // niveau des grands flous : un flou large n'a pas de détail ; sa collecte coûte (pixel ratio)^4 au niveau
    // fin (pixels × prises sur le rayon maximal), d'où un niveau à la résolution CSS / dofDiv
    const sL = this.dofDiv * Math.max(1, dpr);
    this.split = sL > 2.01;
    const lw = this.split ? Math.max(1, Math.round(w / sL)) : 1, lh = this.split ? Math.max(1, Math.round(h / sL)) : 1;
    this.lowA.setSize(lw, lh);
    this.lowB.setSize(lw, lh);
    this.lowScale = sL / 2; // pixels du niveau réduit -> pixels du niveau fin
    this.preLowMat.uniforms.uSrcTexel.value.set(sL / 4 / w, sL / 4 / h);
    this.gatherLowMat.uniforms.uTexel.value.set(1 / lw, 1 / lh);
    this.low.uHalfH.value = lh;
    this.compMat.uniforms.uSplit.value = this.split ? DOF_SPLIT : 0;
    this.compMat.uniforms.uLScale.value = this.lowScale;
    this.gradeMat.uniforms.uRes.value.set(w, h);
    this.bloom.setSize(w, h);
  }

  /** Bloom à 3 niveaux au lieu de 5 (palier 2). */
  reduceBloom() {
    this.bloom.nMips = 3;
    for (let i = 3; i < this.bloom.bloomTintColors.length; i++) this.bloom.bloomTintColors[i].set(0, 0, 0);
  }

  /** Grands flous de profondeur au quart de la résolution CSS (palier 3). */
  quarterDof() {
    this.dofDiv = 4;
    this.setSize(this.size.x, this.size.y);
  }

  /**
   * Rend une image.
   * @param {THREE.Scene} scene
   * @param {THREE.Camera} camera
   * @param {object} o  focus (distance en espace vue), range (demi-profondeur nette ; défaut dof.range), time (s, pour le grain), veil (0..1), veilColor (THREE.Color)
   */
  render(scene, camera, { focus, range = null, time, veil = 0, veilColor = null }) {
    const r = this.renderer, q = this.quad, s = this.shared;
    s.uNear.value = camera.near;
    s.uFar.value = camera.far;
    s.uFocus.value = focus;
    s.uRange.value = range ?? this.settings.dof.range;
    const maxR = (hh, k) => Math.min(18 / k, Math.max(2, this.settings.dof.maxBlur * hh));
    s.uMaxR.value = maxR(s.uHalfH.value, 1);
    this.low.uMaxR.value = maxR(this.low.uHalfH.value, this.lowScale);
    // niveau fin : rayon complet sans niveau réduit ; sinon petits flous seulement (le reste vient du niveau réduit)
    this.gatherMat.uniforms.uRLim.value = this.split ? Math.min(s.uMaxR.value, DOF_SMALL_R) : s.uMaxR.value;
    this.gatherLowMat.uniforms.uRLim.value = this.low.uMaxR.value;

    // 1. scène -> cible MSAA avec texture de profondeur
    r.setRenderTarget(this.sceneRT);
    r.autoClear = false;
    r.clear(true, true, true);
    r.render(scene, camera);
    r.autoClear = true;

    // 1b. masque des acteurs (liseré d'encre, repère de survol ou de sélection)
    const outline = this.outlineOn && this.settings.grade.outline > 0;
    let highlight = false;
    scene.traverseVisible((o) => { if (o.material?.uniforms?.uHighlight?.value > 0) highlight = true; });
    if (outline || highlight) this._renderMask(scene, camera);
    this.gradeMat.uniforms.uOutlineOn.value = outline ? 1 : 0;
    // les 16 lectures du repère seulement s'il y a un objet survolé ou sélectionné
    this.gradeMat.uniforms.uHlOn.value = highlight ? 1 : 0;

    const depth = this.sceneRT.depthTexture;
    // 2. cercle de confusion, 3. bokeh
    this.preMat.uniforms.tColor.value = this.sceneRT.texture;
    this.preMat.uniforms.tDepth.value = depth;
    q.material = this.preMat;
    r.setRenderTarget(this.halfA); q.render(r);
    this.gatherMat.uniforms.tPre.value = this.halfA.texture;
    q.material = this.gatherMat;
    r.setRenderTarget(this.halfB); q.render(r);
    if (this.split) {
      this.preLowMat.uniforms.tColor.value = this.sceneRT.texture;
      this.preLowMat.uniforms.tDepth.value = depth;
      q.material = this.preLowMat;
      r.setRenderTarget(this.lowA); q.render(r);
      this.gatherLowMat.uniforms.tPre.value = this.lowA.texture;
      q.material = this.gatherLowMat;
      r.setRenderTarget(this.lowB); q.render(r);
    }
    // 4. composition net / flou
    const cu = this.compMat.uniforms;
    cu.tSharp.value = this.sceneRT.texture;
    cu.tBlur.value = this.halfB.texture;
    cu.tBlurL.value = this.lowB.texture;
    cu.tDepth.value = depth;
    q.material = this.compMat;
    r.setRenderTarget(this.fullA); q.render(r);
    // 5. bloom (ajouté sur fullA)
    this.bloom.render(r, null, this.fullA, 0, false);
    // 6. étalonnage, rendu des tons et sRGB, vers l'écran
    const gu = this.gradeMat.uniforms;
    gu.tColor.value = this.fullA.texture;
    gu.tDepth.value = depth;
    gu.tMask.value = this.maskRT.texture;
    gu.uTime.value = time;
    gu.uHlWidth.value = r.getPixelRatio(); // 1 px CSS ; le shader en prend 1,5 (survol) ou 2,5 (sélection)
    gu.uVeil.value = veil;
    if (veilColor) gu.uVeilColor.value.copy(veilColor);
    q.material = this.gradeMat;
    r.setRenderTarget(null); q.render(r);
  }

  _renderMask(scene, camera) {
    const r = this.renderer;
    const hidden = this._hidden, swapped = this._swapped;
    hidden.length = 0; swapped.length = 0;
    scene.traverseVisible((o) => {
      if (!o.isMesh) return;
      const mask = o.material?.userData?.mask;
      // membranes (-1) et fond : invisibles ; matériau hors style : occultant sans liseré
      const u = o.material?.uniforms;
      if (o.userData.background || mask === -1 || (u?.uFade && u.uFade.value < 0.5)) { hidden.push(o); return; }
      swapped.push(o, o.material);
      const hl = u?.uHighlight?.value ?? 0;
      const fade = !!o.geometry?.getAttribute('edgeFade') && !o.isInstancedMesh;
      // userData.noInk : acteur sans liseré d'encre (voisines du sujet : le liseré est réservé à la molécule suivie)
      const ink = mask === 1 && !o.userData.noInk ? 1 : 0;
      o.material = hl > 0 ? this._hlMask(ink, hl, !!o.userData.hlOnTop) : fade ? this.maskFade[ink] : ink ? this.maskOn : this.maskOff;
    });
    for (const o of hidden) o.visible = false;
    const fog = scene.fog;
    scene.fog = null;
    const cc = r.getClearColor(this._clear), ca = r.getClearAlpha();
    r.setRenderTarget(this.maskRT);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    r.render(scene, camera);
    r.setClearColor(cc, ca);
    scene.fog = fog;
    for (const o of hidden) o.visible = true;
    for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1];
  }

  _hlMask(v, hl, onTop = false) {
    const key = `${v}:${Math.round(hl * 100)}:${onTop ? 1 : 0}`;
    this._hlMasks ??= new Map();
    // onTop : cadre de mise en évidence (style.highlightFrame), dessiné par-dessus les objets qui le cachent
    if (!this._hlMasks.has(key)) { const m = maskMaterial(v, Math.round(hl * 100) / 100); if (onTop) { m.depthTest = false; m.depthWrite = false; } this._hlMasks.set(key, m); }
    return this._hlMasks.get(key);
  }

  dispose() {
    for (const m of this._hlMasks?.values() ?? []) m.dispose();
    for (const rt of [this.sceneRT, this.halfA, this.halfB, this.lowA, this.lowB, this.fullA, this.maskRT]) rt.dispose();
    this.bloom.dispose();
    this.quad.dispose();
    for (const m of [this.preMat, this.gatherMat, this.preLowMat, this.gatherLowMat, this.compMat, this.gradeMat, this.maskOn, this.maskOff, ...this.maskFade]) m.dispose();
  }
}
