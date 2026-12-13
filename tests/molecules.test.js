// Tests de la bibliothèque de molécules (src/molecules/) sans WebGL : géométrie de l'hélice,
// sites du ribosome, déterminisme des poses, cohérence structure PDB ↔ séquences.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readdir } from 'node:fs/promises';
import {
  backbonePoint, dnaLayout, strandDirection, straightPath, wavyPath, DNA, ribosomeLayout, subunitPose,
  foldedProinsulin, CODON_SPACING, NT_SPACING, SCALE_CHEATS, SIZES, SCENE_UNITS_PER_NM, nm, toNm,
  preMrnaModel, matureMrnaModel, trnaLayout, trnaPose, hexamerTrace, insulinTrace,
  rnaBonds, TUNNEL_CAPACITY, emergedResidues, aSiteDelivery, peptidylAttach, TRNA_ARM, ribosomeGeometries,
  createPolypeptide, createInsulin, createRna, HYBRID_BP, CAP_AT_NT,
} from '../src/molecules/index.js';
import { style } from '../src/style/index.js';
import { PRO_OFFSET, PREPRO_LENGTH } from '../src/data/insulin.js';
import { fact } from '../src/data/facts.js';
import fr from '../src/i18n/fr/molecules.js';
import en from '../src/i18n/en/molecules.js';
import { readFile } from 'node:fs/promises';
import { INSULIN_STRUCTURE } from '../src/data/insulin-structure.js';
import { SEQUENCES, DISULFIDES } from '../src/data/insulin.js';
import { complement, complementRna } from '../src/data/genetic-code.js';
import { SS_RANGE } from '../tools/gen-insulin-structure.mjs';

const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// ── ADN ───────────────────────────────────────────────────────────────────────────────────────
test('ADN : hélice droite (torsion positive) sur un axe droit et sur un chemin courbe', () => {
  for (const path of [straightPath([0, 0, 0], [1, 0, 0], 20), straightPath([1, 2, 3], [0.3, -1, 0.5], 20), wavyPath({ length: 30, seed: 4 })]) {
    for (const strand of ['coding', 'template']) {
      const p = (i) => backbonePoint(path, i, strand, {}, {}, new THREE.Vector3());
      for (const i of [3, 10, 25]) {
        // hélice droite : (P(i+1) − P(i)) × (P(i+2) − P(i+1)) · (P(i+3) − P(i+2)) > 0 (torsion positive)
        const a = p(i + 1).sub(p(i)), b = p(i + 2).sub(p(i + 1)), c = p(i + 3).sub(p(i + 2));
        assert.ok(a.clone().cross(b).dot(c) > 0, `torsion positive (${strand}, pb ${i})`);
      }
    }
  }
});

test('ADN : 10,5 pb par tour, rayon 1 nm, 0,34 nm par pb, sillons inégaux', () => {
  assert.equal(DNA.bpPerTurn, 10.5);
  assert.ok(close(toNm(DNA.radius), 1, 1e-9));
  assert.ok(close(toNm(DNA.rise), 0.34, 1e-9));
  const path = straightPath([0, 0, 0], [1, 0, 0], 20);
  const p0 = backbonePoint(path, 0, 'coding');
  const p1 = backbonePoint(path, 10.5, 'coding');
  // un tour complet : même angle, avancé de 10,5 × pas
  assert.ok(close(p1.x - p0.x, 10.5 * DNA.rise, 1e-9));
  assert.ok(close(p1.y, p0.y, 1e-9) && close(p1.z, p0.z, 1e-9));
  // écart angulaire entre squelettes ≠ 180° : un grand et un petit sillon
  assert.ok(DNA.grooveOffset > 0 && Math.abs(DNA.grooveOffset - Math.PI) > 0.3);
});

test('ADN : brins antiparallèles et appariement complémentaire de la séquence réelle', () => {
  const seq = SEQUENCES.cdsCodingDna.seq.slice(0, 60);
  const L = dnaLayout(seq);
  assert.equal(L.n, 60);
  assert.equal(L.coding, seq);
  assert.equal(L.template, complement(seq));
  const pairs = { A: 'T', T: 'A', G: 'C', C: 'G' };
  for (let i = 0; i < L.n; i++) assert.equal(L.template[i], pairs[L.coding[i]]);
  assert.equal(strandDirection('coding'), 1);
  assert.equal(strandDirection('template'), -1);
});

test('ADN : la bulle sépare les brins et reste une fonction pure', () => {
  const path = straightPath([0, 0, 0], [1, 0, 0], 20);
  const st = { bubble: { center: 20, width: 12, open: 1 } };
  const sep = (s) => backbonePoint(path, 20, 'coding', s).distanceTo(backbonePoint(path, 20, 'template', s));
  assert.ok(sep(st) > sep({}) * 2, 'brins écartés au centre de la bulle');
  assert.ok(close(sep({ bubble: { center: 20, width: 12, open: 0 } }), sep({}), 1e-9));
  assert.deepEqual(backbonePoint(path, 17, 'template', st).toArray(), backbonePoint(path, 17, 'template', st).toArray());
});

// ── Ribosome ──────────────────────────────────────────────────────────────────────────────────
test('ribosome : sites E, P, A espacés d’un codon le long de l’ARNm (5′ → 3′ = −x → +x)', () => {
  const L = ribosomeLayout();
  assert.ok(close(CODON_SPACING, 3 * NT_SPACING));
  assert.ok(close(L.sites.A.distanceTo(L.sites.P), CODON_SPACING, 1e-9));
  assert.ok(close(L.sites.P.distanceTo(L.sites.E), CODON_SPACING, 1e-9));
  assert.ok(L.sites.E.x < L.sites.P.x && L.sites.P.x < L.sites.A.x);
  for (const k of ['A', 'P', 'E']) assert.ok(close(L.anticodon[k].x, L.sites[k].x, 1e-9));
  // tunnel : part du centre peptidyl-transférase, sortie sur la 60S, loin de l'ARNm
  assert.ok(L.tunnel[0].distanceTo(L.ptc) < 0.6);
  assert.ok(L.tunnelExit.y > L.ptc.y);
  assert.ok(close(L.tunnelExitNormal.length(), 1, 1e-9));
});

