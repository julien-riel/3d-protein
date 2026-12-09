/**
 * Membranes et grands ensembles : pore nucléaire, enveloppe nucléaire, membrane du RE avec ribosomes
 * arrimés, saccule du Golgi, granule de sécrétion, cellule β simplifiée.
 * Membranes : voiles translucides à deux liserés (bicouche suggérée, DIRECTION-ARTISTIQUE §2.6).
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createNuclearPore(style, { seed }) → { group, update(state), anchors: { center, cytoplasmic, nucleoplasmic }, pickables, dispose() }
 *     Complexe du pore à symétrie d'ordre 8 (facts nuclearPoreSymmetry), diamètre et canal de facts.js ;
 *     anneaux cytoplasmique, central et nucléoplasmique, filaments cytoplasmiques, panier nucléaire.
 *     Repère : axe du pore = y ; cytoplasme +y, noyau −y ; centre à l'origine.
 *
 *   createNuclearEnvelope(style, { radius = 40, pores = 4, seed }) → { group, update(state), pores: [{ center }], anchors, pickables, dispose() }
 *     Double membrane (externe y = +gap/2, interne y = −gap/2) percée de pores, raccordée par la membrane du pore.
 *
 *   createErMembrane(style, { size = 26, ribosomes = 5, seed }) → { group, update(state), sites: [{ position, quaternion }], pickables, dispose() }
 *     Membrane du RE (y ∈ [−0,45 ; 0,45], cytosol +y, lumière −y), translocons Sec61 et ribosomes arrimés
 *     (sortie du tunnel alignée sur le canal). sites[k] : pose du ribosome k (repère local du ribosome).
 *
 *   createGolgi(style, { cisternae = 5, radius = 9, seed }) → { group, update(state), anchors: { cis, trans }, pickables, dispose() }
 *     Saccules empilés et courbés, rebords renflés, vésicules qui bourgeonnent (forme et taille stylisées).
 *
 *   createGranule(style, { diameter (nm, facts), seed }) → { group, update(state), anchors, pickables, dispose() }
 *     state.maturity 0..1 : 0 granule immature (manteau de clathrine, proinsuline diffuse) →
 *     1 granule mature (cœur dense cristallin, peptide C dans le halo). Cœur : 200 nm (facts granuleCoreDiameter).
 *
 *   createBetaCell(style, { diameter = 40, granules = 260, seed }) → { group, update(state), anchors, scale, pickables, dispose() }
 *     Vue d'ensemble à SON échelle propre (scale.unitsPerUm) : membrane plasmique, noyau et pores,
 *     RE rugueux, Golgi, granules (diamètre relatif réel ; nombre réduit, SCALE_CHEATS).
 *
 *   state commun : { time, motion } (agitation lente).
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { fact } from '../data/facts.js';
import { SIZES, nm } from './scale.js';
import { meshSdf, ellipsoid, torus, smoothUnion } from './sdf.js';
import { sharedGeometry, disposeObject, bodyDrift, setInstance, smooth01, clamp01, bumpGrid } from './util.js';
import { blobGeometry } from '../style/shapes.js';
import { roleMesh, roleInstanced } from './roles.js';
import { ribosomeGeometries, ribosomeLayout } from './ribosome.js';
import { factorGeometry, FACTOR_INFO } from './factors.js';
import { createRng, drift3, hash32 } from '../core/rng.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SYMMETRY = fact('nuclearPoreSymmetry').value;
const MEMBRANE_THICK = 0.9; // bicouche du RE et de l'enveloppe : épaisseur stylisée (unités)

/** Voile plan percé de trous circulaires (bords rabattus sur le cercle), relief léger. */
function perforatedSheet({ radius, holes = [], holeRadius = 0, segments = 140, ripple = 0.25, seed = 3 }) {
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
    v.y += noise(v.x, v.z) * fade;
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
  const distal = sharedGeometry('npc:distal', () => bumpGrid(new THREE.TorusGeometry(ringR - 3.6 - 0.4, 0.42, 10, 64).rotateX(Math.PI / 2), 0.08, 94));
  const parts = [
    { key: 'spoke', geo: spoke, poses: [] },
    { key: 'ringCyto', geo: ring, poses: [] },
    { key: 'ringNuc', geo: ring, poses: [] },
    { key: 'filament', geo: filament, poses: [] },
    { key: 'basket', geo: basket, poses: [] },
    { key: 'distal', geo: distal, poses: [{ p: v3(0, -gap / 2 - 1.0 - 7.0, 0), q: new THREE.Quaternion() }] },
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
  }
  return { parts, dims: { R, rc, gap, ringR } };
}

