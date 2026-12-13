// Chapitre 6 (élongation) : codons lus, ARNt réels, occupation des sites, translocation, croissance N→C.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const { default: elongation, elongationState, cyclePose, incomingTrna, matureAt, SIGNAL_OUT_CODON, ELONGATION_TIMES: T } = await import('../src/chapters/06-elongation.js');
const { ribosomeLayout } = await import('../src/molecules/index.js');
const { CODONS, SEQUENCES } = await import('../src/data/insulin.js');
const PREPRO = SEQUENCES.preproinsulin.seq;
const { HUMAN_TRNA, pairing, GENETIC_CODE } = await import('../src/data/genetic-code.js');
const { fact } = await import('../src/data/facts.js');

const D = elongation.duration;
const L = ribosomeLayout();
const times = (n = 2000) => Array.from({ length: n + 1 }, (_, k) => (D * k) / n);
const aligned = (m) => [...m].reverse().join('');
const near = (p, q, tol = 1e-6) => p.distanceTo(q) <= tol;
// codons montrés : 2 à 8 avant l'ellipse, 59 après (le cycle k décode le codon k + 1)
const DECODED = T.CYCLES.map((c) => c.k + 1);

test('cycles : les codons décodés suivent le cadre de lecture, ellipse déclarée entre 8 et 59', () => {
  assert.deepEqual(DECODED, [2, 3, 4, 5, 6, 7, 8, T.ELLIPSIS_TO + 1]);
  assert.equal(T.ELLIPSIS_FROM, 9);
  assert.equal(T.ELLIPSIS_TO + 1, SIGNAL_OUT_CODON);
  assert.ok(elongation.ellipses.includes(T.ELLIPSIS));
  // codon 2 = GCC (Ala), premier cycle au ralenti
  assert.equal(CODONS[1].rnaCodon, 'GCC');
  assert.equal(CODONS[1].aa3, 'Ala');
});

test('ARNt apportés : ARNt humain réel (HUMAN_TRNA) de l’acide aminé du codon, anticodon apparié et antiparallèle', () => {
  for (const n of DECODED) {
    const c = CODONS[n - 1];
    const t = incomingTrna(n);
    assert.ok(t, `ARNt du codon ${n} (${c.rnaCodon})`);
    assert.ok(!/T/.test(t.mature), 'pas de T dans un ARN');
    assert.equal(GENETIC_CODE[c.rnaCodon], c.aa1, `code génétique, codon ${n}`);
    assert.equal(c.aa1, PREPRO[n - 1], `acide aminé ${n} de la préproinsuline`);
    const p = pairing(c.rnaCodon, t.mature);
    assert.ok(p.every(Boolean), `codon ${n} ${c.rnaCodon} / anticodon 5′-${t.mature}-3′ : ${p}`);
    assert.equal(p[0], 'wc'); assert.equal(p[1], 'wc');
    assert.equal(matureAt(n), t.mature);
  }
  // codon 2 : ARNt-Ala à inosine, 3′-CGI-5′ (gène AGC)
  assert.equal(aligned(incomingTrna(2).mature), 'CGI');
  assert.equal(incomingTrna(2).gene, 'AGC');
  // site P au départ : Met-ARNtᵢ, 3′-UAC-5′ face à AUG
  assert.equal(aligned(matureAt(1)), 'UAC');
});

test('Étape « essais » : le texte dit vrai des deux ARNt essayés au premier cycle (aucune paire ; deux sur trois, sauf celle du milieu)', () => {
  const c = CODONS[T.CYCLES[0].k];
  const [w1, w2] = T.CYCLES[0].wrongs;
  // « ne forme aucune paire Watson-Crick avec lui »
  assert.ok(pairing(c.rnaCodon, HUMAN_TRNA[w1.key].mature).every((x) => x !== 'wc'), `${w1.key} / ${c.rnaCodon}`);
  // « forme deux paires sur trois, mais pas celle du milieu »
  assert.deepEqual(pairing(c.rnaCodon, HUMAN_TRNA[w2.key].mature).map(Boolean), [true, false, true], `${w2.key} / ${c.rnaCodon}`);
  const p = elongation.beats.find((b) => b.id === 'trial').params;
  assert.equal(p.codon, c.rnaCodon);
});