test('ribosome : pose des sous-unités pure, assemblage et rotation relative', () => {
  const a = subunitPose({ assembly: 0.4, ratchet: 0.1 });
  const b = subunitPose({ assembly: 0.4, ratchet: 0.1 });
  assert.deepEqual(a.small.p.toArray(), b.small.p.toArray());
  assert.deepEqual(a.small.q.toArray(), b.small.q.toArray());
  const joined = subunitPose({ assembly: 1 });
  const apart = subunitPose({ assembly: 0 });
  const gap = (s) => s.large.p.clone().sub(s.small.p).length();
  assert.ok(gap(apart) > gap(joined) + 0.5, 'sous-unités séparées quand assembly = 0');
  const r = subunitPose({ assembly: 1, ratchet: 0.1 });
  assert.ok(r.small.q.angleTo(joined.small.q) > 0.09, 'ratchet tourne la 40S');
  assert.ok(r.large.q.angleTo(joined.large.q) < 1e-9, 'ratchet ne tourne pas la 60S');
});

// ── ARNt ──────────────────────────────────────────────────────────────────────────────────────
test('ARNt : forme en L (deux bras ≈ perpendiculaires) et pose qui pose l’anticodon sur le codon', () => {
  const L = trnaLayout();
  const arm1 = L.elbow.clone().sub(L.anticodon), arm2 = L.aminoAcid.clone().sub(L.elbow);
  const angle = (arm1.angleTo(arm2) * 180) / Math.PI;
  assert.ok(angle > 70 && angle < 110, `angle du coude ${angle.toFixed(0)}°`);
  const R = ribosomeLayout();
  const q = trnaPose(R.anticodon.P, R.cca.P, R.elbowDir, new THREE.Quaternion());
  const q2 = trnaPose(R.anticodon.P, R.cca.P, R.elbowDir, new THREE.Quaternion());
  assert.deepEqual(q.toArray(), q2.toArray());
  const tip = L.aminoAcid.clone().applyQuaternion(q).add(R.anticodon.P);
  const dir = R.cca.P.clone().sub(R.anticodon.P).normalize();
  assert.ok(tip.clone().sub(R.anticodon.P).normalize().dot(dir) > 0.99, 'le bras accepteur pointe vers le CCA visé');
  assert.equal(complementRna('GCC'), 'CGG');
});

// ── ARN ───────────────────────────────────────────────────────────────────────────────────────
test('ARN : modèles mature et pré-ARNm construits depuis les données', () => {
  const m = matureMrnaModel();
  assert.equal(m.sequence, SEQUENCES.mrna.seq);
  const p = preMrnaModel();
  const exons = p.segments.filter((s) => s.type === 'exon').sort((a, b) => a.from - b.from);
  assert.equal(exons.length, 3);
  // les exons recollés redonnent exactement l'ARNm
  assert.equal(exons.map((e) => p.sequence.slice(e.from - 1, e.to)).join(''), SEQUENCES.mrna.seq);
  for (const s of p.segments.filter((x) => x.type === 'intron')) {
    const intron = p.sequence.slice(s.from - 1, s.to);
    assert.ok(intron.startsWith('GU') && intron.endsWith('AG'), 'intron GU…AG');
  }
});

// ── Chaîne repliée et déterminisme ────────────────────────────────────────────────────────────
test('foldedProinsulin : déterministe, une position par résidu, pont B7–A7 rapproché', () => {
  const a = foldedProinsulin({ firstPrepro: 1 });
  const b = foldedProinsulin({ firstPrepro: 1 });
  assert.equal(a.length, SEQUENCES.preproinsulin.seq.length);
  for (let i = 0; i < a.length; i++) assert.deepEqual(a[i].toArray(), b[i].toArray());
  for (const d of DISULFIDES) {
    const [i, j] = d.prepro;
    const dist = a[i - 1].distanceTo(a[j - 1]);
    // Cα–Cα des cystéines pontées : 4,4 à 6,8 Å dans les protéines ; ici agrandi comme le pas des perles
    assert.ok(dist < 4 * nm(1.5), `${d.id} : ${dist.toFixed(2)}`);
  }
});

// ── Structure PDB ─────────────────────────────────────────────────────────────────────────────
test('1MSO : 12 chaînes, séquences identiques à src/data/insulin.js, 6 monomères, 2 zinc', () => {
  const S = INSULIN_STRUCTURE;
  assert.equal(S.source.pdb, '1MSO');
  assert.equal(S.source.license, 'CC0-1.0');
  assert.equal(S.chains.length, 12);
  const A = S.chains.filter((c) => c.type === 'A'), B = S.chains.filter((c) => c.type === 'B');
  assert.equal(A.length, 6);
  assert.equal(B.length, 6);
  for (const c of A) assert.equal(c.sequence, SEQUENCES.aChain.seq);
  for (const c of B) assert.equal(c.sequence, SEQUENCES.bChain.seq);
  for (const c of S.chains) assert.equal(c.ca.length, c.sequence.length * 3, `Cα de ${c.id}`);
  assert.equal(S.monomers.length, 6);
  assert.equal(S.zincRecordsInFile, 6);
  assert.equal(S.zinc.length, 2);
  for (const z of S.zinc) assert.ok(Math.hypot(z[0], z[1]) < 0.01, 'zinc sur l’axe d’ordre 3');
});

