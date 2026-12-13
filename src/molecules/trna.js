/**
 * ARNt en L (pas en trèfle : docs/SCIENCE.md §6 n° 8) et aminoacyl-ARNt synthétase.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createTrna(style, {
 *     codon,               // codon d'ARNm 5'→3' que l'ARNt lit (ex. 'AUG') : l'anticodon en est le complément
 *                          // apparié base à base (Watson-Crick ; l'appariement bancal n'est pas montré)
 *     aminoAcid,           // code 1 lettre de l'acide aminé porté (défaut : traduction du codon) ; jamais de stop
 *     aminoAcidRole,       // rôle de la perle (défaut : classe physico-chimique, lentille « chimie »)
 *     withEef1a = false,   // eEF1A accroché au bras accepteur (état eef1a)
 *     seed,
 *     emphasis = 'actor', dense = false,  // dense : corps opaque (devant une coque claire)
 *     finish, rim, rimAlpha,              // options de style du corps (ex. 'matte' : liseré clair réduit)
 *     aminoAcidFinish,                    // finition de l'acide aminé (ex. 'lit')
 *   }) → { group, update(state), anchors, anchor(name, state?, out), pickables, pickKey, dispose(), anticodon }
 *
 *   Repère local : anticodon (base du milieu) à l'origine, bases de l'anticodon vers −y, alignées sur +x
 *   (sens 5'→3' de l'ARNm lu) ; acide aminé (extrémité CCA) en +y à 7 nm (facts : trnaAnticodonToAminoAcid) ;
 *   coude du L vers +z. anchors : { anticodon, cca, aminoAcid, elbow }.
 *   trnaPose(anticodonPos, ccaTarget, elbowHint, outQuat) : orientation qui place l'ARNt entre deux points.
 *   nonCognateCodon(codon) → codon dont la base 2 diffère (autre acide aminé, pas de stop) : ARNt rejeté.
 *
 *   state = {
 *     time, motion, visible = 1,
 *     charged = 1,    // perle d'acide aminé 0..1 (aminoacyl-ARNt)
 *     peptidyl = 0,   // 1 : peptidyl-ARNt — l'acide aminé fait partie de la chaîne naissante, accrochée à l'ancre
 *                     // 'cca' (placer l'extrémité C de createPolypeptide sur anchor('cca')) : la perle propre est masquée
 *     eef1a = 1,      // eEF1A accroché (1) au bras accepteur et à la tige T, côté extérieur du L ; 0 : parti
 *     anticodonAxis,  // Vector3 dans le repère du parent du groupe : direction 5′→3′ de l'ARNm lu ; les trois bases
 *                     // de l'anticodon s'y alignent base à base même si le corps est incliné (état A/T)
 *     anticodonDown,  // Vector3 (repère du parent) : côté de l'ARNm (défaut −y)
 *   }
 *
 *   createSynthetase(style, o) : aminoacyl-ARNt synthétase générique (voir factors.js) ;
 *   elle partage le repère de l'ARNt : placer l'ARNt avec la même position et la même orientation.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { complementRna, translate, isRna } from '../data/genetic-code.js';
import { aminoAcidClass } from '../data/amino-acids.js';
import { SIZES, NT_SPACING, AA_RADIUS, PURINE_RADIUS_NM, PYRIMIDINE_RATIO, nm } from './scale.js';
import { meshSdf, ellipsoid, sphere, capsule, smoothUnion } from './sdf.js';
import { sharedGeometry, disposeObject, bodyDrift, setInstance, clamp01, smooth01, nucleotideGeometry, aminoAcidGeometry } from './util.js';
import { BASE_ROLE, AA_CLASS_ROLE, AA_SHAPE, instanceColor, roleMesh, DENSE, aminoAcidOptions } from './roles.js';
import { createFactor, createSynthetase, TRNA_ARM } from './factors.js';

export { createSynthetase };

const SPAN = nm(SIZES.trnaAnticodonToAminoAcid.nm);
const PURINES = new Set(['A', 'G', 'I']); // I : inosine (purine), base 34 de certains ARNt

/** Géométrie et ancres de l'ARNt, pures. */
export function trnaLayout() {
  const elbow = new THREE.Vector3(0, SPAN / 2, SPAN / 2);
  return {
    anticodon: new THREE.Vector3(0, 0, 0),
    elbow,
    acceptorEnd: new THREE.Vector3(0, SPAN - 0.32, 0.03),
    cca: [new THREE.Vector3(0.02, SPAN - 0.3, 0.02), new THREE.Vector3(-0.03, SPAN - 0.22, 0.0), new THREE.Vector3(0.0, SPAN - 0.14, -0.01)],
    // acide aminé juste au-delà du A76 (sans le recouvrir : C74-C75-A76 puis l'acide aminé restent lisibles),
    // ≈ 7,3 nm de l'anticodon (fait trnaAnticodonToAminoAcid : ≈ 7 nm)
    aminoAcid: new THREE.Vector3(0, SPAN + 0.05, 0),
    span: SPAN,
  };
}

