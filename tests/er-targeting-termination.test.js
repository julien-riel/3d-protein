// Chapitres 7 (adressage au RE) et 8 (terminaison) : codons, codon stop sans ARNt, coupure 24 | 25 côté lumière,
// chaîne toujours dans le canal quand elle traverse la membrane, ordre des événements, déterminisme, raccords.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const ER = await import('../src/chapters/er-scene.js');
const { default: ch7 } = await import('../src/chapters/07-er-targeting.js');
const { default: ch8 } = await import('../src/chapters/08-termination.js');
const { default: ch9 } = await import('../src/chapters/09-folding.js');
const { default: ch6, elongationState } = await import('../src/chapters/06-elongation.js');
const { CODONS, SEQUENCES, PREPRO_LENGTH, PRO_LENGTH } = await import('../src/data/insulin.js');
const { HUMAN_TRNA, pairing } = await import('../src/data/genetic-code.js');
const { manifestEntry } = await import('../src/chapters/manifest.js');
const { SCALE_CHEATS } = await import('../src/molecules/scale.js');

const { erState, chainPath, channelCoords, CYCLES, DUR7, DUR8, S7, S8, SIGNAL, LAST_N, STOP_N, STOP_AT, SEC61_R, CAP, W, L, CUT_SITE, SIGNAL_OUT_CODON } = ER;
const TOTAL = DUR7 + DUR8;
const times = (n = 1500) => Array.from({ length: n + 1 }, (_, k) => (TOTAL * k) / n);
const aligned = (m) => [...m].reverse().join('');
const MEMBRANE_HALF = 0.45;

test('codons : 60 à 71 au chapitre 7, 72 à 76 au début du chapitre 8, ellipse 77–108, puis 109 (Cys), 110 (Asn) et UAG', () => {
  const decoded = CYCLES.filter((c) => c.d > 0).map((c) => c.k + 1);
  assert.deepEqual(decoded, [...Array.from({ length: 17 }, (_, i) => SIGNAL_OUT_CODON + 1 + i), 109, 110]);
  assert.equal(ER.ELL_FROM, 77);
  // l'ellipse vient après le raccord sans voile avec le chapitre 7 (la caméra y glisse d'un plan à l'autre)
  assert.ok(ER.ELLIPSIS8 > 5.5);
  assert.equal(ER.ELL_TO, 108);
  assert.ok(ch8.ellipses.includes(ER.ELLIPSIS8));
  assert.equal(CODONS[108].aa3, 'Cys');
  assert.equal(CODONS[109].aa3, 'Asn');
  assert.equal(LAST_N, 110);
  assert.equal(STOP_N, 111);
  assert.equal(CODONS[STOP_N - 1].rnaCodon, 'UAG');
  assert.equal(PREPRO_LENGTH, LAST_N);
  // chaque ARNt montré est un ARNt humain réel, dont l'anticodon s'apparie au codon (antiparallèle)
  for (const n of decoded) {
    const t = ER.trnaFor(n);
    assert.ok(t, `ARNt pour le codon ${n}`);
    assert.ok(!/T/.test(t.mature), 'pas de T dans un ARN');
    assert.equal(t.codon, CODONS[n - 1].rnaCodon);
    assert.ok(pairing(CODONS[n - 1].rnaCodon, t.mature).every((p) => p !== null), `appariement codon ${n}`);
  }
});

test('codon stop : aucun ARNt ne le lit, jamais d’ARNt au site A face à UAG, pas d’acide aminé', () => {
  assert.equal(ER.trnaFor(STOP_N), undefined);
  assert.ok(!Object.values(HUMAN_TRNA).some((t) => t.codon === 'UAG'));
  for (const g of times()) {
    const st = erState(g);
    // l'ARNt apporté au site A lit au plus le codon 110
    assert.ok(st.el.k + 1 <= LAST_N, `g = ${g}`);
    assert.ok(st.chainLen <= LAST_N);
    // eRF1 n'arrive qu'une fois le codon stop au site A
    if (st.erf.arrive > 0) assert.ok(g >= STOP_AT);
  }
  // au site A face au codon stop : le cycle du codon 110 est achevé
  const st = erState(STOP_AT + 0.01);
  assert.equal(st.el.k, LAST_N - 1);
  assert.ok(st.el.translocate >= 3);
  assert.equal(st.chainLen, LAST_N);
});

