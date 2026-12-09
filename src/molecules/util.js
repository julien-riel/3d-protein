/**
 * Outils communs aux constructeurs de molécules (sans état d'une image à l'autre).
 *
 *   Path                       chemin paramétré par l'abscisse curviligne s (unités), prolongé en ligne droite
 *   straightPath(o, dir, len)  chemin rectiligne
 *   wavyPath({ length, … })    chemin doucement ondulé, déterministe (graine)
 *   frameAt(path, s, up, out)  repère {p, t, n, b} : tangente, normale (vers `up`), binormale
 *   sharedGeometry(key, build) géométrie partagée avec compteur de références ; releaseGeometry(geo)
 *   disposeObject(root)        libère géométries (sauf partagées : relâchées) et matériaux d'un sous-arbre
 *   setInstance(mesh, i, p, q, s)   écrit la matrice d'une instance
 *   hideInstance(mesh, i)      instance d'échelle nulle
 *   bodyDrift(state, seed, out)     agitation brownienne d'un acteur (§5.1), fonction pure du temps
 *   beadGeometry(o)            perle bosselée (nucléotide, acide aminé)
 */
import * as THREE from 'three';
import { blobGeometry } from '../style/shapes.js';
import { drift3, noise1, hash32 } from '../core/rng.js';
import { bumpify } from './sdf.js';

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _s = new THREE.Vector3();
const _q0 = new THREE.Quaternion();
const ZERO = new THREE.Vector3(0, 0, 0);

/**
 * Chemin paramétré par l'abscisse curviligne. Accepte une THREE.Curve, une liste de points
 * (Catmull-Rom centripète) ou une fonction (s, out) → out. Hors de [0, longueur], le chemin
 * continue en ligne droite dans la direction de la tangente d'extrémité.
 */
export class Path {
  constructor(src) {
    if (src instanceof Path) return src;
    if (typeof src === 'function') { this.fn = src; this.length = Infinity; return; }
    const curve = Array.isArray(src)
      ? new THREE.CatmullRomCurve3(src.map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p))), false, 'centripetal')
      : src;
    this.curve = curve;
    this.length = curve.getLength();
    this._t0 = curve.getTangentAt(0).normalize();
    this._t1 = curve.getTangentAt(1).normalize();
    this._p0 = curve.getPointAt(0);
    this._p1 = curve.getPointAt(1);
  }

  /** Point à l'abscisse s. */
  point(s, out = new THREE.Vector3()) {
    if (this.fn) return this.fn(s, out);
    if (s <= 0) return out.copy(this._p0).addScaledVector(this._t0, s);
    if (s >= this.length) return out.copy(this._p1).addScaledVector(this._t1, s - this.length);
    return this.curve.getPointAt(s / this.length, out);
  }

  /** Tangente unitaire à l'abscisse s. */
  tangent(s, out = new THREE.Vector3()) {
    if (this.fn) {
      const e = 1e-3;
      this.fn(s + e, out);
      const a = this.fn(s - e, _v.clone());
      return out.sub(a).normalize();
    }
    if (s <= 0) return out.copy(this._t0);
    if (s >= this.length) return out.copy(this._t1);
    return this.curve.getTangentAt(s / this.length, out).normalize();
  }
}

/** Chemin rectiligne de `origin` dans la direction `dir`. */
export function straightPath(origin = [0, 0, 0], dir = [1, 0, 0], length = 10) {
  const o = new THREE.Vector3(...origin);
  const d = new THREE.Vector3(...dir).normalize();
  return new Path(new THREE.LineCurve3(o.clone(), o.clone().addScaledVector(d, length)));
}

/**
 * Chemin doucement ondulé le long de x, centré sur l'origine (déterministe).
 * @param {object} o  length, amplitude, wavelength, seed, depth (ondulation en z)
 */