test('1MSO : ponts disulfure recalculés depuis les soufres, 2,0–2,1 Å, et pas Cα plausible', () => {
  const S = INSULIN_STRUCTURE;
  const byId = new Map(S.chains.map((c) => [c.id, c]));
  let count = 0;
  for (const m of S.monomers) {
    for (const d of DISULFIDES) {
      const [x, y] = d.chain.map((label) => {
        const chain = byId.get(label[0] === 'A' ? m.a : m.b);
        const sg = chain.sg[label.slice(1)];
        assert.ok(sg, `SG ${label} de ${chain.id}`);
        return sg;
      });
      const len = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
      assert.ok(len >= SS_RANGE[0] && len <= SS_RANGE[1], `${d.id} (${m.a}/${m.b}) : ${len.toFixed(3)} Å`);
      count++;
    }
  }
  assert.equal(count, 18);
  for (const c of S.chains) {
    for (let i = 3; i < c.ca.length; i += 3) {
      const dd = Math.hypot(c.ca[i] - c.ca[i - 3], c.ca[i + 1] - c.ca[i - 2], c.ca[i + 2] - c.ca[i - 1]);
      assert.ok(dd > 3.6 && dd < 4.0, `Cα–Cα ${c.id} ${i / 3} : ${dd.toFixed(2)} Å`);
    }
  }
});

test('traces d’insuline : monomère ≈ 2–3 nm, hexamère ≈ 5–6 nm, axe d’ordre 3 en +y', () => {
  const ext = (pts) => new THREE.Box3().setFromPoints(pts).getSize(new THREE.Vector3());
  const mono = insulinTrace();
  const s = ext([...mono.A, ...mono.B]);
  assert.ok(Math.max(s.x, s.y, s.z) > 2 && Math.max(s.x, s.y, s.z) < 4, `monomère ${s.toArray().map((v) => v.toFixed(1))}`);
  const hex = hexamerTrace();
  const all = hex.monomers.flatMap((m) => [...m.A, ...m.B]);
  const h = ext(all);
  assert.ok(h.x > 4 && h.x < 7 && h.z > 4 && h.z < 7, `hexamère ${h.toArray().map((v) => v.toFixed(1))}`);
  for (const z of hex.zinc) assert.ok(Math.hypot(z.x, z.z) < 0.01, 'zinc sur l’axe y');
});

// ── Échelle et textes ─────────────────────────────────────────────────────────────────────────
test('échelle : conversion nm ↔ unités et tailles lues dans facts.js', () => {
  assert.ok(close(nm(1), SCENE_UNITS_PER_NM));
  assert.ok(close(toNm(nm(37)), 37, 1e-9));
  for (const [k, s] of Object.entries(SIZES)) {
    assert.ok(Number.isFinite(s.nm) && s.nm > 0, `${k}`);
    assert.ok(typeof s.factId === 'string');
  }
  assert.ok(SIZES.ribosome80S.nm > SIZES.trna.nm);
  assert.ok(SIZES.granule.nm > SIZES.granuleCore.nm);
});

test('tricheries d’échelle : chaque texte existe en fr et en en avec les mêmes paramètres', async () => {
  const fr = (await import('../src/i18n/fr/molecules.js')).default.molecules.cheat;
  const en = (await import('../src/i18n/en/molecules.js')).default.molecules.cheat;
  const keys = new Set(SCALE_CHEATS.map((c) => c.id));
  assert.deepEqual(Object.keys(fr).sort(), [...keys].sort());
  assert.deepEqual(Object.keys(en).sort(), [...keys].sort());
  for (const c of SCALE_CHEATS) {
    assert.equal(c.key, `molecules.cheat.${c.id}`);
    for (const p of Object.keys(c.params)) {
      assert.ok(fr[c.id].includes(`{${p}}`), `fr ${c.id} {${p}}`);
      assert.ok(en[c.id].includes(`{${p}}`), `en ${c.id} {${p}}`);
    }
  }
});

test('les modules de src/molecules/ n’utilisent pas Math.random', async () => {
  const { readFile } = await import('node:fs/promises');
  const dir = new URL('../src/molecules/', import.meta.url);
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.js'))) {
    const src = await readFile(new URL(f, dir), 'utf8');
    assert.ok(!/Math\.random/.test(src), f);
  }
});

// ── Épissage : topologie du squelette (S-B1) ──────────────────────────────────────────────────
test('épissage : 1re transestérification (lasso attaché à l’exon 3′), puis ligature (lasso libre)', () => {
  const m = preMrnaModel({ intronScale: 0.12 });
  const intron = m.segments.find((sg) => sg.id === 'intron1');
  const a = intron.from - 1, b = intron.to - 1; // indices 0-based du 1er (G du GU) et du dernier nt de l'intron
  const has = (bonds, i, j, kind) => bonds.some(([x, y, k]) => ((x === i && y === j) || (x === j && y === i)) && (!kind || k === kind));
  const at = (branch, ligate) => rnaBonds(m.sequence.length, m.sequence.length, m.segments, [{ segment: 'intron1', branch, ligate }]);
  const before = at(0, 0);
  assert.ok(has(before, a - 1, a) && has(before, b, b + 1), 'avant : exon 5′–intron–exon 3′ continus');
  const lariat = at(1, 0);
  assert.ok(!has(lariat, a - 1, a), '1re étape : l’exon 5′ est libéré');
  assert.ok(lariat.some(([x, y, k]) => k === 'branch' && (x === a || y === a)), '1re étape : liaison 2′-5′ G du GU ↔ point de branchement');
  assert.ok(has(lariat, b, b + 1), '1re étape : le lasso reste attaché à l’exon 3′');
  assert.ok(!lariat.some(([, , k]) => k === 'ligation'), '1re étape : pas encore de ligature');
  const done = at(1, 1);
  assert.ok(has(done, a - 1, b + 1, 'ligation'), '2e étape : exons ligués');
  assert.ok(!has(done, b, b + 1), '2e étape : lasso libéré');
  // anciens noms : loop = branch, excise = ligate
  assert.deepEqual(rnaBonds(m.sequence.length, m.sequence.length, m.segments, [{ segment: 'intron1', loop: 1, excise: 1 }]), done);
});