function trnaSdf() {
  const L = trnaLayout();
  const e = L.elbow;
  const loop = ellipsoid([0, 0.13, 0.0], [0.21, 0.15, 0.18]);
  // (bras affinés, revue D5 : deux ARNt voisins se lisaient comme une seule masse ; le L se lit)
  // (passe 2 : bras plus fins encore, ≈ 1,3 nm de diamètre pour ≈ 2 nm d'hélice, dans la tolérance de ± 50 % ;
  // coude plus marqué (angle net, boucles T et D resserrées), boucle de l'anticodon en bulbe distinct au bout de sa
  // tige, tige acceptrice amincie vers l'extrémité CCA)
  const acArm = capsule([0, 0.2, 0.02], [0, e.y - 0.07, e.z - 0.12], 0.105, 0.12);
  const accArm = capsule([0, e.y + 0.08, e.z - 0.05], [L.acceptorEnd.x, L.acceptorEnd.y, L.acceptorEnd.z], 0.125, 0.095);
  const corner = ellipsoid([0, e.y + 0.03, e.z + 0.03], [0.17, 0.17, 0.18]);
  const tLoop = sphere([0.06, e.y + 0.15, e.z + 0.15], 0.115);
  const dLoop = sphere([-0.07, e.y - 0.07, e.z + 0.13], 0.105);
  return smoothUnion(0.06, loop, acArm, accArm, corner, tLoop, dLoop);
}

/**
 * Codon non apparié pour un ARNt rejeté (fonction pure) : la base du milieu du codon est remplacée, de sorte
 * que l'anticodon de l'ARNt ne s'apparie pas au codon réel à la position 2, porte un autre acide aminé et ne
 * lit pas un codon stop. Ordre d'essai fixe (transversions d'abord) : déterministe.
 */
export function nonCognateCodon(codon) {
  const swap = { A: 'CUG', G: 'UCA', C: 'AGU', U: 'GAC' }[codon[1]];
  for (const b of swap) {
    const c = codon[0] + b + codon[2];
    const aa = translate(c);
    if (aa !== '*' && aa !== translate(codon)) return c;
  }
  throw new Error(`nonCognateCodon : aucun codon non apparié pour ${codon}`);
}