export function wavyPath({ length = 20, amplitude = 0.3, wavelength = 6, depth = 0.5, seed = 1 } = {}) {
  const n = Math.max(4, Math.ceil(length / (wavelength / 4)));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = -length / 2 + (i / n) * length;
    const u = x / wavelength;
    pts.push(new THREE.Vector3(x, amplitude * noise1(u, seed) * 1.6, depth * amplitude * noise1(u + 31.7, seed ^ 0x9e37) * 1.6));
  }
  return new Path(pts);
}

/**
 * Chemin en lacets (aller-retour sur `rows` rangées horizontales reliées par des demi-tours), centré sur
 * l'origine (déterministe) : une longue chaîne tient dans un cadre compact.
 * @param {object} o  length, rows, gap (écart entre rangées), depth (ondulation en z), seed
 */
export function serpentinePath({ length = 20, rows = 3, gap = 2, depth = 0.4, seed = 1 } = {}) {
  const r = gap / 2;
  const row = Math.max(gap, (length - (rows - 1) * Math.PI * r) / rows);
  const pts = [];
  const step = gap / 4;
  const y0 = ((rows - 1) * gap) / 2;
  for (let k = 0; k < rows; k++) {
    const dir = k % 2 ? -1 : 1, y = y0 - k * gap;
    const n = Math.ceil(row / step);
    for (let i = 0; i <= n; i++) {
      const x = dir * (-row / 2 + (i / n) * row);
      pts.push(new THREE.Vector3(x, y + 0.15 * gap * noise1(x / 3 + k * 7.1, seed), depth * noise1(x / 4 + k * 3.3, seed ^ 0x5bd1)));
    }
    if (k < rows - 1) { // demi-tour vers la rangée suivante
      for (let j = 1; j < 6; j++) {
        const a = (j / 6) * Math.PI;
        pts.push(new THREE.Vector3(dir * (row / 2 + r * Math.sin(a)), y - r + r * Math.cos(a), 0));
      }
    }
  }
  return new Path(pts);
}

/**
 * Repère le long d'un chemin : t tangente, n normale (projection de `up`), b = t × n.
 * Fonction pure de s : pas de transport parallèle accumulé.
 */
export function frameAt(path, s, up, out) {
  path.point(s, out.p);
  path.tangent(s, out.t);
  out.n.copy(up).addScaledVector(out.t, -up.dot(out.t));
  if (out.n.lengthSq() < 1e-6) {
    out.n.set(Math.abs(out.t.z) < 0.9 ? 0 : 1, 0, Math.abs(out.t.z) < 0.9 ? 1 : 0);
    out.n.addScaledVector(out.t, -out.n.dot(out.t));
  }
  out.n.normalize();
  out.b.crossVectors(out.t, out.n);
  return out;
}

export const newFrame = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3() });

// ── Géométries partagées ──────────────────────────────────────────────────────────────────────
const cache = new Map(); // clé → { geo, refs }
const shared = new WeakMap(); // geo → clé

/** Géométrie construite une fois et partagée (les constructions sont déterministes). */
export function sharedGeometry(key, build) {
  let e = cache.get(key);
  pending.delete(key); // construction anticipée inachevée : on construit d'un coup
  if (!e) {
    e = { geo: build(), refs: 0 };
    cache.set(key, e);
    shared.set(e.geo, key);
  }
  e.refs++;
  return e.geo;
}

/**
 * Construit à l'avance, par tranches, une géométrie partagée : `makeSteps()` renvoie un générateur dont la valeur
 * finale est la géométrie (ex. meshSdfSteps). Avance d'au plus `budgetMs` ms ; vrai quand la géométrie est en
 * cache (sharedGeometry(key, …) la reprendra telle quelle). Aucun effet visible.
 */
const pending = new Map(); // clé → générateur en cours
export function prepareSharedGeometry(key, makeSteps, budgetMs = 3) {
  if (cache.has(key)) return true;
  let it = pending.get(key);
  if (!it) { it = makeSteps(); pending.set(key, it); }
  const t0 = performance.now();
  for (;;) {
    const r = it.next();
    if (r.done) {
      pending.delete(key);
      // refs 0 : libérée au premier releaseGeometry qui suit un usage, comme toute géométrie partagée
      cache.set(key, { geo: r.value, refs: 0 });
      shared.set(r.value, key);
      return true;
    }
    if (performance.now() - t0 > budgetMs) return false;
  }
}