test('épissage : aucune liaison du squelette plus longue que ~1,5 pas pendant le lasso et la ligature', () => {
  const m = preMrnaModel({ intronScale: 0.12 });
  const rna = createRna(style, { sequence: m.sequence, segments: m.segments });
  for (const [branch, ligate] of [[0, 0], [0.3, 0], [0.6, 0], [1, 0], [1, 0.6], [1, 1]]) {
    const st = { motion: 0, splice: ['intron1', 'intron2'].map((segment) => ({ segment, branch, ligate })) };
    for (const [i, j] of rna.bonds(st)) {
      const d = rna.nucleotidePosition(i, st).distanceTo(rna.nucleotidePosition(j, st));
      assert.ok(d < 1.5 * NT_SPACING, `branch ${branch}, ligate ${ligate} : ${i}–${j} = ${(d / NT_SPACING).toFixed(2)} pas`);
    }
  }
  rna.dispose();
});

// ── Tunnel, livraison au site A, transfert peptidyle ───────────────────────────────────────────
test('tunnel : capacité lue dans facts.js, résidus sortis, peptide signal sorti au codon 70 par défaut', () => {
  assert.deepEqual(TUNNEL_CAPACITY.range, fact('exitTunnelCapacity').range);
  assert.deepEqual(emergedResidues(20), { value: 0, min: 0, max: 0 });
  const e = emergedResidues(70);
  assert.equal(e.value, 70 - TUNNEL_CAPACITY.value);
  assert.ok(e.min >= PRO_OFFSET, 'au codon 70, le peptide signal (24 aa) est sorti même pour un tunnel de 40 aa');
  const cheat = SCALE_CHEATS.find((c) => c.id === 'tunnelShortened');
  assert.equal(cheat.params.signal, PRO_OFFSET);
  assert.deepEqual([cheat.params.min, cheat.params.max], TUNNEL_CAPACITY.range.map((x) => x + PRO_OFFSET));
});

test('site A : état A/T (CCA tenu hors du PTC par eEF1A), accommodation, rejet ; fonction pure', () => {
  const L = ribosomeLayout();
  const at = aSiteDelivery({ arrive: 1, accommodate: 0 });
  assert.ok(at.anticodon.distanceTo(L.anticodon.A) < 1e-9, 'anticodon sur le codon du site A');
  assert.ok(at.cca.distanceTo(L.ptc) > 0.8, 'A/T : CCA loin du PTC');
  assert.equal(at.eef1a, 1);
  const aa = aSiteDelivery({ arrive: 1, accommodate: 1 });
  assert.ok(aa.cca.distanceTo(L.cca.A) < 1e-9, 'A/A : CCA dans le PTC');
  assert.equal(aa.eef1a, 0, 'eEF1A est parti');
  const far = aSiteDelivery({ arrive: 0 });
  assert.ok(far.anticodon.distanceTo(L.deliveryStart) < 1e-9, 'arrive = 0 : au large, côté A');
  assert.ok(far.anticodon.x > L.sites.A.x, 'arrivée par le côté A');
  const rej = aSiteDelivery({ arrive: 1, accommodate: 0, reject: 1 });
  assert.ok(rej.anticodon.distanceTo(L.deliveryStart) < 1e-9 && rej.visible === 0 && rej.eef1a === 1, 'rejet : repart avec eEF1A');
  assert.deepEqual(aSiteDelivery({ arrive: 0.4, accommodate: 0.2 }).cca.toArray(), aSiteDelivery({ arrive: 0.4, accommodate: 0.2 }).cca.toArray());
  assert.ok(peptidylAttach(0).point.distanceTo(L.cca.P) < 1e-9 && !peptidylAttach(0).onA);
  assert.ok(peptidylAttach(1).point.distanceTo(L.cca.A) < 1e-9 && peptidylAttach(1).onA);
});

test('ribosome : sous-unités en contact (ponts) et canal de l’ARNm libre au cou de la 40S', () => {
  const { small, large } = ribosomeGeometries();
  const ps = small.attributes.position, pl = large.attributes.position;
  const cell = 0.15, grid = new Map();
  const key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < pl.count; i++) {
    const k = key(pl.getX(i), pl.getY(i), pl.getZ(i));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  }
  let contacts = 0, min = Infinity;
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < ps.count; i++) {
    v.fromBufferAttribute(ps, i);
    const [cx, cy, cz] = [v.x, v.y, v.z].map((c) => Math.floor(c / cell));
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
        const d = v.distanceTo(w.fromBufferAttribute(pl, j));
        min = Math.min(min, d);
        if (d < nm(0.5)) contacts++;
      }
    }
  }
  assert.ok(min < nm(0.5), `écart minimal 40S–60S : ${toNm(min).toFixed(2)} nm`);
  assert.ok(contacts > 20, 'plusieurs points de contact');
  // canal de l'ARNm : aucun sommet de la 40S à moins de 0,12 unité (≈ 0,7 nm) de l'axe (y = 0, z = 0) dans la zone des sites
  for (let i = 0; i < ps.count; i++) {
    v.fromBufferAttribute(ps, i);
    if (Math.abs(v.x) < 1.2) assert.ok(Math.hypot(v.y, v.z) > 0.12, `sommet ${i} dans le canal de l'ARNm`);
  }
  // tête derrière et au-dessus de l'ARNm, corps dessous : l'ARNm passe au cou
  let head = false;
  for (let i = 0; i < ps.count && !head; i++) { v.fromBufferAttribute(ps, i); head = v.z < -0.5 && v.y > 0.2 && Math.abs(v.x) < 1; }
  assert.ok(head, 'tête de la 40S au-dessus du plan de l’ARNm, derrière lui');
});

