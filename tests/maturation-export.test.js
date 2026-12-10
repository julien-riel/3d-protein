// Chapitres 2 (maturation) et 3 (export) : fonctions pures de l'état en fonction du temps.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const { default: processing, processingState, splicePhaseAt } = await import('../src/chapters/02-processing.js');
const { default: exportChapter, exportState } = await import('../src/chapters/03-export.js');
const { preMrnaModel, matureMrnaModel, spliceShortening } = await import('../src/molecules/index.js');
const { INTRON_SCALE, POLYA_SHOWN } = await import('../src/chapters/mrna-scene.js');

const D2 = processing.duration, D3 = exportChapter.duration;
const times = (D, n = 400) => Array.from({ length: n + 1 }, (_, k) => (D * k) / n);
const model = preMrnaModel({ intronScale: INTRON_SCALE });

test('splicePhaseAt : 0 avant le premier repère, 4 après le dernier, croissante', () => {
  const K = [10, 12, 14, 16, 18];
  assert.equal(splicePhaseAt(0, K), 0);
  assert.equal(splicePhaseAt(10, K), 0);
  assert.equal(splicePhaseAt(13, K), 1.5);
  assert.equal(splicePhaseAt(18, K), 4);
  assert.equal(splicePhaseAt(99, K), 4);
  let prev = -1;
  for (let s = 0; s <= 20; s += 0.05) { const p = splicePhaseAt(s, K); assert.ok(p >= prev); prev = p; }
});

test('spliceShortening : nul avant l’épissage, puis exactement la longueur des introns dessinés', () => {
  assert.equal(spliceShortening(model.segments, processingState(0).splice), 0);
  const introns = model.segments.filter((g) => g.id.startsWith('intron')).reduce((n, g) => n + g.to - g.from + 1, 0);
  const end = spliceShortening(model.segments, processingState(D2).splice);
  assert.ok(Math.abs(end - introns) < 1e-9, `${end} ≠ ${introns}`);
  // pré-ARNm dessiné − introns = ARNm mature (même nombre de nucléotides que les données)
  assert.equal(model.sequence.length - introns, matureMrnaModel().sequence.length);
  let prev = -1;
  for (const s of times(D2)) {
    const k = spliceShortening(model.segments, processingState(s).splice);
    assert.ok(k >= prev - 1e-9, `raccourcissement décroissant à s = ${s}`);
    prev = k;
  }
});

test('processingState : coiffe, puis épissages, puis coupure, puis queue poly(A)', () => {
  const first = (pred) => times(D2).find((s) => pred(processingState(s)));
  const capped = first((st) => st.cap >= 1);
  const spliceStart = first((st) => st.splice.some((sp) => sp.branch > 0));
  const spliced = first((st) => st.splice.every((sp) => sp.gone >= 1));
  const cut = first((st) => st.cut);
  const tail = first((st) => st.polyA > 0);
  assert.ok(capped < spliceStart, 'coiffe avant l’épissage');
  assert.ok(spliceStart < spliced && spliced <= cut, 'épissages avant la coupure (ordre montré, simplification déclarée)');
  assert.ok(cut < tail, 'queue poly(A) après la coupure');
  assert.equal(processingState(D2).polyA, POLYA_SHOWN);
  // intron 1 avant intron 2
  const i1 = first((st) => st.splice[0].gone >= 1), i2 = first((st) => st.splice[1].branch > 0);
  assert.ok(i1 <= i2);
});

test('exportState : compaction sur place, errance, puis traversée de la tête (5′) toujours en avant', () => {
  const L = { h0: 0, basket: 10, entry: 14, out: 35 };
  assert.equal(exportState(0, L).coil, 0);
  assert.equal(exportState(0, L).head, 0);
  assert.equal(exportState(6, L).head, 0, 'immobile pendant la compaction');
  assert.ok(exportState(6, L).coil > 0.99, 'compacte avant le trajet');
  let prev = -1;
  for (const s of times(D3)) {
    const st = exportState(s, L);
    assert.ok(st.head >= prev - 1e-9, `la tête recule à s = ${s}`);
    prev = st.head;
  }
  assert.ok(exportState(D3, L).head >= L.out, 'la mRNP finit entière côté cytoplasme');
  // l'étape « traversée » commence quand la coiffe touche le canal
  const cross = exportChapter.beats.find((b) => b.id === 'cross').at * D3;
  assert.ok(Math.abs(exportState(cross, L).head - L.entry) < 1e-6, 'coiffe à l’entrée du canal au début de la traversée');
  // déroulement partiel dans le canal, puis repli
  assert.ok(exportState(cross + 0.5, L).unwind > 10);
  assert.equal(exportState(D3, L).unwind, 0);
  // protéines et NXF1–NXT1 : fixés avant le trajet, NXF1 détaché seulement dans le cytoplasme
  assert.ok(exportState(6, L).grains >= 1);
  const cyto = exportChapter.beats.find((b) => b.id === 'cytoplasm').at * D3;
  assert.equal(exportState(cyto, L).release, 0);
  assert.ok(exportState(D3, L).release > 0.99);
});

test('export : accrochage et décrochage de même durée (faits sourcés), passage du canal bien plus court', async () => {
  const { fact } = await import('../src/data/facts.js');
  assert.equal(fact('mrnaExportDockingTime').value, fact('mrnaExportReleaseTime').value);
  assert.ok(fact('mrnaExportTransportTime').range[1] < fact('mrnaExportDockingTime').value);
  const cross = exportChapter.beats.find((b) => b.id === 'cross');
  assert.equal(cross.params.dock, String(fact('mrnaExportDockingTime').value));
});

test('export : passage du canal ralenti davantage (≥ 2 s à l’écran), facteur calculé depuis les faits', async () => {
  const { fact } = await import('../src/data/facts.js');
  const { EXPORT_SLOW, EXPORT_PASS_SLOW, EXPORT_PASS_MIN_S } = await import('../src/molecules/scale.js');
  const pass = (fact('mrnaExportTransportTime').range[1] * EXPORT_PASS_SLOW) / 1000;
  assert.ok(pass >= EXPORT_PASS_MIN_S && pass < EXPORT_PASS_MIN_S + 0.5, `passage ${pass} s`);
  assert.ok(EXPORT_PASS_SLOW >= EXPORT_SLOW && EXPORT_PASS_SLOW % 10 === 0);
  // la traversée (étape « cross ») dure le passage : l'étape suivante commence après la sortie de la tête
  const D = exportChapter.duration;
  const at = (id) => exportChapter.beats.find((b) => b.id === id).at * D;
  assert.ok(at('cytoplasm') - at('cross') >= pass);
});

test('intron 2 : le codon coupé vient des données et tombe dans le peptide C', async () => {
  const { GENE, CODONS } = await import('../src/data/insulin.js');
  const { codonIndex, codonRna } = GENE.intron2Split;
  const c = CODONS.find((x) => x.index === codonIndex);
  assert.equal(c.region, 'cPeptide');
  assert.equal(c.rnaCodon, codonRna);
  assert.equal(c.intronSplit?.intron, 2);
  const p = processing.beats.find((b) => b.id === 'intron2').params;
  assert.deepEqual([p.codon, p.codonRna], [String(codonIndex), codonRna]);
});
