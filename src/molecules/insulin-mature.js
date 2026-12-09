/**
 * Insuline mature à partir des coordonnées réelles de PDB 1MSO, assemblage 1 (hexamère T6) :
 * src/data/insulin-structure.js (généré par tools/gen-insulin-structure.mjs).
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   insulinTrace({ monomer = 0 })  → { A: Vector3[], B: Vector3[], sg: { 'A6': Vector3, … } } en nm,
 *                                    centré sur le monomère (pur, sert au repliement stylisé de la proinsuline)
 *   hexamerTrace()                 → { monomers: [{ A, B, sg, center }], zinc: Vector3[] } en nm, axe d'ordre 3 = +y
 *   createInsulin(style, { form: 'monomer' | 'hexamer', seed }) → {
 *     group, update(state), anchors, pickables, pickKey, dispose()
 *   }
 *   state = {
 *     time, motion,
 *     dissociate = 0,  // hexamère : 0 assemblé → 1 six monomères écartés (≤ 1,5 × le rayon, basculement amorti),
 *                      // zinc et liaisons de coordination effacés
 *     bridges = 1,     // ponts disulfure visibles 0..1
 *     beads = 0,       // perles des carbones α (gros plan) 0..1 ; le tracé lissé reste toujours visible
 *   }
 *
 * Représentation : tracé lissé (tube) passant par les carbones α de chaque chaîne (A vert, B orange) ;
 * ponts A6–A11, A7–B7, A20–B19 (src/data/insulin.js) en bâtonnets blancs Cα–S–S–Cα avec halo ;
 * chaîne latérale de l'His B10 (Cα → NE2) et, dans l'hexamère, ses liaisons au zinc (trois His B10 par
 * Zn, zincHis du fichier) ; deux ions zinc sur l'axe (et non six : piège du fichier d'assemblage, §4.1).
 * Échelle réelle (SCENE_UNITS_PER_NM) ; le zinc est grossi (SCALE_CHEATS « zincSphere »).
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { INSULIN_STRUCTURE } from '../data/insulin-structure.js';
import { DISULFIDES } from '../data/insulin.js';
import { nm, ZINC_RADIUS_NM } from './scale.js';
import { setInstance, hideInstance, disposeObject, bodyDrift, clamp01, smooth01, aminoAcidGeometry, sharedGeometry, TubeStrip } from './util.js';
import { roleInstanced, roleMesh, DENSE } from './roles.js';

const A_TO_NM = 0.1;
const byId = new Map(INSULIN_STRUCTURE.chains.map((c) => [c.id, c]));

function chainPoints(chain) {
  const out = [];
  for (let i = 0; i < chain.ca.length; i += 3) out.push(new THREE.Vector3(chain.ca[i], chain.ca[i + 1], chain.ca[i + 2]).multiplyScalar(A_TO_NM));
  return out;
}

// Repère de l'hexamère : l'axe d'ordre 3 du fichier (z) devient +y ; origine au milieu des deux zinc.
const zmid = (INSULIN_STRUCTURE.zinc[0][2] + INSULIN_STRUCTURE.zinc[1][2]) / 2;
const toHex = (v) => new THREE.Vector3(v.x, v.z - zmid * A_TO_NM, -v.y);

function monomerTrace(m, transform) {
  const a = byId.get(m.a), b = byId.get(m.b);
  const A = chainPoints(a).map(transform), B = chainPoints(b).map(transform);
  const sg = {};
  for (const [n, p] of Object.entries(a.sg)) sg[`A${n}`] = transform(new THREE.Vector3(...p).multiplyScalar(A_TO_NM));
  for (const [n, p] of Object.entries(b.sg)) sg[`B${n}`] = transform(new THREE.Vector3(...p).multiplyScalar(A_TO_NM));
  const his = {};
  for (const [n, p] of Object.entries(b.his ?? {})) his[`B${n}`] = transform(new THREE.Vector3(...p).multiplyScalar(A_TO_NM));
  const center = [...A, ...B].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / (A.length + B.length));
  return { A, B, sg, his, center, chains: { a: m.a, b: m.b } };
}

/** Trace d'un monomère, centrée sur lui-même (nm). */
export function insulinTrace({ monomer = 0 } = {}) {
  const t = monomerTrace(INSULIN_STRUCTURE.monomers[monomer], toHex);
  const c = t.center.clone();
  const shift = (p) => p.clone().sub(c);
  return { A: t.A.map(shift), B: t.B.map(shift), sg: Object.fromEntries(Object.entries(t.sg).map(([k, p]) => [k, shift(p)])),
    his: Object.fromEntries(Object.entries(t.his).map(([k, p]) => [k, shift(p)])) };
}