test('eEF1A : axe du bras accepteur en accord avec trnaLayout()', () => {
  const L = trnaLayout();
  const along = new THREE.Vector3(...TRNA_ARM.along);
  const ref = L.acceptorEnd.clone().sub(L.elbow).normalize();
  assert.ok(along.angleTo(ref) < 1e-6);
  const grip = new THREE.Vector3(...TRNA_ARM.grip);
  assert.ok(grip.distanceTo(L.elbow.clone().add(L.acceptorEnd).multiplyScalar(0.5)) < 1e-9, 'prise au milieu du bras accepteur / tige T');
});

// ── Chaîne : ponts et extrémités ──────────────────────────────────────────────────────────────
test('chaîne : pas de pont disulfure sur une chaîne dépliée ; extrémités = résidus visibles', () => {
  const pp = createPolypeptide(style, { folded: foldedProinsulin({ firstPrepro: 1 }) });
  const rods = pp.group.getObjectByName('polypeptide:disulfides');
  const shown = () => {
    let k = 0;
    const m = new THREE.Matrix4(), sc = new THREE.Vector3();
    for (let i = 0; i < rods.count; i++) { rods.getMatrixAt(i, m); if (sc.setFromMatrixScale(m).lengthSq() > 1e-12) k++; }
    // (deux demi-bâtonnets par pont, chacun partant d'un soufre)
    return rods.visible ? k / 2 : 0;
  };
  pp.update({ motion: 0, fold: 0, bridges: 1 });
  assert.equal(shown(), 0, 'fold = 0 : aucun pont');
  pp.update({ motion: 0, fold: 1, bridges: 1 });
  assert.equal(shown(), DISULFIDES.length, 'fold = 1 : les trois ponts');
  pp.update({ motion: 0, fold: 0.3, bridges: 1 });
  for (let i = 0; i < rods.count; i++) {
    const m = new THREE.Matrix4(); rods.getMatrixAt(i, m);
    const sc = new THREE.Vector3().setFromMatrixScale(m);
    assert.ok(sc.y <= 2 * nm(1.5) + 1e-6 || sc.lengthSq() < 1e-12, 'aucun pont plus long que ~2 pas de perles');
  }
  const st = { motion: 0, hide: [{ from: 1, to: PRO_OFFSET, amount: 1 }], visible: 100 };
  const a = pp.anchors(st);
  assert.ok(a.nTerminus.distanceTo(pp.residuePosition(PRO_OFFSET, st)) < 1e-9, 'N = 1er résidu visible (après le peptide signal)');
  assert.ok(a.cTerminus.distanceTo(pp.residuePosition(99, st)) < 1e-9, 'C = dernier résidu visible');
  pp.dispose();
});

// ── Insuline : zinc et dissociation ───────────────────────────────────────────────────────────
test('1MSO : chaque zinc est coordonné par trois His B10 (Zn–NE2 1,9–2,3 Å)', () => {
  assert.equal(INSULIN_STRUCTURE.zincHis.length, 2);
  for (const list of INSULIN_STRUCTURE.zincHis) {
    assert.equal(list.length, 3);
    for (const h of list) {
      assert.equal(h.residue, 10);
      assert.ok(h.distance > 1.9 && h.distance < 2.3, `${h.chain} : ${h.distance}`);
      assert.equal(INSULIN_STRUCTURE.chains.find((c) => c.id === h.chain).type, 'B');
    }
  }
});

test('hexamère : la dissociation reste dans 1,5 × le rayon de l’assemblage', () => {
  const hex = createInsulin(style, { form: 'hexamer' });
  const radius = (k) => {
    hex.update({ motion: 0, dissociate: k });
    hex.group.updateMatrixWorld(true);
    let r = 0;
    const p = new THREE.Vector3();
    hex.group.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.name.startsWith('insulin:chain')) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 7) r = Math.max(r, Math.hypot(...p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).toArray().filter((_, j) => j !== 1)));
    });
    return r;
  };
  const r0 = radius(0), r1 = radius(1);
  assert.ok(r1 > r0 * 1.1, 'les monomères s’écartent');
  assert.ok(r1 <= r0 * 1.5, `écart ${(r1 / r0).toFixed(2)} × le rayon`);
  hex.dispose();
});

// ── Pol II, i18n ──────────────────────────────────────────────────────────────────────────────
test('Pol II : hybride ARN-ADN et coiffe lus dans facts.js', () => {
  assert.deepEqual(HYBRID_BP.range, fact('rnaDnaHybridLength').range);
  assert.deepEqual(CAP_AT_NT.range, fact('capAddedAtLength').range);
  assert.ok(PREPRO_LENGTH > 0);
});

test('i18n : toute clé molecules.* citée dans le code existe en fr et en en', async () => {
  const files = [...(await readdir('src/molecules')).map((f) => `src/molecules/${f}`), 'src/molecules-sheet.js'];
  const keys = new Set();
  for (const f of files) {
    const src = await readFile(f, 'utf8');
    for (const m of src.matchAll(/'molecules\.(items|param|sheet|cheat|entry)\.([A-Za-z0-9_.]+)'/g)) keys.add(`${m[1]}.${m[2]}`);
  }
  const get = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
  for (const k of keys) {
    for (const [lang, dict] of [['fr', fr], ['en', en]]) {
      const v = get(dict.molecules, k);
      assert.ok(v !== undefined, `${lang} : molecules.${k} manquant`);
      if (k.startsWith('items.') && typeof v === 'object' && !k.split('.').slice(1).includes('region')) assert.ok(v.name && v.summary, `${lang} : molecules.${k} sans name/summary`);
    }
  }
});

