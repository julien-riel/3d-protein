/**
 * Acides aminés (perles par classe) et chaîne polypeptidique.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createAminoAcid(style, { code, role }) → { group, mesh, update(state), pickables, dispose() }
 *     perle seule (charge d'un ARNt, acide aminé libre) ; forme selon la classe, couleur selon la classe
 *     ou selon `role` (par ex. le rôle de la région à venir).
 *
 *   createPolypeptide(style, {
 *     sequence = préproinsuline,   // code 1 lettre, N → C
 *     firstPrepro = 1,             // numéro dans la préproinsuline du 1er résidu (25 pour la proinsuline ;
 *                                  // null : chaîne quelconque, sans régions ni ponts)
 *     path, up,                    // conformation étendue : résidu i à l'abscisse i × spacing (N en s = 0)
 *     folded,                      // conformation repliée : Vector3[] (un par résidu, repère local) ; voir foldedProinsulin()
 *     spacing = AA_SPACING, seed,
 *   }) → {
 *     group, update(state), residuePosition(i, state, out), anchors(state) → { nTerminus, cTerminus },
 *     bridgePairs (indices des cystéines appariées), pickables, pickKey, pickKeyFor, dispose()
 *   }
 *   state = {
 *     time, motion,
 *     visible = longueur,          // résidus visibles depuis l'extrémité N (synthèse N → C)
 *     anchor = 'nTerminus',        // 'cTerminus' : le dernier résidu visible est en s = 0 (au PTC) et la chaîne
 *                                  // s'étend le long du chemin vers son extrémité N (sortie du tunnel)
 *     shift, path,                 // glissement (résidus) et chemin de remplacement
 *     fold = 0,                    // 0 étendue → 1 repliée (interpolation entre les deux jeux de positions)
 *     colorBy = 'region',          // 'region' (lentille par défaut, §2.4) | 'class' (lentille « chimie », §2.5)
 *     bridges = 0,                 // ponts disulfure : nombre 0..1 (les trois) ou tableau [b1, b2, b3] dans l'ordre de DISULFIDES
 *     hide: [{ from, to, amount }],     // masquer un tronçon (numérotation préproinsuline) : peptide signal coupé…
 *     move: [{ from, to, offset: [x,y,z], amount }],  // déplacer un tronçon (peptide C qui s'éloigne)
 *     wiggle = 0.02,
 *   }
 *   foldedProinsulin({ firstPrepro }) → Vector3[] : chaînes B et A tirées de 1MSO (agrandies à l'échelle des
 *     perles), peptide C et doublets basiques en boucle STYLISÉE (aucune structure native : §4.1, §7.1 n° 13).
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { SEQUENCES, DISULFIDES, regionOf, PREPRO_LENGTH, REGIONS } from '../data/insulin.js';
import { aminoAcidClass } from '../data/amino-acids.js';
import { AA_SPACING, AA_RADIUS } from './scale.js';
import { AA_CLASS_ROLE, AA_SHAPE, REGION_ROLE } from './roles.js';
import { Path, straightPath, frameAt, newFrame, setInstance, hideInstance, disposeObject, bodyDrift, clamp01, smooth01, aminoAcidGeometry, sharedGeometry } from './util.js';
import { insulinTrace } from './insulin-mature.js';
import { noise1 } from '../core/rng.js';

const SHAPES = ['knobbly', 'smooth', 'long', 'flat', 'sulfur'];

/** Rôle de couleur d'un résidu selon la lentille. */
export function residueRole(code, preproPos, colorBy = 'region') {
  if (colorBy === 'region' && preproPos >= 1 && preproPos <= PREPRO_LENGTH) {
    const r = regionOf(preproPos);
    if (r && REGION_ROLE[r.id]) return REGION_ROLE[r.id];
  }
  return AA_CLASS_ROLE[aminoAcidClass(code)];
}