/** Relâche une géométrie partagée (libérée quand plus personne ne l'utilise) ; libère sinon. */
export function releaseGeometry(geo) {
  const key = shared.get(geo);
  if (key === undefined) { geo.dispose(); return; }
  const e = cache.get(key);
  if (!e) return;
  e.refs--;
  if (e.refs <= 0) { cache.delete(key); shared.delete(geo); geo.dispose(); }
}

/** Libère les géométries et matériaux d'un sous-arbre et le détache de son parent. */
export function disposeObject(root) {
  const geos = new Set(), mats = new Set();
  root.traverse((o) => {
    if (o.geometry) geos.add(o.geometry);
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
    if (o.isInstancedMesh) o.dispose();
  });
  for (const g of geos) releaseGeometry(g);
  for (const m of mats) m.dispose();
  root.removeFromParent();
}

// ── Instances ─────────────────────────────────────────────────────────────────────────────────
export function setInstance(mesh, i, p, q = _q0, s = 1) {
  if (typeof s === 'number') _s.setScalar(s); else _s.copy(s);
  mesh.setMatrixAt(i, _m.compose(p, q, _s));
}

export function hideInstance(mesh, i) {
  mesh.setMatrixAt(i, _m.makeScale(0, 0, 0).setPosition(ZERO));
}

/**
 * Agitation brownienne d'un acteur (DIRECTION-ARTISTIQUE §5.1) : 0,015–0,02 unité, 0,1–0,2 Hz,
 * rotation ≤ 1°. Fonction pure de state.time ; state.motion = 0 la coupe (mouvement réduit).
 * @returns {{ p: THREE.Vector3, q: THREE.Quaternion }}
 */
export function bodyDrift(state, seed, out = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, amp = 0.018) {
  const time = state.time ?? 0;
  const motion = state.motion ?? 1;
  const d = drift3(time, seed, amp * motion, 0.15);
  out.p.set(d[0], d[1], d[2]);
  const r = drift3(time, hash32(seed, 77), 0.015 * motion, 0.12); // ≈ 0,9° au plus
  out.q.setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
  return out;
}

/** Perle bosselée pour nucléotides et acides aminés (relief léger : ne scintille pas, §3.1). */
export function beadGeometry({ radius = 1, elong = 1, seed = 3, detail = 3, rough = 0.1, billow = false } = {}) {
  return blobGeometry({
    detail, seed, radii: [radius, radius * elong, radius],
    bumps: [{ freq: 2.6, amp: rough }, ...(billow ? [{ freq: 6, amp: rough * 0.6, billow: true }] : [])],
  });
}

/** Perle de nucléotide partagée (ARN, anticodon) : allongée selon y. */
export function nucleotideGeometry() {
  return sharedGeometry('bead:nucleotide:v2', () => blobGeometry({ detail: 5, seed: 13, radii: [1, 1.45, 1], bumps: [{ freq: 2.2, amp: 0.06 }] }));
}

/** Perle d'acide aminé partagée, par forme : 'knobbly' (hydrophobe, mate), 'smooth' (polaire), 'long' (basique),
 *  'flat' (acide), 'sulfur' (cystéine, avec petite sphère de soufre en surface). */
