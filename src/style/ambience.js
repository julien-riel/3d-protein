// Ambiance par lieu : dégradé de fond, brouillard, teinte de la foule (§4).
// Les poids d'ambiance viennent de la ligne de temps (fonction pure du temps) : le fondu
// entre deux lieux est donc rejoué à l'identique quand on glisse la barre.
import * as THREE from 'three';
import { PLACES, PALETTE } from './palette.js';

/** Uniformes partagés par tous les matériaux de décor : la foule prend la teinte du lieu. */
export const AMBIENT_UNIFORMS = {
  crowdTint: { value: new THREE.Color(PALETTE.crowd) },
  particleTint: { value: new THREE.Color(PALETTE.particle) },
};

const BG_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
const BG_FRAG = /* glsl */`
uniform vec3 uTop, uBottom, uGlow; uniform vec2 uGlowPos; uniform float uGlowSize; varying vec2 vUv;
void main(){
  vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, vUv.y));
  float g = exp(-pow(length((vUv - uGlowPos) * vec2(1.4, 1.0)) / uGlowSize, 2.0));
  gl_FragColor = vec4(c + uGlow * g, 1.0);
}`;

const KEYS = ['bgTop', 'bgBottom', 'fog', 'glow', 'crowd'];

export class Ambience {
  constructor(scene) {
    this.places = {};
    for (const [id, p] of Object.entries(PLACES)) {
      const c = {};
      for (const k of KEYS) c[k] = new THREE.Color(p[k]);
      c.density = p.density;
      this.places[id] = c;
    }
    this.uniforms = {
      uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() }, uGlowPos: { value: new THREE.Vector2(0.5, 0.55) },
      uGlowSize: { value: 0.55 },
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
   * Applique un mélange d'ambiances.
   * @param {Record<string, number>} weights  ex. { nucleus: 0.4, pore: 0.6 } (somme 1)
   */
  apply(weights) {
    const u = this.uniforms;
    const acc = { bgTop: u.uTop.value, bgBottom: u.uBottom.value, glow: u.uGlow.value, fog: this.fog.color, crowd: AMBIENT_UNIFORMS.crowdTint.value };
    for (const k of KEYS) acc[k].setRGB(0, 0, 0);
    let density = 0, total = 0;
    for (const [id, w] of Object.entries(weights)) {
      const p = this.places[id];
      if (!p || !(w > 0)) continue;
      for (const k of KEYS) { acc[k].r += p[k].r * w; acc[k].g += p[k].g * w; acc[k].b += p[k].b * w; }
      density += p.density * w;
      total += w;
    }
    if (total > 0 && Math.abs(total - 1) > 1e-6) for (const k of KEYS) acc[k].multiplyScalar(1 / total);
    this.fog.density = total > 0 ? density / total : 0.05;
    this.current = weights;
  }

  /** Couleur du brouillard courant (espace linéaire) : sert au voile des transitions. */
  get fogColor() { return this.fog.color; }

  dispose() {
    this.bg.geometry.dispose();
    this.bg.material.dispose();
  }
}
