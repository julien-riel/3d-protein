// Chapitres 9 (repliement) et 10 (maturation finale) : cystéines et ponts, ordre des ponts, aucun pont avant le RE,
// sites de coupure (numérotation de la proinsuline), ordre B/C puis C/A, résidus retirés par la CPE, longueurs des
// chaînes (UniProt P01308), hexamère de 12 chaînes et 2 Zn, PC2 hors du cas principal, déterminisme, raccords.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const { style } = await import('../src/style/index.js');
const ER = await import('../src/chapters/er-scene.js');
const C9 = await import('../src/chapters/09-folding.js');
const C10 = await import('../src/chapters/10-final-maturation.js');
const { default: ch8 } = await import('../src/chapters/08-termination.js');
const { default: ch9, FOLDING_STEPS: S9, bridgesAt } = C9;
const { default: ch10, MATURATION_STEPS_C10: S10, cutsAt, trimBC, trimCA, trimDepartures, CUT_AFTER } = C10;
const { DISULFIDES, REGIONS, SEQUENCES, CLEAVAGES, ALTERNATIVE_CLEAVAGES, STRUCTURE, PREPRO_LENGTH } = await import('../src/data/insulin.js');
const { DISULFIDE_ORDER, hexamerTrace } = await import('../src/molecules/index.js');
const { CHAPTER_MANIFEST } = await import('../src/chapters/manifest.js');
const SCALE = await import('../src/molecules/scale.js');
const { SCALE_CHEATS } = SCALE;
const fr = (await import('../src/i18n/fr/chapters.js')).default;
const en = (await import('../src/i18n/en/chapters.js')).default;

const region = (id) => REGIONS.find((r) => r.id === id).prepro;
const seq = SEQUENCES.preproinsulin.seq;
const at = (p) => seq[p - 1];
const sub = (r) => seq.slice(r.start - 1, r.end);
const steps = (dur, n = 2000) => Array.from({ length: n + 1 }, (_, k) => (dur * k) / n);
const proNum = (p) => p - region('signal').end;

test('cystéines et ponts : B7–A7 (31–96), B19–A20 (43–109), A6–A11 (95–100), trois ponts', () => {
  const pairs = Object.fromEntries(DISULFIDES.map((d) => [d.id, d.prepro]));
  assert.deepEqual(pairs, { 'B7-A7': [31, 96], 'B19-A20': [43, 109], 'A6-A11': [95, 100] });
  for (const d of DISULFIDES) for (const p of d.prepro) assert.equal(at(p), 'C', `Cys${p}`);
  assert.equal(DISULFIDES.length, 3);
});

test('ordre des ponts au chapitre 9 : B19–A20, puis B7–A7, puis A6–A11 ; aucun pont avant le repliement', () => {
  assert.deepEqual([...DISULFIDE_ORDER], ['B19-A20', 'B7-A7', 'A6-A11']);
  const idx = (id) => DISULFIDES.findIndex((d) => d.id === id);
  const first = {};
  for (const s of steps(ch9.duration)) {
    const br = bridgesAt(s);
    for (const d of DISULFIDES) if (br[idx(d.id)] >= 0.5 && first[d.id] == null) first[d.id] = s;
    // aucun pont pendant la chaîne encore ouverte (raccord avec le chapitre 8)
    if (s < S9.collapse) assert.ok(br.every((x) => x === 0), `pont à ${s}`);
  }
  assert.ok(first['B19-A20'] < first['B7-A7'] && first['B7-A7'] < first['A6-A11']);
  // chaque pont se forme pendant son étape
  assert.ok(first['B19-A20'] >= S9.b19a20 && first['B19-A20'] < S9.b7a7);
  assert.ok(first['B7-A7'] >= S9.b7a7 && first['B7-A7'] < S9.a6a11);
  assert.ok(first['A6-A11'] >= S9.a6a11 && first['A6-A11'] < S9.folded);
  assert.ok(bridgesAt(ch9.duration).every((x) => x === 1));
});

