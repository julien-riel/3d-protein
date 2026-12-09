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
} from '../src/molecules/index.js';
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