/** Orientation qui met l'anticodon en `anticodonPos`, l'acide aminé vers `ccaTarget`, le coude vers `elbowHint`. */
export function trnaPose(anticodonPos, ccaTarget, elbowHint, out = new THREE.Quaternion()) {
  const y = new THREE.Vector3().subVectors(ccaTarget, anticodonPos).normalize();
  const z = new THREE.Vector3().copy(elbowHint).addScaledVector(y, -elbowHint.dot(y)).normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return out.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

export function createTrna(style, { codon = 'AUG', anticodon: anticodon53, aminoAcid, aminoAcidRole, withEef1a = false, seed = 51, emphasis = 'actor', dense = false, finish, rim, rimAlpha, aminoAcidFinish } = {}) {
  if (!isRna(codon) || codon.length !== 3) throw new Error('createTrna : codon d\'ARN de 3 nt attendu');
  const aa = aminoAcid ?? translate(codon);
  if (aa === '*') throw new Error('createTrna : aucun ARNt ne lit un codon stop (eRF1 le reconnaît)');
  // aligné base à base sur le codon (lu 3'→5') ; anticodon réel (5'→3', bases modifiées comprises, ex. 'IGC') s'il est donné
  if (anticodon53 !== undefined && !/^[ACGUI]{3}$/.test(anticodon53)) throw new Error('createTrna : anticodon de 3 bases (A, C, G, U, I) attendu');
  const anticodon = anticodon53 ? anticodon53.split('').reverse().join('') : complementRna(codon);
  const L = trnaLayout();

  const group = new THREE.Group();
  group.name = 'trna';
  const body = new THREE.Group();
  group.add(body);
  // relief allégé (revue D5) : bosses moins hautes, le contour du L reste net
  const geo = sharedGeometry('trna:body:v4', () => meshSdf(trnaSdf(), { bounds: [[-0.3, -0.1, -0.3], [0.3, SPAN + 0.05, SPAN / 2 + 0.45]], res: 60, bumps: [{ freq: 3.2, amp: 0.02 }, { freq: 7, amp: 0.013 }, { freq: 14, amp: 0.006, billow: true }], seed: 7 }));
  // dense : corps plus opaque, liseré réduit (lisible devant une coque claire, ex. la 60S)
  const mesh = style.mesh(geo, 'trna', { emphasis, ...(dense && { dense: true }), ...(finish && { finish }), ...(rim !== undefined && { rim }), ...(rimAlpha !== undefined && { rimAlpha }) });
  mesh.name = 'trna:body';
  body.add(mesh);

  // Anticodon : trois bases tournées vers −y, alignées sur l'ARNm (+x)
  const R = nm(PURINE_RADIUS_NM) * 0.95;
  const beadGeo = nucleotideGeometry();
  const ac = style.instanced(beadGeo, 'baseA', 6, { instanceColors: true, ...DENSE });
  ac.name = 'trna:anticodon+cca';
  const q = new THREE.Quaternion();
  const down = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
  const p = new THREE.Vector3();
  const acR = anticodon.split('').map((b) => R * (PURINES.has(b) ? 1 : PYRIMIDINE_RATIO));
  // anticodon : perles de même taille que celles de l'ARNm, bien dégagées sous la boucle, le long de `row`
  // (x local par défaut) et du côté `toward` (−y local par défaut)
  const qa = new THREE.Quaternion();
  const Yd = new THREE.Vector3(0, -1, 0);
  function placeAnticodon(row, toward) {
    qa.setFromUnitVectors(Yd, toward).multiply(down);
    for (let k = 0; k < 3; k++) {
      p.copy(L.anticodon).addScaledVector(row, (k - 1) * NT_SPACING).addScaledVector(toward, acR[k] * 1.45);
      setInstance(ac, k, p, qa, acR[k]);
    }
    ac.instanceMatrix.needsUpdate = true;
  }
  const ROW0 = new THREE.Vector3(1, 0, 0), DOWN0 = new THREE.Vector3(0, -1, 0);
  placeAnticodon(ROW0, DOWN0);
  for (let k = 0; k < 3; k++) ac.setColorAt(k, instanceColor(style, BASE_ROLE[anticodon[k]]));
  // extrémité CCA (5′-C-C-A-3′) : petites perles avant l'acide aminé
  'CCA'.split('').forEach((b, k) => {
    setInstance(ac, 3 + k, L.cca[k], q.identity(), R * 0.6 * (PURINES.has(b) ? 1 : PYRIMIDINE_RATIO));
    ac.setColorAt(3 + k, instanceColor(style, BASE_ROLE[b]));
  });
  ac.instanceColor.needsUpdate = true;
  ac.instanceMatrix.needsUpdate = true;
  body.add(ac);

  // Acide aminé porté
  const aaRole = aminoAcidRole ?? AA_CLASS_ROLE[aminoAcidClass(aa)];
  const aaGeo = aminoAcidGeometry(AA_SHAPE[aminoAcidClass(aa)]);
  const aaMesh = roleMesh(style, aaGeo, aaRole, { ...aminoAcidOptions(AA_SHAPE[aminoAcidClass(aa)]), ...(aminoAcidFinish && { finish: aminoAcidFinish }) });
  aaMesh.name = 'trna:aminoAcid';
  aaMesh.position.copy(L.aminoAcid);
  body.add(aaMesh);

  let eef = null;
  if (withEef1a) {
    eef = createFactor(style, 'eef1a', { seed: seed + 1 });
    body.add(eef.group);
  }

  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  // eEF1A : sur le bras accepteur / tige T (TRNA_ARM), côté extérieur du L ; il part le long de `out`
  const grip = new THREE.Vector3(...TRNA_ARM.grip);
  const outDir = new THREE.Vector3(...TRNA_ARM.out);
  let cur = {};
  const qInv = new THREE.Quaternion(), rowL = new THREE.Vector3(), downL = new THREE.Vector3();
  const DOWN_PARENT = new THREE.Vector3(0, -1, 0);
  let bent = false;

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    // anticodon tenu base à base sur le codon (état A/T : la tige de l'anticodon se plie, le corps reste incliné)
    if (state.anticodonAxis) {
      const inv = qInv.copy(group.quaternion).multiply(body.quaternion).invert();
      rowL.copy(state.anticodonAxis).applyQuaternion(inv).normalize();
      downL.copy(state.anticodonDown ?? DOWN_PARENT).applyQuaternion(inv);
      downL.addScaledVector(rowL, -downL.dot(rowL)).normalize();
      placeAnticodon(rowL, downL);
      bent = true;
    } else if (bent) { placeAnticodon(ROW0, DOWN0); bent = false; }
    const vis = clamp01(state.visible ?? 1);
    body.scale.setScalar(Math.max(vis, 1e-4));
    group.visible = vis > 0;
    const k = clamp01(state.charged ?? 1) * (1 - clamp01(state.peptidyl ?? 0));
    aaMesh.visible = k > 0;
    aaMesh.scale.setScalar(AA_RADIUS * Math.max(k, 1e-4));
    if (eef) {
      const bound = smooth01(state.eef1a ?? 1);
      const a = eef.anchors.trnaGrip;
      // accroché : le sillon d'eEF1A sur le bras accepteur ; décroché : il s'écarte et s'efface
      eef.group.position.copy(grip).sub(a).addScaledVector(outDir, (1 - bound) * 1.1).add(p.set((1 - bound) * 0.5, 0, 0));
      eef.update({ time: state.time, motion: state.motion, visible: Math.min(1, bound * 1.5) });
    }
  }
  update({});

  ac.userData.legendRole = 'bases'; // bases de toutes couleurs : pastille en quartiers dans « Dans la scène »
  const pickables = [[mesh, 'molecules.items.trna'], [ac, (i) => (i < 3 ? 'molecules.items.anticodon' : 'molecules.items.trna')], [aaMesh, 'molecules.items.aminoAcid']];
  if (eef) pickables.push(...eef.pickables);
  return {
    group, anticodon, aminoAcid: aa,
    anchors: { anticodon: L.anticodon, cca: L.cca[2], aminoAcid: L.aminoAcid, elbow: L.elbow },
    anchor(name, state = cur, out = new THREE.Vector3()) {
      const pnt = { anticodon: L.anticodon, cca: L.cca[2], aminoAcid: L.aminoAcid, elbow: L.elbow }[name];
      if (!pnt) throw new Error(`trna : ancre inconnue « ${name} »`);
      bodyDrift(state, seed, drift);
      return out.copy(pnt).applyQuaternion(drift.q).add(drift.p);
    },
    update,
    pickKey: 'molecules.items.trna',
    pickables,
    dispose() { disposeObject(group); },
  };
}
