// Material helpers shared by the styles.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Custom instanced "optical" shader with three modes:
 *  - GLOW   : fluorescence (emissive core + fresnel rim, additive)
 *  - ABSORB : bright-field stain (transmittance, multiplied onto a light background)
 *  - JELLY  : translucent subsurface-ish gel (wrap light, back-light, rim, specular)
 * Supports instanceMatrix / instanceColor and scene fog.
 */
const OPTICAL_VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
varying vec3 vN;
varying vec3 vV;
varying vec3 vCol;
void main() {
  vec3 transformed = position;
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

const OPTICAL_FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform vec3 uColor;
uniform float uCore, uRim, uRimPow, uOpacity, uSpec, uBack, uWrap;
uniform vec3 uLightDir;
varying vec3 vN;
varying vec3 vV;
varying vec3 vCol;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(vV);
  if (!gl_FrontFacing) N = -N;
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fr = pow(1.0 - ndv, uRimPow);
  vec3 base = uColor * vCol;
  #if defined(MODE_GLOW)
    vec3 c = base * (uCore + uRim * fr);
    gl_FragColor = vec4(c, 1.0);
  #elif defined(MODE_ABSORB)
    // optical thickness ~ chord length through the object (thick in the middle)
    float th = mix(uCore, 1.0, pow(ndv, 0.55)) * uOpacity;
    vec3 trans = mix(vec3(1.0), base, clamp(th, 0.0, 1.0));
    trans *= 1.0 - uRim * smoothstep(0.55, 0.95, 1.0 - ndv) * (1.0 - base) ; // stained membrane edge
    gl_FragColor = vec4(trans, 1.0);
  #else
    vec3 L = normalize(uLightDir);
    float wrap = clamp((dot(N, L) + uWrap) / (1.0 + uWrap), 0.0, 1.0);
    float back = pow(clamp(dot(V, -L + N * 0.45), 0.0, 1.0), 2.5) * uBack;
    vec3 H = normalize(L + V);
    float sp = pow(max(dot(N, H), 0.0), 90.0) * uSpec;
    vec3 c = base * (0.18 + 0.82 * wrap) * uCore + base * back + base * fr * uRim + vec3(sp);
    gl_FragColor = vec4(c, clamp(uOpacity + fr * 0.55 + sp, 0.0, 1.0));
  #endif
  #include <fog_fragment>
}`;

export function opticalMaterial(mode, {
  color = '#ffffff', core = 1, rim = 1, rimPow = 2, opacity = 1, spec = 0, back = 0, wrap = 0.5,
  lightDir = [0.4, 0.75, 0.55],
} = {}) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uColor: { value: new THREE.Color(color) },
    uCore: { value: core }, uRim: { value: rim }, uRimPow: { value: rimPow },
    uOpacity: { value: opacity }, uSpec: { value: spec }, uBack: { value: back }, uWrap: { value: wrap },
    uLightDir: { value: new THREE.Vector3(...lightDir) },
  }]);
  const m = new THREE.ShaderMaterial({
    uniforms, vertexShader: OPTICAL_VERT, fragmentShader: OPTICAL_FRAG, fog: true,
    defines: { [`MODE_${mode}`]: '' },
  });
  if (mode === 'GLOW') {
    Object.assign(m, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  } else if (mode === 'ABSORB') {
    // dst = dst * src : stacked stains absorb like a real thin section
    Object.assign(m, {
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    });
  } else {
    Object.assign(m, { transparent: true, depthWrite: true, side: THREE.FrontSide });
  }
  return m;
}

// --- Procedural textures ------------------------------------------------------

/** SEM-like matcap: secondary-electron edge brightening, detector on the upper left. */
let semMatcapTex = null;
export function semMatcap() {
  if (semMatcapTex) return semMatcapTex;
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  const L = new THREE.Vector3(-0.55, 0.6, 0.58).normalize();
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx = (x + 0.5) / S * 2 - 1, ny = 1 - (y + 0.5) / S * 2;
      const r2 = nx * nx + ny * ny;
      const nz = Math.sqrt(Math.max(0, 1 - r2));
      const edge = Math.pow(1 - nz, 1.7);
      const dir = Math.max(0, nx * L.x + ny * L.y + nz * L.z);
      const shadow = Math.max(0, -(nx * L.x + ny * L.y)) * 0.25;
      let v = 0.16 + 0.32 * dir + 0.85 * edge - shadow;
      v = Math.min(1, Math.max(0, v));
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(Math.pow(v, 0.9) * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  semMatcapTex = new THREE.CanvasTexture(cv);
  semMatcapTex.colorSpace = THREE.SRGBColorSpace;
  return semMatcapTex;
}

/** 4-step toon ramp for the illustrated style. */
let toonTex = null;
export function toonRamp() {
  if (toonTex) return toonTex;
  toonTex = new THREE.DataTexture(new Uint8Array([90, 160, 220, 255]), 4, 1, THREE.RedFormat);
  toonTex.minFilter = toonTex.magFilter = THREE.NearestFilter;
  toonTex.generateMipmaps = false;
  toonTex.needsUpdate = true;
  return toonTex;
}

/** Pre-filtered studio environment for glossy styles (built once per renderer). */
let envTex = null;
export function studioEnvironment(renderer) {
  if (envTex) return envTex;
  const pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return envTex;
}
