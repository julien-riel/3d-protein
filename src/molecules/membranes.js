/**
 * Membranes et grands ensembles : pore nucléaire, enveloppe nucléaire, membrane du RE avec ribosomes
 * arrimés, saccule du Golgi, granule de sécrétion, cellule β simplifiée.
 * Membranes : voiles translucides à deux liserés (bicouche suggérée, DIRECTION-ARTISTIQUE §2.6).
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createNuclearPore(style, { seed }) → { group, update(state), anchors: { center, cytoplasmic, nucleoplasmic }, pickables, dispose() }
 *     Complexe du pore à symétrie d'ordre 8 (facts nuclearPoreSymmetry), diamètre et canal de facts.js ;
 *     anneaux cytoplasmique, central et nucléoplasmique, filaments cytoplasmiques, panier nucléaire,
 *     barrière FG (filaments désordonnés dans le canal central).
 *     Repère : axe du pore = y ; cytoplasme +y, noyau −y ; centre à l'origine.
 *
 *   createNuclearEnvelope(style, { radius = 40, pores = 4, seed, rimAlpha }) → { group, update(state), pores: [{ center }], anchors, pickables, dispose() }
 *     Double membrane en calotte (externe +gap/2, interne −gap/2 ; courbure `curvature`, le bord retombe vers −y)
 *     percée de pores qui traversent les deux membranes, raccordées par la membrane du pore ; pores[k] :
 *     { center, normal, cytoplasmic, nucleoplasmic }.
 *
 *   createErMembrane(style, { size = 26, ribosomes = 5, seed, avoid = [{ center: [x, z], radius }], section = { z, gap } }) → { group, update(state), sites: [{ position, quaternion }], pickables, dispose() }
 *     Citerne aplatie du RE (sac à bord arrondi, options depth = 4 et stack = 0 citernes de plus dessous) :
 *     au centre, membrane y ∈ [−0,45 ; 0,45], cytosol +y, lumière −y ; surfaceY(r) donne la hauteur du milieu
 *     de la membrane à la distance r de l'axe. Translocons Sec61 et ribosomes arrimés (sortie du tunnel sur le
 *     canal). sites[k] : pose du ribosome k (repère local du ribosome).
 *
 *   createGolgi(style, { cisternae = 5, radius = 9, seed }) → { group, update(state), anchors: { cis, trans }, pickables, dispose() }
 *     4 à 6 saccules en coupe, emboîtés et séparés (cis plus large que trans), rebords renflés, vésicules
 *     qui bourgeonnent aux rebords (forme et taille stylisées).
 *
 *   createGranule(style, { diameter (nm, facts), seed }) → { group, update(state), anchors, pickables, dispose() }
 *     state.coatScale (défaut 1) : taille des plaques du manteau de clathrine
 *     state.maturity 0..1 : 0 granule immature (manteau de clathrine, proinsuline diffuse) →
 *     1 granule mature (cœur dense cristallin, peptide C dans le halo). Cœur : 200 nm (facts granuleCoreDiameter).
 *
 *   createBetaCell(style, { diameter = 40, granules = 170, seed }) → { group, update(state), anchors, scale, pickables, dispose() }
 *     Vue d'ensemble à SON échelle propre (scale.unitsPerUm), membrane plasmique ouverte en façade (coupe) :
 *     noyau (nucléoplasme) et pores, RE rugueux en citernes doublées ponctuées de ribosomes, Golgi, granules
 *     (diamètre relatif réel ; nombre réduit, SCALE_CHEATS « betaCell »).
 *
 *   state commun : { time, motion } (agitation lente).
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { fact } from '../data/facts.js';
import { SIZES, nm, BETA_CELL_DRAW, GRANULE_PARTICLES, GRANULE_PARTICLE_NM, GOLGI_DRAW_RADIUS } from './scale.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { meshSdf, meshSdfSteps, ellipsoid, torus, smoothUnion } from './sdf.js';
import { sharedGeometry, prepareSharedGeometry, releaseGeometry, disposeObject, bodyDrift, setInstance, hideInstance, smooth01, clamp01, bumpGrid } from './util.js';
import { blobGeometry } from '../style/shapes.js';
import { roleMesh, roleInstanced } from './roles.js';
import { ribosomeGeometries, ribosomeLayout } from './ribosome.js';
import { factorGeometry, FACTOR_INFO } from './factors.js';
import { createRng, drift3, hash32 } from '../core/rng.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SYMMETRY = fact('nuclearPoreSymmetry').value;
const MEMBRANE_THICK = 0.9; // bicouche du RE et de l'enveloppe : épaisseur stylisée (unités)

/** Voile plan percé de trous circulaires (bords rabattus sur le cercle), relief léger. */
// hauteur (y) de la feuille percée au point (x, z) : ondulation fondue près des trous, courbure de calotte
function sheetHeight({ holes = [], holeRadius = 0, ripple = 0.25, seed = 3, bend = 0 }) {
  const noise = (x, z) => ripple * (Math.sin(x * 0.21 + seed) * Math.cos(z * 0.17 - seed) + 0.5 * Math.sin((x + z) * 0.43 + 2 * seed));
  return (x, z) => {
    let fade = 1;
    for (const h of holes) fade = Math.min(fade, smooth01((Math.hypot(x - h.x, z - h.z) - holeRadius) / (holeRadius * 0.6)));
    return noise(x, z) * fade - bend * (x * x + z * z);
  };
}

function perforatedSheet({ radius, holes = [], holeRadius = 0, segments = 140, ripple = 0.25, seed = 3, bend = 0 }) {
  const g = new THREE.PlaneGeometry(radius * 2, radius * 2, segments, segments);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const height = sheetHeight({ holes, holeRadius, ripple, seed, bend });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const h of holes) {
      const dx = v.x - h.x, dz = v.z - h.z;
      const d = Math.hypot(dx, dz);
      if (d < holeRadius) { const k = holeRadius / Math.max(d, 1e-4); v.x = h.x + dx * k; v.z = h.z + dz * k; }
    }
    const r = Math.hypot(v.x, v.z);
    if (r > radius) { v.x *= radius / r; v.z *= radius / r; }
    v.y += height(v.x, v.z); // ondulation et courbure : calotte (portion de sphère)
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // retirer les triangles écrasés dans les trous ou hors du disque
  const idx = g.index.array;
  const keep = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(p, idx[t]); b.fromBufferAttribute(p, idx[t + 1]); c.fromBufferAttribute(p, idx[t + 2]);
    const cx = (a.x + b.x + c.x) / 3, cz = (a.z + b.z + c.z) / 3;
    const area = b.clone().sub(a).cross(c.clone().sub(a)).length();
    if (area < 1e-5) continue;
    if (holes.some((h) => Math.hypot(cx - h.x, cz - h.z) < holeRadius * 0.995)) continue;
    keep.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  g.setIndex(keep);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// ── Pore nucléaire ────────────────────────────────────────────────────────────────────────────
function poreDims() {
  const R = nm(SIZES.nuclearPore.nm) / 2;        // rayon extérieur
  const rc = nm(SIZES.nuclearPoreChannel.nm) / 2; // rayon du canal central
  const gap = 4.2;                                 // espace entre les deux membranes : stylisé
  return { R, rc, gap, ringR: (R + rc) / 2, ringW: (R - rc) };
}

/** Pièces du pore (géométries partagées) et leurs poses autour de l'axe (symétrie d'ordre 8). */
function poreParts() {
  const { R, rc, gap, ringR, ringW } = poreDims();
  const spoke = sharedGeometry('npc:spoke', () => blobGeometry({ detail: 14, seed: 91, radii: [ringW * 0.42, gap * 0.62, ringR * 0.33],
    lobes: [{ dir: [-1, 0.6, 0], amp: 0.5, width: 0.08 }, { dir: [-1, -0.6, 0], amp: 0.5, width: 0.08 }],
    bumps: [{ freq: 1.6, amp: 0.08 }, { freq: 4, amp: 0.05, billow: true }] }));
  const ring = sharedGeometry('npc:ring', () => blobGeometry({ detail: 12, seed: 92, radii: [ringW * 0.34, 1.0, ringR * 0.36],
    lobes: [{ dir: [0, 1, 1], amp: 0.35, width: 0.1 }, { dir: [0, 1, -1], amp: 0.35, width: 0.1 }],
    bumps: [{ freq: 1.8, amp: 0.09 }, { freq: 4.5, amp: 0.05, billow: true }] }));
  const filament = sharedGeometry('npc:filament', () => {
    const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(0.4, 1.8, 0.2), v3(1.3, 3.4, -0.3), v3(2.6, 4.4, 0.2)]);
    const g = new THREE.TubeGeometry(curve, 40, 0.28, 8, false);
    return bumpGrid(g, 0.06, 92);
  });
  const basket = sharedGeometry('npc:basket', () => {
    const curve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(-0.6, -2.4, 0), v3(-2.0, -5.0, 0), v3(-3.6, -7.0, 0)]);
    const g = new THREE.TubeGeometry(curve, 40, 0.24, 8, false);
    return bumpGrid(g, 0.05, 93);
  });
  // barrière FG : filaments désordonnés (répétitions FG) qui remplissent le canal central
  const fg = sharedGeometry('npc:fg', () => {
    const pts = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6;
      pts.push(v3(-(rc + 0.3) + u * (rc * 0.85), Math.sin(u * 7.1) * 0.45, Math.cos(u * 5.3) * 0.5 * u));
    }
    return bumpGrid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.13, 6, false), 0.04, 95);
  });
  // point sur l'axe d'un filament FG (repère du filament), pour y ancrer une étiquette
  const fgMark = (u) => v3(-(rc + 0.3) + u * (rc * 0.85), Math.sin(u * 7.1) * 0.45, Math.cos(u * 5.3) * 0.5 * u);
  const distal = sharedGeometry('npc:distal', () => bumpGrid(new THREE.TorusGeometry(ringR - 3.6 - 0.4, 0.42, 10, 64).rotateX(Math.PI / 2), 0.08, 94));
  const parts = [
    { key: 'spoke', geo: spoke, poses: [] },
    { key: 'ringCyto', geo: ring, poses: [] },
    { key: 'ringNuc', geo: ring, poses: [] },
    { key: 'filament', geo: filament, poses: [] },
    { key: 'basket', geo: basket, poses: [] },
    { key: 'distal', geo: distal, poses: [{ p: v3(0, -gap / 2 - 1.0 - 7.0, 0), q: new THREE.Quaternion() }] },
    { key: 'fg', geo: fg, poses: [], opacity: 0.45, pickKey: 'molecules.items.fgBarrier' },
  ];
  for (let k = 0; k < SYMMETRY; k++) {
    const a = (k / SYMMETRY) * Math.PI * 2;
    const q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), -a);
    const radial = (r, y) => v3(Math.cos(a) * r, y, Math.sin(a) * r);
    parts[0].poses.push({ p: radial(ringR, 0), q });
    parts[1].poses.push({ p: radial(ringR + 0.6, gap / 2 + 1.0), q });
    parts[2].poses.push({ p: radial(ringR + 0.6, -gap / 2 - 1.0), q });
    parts[3].poses.push({ p: radial(ringR + 0.8, gap / 2 + 1.8), q });
    parts[4].poses.push({ p: radial(ringR, -gap / 2 - 1.8), q });
    for (const [h, tw] of [[-0.9, 0.2], [0.1, -0.25], [1.0, 0.3]]) {
      // filament partant de la paroi du canal (rayon rc) vers l'axe ; tourné pour que −x pointe vers la paroi
      const qf = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), -a + Math.PI + tw);
      parts[6].poses.push({ p: v3(0, h, 0), q: qf });
    }
  }
  // repères (repère du pore) : points sur les filaments FG, à mi-longueur
  // centres des pièces pleines (anneaux nucléaire et cytoplasmique, rayons, panier) : le rayon qui y vise touche le pore
  const marks = {
    fg: parts[6].poses.flatMap((ps) => [0.35, 0.5].map((u) => fgMark(u).applyQuaternion(ps.q).add(ps.p))),
    ring: [parts[0], parts[1], parts[2]].flatMap((part) => part.poses.map((ps) => ps.p.clone()))
      // et trois points de chaque montant du panier (sur l'axe du tube : points de sa courbe)
      .concat(parts[4].poses.flatMap((ps) => [[-0.6, -2.4, 0], [-2.0, -5.0, 0], [-3.0, -6.3, 0]].map((c) => v3(...c).applyQuaternion(ps.q).add(ps.p)))),
  };
  return { parts, dims: { R, rc, gap, ringR }, marks };
}