test('aucun pont avant l’entrée dans le RE : chapitres 7 et 8 sans pont, chapitre 9 dans la lumière du RE', () => {
  for (let g = 0; g <= ER.DUR7 + ER.DUR8; g += 0.25) {
    const cs = ER.chainState(ER.erState(g));
    assert.ok(!cs.bridges || (Array.isArray(cs.bridges) ? cs.bridges.every((x) => !x) : !cs.bridges), `g = ${g}`);
  }
  assert.equal(ch9.place, 'erLumen');
});

test('sites de coupure : PC1/3 après Arg32 (B/C) puis après Arg65 (C/A), numérotation de la proinsuline', () => {
  const bc = CLEAVAGES.find((c) => c.id === 'pc13BC'), ca = CLEAVAGES.find((c) => c.id === 'pc13CA');
  assert.deepEqual([bc.after.prepro, bc.after.pro, bc.enzyme], [56, 32, 'pc13']);
  assert.deepEqual([ca.after.prepro, ca.after.pro, ca.enzyme], [89, 65, 'pc13']);
  assert.equal(at(56), 'R'); assert.equal(at(89), 'R');
  assert.equal(proNum(56), 32); assert.equal(proNum(89), 65);
  assert.deepEqual(CUT_AFTER, { bc: 56, ca: 89 });
  // B/C avant C/A ; coupures seulement dans le granule (lieu du chapitre à cet instant)
  let tBC = null, tCA = null;
  const placeAt = (s) => ch10.place.filter(([u]) => s / ch10.duration >= u).at(-1)[1];
  for (const s of steps(ch10.duration)) {
    const c = cutsAt(s);
    if (c.includes(56) && tBC == null) tBC = s;
    if (c.includes(89) && tCA == null) tCA = s;
    if (c.length) assert.equal(placeAt(s), 'granule', `coupure à ${s} hors du granule`);
    for (const x of c) assert.ok([56, 89].includes(x));
  }
  assert.ok(tBC != null && tCA != null && tBC < tCA);
  assert.ok(tBC >= S10.pc13BC && tBC < S10.cpeBC);
  assert.ok(tCA >= S10.pc13CA && tCA < S10.cpeCA);
  // aucune coupure avant l'étape PC1/3 B/C
  assert.deepEqual(cutsAt(S10.pc13BC - 1e-6), []);
});

test('CPE : retire Arg31-Arg32 puis Lys64-Arg65, chacun après sa coupure', () => {
  const t1 = CLEAVAGES.find((c) => c.id === 'cpeBC'), t2 = CLEAVAGES.find((c) => c.id === 'cpeCA');
  assert.equal(seq.slice(t1.removes.from - 1, t1.removes.to), 'RR');
  assert.equal(seq.slice(t2.removes.from - 1, t2.removes.to), 'KR');
  assert.deepEqual([t1.removes.proFrom, t1.removes.proTo, t2.removes.proFrom, t2.removes.proTo], [31, 32, 64, 65]);
  for (const s of steps(ch10.duration)) {
    if (trimBC(s) > 0) assert.ok(cutsAt(s).includes(56), `taille B/C avant coupure à ${s}`);
    if (trimCA(s) > 0) assert.ok(cutsAt(s).includes(89), `taille C/A avant coupure à ${s}`);
  }
  assert.equal(trimBC(ch10.duration), 1);
  assert.equal(trimCA(ch10.duration), 1);
});

test('CPE exopeptidase : résidus libérés un à un, le C-terminal d\'abord (Arg32 puis Arg31 ; Arg65 puis Lys64)', () => {
  const d = trimDepartures(ch10.duration);
  // ordre des départs, numérotation de la proinsuline
  assert.deepEqual(d.map((x) => proNum(x.pos)), [32, 31, 65, 64]);
  assert.ok(d[0].t0 < d[1].t0 && d[1].t0 < d[2].t0 && d[2].t0 < d[3].t0);
  // liaison rompue : celle qui relie le résidu à son voisin N-terminal (jamais deux résidus d'un bloc)
  for (const x of d) assert.equal(x.cut, true);
  for (const s of steps(ch10.duration)) {
    const t = trimDepartures(s);
    for (let k = 0; k < 4; k += 2) {
      // l'avant-dernier ne part jamais avant le dernier, ni avant la coupure de PC1/3 qui l'expose
      if (t[k + 1].cut) assert.ok(t[k].cut, `départ hors ordre à ${s}`);
      if (t[k].cut) assert.ok(cutsAt(s).includes(k === 0 ? 56 : 89), `CPE avant PC1/3 à ${s}`);
      // un seul résidu à la fois en mouvement
      if (t[k + 1].go > 0) assert.equal(t[k].go, 1, `départs simultanés à ${s}`);
    }
  }
});