/** Trace de l'hexamère (nm), axe d'ordre 3 = +y. */
export function hexamerTrace() {
  return {
    monomers: INSULIN_STRUCTURE.monomers.map((m) => monomerTrace(m, toHex)),
    zinc: INSULIN_STRUCTURE.zinc.map((z) => toHex(new THREE.Vector3(...z).multiplyScalar(A_TO_NM))),
    zincHis: INSULIN_STRUCTURE.zincHis ?? [],
  };
}

export function createInsulin(style, { form = 'hexamer', seed = 71 } = {}) {
  const hex = form === 'hexamer' ? hexamerTrace() : null;
  const monomers = hex ? hex.monomers : [{ ...insulinTrace(), center: new THREE.Vector3() }];
  const zinc = hex ? hex.zinc : [];
  const U = nm(1); // nm → unités
  const group = new THREE.Group();
  group.name = `insulin:${form}`;
  const body = new THREE.Group();
  group.add(body);

  const tubeR = nm(0.12);
  const beadR = nm(0.21); // perles nettement plus larges que le tube : billes, pas des disques posés dessus
  const beadGeo = aminoAcidGeometry('smooth');
  const rodGeo = sharedGeometry('rod:centered', () => new THREE.CylinderGeometry(1, 1, 1, 10, 1));
  const Y = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), mid = new THREE.Vector3(), dv = new THREE.Vector3();
  const rod = (mesh, i, a, b, r) => {
    dv.subVectors(b, a);
    const len = dv.length();
    q.setFromUnitVectors(Y, dv.multiplyScalar(1 / Math.max(len, 1e-9)));
    setInstance(mesh, i, mid.addVectors(a, b).multiplyScalar(0.5), q, sc.set(r, len, r));
  };
  const pickables = [];

  // Monomères : géométrie fixe dans le repère du monomère (centré) ; seul le groupe bouge
  const mons = monomers.map((m, mi) => {
    const g = new THREE.Group();
    g.name = `insulin:monomer${mi}`;
    const c = m.center.clone().multiplyScalar(U);
    const loc = (v) => v.clone().multiplyScalar(U).sub(c);
    const A = m.A.map(loc), B = m.B.map(loc);
    const tubes = [['chainA', A], ['chainB', B]].map(([role, pts]) => {
      const t = new TubeStrip(pts.length, { radial: 10, sub: 4, bump: 0.16, seed: seed + mi * 3 + role.length });
      t.update(pts, pts.length, () => tubeR);
      t.geometry.computeBoundingSphere();
      const mesh = style.mesh(t.geometry, role, DENSE);
      mesh.name = `insulin:${role}`;
      pickables.push([mesh, `molecules.items.${role}`]);
      return mesh;
    });
    const aB = style.instanced(beadGeo, 'chainA', A.length, DENSE);
    const bB = style.instanced(beadGeo, 'chainB', B.length, DENSE);
    pickables.push([aB, 'molecules.items.chainA'], [bB, 'molecules.items.chainB']);
    // ponts : Cα–S, S–S, S–Cα (src/data/insulin.js donne les cystéines appariées)
    const rods = style.instanced(rodGeo, 'disulfide', DISULFIDES.length * 3);
    const halos = style.instanced(rodGeo, 'disulfideHalo', DISULFIDES.length * 3, { opacity: 0.15 });
    const segs = [];
    const caOf = (label) => (label[0] === 'A' ? A : B)[Number(label.slice(1)) - 1];
    for (const d of DISULFIDES) {
      const [l1, l2] = d.chain;
      const s1 = loc(m.sg[l1]), s2 = loc(m.sg[l2]);
      segs.push([caOf(l1), s1], [s1, s2], [s2, caOf(l2)]);
    }
    pickables.push([rods, 'molecules.items.disulfide'], [halos, 'molecules.items.disulfide']);
    // His B10 : chaîne latérale Cα → NE2 (tient le zinc dans l'hexamère)
    const his = style.instanced(rodGeo, 'chainB', 1, DENSE);
    const ne2 = m.his?.B10 ? loc(m.his.B10) : null;
    if (ne2) rod(his, 0, B[9], ne2, nm(0.08)); else hideInstance(his, 0);
    pickables.push([his, 'molecules.items.hisB10']);
    g.add(...tubes, aB, bB, rods, halos, his);
    g.position.copy(c);
    body.add(g);
    // direction radiale (hexamère) pour la dissociation
    const radial = new THREE.Vector3(c.x, 0, c.z);
    if (radial.lengthSq() > 1e-9) radial.normalize();
    const tiltAxis = new THREE.Vector3().crossVectors(Y, radial).normalize();
    return { g, c, A, B, aB, bB, rods, halos, his, radial, tiltAxis, ne2, segs, lastBr: -1 };
  });

  // Zinc et coordination (hexamère)
  let zMesh = null, coord = null;
  const coordPairs = [];
  if (zinc.length) {
    zMesh = roleInstanced(style, aminoAcidGeometry('smooth'), 'zinc', zinc.length);
    zMesh.name = 'insulin:zinc';
    const zh = hex.zincHis;
    const chainToMon = new Map(monomers.map((m, i) => [m.chains.b, i]));
    zh.forEach((list, zi) => list.forEach((h) => { const mi = chainToMon.get(h.chain); if (mi != null && mons[mi].ne2) coordPairs.push({ zi, mi }); }));
    coord = roleInstanced(style, rodGeo, 'zinc', Math.max(1, coordPairs.length));
    coord.name = 'insulin:zincCoordination';
    body.add(zMesh, coord);
    pickables.push([zMesh, 'molecules.items.zinc'], [coord, 'molecules.items.zinc']);
  }
  const hexR = hex ? Math.max(...mons.map((m) => Math.hypot(m.c.x, m.c.z))) + nm(1.4) : nm(1.5);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const tmp = new THREE.Vector3(), nw = new THREE.Vector3(), zw = new THREE.Vector3();

  function update(state = {}) {
    bodyDrift(state, seed, drift, 0.01);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    const k = smooth01(state.dissociate ?? 0);
    const br = clamp01(state.bridges ?? 1);
    const bk = clamp01(state.beads ?? 0);
    for (const m of mons) {
      // écartement radial borné (l'ensemble reste ≤ 1,5 × son rayon) ; basculement amorti autour de la tangente
      const tilt = 0.3 * k + 0.1 * Math.sin(Math.PI * 2.5 * k) * (1 - k);
      m.g.position.copy(m.c).addScaledVector(m.radial, 0.32 * hexR * k).addScaledVector(Y, m.c.y * 0.35 * k);
      m.g.quaternion.setFromAxisAngle(m.tiltAxis.lengthSq() > 0 ? m.tiltAxis : Y, tilt);
      if (br !== m.lastBr) {
        // les ponts apparaissent en s'épaississant
        // halo seulement sur la liaison S–S (segment du milieu) : pas de grosse tache lumineuse (E-B01)
        m.segs.forEach(([p1, p2], i) => {
          rod(m.rods, i, p1, p2, nm(i % 3 === 1 ? 0.07 : 0.05) * br);
          // halo ≤ 1,5 × le tube : discret
          if (i % 3 === 1) rod(m.halos, i, p1, p2, nm(0.11) * br); else hideInstance(m.halos, i);
        });
        m.rods.instanceMatrix.needsUpdate = m.halos.instanceMatrix.needsUpdate = true;
        m.lastBr = br;
      }
      m.rods.visible = m.halos.visible = br > 0.01;
      m.aB.visible = m.bB.visible = bk > 0;
      if (bk > 0) {
        m.A.forEach((v, i) => setInstance(m.aB, i, v, undefined, beadR * bk));
        m.B.forEach((v, i) => setInstance(m.bB, i, v, undefined, beadR * bk));
        m.aB.instanceMatrix.needsUpdate = m.bB.instanceMatrix.needsUpdate = true;
      }
    }
    if (zMesh) {
      const zk = 1 - smooth01(k / 0.5);
      zinc.forEach((z, i) => setInstance(zMesh, i, tmp.copy(z).multiplyScalar(U), undefined, nm(ZINC_RADIUS_NM) * Math.max(zk, 1e-4)));
      zMesh.instanceMatrix.needsUpdate = true;
      zMesh.visible = zk > 0;
      body.updateMatrixWorld(true);
      coordPairs.forEach(({ zi, mi }, i) => {
        const m = mons[mi];
        nw.copy(m.ne2).applyQuaternion(m.g.quaternion).add(m.g.position);
        zw.copy(zinc[zi]).multiplyScalar(U);
        if (zk <= 0) hideInstance(coord, i); else rod(coord, i, nw, zw, nm(0.045) * zk);
      });
      coord.instanceMatrix.needsUpdate = true;
      coord.visible = zk > 0;
    }
  }
  update({});

  return {
    group, form,
    anchors: { center: new THREE.Vector3(), zinc: zinc.map((z) => z.clone().multiplyScalar(U)), radius: hexR },
    update,
    pickKey: form === 'hexamer' ? 'molecules.items.insulinHexamer' : 'molecules.items.insulinMonomer',
    pickables,
    dispose() { disposeObject(group); },
  };
}