function buildPores(style, centers, { seed = 91 } = {}) {
  const { parts, dims } = poreParts();
  const group = new THREE.Group();
  const meshes = parts.map((part) => {
    const n = part.poses.length * centers.length;
    const m = style.instanced(part.geo, 'nuclearPore', n);
    m.name = `npc:${part.key}`;
    let i = 0;
    for (const c of centers) for (const ps of part.poses) setInstance(m, i++, ps.p.clone().add(c), ps.q, 1);
    m.instanceMatrix.needsUpdate = true;
    group.add(m);
    return m;
  });
  return { group, meshes, dims };
}

export function createNuclearPore(style, { seed = 91 } = {}) {
  const group = new THREE.Group();
  group.name = 'nuclearPore';
  const body = new THREE.Group();
  group.add(body);
  const pores = buildPores(style, [v3(0, 0, 0)], { seed });
  body.add(pores.group);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const { gap } = pores.dims;
  return {
    group, dims: pores.dims,
    anchors: { center: v3(0, 0, 0), cytoplasmic: v3(0, gap / 2 + 2, 0), nucleoplasmic: v3(0, -gap / 2 - 2, 0) },
    update(state = {}) { bodyDrift(state, seed, drift, 0.02); body.position.copy(drift.p); },
    pickKey: 'molecules.items.nuclearPore',
    pickables: pores.meshes.map((m) => [m, 'molecules.items.nuclearPore']),
    dispose() { disposeObject(group); },
  };
}

export function createNuclearEnvelope(style, { radius = 40, pores = 4, seed = 95 } = {}) {
  const R = createRng(seed);
  const { R: poreR, gap, ringR } = poreDims();
  const centers = [];
  for (let tries = 0; centers.length < pores && tries < 400; tries++) {
    const c = v3(R.range(-1, 1) * (radius - poreR * 1.3), 0, R.range(-1, 1) * (radius - poreR * 1.3));
    if (centers.every((o) => o.distanceTo(c) > poreR * 2.6)) centers.push(c);
  }
  const holeR = ringR + 1.2;
  const group = new THREE.Group();
  group.name = 'nuclearEnvelope';
  const outerGeo = perforatedSheet({ radius, holes: centers, holeRadius: holeR + gap / 2, seed: seed + 1 });
  const innerGeo = perforatedSheet({ radius, holes: centers, holeRadius: holeR + gap / 2, seed: seed + 2 });
  const outer = style.mesh(outerGeo, 'nuclearEnvelope');
  const inner = style.mesh(innerGeo, 'nuclearEnvelope');
  outer.position.y = gap / 2;
  inner.position.y = -gap / 2;
  outer.name = 'envelope:outer';
  inner.name = 'envelope:inner';
  // membrane du pore : demi-tore qui relie les deux membranes autour de chaque pore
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
  centers.forEach((c, i) => setInstance(poreMembranes, i, c, undefined, 1));
  poreMembranes.instanceMatrix.needsUpdate = true;
  const npcs = buildPores(style, centers, { seed });
  group.add(outer, inner, poreMembranes, npcs.group);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  return {
    group,
    pores: centers.map((c) => ({ center: c.clone(), cytoplasmic: c.clone().setY(gap / 2 + 2), nucleoplasmic: c.clone().setY(-gap / 2 - 2) })),
    anchors: { cytoplasmSide: v3(0, 1, 0), nucleusSide: v3(0, -1, 0) },
    update(state = {}) { bodyDrift(state, seed, drift, 0.02); npcs.group.position.copy(drift.p); },
    pickKey: 'molecules.items.nuclearEnvelope',
    pickables: [[outer, 'molecules.items.nuclearEnvelope'], [inner, 'molecules.items.nuclearEnvelope'], [poreMembranes, 'molecules.items.nuclearEnvelope'],
      ...npcs.meshes.map((m) => [m, 'molecules.items.nuclearPore'])],
    dispose() { disposeObject(group); },
  };
}

