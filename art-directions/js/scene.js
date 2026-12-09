// Shared molecular scene: one ribosome translating the insulin mRNA.
// The scene graph and the animation are identical for all 8 styles;
// applyStyle() only swaps materials, colours, lights, fog and background.
import * as THREE from 'three';
import { getGeometries, rng, smooth, TRNA_TIP } from './geometry.js';

// Human INS coding sequence (preproinsulin, 110 aa + stop), as mRNA.
const CDS = (
  'AUGGCCCUGUGGAUGCGCCUCCUGCCCCUGCUGGCGCUGCUGGCCCUCUGGGGACCUGACCCAGCCGCAGCCUUUGUGAACCAACACCUG' +
  'UGCGGCUCACACCUGGUGGAAGCUCUCUACCUAGUGUGCGGGGAACGAGGCUUCUUCUACACACCCAAGACCCGCCGGGAGGCAGAGGAC' +
  'CUGCAGGUGGGGCAGGUGGAGCUGGGCGGGGGCCCUGGUGCAGGCAGCCUGCAGCCCUUGGCCCUGGAGGGGUCCCUGCAGAAGCGUGGC' +
  'AUUGUGGAACAAUGCUGUACCAGCAUCUGCUCCCUCUACCAGCUGGAGAACUACUGCAACUAG'
);
const PROTEIN = 'MALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKTRREAEDLQVGQVELGGGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCN';
const BASES = 'AUGC';

// Amino-acid classes -> palette index: 0 hydrophobic, 1 polar, 2 basic, 3 acidic, 4 cysteine.
const AA_CLASS = {};
'AVLIMFWPG'.split('').forEach((a) => (AA_CLASS[a] = 0));
'STNQY'.split('').forEach((a) => (AA_CLASS[a] = 1));
'KRH'.split('').forEach((a) => (AA_CLASS[a] = 2));
'DE'.split('').forEach((a) => (AA_CLASS[a] = 3));
AA_CLASS.C = 4;

const baseAt = (n) => {
  if (n >= 0 && n < CDS.length) return BASES.indexOf(CDS[n]);
  const h = Math.sin(n * 127.1 + 311.7) * 43758.5453; // untranslated regions: pseudo-random
  return Math.floor((h - Math.floor(h)) * 4);
};
const aaClassAt = (i) => AA_CLASS[PROTEIN[((i % 110) + 110) % 110]] ?? 0;

export const CYCLE = 3.4; // seconds per codon (elongation cycle)
const START_CODON = 30; // B chain already partly synthesised when the scene opens
const NUC_STEP = 0.2;
const NUC_WIN = 72; // nucleotides on each side of the P site
const PEP_COUNT = 38;
const AA_STEP = 0.27;

export const LAYOUT = {
  mrnaY: -0.08,
  mrnaZ: 1.0,
  large: new THREE.Vector3(0, 1.66, -0.62),
  small: new THREE.Vector3(0.05, -0.8, -0.35),
  sites: [0.6, 0, -0.6], // A, P, E (x along the mRNA)
  focus: new THREE.Vector3(-0.1, 0.75, 0.9),
  camPos: new THREE.Vector3(7.4, 3.5, 14.2),
  camTarget: new THREE.Vector3(-0.7, 1.45, 0),
  trnaIn: new THREE.Vector3(4.6, 2.9, 4.2),
  trnaInCtrl: new THREE.Vector3(2.6, 2.2, 3.4),
  trnaOut: new THREE.Vector3(-4.8, -0.9, 3.9),
};

// Exit path of the nascent chain: PTC -> tunnel -> out of the large subunit -> loose coil.
const PEP_PATH = new THREE.CatmullRomCurve3([
  [-0.86, 1.5, 1.0], [-1.0, 2.0, 0.45], [-1.5, 2.6, -0.1], [-2.15, 3.05, -0.3],
  [-2.85, 3.45, -0.15], [-3.25, 4.1, 0.35], [-3.0, 4.75, 0.85], [-2.4, 4.95, 1.2],
  [-1.95, 4.6, 1.7], [-2.2, 4.0, 2.05], [-2.85, 3.85, 2.45], [-3.4, 4.35, 2.75],
  [-3.55, 5.0, 3.1], [-3.1, 5.5, 3.4],
].map((v) => new THREE.Vector3(...v)), false, 'catmullrom', 0.5);
const PEP_LEN = PEP_PATH.getLength();

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