test('ARNt essayés et rejetés : réels, d’un autre acide aminé, au moins un appariement manquant', () => {
  const wrongs = T.CYCLES.flatMap((c) => c.wrongs.map((w) => ({ ...w, n: c.k + 1 })));
  assert.ok(wrongs.length >= 3);
  for (const w of wrongs) {
    const t = HUMAN_TRNA[w.key];
    assert.ok(t, w.key);
    const c = CODONS[w.n - 1];
    assert.notEqual(w.key.slice(0, 3), c.aa3, `${w.key} n’est pas l’ARNt de ${c.aa3}`);
    assert.ok(pairing(c.rnaCodon, t.mature).some((x) => x === null), `${w.key} ne doit pas s’apparier à ${c.rnaCodon}`);
  }
});

test('occupation des sites : l’ARNt entre au site A, passe en P ; le porteur passe de P en E puis sort', () => {
  for (const c of T.CYCLES) {
    const s0 = c.steps[0][0], s1 = c.steps[6][1];
    // arrivée complète : anticodon au site A (sous le codon décodé)
    const sArr = c.steps[0][1] + 1e-3;
    const oA = cyclePose(elongationState(sArr));
    assert.ok(near(oA.aAc, L.anticodon.A, 1e-3), `cycle ${c.k} : arrivée au site A`);
    assert.ok(near(oA.pAc, L.anticodon.P, 1e-3), `cycle ${c.k} : porteur au site P`);
    // fin de translocation : l'arrivant en P, le porteur en E
    const sTl = c.steps[5][1] - 1e-3;
    const st = elongationState(sTl);
    assert.ok(Math.abs(st.translocate - 3) < 1e-6);
    const oT = cyclePose(st);
    assert.ok(near(oT.aAc, L.anticodon.P, 1e-3), `cycle ${c.k} : A → P`);
    assert.ok(near(oT.pAc, L.anticodon.E, 1e-2), `cycle ${c.k} : P → E`);
    // sortie : le porteur s'éloigne du site E
    const oE = cyclePose(elongationState(s1 - 1e-3));
    assert.ok(oE.pAc.distanceTo(L.anticodon.E) > 1, `cycle ${c.k} : sortie par E`);
    // essais rejetés : visent le site A, jamais P ni E
    for (const w of c.wrongs) {
      const s = (w.at[1] + w.at[2]) / 2;
      const ow = cyclePose(elongationState(s));
      assert.ok(ow.w, 'essai visible');
      assert.ok(ow.w.anticodon.distanceTo(L.anticodon.A) < ow.w.anticodon.distanceTo(L.anticodon.P));
      assert.ok(ow.w.anticodon.distanceTo(L.anticodon.A) < 0.6, `essai ${w.key} au site A`);
      // non apparié : anticodon tenu au-dessus de la position d'appariement, côté opposé au site P
      assert.ok(ow.w.anticodon.y - L.anticodon.A.y > 0.15, `essai ${w.key} non apparié`);
      assert.ok(ow.w.anticodon.x > L.anticodon.A.x, `essai ${w.key} écarté du site P`);
      // pendant l'essai, l'ARNt correct n'est pas encore arrivé
      assert.equal(elongationState(s).arrive, 0);
    }
    assert.ok(s0 < s1);
  }
});

test('ordre des gestes : liaison après l’accommodation, translocation après la liaison, sortie après la translocation', () => {
  for (const s of times()) {
    const st = elongationState(s);
    if (st.transfer > 0) assert.ok(st.accommodate >= 0.999, `t=${s}`);
    if (st.translocate > 0) assert.ok(st.transfer >= 0.999, `t=${s}`);
    if (st.eExit > 0) assert.ok(st.translocate >= 3 - 1e-9, `t=${s}`);
    if (st.translocate > 0 && st.translocate < 3) assert.ok(st.eef2 > 0, `eEF2 présent pendant la translocation, t=${s}`);
  }
});