export function aminoAcidGeometry(kind = 'knobbly') {
  return sharedGeometry(`bead:aa:${kind}:v2`, () => {
    if (kind === 'smooth') return blobGeometry({ detail: 5, seed: 6, radii: [1, 0.95, 1], bumps: [{ freq: 1.8, amp: 0.05 }] });
    if (kind === 'long') return blobGeometry({ detail: 5, seed: 7, radii: [0.88, 1.2, 0.88], lobes: [{ dir: [0, 1, 0], amp: 0.18, width: 0.15 }], bumps: [{ freq: 2.4, amp: 0.07 }] });
    if (kind === 'flat') return blobGeometry({ detail: 5, seed: 8, radii: [1.1, 0.78, 1.05], bumps: [{ freq: 2.4, amp: 0.07 }] });
    if (kind === 'sulfur') return blobGeometry({ detail: 5, seed: 9, radii: [0.95, 0.95, 0.95], lobes: [{ dir: [0.3, 1, 0.4], amp: 0.45, width: 0.05 }], bumps: [{ freq: 2.2, amp: 0.06 }] });
    // hydrophobe : bosselé (mat), mais silhouette ronde à 1:1
    return blobGeometry({ detail: 5, seed: 5, radii: [1, 1, 1], bumps: [{ freq: 2.5, amp: 0.08 }, { freq: 6, amp: 0.035, billow: true }] });
  });
}