const _cw = new THREE.Vector3();
/** centers : Vector3[] ou [{ p, q }] (pore orienté selon la normale de la membrane). */
function buildPores(style, centers, { seed = 91, rimAlpha } = {}) {
  const { parts, dims, marks } = poreParts();
  const group = new THREE.Group();
  const P = new THREE.Vector3(), Q = new THREE.Quaternion();
  const poses = centers.map((c) => (c.isVector3 ? { p: c, q: new THREE.Quaternion() } : c));
  const meshes = parts.map((part) => {
    const n = part.poses.length * poses.length;
    const m = style.instanced(part.geo, 'nuclearPore', n, { ...(part.opacity != null && { opacity: part.opacity }), ...(rimAlpha != null && { rimAlpha }) });
    m.name = `npc:${part.key}`;
    m.userData.pickKey = part.pickKey ?? 'molecules.items.nuclearPore';
    let i = 0;
    for (const c of poses) for (const ps of part.poses) setInstance(m, i++, P.copy(ps.p).applyQuaternion(c.q).add(c.p), Q.copy(c.q).multiply(ps.q), 1);
    m.instanceMatrix.needsUpdate = true;
    group.add(m);
    return m;
  });
  // vue en coupe : retire les pièces de l'anneau tournées vers dir (repère du pore k) pour montrer le canal
  const cut = (k, dir) => {
    const d = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    parts.forEach((part, j) => {
      part.poses.forEach((ps, i) => {
        let front = ps.p.x * d.x + ps.p.z * d.z > dims.ringR * 0.3;
        // pièces centrées sur l'axe : anneau distal du panier (entier, il passerait devant le canal) et filaments FG
        // partis de la paroi avant (leur −x pointe vers la paroi)
        if (part.key === 'distal') front = true;
        if (part.key === 'fg') { _cw.set(-1, 0, 0).applyQuaternion(ps.q); front = _cw.x * d.x + _cw.z * d.z > 0.35; }
        if (front) hideInstance(meshes[j], k * part.poses.length + i);
      });
      meshes[j].instanceMatrix.needsUpdate = true;
    });
  };
  return { group, meshes, dims, cut, marks };
}

export function createNuclearPore(style, { seed = 91, rimAlpha = 0.22 } = {}) {
  const group = new THREE.Group();
  group.name = 'nuclearPore';
  const body = new THREE.Group();
  group.add(body);
  // liseré réduit (option rimAlpha du style) : le pore seul ne vire pas au blanc
  const pores = buildPores(style, [v3(0, 0, 0)], { seed, rimAlpha });
  body.add(pores.group);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const { gap } = pores.dims;
  return {
    group, dims: pores.dims,
    anchors: { center: v3(0, 0, 0), cytoplasmic: v3(0, gap / 2 + 2, 0), nucleoplasmic: v3(0, -gap / 2 - 2, 0) },
    update(state = {}) { bodyDrift(state, seed, drift, 0.02); body.position.copy(drift.p); },
    pickKey: 'molecules.items.nuclearPore',
    pickables: pores.meshes.map((m) => [m, m.userData.pickKey]),
    dispose() { disposeObject(group); },
  };
}

export function createNuclearEnvelope(style, opts = {}) {
  const it = nuclearEnvelopeSteps(style, opts);
  let r;
  while (!(r = it.next()).done);
  return r.value;
}

/** Même construction, en pas (membranes, puis pores) : prepare() d'un chapitre en fait un par image. → api à la fin. */
export function* nuclearEnvelopeSteps(style, { radius = 40, pores = 4, seed = 95, curvature, rimAlpha } = {}) {
  const R = createRng(seed);
  const { R: poreR, gap, ringR } = poreDims();
  // calotte d'un noyau (rayon de courbure ≈ 2,6 × le rayon du voile) : le bord retombe côté noyau (−y)
  const bend = curvature ?? 1 / (2 * radius * 2.6);
  const centers = [];
  for (let tries = 0; centers.length < pores && tries < 400; tries++) {
    const c = v3(R.range(-1, 1) * (radius - poreR * 1.3), 0, R.range(-1, 1) * (radius - poreR * 1.3));
    if (c.length() > radius - poreR * 1.3) continue;
    if (centers.every((o) => o.distanceTo(c) > poreR * 2.6)) centers.push(c);
  }
  const surf = (c) => {
    const p = c.clone().setY(-bend * (c.x * c.x + c.z * c.z));
    const n = v3(2 * bend * c.x, 1, 2 * bend * c.z).normalize();
    return { p, n, q: new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), n) };
  };
  const poses = centers.map(surf);
  const holeR = ringR + 1.2;
  const group = new THREE.Group();
  group.name = 'nuclearEnvelope';
  const outerGeo = perforatedSheet({ radius, holes: centers, holeRadius: holeR + gap / 2, seed: seed + 1, bend });
  yield;
  const innerGeo = perforatedSheet({ radius, holes: centers, holeRadius: holeR + gap / 2, seed: seed + 2, bend });
  yield;
  const outerY = sheetHeight({ holes: centers, holeRadius: holeR + gap / 2, seed: seed + 1, bend });
  const innerY = sheetHeight({ holes: centers, holeRadius: holeR + gap / 2, seed: seed + 2, bend });
  const outer = style.mesh(outerGeo, 'nuclearEnvelope');
  const inner = style.mesh(innerGeo, 'nuclearEnvelope');
  outer.position.y = gap / 2;
  inner.position.y = -gap / 2;
  outer.name = 'envelope:outer';
  inner.name = 'envelope:inner';
  // membrane du pore : demi-tore qui relie les deux membranes autour de chaque pore (fusion au bord)
  // arc : 2π (anneau entier) ou π (vue en coupe : moitié z ≥ 0)
  const poreMemGeo = (arc) => {
    const g = new THREE.TorusGeometry(holeR + gap / 2, gap / 2, 16, arc > Math.PI ? 72 : 36, arc);
    g.rotateX(Math.PI / 2);
    // ne garder que la moitié intérieure (face au canal)
    const p = g.attributes.position;
    const idx = g.index.array, keep = [];
    for (let t = 0; t < idx.length; t += 3) {
      let r = 0;
      for (let k = 0; k < 3; k++) r += Math.hypot(p.getX(idx[t + k]), p.getZ(idx[t + k]));
      if (r / 3 <= holeR + gap / 2 + 0.05) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    g.setIndex(keep);
    return g;
  };
  const poreMem = sharedGeometry(`npc:poreMembrane:${holeR}`, () => poreMemGeo(Math.PI * 2));
  const poreMembranes = style.instanced(poreMem, 'nuclearEnvelope', centers.length);
  poses.forEach((ps, i) => setInstance(poreMembranes, i, ps.p, ps.q, 1));
  poreMembranes.instanceMatrix.needsUpdate = true;
  yield;
  const npcs = buildPores(style, poses, { seed, rimAlpha });
  group.add(outer, inner, poreMembranes, npcs.group);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const api = {
    group, dims: npcs.dims,
    pores: poses.map((ps) => ({ center: ps.p.clone(), normal: ps.n.clone(),
      cytoplasmic: ps.p.clone().addScaledVector(ps.n, gap / 2 + 2), nucleoplasmic: ps.p.clone().addScaledVector(ps.n, -gap / 2 - 2) })),
    /** Points sur les filaments FG du pore i (repère de l'enveloppe) : ancrages d'étiquettes. */
    fgMarks(i) { return npcs.marks.fg.map((p) => p.clone().applyQuaternion(poses[i].q).add(poses[i].p)); },
    /** Centres des pièces pleines du pore i (anneaux, rayons, panier ; repère de l'enveloppe) : ancrages d'étiquettes. */
    ringMarks(i) { return npcs.marks.ring.map((p) => p.clone().applyQuaternion(poses[i].q).add(poses[i].p)); },
    /**
     * Vue en coupe du pore i : retire la moitié du pore tournée vers dir (repère de l'enveloppe) ; il reste la
     * moitié opposée de la membrane du pore, qui montre les deux membranes jointes autour du canal. Les deux
     * membranes sont coupées par un plan parallèle, à sheetCut de l'axe du pore côté dir (une seule coupe par
     * enveloppe).
     */
    cutaway(i, dir, sheetCut = 0) {
      const d = dir.clone().applyQuaternion(poses[i].q.clone().invert());
      npcs.cut(i, d);
      hideInstance(poreMembranes, i);
      poreMembranes.instanceMatrix.needsUpdate = true;
      const half = style.mesh(poreMemGeo(Math.PI), 'nuclearEnvelope');
      half.name = 'envelope:poreMembraneCut';
      // rotation autour de l'axe du pore : la moitié gardée (z ≥ 0) fait face à −dir
      half.quaternion.copy(poses[i].q).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.atan2(d.x, d.z) + Math.PI));
      half.position.copy(poses[i].p);
      group.add(half);
      api.pickables.push([half, 'molecules.items.nuclearEnvelope']);
      // coupe des deux membranes par un plan de normale dir, à sheetCut de l'axe du pore : la caméra peut passer
      // du côté noyau au côté cytoplasme sans traverser de membrane
      const h = dir.clone().projectOnPlane(poses[i].n).normalize(), c = poses[i].p;
      for (const sheet of [outer, inner]) {
        const g = sheet.geometry, pos = g.attributes.position, idx = g.index.array, keep = [];
        for (let t = 0; t < idx.length; t += 3) {
          let side = 0;
          for (let k = 0; k < 3; k++) side += (pos.getX(idx[t + k]) - c.x) * h.x + (pos.getZ(idx[t + k]) - c.z) * h.z;
          if (side <= sheetCut * 3) keep.push(idx[t], idx[t + 1], idx[t + 2]);
        }
        g.setIndex(keep);
        g.computeBoundingSphere();
      }
      // liserés de la coupe (DIRECTION-ARTISTIQUE §2.6 : bicouche suggérée par deux liserés parallèles) : de chaque
      // côté du pore, la tranche de la membrane externe jusqu'au bord du trou, le demi-tour de la membrane du pore
      // (qui joint les deux membranes autour du canal), puis la tranche de la membrane interne
      const t0 = holeR + gap / 2;
      const k = v3(0, 1, 0).cross(h).normalize(); // le long de la coupe (horizontal)
      const kL = k.clone().applyQuaternion(poses[i].q.clone().invert()).setY(0).normalize();
      const yL = v3(0, 1, 0);
      const inside = (x, z) => Math.hypot(x, z) <= radius - 1 && centers.every((o, j) => j === i || Math.hypot(x - o.x, z - o.z) > t0 + 0.5);
      const edges = [];
      for (const sd of [-1, 1]) {
        let tMax = t0;
        while (tMax < radius * 2 && inside(c.x + k.x * sd * (tMax + 0.5) + h.x * sheetCut, c.z + k.z * sd * (tMax + 0.5) + h.z * sheetCut)) tMax += 0.5;
        if (tMax - t0 < 1) continue;
        const pts = [], outerPts = [], innerPts = [];
        const at = (t, f, off) => { const x = c.x + k.x * sd * t + h.x * sheetCut, z = c.z + k.z * sd * t + h.z * sheetCut; return v3(x, f(x, z) + off, z); };
        for (let t = tMax; t > t0 + 1e-6; t -= 0.8) { const q = at(t, outerY, gap / 2); pts.push(q); outerPts.unshift(q.clone()); }
        // demi-tour (repère du pore) : du haut (+gap/2) au bas (−gap/2), bombé vers l'axe du canal
        for (let a = 0; a <= 12; a++) {
          const phi = Math.PI / 2 - (Math.PI * a) / 12;
          const loc = kL.clone().multiplyScalar(sd * (t0 - (gap / 2) * Math.cos(phi))).addScaledVector(yL, (gap / 2) * Math.sin(phi));
          pts.push(loc.applyQuaternion(poses[i].q).add(poses[i].p));
        }
        for (let t = t0 + 0.8; t <= tMax + 1e-6; t += 0.8) { const q = at(t, innerY, -gap / 2); pts.push(q); innerPts.push(q.clone()); }
        // (points des deux tranches, du bord du trou vers l'extérieur, tous les 0,8 : cadrage et étiquettes)
        api.cutEdges.push({ side: k.clone().multiplyScalar(sd), outer: outerPts, inner: innerPts });
        edges.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(24, pts.length * 3), 0.32, 8, false));
      }
      if (edges.length) {
        const geo = mergeGeometries(edges);
        edges.forEach((e) => e.dispose());
        // (coque pleine et claire : un tube de classe « membrane », presque transparent, se lit comme un sillon sombre)
        const line = style.mesh(geo, 'nuclearEnvelope', { class: 'shell', dense: true });
        line.name = 'envelope:cutEdge';
        group.add(line);
        api.pickables.push([line, 'molecules.items.nuclearEnvelope']);
      }
    },
    /** Tranches de la coupe ({ side : direction le long de la coupe, outer, inner : points, repère de l'enveloppe }). */
    cutEdges: [],
    anchors: { cytoplasmSide: v3(0, 1, 0), nucleusSide: v3(0, -1, 0), curvature: bend },
    update(state = {}) { bodyDrift(state, seed, drift, 0.02); npcs.group.position.copy(drift.p); },
    pickKey: 'molecules.items.nuclearEnvelope',
    pickables: [[outer, 'molecules.items.nuclearEnvelope'], [inner, 'molecules.items.nuclearEnvelope'], [poreMembranes, 'molecules.items.nuclearEnvelope'],
      ...npcs.meshes.map((m) => [m, m.userData.pickKey])],
    dispose() { disposeObject(group); },
  };
  return api;
}

