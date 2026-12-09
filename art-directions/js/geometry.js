// Procedural molecular geometry (no external models).
// Everything is built once and cached: styles only swap materials.
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Small deterministic PRNG (mulberry32) so every style shows the exact same scene.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Organic "lumpy" blob: an icosphere displaced radially by an ellipsoid,
 * gaussian lobes and layered simplex noise (billowed noise reads as clustered atoms).
 */
export function blobGeometry({
  detail = 8, radii = [1, 1, 1], lobes = [], bumps = [], squash = null, seed = 1,
}) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g);

  const noise = new SimplexNoise({ random: rng(seed) });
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

// tRNA: L-shaped bumpy tube (anticodon loop at the origin, acceptor end toward the PTC).
export const TRNA_TIP = new THREE.Vector3(-0.8, 1.32, 0.12); // local acceptor (CCA) end

export function trnaGeometry(seed = 7) {
  const pts = [
    [0, -0.06, 0], [0.0, 0.32, 0.02], [0.03, 0.7, 0.0], [0.0, 1.04, -0.02],
    [-0.28, 1.16, 0.06], [-0.55, 1.25, 0.1], [-0.8, 1.32, 0.12],
  ].map((v) => new THREE.Vector3(...v));
  const path = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const tub = 110, rad = 18;
  let g = new THREE.TubeGeometry(path, tub, 1, rad, false);

  const noise = new SimplexNoise({ random: rng(seed) });
  const profile = (t) => {
    let r = 0.12;
    r += 0.1 * Math.exp(-(((t - 0.06) / 0.07) ** 2)); // anticodon loop knob
    r += 0.12 * Math.exp(-(((t - 0.5) / 0.1) ** 2)); // elbow (D and T loops)
    r -= 0.03 * smooth(0.62, 1, t); // thinner acceptor stem
    const cap = Math.sqrt(smooth(0, 0.045, t)) * Math.sqrt(smooth(1, 0.96, t));
    return r * cap;
  };
  const centers = [];
  for (let j = 0; j <= tub; j++) centers.push(path.getPointAt(j / tub));

  const p = g.attributes.position;
  const v = new THREE.Vector3(), dir = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / (rad + 1));
    const t = j / tub;
    const c = centers[j];
    v.fromBufferAttribute(p, i);
    dir.subVectors(v, c).normalize();
    const n1 = noise.noise3d(v.x * 3.2, v.y * 3.2, v.z * 3.2);
    const n2 = Math.abs(noise.noise3d(v.x * 8 + 5, v.y * 8, v.z * 8 - 3));
    const r = profile(t) * (1 + 0.2 * n1 + 0.22 * (n2 - 0.3));
    p.setXYZ(i, c.x + dir.x * r, c.y + dir.y * r, c.z + dir.z * r);
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

let cache = null;

/** All shared geometries, built once. */
export function getGeometries() {
  if (cache) return cache;
  cache = {
    // Large subunit: crown with central protuberance, L1 stalk, P stalk; flat interface below.
    riboLarge: blobGeometry({
      detail: 54, radii: [2.45, 1.7, 2.0], seed: 11,
      squash: { below: 0.55 },
      lobes: [
        { dir: [0.05, 1, 0.1], amp: 0.55, width: 0.07 },
        { dir: [-1, 0.35, 0.3], amp: 0.6, width: 0.045 },
        { dir: [1, 0.25, 0.25], amp: 0.45, width: 0.035 },
        { dir: [0.2, 0.3, -1], amp: 0.25, width: 0.3 },
      ],
      bumps: [
        { freq: 1.6, amp: 0.09 },
        { freq: 4.2, amp: 0.05 },
        { freq: 9, amp: 0.035, billow: true },
      ],
    }),
    // Small subunit: head, body, platform, spur; flattened toward the large subunit.
    riboSmall: blobGeometry({
      detail: 44, radii: [2.15, 1.15, 1.5], seed: 23,
      squash: { above: 0.6 },
      lobes: [
        { dir: [-0.85, 0.3, 0.15], amp: 0.45, width: 0.1 },
        { dir: [0.65, 0.2, -0.6], amp: 0.3, width: 0.09 },
        { dir: [0.2, -1, 0.3], amp: 0.28, width: 0.045 },
        { dir: [-0.7, 0.55, 0.7], amp: 0.22, width: 0.04 },
      ],
      bumps: [
        { freq: 1.8, amp: 0.1 },
        { freq: 4.6, amp: 0.05 },
        { freq: 10, amp: 0.035, billow: true },
      ],
    }),
    trna: trnaGeometry(7),
    nucleotide: blobGeometry({
      detail: 3, radii: [0.1, 0.15, 0.1], seed: 3,
      bumps: [{ freq: 3, amp: 0.12 }],
    }).translate(0, 0.03, 0),
    aminoAcid: blobGeometry({
      detail: 4, radii: [0.16, 0.15, 0.15], seed: 5,
      bumps: [{ freq: 2.5, amp: 0.14 }, { freq: 6, amp: 0.06, billow: true }],
    }),
    // Background crowd: four kinds of cytoplasmic proteins.
    bgGlobular: blobGeometry({
      detail: 10, radii: [1, 0.85, 0.9], seed: 31,
      lobes: [{ dir: [1, 1, 0], amp: 0.25, width: 0.15 }, { dir: [-1, 0, 1], amp: 0.2, width: 0.12 }],
      bumps: [{ freq: 2.2, amp: 0.1 }, { freq: 6, amp: 0.07, billow: true }],
    }),
    bgDimer: blobGeometry({
      detail: 10, radii: [1.35, 0.62, 0.7], seed: 37,
      lobes: [{ dir: [1, 0, 0], amp: 0.35, width: 0.15 }, { dir: [-1, 0, 0], amp: 0.35, width: 0.15 }],
      bumps: [{ freq: 2.5, amp: 0.1 }, { freq: 7, amp: 0.06, billow: true }],
    }),
    bgRod: blobGeometry({
      detail: 9, radii: [0.36, 1.9, 0.36], seed: 41,
      bumps: [{ freq: 3.5, amp: 0.12 }, { freq: 8, amp: 0.08, billow: true }],
    }),
    bgSmall: blobGeometry({
      detail: 6, radii: [0.45, 0.42, 0.4], seed: 43,
      bumps: [{ freq: 3, amp: 0.15 }],
    }),
    particle: new THREE.IcosahedronGeometry(1, 1),
  };
  return cache;
}
