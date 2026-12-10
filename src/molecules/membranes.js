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
 *   createNuclearEnvelope(style, { radius = 40, pores = 4, seed }) → { group, update(state), pores: [{ center }], anchors, pickables, dispose() }
 *     Double membrane en calotte (externe +gap/2, interne −gap/2 ; courbure `curvature`, le bord retombe vers −y)
 *     percée de pores qui traversent les deux membranes, raccordées par la membrane du pore ; pores[k] :
 *     { center, normal, cytoplasmic, nucleoplasmic }.
 *
 *   createErMembrane(style, { size = 26, ribosomes = 5, seed }) → { group, update(state), sites: [{ position, quaternion }], pickables, dispose() }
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
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { meshSdf, ellipsoid, torus, smoothUnion } from './sdf.js';
import { sharedGeometry, releaseGeometry, disposeObject, bodyDrift, setInstance, smooth01, clamp01, bumpGrid } from './util.js';
import { blobGeometry } from '../style/shapes.js';
import { roleMesh, roleInstanced } from './roles.js';
import { ribosomeGeometries, ribosomeLayout } from './ribosome.js';
import { factorGeometry, FACTOR_INFO } from './factors.js';
import { createRng, drift3, hash32 } from '../core/rng.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SYMMETRY = fact('nuclearPoreSymmetry').value;
const MEMBRANE_THICK = 0.9; // bicouche du RE et de l'enveloppe : épaisseur stylisée (unités)

/** Voile plan percé de trous circulaires (bords rabattus sur le cercle), relief léger. */
function perforatedSheet({ radius, holes = [], holeRadius = 0, segments = 140, ripple = 0.25, seed = 3, bend = 0 }) {
  const g = new THREE.PlaneGeometry(radius * 2, radius * 2, segments, segments);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const noise = (x, z) => ripple * (Math.sin(x * 0.21 + seed) * Math.cos(z * 0.17 - seed) + 0.5 * Math.sin((x + z) * 0.43 + 2 * seed));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const h of holes) {
      const dx = v.x - h.x, dz = v.z - h.z;
      const d = Math.hypot(dx, dz);
      if (d < holeRadius) { const k = holeRadius / Math.max(d, 1e-4); v.x = h.x + dx * k; v.z = h.z + dz * k; }
    }
    const r = Math.hypot(v.x, v.z);
    if (r > radius) { v.x *= radius / r; v.z *= radius / r; }
    let fade = 1;
    for (const h of holes) fade = Math.min(fade, smooth01((Math.hypot(v.x - h.x, v.z - h.z) - holeRadius) / (holeRadius * 0.6)));
    v.y += noise(v.x, v.z) * fade - bend * (v.x * v.x + v.z * v.z); // courbure : calotte (portion de sphère)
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
  return { parts, dims: { R, rc, gap, ringR } };
}