test('coupure : entre Ala24 et Phe25, par la signal peptidase, côté lumière, après sa venue ; proinsuline de 86 aa (N : Phe)', () => {
  const prepro = SEQUENCES.preproinsulin.seq;
  assert.equal(SIGNAL.end, 24);
  assert.equal(prepro[SIGNAL.end - 1], 'A');
  assert.equal(prepro[SIGNAL.end], 'F');
  assert.equal(PRO_LENGTH, 86);
  assert.equal(SEQUENCES.proinsulin.seq[0], 'F');
  assert.equal(SEQUENCES.proinsulin.seq, prepro.slice(SIGNAL.end));
  // site de coupure dans la lumière (au-delà de la face luminale de la bicouche)
  assert.ok(channelCoords(CUT_SITE(0)).z > MEMBRANE_HALF);
  let firstCut = null;
  for (const g of times(3000)) {
    const st = erState(g);
    if (st.cut && firstCut === null) firstCut = g;
    if (st.cut) {
      assert.equal(st.spc, 1, 'signal peptidase arrivée');
      assert.equal(st.release, 1, 'chaîne libérée avant la coupure');
      assert.ok(st.gone >= 1, 'le ribosome est parti : il ne coupe pas');
    }
  }
  assert.ok(firstCut > DUR7 + S8.cleave && firstCut < DUR7 + S8.proinsulin, `coupure à ${firstCut}`);
});

test('membrane : la chaîne ne la traverse que dans le canal de Sec61', () => {
  const attach = W(L.cca.P);
  let worst = 0;
  for (const g of times(600)) {
    const st = erState(g);
    const { posAt, vf } = chainPath(st, attach, 0);
    if (!posAt) continue;
    const pE = Math.floor(vf - CAP);
    for (let p = 1; p <= pE; p++) {
      if (st.cut && p <= SIGNAL.end) continue; // peptide signal coupé : il reste dans la membrane
      const c = channelCoords(posAt(p, W(L.ptc)), st.off);
      if (Math.abs(c.z) <= MEMBRANE_HALF) {
        worst = Math.max(worst, c.r);
        assert.ok(c.r <= SEC61_R, `g = ${g.toFixed(2)}, résidu ${p} dans la membrane hors du canal (r = ${c.r.toFixed(2)})`);
      }
    }
  }
  assert.ok(worst > 0, 'la chaîne traverse bien la membrane');
});