export function createAminoAcid(style, { code = 'G', role } = {}) {
  const cls = aminoAcidClass(code);
  if (!cls) throw new Error(`createAminoAcid : acide aminé inconnu « ${code} »`);
  const group = new THREE.Group();
  const mesh = style.mesh(aminoAcidGeometry(AA_SHAPE[cls]), role ?? AA_CLASS_ROLE[cls]);
  mesh.scale.setScalar(AA_RADIUS);
  group.add(mesh);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  return {
    group, mesh,
    update(state = {}) { bodyDrift(state, code.charCodeAt(0), drift, 0.02); mesh.position.copy(drift.p); mesh.quaternion.copy(drift.q); },
    pickKey: 'molecules.items.aminoAcid',
    pickables: [[mesh, 'molecules.items.aminoAcid']],
    dispose() { disposeObject(group); },
  };
}

/**
 * Conformation repliée stylisée de la proinsuline (ou préproinsuline : le peptide signal pend en ligne droite).
 * Chaînes B et A : carbones α de 1MSO agrandis pour que les perles gardent leur pas (AA_SPACING).
 */
export function foldedProinsulin({ firstPrepro = 25, count } = {}) {
  const t = insulinTrace();
  // agrandissement : le pas moyen des Cα mesuré sur 1MSO (nm) devient le pas des perles (unités)
  let sum = 0, cnt = 0;
  for (const ch of [t.A, t.B]) for (let i = 1; i < ch.length; i++) { sum += ch[i].distanceTo(ch[i - 1]); cnt++; }
  const k = AA_SPACING / (sum / cnt);
  const B = t.B.map((p) => p.clone().multiplyScalar(k));
  const A = t.A.map((p) => p.clone().multiplyScalar(k));
  const bReg = REGIONS.find((r) => r.id === 'bChain').prepro;
  const aReg = REGIONS.find((r) => r.id === 'aChain').prepro;
  const n = count ?? PREPRO_LENGTH - firstPrepro + 1;
  const out = [];
  // boucle C (RR + peptide C + KR) : arc qui contourne le cœur, de B30 à A1
  const b30 = B[B.length - 1], a1 = A[0];
  const centroid = [...A, ...B].reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / (A.length + B.length));
  const mid = b30.clone().add(a1).multiplyScalar(0.5);
  const outward = mid.clone().sub(centroid).normalize();
  const side = new THREE.Vector3().crossVectors(outward, a1.clone().sub(b30)).normalize();
  const loopLen = aReg.start - bReg.end - 1;
  const ctrl1 = b30.clone().addScaledVector(outward, 2.2).addScaledVector(side, 1.4);
  const ctrl2 = a1.clone().addScaledVector(outward, 2.2).addScaledVector(side, -1.4);
  const loop = new THREE.CubicBezierCurve3(b30, ctrl1, ctrl2, a1);
  for (let i = 0; i < n; i++) {
    const pos = firstPrepro + i;
    let p;
    if (pos < bReg.start) {
      // peptide signal : prolonge la chaîne B en ligne droite
      const dir = B[0].clone().sub(B[1]).normalize();
      p = B[0].clone().addScaledVector(dir, (bReg.start - pos) * AA_SPACING);
    } else if (pos <= bReg.end) p = B[pos - bReg.start].clone();
    else if (pos < aReg.start) {
      const u = (pos - bReg.end) / (loopLen + 1);
      p = loop.getPointAt(u);
      p.addScaledVector(side, 0.25 * noise1(u * 6, 5)).addScaledVector(outward, 0.25 * noise1(u * 6 + 9, 6));
    } else p = A[pos - aReg.start].clone();
    out.push(p);
  }
  return out;
}