/** centers : Vector3[] ou [{ p, q }] (pore orienté selon la normale de la membrane). */
function buildPores(style, centers, { seed = 91, rimAlpha } = {}) {
  const { parts, dims } = poreParts();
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
  return { group, meshes, dims };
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

export function createNuclearEnvelope(style, { radius = 40, pores = 4, seed = 95, curvature } = {}) {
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
  const innerGeo = perforatedSheet({ radius, holes: centers, holeRadius: holeR + gap / 2, seed: seed + 2, bend });
  const outer = style.mesh(outerGeo, 'nuclearEnvelope');
  const inner = style.mesh(innerGeo, 'nuclearEnvelope');
  outer.position.y = gap / 2;
  inner.position.y = -gap / 2;
  outer.name = 'envelope:outer';
  inner.name = 'envelope:inner';
  // membrane du pore : demi-tore qui relie les deux membranes autour de chaque pore (fusion au bord)
  const poreMem = sharedGeometry(`npc:poreMembrane:${holeR}`, () => {
    const g = new THREE.TorusGeometry(holeR + gap / 2, gap / 2, 16, 72, Math.PI * 2);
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
  });
  const poreMembranes = style.instanced(poreMem, 'nuclearEnvelope', centers.length);
  poses.forEach((ps, i) => setInstance(poreMembranes, i, ps.p, ps.q, 1));
  poreMembranes.instanceMatrix.needsUpdate = true;
  const npcs = buildPores(style, poses, { seed });
  group.add(outer, inner, poreMembranes, npcs.group);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  return {
    group,
    pores: poses.map((ps) => ({ center: ps.p.clone(), normal: ps.n.clone(),
      cytoplasmic: ps.p.clone().addScaledVector(ps.n, gap / 2 + 2), nucleoplasmic: ps.p.clone().addScaledVector(ps.n, -gap / 2 - 2) })),
    anchors: { cytoplasmSide: v3(0, 1, 0), nucleusSide: v3(0, -1, 0), curvature: bend },
    update(state = {}) { bodyDrift(state, seed, drift, 0.02); npcs.group.position.copy(drift.p); },
    pickKey: 'molecules.items.nuclearEnvelope',
    pickables: [[outer, 'molecules.items.nuclearEnvelope'], [inner, 'molecules.items.nuclearEnvelope'], [poreMembranes, 'molecules.items.nuclearEnvelope'],
      ...npcs.meshes.map((m) => [m, m.userData.pickKey])],
    dispose() { disposeObject(group); },
  };
}

// ── RE rugueux ────────────────────────────────────────────────────────────────────────────────
/**
 * Citerne du RE : sac aplati (superellipsoïde d'exposant 4) ; dessus presque plat, bord arrondi.
 * Coque de demi-axes (a, b) centrée à l'origine, relief léger.
 */
function cisternaShell(a, b, seed) {
  const g = new THREE.SphereGeometry(1, 110, 56);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const rho = Math.hypot(v.x, v.z);
    const t = ((rho / a) ** 4 + (Math.abs(v.y) / b) ** 4) ** -0.25;
    v.multiplyScalar(t);
    v.y += 0.18 * Math.sin(v.x * 0.23 + seed) * Math.cos(v.z * 0.19 - seed);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function createErMembrane(style, { size = 26, ribosomes = 5, seed = 101, depth = 4, stack = 0 } = {}) {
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
    const top = style.mesh(shellGeo, 'erMembrane');
    const bottom = style.mesh(shellGeo, 'erMembrane');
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
    const yaw = R.range(0, Math.PI * 2);
    const q = new THREE.Quaternion().setFromUnitVectors(L.tunnelExitNormal, v3(0, -1, 0));
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yaw));
    const mouth = c.clone().add(FACTOR_INFO.sec61.anchors.cytosolicMouth).add(v3(0, 0.15, 0));
    const position = mouth.sub(L.tunnelExit.clone().applyQuaternion(q));
    sites.push({ center: c, yaw, position, quaternion: q, seed: hash32(seed, sites.length) });
  }
  const geos = ribosomeGeometries();
  const small = style.instanced(geos.small, 'ribosome40S', sites.length);
  const large = style.instanced(geos.large, 'ribosome60S', sites.length);
  const sec = roleInstanced(style, factorGeometry('sec61'), 'sec61', sites.length);
  small.name = 'er:40S'; large.name = 'er:60S'; sec.name = 'er:sec61';
  group.add(small, large, sec);
  const p = new THREE.Vector3(), q = new THREE.Quaternion();
  const d = [0, 0, 0];

  function update(state = {}) {
    const time = state.time ?? 0, motion = state.motion ?? 1;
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
    update,
    pickKey: 'molecules.items.erMembrane',
    pickables: [...sheets.map((m) => [m, 'molecules.items.erMembrane']), [small, 'molecules.items.ribosome40S'],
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

export function createGolgi(style, { cisternae = 5, radius = GOLGI_DRAW_RADIUS, seed = 111 } = {}) {
  const group = new THREE.Group();
  group.name = 'golgi';
  const thick = radius * 0.035, step = radius * 0.27, bend = 0.034 * (9 / radius);
  const meshes = [];
  for (let k = 0; k < cisternae; k++) {
    const r = radius * (1.06 - 0.09 * k); // face cis plus large, face trans plus petite
    const geo = sharedGeometry(`golgi:${r.toFixed(3)}:${thick.toFixed(3)}:${bend.toFixed(4)}:${k}`, () => meshSdf(cisternaSdf(r, thick, bend), {
      bounds: [[-r - thick * 2, -thick * 3 - bend * r * r, -r * 0.8 - thick * 2], [r + thick * 2, thick * 3, r * 0.8 + thick * 2]],
      res: 90, bumps: [{ freq: 0.5, amp: thick * 0.3 }], seed: seed + k,
    }));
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
      setInstance(ves, i, p.copy(v.p).add(v3(d[0], d[1], d[2])), undefined, v.r);
    });
    ves.instanceMatrix.needsUpdate = true;
  }
  update({});
  return {
    group,
    anchors: { cis: v3(0, -((cisternae - 1) / 2) * step, 0), trans: v3(0, ((cisternae - 1) / 2) * step, 0) },
    update,
    pickKey: 'molecules.items.golgi',
    pickables: [...meshes.map((m) => [m, 'molecules.items.golgi']), [ves, 'molecules.items.golgi']],
    dispose() { disposeObject(group); },
  };
}