// ── RE rugueux ────────────────────────────────────────────────────────────────────────────────
/**
 * Citerne du RE : sac aplati (superellipsoïde d'exposant 4) ; dessus presque plat, bord arrondi.
 * Coque de demi-axes (a, b) centrée à l'origine, relief léger.
 */
function cisternaShell(a, b, seed) {
  const it = cisternaShellSteps(a, b, seed);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}
// même coque, par étapes (générateur ; prepareErMembraneGeometry)
function* cisternaShellSteps(a, b, seed) {
  const g = new THREE.SphereGeometry(1, 110, 56);
  g.deleteAttribute('uv');
  yield;
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const rho = Math.hypot(v.x, v.z);
    const t = ((rho / a) ** 4 + (Math.abs(v.y) / b) ** 4) ** -0.25;
    v.multiplyScalar(t);
    v.y += 0.18 * Math.sin(v.x * 0.23 + seed) * Math.cos(v.z * 0.19 - seed);
    p.setXYZ(i, v.x, v.y, v.z);
    if (i % 1500 === 1499) yield;
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Coque de la citerne du RE construite à l'avance, par tranches de `budgetMs` ms (vrai quand elle est prête). */
export function prepareErMembraneGeometry({ size = 26, depth = 4, seed = 101 } = {}, budgetMs = 3) {
  return prepareSharedGeometry(`er:cisterna:${size}:${depth}:${seed}`, () => cisternaShellSteps(size, depth, seed), budgetMs);
}

/**
 * section : vue en coupe (comme l'enveloppe du chapitre 3) : la citerne est coupée par le plan z = section.z (repère
 * de la citerne) ; la moitié z < section.z (côté caméra) est retirée, et deux liserés marquent la tranche de la
 * bicouche (faces cytosolique et luminale), interrompus sur |x| < section.gap (le translocon montré de près).
 * Aucun ribosome arrimé à moins de 3 unités du plan, côté gardé.
 */
// tranche de la citerne en coupe : rayon des liserés, opacité du voile de la bicouche entre eux
const EDGE_R = 0.05, BILAYER_VEIL = 0.18;
// voile renforcé des feuillets (opacité, liseré) pendant l'approche : DA §2.6 (voile 0,2–0,3, deux liserés)
const SHEET_VEIL = [0.2, 0.5];
const SHEET_DIM = 0.55; // atténuation maximale (state.dim = 1) de l'opacité des feuillets et de leurs liserés
export function createErMembrane(style, { size = 26, ribosomes = 5, seed = 101, depth = 4, stack = 0, avoid = [], section = null } = {}) {
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'erMembrane';
  // citerne : feuillet externe (dessus à y = +0,45) et interne (dessus à y = −0,45) ; lumière dessous
  const a = size, b = depth, yc = MEMBRANE_THICK / 2 - b;
  const shellGeo = sharedGeometry(`er:cisterna:${a}:${b}:${seed}`, () => cisternaShell(a, b, seed));
  const sheets = [];
  for (let k = 0; k <= stack; k++) {
    // espace cytosolique entre citernes : assez pour un ribosome arrimé (≈ 1,5 × sa taille)
    const off = v3(k * size * 0.12, yc - k * (2 * b + nm(SIZES.ribosome80S.nm) * 1.5), -k * size * 0.08);
    const geo = section ? cutaway(shellGeo.clone(), v3(0, 0, -1), -section.z) : shellGeo;
    // (en coupe, vus de près : bords des feuillets estompés, sinon le feuillet vu en rasant fait un plan gris plein
    // entre les deux liserés ; revue C5 passe 3)
    const sheetOpts = section ? { rimAlpha: 0.1 } : {};
    const top = style.mesh(geo, 'erMembrane', sheetOpts);
    const bottom = style.mesh(geo, 'erMembrane', sheetOpts);
    top.position.copy(off);
    bottom.position.copy(off);
    bottom.scale.set((a - MEMBRANE_THICK) / a, (b - MEMBRANE_THICK) / b, (a - MEMBRANE_THICK) / a);
    top.name = `er:cisterna${k}:outer`;
    bottom.name = `er:cisterna${k}:inner`;
    group.add(top, bottom);
    sheets.push(top, bottom);
  }
  // hauteur du milieu de la membrane au-dessus de la lumière, à la distance r de l'axe
  const surfaceY = (r) => yc + b * Math.max(0, 1 - (r / a) ** 4) ** 0.25 - MEMBRANE_THICK / 2;

  // Sites d'arrimage : Sec61 dans la membrane, ribosome au-dessus, sortie du tunnel sur le canal
  const L = ribosomeLayout();
  const sites = [];
  for (let tries = 0; sites.length < ribosomes && tries < 500; tries++) {
    const c = v3(R.range(-1, 1) * size * 0.7, 0, R.range(-1, 1) * size * 0.7);
    if (c.length() > size * 0.72) continue;
    c.y = surfaceY(c.length());
    if (sites.some((s) => s.center.distanceTo(c) < 6.2)) continue;
    // zones laissées libres (repère de la citerne, plan xz) : ribosome et translocon montrés de près
    if (avoid.some((a) => Math.hypot(c.x - a.center[0], c.z - a.center[1]) < a.radius)) continue;
    if (section && c.z < section.z + 3) continue;
    const yaw = R.range(0, Math.PI * 2);
    const q = new THREE.Quaternion().setFromUnitVectors(L.tunnelExitNormal, v3(0, -1, 0));
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw));
    const mouth = c.clone().add(FACTOR_INFO.sec61.anchors.cytosolicMouth).add(v3(0, 0.15, 0));
    const position = mouth.sub(L.tunnelExit.clone().applyQuaternion(q));
    sites.push({ center: c, yaw, position, quaternion: q, seed: hash32(seed, sites.length) });
  }
  // tranche de la coupe : faces cytosolique (+0,45) et luminale (−0,45) de la bicouche, relief de la coque compris
  const edgeMeshes = [];
  if (section) {
    const ripple = (x, z) => 0.18 * Math.sin(x * 0.23 + seed) * Math.cos(z * 0.19 - seed);
    const shellTop = (x, z) => b * Math.max(0, 1 - (Math.hypot(x, z) / a) ** 4) ** 0.25 + ripple(x, z);
    const sa = (a - MEMBRANE_THICK) / a, sb = (b - MEMBRANE_THICK) / b;
    const edges = [];
    for (const [ka, kb] of [[1, 1], [sa, sb]]) {
      for (const sd of [-1, 1]) {
        const pts = [];
        for (let x = section.gap; x <= a * ka * 0.96; x += 0.6) pts.push(v3(sd * x, yc + kb * shellTop((sd * x) / ka, section.z / ka), section.z));
        if (pts.length < 2) continue;
        // liseré fin (DA §2.6) : près de Sec61 et au bord de la coupe, il s'efface en fondu (attribut edgeFade) et
        // s'amincit, au lieu d'un bout de tube coupé net (revue C5 passe 3)
        const curve = new THREE.CatmullRomCurve3(pts), seg = pts.length * 3, rad = 8, len = curve.getLength();
        const tube = new THREE.TubeGeometry(curve, seg, EDGE_R, rad, false);
        const pos = tube.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3();
        const fade = new Float32Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          const u = Math.floor(i / (rad + 1)) / seg;
          curve.getPointAt(u, c);
          const k = THREE.MathUtils.smoothstep(u * len, 0, 1.6) * THREE.MathUtils.smoothstep((1 - u) * len, 0, 2.4);
          q.fromBufferAttribute(pos, i).sub(c).multiplyScalar(0.5 + 0.5 * k).add(c);
          pos.setXYZ(i, q.x, q.y, q.z);
          fade[i] = k;
        }
        tube.setAttribute('edgeFade', new THREE.BufferAttribute(fade, 1));
        tube.computeVertexNormals();
        edges.push(tube);
      }
    }
    const geo = mergeGeometries(edges);
    edges.forEach((e) => e.dispose());
    // (classe membrane, translucide, comme la bicouche ; plus un tube opaque texturé : effet « tuyauterie » ;
    // liserés fins et sombres (deux tubes de verre clairs, revue D5 passe 2) : la tranche se lit par son voile)
    const line = style.mesh(geo, 'erMembrane', { opacity: 0.32, rim: 0.45, rimAlpha: 0.4 });
    line.name = 'er:cutEdge';
    group.add(line);
    edgeMeshes.push(line);
    // voile de la bicouche entre les deux liserés, dans le plan de la coupe (DA §2.6 : opacité 0,15–0,2), fondu aux
    // bouts comme les liserés
    const ribbons = [];
    for (const sd of [-1, 1]) {
      const xs = [];
      for (let x = section.gap; x <= a * sa * 0.96; x += 0.6) xs.push(x);
      if (xs.length < 2) continue;
      const P = [], F = [], I = [];
      const len = xs[xs.length - 1] - xs[0];
      xs.forEach((x, k) => {
        const yo = yc + shellTop(sd * x, section.z), yi = yc + sb * shellTop((sd * x) / sa, section.z / sa);
        const f = THREE.MathUtils.smoothstep(x - xs[0], 0, 1.6) * THREE.MathUtils.smoothstep(len - (x - xs[0]), 0, 2.4);
        P.push(sd * x, yo - EDGE_R, section.z, sd * x, yi + EDGE_R, section.z);
        F.push(f, f);
        if (k) { const j = 2 * k; I.push(j - 2, j - 1, j, j - 1, j + 1, j); }
      });
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      rg.setAttribute('edgeFade', new THREE.Float32BufferAttribute(F, 1));
      rg.setIndex(I);
      rg.computeVertexNormals();
      ribbons.push(rg);
    }
    if (ribbons.length) {
      const rgeo = mergeGeometries(ribbons);
      ribbons.forEach((r) => r.dispose());
      const veil = style.mesh(rgeo, 'erMembrane', { opacity: BILAYER_VEIL, rim: 0, rimAlpha: 0 });
      veil.name = 'er:cutVeil';
      group.add(veil);
      edgeMeshes.push(veil);
    }
  }
  const geos = ribosomeGeometries();
  // (ribosomes arrimés : décor flou de l'arrière-plan, sans micro-relief, invisible flou et coûteux à l'écran ; budget
  // de rendu, revue C5 passe 3)
  const small = style.instanced(geos.small, 'ribosome40S', sites.length, { relief: 0 });
  const large = style.instanced(geos.large, 'ribosome60S', sites.length, { relief: 0 });
  const sec = roleInstanced(style, factorGeometry('sec61'), 'sec61', sites.length);
  small.name = 'er:40S'; large.name = 'er:60S'; sec.name = 'er:sec61';
  group.add(small, large, sec);
  const p = new THREE.Vector3(), q = new THREE.Quaternion();
  const d = [0, 0, 0];

  // voile renforcé (state.veil 0..1) : feuillets plus opaques et liserés de leurs bords marqués (membrane vue de loin,
  // en rasant, pendant l'approche du ribosome ; revue D5 passe 4)
  const sheetBase = sheets.map((m) => [m.material.uniforms.uOpacity.value, m.material.uniforms.uRimAlpha.value]);
  const edgeBase = edgeMeshes.map((m) => [m.material.uniforms.uOpacity.value, m.material.uniforms.uRimAlpha.value]);
  function update(state = {}) {
    const time = state.time ?? 0, motion = state.motion ?? 1, veil = Math.max(0, Math.min(1, state.veil ?? 0));
    // state.dim (0..1) : membrane en arrière-plan atténuée derrière un acteur sombre (PDI : contraste ≥ 3:1 sans
    // auréole, revue D5 passe 4 suite)
    const kd = 1 - SHEET_DIM * Math.max(0, Math.min(1, state.dim ?? 0));
    sheets.forEach((m, i) => {
      m.material.uniforms.uOpacity.value = (sheetBase[i][0] + (SHEET_VEIL[0] - sheetBase[i][0]) * veil) * kd;
      m.material.uniforms.uRimAlpha.value = (sheetBase[i][1] + (SHEET_VEIL[1] - sheetBase[i][1]) * veil) * kd;
    });
    // liserés de la tranche plus marqués, voile de la bicouche entre eux à 0,25
    edgeMeshes.forEach((m, i) => {
      const [o, r] = m.name === 'er:cutVeil' ? [0.25, 0] : [0.6, 0.7];
      m.material.uniforms.uOpacity.value = (edgeBase[i][0] + (o - edgeBase[i][0]) * veil) * kd;
      m.material.uniforms.uRimAlpha.value = (edgeBase[i][1] + (r - edgeBase[i][1]) * veil) * kd;
    });
    sites.forEach((s, i) => {
      drift3(time, s.seed, 0.015 * motion, 0.12, d);
      p.copy(s.position).add(v3(d[0], d[1], d[2]));
      setInstance(small, i, p, s.quaternion, 1);
      setInstance(large, i, p, s.quaternion, 1);
      setInstance(sec, i, s.center, q.setFromAxisAngle(v3(0, 1, 0), s.yaw), 1);
    });
    small.instanceMatrix.needsUpdate = large.instanceMatrix.needsUpdate = sec.instanceMatrix.needsUpdate = true;
  }
  update({});
  return {
    group, sites,
    anchors: { cytosolSide: v3(0, 1, 0), lumenSide: v3(0, -1, 0), thickness: MEMBRANE_THICK, lumenDepth: 2 * b - 2 * MEMBRANE_THICK },
    surfaceY,
    // milieu de la tranche de la bicouche (coupe) à l'abscisse x, repère de la citerne (étiquette sur le voile)
    sliceAt: section ? (x, out = new THREE.Vector3()) => {
      const ripple = (u, w) => 0.18 * Math.sin(u * 0.23 + seed) * Math.cos(w * 0.19 - seed);
      const top = (u, w) => b * Math.max(0, 1 - (Math.hypot(u, w) / a) ** 4) ** 0.25 + ripple(u, w);
      const sa = (a - MEMBRANE_THICK) / a, sb = (b - MEMBRANE_THICK) / b;
      return out.set(x, yc + 0.5 * (top(x, section.z) + sb * top(x / sa, section.z / sa)), section.z);
    } : null,
    update,
    pickKey: 'molecules.items.erMembrane',
    pickables: [...sheets.map((m) => [m, 'molecules.items.erMembrane']), ...edgeMeshes.map((m) => [m, 'molecules.items.erMembrane']), [small, 'molecules.items.ribosome40S'],
      [large, 'molecules.items.ribosome60S'], [sec, 'molecules.items.sec61']],
    dispose() { disposeObject(group); },
  };
}