test('ordre des événements', () => {
  const first = (f) => times(4000).find((g) => f(erState(g)));
  const ev = {
    srpArrive: first((s) => s.srp.arrive > 0.5),
    hold: first((s) => s.hold > 0.5),
    dock: first((s) => s.srp.dock > 0.5),
    srBound: first((s) => s.sr.bound > 0.5),
    // transfert (Connolly et al. 1991) : le ribosome se pose sur Sec61, le peptide signal s'engage dans le canal,
    // PUIS les GTP sont hydrolysés (SRP et récepteur se séparent) et la SRP repart
    onSec61: first((s) => s.hover <= ER.HOVER_TRANSFER + 1e-6),
    engage: first((s) => s.engage > 0.5),
    srSplit: first((s) => s.sr.away > 0.05),
    srpLeave: first((s) => s.srp.leave > 0.5),
    // l'élongation reprend et pousse le peptide signal dans le canal
    resume: first((s) => s.el.k > SIGNAL_OUT_CODON - 1),
    insert: first((s) => s.insert > 0.1),
    stop: STOP_AT,
    erf: first((s) => s.erf.arrive > 0.5),
    gtp: first((s) => s.erf.gtp > 0.5),
    accommodate: first((s) => s.erf.accommodate > 0.5),
    release: first((s) => s.release > 0.5),
    push: first((s) => s.push > 1),
    split: first((s) => s.split > 0.5),
    spc: first((s) => s.spc > 0.5),
    cut: first((s) => s.cut),
    free: first((s) => s.free > 0.5),
  };
  const order = Object.keys(ev);
  for (let i = 1; i < order.length; i++) assert.ok(ev[order[i - 1]] < ev[order[i]], `${order[i - 1]} (${ev[order[i - 1]]}) avant ${order[i]} (${ev[order[i]]})`);
  // pause : aucun cycle d'élongation entre la reconnaissance et l'ouverture du canal
  for (const g of times()) if (g < CYCLES[0].from) assert.equal(erState(g).el.k, SIGNAL_OUT_CODON - 1);
  // la SRP est partie avant la reprise de l'élongation
  assert.ok(ev.srpLeave < ev.resume);
  // le peptide signal n'est jamais sans prise : SRP54 le tient jusqu'à ce qu'il soit engagé dans le canal
  for (const g of times(4000)) {
    const s = erState(g);
    if (s.srp.leave > 0 || s.sr.away > 0) assert.ok(s.engage >= 1, `g = ${g.toFixed(2)} : SRP qui part avant l'engagement du peptide signal`);
  }
});

test('déterminisme : même état, quel que soit l’ordre des appels', () => {
  const ts = times(400);
  const a = ts.map((g) => JSON.stringify(erState(g)));
  const b = [...ts].reverse().map((g) => JSON.stringify(erState(g))).reverse();
  assert.deepEqual(a, b);
});

test('raccords : 6 → 7, 7 → 8 et 8 → 9 sans voile (même état)', () => {
  assert.ok(!ch7.cut && ch7.veilPeak === undefined);
  assert.ok(!ch8.cut && ch8.veilPeak === undefined);
  // jalon C6 : le chapitre 9 reprend la fin du chapitre 8 sans voile (tests/folding-maturation.test.js)
  assert.ok(!ch9.cut && ch9.veilPeak === undefined);
  assert.equal(ch7.duration, DUR7);
  assert.equal(ch8.duration, DUR8);
  assert.equal(manifestEntry('erTargeting').duration, DUR7);
  assert.equal(manifestEntry('termination').duration, DUR8);
  // fin du chapitre 6 = début du chapitre 7 : codon 59 au site P, 59 acides aminés, même glissement de l'ARNm
  const e6 = elongationState(ch6.duration);
  const e7 = erState(0).el;
  assert.equal(e6.k + (e6.translocate >= 3 ? 1 : 0), SIGNAL_OUT_CODON);
  assert.equal(e6.chain, e7.chain);
  assert.ok(Math.abs(e6.shift - e7.shift) < 1e-9);
  // le chemin de la chaîne est celui du chapitre 6 (tableau de points) tant que rien ne change
  assert.ok(Array.isArray(chainPath(erState(0), W(L.cca.P)).path));
  // 7 → 8 : même horloge ; état continu de part et d'autre
  const a = erState(DUR7 - 1e-6), b = erState(DUR7 + 1e-6);
  for (const k of ['hold', 'insert', 'off', 'plug', 'release', 'push']) assert.ok(Math.abs(a[k] - b[k]) < 1e-3, k);
  assert.equal(a.el.k, b.el.k);
});

test('simplifications déclarées', () => {
  const ids = new Set(SCALE_CHEATS.map((c) => c.id));
  for (const c of [...ch7.cheats, ...ch8.cheats]) assert.ok(ids.has(c), c);
  for (const k of ['erTargetingStylized', 'translocatedLoop', 'terminationStylized', 'signalCleavageTiming']) assert.ok(ids.has(k));
  // ellipses et étapes dans la durée
  for (const ch of [ch7, ch8]) for (const b of ch.beats) assert.ok(b.at >= 0 && b.at < 1);
  assert.deepEqual(Object.keys(S7).length, ch7.beats.length);
});
