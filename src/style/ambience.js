// Ambiance par lieu : dégradé de fond, brouillard, teinte de la foule (§4).
// Les poids d'ambiance viennent de la ligne de temps (fonction pure du temps) : le fondu
// entre deux lieux est donc rejoué à l'identique quand on glisse la barre.
import * as THREE from 'three';
import { PLACES, PALETTE } from './palette.js';
import { POST_09 } from './post.js';
import { ACES_IN_INV, ACES_OUT_INV, acesInverse, hexToOklch, mixOklch, oklchToLinear } from './color.js';

/** Uniformes partagés par tous les matériaux de décor : la foule prend la teinte du lieu. */
export const AMBIENT_UNIFORMS = {
  crowdTint: { value: new THREE.Color(PALETTE.crowd) },
  particleTint: { value: new THREE.Color(PALETTE.particle) },
};

const BG_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
// Le dégradé est composé dans l'espace de l'écran (linéaire) puis passé par l'inverse du rendu
// des tons : après ACES et exposition, le fond affiché a exactement les hex du §4.
const BG_FRAG = /* glsl */`
uniform vec3 uTop, uBottom, uGlow; uniform vec2 uGlowPos; uniform float uGlowSize, uExposure;
uniform mat3 uOutInv, uInInv;
uniform float uVignette, uAspect; uniform vec3 uVigColor;
varying vec2 vUv;
float rrtInv(float y) {
  float A = 0.983729 * y - 1.0, B = 0.432951 * y - 0.0245786, C = 0.238081 * y + 0.000090537;
  return (-B - sqrt(max(B * B - 4.0 * A * C, 0.0))) / (2.0 * A);
}
void main(){
  vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, vUv.y));
  float g = exp(-pow(length((vUv - uGlowPos) * vec2(1.4, 1.0)) / uGlowSize, 2.0));
  c = mix(c, uGlow, g * 0.6 * smoothstep(0.05, 0.45, vUv.y)); // halo : jamais sur le bas du dégradé
  vec3 v = max(uOutInv * min(c, vec3(0.95)), 0.0);
  vec3 x = max(vec3(rrtInv(v.r), rrtInv(v.g), rrtInv(v.b)), 0.0);
  vec3 lin = max(uInInv * x, 0.0) * 0.6 / uExposure;
  // la vignette (post.js) assombrit ensuite les bords : on en compense 60 % sur le fond seul,
  // pour que le haut et le bas du dégradé restent aux hex du §4 (±0,02 en clarté OKLab)
  vec2 dv = (vUv - 0.5) * vec2(uAspect, 1.0);
  float w = 0.6 * smoothstep(0.35, 1.05, length(dv)) * uVignette;
  gl_FragColor = vec4(max((lin - uVigColor * w) / (1.0 - w), 0.0), 1.0);
}`;

const KEYS = ['bgTop', 'bgBottom', 'fog', 'glow', 'crowd'];
const toMat3 = (rows) => new THREE.Matrix3().set(...rows[0], ...rows[1], ...rows[2]);

export class Ambience {
  /**
   * @param {THREE.Scene} scene
   * @param {number} [exposure]  exposition du rendu des tons (POST_09.exposure)
   */
  constructor(scene, exposure = POST_09.exposure) {
    this.exposure = exposure;
    this.places = {};
    for (const [id, p] of Object.entries(PLACES)) {
      const c = {};
      for (const k of KEYS) c[k] = hexToOklch(p[k]);
      c.density = p.density;
      this.places[id] = c;
    }
    this.uniforms = {
      uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() }, uGlowPos: { value: new THREE.Vector2(0.5, 0.55) },
      uGlowSize: { value: 0.55 }, uExposure: { value: exposure },
      uOutInv: { value: toMat3(ACES_OUT_INV) }, uInInv: { value: toMat3(ACES_IN_INV) },
      uVignette: { value: POST_09.grade.vignette }, uVigColor: { value: new THREE.Color(POST_09.grade.vigColor) },
      uAspect: { value: 16 / 9 },
    };
    // Fond plein écran, dessiné en premier, sans profondeur.
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: BG_VERT, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false,
    }));
    this.bg.frustumCulled = false;
    this.bg.renderOrder = -1000;
    this.bg.userData.background = true;
    scene.add(this.bg);
    this.fog = new THREE.FogExp2('#000000', 0.05);
    scene.fog = this.fog;
    this.current = {};
    this.apply({ cytoplasm: 1 });
  }

  /**
   * Applique un mélange d'ambiances, interpolé en OKLCh le long du cercle des teintes (pas de gris).
   * @param {Record<string, number>} weights  ex. { nucleus: 0.4, pore: 0.6 } (somme 1)
   */
  apply(weights) {
    const u = this.uniforms;
    const list = Object.entries(weights).filter(([id, w]) => this.places[id] && w > 0);
    if (!list.length) return;
    const mixed = {};
    for (const k of KEYS) mixed[k] = oklchToLinear(mixOklch(list.map(([id, w]) => ({ lch: this.places[id][k], w }))));
    // fond et halo : couleurs d'écran (inversées dans le shader)
    u.uTop.value.setRGB(...mixed.bgTop);
    u.uBottom.value.setRGB(...mixed.bgBottom);
    u.uGlow.value.setRGB(...mixed.glow);
    // brouillard : les objets lointains se fondent dans la couleur d'écran du §4
    this.fog.color.setRGB(...acesInverse(mixed.fog, this.exposure));
    AMBIENT_UNIFORMS.crowdTint.value.setRGB(...mixed.crowd);
    let density = 0, total = 0;
    for (const [id, w] of list) { density += this.places[id].density * w; total += w; }
    this.fog.density = density / total;
    this.current = weights;
  }

  /** Rapport largeur / hauteur de l'image (compensation de la vignette sur le fond). */
  setAspect(aspect) { this.uniforms.uAspect.value = aspect; }

  /** Couleur du brouillard courant (espace linéaire) : sert au voile des transitions. */
  get fogColor() { return this.fog.color; }

  dispose() {
    this.bg.geometry.dispose();
    this.bg.material.dispose();
  }
}