// ── Golgi ─────────────────────────────────────────────────────────────────────────────────────
function cisternaSdf(radius, thick, bend) {
  const rim = torus([0, 0, 0], radius * 0.92, thick * 1.25, 'y');
  const disc = ellipsoid([0, 0, 0], [radius, thick, radius * 0.78]);
  const f = smoothUnion(thick * 0.8, disc, (x, y, z) => rim(x, y, z / 0.78));
  return (x, y, z) => f(x, y + bend * (x * x + z * z), z); // courbure en coupe
}

// Saccule k du Golgi : clé de géométrie partagée, fonction de distance et options de maillage
function cisternaSpec(k, radius, seed) {
  const thick = radius * 0.035, bend = 0.034 * (9 / radius);
  const r = radius * (1.06 - 0.09 * k); // face cis plus large, face trans plus petite
  return {
    key: `golgi:${r.toFixed(3)}:${thick.toFixed(3)}:${bend.toFixed(4)}:${k}`,
    sdf: () => cisternaSdf(r, thick, bend),
    opts: { bounds: [[-r - thick * 2, -thick * 3 - bend * r * r, -r * 0.8 - thick * 2], [r + thick * 2, thick * 3, r * 0.8 + thick * 2]],
      res: 90, bumps: [{ freq: 0.5, amp: thick * 0.3 }], seed: seed + k },
  };
}

/** Maillage des saccules à l'avance, par tranches de `budgetMs` ms (vrai quand tout est prêt) : pas d'à-coup à la création. */
export function prepareGolgiGeometry({ cisternae = 5, radius = GOLGI_DRAW_RADIUS, seed = 111 } = {}, budgetMs = 3) {
  const t0 = performance.now();
  for (let k = 0; k < cisternae; k++) {
    const c = cisternaSpec(k, radius, seed);
    const left = budgetMs - (performance.now() - t0);
    if (left <= 0 || !prepareSharedGeometry(c.key, () => meshSdfSteps(c.sdf(), c.opts), left)) return false;
  }
  return true;
}

export function createGolgi(style, { cisternae = 5, radius = GOLGI_DRAW_RADIUS, seed = 111 } = {}) {
  const group = new THREE.Group();
  group.name = 'golgi';
  const step = radius * 0.27, bend = 0.034 * (9 / radius);
  const meshes = [];
  for (let k = 0; k < cisternae; k++) {
    const c = cisternaSpec(k, radius, seed);
    const geo = sharedGeometry(c.key, () => meshSdf(c.sdf(), c.opts));
    const m = style.mesh(geo, 'golgiMembrane');
    m.position.set(k * radius * 0.04, (k - (cisternae - 1) / 2) * step, 0);
    m.name = `golgi:cisterna${k}`;
    group.add(m);
    meshes.push(m);
  }
  // vésicules qui bourgeonnent aux rebords
  const R = createRng(seed);
  const vesN = 16;
  const ves = style.instanced(sharedGeometry('golgi:vesicle', () => blobGeometry({ detail: 6, seed: 7, radii: [1, 1, 1], bumps: [{ freq: 2, amp: 0.05 }] })), 'golgiMembrane', vesN);
  const vesicles = [];
  for (let i = 0; i < vesN; i++) {
    const a = R.range(0, Math.PI * 2), k = R.int(0, cisternae - 1);
    const rk = radius * (1.06 - 0.09 * k);
    const rr = rk * R.range(1.02, 1.2);
    const y = (k - (cisternae - 1) / 2) * step - bend * rk * rk * 0.95 + R.range(-0.4, 0.4);
    // vésicules réduites dans le même rapport que les citernes (SCALE_CHEATS golgiScale)
    vesicles.push({ p: v3(Math.cos(a) * rr + k * radius * 0.04, y, Math.sin(a) * rr * 0.8), r: radius * R.range(0.07, 0.1), seed: hash32(seed, i) });
  }
  group.add(ves);
  const p = new THREE.Vector3();
  const d = [0, 0, 0];
  function update(state = {}) {
    const time = state.time ?? 0, motion = state.motion ?? 1;
    vesicles.forEach((v, i) => {
      drift3(time, v.seed, 0.08 * motion, 0.15, d);
      setInstance(ves, i, p.copy(v.p).add(v3(d[0], d[1], d[2])), undefined, v.off ? 0 : v.r);
    });
    ves.instanceMatrix.needsUpdate = true;
  }
  update({});
  return {
    group,
    anchors: { cis: v3(0, -((cisternae - 1) / 2) * step, 0), trans: v3(0, ((cisternae - 1) / 2) * step, 0) },
    update,
    /** Retire les vésicules à moins de r du point q (repère du Golgi). */
    hideNear(q, r) { for (const v of vesicles) if (v.p.distanceTo(q) < r + v.r) v.off = true; update({}); },
    pickKey: 'molecules.items.golgi',
    pickables: [...meshes.map((m) => [m, 'molecules.items.golgi']), [ves, 'molecules.items.golgi']],
    dispose() { disposeObject(group); },
  };
}

// ── Granule de sécrétion ──────────────────────────────────────────────────────────────────────
/**
 * Cœur dense de rayon r : cristal d'hexamères insuline-zinc, icosaèdre subdivisé (normales lissées), grandes
 * facettes douces et grain fin ; légèrement aplati. Même forme que le cœur de createGranule.
 */
