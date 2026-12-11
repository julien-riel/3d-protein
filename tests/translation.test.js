// Chapitres 4 (charge des ARNt) et 5 (initiation) : faits affichés et fonctions pures du temps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const { default: charging, chargingState, CHARGING_TIMES: T4 } = await import('../src/chapters/04-trna-charging.js');
const { default: initiation, initiationState, ribosomePosition, initiatorAnticodon, INITIATION_TIMES: T5 } = await import('../src/chapters/05-initiation.js');
const { AUG_CENTER, LOAD_P, ntX } = await import('../src/chapters/translation-scene.js');
const { ribosomeLayout, NT_SPACING, SCAN_SLOW, INIT_MRNA_NT } = await import('../src/molecules/index.js');
const { MRNA, SEQUENCES, CODONS } = await import('../src/data/insulin.js');
const { START_CODON, complementRna, HUMAN_TRNA, pairing, ANTICODON_BASES } = await import('../src/data/genetic-code.js');
const { fact } = await import('../src/data/facts.js');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAIR = { A: 'U', U: 'A', G: 'C', C: 'G' };
const times = (D, n = 600) => Array.from({ length: n + 1 }, (_, k) => (D * k) / n);
const seq = SEQUENCES.mrna.seq;
const beatAt = (ch, id) => ch.beats.find((b) => b.id === id).at * ch.duration;

test('anticodon de l’ARNt initiateur : 3′-UAC-5′, complémentaire et antiparallèle de 5′-AUG-3′', () => {
  const ac = complementRna(START_CODON); // aligné base à base sous le codon, donc lu 3′ → 5′
  assert.equal(ac, 'UAC');
  for (let i = 0; i < 3; i++) assert.equal(PAIR[START_CODON[i]], ac[i], `paire ${i + 1}`);
  // lu 5′ → 3′, l'anticodon est CAU : antiparallèle
  assert.equal([...ac].reverse().join(''), 'CAU');
  const rec = charging.beats.find((b) => b.id === 'recognize').params;
  assert.equal(rec.anticodon, 'UAC');
  assert.equal(initiation.beats.find((b) => b.id === 'start').params.anticodon, 'UAC');
});

test('ARNt rejeté : l’ARNt-Ala humain qui lit GCC (codon 2), anticodon réel 3′-CGI-5′ (inosine en 34)', () => {
  const p = charging.beats.find((b) => b.id === 'reject').params;
  assert.equal(p.codon, CODONS[1].rnaCodon);
  assert.equal(p.codon, 'GCC');
  assert.equal(p.aa, 'Ala');
  // pas d'ARNt-Ala GGC chez l'humain (GtRNAdb hg38) : gène AGC, A34 désaminée en inosine
  assert.equal(HUMAN_TRNA.AlaGCC.gene, 'AGC');
  assert.equal(HUMAN_TRNA.AlaGCC.mature, 'IGC');
  assert.equal(p.anticodon, 'CGI', 'affiché 3′→5′, aligné sous 5′-GCC-3′');
  assert.notEqual(p.anticodon, complementRna('GCC'));
  // G–C et C–G Watson-Crick, puis C•I bancal en 3e position du codon
  assert.deepEqual(pairing('GCC', HUMAN_TRNA.AlaGCC.mature), ['wc', 'wc', 'wobble']);
  assert.deepEqual(pairing(START_CODON, 'CAU'), ['wc', 'wc', 'wc']);
  // l'inosine n'apparie jamais un G ; elle n'est jamais en position 1 ou 2 du codon
  assert.deepEqual(pairing('GCG', 'IGC'), ['wc', 'wc', null]);
  assert.ok(ANTICODON_BASES.includes('I'));
  assert.notEqual(p.anticodon, complementRna(START_CODON));
});

test('codon initiateur : nucléotides 60–62 de l’ARNm, premier AUG, contexte de Kozak des données', () => {
  assert.equal(MRNA.startCodon.start, 60);
  assert.equal(MRNA.startCodon.end, 62);
  assert.equal(seq.slice(MRNA.startCodon.start - 1, MRNA.startCodon.end), 'AUG');
  assert.equal(seq.indexOf('AUG'), MRNA.startCodon.start - 1, 'pas d’AUG plus en amont dans la 5′UTR');
  assert.ok(!/T/.test(seq.slice(0, INIT_MRNA_NT)), 'pas de T dans l’ARN');
  // AUG_CENTER : indice 0 du nucléotide central (U) de l'AUG
  assert.equal(seq[AUG_CENTER], 'U');
  const p = initiation.beats.find((b) => b.id === 'start').params;
  assert.deepEqual([p.from, p.to], ['60', '62']);
  assert.equal(p.m3, seq[MRNA.startCodon.start - 1 - 3]);
  assert.equal(p.p4, seq[MRNA.startCodon.end]);
  assert.equal(initiation.beats.find((b) => b.id === 'ready').params.codon, seq.slice(MRNA.startCodon.end, MRNA.startCodon.end + 3));
});