// ── RE rugueux ────────────────────────────────────────────────────────────────────────────────
export function createErMembrane(style, { size = 26, ribosomes = 5, seed = 101 } = {}) {
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'erMembrane';
  const top = style.mesh(perforatedSheet({ radius: size, segments: 90, ripple: 0.3, seed }), 'erMembrane');
  const bottom = style.mesh(perforatedSheet({ radius: size, segments: 90, ripple: 0.3, seed }), 'erMembrane');
  top.position.y = MEMBRANE_THICK / 2;
  bottom.position.y = -MEMBRANE_THICK / 2;
  group.add(top, bottom);

  // Sites d'arrimage : Sec61 dans la membrane, ribosome au-dessus, sortie du tunnel sur le canal
  const L = ribosomeLayout();
  const sites = [];
  for (let tries = 0; sites.length < ribosomes && tries < 500; tries++) {
    const c = v3(R.range(-1, 1) * size * 0.7, 0, R.range(-1, 1) * size * 0.7);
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
    anchors: { cytosolSide: v3(0, 1, 0), lumenSide: v3(0, -1, 0), thickness: MEMBRANE_THICK },
    update,
    pickKey: 'molecules.items.erMembrane',
    pickables: [[top, 'molecules.items.erMembrane'], [bottom, 'molecules.items.erMembrane'], [small, 'molecules.items.ribosome40S'],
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

export function createGolgi(style, { cisternae = 5, radius = 9, seed = 111 } = {}) {
  const group = new THREE.Group();
  group.name = 'golgi';
  const thick = radius * 0.035, step = radius * 0.16, bend = 0.018 * (9 / radius);
  const meshes = [];
  for (let k = 0; k < cisternae; k++) {
    const r = radius * (1 - 0.06 * Math.abs(k - (cisternae - 1) / 2));
    const geo = sharedGeometry(`golgi:${r.toFixed(3)}:${thick.toFixed(3)}:${bend.toFixed(4)}:${k}`, () => meshSdf(cisternaSdf(r, thick, bend), {
      bounds: [[-r - thick * 2, -thick * 3 - bend * r * r, -r * 0.8 - thick * 2], [r + thick * 2, thick * 3, r * 0.8 + thick * 2]],
      res: 90, bumps: [{ freq: 0.5, amp: thick * 0.3 }], seed: seed + k,
    }));
    const m = style.mesh(geo, 'golgiMembrane');
    m.position.y = (k - (cisternae - 1) / 2) * step;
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
    const rr = radius * R.range(0.98, 1.15);
    const y = (k - (cisternae - 1) / 2) * step - bend * rr * rr * 0.9 + R.range(-0.3, 0.3);
    vesicles.push({ p: v3(Math.cos(a) * rr, y, Math.sin(a) * rr * 0.8), r: radius * R.range(0.04, 0.07), seed: hash32(seed, i) });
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
export function createGranule(style, { diameter = SIZES.granule.nm, seed = 121, content = 220 } = {}) {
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

  // Cœur dense : cristal d'hexamères insuline-zinc (masse facettée)
  const coreGeo = sharedGeometry(`granule:core:${coreR.toFixed(2)}`, () => {
    const g = new THREE.IcosahedronGeometry(coreR, 2); // non indexée : facettes
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + 0.08 * Math.sin(v.x * 0.7 + 1.3) * Math.cos(v.y * 0.6) + 0.05 * Math.sin(v.z * 1.1);
      p.setXYZ(i, v.x * k, v.y * k * 0.92, v.z * k);
    }
    g.computeVertexNormals(); // facettes : normales plates (aspect cristallin)
    return g;
  });
  const core = style.mesh(coreGeo, 'granuleCore');
  core.name = 'granule:core';
  body.add(core);

  // Contenu : particules de proinsuline (partie insuline orange + peptide C lavande accroché)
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
      setInstance(ins, i, p, undefined, Math.max(sIns, 1e-4));
      p2.copy(p).addScaledVector(it.side, 1.1 * (1 - cond)).lerp(it.halo, cond).add(v3(d[1], d[2], d[0]));
      setInstance(cpep, i, p2, undefined, it.size);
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
export function createBetaCell(style, { diameter = 40, granules = 260, seed = 131 } = {}) {
  const cellUm = SIZES.betaCell.nm / 1000;
  const unitsPerUm = diameter / cellUm;
  const Rc = diameter / 2;
  const Rn = (SIZES.nucleus.nm / 1000) * unitsPerUm / 2;
  const rg = (SIZES.granule.nm / 1000) * unitsPerUm / 2;
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'betaCell';
  const nucleusCenter = v3(-Rc * 0.18, -Rc * 0.05, 0);

  const cellGeo = sharedGeometry(`cell:${Rc}`, () => blobGeometry({ detail: 48, seed: 13, radii: [Rc, Rc * 0.86, Rc * 0.92], lobes: [{ dir: [1, 0.3, 0.2], amp: Rc * 0.06, width: 0.3 }], bumps: [{ freq: 1.1, amp: 0.035 }, { freq: 2.6, amp: 0.012 }] }));
  const membrane = roleMesh(style, cellGeo, 'plasmaMembrane');
  membrane.name = 'cell:membrane';
  const nucGeo = sharedGeometry(`cell:nucleus:${Rn}`, () => blobGeometry({ detail: 36, seed: 17, radii: [Rn, Rn * 0.9, Rn * 0.95], bumps: [{ freq: 1.3, amp: 0.025 }] }));
  const nucleus = style.mesh(nucGeo, 'nuclearEnvelope');
  nucleus.position.copy(nucleusCenter);
  const nucleusIn = style.mesh(nucGeo, 'nuclearEnvelope');
  nucleusIn.position.copy(nucleusCenter);
  nucleusIn.scale.setScalar(0.96);
  nucleus.name = 'cell:nucleus';
  group.add(membrane, nucleus, nucleusIn);

  // pores nucléaires en points
  const poreN = 70;
  const pores = style.instanced(sharedGeometry('cell:pore', () => new THREE.TorusGeometry(1, 0.45, 6, 12)), 'nuclearPore', poreN);
  for (let i = 0; i < poreN; i++) {
    const n = v3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize();
    setInstance(pores, i, n.clone().multiplyScalar(Rn * 0.99).add(nucleusCenter), new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), n), Rn * 0.035);
  }
  pores.instanceMatrix.needsUpdate = true;
  group.add(pores);

  // RE rugueux : feuillets concentriques autour du noyau, ponctués de ribosomes
  const erGeo = sharedGeometry(`cell:er:${Rn}`, () => {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const rr = Rn * (1.18 + k * 0.12);
      const g = new THREE.SphereGeometry(rr, 40, 20, -0.4 + k * 0.5, 2.2 - k * 0.2, 0.7 + k * 0.1, 1.4 - k * 0.15);
      g.deleteAttribute('uv');
      parts.push(g);
    }
    return mergeGeos(parts);
  });
  const er = style.mesh(erGeo, 'erMembrane');
  er.position.copy(nucleusCenter);
  er.rotation.y = 0.6;
  er.name = 'cell:er';
  group.add(er);
  const riboN = 500;
  const ribos = roleInstanced(style, sharedGeometry('cell:ribo', () => new THREE.IcosahedronGeometry(1, 0)), 'ribosomeMarker', riboN);
  const pos = erGeo.attributes.position;
  for (let i = 0; i < riboN; i++) {
    const j = R.int(0, pos.count - 1);
    const pnt = v3(pos.getX(j), pos.getY(j), pos.getZ(j)).applyEuler(er.rotation).add(nucleusCenter);
    setInstance(ribos, i, pnt, undefined, Rc * 0.006);
  }
  ribos.instanceMatrix.needsUpdate = true;
  group.add(ribos);

  // Golgi : petits saccules empilés, au-delà du RE
  const golgi = createGolgi(style, { cisternae: 4, radius: Rc * 0.16, seed: seed + 5 });
  golgi.group.position.set(Rc * 0.42, Rc * 0.12, Rc * 0.1);
  golgi.group.rotation.set(0.3, 0.5, -0.9);
  group.add(golgi.group);

  // Granules : membrane + cœur dense (diamètre relatif réel), plutôt vers la périphérie
  const gMem = style.instanced(sharedGeometry('cell:granule', () => blobGeometry({ detail: 4, seed: 19, radii: [1, 1, 1], bumps: [{ freq: 2, amp: 0.04 }] })), 'granuleMembrane', granules);
  const gCore = style.instanced(sharedGeometry('cell:granuleCore', () => new THREE.IcosahedronGeometry(1, 1)), 'granuleCore', granules);
  gMem.name = 'cell:granules';
  gCore.name = 'cell:granuleCores';
  pores.name = 'cell:pores';
  ribos.name = 'cell:ribosomes';
  const gItems = [];
  for (let tries = 0; gItems.length < granules && tries < granules * 40; tries++) {
    const p = v3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).multiply(v3(Rc * 0.92, Rc * 0.8, Rc * 0.86));
    const e = (p.x / (Rc * 0.92)) ** 2 + (p.y / (Rc * 0.8)) ** 2 + (p.z / (Rc * 0.86)) ** 2;
    if (e > 0.85 || e < 0.25 * R.next()) continue;
    if (p.distanceTo(nucleusCenter) < Rn * 1.12 + rg * 2) continue; // hors du noyau et de son enveloppe
    if (p.distanceTo(golgi.group.position) < Rc * 0.2) continue;
    gItems.push({ p, seed: hash32(seed, gItems.length) });
  }
  group.add(gMem, gCore);
  const tmp = new THREE.Vector3();
  const d = [0, 0, 0];
  function update(state = {}) {
    const time = state.time ?? 0, motion = state.motion ?? 1;
    gItems.forEach((g, i) => {
      drift3(time, g.seed, rg * 0.6 * motion, 0.1, d);
      tmp.copy(g.p).add(v3(d[0], d[1], d[2]));
      setInstance(gMem, i, tmp, undefined, rg);
      setInstance(gCore, i, tmp, undefined, rg * (SIZES.granuleCore.nm / SIZES.granule.nm));
    });
    for (let i = gItems.length; i < granules; i++) { setInstance(gMem, i, tmp.set(0, 0, 0), undefined, 0); setInstance(gCore, i, tmp, undefined, 0); }
    gMem.instanceMatrix.needsUpdate = gCore.instanceMatrix.needsUpdate = true;
    golgi.update(state);
  }
  update({});
  return {
    group,
    scale: { unitsPerUm, nmPerUnit: 1000 / unitsPerUm },
    anchors: { nucleus: nucleusCenter.clone(), golgi: golgi.group.position.clone(), radius: Rc },
    update,
    pickKey: 'molecules.items.betaCell',
    pickables: [[membrane, 'molecules.items.betaCell'], [nucleus, 'molecules.items.nucleus'], [er, 'molecules.items.erMembrane'],
      [gMem, 'molecules.items.granule'], [pores, 'molecules.items.nuclearPore'], ...golgi.pickables],
    dispose() { disposeObject(group); },
  };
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

