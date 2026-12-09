// Post-processing pipeline, shared by all styles:
//   scene (MSAA + depth texture) -> half-res CoC -> half-res bokeh gather -> full-res composite
//   -> optional bloom -> style "grade" (outline, paper, field stop, grain...) -> OutputPass (tone map + sRGB)
// The depth of field is a single-pass scatter-as-gather bokeh (golden-angle spiral), run at half resolution.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
  return clamp(uAperture * dz / z * uHalfH, -uMaxR, uMaxR); // signed, in half-res pixels
}
`;

const PREPASS_FRAG = /* glsl */`
uniform sampler2D tColor, tDepth;
varying vec2 vUv;
${DEPTH_FN}
${COC_FN}
void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  float z = linZ(texture2D(tDepth, vUv).x);
  gl_FragColor = vec4(c, cocAt(z));
}`;

const GATHER_FRAG = /* glsl */`
uniform sampler2D tPre;
uniform vec2 uTexel;
uniform float uMaxR;
varying vec2 vUv;
const float GOLDEN = 2.39996323;
const float RAD_SCALE = 0.85;
void main() {
  vec4 c0 = texture2D(tPre, vUv);
  float cs = c0.a, cc = abs(cs);
  vec3 col = c0.rgb;
  float tot = 1.0, nearCov = 0.0;
  float r = RAD_SCALE, ang = 0.0;
  for (int i = 0; i < 200; i++) {
    if (r >= uMaxR) break;
    vec4 s = texture2D(tPre, vUv + vec2(cos(ang), sin(ang)) * uTexel * r);
    float ss = abs(s.a);
    if (s.a > cs) ss = min(ss, cc * 2.0);           // background must not bleed over sharper foreground
    float m = smoothstep(r - 0.5, r + 0.5, ss);
    col += mix(col / tot, s.rgb, m);
    tot += 1.0;
    if (s.a < 0.0 && s.a < cs) nearCov = max(nearCov, m * ss); // blurred foreground spilling over
    ang += GOLDEN;
    r += RAD_SCALE / r;
  }
  gl_FragColor = vec4(col / tot, max(cc, nearCov));
}`;

const COMPOSITE_FRAG = /* glsl */`
uniform sampler2D tSharp, tBlur, tDepth;
uniform float uDof, uSection, uSectionWidth;
varying vec2 vUv;
${DEPTH_FN}
${COC_FN}
void main() {
  vec3 sharp = texture2D(tSharp, vUv).rgb;
  float z = linZ(texture2D(tDepth, vUv).x);
  vec3 col = sharp;
  if (uDof > 0.5) {
    vec4 b = texture2D(tBlur, vUv);
    float w = smoothstep(0.35, 1.4, max(abs(cocAt(z)), b.a));
    col = mix(sharp, b.rgb, w);
  }
  if (uSection > 0.0) { // confocal optical sectioning: out-of-plane signal is rejected
    float s = exp(-pow((z - uFocus) / uSectionWidth, 2.0));
    col *= mix(1.0, 0.12 + 0.88 * s, uSection);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const GRADE_FRAG = /* glsl */`
uniform sampler2D tColor, tDepth, tMask;
uniform vec2 uRes;
uniform float uTime;
uniform float uOutlineMasked, uOutlineFocusW;
uniform float uChroma, uVignette, uGrain, uOutline, uOutlineWidth, uPaper, uWobble, uFieldStop, uScan, uSat, uContrast;
uniform vec3 uOutlineColor, uLift, uGain, uVigColor, uStopColor;
varying vec2 vUv;
${DEPTH_FN}
${COC_FN}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  if (uWobble > 0.0) uv += (vec2(fbm(uv * 7.0 + 1.7), fbm(uv * 7.0 + 9.2)) - 0.5) * uWobble;
  if (uScan > 0.0) { // SEM: occasional horizontal line jitter from the raster scan
    float line = floor(uv.y * uRes.y / 3.0);
    float glitch = step(0.992, hash(vec2(line * 0.37, floor(uTime * 6.0))));
    uv.x += (hash(vec2(line, floor(uTime * 24.0))) - 0.5) * 0.004 * uScan * glitch;
  }
  vec2 dc = uv - 0.5;
  vec3 col;
  if (uChroma > 0.0) {
    vec2 off = dc * uChroma * 0.012;
    col = vec3(texture2D(tColor, uv + off).r, texture2D(tColor, uv).g, texture2D(tColor, uv - off).b);
  } else col = texture2D(tColor, uv).rgb;

  if (uOutline > 0.0) { // ink contours from depth discontinuities
    vec2 px = uOutlineWidth / uRes;
    float zc = linZ(texture2D(tDepth, uv).x);
    float z1 = linZ(texture2D(tDepth, uv + vec2(px.x, 0.0)).x);
    float z2 = linZ(texture2D(tDepth, uv - vec2(px.x, 0.0)).x);
    float z3 = linZ(texture2D(tDepth, uv + vec2(0.0, px.y)).x);
    float z4 = linZ(texture2D(tDepth, uv - vec2(0.0, px.y)).x);
    float e = abs(z1 - zc) + abs(z2 - zc) + abs(z3 - zc) + abs(z4 - zc);
    float edge = smoothstep(0.035, 0.09, e / zc);
    float fade = 1.0 - smoothstep(14.0, 40.0, zc) * 0.75;
    if (uOutlineMasked > 0.5) { // contours only on the actors, and only near the focal plane
      float m = texture2D(tMask, uv).r;
      m = max(m, max(texture2D(tMask, uv + vec2(px.x, 0.0)).r, texture2D(tMask, uv - vec2(px.x, 0.0)).r));
      m = max(m, max(texture2D(tMask, uv + vec2(0.0, px.y)).r, texture2D(tMask, uv - vec2(0.0, px.y)).r));
      float zmin = min(zc, min(min(z1, z2), min(z3, z4)));
      fade = m * exp(-pow((zmin - uFocus) / uOutlineFocusW, 2.0));
      fade *= 1.0 - smoothstep(0.5, 1.6, abs(cocAt(zmin))); // never ink a blurred object
    }
    col = mix(col, uOutlineColor, edge * uOutline * fade);
  }
  if (uPaper > 0.0) { // paper fibres + pigment granulation
    float grainP = fbm(uv * uRes / 3.5);
    float fibres = vnoise(vec2(uv.x * uRes.x / 40.0, uv.y * uRes.y / 2.0));
    float bloomPig = fbm(uv * 4.0 + 3.1);
    col *= 1.0 - uPaper * (0.10 * grainP + 0.05 * fibres + 0.10 * (bloomPig - 0.5));
  }
  // grade
  col = col * uGain + uLift;
  float l = lum(col);
  col = max(mix(vec3(l), col, uSat), 0.0);
  col = max((col - 0.18) * uContrast + 0.18, 0.0);
  if (uScan > 0.0) col *= 1.0 - 0.05 * uScan * (0.5 + 0.5 * sin(uv.y * uRes.y * 1.5708));

  vec2 dv = dc * vec2(aspect, 1.0);
  float r = length(dv);
  col = mix(col, uVigColor, smoothstep(0.35, 1.05, r) * uVignette);
  if (uFieldStop > 0.0) { // microscope eyepiece field stop
    float inner = smoothstep(uFieldStop, uFieldStop * 0.55, r);
    col *= mix(0.78, 1.0, inner);
    col = mix(uStopColor, col, smoothstep(uFieldStop + 0.004, uFieldStop - 0.004, r));
  }
  if (uGrain > 0.0) {
    float n = hash(uv * uRes + fract(uTime * 7.13) * 100.0) - 0.5;
    col += n * uGrain * (0.25 + sqrt(max(lum(col), 0.0)));
  }
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

const GRADE_DEFAULTS = {
  chroma: 0, vignette: 0, grain: 0, outline: 0, outlineWidth: 1, paper: 0, wobble: 0,
  fieldStop: 0, scan: 0, sat: 1, contrast: 1, outlineColor: '#000000', lift: '#000000',
  gain: '#ffffff', vigColor: '#000000', stopColor: '#000000', outlineMasked: 0, outlineFocusW: 3,
};

// Actor mask (white = molecules of the translation machinery, black = crowd), with occlusion.
const MASK_VERT = /* glsl */`
#include <common>
void main() {
  vec3 p = position;
  #ifdef USE_INSTANCING
    p = (instanceMatrix * vec4(p, 1.0)).xyz;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const maskMaterial = (v) => new THREE.ShaderMaterial({
  vertexShader: MASK_VERT, fragmentShader: `void main(){ gl_FragColor = vec4(${v.toFixed(1)}, 0.0, 0.0, 1.0); }`,
});
const DECOR = new Set(['bgMol', 'particle']);

export class PostPipeline {
  constructor(renderer) {
    this.renderer = renderer;
    const hf = { type: THREE.HalfFloatType };
    this.sceneRT = new THREE.WebGLRenderTarget(1, 1, { ...hf, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    this.halfA = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.halfB = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.fullA = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.fullB = new THREE.WebGLRenderTarget(1, 1, { ...hf, depthBuffer: false });
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
    this.maskRT = new THREE.WebGLRenderTarget(1, 1); // allocated lazily by setSize when a style needs it
    this.maskOn = maskMaterial(1);
    this.maskOff = maskMaterial(0);
    this._clear = new THREE.Color();

    const shared = {
      uNear: { value: 0.1 }, uFar: { value: 100 }, uFocus: { value: 10 }, uRange: { value: 0 },
      uAperture: { value: 0 }, uMaxR: { value: 12 }, uHalfH: { value: 500 },
    };
    this.shared = shared;
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, uniforms: { ...uniforms, ...shared },
      depthTest: false, depthWrite: false,
    });
    this.preMat = mat(PREPASS_FRAG, { tColor: { value: null }, tDepth: { value: null } });
    this.gatherMat = mat(GATHER_FRAG, { tPre: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.compMat = mat(COMPOSITE_FRAG, {
      tSharp: { value: null }, tBlur: { value: null }, tDepth: { value: null },
      uDof: { value: 1 }, uSection: { value: 0 }, uSectionWidth: { value: 3 },
    });
    const g = {};
    for (const [k, v] of Object.entries(GRADE_DEFAULTS)) {
      g['u' + k[0].toUpperCase() + k.slice(1)] = { value: typeof v === 'string' ? new THREE.Color(v) : v };
    }
    this.gradeMat = mat(GRADE_FRAG, { tColor: { value: null }, tDepth: { value: null }, tMask: { value: null }, uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, ...g });
    this.quad = new FullScreenQuad(this.preMat);
    this.output = new OutputPass();
    this.bloom = null;
    this.size = new THREE.Vector2(1, 1);
  }

  setSize(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    this.size.set(w, h);
    this.sceneRT.setSize(w, h);
    this.fullA.setSize(w, h);
    this.fullB.setSize(w, h);
    if (this.useMask) this.maskRT.setSize(w, h);
    const hw = Math.max(1, Math.round(w / 2)), hh = Math.max(1, Math.round(h / 2));
    this.halfA.setSize(hw, hh);
    this.halfB.setSize(hw, hh);
    this.gatherMat.uniforms.uTexel.value.set(1 / hw, 1 / hh);
    this.shared.uHalfH.value = hh;
    this.gradeMat.uniforms.uRes.value.set(w, h);
    this.bloom?.setSize(w, h);
    this.output.setSize(w, h);
  }

  /** Configure from a style's `post` block. */
  configure(post = {}) {
    const dof = post.dof ?? { aperture: 0 };
    this.dof = dof;
    this.shared.uAperture.value = dof.aperture ?? 0;
    this.shared.uRange.value = dof.range ?? 0;
    this.compMat.uniforms.uSection.value = post.section?.amount ?? 0;
    this.compMat.uniforms.uSectionWidth.value = post.section?.width ?? 3;
    const gu = this.gradeMat.uniforms;
    const grade = { ...GRADE_DEFAULTS, ...(post.grade ?? {}) };
    for (const [k, v] of Object.entries(grade)) {
      const u = gu['u' + k[0].toUpperCase() + k.slice(1)];
      if (!u) continue;
      if (u.value?.isColor) u.value.set(v); else u.value = v;
    }
    if (post.bloom) {
      if (!this.bloom) {
        this.bloom = new UnrealBloomPass(this.size.clone(), 1, 0.5, 0.8);
        this.bloom.setSize(this.size.x, this.size.y);
      }
      this.bloom.strength = post.bloom.strength;
      this.bloom.radius = post.bloom.radius;
      this.bloom.threshold = post.bloom.threshold;
    }
    this.bloomOn = !!post.bloom;
    this.depthPrepass = !!post.depthPrepass;
    this.useMask = !!grade.outlineMasked;
    if (this.useMask) this.maskRT.setSize(this.size.x, this.size.y);
  }

  render(scene, camera, bg, { focus, time }) {
    const r = this.renderer, q = this.quad, s = this.shared;
    s.uNear.value = camera.near;
    s.uFar.value = camera.far;
    s.uFocus.value = focus;
    // max blur radius (half-res px), proportional to the viewport so thumbnails stay cheap
    s.uMaxR.value = Math.min(18, Math.max(2, (this.dof.maxBlur ?? 0.018) * s.uHalfH.value));

    // 1. scene -> MSAA target with depth texture
    r.setRenderTarget(this.sceneRT);
    r.autoClear = false;
    r.clear(true, true, true);
    if (this.depthPrepass) { // order-independent styles (additive / multiplicative) still need a depth for the DOF
      bg.visible = false;
      scene.overrideMaterial = this.depthOnly;
      r.render(scene, camera);
      scene.overrideMaterial = null;
      bg.visible = true;
    }
    r.render(scene, camera);
    r.autoClear = true;

    // 1b. actor mask (only styles that outline the actors)
    if (this.useMask) {
      const swapped = [];
      scene.traverse((o) => {
        if (!o.isInstancedMesh) return;
        swapped.push([o, o.material]);
        o.material = DECOR.has(o.userData.role) ? this.maskOff : this.maskOn;
      });
      bg.visible = false;
      const cc = r.getClearColor(this._clear), ca = r.getClearAlpha();
      r.setRenderTarget(this.maskRT);
      r.setClearColor(0x000000, 1);
      r.render(scene, camera);
      r.setClearColor(cc, ca);
      bg.visible = true;
      for (const [o, m] of swapped) o.material = m;
      this.gradeMat.uniforms.tMask.value = this.maskRT.texture;
    }

    const depth = this.sceneRT.depthTexture;
    const dofOn = s.uAperture.value > 0;
    if (dofOn) {
      // 2. CoC prepass (half-res)
      this.preMat.uniforms.tColor.value = this.sceneRT.texture;
      this.preMat.uniforms.tDepth.value = depth;
      q.material = this.preMat;
      r.setRenderTarget(this.halfA); q.render(r);
      // 3. bokeh gather (half-res)
      this.gatherMat.uniforms.tPre.value = this.halfA.texture;
      q.material = this.gatherMat;
      r.setRenderTarget(this.halfB); q.render(r);
    }
    // 4. composite sharp/blurred (+ optical sectioning)
    const cu = this.compMat.uniforms;
    cu.tSharp.value = this.sceneRT.texture;
    cu.tBlur.value = this.halfB.texture;
    cu.tDepth.value = depth;
    cu.uDof.value = dofOn ? 1 : 0;
    q.material = this.compMat;
    r.setRenderTarget(this.fullA); q.render(r);
    // 5. bloom (adds onto fullA)
    if (this.bloomOn) this.bloom.render(r, null, this.fullA, 0, false);
    // 6. style grade
    const gu = this.gradeMat.uniforms;
    gu.tColor.value = this.fullA.texture;
    gu.tDepth.value = depth;
    gu.uTime.value = time;
    q.material = this.gradeMat;
    r.setRenderTarget(this.fullB); q.render(r);
    // 7. tone mapping + sRGB to screen
    this.output.renderToScreen = true;
    this.output.render(r, null, this.fullB);
  }

  dispose() {
    for (const rt of [this.sceneRT, this.halfA, this.halfB, this.fullA, this.fullB, this.maskRT]) rt.dispose();
    this.bloom?.dispose();
    this.output.dispose();
    this.quad.dispose();
  }
}