function crystalCoreGeometry(r) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, 12).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position;
  const v = new THREE.Vector3(), u = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    u.copy(v).normalize();
    const facet = 0.05 * Math.abs(Math.sin(u.x * 3.1 + 0.4) + Math.sin(u.y * 2.7 - 1.1) + Math.sin(u.z * 3.4 + 2.2)) / 3;
    const grain = 0.018 * Math.sin(u.x * 11 + 1.3) * Math.cos(u.y * 13 - 0.7) + 0.008 * Math.sin((u.x + u.z) * 23 + u.y * 17);
    // bosses (amas d'hexamères) : relief visible de près, jamais une sphère lisse (§3.1)
    const lump = 0.045 * Math.abs(Math.sin(u.x * 5.3 + 0.7) * Math.sin(u.y * 4.9 - 0.4) * Math.sin(u.z * 5.7 + 1.9)) ** 0.7;
    const k = 1 + facet + grain + lump;
    p.setXYZ(i, v.x * k, v.y * k * 0.92, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

export function createGranule(style, { diameter = SIZES.granule.nm, seed = 121, content = GRANULE_PARTICLES } = {}) {
  const r = nm(diameter) / 2;
  const coreR = r * (SIZES.granuleCore.nm / SIZES.granule.nm);
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'granule';
  const body = new THREE.Group();
  group.add(body);
  const memGeo = sharedGeometry(`granule:membrane:${r.toFixed(2)}`, () => blobGeometry({ detail: 40, seed: 3, radii: [r, r * 0.97, r * 0.99], bumps: [{ freq: 1.2, amp: 0.02 }, { freq: 3, amp: 0.006 }] }));
  const outer = style.mesh(memGeo, 'granuleMembrane');
  const innerM = style.mesh(memGeo, 'granuleMembrane');
  innerM.scale.setScalar(1 - 0.9 / r);
  outer.name = 'granule:membrane';
  body.add(outer, innerM);

  // Cœur dense : cristal d'hexamères insuline-zinc ; masse facettée à surface grenue (bruit multi-échelle)
  const coreGeo = sharedGeometry(`granule:core:v3:${coreR.toFixed(2)}`, () => {
    // icosaèdre subdivisé, indexé (normales lissées) : masse dense à relief léger, sans facettes en paillettes
    const g = mergeVertices(new THREE.IcosahedronGeometry(coreR, 12).deleteAttribute('normal').deleteAttribute('uv'));
    const p = g.attributes.position;
    const v = new THREE.Vector3(), u = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      u.copy(v).normalize();
      // grandes facettes (quantification douce de la direction) + grain fin : lecture cristalline
      const facet = 0.05 * Math.abs(Math.sin(u.x * 3.1 + 0.4) + Math.sin(u.y * 2.7 - 1.1) + Math.sin(u.z * 3.4 + 2.2)) / 3;
      const grain = 0.018 * Math.sin(u.x * 11 + 1.3) * Math.cos(u.y * 13 - 0.7) + 0.008 * Math.sin((u.x + u.z) * 23 + u.y * 17);
      const k = 1 + facet + grain;
      p.setXYZ(i, v.x * k, v.y * k * 0.92, v.z * k);
    }
    g.computeVertexNormals();
    return g;
  });
  const core = style.mesh(coreGeo, 'granuleCore', { class: 'glow' });
  core.name = 'granule:core';
  body.add(core);

  // Contenu : particules de proinsuline (partie insuline orange + peptide C lavande accroché)
  const PR = nm(GRANULE_PARTICLE_NM) / 2; // rayon d'une particule de proinsuline (≈ 5–6 nm de diamètre)
  const ins = style.instanced(sharedGeometry('granule:particle', () => blobGeometry({ detail: 3, seed: 4, radii: [1, 0.85, 0.9], bumps: [{ freq: 2.4, amp: 0.12 }] })), 'chainB', content);
  const cpep = style.instanced(sharedGeometry('granule:cpep', () => blobGeometry({ detail: 2, seed: 5, radii: [0.7, 0.55, 0.6], bumps: [{ freq: 3, amp: 0.12 }] })), 'cPeptide', content);
  ins.name = 'granule:proinsulin';
  cpep.name = 'granule:cPeptide';
  body.add(ins, cpep);
  const items = [];
  const dir = new THREE.Vector3();
  for (let i = 0; i < content; i++) {
    dir.set(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize();
    const start = dir.clone().multiplyScalar((r - 2.5) * Math.cbrt(R.next()));
    const coreTarget = dir.clone().multiplyScalar(coreR * 0.6 * Math.cbrt(R.next()));
    const halo = dir.clone().multiplyScalar(R.range(coreR + 1.5, r - 1.8));
    items.push({ start, coreTarget, halo, side: v3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize(), seed: hash32(seed, i), size: R.range(0.8, 1.2) });
  }
  // Manteau de clathrine (granule immature) : plaques bosselées sur une partie de la surface
  const coatN = 60;
  const coat = roleInstanced(style, sharedGeometry('granule:clathrin', () => blobGeometry({ detail: 3, seed: 6, radii: [1.6, 0.45, 1.6], lobes: [0, 1, 2].map((k) => ({ dir: [Math.cos(k * 2.09), 0, Math.sin(k * 2.09)], amp: 0.5, width: 0.12 })), bumps: [{ freq: 2, amp: 0.1 }] })), 'clathrin', coatN);
  coat.name = 'granule:clathrin';
  body.add(coat);
  const coatItems = [];
  for (let i = 0; i < coatN; i++) {
    const nrm = v3(R.range(-1, 1), R.range(0.1, 1), R.range(-1, 1)).normalize();
    coatItems.push({ n: nrm, q: new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), nrm) });
  }
  const p = new THREE.Vector3(), p2 = new THREE.Vector3();
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const d = [0, 0, 0];

  function update(state = {}) {
    const m = clamp01(state.maturity ?? 1);
    const time = state.time ?? 0, motion = state.motion ?? 1;
    bodyDrift(state, seed, drift, 0.03);
    body.position.copy(drift.p);
    // condensation : la proinsuline converge et cristallise ; le peptide C se détache vers le halo
    const cond = smooth01((m - 0.15) / 0.7);
    core.scale.setScalar(Math.max(1e-4, smooth01((m - 0.35) / 0.6)));
    core.visible = m > 0.35;
    items.forEach((it, i) => {
      drift3(time, it.seed, 0.25 * motion * (1 - cond * 0.7), 0.15, d);
      p.copy(it.start).lerp(it.coreTarget, cond).add(v3(d[0], d[1], d[2]));
      const sIns = (1 - smooth01((m - 0.6) / 0.35)) * it.size; // absorbés dans le cœur dense
      setInstance(ins, i, p, undefined, Math.max(sIns * PR, 1e-4));
      p2.copy(p).addScaledVector(it.side, 1.3 * PR * (1 - cond)).lerp(it.halo, cond).add(v3(d[1], d[2], d[0]));
      setInstance(cpep, i, p2, undefined, it.size * PR);
    });
    ins.instanceMatrix.needsUpdate = cpep.instanceMatrix.needsUpdate = true;
    const c = 1 - smooth01(m / 0.4);
    // coatScale : plaques grossies (écran étroit : le manteau reste lisible sur un petit granule)
    const ck = state.coatScale ?? 1;
    coatItems.forEach((it, i) => setInstance(coat, i, p.copy(it.n).multiplyScalar(r + 0.4 * ck), it.q, Math.max(c * ck, 1e-4)));
    coat.instanceMatrix.needsUpdate = true;
    coat.visible = c > 0;
  }
  update({});
  return {
    group,
    anchors: { center: v3(0, 0, 0), radius: r, coreRadius: coreR },
    update,
    pickKey: 'molecules.items.granule',
    pickables: [[outer, 'molecules.items.granule'], [core, 'molecules.items.granuleCore'], [ins, 'molecules.items.proinsulin'],
      [cpep, 'molecules.items.cPeptide'], [coat, 'molecules.items.clathrin']],
    dispose() { disposeObject(group); },
  };
}