test('translocation : exactement 3 nt par cycle, toujours vers 3′ (l’ARNm glisse vers 5′), sans recul', () => {
  let prev = elongationState(0).shift;
  for (const s of times(4000).slice(1)) {
    const st = elongationState(s);
    assert.ok(st.translocate >= 0 && st.translocate <= 3);
    assert.ok(st.shift >= prev - 1e-9, `recul de l’ARNm à t=${s}`);
    // un saut n'est permis qu'à l'ellipse déclarée
    if (st.shift - prev > 0.5) assert.ok(Math.abs(s - T.ELLIPSIS) < 0.05, `saut hors ellipse à t=${s}`);
    prev = st.shift;
  }
  for (const c of T.CYCLES) {
    const a = elongationState(c.steps[5][0]).shift, b = elongationState(c.steps[5][1]).shift;
    assert.ok(Math.abs(b - a - 3) < 1e-9, `cycle ${c.k} : ${b - a} nt`);
  }
  // fin du chapitre : le codon 59 est au site P, son ARNt porte la chaîne de 59 résidus
  const end = elongationState(D);
  assert.equal(end.k + 1, SIGNAL_OUT_CODON);
  assert.equal(end.chain, SIGNAL_OUT_CODON);
});

test('chaîne : croît d’un résidu par liaison peptidique (N→C), jamais ne raccourcit', () => {
  let prev = elongationState(0).chain;
  assert.equal(prev, 1); // Met seule
  for (const s of times(4000).slice(1)) {
    const st = elongationState(s);
    assert.ok(st.chain >= prev, `t=${s}`);
    if (st.chain - prev > 1) assert.ok(Math.abs(s - T.ELLIPSIS) < 0.05, `croissance de ${st.chain - prev} hors ellipse à t=${s}`);
    // la chaîne compte k résidus (codons 1..k) avant le transfert, k + 1 après
    assert.equal(st.chain, st.k + (st.transferred ? 1 : 0));
    prev = st.chain;
  }
});

test('sortie du peptide signal : codon 59, dans la fourchette déduite du dossier', () => {
  const [lo, hi] = fact('signalEmergesAfterCodons').range;
  assert.ok(SIGNAL_OUT_CODON >= lo && SIGNAL_OUT_CODON <= hi, `${SIGNAL_OUT_CODON}`);
  // fourchette = peptide signal (24 aa) + capacité du tunnel (30–40 aa) ; fenêtre de la SRP = reste de la CDS
  const tun = fact('exitTunnelCapacity').range;
  assert.deepEqual([lo, hi], [24 + tun[0], 24 + tun[1]]);
  const n = CODONS.filter((c) => c.aa1 !== '*').length;
  assert.deepEqual(fact('srpWindowCodons').range, [n - hi, n - lo]);
});

test('déterminisme : même état, quel que soit l’ordre des appels', () => {
  const ts = times(300);
  const a = ts.map((s) => JSON.stringify(elongationState(s)));
  const b = [...ts].reverse().map((s) => JSON.stringify(elongationState(s))).reverse();
  assert.deepEqual(a, b);
});

test('raccords : pas de voile à l’entrée (même plan que le chapitre 5) ni à la sortie vers le chapitre 7 (jalon C5)', async () => {
  assert.ok(!elongation.cut, 'chapitre 6 sans coupe');
  assert.equal(elongation.veilPeak, undefined);
  const { default: er } = await import('../src/chapters/07-er-targeting.js');
  assert.ok(!er.cut, 'chapitre 7 sans coupe : il reprend le 80S du chapitre 6');
  assert.equal(er.veilPeak, undefined);
});