test('balayage : de 5′ vers 3′ (indice jamais décroissant, ribosome vers +x), AUG atteint au début de l’étape « codon initiateur »', () => {
  let prev = -Infinity, prevX = -Infinity;
  for (const s of times(initiation.duration)) {
    const st = initiationState(s);
    assert.ok(st.pIndex >= prev - 1e-9, `recul à s = ${s}`);
    const x = ribosomePosition(st).x;
    if (s >= T5.APPROACH[1]) { assert.ok(x >= prevX - 1e-9, `ribosome vers 5′ à s = ${s}`); prevX = x; }
    prev = st.pIndex;
  }
  assert.ok(LOAD_P > 0 && LOAD_P < AUG_CENTER - 3, 'chargement près de la coiffe, en amont de l’AUG');
  assert.equal(initiationState(T5.SCAN[0]).pIndex, LOAD_P);
  assert.ok(Math.abs(initiationState(beatAt(initiation, 'start')).pIndex - AUG_CENTER) < 1e-9);
  assert.ok(T5.SCAN[1] <= beatAt(initiation, 'start'));
  // l'ARNm est posé 5′ → 3′ le long de +x
  assert.ok(ntX(AUG_CENTER) > ntX(0));
});

test('balayage ralenti ×SCAN_SLOW par rapport au fait scanningRate', () => {
  const rate = fact('scanningRate').value;
  const real = (AUG_CENTER - LOAD_P) / rate;
  assert.ok(Math.abs((T5.SCAN[1] - T5.SCAN[0]) - real * SCAN_SLOW) < 1e-9);
  assert.equal(initiation.beats.find((b) => b.id === 'scan').params.rate, String(rate));
});

test('Met-ARNtᵢ au site P, jamais au site A ; sur le codon AUG à la fin', () => {
  const L = ribosomeLayout();
  assert.ok(L.anticodon.P.distanceTo(L.anticodon.A) > 0.3);
  for (const s of times(initiation.duration, 120)) {
    const st = initiationState(s);
    const p = initiatorAnticodon(st);
    const r = ribosomePosition(st);
    assert.ok(p.distanceTo(r.clone().add(L.anticodon.P)) < 1e-9);
  }
  const end = initiationState(initiation.duration);
  // le site P (centre) est sur le nucléotide central de l'AUG ; le site A sur le codon 2
  const sp = ribosomePosition(end).x + L.sites.P.x;
  assert.ok(Math.abs(sp - ntX(AUG_CENTER)) < 1e-6, `${sp} ≠ ${ntX(AUG_CENTER)}`);
  const sa = ribosomePosition(end).x + L.sites.A.x;
  assert.ok(Math.abs(sa - ntX(AUG_CENTER + 3)) < NT_SPACING * 0.6, 'site A sur le codon 2');
});

test('charge : activation (Met-AMP + PPi) avant le transfert ; AMP libéré après ; mauvais ARNt parti avant le bon', () => {
  const D = charging.duration;
  for (const s of times(D)) {
    const st = chargingState(s);
    if (st.ppi > 0) assert.ok(st.bonded, `PPi libéré avant la liaison Met–AMP (s = ${s})`);
    if (st.transfer > 0) assert.ok(st.bonded && st.ppi === 1 && st.rightIn === 1, `transfert prématuré (s = ${s})`);
    if (st.charged) assert.ok(st.transfer === 1);
    if (st.amp > 0) assert.ok(st.charged, `AMP parti avant le transfert (s = ${s})`);
    if (st.rightIn > 0) assert.ok(st.wrongOut === 1, `les deux ARNt ensemble (s = ${s})`);
    if (st.release > 0) assert.ok(st.charged && st.amp === 1);
  }
  assert.ok(T4.REACT < beatAt(charging, 'reject'));
  assert.ok(T4.MOVE_MET[0] >= beatAt(charging, 'transfer'));
  assert.equal(chargingState(D).charged, true);
});

test('déterminisme : mêmes états au même instant, quel que soit l’ordre des appels', () => {
  const ts = times(charging.duration, 97);
  const a = ts.map((s) => JSON.stringify(chargingState(s)));
  const b = [...ts].reverse().map((s) => JSON.stringify(chargingState(s))).reverse();
  assert.deepEqual(a, b);
  const u = times(initiation.duration, 97);
  const c = u.map((s) => JSON.stringify(initiationState(s)) + ribosomePosition(initiationState(s)).toArray().join());
  const d = [...u].reverse().map((s) => JSON.stringify(initiationState(s)) + ribosomePosition(initiationState(s)).toArray().join()).reverse();
  assert.deepEqual(c, d);
  for (const f of ['04-trna-charging.js', '05-initiation.js', 'translation-scene.js']) {
    const src = readFileSync(resolve(ROOT, 'src/chapters', f), 'utf8');
    assert.ok(!/Math\.random/.test(src), `${f} : Math.random`);
    assert.ok(!/#[0-9a-fA-F]{6}\b/.test(src), `${f} : couleur en dur`);
  }
});