// ── Cellule β ─────────────────────────────────────────────────────────────────────────────────
export function createBetaCell(style, { diameter = 40, granules = 170, seed = 131, exocytosis = 5, restockView = null } = {}) {
  const cellUm = SIZES.betaCell.nm / 1000;
  const unitsPerUm = diameter / cellUm;
  const Rc = diameter / 2;
  const Rn = (SIZES.nucleus.nm / 1000) * unitsPerUm / 2;
  const rg = (SIZES.granule.nm / 1000) * unitsPerUm / 2;
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'betaCell';
  // coupe : la moitié avant (z > 0) est retirée ; le contenu est dans la moitié arrière, vu par l'ouverture.
  // Disposition lisible en < 5 s : noyau opaque à gauche, RE en feuillets autour, Golgi au centre, granules
  // dorés regroupés au pôle de sécrétion (+x, vers le bas).
  const CUT = v3(0, 0, 1);
  const nucleusCenter = v3(-Rc * 0.3, Rc * 0.08, -Rc * 0.2);
  const pole = v3(Rc * 0.62, -Rc * 0.38, -Rc * 0.12);

  const cellGeo = sharedGeometry(`cell:${Rc}`, () => blobGeometry({ detail: 48, seed: 13, radii: [Rc, Rc * 0.86, Rc * 0.92], lobes: [{ dir: [1, 0.3, 0.2], amp: Rc * 0.06, width: 0.3 }], bumps: [{ freq: 1.1, amp: 0.035 }, { freq: 2.6, amp: 0.012 }] }));
  // membrane plasmique : demi-cellule (coupe), percée au point de fusion du granule de tête (plus bas)
  // noyau opaque (enveloppe nucléaire), pas un voile : premier repère de la scène
  const nucGeo = sharedGeometry(`cell:nucleus:${Rn}`, () => blobGeometry({ detail: 36, seed: 17, radii: [Rn, Rn * 0.9, Rn * 0.95], bumps: [{ freq: 1.3, amp: 0.025 }] }));
  const nucleus = style.mesh(nucGeo, 'nuclearEnvelope', { class: 'actor', dense: true });
  nucleus.position.copy(nucleusCenter);
  nucleus.name = 'cell:nucleus';
  group.add(nucleus);

  // pores nucléaires en points, sur la face visible du noyau
  const poreN = BETA_CELL_DRAW.poreCount;
  const pores = style.instanced(sharedGeometry('cell:pore', () => new THREE.TorusGeometry(1, BETA_CELL_DRAW.poreTube, 6, 12)), 'nuclearPore', poreN, { dense: true });
  for (let i = 0; i < poreN; i++) {
    const n = v3(R.range(-1, 1), R.range(-1, 1), R.range(-0.2, 1)).normalize();
    setInstance(pores, i, n.clone().multiplyScalar(Rn * 1.0).add(nucleusCenter), new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), n), Rn * BETA_CELL_DRAW.poreOfNucleus);
  }
  pores.instanceMatrix.needsUpdate = true;
  // pore traversé par la caméra (openPore) : caché tant qu'il n'est pas placé
  const PATH_TUBE = BETA_CELL_DRAW.pathPoreTube; // anneau plus fin que les pores du décor : il remplit moins l'image au passage
  const pathPore = style.mesh(sharedGeometry('cell:pore:path', () => new THREE.TorusGeometry(1, PATH_TUBE, 20, 64)), 'nuclearPore', { dense: true });
  pathPore.name = 'cell:pathPore';
  pathPore.visible = false;
  group.add(pores, pathPore);

  // RE rugueux : quatre feuillets (citernes doubles) concentriques au noyau, côté Golgi, coupés comme la cellule
  const erGeo = sharedGeometry(`cell:er:v6:${Rn}`, () => {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const rr = Rn * (1.22 + k * 0.16);
      const phi0 = Math.PI - 0.9 + k * 0.08, dphi = 1.7 - k * 0.12, th0 = 1.25 + k * 0.04, dth = 1.15 - k * 0.08; // à droite du noyau, sous le Golgi
      for (const dr of [0, Rn * 0.05]) {
        const g = new THREE.SphereGeometry(rr + dr, 56, 28, phi0, dphi, th0, dth);
        g.deleteAttribute('uv');
        g.deleteAttribute('normal');
        parts.push(g);
      }
    }
    const g = mergeGeos(parts);
    g.translate(nucleusCenter.x, nucleusCenter.y, nucleusCenter.z);
    return cutaway(g, CUT, 0);
  });
  const er = style.mesh(erGeo, 'erMembrane', { opacity: 0.55 });
  er.name = 'cell:er';
  group.add(er);
  const riboN = Math.round(BETA_CELL_DRAW.ribosomeCount * 0.5);
  const ribos = roleInstanced(style, sharedGeometry('cell:ribo', () => new THREE.IcosahedronGeometry(1, 1)), 'ribosomeMarker', riboN, { dense: true });
  const pos = erGeo.attributes.position, eidx = erGeo.index.array;
  for (let i = 0; i < riboN; i++) {
    const j = eidx[R.int(0, eidx.length - 1)];
    setInstance(ribos, i, v3(pos.getX(j), pos.getY(j), pos.getZ(j)), undefined, Rc * BETA_CELL_DRAW.ribosomeOfCell);
  }
  ribos.instanceMatrix.needsUpdate = true;
  group.add(ribos);

  // Golgi : saccules empilés entre le RE et le pôle des granules
  const golgi = createGolgi(style, { cisternae: 5, radius: Rc * 0.17, seed: seed + 5 });
  golgi.group.position.set(Rc * 0.36, Rc * 0.45, -Rc * 0.3);
  golgi.group.rotation.set(0.2, 0.3, -1.1);
  group.add(golgi.group);

  // Granules neufs (reconstitution) : amas en spirale (angle d'or) devant la face trans du Golgi, d'où ils
  // bourgeonnent (côté opposé au noyau et au RE), sans chevauchement ; centre gardé pour écarter les granules
  // stockés (même tirage qu'avant : la disposition des granules stockés ne change pas)
  const toTrans = v3(0, 1, 0).applyEuler(golgi.group.rotation).normalize();
  const fresh = [];
  {
    const e1 = v3(0, 0, 1).cross(toTrans).normalize(), e2 = toTrans.clone().cross(e1).normalize();
    for (let j = 0; j < exocytosis; j++) {
      const a = j * 2.39996, rad = Rc * 0.034 * Math.sqrt(j + 0.5);
      const side = e1.clone().multiplyScalar(Math.cos(a) * rad).addScaledVector(e2, Math.sin(a) * rad);
      fresh.push({ p: golgi.group.position.clone().addScaledVector(toTrans, Rc * (0.16 + 0.015 * (j % 3))).add(side), seed: hash32(seed, 900 + j) });
    }
  }
  const freshC = fresh.reduce((a, r) => a.add(r.p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, fresh.length));
  // plan rapproché des granules neufs (revue D5 passe 4) : le premier bourgeonne au rebord de la citerne trans, du
  // côté de la caméra (restockView), les autres, déjà détachés, autour de lui (repère de la citerne : vers le
  // dehors du rebord, vers la face trans, de côté ; en rayons de granule)
  const budAt = (() => {
    const gq = new THREE.Quaternion().setFromEuler(golgi.group.rotation), giq = gq.clone().invert();
    const gR = Rc * 0.17, kT = 4, rT = gR * (1.06 - 0.09 * kT), stepG = gR * 0.27, bendG = 0.034 * (9 / gR);
    const fl = v3(...(restockView ?? [0, 0, 1])).normalize().applyQuaternion(giq);
    fl.y = 0;
    if (fl.lengthSq() < 1e-6) fl.set(1, 0, 0);
    fl.normalize();
    const rho = (0.92 * rT) / Math.sqrt(fl.x ** 2 + (fl.z / 0.78) ** 2); // rebord dans cette direction
    const loc = (a, u, s) => v3(kT * gR * 0.04 + fl.x * rho, (kT - 2) * stepG - bendG * rho * rho, fl.z * rho)
      .addScaledVector(fl, a * rg).addScaledVector(v3(0, 1, 0), u * rg).addScaledVector(v3(0, 1, 0).cross(fl), s * rg)
      .applyQuaternion(gq).add(golgi.group.position);
    const dir = loc(0.55, 0.83, 0).sub(loc(0, 0, 0)).normalize();
    // point de la citerne trans à 85 % du rayon, à l'angle a (rad) du granule qui bourgeonne autour de l'axe de la pile
    // (ancres d'étiquette sur la citerne, de côté : pas derrière le granule)
    const sd = v3(0, 1, 0).cross(fl);
    const onTrans = (a) => {
      const u = fl.clone().multiplyScalar(Math.cos(a)).addScaledVector(sd, Math.sin(a));
      const rr = (0.85 * rT) / Math.sqrt(u.x ** 2 + (u.z / 0.78) ** 2);
      return v3(kT * gR * 0.04 + u.x * rr, (kT - 2) * stepG - bendG * rr * rr, u.z * rr).applyQuaternion(gq).add(golgi.group.position);
    };
    // (les granules déjà détachés flottent au-dessus de la face trans, derrière le granule qui bourgeonne : plus petits
    // et flous dans le plan rapproché, il reste le sujet)
    return { rim: loc(0, 0, 0), dir, trans: [-2.4, -2.0, 2.4].map(onTrans), others: [[-0.8, 2.9, -2.3], [-1.5, 2.0, 2.4], [-2.6, 3.3, 0.3], [0.3, 3.7, 2.7]].map((o) => loc(...o)) };
  })();
  const budEnd = budAt.rim.clone().addScaledVector(budAt.dir, rg * 1.5);
  fresh.forEach((g, j) => { g.p.copy(j === 0 ? budEnd : budAt.others[(j - 1) % budAt.others.length]); });

  // Granules dorés : regroupés au pôle de sécrétion (diamètre relatif réel ; nombre réduit)
  // instances : granules stockés, puis `exocytosis` granules neufs (reconstitution des stocks)
  const slots = granules + exocytosis;
  const gMem = style.instanced(sharedGeometry('cell:granule', () => blobGeometry({ detail: 4, seed: 19, radii: [1, 1, 1], bumps: [{ freq: 2, amp: 0.04 }] })), 'granuleMembrane', slots);
  const gCore = style.instanced(sharedGeometry('cell:granuleCore:v2', () => new THREE.IcosahedronGeometry(1, 3)), 'granuleCore', slots);
  gMem.name = 'cell:granules';
  gCore.name = 'cell:granuleCores';
  pores.name = 'cell:pores';
  ribos.name = 'cell:ribosomes';
  const gItems = [];
  for (let tries = 0; gItems.length < granules && tries < granules * 400; tries++) {
    const p = v3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 0.05)).multiply(v3(Rc * 0.9, Rc * 0.78, Rc * 0.86));
    const e = (p.x / (Rc * 0.9)) ** 2 + (p.y / (Rc * 0.78)) ** 2 + (p.z / (Rc * 0.86)) ** 2;
    if (e > 0.82) continue;
    if (p.distanceTo(pole) > Rc * (0.35 + 0.4 * R.next())) continue; // densité décroissante depuis le pôle
    if (p.distanceTo(nucleusCenter) < Rn * 1.55 + rg) continue;      // hors du noyau et du RE
    if (p.distanceTo(golgi.group.position) < Rc * 0.18) continue;
    if (p.distanceTo(freshC) < Rc * 0.13) continue;                  // les granules neufs seuls dans leur plan
    if (gItems.some((q) => q.p.distanceTo(p) < rg * 2.2)) continue;
    gItems.push({ p, seed: hash32(seed, gItems.length) });
  }
  group.add(gMem, gCore);

  // Exocytose : les granules les plus proches de la membrane, côté pôle, s'y arriment puis s'y fondent. Le granule
  // de tête (montré de près) s'ouvre en Ω dans la membrane plasmique (membrane continue), son cœur sort par le pore
  // et se dissout dehors, puis sa membrane s'aplatit dans la membrane plasmique.
  const cellR = v3(Rc, Rc * 0.86, Rc * 0.92);
  const approxSurf = (p, out) => { // point de la membrane (ellipsoïde approché) dans la direction de p
    const k = 1 / Math.sqrt((p.x / cellR.x) ** 2 + (p.y / cellR.y) ** 2 + (p.z / cellR.z) ** 2);
    return out.copy(p).multiplyScalar(k * 0.97);
  };
  // vrai point de la membrane (bosses comprises) et sa normale, dans la direction de p
  const probe = new THREE.Mesh(cellGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const trueSurf = (p) => {
    ray.set(new THREE.Vector3(), p.clone().normalize());
    const h = ray.intersectObject(probe, false)[0];
    if (!h) return { p: approxSurf(p, new THREE.Vector3()), n: p.clone().normalize() };
    const n = h.face.normal.clone().normalize();
    if (n.dot(p) < 0) n.negate();
    return { p: h.point.clone(), n };
  };
  // granules libérés : sur le pourtour vu de face (la fusion se lit de profil, pas sur la paroi du fond)
  const released = gItems.map((g, i) => ({ i, d: approxSurf(g.p, new THREE.Vector3()).distanceTo(g.p) + 0.3 * g.p.distanceTo(pole) + 0.4 * Rc * Math.abs(g.p.clone().normalize().z) }))
    .sort((a, b) => a.d - b.d).slice(0, Math.min(exocytosis, gItems.length))
    .map((r, j) => {
      const { p: m, n } = trueSurf(gItems[r.i].p);
      return { i: r.i, j, n, surf: m, dock: m.clone().addScaledVector(n, -rg) }; // dock : centre du granule tangent
    });
  probe.material.dispose();
  // granule de tête : le dernier de la série ; posé juste sous la membrane, les granules qui le gênent retirés
  const lead = released[released.length - 1] ?? null;
  const hidden = new Set();
  if (lead) {
    gItems[lead.i].p.copy(lead.surf).addScaledVector(lead.n, -rg * 2.3);
    gItems.forEach((g, i) => {
      if (i === lead.i) return;
      const d = Math.min(g.p.distanceTo(gItems[lead.i].p), g.p.distanceTo(lead.surf));
      if (d < rg * 3.4) hidden.add(i);
    });
  }
  // granules stockés retirés autour des granules neufs et sur le trajet de la caméra du plan rapproché (aucune masse
  // floue entre elle et le granule qui bourgeonne)
  {
    const view = v3(...(restockView ?? [0, 0, 1])).normalize(), seg = new THREE.Line3(budEnd.clone(), budEnd.clone().addScaledVector(view, rg * 12)), cp = new THREE.Vector3();
    gItems.forEach((g, i) => {
      if (lead && i === lead.i) return;
      if (fresh.some((f) => f.p.distanceTo(g.p) < rg * 2.4) || seg.closestPointToPoint(g.p, true, cp).distanceTo(g.p) < rg * 3) hidden.add(i);
    });
  }
  const releaseOf = new Map(released.filter((r) => r !== lead && !hidden.has(r.i)).map((r) => [r.i, r]));

  // Ω : poche (membrane du granule) et nappe de membrane plasmique autour, surfaces de révolution d'axe y (normale
  // sortante), au point de fusion ; la membrane de la cellule est percée là (la nappe la remplace)
  const PATCH = rg * 3.4;
  // membrane plasmique autour du pore (revue D5 passe 4 : plus de disque plat à bord net) : voile courbe à deux
  // feuillets (bicouche, §2.6), qui suit la courbure de la cellule et se fond dans la membrane de la cellule (fondu
  // croisé entre SHEET_IN et SHEET_R du point de fusion) ; deux feuillets à 0,08 + 0,12 de liseré chacun : au plus
  // ≈ 0,3 ensemble vus par la tranche
  const SHEET_R = PATCH * 2.2, SHEET_IN = SHEET_R * 0.45, SHEET_RC = Rc * 0.9, LEAF = rg * 0.1, SHEET_NP = 22;
  const sheetY = (r) => -(r * r) / (2 * SHEET_RC);
  const sheetFade = (r) => 1 - smooth01((r - SHEET_IN) / (SHEET_R - SHEET_IN));
  const leaf = { opacity: 0.08, rimAlpha: 0.12 };
  const omega = new THREE.Group();
  omega.name = 'cell:exocytosis';
  const pocket = lathe(36, 56), pocketIn = lathe(36, 56), sheet = lathe(SHEET_NP, 72), sheetIn = lathe(SHEET_NP, 72);
  for (const s of [sheet, sheetIn]) {
    const f = new Float32Array(SHEET_NP * 72);
    s.fade = f; // rempli par shapeOmega (le rayon intérieur suit le col du pore)
    s.geometry.setAttribute('edgeFade', new THREE.BufferAttribute(f, 1));
  }
  const pocketMesh = style.mesh(pocket.geometry, 'granuleMembrane');
  pocketMesh.name = 'cell:exocytosisPocket';
  const pocketInMesh = style.mesh(pocketIn.geometry, 'granuleMembrane', leaf);
  pocketInMesh.name = 'cell:exocytosisPocketInner';
  // feuillets de la membrane plasmique : liseré plus clair (les deux traits de la bicouche se lisent à l'horizon du voile)
  const sheetMesh = roleMesh(style, sheet.geometry, 'plasmaMembrane', { ...leaf, rim: 1.9 });
  sheetMesh.name = 'cell:exocytosisMembrane';
  const sheetInMesh = roleMesh(style, sheetIn.geometry, 'plasmaMembrane', { ...leaf, rim: 1.9 });
  sheetInMesh.name = 'cell:exocytosisMembraneInner';
  // la poche est masquée par son groupe : la présence (style.setPresence) réécrit la visibilité des maillages
  const pocketGroup = new THREE.Group();
  pocketGroup.add(pocketMesh, pocketInMesh);
  omega.add(pocketGroup, sheetMesh, sheetInMesh);
  if (lead) {
    omega.position.copy(lead.surf);
    omega.quaternion.setFromUnitVectors(v3(0, 1, 0), lead.n);
    group.add(omega);
  }
  const cutKey = `cell:half:v2:${Rc}:${lead ? lead.surf.toArray().map((x) => x.toFixed(3)).join(',') : '-'}`;
  const membrane = roleMesh(style, sharedGeometry(cutKey, () => {
    const g = cutaway(cellGeo.clone(), CUT, 0);
    if (!lead) return g;
    // percée là où le voile du pore est seul (fondu nul), fondue jusqu'au bord du voile
    punch(g, lead.surf, SHEET_IN * 0.9);
    const p = g.attributes.position, f = new Float32Array(p.count), t = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) f[i] = 1 - sheetFade(t.fromBufferAttribute(p, i).distanceTo(lead.surf));
    g.setAttribute('edgeFade', new THREE.BufferAttribute(f, 1));
    return g;
  }), 'plasmaMembrane');
  membrane.name = 'cell:membrane';
  group.add(membrane);
  const pr = new Float32Array(36), py = new Float32Array(36), sr = new Float32Array(SHEET_NP), sy = new Float32Array(SHEET_NP);
  /** Profil de l'Ω : sphère de rayon rho centrée à −h sous la membrane (h = rho : granule tangent, fermé). */
  function shapeOmega(rho, h) {
    const th0 = Math.acos(Math.max(-1, Math.min(1, -h / rho)));
    // feuillet externe, puis feuillet interne (rayon rho − LEAF, mêmes angles : il rejoint le feuillet interne de la
    // membrane plasmique au col)
    for (const [L, Ls, rr, dy] of [[pocket, sheet, rho, 0], [pocketIn, sheetIn, Math.max(rho - LEAF, rho * 0.5), -LEAF]]) {
      for (let i = 0; i < 36; i++) { const th = (th0 * i) / 35; pr[i] = rr * Math.sin(th); py[i] = -h - rr * Math.cos(th); }
      const a = Math.max(pr[35], 1e-4);
      for (let i = 0; i < SHEET_NP; i++) { sr[i] = a + (SHEET_R - a) * (i / (SHEET_NP - 1)) ** 1.5; sy[i] = sheetY(sr[i]) + dy; }
      for (let j = 0; j < 72; j++) for (let i = 0; i < SHEET_NP; i++) Ls.fade[j * SHEET_NP + i] = sheetFade(sr[i]);
      Ls.geometry.attributes.edgeFade.needsUpdate = true;
      L.set(pr, py);
      Ls.set(sr, sy);
    }
  }
  shapeOmega(rg, rg);

  // granule de tête, vu de près : maillages propres, plus fins que les instances (membrane à deux feuillets, cœur
  // cristallin bosselé : jamais une sphère lisse à facettes, §3.1) ; ses instances sont cachées
  const leadMem = style.mesh(sharedGeometry('cell:granule:lead', () => blobGeometry({ detail: 28, seed: 19, radii: [1, 0.98, 0.99], bumps: [{ freq: 1.6, amp: 0.025 }, { freq: 4, amp: 0.008 }] })), 'granuleMembrane');
  leadMem.name = 'cell:leadGranule';
  const leadMemIn = style.mesh(leadMem.geometry, 'granuleMembrane', leaf);
  leadMemIn.name = 'cell:leadGranuleInner';
  leadMemIn.scale.setScalar(1 - LEAF / rg);
  leadMem.add(leadMemIn);
  const leadCore = style.mesh(sharedGeometry('cell:granuleCore:lead', () => crystalCoreGeometry(1)), 'granuleCore', { class: 'glow' });
  leadCore.name = 'cell:leadGranuleCore';
  if (lead) group.add(leadMem, leadCore);
  // granules vus de près : leur membrane compte comme acteur pour le cadrage et les contrôles (main.js, subjects)
  leadMem.userData.subject = pocketMesh.userData.subject = true;
  // granule neuf qui bourgeonne (plan rapproché) : mêmes formes
  const budMem = style.mesh(leadMem.geometry, 'granuleMembrane');
  budMem.name = 'cell:budGranule';
  budMem.userData.subject = true;
  const budMemIn = style.mesh(leadMem.geometry, 'granuleMembrane', leaf);
  budMemIn.name = 'cell:budGranuleInner';
  budMemIn.scale.setScalar(1 - LEAF / rg);
  budMem.add(budMemIn);
  const budCore = style.mesh(leadCore.geometry, 'granuleCore', { class: 'glow' });
  budCore.name = 'cell:budGranuleCore';
  group.add(budMem, budCore);
  // vésicules du Golgi retirées autour du granule qui bourgeonne (elles s'y superposaient)
  golgi.hideNear(budEnd.clone().sub(golgi.group.position).applyQuaternion(new THREE.Quaternion().setFromEuler(golgi.group.rotation).invert()), rg * 3);

  // contenu libéré (revue D5 passe 4) : hexamères (grains trilobés, grossis) qui se détachent du cœur qui se
  // dissout, passent le col du pore puis s'écartent dehors en s'estompant (ils s'y dissocient)
  const CLOUD = 36;
  const RC = createRng(hash32(seed, 4242));
  const cloudItems = lead ? Array.from({ length: CLOUD }, (_, k) => {
    const ang = RC.range(0, Math.PI * 2), ang2 = RC.range(0, Math.PI * 2);
    return {
      from: v3(RC.range(-1, 1), RC.range(-1, 1), RC.range(-1, 1)).normalize().multiplyScalar(RC.range(0.2, 0.75)), // dans le cœur (× rayon du cœur)
      neck: [Math.cos(ang) * RC.range(0, 0.45), Math.sin(ang) * RC.range(0, 0.45)], // passage dans le col (× rayon du col)
      out: v3(Math.cos(ang2) * RC.range(0.2, 1), RC.range(1.2, 2.4), Math.sin(ang2) * RC.range(0.2, 1)), // dehors (× rg)
      size: RC.range(0.85, 1.15), lag: (k / CLOUD) * 0.74 + RC.range(0, 0.04),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(RC.range(0, 6.3), RC.range(0, 6.3), RC.range(0, 6.3))),
    };
  }) : [];
  // grains : couleur du cœur, sans la lueur de sa classe (beaucoup de petits points lumineux = halo de bloom)
  const cloud = style.instanced(sharedGeometry('cell:hexamer', () => blobGeometry({ detail: 4, seed: 41, radii: [1, 0.62, 1], lobes: [0, 1, 2].map((k) => ({ dir: [Math.cos(k * 2.094), 0, Math.sin(k * 2.094)], amp: 0.28, width: 0.22 })), bumps: [{ freq: 3, amp: 0.06 }] })), 'granuleCore', Math.max(1, cloudItems.length), { class: 'actor', relief: 0 });
  cloud.name = 'cell:exocytosisCloud';
  const coreRatio = SIZES.granuleCore.nm / SIZES.granule.nm;
  const HEX_R = rg * 0.085; // rayon dessiné d'un hexamère (≈ 13 nm de rayon pour ≈ 2,5 nm réels : grossi ×5, simplification déclarée)
  const _side = lead ? lead.n.clone().cross(Math.abs(lead.n.z) < 0.9 ? v3(0, 0, 1) : v3(1, 0, 0)).normalize() : v3(1, 0, 0);
  const _along = lead ? lead.n.clone().cross(_side).normalize() : v3(0, 0, 1);
  const omegaPt = (x, y, z, out) => out.copy(lead.surf).addScaledVector(_side, x).addScaledVector(lead.n, y).addScaledVector(_along, z);
  const tmp = new THREE.Vector3(), _core = new THREE.Vector3(), budNow = budEnd.clone();
  const d = [0, 0, 0];
  const stagger = (k, j, n) => smooth01(k * (1 + 0.5) - (j / Math.max(1, n)) * 0.5); // départs échelonnés
  // phases du granule de tête (u de 0 à 1) : arrimage, ouverture du pore (Ω), dissolution du cœur DANS la poche
  // pendant que le pore s'ouvre, sortie du contenu dissous (nuage) par le col, aplatissement de la poche dans la
  // membrane plasmique
  const phases = (u) => ({
    dock: smooth01(u / 0.25), open: smooth01((u - 0.25) / 0.2),
    // (le cœur se dissout pendant que ses hexamères sortent : spread linéaire, départs échelonnés)
    dissolve: smooth01((u - 0.32) / 0.5), spread: clamp01((u - 0.34) / 0.6), flat: smooth01((u - 0.72) / 0.28),
  });
  // Ω à l'avancement u : la poche s'ouvre (h : rho → 0,55 rho, col large ≈ 0,84 rho), puis s'aplatit à aire
  // constante (rho · H = 2 rg²)
  const omegaAt = (ph) => {
    const h0 = rg * (1 - 0.45 * ph.open);
    if (ph.flat <= 0) return [rg, h0];
    const H = (rg + h0) + (0.22 * rg - (rg + h0)) * ph.flat; // profondeur de la poche
    const rho = (2 * rg * rg) / H;
    return [rho, H - rho];
  };
  let lastOmega = '';
  function update(state = {}) {
    const time = state.time ?? 0, motion = state.motion ?? 1;
    const rel = state.release ?? 0, re = state.restock ?? 0;
    gItems.forEach((g, i) => {
      if (hidden.has(i)) { setInstance(gMem, i, tmp.set(0, 0, 0), undefined, 0); setInstance(gCore, i, tmp, undefined, 0); return; }
      drift3(time, g.seed, rg * 0.4 * motion, 0.1, d);
      tmp.set(g.p.x + d[0], g.p.y + d[1], g.p.z + d[2]);
      if (lead && i === lead.i) {
        // granule de tête : il rejoint la membrane ; dès l'ouverture, sa membrane devient la poche de l'Ω
        // (maillages propres leadMem / leadCore ; ses instances restent cachées)
        const ph = phases(rel);
        tmp.copy(g.p).lerp(lead.dock, ph.dock);
        setInstance(gMem, i, tmp, undefined, 0);
        setInstance(gCore, i, tmp, undefined, 0);
        leadMem.position.copy(tmp);
        leadMem.scale.setScalar(rg);
        leadMem.visible = ph.open <= 0;
        const [rho, h] = omegaAt(ph);
        // cœur : il se dissout dans la poche dès l'ouverture du pore (le pH y remonte) ; ses hexamères passent le col
        // (nuage) ; il suit le fond de la poche
        if (ph.open > 0) omegaPt(0, -h, 0, tmp);
        leadCore.position.copy(tmp);
        leadCore.scale.setScalar(Math.max(1e-4, rg * coreRatio * (1 - ph.dissolve)));
        leadCore.visible = ph.dissolve < 0.999;
        // (forme calculée sur les valeurs arrondies de la clé : sinon, la clé inchangée gardait la forme d'une image
        // précédente, écart de 1e-5 entre lecture et saut ; seekCheck, revue D5 passe 3)
        const rk = Math.round(rho * 1e4) / 1e4, hk = Math.round(h * 1e4) / 1e4, key = `${rk}:${hk}`;
        if (key !== lastOmega) { shapeOmega(rk, hk); lastOmega = key; }
        pocketGroup.visible = ph.open > 0;
        return;
      }
      const r = releaseOf.get(i);
      if (r && rel > 0) {
        // autres granules libérés (hors du plan rapproché) : arrimage puis fusion, sans détail
        const u = stagger(rel, r.j, released.length);
        tmp.lerp(r.dock, smooth01(u / 0.45));
        const k = rg * (1 - smooth01((u - 0.5) / 0.4));
        setInstance(gMem, i, tmp, undefined, Math.max(k, 1e-4));
        setInstance(gCore, i, tmp, undefined, Math.max(k * coreRatio * (1 - smooth01((u - 0.45) / 0.2)), 1e-4));
        return;
      }
      setInstance(gMem, i, tmp, undefined, rg);
      setInstance(gCore, i, tmp, undefined, rg * coreRatio);
    });
    fresh.forEach((g, j) => {
      const k = stagger(re, j, fresh.length);
      if (j === 0) {
        // granule qui bourgeonne (maillages propres, fins : vu de près) : il gonfle au rebord de la citerne trans
        // pendant toute la reconstitution, puis s'en écarte (détaché) ; ses instances restent cachées
        const kb = smooth01(re);
        tmp.copy(budAt.rim).addScaledVector(budAt.dir, rg * (0.2 + 1.3 * smooth01((re - 0.55) / 0.45)));
        const sb = rg * (0.72 + 0.28 * kb); // (déjà en bourgeon à la fin de l'ellipse de temps)
        setInstance(gMem, granules, tmp, undefined, 0);
        setInstance(gCore, granules, tmp, undefined, 0);
        budMem.position.copy(tmp);
        budMem.scale.setScalar(Math.max(sb, 1e-4));
        budCore.position.copy(tmp);
        budCore.scale.setScalar(sb * coreRatio * (0.6 + 0.4 * kb));
        budNow.copy(tmp);
        // (visibilité jamais forcée ici : le fondu de présence d'un raccord la gère ; sinon le granule restait visible,
        // à fondu nul, après la fin du chapitre en lecture et pas après un saut)
        return;
      }
      drift3(time, g.seed, rg * 0.4 * motion, 0.1, d);
      tmp.set(g.p.x + d[0], g.p.y + d[1], g.p.z + d[2]);
      setInstance(gMem, granules + j, tmp, undefined, rg * k);
      setInstance(gCore, granules + j, tmp, undefined, rg * coreRatio * k);
    });
    for (let i = gItems.length; i < granules; i++) { setInstance(gMem, i, tmp.set(0, 0, 0), undefined, 0); setInstance(gCore, i, tmp, undefined, 0); }
    // hexamères libérés : du cœur (repère de l'Ω) au col, puis dehors ; ils grossissent en se détachant et
    // s'estompent loin du pore (dissociation) ; départs échelonnés sur la sortie du contenu
    if (lead) {
      const ph = phases(rel), [rho, h] = omegaAt(ph);
      const neck = Math.max(1e-3, rho * Math.sin(Math.acos(Math.max(-1, Math.min(1, -h / rho)))));
      const cR = rg * coreRatio * Math.max(0.35, 1 - ph.dissolve);
      cloudItems.forEach((c, k) => {
        const v = clamp01((ph.spread - c.lag) / 0.22);
        if (v <= 0 || v >= 1) { setInstance(cloud, k, tmp.copy(lead.surf), undefined, 1e-4); return; }
        const a = smooth01(v / 0.45), b = smooth01((v - 0.45) / 0.55);
        const nx = c.neck[0] * neck, nz = c.neck[1] * neck;
        // dedans → col (a), col → dehors (b)
        const x = c.from.x * cR + (nx - c.from.x * cR) * a + (c.out.x * rg - nx) * b;
        const y = -h + c.from.y * cR + (h - c.from.y * cR) * a + c.out.y * rg * b;
        const z = c.from.z * cR + (nz - c.from.z * cR) * a + (c.out.z * rg - nz) * b;
        omegaPt(x, y, z, tmp);
        const s = HEX_R * c.size * smooth01(v / 0.12) * (1 - smooth01((v - 0.7) / 0.3));
        setInstance(cloud, k, tmp, c.q, Math.max(1e-4, s));
      });
    }
    gMem.instanceMatrix.needsUpdate = gCore.instanceMatrix.needsUpdate = cloud.instanceMatrix.needsUpdate = true;
    golgi.update(state);
  }
  group.add(cloud);
  update({});
  // granule stocké le plus proche du site d'exocytose (repère d'étiquette posé sur un objet réel)
  const relC = released.reduce((a, r) => a.add(r.dock), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, released.length));
  const stored = gItems.filter((g, i) => !releaseOf.has(i) && !hidden.has(i) && (!lead || i !== lead.i)).reduce((a, g) => (!a || g.p.distanceTo(relC) < a.distanceTo(relC) ? g.p : a), null);
  // repères : membrane plasmique sur la nappe, le long de sa trace dans la coupe (côté +x) ; dehors devant le pore
  const side = lead ? lead.n.clone().cross(v3(0, 0, 1)).normalize() : v3(1, 0, 0);
  if (side.x < 0) side.negate();
  // ancres de la membrane plasmique : sur la nappe (plane), de part et d'autre du pore ; la caméra la voit à 10°
  // (00-beta-cell, aimExo) ; l'étiquette prend celle qui est dans l'image
  const along = (lead?.n ?? v3(0, 0, 1)).clone().cross(side).normalize();
  const plasmaAll = [];
  for (const [a, b] of [[0.7, 0], [-0.7, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]])
    plasmaAll.push((lead?.surf ?? relC).clone().addScaledVector(side, PATCH * a).addScaledVector(along, PATCH * b).addScaledVector(lead?.n ?? v3(0, 0, 1), sheetY(PATCH * Math.hypot(a, b))));
  // espace extracellulaire : plusieurs places devant le pore (l'étiquette prend celle qui est dans l'image)
  const outs = [];
  for (const k of [2, 1.3]) for (const j of [1.4, 0, -1.4]) outs.push((lead?.surf ?? relC).clone().addScaledVector(lead?.n ?? v3(0, 0, 1), rg * k).addScaledVector(side, rg * j));
  return {
    group,
    scale: { unitsPerUm, nmPerUnit: 1000 / unitsPerUm },
    /**
     * Ouvre un pore nucléaire sur le trajet de la caméra : le segment [a, b] (repère de la cellule) traverse
     * l'enveloppe ; un trou de rayon `radius` y est percé et un anneau de pore le borde. Renvoie le point de
     * passage (ou null si le segment ne coupe pas l'enveloppe).
     */
    openPore(a, b, radius) {
      nucleus.updateMatrixWorld();
      const dir = b.clone().sub(a), len = dir.length();
      const ray = new THREE.Raycaster(a.clone(), dir.normalize(), 0, len);
      // le noyau est dans le repère de la cellule (position seulement) : rayon ramené dans son repère local
      ray.ray.origin.sub(nucleus.position);
      const mesh = new THREE.Mesh(nucGeo);
      mesh.material.side = THREE.DoubleSide;
      const hit = ray.intersectObject(mesh, false)[0];
      mesh.material.dispose();
      if (!hit) return null;
      const c = hit.point; // repère local du noyau
      const g = nucGeo.index ? nucGeo.toNonIndexed() : nucGeo.clone(); // toujours depuis la forme entière
      const pos = g.attributes.position, nrm = g.attributes.normal;
      const keepP = [], keepN = [], v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i += 3) {
        let near = false;
        for (let k = 0; k < 3; k++) if (v.fromBufferAttribute(pos, i + k).distanceTo(c) < radius) near = true;
        if (near) continue;
        for (let k = 0; k < 3; k++) {
          keepP.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
          if (nrm) keepN.push(nrm.getX(i + k), nrm.getY(i + k), nrm.getZ(i + k));
        }
      }
      g.dispose();
      const holed = new THREE.BufferGeometry();
      holed.setAttribute('position', new THREE.Float32BufferAttribute(keepP, 3));
      if (keepN.length) holed.setAttribute('normal', new THREE.Float32BufferAttribute(keepN, 3));
      holed.computeBoundingSphere();
      if (nucleus.geometry !== nucGeo) nucleus.geometry.dispose(); // trou précédent (nouvelle mise en page)
      nucleus.geometry = holed;
      // anneau du pore autour du trou (trou intérieur = rayon du perçage)
      const n = hit.face.normal.clone().normalize();
      const ringK = radius / (1 - PATH_TUBE);
      pathPore.position.copy(c).add(nucleus.position);
      pathPore.quaternion.setFromUnitVectors(v3(0, 0, 1), n);
      pathPore.scale.setScalar(ringK);
      pathPore.visible = true;
      return c.clone().add(nucleus.position);
    },
    /** Centre courant du granule de tête (sans sa dérive) pendant son arrimage, dans `out` (repère de la cellule). */
    /** Centre courant du granule neuf qui bourgeonne (dernier update), dans `out` (repère de la cellule). */
    budGranule(out) { return out.copy(budNow); },
    leadGranule(release, out) {
      if (!lead) return out.copy(relC);
      return out.copy(gItems[lead.i].p).lerp(lead.dock, phases(release).dock);
    },
    /**
     * Geste d'exocytose du granule de tête pour un avancement `release` : écrit le pore dans `out` (repère de la
     * cellule) et renvoie 0..1 (1 de l'ouverture du pore à la dispersion du nuage).
     */
    fusion(release, out) {
      if (!lead) return 0;
      out.copy(lead.surf);
      return smooth01((release - 0.25) / 0.1) * (1 - smooth01((release - 0.9) / 0.1));
    },
    anchors: {
      nucleus: nucleusCenter.clone(), nucleusRadius: Rn, golgi: golgi.group.position.clone(), pole: pole.clone(),
      er: nucleusCenter.clone().add(v3(Rn * 1.3, Rn * 0.3, Rn * 0.6)), radius: Rc, granuleRadius: rg,
      // reconstitution : centre des granules neufs
      restock: freshC.clone(),
      // plan rapproché des granules neufs : granule qui bourgeonne (place finale, détaché) et rebord de la citerne trans
      bud: budEnd.clone(), budRim: budAt.rim.clone(), budDir: budAt.dir.clone(), transCisterna: budAt.trans.map((q) => q.clone()),
      // repères d'étiquettes posés sur des objets : un granule stocké près du site d'exocytose, un granule neuf
      storedGranule: (stored ?? relC).clone(), freshGranule: (fresh[0]?.p ?? golgi.group.position).clone(),
      // granule de tête : point de fusion sur la membrane, normale sortante, place de départ ; membrane plasmique
      // (sur la nappe, de côté) et espace extracellulaire (devant le pore)
      fusion: (lead?.surf ?? relC).clone(), fusionNormal: (lead?.n ?? v3(0, 0, 1)).clone(),
      leadGranule: lead ? gItems[lead.i].p.clone() : relC.clone(),
      plasmaMembraneAll: plasmaAll,
      extracellular: outs[0], extracellularAll: outs,
    },
    granuleCount: gItems.length,
    update,
    pickKey: 'molecules.items.betaCell',
    pickables: [[membrane, 'molecules.items.betaCell'], [nucleus, 'molecules.items.nucleus'], [er, 'molecules.items.erMembrane'],
      [gMem, 'molecules.items.granule'], [gCore, 'molecules.items.granule'], [cloud, 'molecules.items.exocytosis'], [pocketMesh, 'molecules.items.exocytosis'], [pocketInMesh, 'molecules.items.exocytosis'], [sheetMesh, 'molecules.items.betaCell'], [sheetInMesh, 'molecules.items.betaCell'], [leadMem, 'molecules.items.granule'], [leadMemIn, 'molecules.items.granule'], [leadCore, 'molecules.items.granule'], [budMem, 'molecules.items.granule'], [budMemIn, 'molecules.items.granule'], [budCore, 'molecules.items.granule'], [pores, 'molecules.items.nuclearPore'], [pathPore, 'molecules.items.nuclearPore'], [ribos, 'molecules.items.erMembrane'], ...golgi.pickables],
    dispose() {
      if (nucleus.geometry !== nucGeo) releaseGeometry(nucGeo); // forme entière gardée pour openPore
      disposeObject(group);
    },
  };
}

