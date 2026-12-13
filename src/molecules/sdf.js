/**
 * Formes par champ de distance signée (SDF) et maillage par « surface nets ».
 *
 * Sert aux silhouettes que les déformations d'icosphère de src/style/shapes.js ne savent pas faire :
 * pince de la Pol II, tunnel du ribosome, ARNt en L, bâtonnet coudé de la SRP, cavités des enzymes.
 * Une forme est une fonction f(x, y, z) → distance signée (négative à l'intérieur), composée de
 * primitives (sphère, ellipsoïde, capsule à rayons variables, tore) par union lisse et soustraction.
 * Le relief bosselé (§3.1 : jamais de surface lisse pour une macromolécule) est ajouté après le
 * maillage, par déplacement le long des normales (bruit simplex à graine fixe).
 *
 *   meshSdf(f, { bounds: [[x0,y0,z0],[x1,y1,z1]], cell, bumps, seed })  → THREE.BufferGeometry indexée
 *   primitives : sphere, ellipsoid, capsule, chain, torus, box
 *   opérations : union, smoothUnion(k, ...), subtract(a, b, k), intersect, translate
 */
import * as THREE from 'three';
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js';
import { createRng } from '../core/rng.js';

const sqrt = Math.sqrt;

export const sphere = ([cx, cy, cz], r) => (x, y, z) => {
  const dx = x - cx, dy = y - cy, dz = z - cz;
  return sqrt(dx * dx + dy * dy + dz * dz) - r;
};

/** Ellipsoïde (distance approchée, Quilez). */
export const ellipsoid = ([cx, cy, cz], [a, b, c]) => (x, y, z) => {
  const px = (x - cx) / a, py = (y - cy) / b, pz = (z - cz) / c;
  const k0 = sqrt(px * px + py * py + pz * pz);
  const k1 = sqrt((px / a) ** 2 + (py / b) ** 2 + (pz / c) ** 2);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(a, b, c);
};

/** Capsule de a à b, rayon ra en a et rb en b (cône arrondi approché). */
export const capsule = (a, b, ra, rb = ra) => {
  const [ax, ay, az] = a;
  const bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az;
  const bb = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az;
    const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / bb));
    const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
    return sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
  };
};

/** Chaîne de capsules le long d'une polyligne ; radii : un rayon par point (ou un nombre). */
export const chain = (points, radii, k = 0.05) => {
  const r = (i) => (Array.isArray(radii) ? radii[i] : radii);
  const parts = [];
  for (let i = 0; i + 1 < points.length; i++) parts.push(capsule(points[i], points[i + 1], r(i), r(i + 1)));
  return smoothUnion(k, ...parts);
};

/** Tore de centre c, grand rayon R, petit rayon r, axe 'x' | 'y' | 'z'. */
export const torus = ([cx, cy, cz], R, r, axis = 'y') => (x, y, z) => {
  let a = x - cx, b = y - cy, c = z - cz;
  if (axis === 'x') [a, b] = [b, a];
  else if (axis === 'z') [b, c] = [c, b];
  // a, c : plan du tore ; b : axe
  const q = sqrt(a * a + c * c) - R;
  return sqrt(q * q + b * b) - r;
};

/** Boîte arrondie de centre c, demi-côtés h, arrondi round. */
export const box = ([cx, cy, cz], [hx, hy, hz], round = 0) => (x, y, z) => {
  const qx = Math.abs(x - cx) - hx + round, qy = Math.abs(y - cy) - hy + round, qz = Math.abs(z - cz) - hz + round;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - round;
};

export const translate = (f, [tx, ty, tz]) => (x, y, z) => f(x - tx, y - ty, z - tz);

export const union = (...fs) => (x, y, z) => {
  let d = Infinity;
  for (const f of fs) d = Math.min(d, f(x, y, z));
  return d;
};

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/** Union lisse (rayon de raccord k). */
export const smoothUnion = (k, ...fs) => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) d = k > 0 ? smin(d, fs[i](x, y, z), k) : Math.min(d, fs[i](x, y, z));
  return d;
};

