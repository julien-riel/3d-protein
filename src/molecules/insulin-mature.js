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
 *   state = { time, motion, dissociate = 0 (hexamère : 0 assemblé, 1 six monomères écartés, zinc effacé),
 *             bridges = 1 (ponts disulfure visibles 0..1) }
 *
 * Représentation : un carbone α = une perle (chaîne A vert clair, chaîne B orange), soufres reliés
 * par des bâtonnets lumineux (ponts A6–A11, A7–B7, A20–B19 lus dans src/data/insulin.js), deux ions
 * zinc sur l'axe (et non six : piège du fichier d'assemblage, §4.1). Échelle réelle (SCENE_UNITS_PER_NM).
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { INSULIN_STRUCTURE } from '../data/insulin-structure.js';
import { DISULFIDES } from '../data/insulin.js';
import { nm } from './scale.js';
import { setInstance, disposeObject, bodyDrift, clamp01, smooth01, aminoAcidGeometry, sharedGeometry } from './util.js';
import { roleInstanced } from './roles.js';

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
  const center = [...A, ...B].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / (A.length + B.length));
  return { A, B, sg, center };
}

/** Trace d'un monomère, centrée sur lui-même (nm). */
export function insulinTrace({ monomer = 0 } = {}) {
  const t = monomerTrace(INSULIN_STRUCTURE.monomers[monomer], toHex);
  const c = t.center.clone();
  const shift = (p) => p.clone().sub(c);
  return { A: t.A.map(shift), B: t.B.map(shift), sg: Object.fromEntries(Object.entries(t.sg).map(([k, p]) => [k, shift(p)])) };
}

/** Trace de l'hexamère (nm), axe d'ordre 3 = +y. */
export function hexamerTrace() {
  return {
    monomers: INSULIN_STRUCTURE.monomers.map((m) => monomerTrace(m, toHex)),
    zinc: INSULIN_STRUCTURE.zinc.map((z) => toHex(new THREE.Vector3(...z).multiplyScalar(A_TO_NM))),
  };
}

export function createInsulin(style, { form = 'hexamer', seed = 71 } = {}) {
  const monomers = form === 'hexamer' ? hexamerTrace().monomers : [{ ...insulinTrace(), center: new THREE.Vector3() }];
  const zinc = form === 'hexamer' ? hexamerTrace().zinc : [];
  const nA = monomers.reduce((s, m) => s + m.A.length, 0);
  const nB = monomers.reduce((s, m) => s + m.B.length, 0);
  const group = new THREE.Group();
  group.name = `insulin:${form}`;
  const body = new THREE.Group();
  group.add(body);

  const beadR = nm(0.15); // perle de 0,3 nm : les Cα (≈ 0,38 nm d'écart) restent distincts (gelée translucide : un chevauchement sature)
  const geo = aminoAcidGeometry('smooth');
  const aMesh = style.instanced(geo, 'chainA', nA);
  const bMesh = style.instanced(geo, 'chainB', nB);
  aMesh.name = 'insulin:chainA';
  bMesh.name = 'insulin:chainB';
  // ponts disulfure : bâtonnets lumineux + halo
  const rodGeo = sharedGeometry('rod:unit', () => new THREE.CylinderGeometry(1, 1, 1, 10, 1).translate(0, 0.5, 0));
  const nBr = DISULFIDES.length * monomers.length;
  const rods = style.instanced(rodGeo, 'disulfide', nBr);
  const halos = style.instanced(rodGeo, 'disulfideHalo', nBr, { opacity: 0.3 });
  rods.name = 'insulin:disulfides';
  body.add(aMesh, bMesh, rods, halos);
  let zMesh = null;
  if (zinc.length) {
    zMesh = roleInstanced(style, aminoAcidGeometry('smooth'), 'zinc', zinc.length);
    zMesh.name = 'insulin:zinc';
    body.add(zMesh);
  }

  const p = new THREE.Vector3(), d = new THREE.Vector3(), off = new THREE.Vector3(), sc = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };

  function update(state = {}) {
    bodyDrift(state, seed, drift, 0.01);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    const k = smooth01(state.dissociate ?? 0);
    const br = clamp01(state.bridges ?? 1);
    let ia = 0, ib = 0, ir = 0;
    for (const m of monomers) {
      // dissociation : chaque monomère s'écarte de l'axe (et un peu le long de l'axe)
      off.set(m.center.x, 0, m.center.z);
      if (off.lengthSq() > 1e-6) off.normalize().multiplyScalar(nm(2.5) * k);
      off.y = m.center.y * 1.2 * k;
      for (const v of m.A) setInstance(aMesh, ia++, p.copy(v).multiplyScalar(nm(1)).add(off), undefined, beadR);
      for (const v of m.B) setInstance(bMesh, ib++, p.copy(v).multiplyScalar(nm(1)).add(off), undefined, beadR);
      for (const b of DISULFIDES) {
        const [l1, l2] = b.chain;
        const s1 = p.copy(m.sg[l1]).multiplyScalar(nm(1)).add(off);
        const s2 = d.copy(m.sg[l2]).multiplyScalar(nm(1)).add(off);
        // bâtonnet prolongé jusqu'aux carbones α voisins pour rester lisible entre les perles
        const len = s2.clone().sub(s1).length();
        const dir = s2.clone().sub(s1).normalize();
        s1.addScaledVector(dir, -beadR * 0.6);
        q.setFromUnitVectors(Y, dir);
        setInstance(rods, ir, s1, q, sc.set(nm(0.07) * br, (len + beadR * 1.2) * br, nm(0.07) * br));
        setInstance(halos, ir, s1, q, sc.set(nm(0.16) * br, (len + beadR * 1.2) * br, nm(0.16) * br));
        ir++;
      }
    }
    aMesh.instanceMatrix.needsUpdate = bMesh.instanceMatrix.needsUpdate = true;
    rods.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
    rods.visible = halos.visible = br > 0;
    if (zMesh) {
      const zk = 1 - k;
      zinc.forEach((z, i) => setInstance(zMesh, i, p.copy(z).multiplyScalar(nm(1)), undefined, nm(0.28) * Math.max(zk, 1e-4)));
      zMesh.instanceMatrix.needsUpdate = true;
      zMesh.visible = zk > 0;
    }
  }
  update({});

  return {
    group, form,
    anchors: { center: new THREE.Vector3(), zinc: zinc.map((z) => z.clone().multiplyScalar(nm(1))) },
    update,
    pickKey: form === 'hexamer' ? 'molecules.items.insulinHexamer' : 'molecules.items.insulinMonomer',
    pickables: [
      [aMesh, 'molecules.items.chainA'], [bMesh, 'molecules.items.chainB'], [rods, 'molecules.items.disulfide'],
      ...(zMesh ? [[zMesh, 'molecules.items.zinc']] : []),
    ],
    dispose() { disposeObject(group); },
  };
}