/** Centre une géométrie sur l'origine et renvoie son étendue (Vector3). */
export function extentOf(object) {
  const b = new THREE.Box3().setFromObject(object, true);
  return b.getSize(new THREE.Vector3());
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth01 = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

/** Relief bosselé léger pour une géométrie de three (tube, tore) : amp en unités. */
export function bumpGrid(g, amp, seed = 1) {
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  return bumpify(g, { bumps: [{ freq: 1.4, amp }, { freq: 4, amp: amp * 0.5, billow: true }], seed });
}

// ── Tube continu déformable ───────────────────────────────────────────────────────────────────
/**
 * Tube lisse et bosselé passant par une suite de points, réécrit en place à chaque image (topologie fixe).
 *   const tube = new TubeStrip(maxPoints, { radial, sub, bump, seed });
 *   scene.add(style.mesh(tube.geometry, rôle));
 *   tube.update(points, count, radiusAt)   // radiusAt(u) → rayon, u ∈ [0, count − 1] (indice réel du point)
 * Interpolation Catmull-Rom (sub échantillons par intervalle), repère par transport parallèle
 * recalculé depuis le début à chaque appel (fonction pure des points). Les bouts sont arrondis ;
 * les anneaux au-delà de `count` sont repliés sur le dernier point.
 */
export class TubeStrip {
  constructor(maxPoints, { radial = 8, sub = 3, bump = 0.12, seed = 1 } = {}) {
    this.max = Math.max(2, maxPoints);
    this.radial = radial;
    this.sub = sub;
    this.rings = (this.max - 1) * sub + 1;
    const nv = this.rings * radial;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(nv * 3);
    this.nrm = new Float32Array(nv * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let r = 0; r < this.rings - 1; r++) {
      for (let k = 0; k < radial; k++) {
        const a = r * radial + k, b = r * radial + ((k + 1) % radial), c = a + radial, d = b + radial;
        idx.push(a, b, c, b, d, c); // faces vers l'extérieur, en accord avec les normales
      }
    }
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); // déformable : pas de rejet
    this.geometry = g;
    // relief fixe par sommet (bosses douces, déterministes)
    this.bumpK = new Float32Array(nv);
    for (let r = 0; r < this.rings; r++) {
      for (let k = 0; k < radial; k++) {
        const u = r / sub;
        this.bumpK[r * radial + k] = 1 + bump * (0.65 * noise1(u * 0.9 + k * 2.17, seed) + 0.35 * noise1(u * 2.3 + k * 5.1, seed ^ 0x51ed));
      }
    }
    this._c = [];
    this._t = [];
    for (let r = 0; r < this.rings; r++) { this._c.push(new THREE.Vector3()); this._t.push(new THREE.Vector3()); }
  }

  update(points, count = points.length, radiusAt = () => 0.1) {
    const n = Math.max(0, Math.min(count, this.max, points.length));
    const { sub, radial, rings, pos, nrm, bumpK } = this;
    const C = this._c, T = this._t;
    const used = n >= 2 ? (n - 1) * sub + 1 : n;
    const P = (i) => points[Math.max(0, Math.min(n - 1, i))];
    for (let r = 0; r < used; r++) {
      const i = Math.min(n - 2, Math.floor(r / sub));
      const t = n >= 2 ? r / sub - i : 0;
      if (n < 2) { C[r].copy(P(0)); continue; }
      const p0 = i > 0 ? P(i - 1) : _v.copy(P(0)).multiplyScalar(2).sub(P(1)).clone();
      const p1 = P(i), p2 = P(i + 1);
      const p3 = i + 2 < n ? P(i + 2) : P(i + 1).clone().multiplyScalar(2).sub(P(i));
      const t2 = t * t, t3 = t2 * t;
      C[r].set(0, 0, 0)
        .addScaledVector(p0, -0.5 * t3 + t2 - 0.5 * t)
        .addScaledVector(p1, 1.5 * t3 - 2.5 * t2 + 1)
        .addScaledVector(p2, -1.5 * t3 + 2 * t2 + 0.5 * t)
        .addScaledVector(p3, 0.5 * t3 - 0.5 * t2);
    }
    for (let r = 0; r < used; r++) {
      const a = C[Math.max(0, r - 1)], b = C[Math.min(used - 1, r + 1)];
      T[r].subVectors(b, a);
      if (T[r].lengthSq() < 1e-12) T[r].copy(r > 0 ? T[r - 1] : _tx);
      T[r].normalize();
    }
    // transport parallèle depuis une normale de départ fixe
    const N = _n.copy(Math.abs(T[0]?.y ?? 0) < 0.9 ? _ty : _tx);
    if (used) N.addScaledVector(T[0], -N.dot(T[0])).normalize();
    const B = _b;
    const lastU = Math.max(0, n - 1);
    for (let r = 0; r < rings; r++) {
      const rr = Math.min(r, Math.max(0, used - 1));
      if (r > 0 && r < used) {
        // ramener N dans le plan normal à la nouvelle tangente
        N.addScaledVector(T[r], -N.dot(T[r]));
        if (N.lengthSq() < 1e-10) N.copy(Math.abs(T[r].y) < 0.9 ? _ty : _tx).addScaledVector(T[r], -T[r].dot(Math.abs(T[r].y) < 0.9 ? _ty : _tx));
        N.normalize();
      }
      const u = used ? rr / sub : 0;
      let rad = r < used ? radiusAt(u) : 0;
      // bouts arrondis
      const e0 = u * sub, e1 = (lastU - u) * sub;
      if (e0 < 1.5) rad *= Math.sqrt(Math.max(0, e0 / 1.5)) * 0.6 + 0.4 * (e0 > 0 ? 1 : 0);
      if (e1 < 1.5) rad *= Math.sqrt(Math.max(0, e1 / 1.5)) * 0.6 + 0.4 * (e1 > 0 ? 1 : 0);
      if (r >= used) rad = 0;
      B.crossVectors(T[rr] ?? _tx, N);
      const c = C[rr] ?? _zero;
      for (let k = 0; k < radial; k++) {
        const ang = (k / radial) * Math.PI * 2;
        const cx = Math.cos(ang), sx = Math.sin(ang);
        const nx = N.x * cx + B.x * sx, ny = N.y * cx + B.y * sx, nz = N.z * cx + B.z * sx;
        const j = (r * radial + k) * 3;
        const rk = rad * bumpK[r * radial + k];
        pos[j] = c.x + nx * rk; pos[j + 1] = c.y + ny * rk; pos[j + 2] = c.z + nz * rk;
        nrm[j] = nx; nrm[j + 1] = ny; nrm[j + 2] = nz;
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
    return this;
  }

  /** Centres interpolés du dernier appel (lecture seule). */
  center(r) { return this._c[r]; }
}
const _tx = new THREE.Vector3(1, 0, 0);
const _ty = new THREE.Vector3(0, 1, 0);
const _n = new THREE.Vector3();
const _b = new THREE.Vector3();
const _zero = new THREE.Vector3();