test('longueurs : chaîne A 21, chaîne B 30, peptide C 31 (UniProt P01308) ; la chaîne A ne commence pas par Met', () => {
  assert.equal(PREPRO_LENGTH, 110);
  assert.equal(sub(region('aChain')), 'GIVEQCCTSICSLYQLENYCN');
  assert.equal(sub(region('bChain')), 'FVNQHLCGSHLVEALYLVCGERGFFYTPKT');
  assert.equal(sub(region('cPeptide')), 'EAEDLQVGQVELGGGPGAGSLQPLALEGSLQ');
  assert.notEqual(sub(region('aChain'))[0], 'M');
  assert.equal(SEQUENCES.proinsulin.seq.length, 86);
});

test('hexamère : 6 molécules = 12 chaînes, 2 Zn, 3 His B10 par Zn, forme T6 de 1MSO (ni R6 ni porc)', () => {
  const h = STRUCTURE.hexamer;
  assert.deepEqual([h.insulinMolecules, h.chains, h.zincIons, h.hisB10PerZinc], [6, 12, 2, 3]);
  assert.equal(at(h.zincLigand.prepro), 'H');
  assert.equal(h.zincLigand.prepro - region('bChain').start + 1, 10);
  const tr = hexamerTrace();
  assert.equal(tr.monomers.length, 6);
  assert.equal(tr.monomers.length * 2, 12);
  assert.equal(tr.zinc.length, 2);
  assert.equal(tr.zincHis.length, 2);
  for (const list of tr.zincHis) assert.equal(list.length, 3);
  assert.equal(STRUCTURE.recommended.id, '1MSO');
  assert.equal(STRUCTURE.recommended.conformation, 'T6');
  for (const id of ['1ZNJ', '1EV6', '4INS']) assert.ok(STRUCTURE.avoid.some((a) => a.id === id));
  // le chapitre nomme 12 chaînes et 2 Zn
  const beat = ch10.beats.find((b) => b.id === 'insulinHexamer');
  assert.equal(beat.params.chains, '12');
  assert.equal(beat.params.zn, '2');
  assert.equal(beat.params.his, '3');
});

test('PC2 hors du cas principal : seulement en « aller plus loin », modèle souris contesté chez l’humain', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../src/chapters/10-final-maturation.js', import.meta.url), 'utf8');
  assert.ok(!/'pc2'|pc2/i.test(src.replace(/\/\/.*$/gm, '')), 'PC2 dans le code du chapitre 10');
  assert.ok(ALTERNATIVE_CLEAVAGES.some((c) => c.enzyme === 'pc2'));
  for (const [dict, mouse, disputed] of [[fr, /souris/, /contest/], [en, /mice/, /disputed/]]) {
    const c = dict.chapters?.finalMaturation ?? dict.finalMaturation;
    for (const b of Object.values(c.beats)) assert.ok(!/PC2/.test(b.title + b.text));
    for (const l of Object.values(c.labels)) assert.ok(!/PC2/.test(l));
    assert.ok(/PC2/.test(c.more) && mouse.test(c.more) && disputed.test(c.more));
  }
});

test('simplifications déclarées et i18n complète', () => {
  const ids = new Set(SCALE_CHEATS.map((c) => c.id));
  for (const c of [...ch9.cheats, ...ch10.cheats]) assert.ok(ids.has(c), c);
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
  for (const id of ['folding', 'finalMaturation']) {
    const a = (fr.chapters ?? fr)[id], b = (en.chapters ?? en)[id];
    assert.deepEqual(keys(a).sort(), keys(b).sort(), id);
  }
  for (const b of ch10.beats) assert.ok(b.id in (fr.chapters ?? fr).finalMaturation.beats, b.id);
  for (const b of ch9.beats) assert.ok(b.id in (fr.chapters ?? fr).folding.beats, b.id);
});