// ── Phases ordonnées (phases.js) : aucun état interdit atteignable ─────────────────────────────
import {
  elongationCycle, boundElongation, splicingPhase, boundSplice, maturationPhase, boundMaturation, maturationState, DISULFIDE_ORDER,
  ELONGATION_STEPS, REJECTION_STEPS, SPLICING_STEPS, MATURATION_STEPS, CLEAVAGE_AFTER, nonCognateCodon, branchIndex, BRANCH_MIN,
} from '../src/molecules/index.js';
import { translate, CODONS as CODONS_ALL } from '../src/data/genetic-code.js';
import { GENE, REGIONS } from '../src/data/insulin.js';

const grid = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const checkElongation = (e, label) => {
  assert.ok(!(e.accommodate > 0) || e.arrive === 1, `${label} : accommodation pendant l'approche`);
  if (e.step !== 'arrival' && e.step && !e.step.startsWith('wrong') && e.step !== 'rejection') assert.equal(e.arrive, 1, `${label} : état A/T sans anticodon apparié`);
  assert.ok(!(e.transfer > 0) || e.accommodate === 1, `${label} : transfert avant l'accommodation`);
  assert.ok(!(e.translocate > 0) || e.transfer === 1, `${label} : translocation sans transfert`);
  assert.ok(!(e.eExit > 0) || e.translocate === 3, `${label} : sortie du site E avant la translocation`);
};

test('élongation : sous-étapes ordonnées, sortie de l’ARNt du site E, retour à l’état initial un codon plus loin', () => {
  for (const reject of [false, true]) {
    const total = (reject ? REJECTION_STEPS.length : 0) + ELONGATION_STEPS.length;
    let last = -1;
    for (const u of grid(700)) {
      const e = elongationCycle(u * total, { reject });
      checkElongation(e, `phase ${(u * total).toFixed(2)}`);
      assert.ok(e.stepIndex >= last, 'sous-étapes dans l’ordre');
      last = e.stepIndex;
      assert.ok(!(e.eef2 > 0) || e.transfer === 1, 'eEF2 seulement après le transfert');
      assert.ok(e.eef1a === 1 || e.arrive === 1, 'eEF1A ne part qu’une fois l’ARNt arrivé');
      if (reject) {
        // rien du bon ARNt tant que le mauvais n'est pas reparti ; le mauvais ne va jamais plus loin que l'arrivée
        assert.ok(!(e.arrive > 0) || e.wrong.reject === 1, 'bon ARNt avant le départ de l’ARNt non apparié');
        assert.ok(e.wrong.arrive < 1, 'l’ARNt non apparié n’atteint jamais l’état apparié');
      }
      assert.equal(e.place, 'cytoplasm');
    }
    const end = elongationCycle(total, { reject });
    assert.equal(end.step, 'eExit');
    assert.ok(end.translocate === 3 && end.eExit === 1 && end.residuesAdded === 1 && end.eef2 === 0 && end.ratchet === 0);
    const start = elongationCycle(0, { reject });
    assert.ok(start.arrive === 0 && start.transfer === 0 && start.translocate === 0 && start.eExit === 0);
  }
  assert.deepEqual(ELONGATION_STEPS.map((s) => s.id), ['arrival', 'codonCheck', 'gtpHydrolysis', 'accommodation', 'peptidylTransfer', 'translocation', 'eExit']);
});

test('élongation : anciens paramètres séparés bornés (aucune combinaison interdite)', () => {
  const v = [0, 0.3, 0.99, 1];
  for (const arrive of v) for (const accommodate of v) for (const transfer of v) for (const translocate of [0, 1.5, 3]) for (const eExit of v) for (const reject of [0, 0.5, 1]) {
    const e = boundElongation({ arrive, accommodate, transfer, translocate, eExit, reject });
    checkElongation(e, JSON.stringify({ arrive, accommodate, transfer, translocate, eExit, reject }));
    if (reject > 0 && accommodate > 0 && arrive === 1) assert.ok(e.reject === 0 || e.accommodate === 0);
    if (e.reject > 0) assert.ok(e.accommodate === 0 && e.transfer === 0 && e.translocate === 0, 'rien après un rejet');
    // la livraison au site A et l'attache de la chaîne passent par les mêmes bornes
    const d = aSiteDelivery({ arrive, accommodate, reject });
    const free = aSiteDelivery({ arrive, accommodate: 0, reject });
    if (!(arrive === 1 && reject === 0)) assert.ok(d.cca.distanceTo(free.cca) < 1e-9, 'pas d’accommodation sans arrivée complète');
  }
  assert.equal(peptidylAttach(1, undefined, { accommodate: 0.5 }).onA, false, 'pas de transfert avant l’accommodation');
});

test('ARNt rejeté : anticodon non apparié à la base 2, autre acide aminé, jamais un stop', () => {
  for (const c of CODONS_ALL) {
    if (translate(c) === '*') continue;
    const w = nonCognateCodon(c);
    assert.notEqual(w[1], c[1]);
    assert.equal(w[0] + w[2], c[0] + c[2]);
    assert.notEqual(translate(w), '*');
    assert.notEqual(translate(w), translate(c));
  }
});