/** a privé de b, raccord lisse k. */
export const subtract = (a, b, k = 0) => (x, y, z) => {
  const da = a(x, y, z), db = -b(x, y, z);
  if (k <= 0) return Math.max(da, db);
  return -smin(-da, -db, k);
};

export const intersect = (a, b) => (x, y, z) => Math.max(a(x, y, z), b(x, y, z));

/**
 * Maille la surface f = 0 par surface nets (un sommet par cellule traversée, un quadrilatère par arête).
 * @param {Function} f       distance signée
 * @param {object} o
 * @param {number[][]} o.bounds  [[xmin, ymin, zmin], [xmax, ymax, zmax]] (une marge est ajoutée)
 * @param {number} [o.cell]      taille de cellule (unités) ; sinon déduite de o.res (cellules sur le plus grand axe)
 * @param {number} [o.res=56]
 * @param {Array<{freq:number, amp:number, billow?:boolean}>} [o.bumps]  relief : amp en unités de scène
 * @param {number} [o.seed=1]
 * @param {number} [o.normalSoft=1]  part du relief prise par les normales (< 1 : ombrage adouci, silhouette inchangée ;
 *   grandes coques : pas de « papier froissé » strié de reflets)
 */
export function meshSdf(f, o = {}) {
  const it = meshSdfSteps(f, o);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

/**
 * Même maillage que meshSdf, en étapes (générateur : une tranche de la grille par étape, puis le maillage) :
 * pour le construire à l'avance par tranches de quelques ms (prepare des chapitres). Renvoie la géométrie.
 */
export function* meshSdfSteps(f, { bounds, cell, res = 56, bumps = [], seed = 1, normalSoft = 1 } = {}) {
  const [lo, hi] = bounds;
  const ext = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const h = cell ?? Math.max(...ext) / res;
  const min = lo.map((v) => v - 2 * h);
  const n = ext.map((e) => Math.ceil(e / h) + 5);
  const [nx, ny, nz] = n;
  const sxy = nx * ny;
  const val = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) {
    const z = min[2] + k * h;
    for (let j = 0; j < ny; j++) {
      const y = min[1] + j * h;
      for (let i = 0; i < nx; i++) val[i + j * nx + k * sxy] = f(min[0] + i * h, y, z);
    }
    yield;
  }

  // Sommets : un par cellule traversée par la surface, à la moyenne des points de passage sur ses arêtes.
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const vid = new Int32Array(cx * cy * cz).fill(-1);
  const pos = [];
  const corner = new Float32Array(8);
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const OFF = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  for (let k = 0; k < cz; k++) {
    for (let j = 0; j < cy; j++) {
      for (let i = 0; i < cx; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const o = OFF[c];
          const v = val[(i + o[0]) + (j + o[1]) * nx + (k + o[2]) * sxy];
          corner[c] = v;
          if (v < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, cnt = 0;
        for (const [a, b] of EDGES) {
          const va = corner[a], vb = corner[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          const oa = OFF[a], ob = OFF[b];
          sx += oa[0] + (ob[0] - oa[0]) * t;
          sy += oa[1] + (ob[1] - oa[1]) * t;
          sz += oa[2] + (ob[2] - oa[2]) * t;
          cnt++;
        }
        vid[i + j * cx + k * cx * cy] = pos.length / 3;
        pos.push(min[0] + (i + sx / cnt) * h, min[1] + (j + sy / cnt) * h, min[2] + (k + sz / cnt) * h);
      }
    }
    if (k % 8 === 7) yield;
  }

  yield;
  // Faces : un quadrilatère autour de chaque arête de grille qui change de signe.
  const index = [];
  const cell3 = (i, j, k) => vid[i + j * cx + k * cx * cy];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const v0 = val[i + j * nx + k * sxy];
        const in0 = v0 < 0;
        // arête x : cellules (i, j-1..j, k-1..k), plan (y, z)
        if (i < cx && j > 0 && k > 0 && j < cy && k < cz) {
          const in1 = val[i + 1 + j * nx + k * sxy] < 0;
          if (in0 !== in1) quad(cell3(i, j - 1, k - 1), cell3(i, j, k - 1), cell3(i, j, k), cell3(i, j - 1, k), !in0);
        }
        // arête y : plan (z, x)
        if (j < cy && i > 0 && k > 0 && i < cx && k < cz) {
          const in1 = val[i + (j + 1) * nx + k * sxy] < 0;
          if (in0 !== in1) quad(cell3(i - 1, j, k - 1), cell3(i - 1, j, k), cell3(i, j, k), cell3(i, j, k - 1), !in0);
        }
        // arête z : plan (x, y)
        if (k < cz && i > 0 && j > 0 && i < cx && j < cy) {
          const in1 = val[i + j * nx + (k + 1) * sxy] < 0;
          if (in0 !== in1) quad(cell3(i - 1, j - 1, k), cell3(i, j - 1, k), cell3(i, j, k), cell3(i - 1, j, k), !in0);
        }
      }
    }
  }

  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  yield* sdfReliefSteps(g, f, h, bumps, seed, normalSoft);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

