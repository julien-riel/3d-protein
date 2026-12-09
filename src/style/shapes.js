// Formes procédurales du style « gelée » (portées de art-directions/js/geometry.js).
// Bosselées et organiques : jamais de sphère lisse pour une macromolécule (§3.1).
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng.js';

// Topologies soudées (mergeVertices est lent : ~50 ms pour une icosphère de détail 40) : calculées une
// fois par page puis copiées. Même ordre de sommets qu'un appel direct : résultat identique.
const topologies = new Map();
function unitTopology(key, make) {
  let t = topologies.get(key);
  if (!t) {
    let g = make();
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    g = mergeVertices(g);
    t = { position: g.attributes.position.array, index: g.index.array };
    g.dispose();
    topologies.set(key, t);
  }
  return t;
}
/** Calcule d'avance les topologies courantes (au chargement, avant la première image). */
export function warmShapes(details = [6, 9, 10, 18, 28, 40]) {
  for (const d of details) unitTopology(`ico:${d}`, () => new THREE.IcosahedronGeometry(1, d));
}
function fromTopology(t) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(t.position.slice(), 3));
  g.setIndex(new THREE.BufferAttribute(t.index.slice(), 1));
  return g;
}

/**
 * Masse bosselée : icosphère déformée par un ellipsoïde, des lobes gaussiens et du bruit simplex
 * (le bruit « billow » évoque des amas d'atomes).
 * @param {object} o
 * @param {number} [o.detail=8]   subdivision de l'icosphère
 * @param {number[]} [o.radii]    demi-axes de l'ellipsoïde
 * @param {Array<{dir:number[], amp:number, width:number}>} [o.lobes]
 * @param {Array<{freq:number, amp:number, billow?:boolean}>} [o.bumps]
 * @param {{below?:number, above?:number}} [o.squash]  aplatissement sous/au-dessus de y = 0
 * @param {number} [o.seed=1]
 */
export function blobGeometry({ detail = 8, radii = [1, 1, 1], lobes = [], bumps = [], squash = null, seed = 1 } = {}) {
  const g = fromTopology(unitTopology(`ico:${detail}`, () => new THREE.IcosahedronGeometry(1, detail)));

  const noise = new SimplexNoise({ random: createRng(seed).next });
  const lobeDirs = lobes.map((l) => ({ ...l, d: new THREE.Vector3(...l.dir).normalize() }));
  const p = g.attributes.position;
  const d = new THREE.Vector3();
  const [a, b, c] = radii;
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 1 / Math.sqrt((d.x / a) ** 2 + (d.y / b) ** 2 + (d.z / c) ** 2);
    for (const l of lobeDirs) r += l.amp * Math.exp((d.dot(l.d) - 1) / l.width);
    let n = 0;
    bumps.forEach((bm, k) => {
      const o = k * 17.31;
      const v = noise.noise3d(d.x * bm.freq + o, d.y * bm.freq - o, d.z * bm.freq + 2 * o);
      // « billow » : valeur absolue adoucie (sqrt(v² + 0,04)) : des bosses rondes, jamais de pli vif
      // (un pli d'une arête donne l'aspect de cellophane froissée une fois éclairé)
      n += bm.amp * (bm.billow ? Math.sqrt(v * v + 0.04) * 2 - 0.75 : v);
    });
    r *= 1 + n;
    let x = d.x * r, y = d.y * r, z = d.z * r;
    if (squash) {
      if (squash.below && y < 0) y *= squash.below;
      if (squash.above && y > 0) y *= squash.above;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/**
 * Voile de membrane : calotte sphérique légèrement ondulée, centrée sur -z (concave vers l'origine).
 * Deux voiles parallèles (offset) suggèrent la bicouche (§2.6).
 * @param {object} o  radius (courbure), width, height (angles en radians), offset (épaisseur), seed
 */
export function membraneGeometry({ radius = 30, width = 1.2, height = 0.8, offset = 0, seed = 3, segments = 64, ripple = 0.25 } = {}) {
  const g = new THREE.SphereGeometry(radius + offset, segments, Math.max(8, Math.round(segments * height / width)),
    Math.PI / 2 - width / 2, width, Math.PI / 2 - height / 2, height);
  // fondu des bords de la calotte (attribut edgeFade, 0 au bord -> 1 à l'intérieur) : jamais de bord droit
  // visible à l'écran (le matériau l'utilise s'il est présent)
  const uv = g.attributes.uv;
  const fade = new Float32Array(uv.count);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), w = uv.getY(i);
    fade[i] = ss(0, 0.18, Math.min(u, 1 - u)) * ss(0, 0.22, Math.min(w, 1 - w));
  }
  g.setAttribute('edgeFade', new THREE.BufferAttribute(fade, 1));
  g.deleteAttribute('uv');
  const noise = new SimplexNoise({ random: createRng(seed).next });
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise.noise3d(v.x * 0.08, v.y * 0.08, v.z * 0.08 + seed);
    v.multiplyScalar(1 + (n * ripple) / radius);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // la calotte de three est centrée sur +z ; on la retourne vers -z (fond de scène)
  g.rotateY(Math.PI);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/**
 * Anneau bosselé (pore, translocon) : tore déformé par du bruit, à symétrie d'ordre n suggérée.
 * relief (0 par défaut, 1 recommandé) ajoute des amas à l'échelle du tube : évite l'aspect « bonbon ».
 */
export function ringGeometry({ radius = 3, tube = 0.9, order = 8, seed = 5, radialSegments = 24, tubularSegments = 128, relief = 0 } = {}) {
  const g = fromTopology(unitTopology(`torus:${radius}:${tube}:${radialSegments}:${tubularSegments}`,
    () => new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments)));
  const noise = new SimplexNoise({ random: createRng(seed).next });
  const p = g.attributes.position;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ang = Math.atan2(v.y, v.x);
    c.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
    const dir = v.clone().sub(c);
    const lobe = 1 + 0.22 * Math.cos(ang * order);
    let n = 1 + 0.12 * noise.noise3d(v.x * 0.9, v.y * 0.9, v.z * 0.9) + 0.06 * Math.abs(noise.noise3d(v.x * 2.4, v.y * 2.4, v.z * 2.4));
    // relief (option) : amas « billow » à plus haute fréquence, à l'échelle du tube
    if (relief > 0) {
      const f = 3.2 / tube;
      n += relief * (0.09 * (Math.abs(noise.noise3d(v.x * f + 9, v.y * f, v.z * f)) * 2 - 0.6)
        + 0.05 * noise.noise3d(v.x * f * 2.1, v.y * f * 2.1 + 3, v.z * f * 2.1));
    }
    dir.multiplyScalar(lobe * n);
    p.setXYZ(i, c.x + dir.x, c.y + dir.y, c.z + dir.z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