test('déterminisme : repliement et maturation, fonctions pures du temps', () => {
  const t1 = Array.from({ length: PREPRO_LENGTH }, () => new THREE.Vector3());
  const t2 = Array.from({ length: PREPRO_LENGTH }, () => new THREE.Vector3());
  const sc1 = ER.buildErScene(style, { lumenOnly: true, chainFolded: t1 });
  const sc2 = ER.buildErScene(style, { lumenOnly: true, chainFolded: t2 });
  const g1 = C9.layoutOf(sc1.chain, false), g2 = C9.layoutOf(sc2.chain, false);
  const times = [0, 7.3, 14.2, 20.9, 27.1, 33, 37.9];
  const a = times.map((s) => C9.chainTargets(s, g1, t1).map((p) => p.toArray()));
  const b = [...times].reverse().map((s) => C9.chainTargets(s, g2, t2).map((p) => p.toArray())).reverse();
  assert.deepEqual(a, b);
  for (const s of times) assert.deepEqual(bridgesAt(s), bridgesAt(s));
  for (const s of [0, 44, 47, 60, 96]) assert.deepEqual(cutsAt(s), cutsAt(s));
  ER.disposeErScene(sc1); ER.disposeErScene(sc2);
});

test('raccords : 8 → 9 sans voile (même chaîne, même lieu), 9 → 10 sous voile, fin du récit sur l’insuline mature', () => {
  assert.ok(!ch9.cut && ch9.veilPeak === undefined);
  assert.equal(ch8.place.at(-1)[1], ch9.place);
  // au début du chapitre 9, la chaîne est exactement la boucle de la fin du chapitre 8
  const t = Array.from({ length: PREPRO_LENGTH }, () => new THREE.Vector3());
  const sc = ER.buildErScene(style, { lumenOnly: true, chainFolded: t });
  const g = C9.layoutOf(sc.chain, false);
  C9.chainTargets(0, g, t);
  t.forEach((p, i) => assert.ok(p.distanceTo(g.LOOP[i]) < 1e-9, `résidu ${i + 1}`));
  ER.disposeErScene(sc);
  // 9 → 10 : lieux différents (voile) ; ellipses déclarées du chapitre 10 dans sa durée
  assert.notEqual(ch9.place, ch10.place[0][1]);
  for (const e of ch10.ellipses) assert.ok(e > 0 && e < ch10.duration);
  // fin du récit : dernier chapitre, dernière étape = insuline mature
  assert.equal(CHAPTER_MANIFEST.at(-1).id, 'finalMaturation');
  assert.equal(ch10.beats.at(-1).id, 'mature');
  assert.equal(CHAPTER_MANIFEST.find((c) => c.id === 'folding').duration, ch9.duration);
  assert.equal(CHAPTER_MANIFEST.find((c) => c.id === 'finalMaturation').duration, ch10.duration);
  // étapes ordonnées : PC1/3 B/C → CPE → PC1/3 C/A → CPE → peptide C → hexamère → cœur → insuline mature
  const order = ch10.beats.map((b) => b.id);
  assert.deepEqual(order.slice(order.indexOf('pc13BC')), ['pc13BC', 'cpeBC', 'pc13CA', 'cpeCA', 'release', 'insulinHexamer', 'core', 'mature']);
});