test('épissage : phase ordonnée ; le lasso ne part jamais avant la ligature (anciens paramètres compris)', () => {
  let last = -1;
  for (const u of grid(400)) {
    const s = splicingPhase(u * SPLICING_STEPS.length);
    assert.ok(s.stepIndex >= last); last = s.stepIndex;
    assert.ok(!(s.ligate > 0) || s.branch >= 0.5, 'ligature avant le branchement');
    assert.ok(!(s.gone > 0) || s.ligate === 1, 'lasso parti avant la ligature');
    assert.equal(s.place, 'nucleus');
  }
  const v = [0, 0.3, 0.49, 0.5, 0.8, 1];
  for (const branch of v) for (const ligate of v) for (const gone of v) {
    const b = boundSplice({ branch, ligate, gone });
    assert.ok(!(b.ligate > 0) || b.branch >= 0.5);
    assert.ok(!(b.gone > 0) || b.ligate === 1);
  }
  // l'ancien état interdit (branch 1, ligate 0, gone 1) laisse le lasso attaché à l'exon 3′
  const m = preMrnaModel({ intronScale: 0.12 });
  const intron = m.segments.find((sg) => sg.id === 'intron1');
  const bonds = rnaBonds(m.sequence.length, m.sequence.length, m.segments, [{ segment: 'intron1', branch: 1, ligate: 0, gone: 1 }]);
  assert.ok(bonds.some(([x, y]) => x === intron.to - 1 && y === intron.to), 'lasso encore attaché');
  assert.ok(!bonds.some(([, , k]) => k === 'ligation'));
});

test('introns : extrémités réelles intactes, point de branchement dans la zone N, 21 à 34 nt avant la fin', () => {
  const m = preMrnaModel({ intronScale: 0.12 });
  const introns = GENE.segments.filter((s) => s.type === 'intron');
  for (const s of introns) {
    const seg = m.segments.find((x) => x.id === `intron${s.number}`);
    const a = seg.from - 1, b = seg.to - 1;
    assert.equal(m.sequence.slice(a, a + s.donorRna.length), s.donorRna, 'site donneur réel intact');
    assert.equal(m.sequence.slice(b + 1 - s.acceptorRna.length, b + 1), s.acceptorRna, 'site accepteur réel intact');
    const bp = branchIndex(a, b);
    assert.equal(m.sequence[bp], 'A', 'le point de branchement est un A');
    assert.ok(bp >= a + s.donorRna.length && bp <= b - s.acceptorRna.length, 'dans la zone intérieure (N), jamais sur un nucléotide réel');
    assert.ok(b - bp >= 21 && b - bp <= 34, `${b - bp} nt avant l'extrémité 3′ (21 à 34, PMID 18285363)`);
    assert.ok(BRANCH_MIN >= 21);
  }
  // les perles affichées des extrémités gardent leur base réelle, quel que soit l'état d'épissage
  const rna = createRna(style, { sequence: m.sequence, segments: m.segments });
  for (const ph of [0, 1, 1.5, 2.5, 4]) {
    const r = splicingPhase(ph);
    rna.update({ motion: 0, splice: ['intron1', 'intron2'].map((segment) => ({ segment, ...r })) });
    for (const s of introns) {
      const seg = m.segments.find((x) => x.id === `intron${s.number}`);
      const ends = [...Array(s.donorRna.length).keys()].map((k) => seg.from - 1 + k).concat([...Array(s.acceptorRna.length).keys()].map((k) => seg.to - s.acceptorRna.length + k));
      for (const i of ends) assert.equal(rna.pickKeyFor(i), `molecules.items.rnaBase${m.sequence[i]}`, `nt ${i} (phase ${ph})`);
    }
  }
  rna.dispose();
});

test('maturation : ordre biologique, lieux, coupures après 24, 56 et 89 ; anciens paramètres bornés', () => {
  assert.deepEqual([CLEAVAGE_AFTER.bc, CLEAVAGE_AFTER.ca], [56, 89]);
  let last = -1;
  const check = (r, label) => {
    assert.ok(!(r.fold > 0) || r.signalCut === 1, `${label} : repliement avant la coupure du signal`);
    assert.ok(r.bridges.every((x) => x <= r.fold + 1e-12), `${label} : ponts sur chaîne dépliée`);
    // ordre consensus : B19–A20, puis B7–A7, puis A6–A11 (un pont ne commence qu'une fois le précédent formé)
    const bo = DISULFIDE_ORDER.map((id) => r.bridges[DISULFIDES.findIndex((d) => d.id === id)]);
    for (let k = 1; k < bo.length; k++) assert.ok(!(bo[k] > 0) || bo[k - 1] >= 1, `${label} : pont ${DISULFIDE_ORDER[k]} avant ${DISULFIDE_ORDER[k - 1]}`);
    if (r.cuts.length) assert.ok(r.fold === 1 && r.bridges.every((x) => x === 1) && r.place === 'granule', `${label} : coupure hors du granule ou avant le repliement`);
    assert.ok(!(r.trimBC > 0) || r.cuts.includes(56), `${label} : CPE avant PC1/3 (B–C)`);
    assert.ok(!(r.trimCA > 0) || r.cuts.includes(89), `${label} : CPE avant la coupure C–A`);
    assert.ok(!(r.cMove > 0) || (r.cuts.includes(56) && r.cuts.includes(89)), `${label} : peptide C parti encore lié`);
  };
  for (const u of grid(500)) {
    const r = maturationPhase(u * MATURATION_STEPS.length);
    check(r, `phase ${(u * MATURATION_STEPS.length).toFixed(2)}`);
    assert.ok(r.stepIndex >= last); last = r.stepIndex;
    assert.equal(r.place, MATURATION_STEPS[r.stepIndex].place);
  }
  assert.deepEqual(MATURATION_STEPS.map((s) => s.place), ['erLumen', 'erLumen', 'erLumen', 'erLumen', 'golgi', 'granule', 'granule', 'granule', 'granule', 'granule']);
  const v = [0, 0.4, 0.6, 1];
  for (const signalCut of v) for (const fold of v) for (const bridges of v) for (const cut of v) for (const trim of v) for (const cMove of v) {
    const b = boundMaturation({ signalCut, fold, bridges, cut, trim, cMove });
    assert.ok(!(b.fold > 0) || b.signalCut === 1);
    assert.ok(!(b.cut > 0) || (b.fold === 1 && b.bridges.every((x) => x === 1)));
    assert.ok(!(b.cutCA > 0) || b.cutBC === 1, 'C/A coupée avant B/C');
    assert.ok(!(b.trimBC > 0) || b.cutBC === 1, 'CPE avant PC1/3 (B/C)');
    assert.ok(!(b.trimCA > 0) || b.cutCA === 1, 'CPE avant PC1/3 (C/A)');
    assert.ok(!(b.cMove > 0) || (b.trimBC === 1 && b.trimCA === 1), 'peptide C parti avant la CPE');
    const st = maturationState({ signalCut, fold, bridges, cut, trim, cMove });
    if (st.cut.includes(56)) assert.equal(st.place, 'granule');
    assert.ok(!(st.move[0].amount > 0) || (st.cut.includes(56) && st.cut.includes(89)));
    assert.ok(!st.cut.includes(89) || st.cut.includes(56), 'ancien paramètre : C/A avant B/C');
    assert.ok(!(st.move[0].amount > 0) || (st.hide[1].amount === 1 && st.hide[2].amount === 1), 'ancien paramètre : peptide C parti avant la CPE');
  }
});