export function createPolypeptide(style, {
  sequence = SEQUENCES.preproinsulin.seq, firstPrepro = 1, path, up = [0, 1, 0], folded, spacing = AA_SPACING, seed = 81,
} = {}) {
  const n = sequence.length;
  const P0 = path ? new Path(path) : straightPath([-(n - 1) * spacing / 2, 0, 0], [1, 0, 0], (n - 1) * spacing);
  const upV = new THREE.Vector3(...up);
  const prepro = (i) => (firstPrepro == null ? null : firstPrepro + i);

  const group = new THREE.Group();
  group.name = 'polypeptide';
  const body = new THREE.Group();
  group.add(body);

  // Une perle par résidu ; une InstancedMesh par forme de classe (second indice que la couleur)
  const meshes = {};
  const slot = new Array(n);
  const shapeOf = sequence.split('').map((c) => AA_SHAPE[aminoAcidClass(c)]);
  for (const sh of SHAPES) {
    const count = shapeOf.filter((s) => s === sh).length;
    if (!count) continue;
    meshes[sh] = style.instanced(aminoAcidGeometry(sh), 'chainB', count, { instanceColors: true });
    meshes[sh].name = `polypeptide:${sh}`;
    meshes[sh].userData.residues = [];
    body.add(meshes[sh]);
  }
  sequence.split('').forEach((c, i) => {
    const m = meshes[shapeOf[i]];
    slot[i] = m.userData.residues.length;
    m.userData.residues.push(i);
  });
  const colors = {
    region: sequence.split('').map((c, i) => style.color(residueRole(c, prepro(i), 'region'))),
    class: sequence.split('').map((c, i) => style.color(residueRole(c, prepro(i), 'class'))),
  };

  // Ponts disulfure (positions lues dans src/data/insulin.js)
  const bridgePairs = [];
  if (firstPrepro != null) {
    for (const b of DISULFIDES) {
      const i = b.prepro[0] - firstPrepro, j = b.prepro[1] - firstPrepro;
      if (i >= 0 && j >= 0 && i < n && j < n) bridgePairs.push({ id: b.id, i, j, index: DISULFIDES.indexOf(b) });
    }
  }
  const rodGeo = sharedGeometry('rod:unit', () => new THREE.CylinderGeometry(1, 1, 1, 10, 1).translate(0, 0.5, 0));
  const rods = style.instanced(rodGeo, 'disulfide', Math.max(1, bridgePairs.length));
  const halos = style.instanced(rodGeo, 'disulfideHalo', Math.max(1, bridgePairs.length), { opacity: 0.3 });
  rods.name = 'polypeptide:disulfides';
  body.add(rods, halos);

  // Liaisons entre perles : fin bâtonnet de la couleur du squelette (perles « enfilées »)
  const links = style.instanced(rodGeo, 'chainB', Math.max(1, n - 1), { instanceColors: true });
  links.name = 'polypeptide:links';
  body.add(links);

  const pos = Array.from({ length: n }, () => new THREE.Vector3());
  const scale = new Float32Array(n);
  const fr = newFrame();
  const tmp = new THREE.Vector3(), d = new THREE.Vector3(), sc = new THREE.Vector3();
  const q = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  function layout(state) {
    const P = state.path ? new Path(state.path) : P0;
    const visible = Math.min(n, state.visible ?? n);
    const last = visible - 1;
    const shift = state.shift ?? 0;
    const cAnchor = state.anchor === 'cTerminus';
    const fold = folded ? smooth01(state.fold ?? 0) : 0;
    const amp = (state.wiggle ?? 0.02) * (state.motion ?? 1);
    const time = state.time ?? 0;
    for (let i = 0; i < n; i++) {
      const s = (cAnchor ? last - i + shift : i - shift) * spacing;
      frameAt(P, s, upV, fr);
      pos[i].copy(fr.p);
      if (fold > 0) pos[i].lerp(folded[i], fold);
      if (amp > 0) {
        const u = i * 0.5 + time * 0.15;
        pos[i].x += amp * noise1(u, seed); pos[i].y += amp * noise1(u + 17, seed); pos[i].z += amp * noise1(u + 33, seed);
      }
      scale[i] = clamp01(visible - i);
    }
    const pp = (i) => prepro(i);
    for (const h of state.hide ?? []) {
      const k = 1 - clamp01(h.amount ?? 1);
      for (let i = 0; i < n; i++) if (pp(i) >= h.from && pp(i) <= h.to) scale[i] *= k;
    }
    for (const m of state.move ?? []) {
      const k = smooth01(m.amount ?? 1);
      tmp.set(...m.offset).multiplyScalar(k);
      for (let i = 0; i < n; i++) if (pp(i) >= m.from && pp(i) <= m.to) pos[i].add(tmp);
    }
  }

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift, 0.012);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    layout(state);
    const lens = state.colorBy === 'class' ? colors.class : colors.region;
    for (let i = 0; i < n; i++) {
      const m = meshes[shapeOf[i]];
      if (scale[i] <= 0) hideInstance(m, slot[i]);
      else setInstance(m, slot[i], pos[i], qi.identity(), AA_RADIUS * scale[i]);
      m.setColorAt(slot[i], lens[i]);
      if (i + 1 < n) {
        const k = Math.min(scale[i], scale[i + 1]);
        if (k <= 0) { hideInstance(links, i); continue; }
        d.subVectors(pos[i + 1], pos[i]);
        const len = d.length();
        q.setFromUnitVectors(Y, d.multiplyScalar(1 / Math.max(len, 1e-6)));
        setInstance(links, i, pos[i], q, sc.set(AA_RADIUS * 0.28 * k, len, AA_RADIUS * 0.28 * k));
        links.setColorAt(i, lens[i]);
      }
    }
    for (const m of Object.values(meshes)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    links.instanceMatrix.needsUpdate = true;
    links.instanceColor.needsUpdate = true;
    // ponts disulfure
    const br = state.bridges ?? 0;
    bridgePairs.forEach((b, k) => {
      const a = clamp01((Array.isArray(br) ? br[b.index] : br) ?? 0) * Math.min(scale[b.i], scale[b.j]);
      if (a <= 0) { hideInstance(rods, k); hideInstance(halos, k); return; }
      d.subVectors(pos[b.j], pos[b.i]);
      const len = d.length();
      q.setFromUnitVectors(Y, d.multiplyScalar(1 / Math.max(len, 1e-6)));
      setInstance(rods, k, pos[b.i], q, sc.set(AA_RADIUS * 0.22 * a, len, AA_RADIUS * 0.22 * a));
      setInstance(halos, k, pos[b.i], q, sc.set(AA_RADIUS * 0.5 * a, len, AA_RADIUS * 0.5 * a));
    });
    if (!bridgePairs.length) { hideInstance(rods, 0); hideInstance(halos, 0); }
    rods.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
  }

  function residuePosition(i, state = cur, out = new THREE.Vector3()) {
    layout(state);
    return out.copy(pos[Math.max(0, Math.min(n - 1, i))]).applyQuaternion(body.quaternion).add(body.position);
  }
  update({});

  const keyFor = (mesh) => (id) => {
    const i = mesh.userData.residues[id];
    const pp = prepro(i);
    if (pp != null && pp >= 1 && pp <= PREPRO_LENGTH) return `molecules.items.region.${regionOf(pp).id}`;
    return 'molecules.items.polypeptide';
  };
  return {
    group, length: n, bridgePairs,
    update, residuePosition,
    anchors(state = cur) {
      const v = Math.max(1, Math.ceil(Math.min(n, state.visible ?? n)));
      return { nTerminus: residuePosition(0, state), cTerminus: residuePosition(v - 1, state) };
    },
    pickKey: 'molecules.items.polypeptide',
    pickables: [...Object.values(meshes).map((m) => [m, keyFor(m)]), [rods, 'molecules.items.disulfide']],
    dispose() { disposeObject(group); },
  };
}