/** Retire les triangles dont le centre est à moins de r du point c (trou dans une membrane). */
function punch(g, c, r) {
  const p = g.attributes.position;
  const idx = g.index.array, keep = [];
  const m = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    m.set(0, 0, 0);
    for (let k = 0; k < 3; k++) m.add(t.fromBufferAttribute(p, idx[i + k]));
    if (m.multiplyScalar(1 / 3).distanceTo(c) >= r) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
  return g;
}

/**
 * Surface de révolution d'axe y, à profil variable : `np` points de profil, `seg` secteurs (raccord sans couture).
 * set(r, y) : rayons et hauteurs du profil (tableaux de np valeurs) ; normales recalculées.
 */
function lathe(np, seg) {
  const geometry = new THREE.BufferGeometry();
  const pos = new Float32Array(np * seg * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let j = 0; j < seg; j++) {
    const j1 = (j + 1) % seg;
    for (let i = 0; i < np - 1; i++) { const a = j * np + i, b = j1 * np + i; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  geometry.setIndex(idx);
  const cs = Array.from({ length: seg }, (_, j) => [Math.cos((j / seg) * Math.PI * 2), Math.sin((j / seg) * Math.PI * 2)]);
  return {
    geometry,
    set(r, y) {
      let R = 0;
      for (let j = 0; j < seg; j++) for (let i = 0; i < np; i++) {
        const o = (j * np + i) * 3;
        pos[o] = r[i] * cs[j][0]; pos[o + 1] = y[i]; pos[o + 2] = r[i] * cs[j][1];
        R = Math.max(R, Math.hypot(r[i], y[i]));
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.computeVertexNormals();
      (geometry.boundingSphere ??= new THREE.Sphere()).set(new THREE.Vector3(), R);
    },
  };
}

/** Retire les triangles dont le centre est au-delà du plan (dot(p, n) > d) : vue en coupe. */
function cutaway(g, n, d) {
  const p = g.attributes.position;
  const idx = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i);
  const keep = [];
  const c = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) c.add(t.fromBufferAttribute(p, idx[i + k]));
    if (c.multiplyScalar(1 / 3).dot(n) <= d) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
  return g;
}

function mergeGeos(list) {
  // fusion simple de géométries indexées (positions seulement)
  let total = 0;
  for (const g of list) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const idx = [];
  let off = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, off * 3);
    for (const i of g.index.array) idx.push(i + off);
    off += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}

