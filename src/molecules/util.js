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
  if (!e) {
    e = { geo: build(), refs: 0 };
    cache.set(key, e);
    shared.set(e.geo, key);
  }
  e.refs++;
  return e.geo;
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
  return sharedGeometry('bead:nucleotide', () => blobGeometry({ detail: 2, seed: 13, radii: [1, 1.45, 1], bumps: [{ freq: 2.2, amp: 0.1 }] }));
}

/** Perle d'acide aminé partagée, par forme : 'knobbly' (hydrophobe, mate), 'smooth' (polaire), 'long' (basique),
 *  'flat' (acide), 'sulfur' (cystéine, avec petite sphère de soufre en surface). */
export function aminoAcidGeometry(kind = 'knobbly') {
  return sharedGeometry(`bead:aa:${kind}`, () => {
    if (kind === 'smooth') return blobGeometry({ detail: 3, seed: 6, radii: [1, 0.95, 1], bumps: [{ freq: 1.8, amp: 0.05 }] });
    if (kind === 'long') return blobGeometry({ detail: 3, seed: 7, radii: [0.88, 1.2, 0.88], lobes: [{ dir: [0, 1, 0], amp: 0.18, width: 0.15 }], bumps: [{ freq: 2.4, amp: 0.07 }] });
    if (kind === 'flat') return blobGeometry({ detail: 3, seed: 8, radii: [1.1, 0.78, 1.05], bumps: [{ freq: 2.4, amp: 0.07 }] });
    if (kind === 'sulfur') return blobGeometry({ detail: 3, seed: 9, radii: [0.95, 0.95, 0.95], lobes: [{ dir: [0.3, 1, 0.4], amp: 0.45, width: 0.05 }], bumps: [{ freq: 2.2, amp: 0.06 }] });
    return blobGeometry({ detail: 3, seed: 5, radii: [1, 1, 1], bumps: [{ freq: 2.5, amp: 0.13 }, { freq: 6, amp: 0.08, billow: true }] });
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
