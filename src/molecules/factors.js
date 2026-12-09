/**
 * Facteurs et enzymes : formes simples, distinguables par la SILHOUETTE (pas seulement la couleur).
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createFactor(style, kind, { seed, emphasis }) → {
 *     group, mesh, kind, update(state), anchors (repère local : { nom: Vector3 }), anchor(nom, state?, out),
 *     pickKey, pickables, dispose()
 *   }
 *   state = { time, motion, visible = 1 (apparition 0..1, échelle) }
 *   FACTOR_KINDS : liste des types ; FACTOR_INFO[kind] = { role (rôle logique), pickKey, anchors }
 *
 * Types (formes stylisées ; le dossier ne donne pas leurs tailles, SCALE_CHEATS « factorsStylized ») :
 *   capComplex         eIF4F sur la coiffe : eIF4E en « mitaine » (ancre capSite), long bâton eIF4G, haltère eIF4A
 *   initiationFactors  eIF3 et facteurs associés, regroupés (CONCEPTION §7.1 n° 8) : paume et cinq lobes
 *   eef1a              trois domaines en triangle, sillon qui prend le bras accepteur (ancre trnaGrip)
 *   erf1               trois globules (N, M, C) dans le gabarit d'un ARNt : N en bas (codon stop, origine),
 *                      M jusqu'au PTC (ancre ggq) ; protéine bosselée, jamais un tube lisse comme l'ARNt
 *   srp                bâtonnet coudé : domaine Alu (ancre alu) — ARN 7SL — SRP54 (ancre mDomain)
 *   sec61              tonneau d'hélices dans la membrane (membrane : y ∈ [−0,45 ; 0,45], cytosol +y),
 *                      canal central (ancres cytosolicMouth, lumenalMouth), porte latérale (lateralGate)
 *   signalPeptidase    hélices transmembranaires + tête catalytique côté lumière (ancre activeSite)
 *   pdi                U à quatre domaines a-b-b'-a' (ancres activeSiteA, activeSiteA2, cleft)
 *   pc13               domaine catalytique allongé avec sillon + domaine P en tonneau (ancre activeSite)
 *   cpe                globule rond creusé d'un entonnoir (ancre activeSite) + petit domaine aplati
 *   synthetase         aminoacyl-ARNt synthétase générique : pince en C le long de l'ARNt (ancres
 *                      trnaAnticodon, trnaCca, atpSite ; même repère que l'ARNt, voir trna.js)
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { SIZES, nm } from './scale.js';
import { meshSdf, ellipsoid, sphere, capsule, chain, smoothUnion, subtract, union } from './sdf.js';
import { sharedGeometry, disposeObject, bodyDrift, clamp01 } from './util.js';
import { roleMesh } from './roles.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SPAN = nm(SIZES.trnaAnticodonToAminoAcid.nm); // gabarit de l'ARNt (eRF1, synthétase)
const PROTEIN_BUMPS = [{ freq: 3.2, amp: 0.035 }, { freq: 7.5, amp: 0.025, billow: true }];

// Chaque forme : rôle logique, clé d'information, SDF, boîte englobante, ancres locales.
const SHAPES = {
  capComplex: {
    role: 'eif', pickKey: 'molecules.items.capComplex',
    sdf: () => {
      const e4e = subtract(ellipsoid([0, 0, 0], [0.3, 0.24, 0.27]), sphere([-0.27, 0.02, 0], 0.15), 0.06);
      const e4g = chain([[0.12, 0.14, 0], [0.75, 0.36, 0.1], [1.45, 0.34, 0.05], [2.15, 0.1, 0]], [0.12, 0.11, 0.11, 0.09], 0.1);
      const heat1 = ellipsoid([1.15, 0.36, 0.06], [0.3, 0.19, 0.19]);
      const heat2 = ellipsoid([1.85, 0.24, 0.02], [0.26, 0.2, 0.2]);
      const e4a = union(sphere([1.2, -0.16, 0.22], 0.2), sphere([1.56, -0.26, 0.28], 0.19), capsule([1.2, -0.16, 0.22], [1.56, -0.26, 0.28], 0.09));
      return smoothUnion(0.08, e4e, e4g, heat1, heat2, e4a);
    },
    bounds: [[-0.4, -0.5, -0.35], [2.3, 0.65, 0.55]],
    anchors: { capSite: v3(-0.28, 0.02, 0), eif4g: v3(1.45, 0.34, 0.05) },
  },
  initiationFactors: {
    role: 'eif', pickKey: 'molecules.items.initiationFactors',
    sdf: () => {
      const parts = [ellipsoid([0, 0, 0], [0.62, 0.34, 0.5])];
      for (let k = 0; k < 5; k++) {
        const a = -0.5 + k * 0.78;
        parts.push(ellipsoid([Math.cos(a) * 0.78, 0.12 + 0.06 * (k % 2), Math.sin(a) * 0.68], [0.3, 0.26, 0.27]));
      }
      parts.push(sphere([-0.2, -0.42, 0.55], 0.2), sphere([0.25, -0.45, 0.62], 0.16)); // petits facteurs (eIF1, eIF1A)
      return smoothUnion(0.12, ...parts);
    },
    bounds: [[-1.15, -0.7, -1.0], [1.15, 0.5, 1.0]],
    anchors: { ribosomeFace: v3(0, -0.4, 0) },
  },
  eef1a: {
    role: 'eef1a', pickKey: 'molecules.items.eef1a',
    sdf: () => {
      const d1 = ellipsoid([0, 0, 0], [0.38, 0.3, 0.32]);
      const d2 = ellipsoid([0.45, -0.3, 0.04], [0.25, 0.23, 0.23]);
      const d3 = ellipsoid([-0.06, -0.5, -0.1], [0.25, 0.22, 0.24]);
      return subtract(smoothUnion(0.07, d1, d2, d3), capsule([0.22, 0.3, 0.32], [0.3, -0.25, 0.4], 0.12), 0.05);
    },
    bounds: [[-0.45, -0.8, -0.4], [0.75, 0.35, 0.4]],
    anchors: { trnaGrip: v3(0.26, 0.02, 0.36) },
  },
  erf1: {
    role: 'erf1', pickKey: 'molecules.items.erf1',
    sdf: () => {
      const nDom = ellipsoid([0, 0.17, 0.02], [0.27, 0.24, 0.23]);
      const mDom = chain([[0, 0.5, 0.08], [0.02, 0.85, 0.1], [0, SPAN - 0.12, 0.02]], [0.2, 0.17, 0.12], 0.06);
      const ggq = sphere([0, SPAN - 0.06, 0], 0.09);
      const cDom = ellipsoid([0.06, 0.62, 0.55], [0.26, 0.25, 0.23]);
      const link1 = capsule([0, 0.3, 0.05], [0, 0.5, 0.08], 0.08);
      const link2 = capsule([0.02, 0.6, 0.15], [0.05, 0.62, 0.42], 0.07);
      return smoothUnion(0.05, nDom, mDom, ggq, cDom, link1, link2);
    },
    bounds: [[-0.4, -0.15, -0.35], [0.4, SPAN + 0.1, 0.85]],
    anchors: { codon: v3(0, 0, 0), ggq: v3(0, SPAN, 0) },
  },
  srp: {
    role: 'srp', pickKey: 'molecules.items.srp',
    sdf: () => {
      const alu = ellipsoid([-2.05, 0, 0], [0.36, 0.3, 0.3]);
      const rna = chain([[-1.8, 0.05, 0], [-0.6, 0.2, 0.05], [0.3, 0.12, 0], [1.3, -0.38, 0.1], [1.95, -0.7, 0.1]], 0.13, 0.08);
      const s6872 = ellipsoid([0.4, 0.17, 0], [0.38, 0.3, 0.3]);
      const s19 = sphere([0.92, -0.08, 0.22], 0.18);
      const ng = ellipsoid([1.6, -0.36, 0.36], [0.3, 0.25, 0.25]);
      const m = subtract(ellipsoid([2.12, -0.78, 0], [0.3, 0.23, 0.25]), capsule([1.9, -1.0, 0.0], [2.4, -0.95, 0.0], 0.08), 0.04);
      return smoothUnion(0.1, alu, rna, s6872, s19, ng, m);
    },
    bounds: [[-2.5, -1.15, -0.45], [2.5, 0.55, 0.7]],
    anchors: { alu: v3(-2.05, 0, 0), mDomain: v3(2.15, -0.95, 0) },
  },
  sec61: {
    role: 'sec61', pickKey: 'molecules.items.sec61',
    sdf: () => {
      const rods = [];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + 0.3;
        if (k === 0) continue; // porte latérale : espace entre deux hélices
        const r = 0.44, tilt = 0.12 * Math.sin(k * 1.7);
        rods.push(capsule([Math.cos(a) * r - tilt, -0.45, Math.sin(a) * r], [Math.cos(a) * r + tilt, 0.45, Math.sin(a) * r + tilt * 0.5], 0.12));
      }
      rods.push(capsule([0.78, -0.4, 0.3], [0.72, 0.42, 0.38], 0.09), capsule([-0.2, -0.42, -0.78], [-0.12, 0.42, -0.72], 0.09)); // β, γ
      rods.push(ellipsoid([-0.1, 0.52, 0.05], [0.42, 0.12, 0.36])); // boucles cytosoliques
      return smoothUnion(0.12, ...rods);
    },
    bounds: [[-0.85, -0.65, -0.95], [0.95, 0.7, 0.75]],
    anchors: { cytosolicMouth: v3(0, 0.55, 0), lumenalMouth: v3(0, -0.55, 0), lateralGate: v3(0.42, 0, 0.13) },
  },
  signalPeptidase: {
    role: 'signalPeptidase', pickKey: 'molecules.items.signalPeptidase',
    sdf: () => {
      const tm = [capsule([-0.15, 0.45, 0], [-0.1, -0.45, 0.05], 0.1), capsule([0.15, 0.45, 0.12], [0.18, -0.45, 0.1], 0.1), capsule([0.02, 0.42, -0.2], [0.05, -0.45, -0.15], 0.09)];
      const head = ellipsoid([0.2, -0.78, 0], [0.52, 0.26, 0.45]);
      const lobe = ellipsoid([0.55, -0.6, 0.25], [0.22, 0.18, 0.2]);
      return smoothUnion(0.1, ...tm, head, lobe);
    },
    bounds: [[-0.4, -1.1, -0.55], [0.85, 0.6, 0.55]],
    anchors: { activeSite: v3(0.45, -0.5, 0.3) },
  },
  pdi: {
    role: 'pdi', pickKey: 'molecules.items.pdi',
    sdf: () => {
      const a = ellipsoid([-0.56, 0.42, 0], [0.24, 0.28, 0.25]);
      const b = ellipsoid([-0.36, -0.16, 0], [0.27, 0.25, 0.26]);
      const b2 = ellipsoid([0.34, -0.16, 0.05], [0.27, 0.25, 0.26]);
      const a2 = ellipsoid([0.6, 0.4, 0.1], [0.24, 0.28, 0.25]);
      const tail = capsule([0.7, 0.62, 0.12], [0.82, 0.92, 0.18], 0.05);
      return smoothUnion(0.06, a, b, b2, a2, tail);
    },
    bounds: [[-0.9, -0.5, -0.35], [0.95, 1.05, 0.45]],
    anchors: { activeSiteA: v3(-0.42, 0.62, 0), activeSiteA2: v3(0.46, 0.62, 0.1), cleft: v3(0, 0.3, 0.02) },
  },
  pc13: {
    role: 'pc13', pickKey: 'molecules.items.pc13',
    sdf: () => {
      const cat = ellipsoid([0, 0, 0], [0.62, 0.36, 0.42]);
      const groove = capsule([-0.75, 0.28, 0.26], [0.75, 0.26, 0.3], 0.11);
      const pDom = capsule([0.2, -0.52, -0.35], [0.28, -0.5, 0.3], 0.24);
      const tail = capsule([-0.25, -0.5, -0.1], [-0.55, -0.85, -0.15], 0.06);
      return smoothUnion(0.08, subtract(cat, groove, 0.05), pDom, tail);
    },
    bounds: [[-0.75, -1.0, -0.65], [0.75, 0.45, 0.6]],
    anchors: { activeSite: v3(0, 0.26, 0.3) },
  },
  cpe: {
    role: 'cpe', pickKey: 'molecules.items.cpe',
    sdf: () => {
      const glob = ellipsoid([0, 0, 0], [0.46, 0.44, 0.46]);
      const funnel = capsule([0, 0.62, 0.2], [0, 0.05, 0.05], 0.26, 0.07);
      const ttr = ellipsoid([0.05, -0.56, -0.12], [0.34, 0.17, 0.3]);
      const tail = capsule([-0.28, -0.62, -0.2], [-0.62, -0.78, -0.12], 0.06);
      return smoothUnion(0.06, subtract(glob, funnel, 0.06), ttr, tail);
    },
    bounds: [[-0.75, -0.85, -0.55], [0.55, 0.55, 0.55]],
    anchors: { activeSite: v3(0, 0.25, 0.1) },
  },
  synthetase: {
    role: 'aars', pickKey: 'molecules.items.synthetase',
    sdf: () => {
      const cat = subtract(ellipsoid([0.28, SPAN - 0.12, -0.3], [0.52, 0.42, 0.42]), sphere([0, SPAN, 0], 0.2), 0.06);
      const acb = ellipsoid([0.22, 0.06, -0.28], [0.4, 0.3, 0.33]);
      const spine = capsule([0.52, 0.28, -0.42], [0.5, SPAN - 0.38, -0.5], 0.22, 0.24);
      const knob = sphere([0.72, SPAN - 0.02, -0.55], 0.16);
      return smoothUnion(0.12, cat, acb, spine, knob);
    },
    bounds: [[-0.35, -0.3, -0.85], [0.95, SPAN + 0.35, 0.25]],
    anchors: { trnaAnticodon: v3(0, 0, 0), trnaCca: v3(0, SPAN, 0), atpSite: v3(0.72, SPAN - 0.02, -0.4) },
  },
};

export const FACTOR_KINDS = Object.freeze(Object.keys(SHAPES));
export const FACTOR_INFO = Object.freeze(Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, { role: s.role, pickKey: s.pickKey, anchors: s.anchors }])));

/** Géométrie partagée d'un type de facteur. */
export function factorGeometry(kind) {
  const s = SHAPES[kind];
  if (!s) throw new Error(`createFactor : type inconnu « ${kind} »`);
  return sharedGeometry(`factor:${kind}`, () => meshSdf(s.sdf(), { bounds: s.bounds, res: 52, bumps: PROTEIN_BUMPS, seed: kind.length * 7 + 3 }));
}