test('topologie des ponts : 2 ponts entre A et B, 1 pont interne à la chaîne A ; aucun texte ne dit « A et B reliées par 3 ponts »', () => {
  const inter = DISULFIDES.filter((d) => d.type === 'interchain'), intra = DISULFIDES.filter((d) => d.type === 'intrachain');
  assert.deepEqual(inter.map((d) => d.id).sort(), ['B19-A20', 'B7-A7']);
  assert.deepEqual(intra.map((d) => d.id), ['A6-A11']);
  for (const d of inter) assert.deepEqual(d.chain.map((c) => c[0]).sort(), ['A', 'B']);
  for (const d of intra) assert.deepEqual(d.chain.map((c) => c[0]), ['A', 'A']);
  // textes : les chaînes sont reliées par {inter} ponts, le total ({n}) est nommé à part
  const params = (ch, id) => ch.beats.find((b) => b.id === id).params;
  for (const [ch, ns, id] of [[ch9, 'folding', 'folded'], [ch10, 'finalMaturation', 'release'], [ch10, 'finalMaturation', 'mature']]) {
    assert.equal(params(ch, id).inter, '2', `${ns}.${id}`);
    assert.equal(params(ch, id).n, '3', `${ns}.${id}`);
    for (const L of [fr, en]) {
      const text = L.chapters[ns].beats[id].text;
      assert.match(text, /\{inter\}/, `${ns}.${id}`);
      assert.doesNotMatch(text, /(reliées|joined) par \{n\}|joined by \{n\}/, `${ns}.${id}`);
    }
  }
  const all = JSON.stringify([fr, en]);
  assert.doesNotMatch(all, /(reliées par|joined by) (3|trois|three) (ponts|disulfide)/);
});

test('numérotations nommées : prépro au ch. 9 (texte du premier pont), proinsuline dans chaque étiquette du ch. 10', () => {
  for (const L of [fr, en]) {
    const f = L.chapters.folding, m = L.chapters.finalMaturation;
    assert.match(f.beats.b19a20.text, /pr[ée]pro/i);
    for (const k of ['b7a7', 'a6a11']) assert.doesNotMatch(f.beats[k].text, /\{i[ab]\}|Cys\{/);
    for (const k of ['cut', 'rr', 'kr']) assert.match(m.labels[k], /\(pro/, k);
    for (const k of ['pc13BC', 'cpeBC', 'pc13CA', 'cpeCA']) assert.match(m.beats[k].text, /pro/i, k);
    assert.ok(m.seq.intermediate.includes('des-31,32'));
  }
  const p = (id) => ch10.beats.find((b) => b.id === id).params;
  assert.equal(p('pc13BC').argPre, '56');
  assert.equal(p('pc13CA').argPre, '89');
});

test('échelles des simplifications : pas des Cα de 1MSO ≈ 0,38 nm, repliement ≈ ×4, perle ≈ 0,34 nm, zinc au diamètre annoncé', () => {
  const { CA_SPACING_NM, ZINC_RADIUS_NM } = SCALE;
  const H = hexamerTrace().monomers[0];
  let s = 0, n = 0;
  for (const ch of [H.A, H.B]) for (let i = 1; i < ch.length; i++) { s += ch[i].distanceTo(ch[i - 1]); n++; }
  assert.ok(Math.abs(s / n - CA_SPACING_NM) < 0.01, `pas des Cα ${s / n}`);
  const cheat = (id) => SCALE_CHEATS.find((c) => c.id === id).params;
  assert.equal(cheat('foldingStylized').k, 4);
  assert.ok(Math.abs(cheat('maturationStylized').bead - 0.34) < 0.02);
  assert.equal(cheat('zincSphere').d, 2 * ZINC_RADIUS_NM);
  assert.ok(!ch10.cheats.includes('aminoAcidBeads'), 'perles du ch. 10 décrites par maturationStylized');
});

test('hexamère : les monomères 2k et 2k + 1 forment un dimère (brins B24–B26 accolés, 1MSO)', () => {
  const ms = hexamerTrace().monomers;
  const near = (a, b) => Math.min(...[22, 23, 24, 25].flatMap((k) => [22, 23, 24, 25].map((l) => a.B[k].distanceTo(b.B[l]))));
  for (let i = 0; i < ms.length; i++) {
    const partner = i ^ 1;
    for (let j = 0; j < ms.length; j++) if (j !== i && j !== partner) assert.ok(near(ms[i], ms[partner]) < near(ms[i], ms[j]), `dimère ${i}`);
  }
});