// ── Granule de sécrétion ──────────────────────────────────────────────────────────────────────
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
    coatItems.forEach((it, i) => setInstance(coat, i, p.copy(it.n).multiplyScalar(r + 0.4), it.q, Math.max(c, 1e-4)));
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
export function createBetaCell(style, { diameter = 40, granules = 170, seed = 131, exocytosis = 5 } = {}) {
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
  const cutGeo = sharedGeometry(`cell:half:${Rc}`, () => cutaway(cellGeo.clone(), CUT, 0));
  const membrane = roleMesh(style, cutGeo, 'plasmaMembrane');
  membrane.name = 'cell:membrane';
  // noyau opaque (enveloppe nucléaire), pas un voile : premier repère de la scène
  const nucGeo = sharedGeometry(`cell:nucleus:${Rn}`, () => blobGeometry({ detail: 36, seed: 17, radii: [Rn, Rn * 0.9, Rn * 0.95], bumps: [{ freq: 1.3, amp: 0.025 }] }));
  const nucleus = style.mesh(nucGeo, 'nuclearEnvelope', { class: 'actor', dense: true });
  nucleus.position.copy(nucleusCenter);
  nucleus.name = 'cell:nucleus';
  group.add(membrane, nucleus);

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
    if (gItems.some((q) => q.p.distanceTo(p) < rg * 2.2)) continue;
    gItems.push({ p, seed: hash32(seed, gItems.length) });
  }
  group.add(gMem, gCore);
  // Exocytose : les granules les plus proches de la membrane, côté pôle, s'y arriment puis fusionnent (le cœur
  // sort et se disperse) ; reconstitution : autant de granules neufs naissent près du Golgi, côté pôle.
  const cellR = v3(Rc, Rc * 0.86, Rc * 0.92);
  const surf = (p, out) => { // point de la membrane (ellipsoïde approché) dans la direction de p
    const k = 1 / Math.sqrt((p.x / cellR.x) ** 2 + (p.y / cellR.y) ** 2 + (p.z / cellR.z) ** 2);
    return out.copy(p).multiplyScalar(k * 0.97);
  };
  // granules libérés : près de la membrane et du pôle de sécrétion
  // (sur le pourtour vu de face : la fusion se lit de profil, pas sur la paroi du fond)
  const released = gItems.map((g, i) => ({ i, d: surf(g.p, new THREE.Vector3()).distanceTo(g.p) + 0.3 * g.p.distanceTo(pole) + 0.4 * Rc * Math.abs(g.p.clone().normalize().z) }))
    .sort((a, b) => a.d - b.d).slice(0, Math.min(exocytosis, gItems.length))
    .map((r, j) => {
      const p = gItems[r.i].p, n = p.clone().normalize(), m = surf(p, new THREE.Vector3());
      // q : repère local dont l'axe z est la normale de la membrane (granule aplati dans la membrane)
      return { i: r.i, j, n, surf: m, dock: m.clone().addScaledVector(n, -rg * 0.9), q: new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), n) };
    });
  // nuage de contenu libéré : quelques grains par granule fusionné, qui s'écartent du pore et s'estompent
  const CLOUD = 12;
  const RC = createRng(hash32(seed, 4242));
  const cloudItems = released.flatMap((r) => Array.from({ length: CLOUD }, () => {
    const t = v3(RC.range(-1, 1), RC.range(-1, 1), RC.range(-1, 1)).projectOnPlane(r.n).normalize();
    return { r, dir: r.n.clone().multiplyScalar(RC.range(0.35, 1)).addScaledVector(t, RC.range(0.3, 1.1)).normalize(), reach: RC.range(2.2, 4), size: RC.range(0.7, 1.2) };
  }));
  const cloud = style.instanced(sharedGeometry('cell:cloud', () => new THREE.IcosahedronGeometry(1, 1)), 'granuleCore', Math.max(1, cloudItems.length));
  cloud.name = 'cell:exocytosisCloud';
  const releaseOf = new Map(released.map((r) => [r.i, r]));
  const fresh = [];
  {
    // amas en spirale (angle d'or) du côté du pôle : granules distincts, sans chevauchement
    const toPole = pole.clone().sub(golgi.group.position).normalize();
    const e1 = v3(0, 0, 1).cross(toPole).normalize(), e2 = toPole.clone().cross(e1).normalize();
    for (let j = 0; j < exocytosis; j++) {
      const a = j * 2.39996, rad = Rc * 0.034 * Math.sqrt(j + 0.5);
      const side = e1.clone().multiplyScalar(Math.cos(a) * rad).addScaledVector(e2, Math.sin(a) * rad);
      fresh.push({ p: golgi.group.position.clone().addScaledVector(toPole, Rc * (0.2 + 0.015 * (j % 3))).add(side), seed: hash32(seed, 900 + j) });
    }
  }
  const coreRatio = SIZES.granuleCore.nm / SIZES.granule.nm;
  const tmp = new THREE.Vector3(), out = new THREE.Vector3(), sc = new THREE.Vector3();
  const d = [0, 0, 0];
  const stagger = (k, j, n) => smooth01(k * (1 + 0.5) - (j / Math.max(1, n)) * 0.5); // départs échelonnés
  // phases d'un granule libéré (u de 0 à 1) : arrimage, fusion (pore qui s'ouvre, granule aplati dans la
  // membrane), puis membrane incorporée ; le cœur se dissout à moins d'un rayon du pore ; le nuage s'écarte
  const phases = (u) => ({
    dock: smooth01(u / 0.45), fuse: smooth01((u - 0.45) / 0.3), melt: smooth01((u - 0.75) / 0.25),
    spread: smooth01((u - 0.5) / 0.5),
  });
  // granule dont le geste est nommé (« Exocytose ») : le dernier de la série
  const LEAD_AT = released.length - 1;
  const lead = released.length ? released.reduce((a, r) => (Math.abs(r.j - LEAD_AT) < Math.abs(a.j - LEAD_AT) ? r : a)) : null;
  // avancement du geste d'un granule libéré : échelonné ; celui du granule nommé couvre presque toute l'étape
  // (arrimage lent, puis fusion et nuage bien visibles)
  const relU = (r, rel) => (r === lead ? Math.min(1, Math.max(0, (rel - 0.02) / 1)) : stagger(rel, r.j, released.length));
  function update(state = {}) {
    const time = state.time ?? 0, motion = state.motion ?? 1;
    const rel = state.release ?? 0, re = state.restock ?? 0;
    gItems.forEach((g, i) => {
      drift3(time, g.seed, rg * 0.4 * motion, 0.1, d);
      tmp.set(g.p.x + d[0], g.p.y + d[1], g.p.z + d[2]);
      const r = releaseOf.get(i);
      if (r && rel > 0) {
        const u = relU(r, rel);
        const ph = phases(u);
        // s'arrime, puis s'ouvre dans la membrane plasmique : aplati le long de la normale, élargi dans le plan
        tmp.lerp(r.dock, ph.dock).lerp(r.surf, ph.fuse);
        const k = rg * (1 - ph.melt);
        setInstance(gMem, i, tmp, r.q, sc.set(k * (1 + 0.6 * ph.fuse), k * (1 + 0.6 * ph.fuse), k * (1 - 0.8 * ph.fuse)));
        // le cœur cristallin se dissout dès l'ouverture du pore (pH neutre) : il avance vers le pore et disparaît
        // à moins d'un rayon de granule de celui-ci
        out.copy(tmp).addScaledVector(r.n, rg * 0.5 * ph.fuse);
        setInstance(gCore, i, out, undefined, rg * coreRatio * (1 - ph.fuse));
        return;
      }
      setInstance(gMem, i, tmp, undefined, rg);
      setInstance(gCore, i, tmp, undefined, rg * coreRatio);
    });
    fresh.forEach((g, j) => {
      const k = stagger(re, j, fresh.length);
      drift3(time, g.seed, rg * 0.4 * motion, 0.1, d);
      tmp.set(g.p.x + d[0], g.p.y + d[1], g.p.z + d[2]);
      setInstance(gMem, granules + j, tmp, undefined, rg * k);
      setInstance(gCore, granules + j, tmp, undefined, rg * coreRatio * k);
    });
    for (let i = gItems.length; i < granules; i++) { setInstance(gMem, i, tmp.set(0, 0, 0), undefined, 0); setInstance(gCore, i, tmp, undefined, 0); }
    // nuage : les grains s'écartent du pore vers l'extérieur et s'estompent
    cloudItems.forEach((c, k) => {
      const u = rel > 0 ? relU(c.r, rel) : 0;
      const sp = phases(u).spread;
      tmp.copy(c.r.surf).addScaledVector(c.dir, rg * (0.2 + c.reach * sp));
      const on = sp > 0 && sp < 1 ? Math.sin(Math.PI * Math.min(1, sp * 1.6)) ** 0.5 * (1 - sp) : 0;
      setInstance(cloud, k, tmp, undefined, rg * 0.2 * c.size * on);
    });
    gMem.instanceMatrix.needsUpdate = gCore.instanceMatrix.needsUpdate = cloud.instanceMatrix.needsUpdate = true;
    golgi.update(state);
  }
  group.add(cloud);
  update({});
  // granule stocké le plus proche du site d'exocytose (repère d'étiquette posé sur un objet réel)
  const relC = released.reduce((a, r) => a.add(r.dock), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, released.length));
  const stored = gItems.filter((g, i) => !releaseOf.has(i)).reduce((a, g) => (!a || g.p.distanceTo(relC) < a.distanceTo(relC) ? g.p : a), null);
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
    /**
     * Geste d'exocytose nommé (granule de tête) pour un avancement `release` : écrit le pore dans `out` (repère de
     * la cellule) et renvoie 0..1 (1 pendant la fusion et la dispersion du nuage).
     */
    /** Centre courant du granule de tête (sans sa dérive) pendant son arrimage, dans `out` (repère de la cellule). */
    leadGranule(release, out) {
      if (!lead) return out.copy(relC);
      const u = release > 0 ? relU(lead, release) : 0;
      return out.copy(gItems[lead.i].p).lerp(lead.dock, phases(u).dock);
    },
    fusion(release, out) {
      if (!lead) return 0;
      out.copy(lead.surf);
      const u = release > 0 ? relU(lead, release) : 0;
      return smooth01((u - 0.35) / 0.12) * (1 - smooth01((u - 0.9) / 0.1));
    },
    anchors: {
      nucleus: nucleusCenter.clone(), nucleusRadius: Rn, golgi: golgi.group.position.clone(), pole: pole.clone(),
      er: nucleusCenter.clone().add(v3(Rn * 1.3, Rn * 0.3, Rn * 0.6)), radius: Rc,
      // exocytose : centre des points d'arrimage ; reconstitution : centre des granules neufs
      release: released.reduce((a, r) => a.add(r.dock), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, released.length)),
      restock: fresh.reduce((a, r) => a.add(r.p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, fresh.length)),
      // repères d'étiquettes posés sur des objets : un granule stocké près du site d'exocytose, un granule neuf
      storedGranule: (stored ?? relC).clone(), freshGranule: (fresh[0]?.p ?? golgi.group.position).clone(),
      // granule dont l'exocytose est nommée : point de fusion sur la membrane et normale sortante
      fusion: (lead?.surf ?? relC).clone(), fusionNormal: (lead?.n ?? v3(0, 0, 1)).clone(),
      // ce même granule pendant son arrimage (cadrage : entre sa place et son point d'arrimage)
      leadGranule: lead ? gItems[lead.i].p.clone().lerp(lead.dock, 0.5) : relC.clone(),
    },
    granuleCount: gItems.length,
    update,
    pickKey: 'molecules.items.betaCell',
    pickables: [[membrane, 'molecules.items.betaCell'], [nucleus, 'molecules.items.nucleus'], [er, 'molecules.items.erMembrane'],
      [gMem, 'molecules.items.granule'], [gCore, 'molecules.items.granule'], [cloud, 'molecules.items.exocytosis'], [pores, 'molecules.items.nuclearPore'], [pathPore, 'molecules.items.nuclearPore'], [ribos, 'molecules.items.erMembrane'], ...golgi.pickables],
    dispose() {
      if (nucleus.geometry !== nucGeo) releaseGeometry(nucGeo); // forme entière gardée pour openPore
      disposeObject(group);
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

