// Mode « Ta séquence » : logique pure (src/core/your-sequence.js) : saisie, complément, transcription, premier AUG,
// traduction jusqu'au premier stop, cas limites, et étapes affichées (fonction pure de l'étape).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDna, analyze, buildSteps, stateAt, MAX_NT, transcriptionChunk, printableChar } from '../src/core/your-sequence.js';
import { SEQUENCE_EXAMPLES } from '../src/data/sequence-examples.js';
import { SEQUENCES, MRNA, CODONS } from '../src/data/insulin.js';
import { GENETIC_CODE } from '../src/data/genetic-code.js';

const fr = (await import('../src/i18n/fr/tools.js')).default;
const en = (await import('../src/i18n/en/tools.js')).default;
const get = (d, key) => key.split('.').reduce((o, k) => o?.[k], d);

test('saisie : majuscules ou minuscules, espaces ignorés', () => {
  const r = parseDna('  atg gcc\n\tTAA ');
  assert.equal(r.ok, true);
  assert.equal(r.seq, 'ATGGCCTAA');
  assert.equal(r.length, 9);
});

test('saisie : erreurs précises (vide, U d’ARN, caractères refusés, longueur)', () => {
  assert.deepEqual(parseDna('   ').errors.map((e) => e.code), ['empty']);
  assert.deepEqual(parseDna('').errors.map((e) => e.code), ['empty']);
  assert.deepEqual(parseDna(null).errors.map((e) => e.code), ['empty']);
  assert.deepEqual(parseDna('AUGGCC').errors.map((e) => e.code), ['rnaU']);
  const bad = parseDna('ATGXZ1X');
  assert.equal(bad.ok, false);
  assert.deepEqual(bad.errors[0].params.chars, ['X', 'Z', '1']);
  assert.equal(bad.errors[0].params.count, 4);
  assert.equal(bad.errors[0].params.pos, 4);
  const long = parseDna('A'.repeat(MAX_NT + 1));
  assert.deepEqual(long.errors.map((e) => e.code), ['tooLong']);
  assert.equal(long.errors[0].params.n, MAX_NT + 1);
  assert.equal(parseDna('A'.repeat(MAX_NT)).ok, true);
  // caractère invisible : cité par son code
  assert.equal(printableChar('​'), 'U+200B');
});

test('saisie contenant du HTML : refusée comme texte, sans interprétation', () => {
  const r = parseDna('<img src=x onerror=alert(1)>ATG');
  assert.equal(r.ok, false);
  assert.equal(r.seq, '');
  const e = r.errors.find((x) => x.code === 'invalid');
  assert.ok(e.params.chars.includes('<'));
});

test('complément, brin matrice 3′→5′ et transcription (U à la place de T)', () => {
  const a = analyze('ATGCCCTAG');
  assert.equal(a.template, 'TACGGGATC'); // aligné base à base sous le brin codant : lu 3′→5′
  assert.equal(a.mrna, 'AUGCCCUAG');
  assert.ok(!a.mrna.includes('T'));
  for (let i = 0; i < a.coding.length; i++) assert.equal({ A: 'T', T: 'A', G: 'C', C: 'G' }[a.coding[i]], a.template[i]);
});

test('premier AUG en partant de 5′, puis lecture codon par codon jusqu’au premier stop (aucun acide aminé au stop)', () => {
  const a = analyze('CCATGAAAATGTGATAA');
  assert.equal(a.start, 2);
  assert.deepEqual(a.codons.map((c) => c.codon), ['AUG', 'AAA', 'AUG', 'UGA']);
  assert.deepEqual(a.codons.map((c) => c.aa), ['M', 'K', 'M', '*']);
  assert.equal(a.stopped, true);
  assert.equal(a.codons.at(-1).stop, true);
  assert.equal(a.codons.at(-1).anticodon, null); // aucun ARNt sur le stop
  assert.equal(a.after, 3); // TAA après le premier stop : non lu
  assert.equal(a.codons[0].anticodon, 'CAU'); // 5′→3′
});

test('cas limites : pas d’AUG, pas de stop, nucléotides restants hors cadre, séquence très courte', () => {
  const none = analyze('GGCTTACCGTAAGC');
  assert.equal(none.start, -1);
  assert.equal(none.codons.length, 0);
  const noStop = analyze('GCATGCCCGGGAAATTTCC');
  assert.equal(noStop.start, 2);
  assert.equal(noStop.stopped, false);
  assert.deepEqual(noStop.codons.map((c) => c.aa).join(''), 'MPGKF');
  assert.equal(noStop.after, 2);
  const exact = analyze('ATGAAA');
  assert.equal(exact.after, 0);
  assert.equal(analyze('AT').start, -1);
  assert.equal(analyze('ATG').codons.length, 1);
});

test('exemple de l’insuline : début réel de l’ARNm (NM_000207.3), premier AUG au nucléotide 60, peptide signal', () => {
  const ex = SEQUENCE_EXAMPLES.find((x) => x.id === 'insulin');
  assert.equal(ex.dna.replaceAll('T', 'U'), SEQUENCES.mrna.seq.slice(0, ex.dna.length));
  const a = analyze(ex.dna);
  assert.equal(a.start + 1, MRNA.startCodon.start);
  assert.equal(a.codons.map((c) => c.aa).join(''), SEQUENCES.signalPeptide.seq);
  assert.equal(a.stopped, false);
  assert.ok(ex.dna.length <= MAX_NT);
  // la traduction du mode redonne la table codon par codon (§2.5)
  a.codons.forEach((c, i) => assert.equal(c.codon, CODONS[i].rnaCodon));
});