/** Déplacement du relief bosselé au point (x, y, z) : même bruit que bumpify (graine fixe). */
function reliefField(bumps, seed) {
  if (!bumps.length) return () => 0;
  const noise = new SimplexNoise({ random: createRng(seed).next });
  return (x, y, z) => {
    let d = 0;
    for (let k = 0; k < bumps.length; k++) {
      const b = bumps[k], o = k * 17.31;
      const v = noise.noise3d(x * b.freq + o, y * b.freq - o, z * b.freq + 2 * o);
      d += b.amp * (b.billow ? Math.abs(v) * 2 - 0.6 : v);
    }
    return d;
  };
}

/**
 * Relief et normales tirés du champ : chaque sommet est déplacé le long du gradient de la SDF, et sa normale
 * est le gradient du champ bosselé f − relief (différences centrées), pas la moyenne des facettes : pas
 * d'arête vive ni de hachures sur les maillages de surface nets.
 */
function sdfRelief(g, f, h, bumps, seed) {
  const it = sdfReliefSteps(g, f, h, bumps, seed);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

function* sdfReliefSteps(g, f, h, bumps, seed, normalSoft = 1) {
  const relief = reliefField(bumps, seed);
  // normales : champ au relief atténué (normalSoft) ; les sommets prennent le relief entier
  const F = (x, y, z) => f(x, y, z) - normalSoft * relief(x, y, z);
  const p = g.attributes.position;
  const nrm = new Float32Array(p.count * 3);
  const e = h * 0.5;
  const grad = (fn, x, y, z, out) => {
    out[0] = fn(x + e, y, z) - fn(x - e, y, z);
    out[1] = fn(x, y + e, z) - fn(x, y - e, z);
    out[2] = fn(x, y, z + e) - fn(x, y, z - e);
    const l = Math.hypot(out[0], out[1], out[2]) || 1;
    out[0] /= l; out[1] /= l; out[2] /= l;
    return out;
  };
  const n0 = [0, 0, 0], n1 = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    grad(F, x, y, z, n1);
    nrm.set(n1, i * 3);
    if (bumps.length) {
      grad(f, x, y, z, n0);
      const d = relief(x, y, z);
      p.setXYZ(i, x + n0[0] * d, y + n0[1] * d, z + n0[2] * d);
    }
    if (i % 400 === 399) yield;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return g;
}

/**
 * Relief bosselé : déplace chaque sommet le long de sa normale (bruit simplex, graine fixe).
 * @param {THREE.BufferGeometry} g  géométrie indexée avec normales
 */
export function bumpify(g, { bumps, seed = 1 }) {
  const noise = new SimplexNoise({ random: createRng(seed).next });
  const p = g.attributes.position, nrm = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let d = 0;
    bumps.forEach((b, k) => {
      const o = k * 17.31;
      const v = noise.noise3d(x * b.freq + o, y * b.freq - o, z * b.freq + 2 * o);
      d += b.amp * (b.billow ? Math.abs(v) * 2 - 0.6 : v);
    });
    p.setXYZ(i, x + nrm.getX(i) * d, y + nrm.getY(i) * d, z + nrm.getZ(i) * d);
  }
  g.computeVertexNormals();
  return g;
}