export function createFactor(style, kind, { seed = 41, emphasis = 'actor' } = {}) {
  const s = SHAPES[kind];
  if (!s) throw new Error(`createFactor : type inconnu « ${kind} »`);
  const group = new THREE.Group();
  group.name = `factor:${kind}`;
  const body = new THREE.Group();
  group.add(body);
  const mesh = roleMesh(style, factorGeometry(kind), s.role, { emphasis });
  mesh.name = kind;
  body.add(mesh);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    const k = clamp01(state.visible ?? 1);
    body.scale.setScalar(Math.max(k, 1e-4));
    mesh.visible = k > 0;
  }
  update({});
  return {
    group, mesh, kind,
    anchors: s.anchors,
    update,
    anchor(name, state = cur, out = new THREE.Vector3()) {
      const p = s.anchors[name];
      if (!p) throw new Error(`${kind} : ancre inconnue « ${name} »`);
      bodyDrift(state, seed, drift);
      return out.copy(p).multiplyScalar(clamp01(state.visible ?? 1)).applyQuaternion(drift.q).add(drift.p);
    },
    pickKey: s.pickKey,
    pickables: [[mesh, s.pickKey]],
    dispose() { disposeObject(group); },
  };
}

/** Raccourcis nommés. */
export const createCapComplex = (style, o) => createFactor(style, 'capComplex', o);
export const createInitiationFactors = (style, o) => createFactor(style, 'initiationFactors', o);
export const createEef1a = (style, o) => createFactor(style, 'eef1a', o);
export const createErf1 = (style, o) => createFactor(style, 'erf1', o);
export const createSrp = (style, o) => createFactor(style, 'srp', o);
export const createSec61 = (style, o) => createFactor(style, 'sec61', o);
export const createSignalPeptidase = (style, o) => createFactor(style, 'signalPeptidase', o);
export const createPdi = (style, o) => createFactor(style, 'pdi', o);
export const createPc13 = (style, o) => createFactor(style, 'pc13', o);
export const createCpe = (style, o) => createFactor(style, 'cpe', o);
export const createSynthetase = (style, o) => createFactor(style, 'synthetase', o);