test('exemples : valides, et chacun illustre son cas', () => {
  for (const x of SEQUENCE_EXAMPLES) assert.equal(parseDna(x.dna).ok, true, x.id);
  const by = Object.fromEntries(SEQUENCE_EXAMPLES.map((x) => [x.id, analyze(x.dna)]));
  assert.equal(by.short.stopped, true);
  assert.ok(by.short.after > 0);
  assert.equal(by.noStart.start, -1);
  assert.equal(by.noStop.stopped, false);
  assert.ok(by.noStop.after > 0);
});

test('étapes : brins, transcription par tranches de codons, recherche de l’AUG, un codon par étape, bilan', () => {
  const a = analyze('CCATGAAACCCGGGTTTTAGCC');
  const steps = buildSteps(a);
  assert.deepEqual(steps.slice(0, 2).map((s) => s.kind), ['coding', 'template']);
  const tr = steps.filter((s) => s.kind === 'transcribe');
  assert.equal(tr[0].from, 0);
  assert.equal(tr.at(-1).to, a.mrna.length);
  for (const s of tr) assert.equal((s.to - s.from) % 3 === 0 || s.to === a.mrna.length, true);
  assert.ok(tr.length <= 11);
  assert.equal(transcriptionChunk(300), 30);
  assert.deepEqual(steps.slice(tr.length + 2).map((s) => s.kind), ['scan', 'codon', 'codon', 'codon', 'codon', 'codon', 'stop', 'end']);
  // sans AUG : pas de codon ; sans stop : étape « noStop »
  assert.deepEqual(buildSteps(analyze('GGCTTACCGTAAGC')).slice(-2).map((s) => s.kind), ['scan', 'end']);
  assert.deepEqual(buildSteps(analyze('GCATGCCCGGGAAATTTCC')).slice(-2).map((s) => s.kind), ['noStop', 'end']);
});

test('état : fonction pure de l’étape (même résultat en avant, en arrière et par saut)', () => {
  const a = analyze(SEQUENCE_EXAMPLES.find((x) => x.id === 'insulin').dna);
  const steps = buildSteps(a);
  const fwd = steps.map((_, k) => JSON.stringify(stateAt(a, steps, k)));
  const back = steps.map((_, k) => k).reverse().map((k) => JSON.stringify(stateAt(a, steps, k))).reverse();
  assert.deepEqual(fwd, back);
  const jump = [7, 2, steps.length - 1, 0, 30].map((k) => JSON.stringify(stateAt(a, steps, k)));
  assert.deepEqual(jump, [7, 2, steps.length - 1, 0, 30].map((k) => fwd[k]));
  // bornes
  assert.equal(stateAt(a, steps, -5).k, 0);
  assert.equal(stateAt(a, steps, 1e6).k, steps.length - 1);
});

test('état : ARN montré, chaîne de N vers C, aucun acide aminé ni ARNt au stop', () => {
  const a = analyze('CCATGAAACCCGGGTTTTAGCC');
  const steps = buildSteps(a);
  const at = (kind, i = 0) => stateAt(a, steps, steps.findIndex((s, k) => s.kind === kind && steps.slice(0, k).filter((x) => x.kind === kind).length === i));
  assert.equal(at('coding').rna, 0);
  assert.equal(at('coding').template, false);
  assert.equal(at('template').template, true);
  assert.equal(at('scan').rna, a.mrna.length);
  assert.equal(at('scan').start, true);
  assert.equal(at('codon', 0).chain, 1);
  assert.equal(at('codon', 4).chain, 5);
  const st = at('stop');
  assert.equal(st.chain, 5); // le stop n'ajoute rien
  assert.equal(st.released, true);
  assert.equal(st.message.key, 'tools.seq.step.stop');
  assert.equal(GENETIC_CODE[a.codons[st.codon].codon], '*');
  assert.equal(at('codon', 0).message.key, 'tools.seq.step.first');
  assert.equal(at('codon', 1).message.params.anticodon, 'UUU'); // AAA : anticodon 3′-UUU-5′
});

test('messages : chaque clé utilisée existe en FR et en EN, avec les mêmes paramètres', () => {
  const cases = ['CCATGAAACCCGGGTTTTAGCC', 'GGCTTACCGTAAGC', 'GCATGCCCGGGAAATTTCC', 'ATGAAATGA', 'ATGAAA'];
  const keys = new Set();
  for (const dna of cases) {
    const a = analyze(dna), steps = buildSteps(a);
    steps.forEach((_, k) => {
      const m = stateAt(a, steps, k).message;
      keys.add(m.key);
      for (const d of [fr, en]) {
        const s = get(d, m.key);
        assert.equal(typeof s, 'string', `${m.key} absent`);
        for (const p of s.match(/\{(\w+)\}/g) ?? []) {
          const name = p.slice(1, -1);
          const extra = { name: 1, three: 1 }; // ajoutés par l'interface (nom traduit, code à trois lettres)
          assert.ok(name in m.params || name in extra, `${m.key} : paramètre {${name}} non fourni`);
        }
      }
    });
  }
  assert.ok(keys.size >= 12);
  for (const code of ['empty', 'rnaU', 'invalid', 'invalidOne', 'tooLong']) {
    assert.equal(typeof get(fr, `tools.seq.error.${code}`), 'string');
    assert.equal(typeof get(en, `tools.seq.error.${code}`), 'string');
  }
});