test('chaîne : une liaison coupée (state.cut) n’a plus de bâtonnet', () => {
  const pp = createPolypeptide(style, { folded: foldedProinsulin({ firstPrepro: 1 }) });
  const links = [];
  pp.group.traverse((o) => { if (o.isInstancedMesh && o.count === PREPRO_LENGTH - 1) links.push(o); });
  assert.equal(links.length, 1);
  const m = new THREE.Matrix4(), sc = new THREE.Vector3();
  const linkScale = (prepro) => { links[0].getMatrixAt(prepro - 1, m); return sc.setFromMatrixScale(m).length(); };
  const st = maturationState(maturationPhase(MATURATION_STEPS.length));
  pp.update({ motion: 0, ...st });
  for (const after of [24, 56, 89]) assert.ok(linkScale(after) < 1e-6, `liaison ${after}→${after + 1} rompue`);
  assert.ok(linkScale(30) > 1e-3 && linkScale(70) > 1e-3 && linkScale(95) > 1e-3, 'les autres liaisons restent');
  // avant les coupures : continue
  pp.update({ motion: 0, ...maturationState(maturationPhase(4.5)) });
  for (const after of [56, 89]) assert.ok(linkScale(after) > 1e-3, `liaison ${after}→${after + 1} présente avant PC1/3`);
  pp.dispose();
});

test('rôle dibasic : les jonctions B-C et C-A (RR, KR) ont leur propre rôle, résolu vers la palette', async () => {
  const { residueRole, resolveRole } = await import('../src/molecules/index.js');
  const { REGIONS } = await import('../src/data/insulin.js');
  for (const id of ['bcJunction', 'caJunction']) {
    const r = REGIONS.find((x) => x.id === id);
    for (let p = r.prepro.start; p <= r.prepro.end; p++) assert.equal(residueRole(r.sequence[p - r.prepro.start], p), 'dibasic', `${id} ${p}`);
  }
  assert.ok(style.palette[resolveRole(style, 'dibasic').role], 'repli dibasic résolu');
});

test('Pol II : le transcrit naissant est un préfixe du transcrit primaire, jamais de l\'ARNm mature', async () => {
  const { nascentTranscript, preMrnaModel } = await import('../src/molecules/index.js');
  const { GENE } = await import('../src/data/insulin.js');
  const pre = preMrnaModel({ intronScale: 1 }).sequence;
  const mature = SEQUENCES.mrna.seq;
  const exon1 = GENE.segments[0].length;
  for (const n of [1, 20, exon1, exon1 + 1, 60, 80]) {
    const { sequence, segments } = nascentTranscript(n);
    assert.equal(sequence, pre.slice(0, n), `préfixe du pré-ARNm (${n} nt)`);
    assert.ok(!/T/.test(sequence), 'pas de T dans un ARN');
    if (n > exon1) assert.notEqual(sequence, mature.slice(0, n), `${n} nt : pas l'ARNm mature`);
    assert.ok(!segments.some((g) => g.type === 'cds'), 'aucun segment CDS dans les 80 premiers nt du transcrit');
  }
  // après l'exon 1 vient le donneur réel de l'intron 1 (GU…), pas l'exon 2
  assert.equal(nascentTranscript(exon1 + 6).sequence.slice(exon1), GENE.segments[1].donorRna);
});

test('ARN : la mise en page mémorisée suit un état modifié en place (champ réassigné) et un autre état', () => {
  const m = preMrnaModel({ intronScale: 0.12 });
  const rna = createRna(style, { sequence: m.sequence, segments: m.segments });
  const fresh = (st, i) => createRna(style, { sequence: m.sequence, segments: m.segments }).nucleotidePosition(i, st);
  const st = { motion: 0, time: 0, visible: 200 };
  const a = rna.nucleotidePosition(150, st).clone();
  st.splice = [{ segment: 'intron1', branch: 1, ligate: 1 }]; // champ ajouté en place
  const b = rna.nucleotidePosition(150, st).clone();
  assert.ok(b.distanceTo(fresh(st, 150)) < 1e-9, 'champ ajouté : mise en page recalculée');
  st.time = 3; st.motion = 1; // champs réassignés en place
  const c = rna.nucleotidePosition(150, st).clone();
  assert.ok(c.distanceTo(fresh(st, 150)) < 1e-9, 'champs réassignés : mise en page recalculée');
  assert.ok(a.distanceTo(fresh({ motion: 0, time: 0, visible: 200 }, 150)) < 1e-9);
  rna.dispose();
});