// mRNA centreline: straight in the ribosome, bending away in depth outside it (polysome).
function mrnaPoint(x, t, out) {
  const ax = Math.max(0, Math.abs(x) - 2.0);
  const free = Math.min(1, ax / 1.5);
  out.set(
    x,
    LAYOUT.mrnaY + free * (0.35 * Math.sin(x * 0.55 + 0.7) + 0.08 * Math.sin(t * 0.8 + x * 1.7)),
    LAYOUT.mrnaZ - 0.07 * ax * ax + free * 0.1 * Math.sin(t * 0.6 + x * 1.1),
  );
  return out;
}

const mrnaOrigin = new THREE.Vector3(0, LAYOUT.mrnaY, LAYOUT.mrnaZ);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

export class MolecularScene {
  constructor() {
    const G = getGeometries();
    this.scene = new THREE.Scene();
    this.styleGroup = new THREE.Group(); // lights etc. owned by the current style
    this.scene.add(this.styleGroup);

    // Full-screen background gradient, drawn first, writes no depth.
    this.bgUniforms = {
      uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() }, uGlowPos: { value: new THREE.Vector2(0.5, 0.55) },
      uGlowSize: { value: 0.6 },
    };
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.bgUniforms, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `uniform vec3 uTop, uBottom, uGlow; uniform vec2 uGlowPos; uniform float uGlowSize; varying vec2 vUv;
        void main(){ vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, vUv.y));
          float g = exp(-pow(length((vUv - uGlowPos) * vec2(1.4, 1.0)) / uGlowSize, 2.0));
          gl_FragColor = vec4(c + uGlow * g, 1.0); }`,
    }));
    this.bg.frustumCulled = false;
    this.bg.renderOrder = -1000;
    this.scene.add(this.bg);

    const inst = (geo, count, role, shadow = false) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), count);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
      m.frustumCulled = false;
      m.userData.role = role;
      m.userData.shadow = shadow;
      this.scene.add(m);
      return m;
    };

    // Main ribosome = instance 0, two more ribosomes downstream/upstream on the same mRNA (polysome).
    this.riboLarge = inst(G.riboLarge, 3, 'riboLarge', true);
    this.riboSmall = inst(G.riboSmall, 3, 'riboSmall', true);
    this.trna = inst(G.trna, 3, 'trna', true);
    this.mrna = inst(G.nucleotide, NUC_WIN * 2 + 1, 'mrna', true);
    this.peptide = inst(G.aminoAcid, PEP_COUNT + 3, 'peptide', true); // +3 amino acids carried by tRNAs

    // Background crowd, distributed inside the camera frustum (so every style shows the same depth layering).
    const R = rng(2024);
    const cam = LAYOUT.camPos, fwd = new THREE.Vector3().subVectors(LAYOUT.camTarget, cam).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd);
    const inView = (d, sx, sy) => cam.clone().addScaledVector(fwd, d).addScaledVector(right, sx * d * 0.6).addScaledVector(up, sy * d * 0.36);
    const core = new THREE.Vector3(-0.8, 1.6, 0.2);
    this.crowd = [];
    const kinds = [['bgGlobular', 34], ['bgDimer', 20], ['bgRod', 14], ['bgSmall', 40]];
    kinds.forEach(([kind, count], kindIndex) => {
      const mesh = inst(G[kind], count, 'bgMol');
      const items = [];
      for (let i = 0; i < count; i++) {
        let pos;
        const fg = i === 0 && kindIndex !== 2; // a few soft foreground molecules near the frame edges
        for (let tries = 0; tries < 300; tries++) {
          if (fg) {
            const side = kindIndex % 2 ? 1 : -1;
            pos = inView(4.5 + R() * 2.5, side * (0.85 + R() * 0.25), (R() - 0.5) * 1.6);
          } else {
            pos = inView(9 + R() * 36, (R() - 0.5) * 2.5, (R() - 0.5) * 2.6);
          }
          if (fg || pos.distanceTo(core) > 6.4) break;
        }
        items.push({
          pos, phase: R() * 100, amp: 0.15 + R() * 0.25,
          axis: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
          rot0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.3, R() * 6.3, R() * 6.3)),
          spin: (R() - 0.5) * 0.12, scale: 0.55 + R() * (kind === 'bgSmall' ? 0.9 : 0.75),
          colorIndex: Math.floor(R() * 16), shade: 0.75 + R() * 0.5,
        });
      }
      this.crowd.push({ mesh, items });
    });

    // Small particles (ions, metabolites): bokeh food.
    const NP = 650;
    this.particles = inst(G.particle, NP, 'particle');
    this.particleItems = [];
    for (let i = 0; i < NP; i++) {
      let pos;
      for (let tries = 0; tries < 100; tries++) {
        const d = 3 + Math.pow(R(), 0.8) * 40, sx = (R() - 0.5) * 2.6, sy = (R() - 0.5) * 2.6;
        pos = inView(d, sx, sy);
        // keep the space between the lens and the subject mostly clear
        const inFront = d < 13 && Math.abs(sx) < 0.75 && Math.abs(sy) < 0.8;
        if (pos.distanceTo(core) > 3.8 && !(inFront && R() < 0.85)) break;
      }
      this.particleItems.push({
        pos, phase: R() * 100, amp: 0.2 + R() * 0.4, scale: 0.025 + Math.pow(R(), 2.5) * 0.09,
        colorIndex: Math.floor(R() * 16), shade: 0.5 + R() * 0.9,
      });
    }

    // tRNA tumbling orientations while they diffuse in/out.
    this.trnaTumble = [0, 1, 2].map((i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(1.2 + i, -0.8 + i * 0.7, 0.6 - i)));

    this.palette = null;
  }

  /** Apply a style: materials per role, instance colours, fog, background, lights. */
  applyStyle(style, ctx) {
    // Dispose previous style resources.
    for (const child of [...this.styleGroup.children]) {
      this.styleGroup.remove(child);
      child.dispose?.();
    }
    const old = new Set();
    this.scene.traverse((o) => { if (o.isInstancedMesh) old.add(o.material); });
    old.forEach((m) => m.dispose());

    const p = style.palette;
    this.palette = p;
    this.scene.fog = style.fog ? style.fog() : null;
    this.bgUniforms.uTop.value.set(p.bgTop);
    this.bgUniforms.uBottom.value.set(p.bgBottom);
    this.bgUniforms.uGlow.value.set(p.bgGlow ?? '#000000');
    this.bgUniforms.uGlowSize.value = p.bgGlowSize ?? 0.6;

    const materials = {};
    const matFor = (role) => (materials[role] ??= style.material(role, ctx));
    this.scene.traverse((o) => {
      if (!o.isInstancedMesh) return;
      o.material = matFor(o.userData.role);
      o.castShadow = !!style.shadows && o.userData.shadow;
      o.receiveShadow = !!style.shadows && (o.userData.shadow || o.userData.role === 'bgMol');
      // optional: draw the translucent crowd after the actors so it never hides them via depth
      const decor = o.userData.role === 'bgMol' || o.userData.role === 'particle';
      o.renderOrder = style.decorLast && decor ? 1 : 0;
    });
    style.lights?.(this.styleGroup, ctx);

    // Static instance colours.
    const col = (hex, k = 1) => _c.set(hex).multiplyScalar(k);
    for (let i = 0; i < 3; i++) {
      const dim = i === 0 ? 1 : p.polysomeDim ?? 0.85;
      this.riboLarge.setColorAt(i, col(p.riboLarge, dim));
      this.riboSmall.setColorAt(i, col(p.riboSmall, dim));
      this.trna.setColorAt(i, col(p.trna[i % p.trna.length]));
    }
    for (const { mesh, items } of this.crowd) {
      items.forEach((it, i) => mesh.setColorAt(i, col(p.bgMol[it.colorIndex % p.bgMol.length], p.flatCrowd ? 1 : it.shade)));
      mesh.instanceColor.needsUpdate = true;
    }
    const parts = Array.isArray(p.particle) ? p.particle : [p.particle];
    this.particleItems.forEach((it, i) => this.particles.setColorAt(i, col(parts[it.colorIndex % parts.length], (p.particleGain ?? 1) * it.shade)));
    for (const m of [this.riboLarge, this.riboSmall, this.trna, this.particles]) m.instanceColor.needsUpdate = true;
  }

  /** Advance the animation. t: seconds of animation time; brownian: 0..1 amplitude. */
  update(t, brownian = 1) {
    const p = this.palette;
    const cyc = t / CYCLE;
    const k = Math.floor(cyc);
    const f = cyc - k;
    const codon = START_CODON + k - 1 + ease(clamp01(f / 0.25)); // continuous P-site codon
    const B = brownian;

    // --- Ribosomes (main + polysome). Small subunit "ratchets" during translocation.
    const ratchet = f < 0.3 ? Math.sin(Math.PI * f / 0.3) * 0.05 : 0;
    const placeRibo = (i, anchor, yaw) => {
      // anchor = point on the mRNA under the P site; subunits are placed relative to it.
      const jx = Math.sin(t * 0.7 + i) * 0.02 * B, jy = Math.sin(t * 0.53 + i * 2) * 0.02 * B;
      const wob = Math.sin(t * 0.4 + i) * 0.01 * B;
      _q.setFromEuler(_e.set(wob, yaw, Math.sin(t * 0.33 + i) * 0.012 * B));
      _p.subVectors(LAYOUT.large, mrnaOrigin).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(anchor);
      _p.x += jx; _p.y += jy;
      this.riboLarge.setMatrixAt(i, _m.compose(_p, _q, _s.set(1, 1, 1)));
      _q.setFromEuler(_e.set(wob, yaw + (i === 0 ? ratchet : ratchet * 0.6), 0));
      _p.subVectors(LAYOUT.small, mrnaOrigin).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(anchor);
      _p.x += jx * 0.8; _p.y += jy * 1.2;
      this.riboSmall.setMatrixAt(i, _m.compose(_p, _q, _s.set(1, 1, 1)));
    };
    placeRibo(0, mrnaOrigin, 0);
    for (const [i, x] of [[1, -10.8], [2, 11.2]]) {
      const o = mrnaPoint(x, t * B, new THREE.Vector3());
      const o2 = mrnaPoint(x + 0.1, t * B, new THREE.Vector3());
      placeRibo(i, o, -Math.atan2(o2.z - o.z, o2.x - o.x));
    }
    this.riboLarge.instanceMatrix.needsUpdate = this.riboSmall.instanceMatrix.needsUpdate = true;

    // --- mRNA: nucleotide n sits at x = (n - 3*codon - 1) * step.
    const base0 = Math.floor(3 * codon) - NUC_WIN;
    for (let i = 0; i <= NUC_WIN * 2; i++) {
      const n = base0 + i;
      const x = (n - 3 * codon - 1) * NUC_STEP;
      mrnaPoint(x, t * B, _p);
      const free = Math.min(1, Math.max(0, Math.abs(x) - 2) / 1.5);
      _q.setFromEuler(_e.set(free * Math.sin(n * 0.9) * 0.9 + Math.sin(t + n) * 0.08 * B, 0, free * Math.sin(n * 0.5) * 0.5));
      this.mrna.setMatrixAt(i, _m.compose(_p, _q, _s.set(1, 1, 1)));
      this.mrna.setColorAt(i, _c.set(p.bases[baseAt(n)]));
    }
    this.mrna.instanceMatrix.needsUpdate = this.mrna.instanceColor.needsUpdate = true;

    // --- tRNAs: arrive (diffuse in) -> A -> P -> E -> leave. Phase-shifted by one cycle each.
    const site = (x, out) => out.set(x, LAYOUT.mrnaY + 0.2, LAYOUT.mrnaZ);
    for (let i = 0; i < 3; i++) {
      const u = (((cyc - i) % 3) + 3) % 3;
      const kArr = Math.round(cyc - u); // cycle in which this tRNA arrived
      let scale = 1, tumble = 0;
      const [xA, xP, xE] = LAYOUT.sites;
      if (u < 0.62) {
        const a = ease(clamp01((u - 0.04) / 0.58));
        site(xA, _p2);
        // quadratic bezier: far -> ctrl -> A site
        const b = 1 - a;
        _p.copy(LAYOUT.trnaIn).multiplyScalar(b * b).addScaledVector(LAYOUT.trnaInCtrl, 2 * a * b).addScaledVector(_p2, a * a);
        scale = smooth(0, 0.12, u);
        tumble = 1 - a;
      } else if (u < 1) site(xA, _p);
      else if (u < 1.25) site(xA + (xP - xA) * ease((u - 1) / 0.25), _p);
      else if (u < 2) site(xP, _p);
      else if (u < 2.25) site(xP + (xE - xP) * ease((u - 2) / 0.25), _p);
      else if (u < 2.4) site(xE, _p);
      else {
        const a = Math.pow(clamp01((u - 2.4) / 0.6), 1.6);
        site(xE, _p2);
        _p.lerpVectors(_p2, LAYOUT.trnaOut, a);
        _p.y += Math.sin(a * Math.PI) * 0.8;
        scale = 1 - smooth(2.85, 3.0, u);
        tumble = a;
      }
      const jit = (1 - tumble) * 0.015 + tumble * 0.05;
      _p.x += Math.sin(t * 1.3 + i * 4) * jit * B;
      _p.y += Math.sin(t * 1.1 + i * 7) * jit * B;
      _q.identity().slerp(this.trnaTumble[i], tumble * 0.9);
      _q.multiply(_q2.setFromEuler(_e.set(Math.sin(t * 0.9 + i) * 0.03 * B, Math.sin(t * 0.7 + i) * 0.04 * B, 0)));
      _s.setScalar(Math.max(scale, 1e-4));
      _m.compose(_p, _q, _s);
      this.trna.setMatrixAt(i, _m);

      // Amino acid carried on the acceptor end until the peptide bond forms (u 0.72..0.9).
      const aaScale = u < 0.72 ? scale : u < 0.9 ? 1 - smooth(0.72, 0.9, u) : 0;
      _p2.copy(TRNA_TIP).add(_p.set(-0.08, 0.06, -0.1)).applyMatrix4(_m);
      _q.setFromEuler(_e.set(t * 0.3 + i, i, 0));
      this.peptide.setMatrixAt(PEP_COUNT + i, _m.compose(_p2, _q, _s.setScalar(Math.max(aaScale * 0.95, 1e-4))));
      this.peptide.setColorAt(PEP_COUNT + i, _c.set(p.aa[aaClassAt(START_CODON + kArr + 1)]));
    }
    this.trna.instanceMatrix.needsUpdate = true;

    // --- Nascent chain: grows by one residue per cycle, extruded along the exit path.
    const pc = cyc - 0.72;
    const mCyc = Math.floor(pc);
    const e = smooth(0, 0.18, pc - mCyc);
    const newest = START_CODON + mCyc + 1;
    for (let j = 0; j < PEP_COUNT; j++) {
      const s = (j + e) * AA_STEP;
      const res = newest - j;
      let sc = j === 0 ? e : 1;
      if (res < 0) sc = 0;
      sc *= 1 - smooth(PEP_LEN - 0.9, PEP_LEN - 0.1, s);
      PEP_PATH.getPointAt(Math.min(s / PEP_LEN, 1), _p);
      const w = smooth(2.2, 5, s) * 0.12 * B;
      _p.x += Math.sin(t * 0.9 + j * 1.3) * w;
      _p.y += Math.sin(t * 0.7 + j * 2.1) * w;
      _p.z += Math.sin(t * 0.8 + j * 0.7) * w;
      _q.setFromEuler(_e.set(j * 1.7, j * 0.9 + t * 0.1 * B, 0));
      this.peptide.setMatrixAt(j, _m.compose(_p, _q, _s.setScalar(Math.max(sc, 1e-4))));
      this.peptide.setColorAt(j, _c.set(p.aa[aaClassAt(res)]));
    }
    this.peptide.instanceMatrix.needsUpdate = this.peptide.instanceColor.needsUpdate = true;

    // --- Crowd and particles: slow brownian drift + tumbling.
    for (const { mesh, items } of this.crowd) {
      items.forEach((it, i) => {
        const a = it.amp * B, ph = it.phase;
        _p.set(it.pos.x + Math.sin(t * 0.21 + ph) * a, it.pos.y + Math.sin(t * 0.17 + ph * 1.3) * a, it.pos.z + Math.sin(t * 0.13 + ph * 0.7) * a);
        _q.setFromAxisAngle(it.axis, t * it.spin * B).multiply(it.rot0);
        mesh.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(it.scale)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.particleItems.forEach((it, i) => {
      const a = it.amp * B, ph = it.phase;
      _p.set(it.pos.x + Math.sin(t * 0.31 + ph) * a, it.pos.y + Math.sin(t * 0.27 + ph * 1.7) * a + Math.sin(t * 0.05 + ph) * 0.3 * B, it.pos.z + Math.sin(t * 0.23 + ph * 0.3) * a);
      this.particles.setMatrixAt(i, _m.compose(_p, _q.identity(), _s.setScalar(it.scale)));
    });
    this.particles.instanceMatrix.needsUpdate = true;
  }
}

