// Formes procédurales du style « gelée » (portées de art-directions/js/geometry.js).
// Bosselées et organiques : jamais de sphère lisse pour une macromolécule (§3.1).
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng.js';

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
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g);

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
      n += bm.amp * (bm.billow ? Math.abs(v) * 2 - 0.6 : v);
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
  let g = new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g);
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
