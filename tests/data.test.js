// Tests de cohérence de la couche de données (jalon B4).
// Lancer : node --test tests/data.test.js

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

import * as insulin from '../src/data/insulin.js';
import * as gc from '../src/data/genetic-code.js';
import * as aminoAcids from '../src/data/amino-acids.js';
import * as factsModule from '../src/data/facts.js';
import * as glossaryModule from '../src/data/glossary.js';
import fr from '../src/i18n/fr/data.js';
import en from '../src/i18n/en/data.js';
import frChapters from '../src/i18n/fr/chapters.js';
import { generate, SCIENCE_PATH, OUTPUT_PATH } from '../tools/gen-insulin-data.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCIENCE = readFileSync(SCIENCE_PATH, 'utf8');

const { CODONS, SEQUENCES, MRNA, GENE, REGIONS, DISULFIDES, CLEAVAGES, ALTERNATIVE_CLEAVAGES } = insulin;
const sense = CODONS.filter((c) => c.region !== 'stop');

// ---------------------------------------------------------------- contrôles indépendants du dossier

// UniProt P01308 (INS_HUMAN), séquence v1, téléchargée le 9 déc. 2026 :
// https://rest.uniprot.org/uniprotkb/P01308.fasta
const UNIPROT_P01308 =
  'MALWMRLLPLLALLALWGPDPAAAFVNQHLCGSHLVEALYLVCGERGFFYTPKTRREAED' +
  'LQVGQVELGGGPGAGSLQPLALEGSLQKRGIVEQCCTSICSLYQLENYCN';

// NCBI NM_000207.3, FASTA téléchargé le 9 déc. 2026 (E-utilities efetch, db=nuccore) ;
// annotation GenBank : exons 1..42, 43..246, 247..465 ; CDS 60..392 ; polyA_signal 446..451.
const NCBI_NM_000207_3 =
  'AGCCCTCCAGGACAGGCTGCATCAGAAGAGGCCATCAAGCAGATCACTGTCCTTCTGCCATGGCCCTGTG' +
  'GATGCGCCTCCTGCCCCTGCTGGCGCTGCTGGCCCTCTGGGGACCTGACCCAGCCGCAGCCTTTGTGAAC' +
  'CAACACCTGTGCGGCTCACACCTGGTGGAAGCTCTCTACCTAGTGTGCGGGGAACGAGGCTTCTTCTACA' +
  'CACCCAAGACCCGCCGGGAGGCAGAGGACCTGCAGGTGGGGCAGGTGGAGCTGGGCGGGGGCCCTGGTGC' +
  'AGGCAGCCTGCAGCCCTTGGCCCTGGAGGGGTCCCTGCAGAAGCGTGGCATTGTGGAACAATGCTGTACC' +
  'AGCATCTGCTCCCTCTACCAGCTGGAGAACTACTGCAACTAGACGCAGCCCGCAGGCAGCCCCACACCCG' +
  'CCGCCTCCTGCACCGAGAGAGATGGAATAAAGCCCTTGAACCAGC';

test('contrôle indépendant : protéine = UniProt P01308', () => {
  assert.equal(SEQUENCES.preproinsulin.seq, UNIPROT_P01308);
  assert.equal(sense.map((c) => c.aa1).join(''), UNIPROT_P01308);
});

test('contrôle indépendant : ARNm = NM_000207.3 (NCBI), exons et CDS conformes à GenBank', () => {
  assert.equal(SEQUENCES.mrna.seq, gc.codingDnaToRna(NCBI_NM_000207_3));
  const exons = GENE.segments.filter((s) => s.type === 'exon').map((s) => [s.mrna.start, s.mrna.end]);
  assert.deepEqual(exons, [[1, 42], [43, 246], [247, 465]]);
  assert.deepEqual([MRNA.cds.start, MRNA.cds.end], [60, 392]);
  assert.deepEqual([MRNA.polyASignal.start, MRNA.polyASignal.end], [446, 451]);
});

// ---------------------------------------------------------------- code génétique

test('code génétique : 64 codons, 61 sens, 3 stops', () => {
  assert.equal(gc.CODONS.length, 64);
  assert.equal(gc.CODONS.filter((c) => gc.translate(c) !== gc.STOP).length, 61);
  assert.deepEqual(gc.codonsFor('*').sort(), ['UAA', 'UAG', 'UGA']);
  assert.deepEqual(gc.codonsFor('Met'), ['AUG']);
  assert.equal(gc.codonsFor('L').length, 6);
  assert.equal(gc.codonsFor('Leu').length, 6);
  assert.equal(gc.codonsFor('W').length, 1);
  assert.equal(gc.translate('UAG'), '*');
  assert.throws(() => gc.translate('ATG'), TypeError, 'un codon d\'ARN ne contient pas de T');
});

test('code génétique : complément, brins et transcription', () => {
  assert.equal(gc.complement('ATGC'), 'TACG');
  assert.equal(gc.reverseComplement('ATGC'), 'GCAT');
  assert.throws(() => gc.complement('AUG'), TypeError);
  // brin codant 5'-ATG-3' ; brin matrice 5'-CAT-3' (ou 3'-TAC-5') ; ARN 5'-AUG-3'
  assert.equal(gc.templateFromCoding('ATG'), 'CAT');
  assert.equal(gc.transcribe('CAT'), 'AUG');
  assert.equal(gc.transcribe('TAC', { templateDirection: gc.THREE_TO_FIVE }), 'AUG');
  assert.throws(() => gc.transcribe('CAT', { templateDirection: 'x' }), RangeError);
  assert.equal(gc.rnaBaseForTemplateBase('A'), 'U');
  assert.equal(gc.anticodonFor('AUG'), 'CAU');
});

test('code génétique : cas limites (stop, codon incomplet, entrées invalides)', () => {
  // aucun ARNt ne lit un codon stop : pas d'anticodon (SCIENCE.md §6 n° 11)
  for (const stop of gc.STOP_CODONS) assert.equal(gc.anticodonFor(stop), null, stop);
  assert.throws(() => gc.anticodonFor('AUGG'), RangeError);
  // codon final incomplet : ignoré par défaut, explicite avec readCodons, erreur sur demande
  assert.equal(gc.translateSequence('AUGGC'), 'M');
  assert.deepEqual(gc.readCodons('AUGGC'), { protein: 'M', stopped: false, remainder: 'GC' });
  assert.deepEqual(gc.readCodons('AUGUAAGG'), { protein: 'M*', stopped: true, remainder: '' });
  assert.deepEqual(gc.readCodons('AUGUAAGG', { stopAtStop: false }), { protein: 'M*', stopped: false, remainder: 'GG' });
  assert.deepEqual(gc.readCodons('AUGGCC'), { protein: 'MA', stopped: false, remainder: '' });
  assert.throws(() => gc.translateSequence('AUGGC', { incomplete: gc.INCOMPLETE_CODON.THROW }), RangeError);
  assert.equal(gc.translateSequence('AUGGCC', { incomplete: gc.INCOMPLETE_CODON.THROW }), 'MA');
  assert.throws(() => gc.readCodons('AUG', { incomplete: 'x' }), RangeError);
  assert.throws(() => gc.readCodons('AUG', { start: -1 }), RangeError);
  // codonsFor : entrée vide ou non textuelle => RangeError
  assert.throws(() => gc.codonsFor(''), RangeError);
  assert.throws(() => gc.codonsFor(undefined), RangeError);
  assert.throws(() => gc.codonsFor('X'), RangeError);
});

// ---------------------------------------------------------------- séquences

test('traduire le CDS donne les 110 acides aminés + stop UAG', () => {
  const rna = SEQUENCES.cdsMrna.seq;
  assert.equal(rna.length, 333);
  const protein = gc.translateSequence(rna);
  assert.equal(protein, `${SEQUENCES.preproinsulin.seq}*`);
  assert.equal(SEQUENCES.preproinsulin.seq.length, 110);
  assert.equal(rna.slice(-3), 'UAG');
  for (const c of CODONS) assert.equal(gc.translate(c.rnaCodon), c.aa1, `codon ${c.index}`);
  // aucun stop avant la fin
  assert.equal(protein.indexOf('*'), 110);
});

test('ARNm = ADN codant avec T→U ; aucun T dans un ARN, aucun U dans un ADN', () => {
  assert.equal(SEQUENCES.cdsMrna.seq, SEQUENCES.cdsCodingDna.seq.replaceAll('T', 'U'));
  for (const [name, s] of Object.entries(SEQUENCES)) {
    if (s.molecule === 'RNA') assert.ok(gc.isRna(s.seq), `${name} : ARN sans T`);
    if (s.molecule === 'DNA') assert.ok(gc.isDna(s.seq), `${name} : ADN sans U`);
  }
  for (const c of CODONS) {
    assert.ok(!c.rnaCodon.includes('T') && !c.dnaCodon.includes('U'), `codon ${c.index}`);
    assert.equal(c.rnaCodon, c.dnaCodon.replaceAll('T', 'U'));
  }
  for (const s of GENE.segments.filter((x) => x.type === 'intron')) {
    assert.ok(gc.isDna(s.donor + s.acceptor) && gc.isRna(s.donorRna + s.acceptorRna));
  }
});

test('brin matrice = complément inverse du brin codant, orientations explicites', () => {
  const coding = SEQUENCES.cdsCodingDna;
  const template = SEQUENCES.cdsTemplateDna;
  const aligned = SEQUENCES.cdsTemplateDnaAligned;
  assert.equal(coding.strand, 'coding');
  assert.equal(coding.direction, '5to3');
  assert.equal(template.strand, 'template');
  assert.equal(template.direction, '5to3');
  assert.equal(aligned.strand, 'template');
  assert.equal(aligned.direction, '3to5');
  assert.equal(template.seq, gc.reverseComplement(coding.seq));
  assert.equal(aligned.seq, gc.complement(coding.seq));
  assert.equal(aligned.seq, [...template.seq].reverse().join(''));
  // la polymérase lit le brin matrice et produit l'ARNm
  assert.equal(gc.transcribe(template.seq), SEQUENCES.cdsMrna.seq);
  assert.equal(gc.transcribe(aligned.seq, { templateDirection: gc.THREE_TO_FIVE }), SEQUENCES.cdsMrna.seq);
});

test('ARNm complet : bornes 5\'UTR / CDS / 3\'UTR, AUG, UAG, AAUAAA', () => {
  const m = SEQUENCES.mrna.seq;
  assert.equal(m.length, MRNA.length);
  assert.equal(MRNA.utr5.end + 1, MRNA.cds.start);
  assert.equal(MRNA.cds.end + 1, MRNA.utr3.start);
  assert.equal(MRNA.utr3.end, MRNA.length);
  assert.equal(m.slice(MRNA.cds.start - 1, MRNA.cds.end), SEQUENCES.cdsMrna.seq);
  assert.equal(m.slice(MRNA.startCodon.start - 1, MRNA.startCodon.end), 'AUG');
  assert.equal(m.slice(MRNA.stopCodon.start - 1, MRNA.stopCodon.end), 'UAG');
  assert.equal(m.slice(MRNA.polyASignal.start - 1, MRNA.polyASignal.end), 'AAUAAA');
  assert.equal(MRNA.polyASite, MRNA.length);
  assert.ok(!m.slice(0, MRNA.utr5.end).includes('AUG'), "pas d'AUG dans la 5'UTR");
  assert.equal(insulin.mrnaSegmentAt(59), 'utr5');
  assert.equal(insulin.mrnaSegmentAt(60), 'cds');
  assert.equal(insulin.mrnaSegmentAt(393), 'utr3');
  assert.equal(insulin.codonAtMrnaPos(59), null);
  assert.equal(insulin.codonAtMrnaPos(392).index, 111);
});

// ---------------------------------------------------------------- régions et numérotations

test('tailles des régions 24/30/2/31/2/21, 111 codons', () => {
  const protein = REGIONS.filter((r) => r.id !== 'stop');
  assert.deepEqual(protein.map((r) => r.length), [24, 30, 2, 31, 2, 21]);
  assert.deepEqual(protein.map((r) => r.id), ['signal', 'bChain', 'bcJunction', 'cPeptide', 'caJunction', 'aChain']);
  assert.equal(CODONS.length, 111);
  assert.equal(insulin.CODON_COUNT, 111);
  for (const r of protein) {
    assert.equal(r.prepro.end - r.prepro.start + 1, r.length);
    const span = sense.slice(r.prepro.start - 1, r.prepro.end);
    assert.ok(span.every((c) => c.region === r.id), r.id);
    assert.equal(span.map((c) => c.aa1).join(''), r.sequence);
  }
  assert.equal(insulin.regionOf(24).id, 'signal');
  assert.equal(insulin.regionOf(25).id, 'bChain');
  assert.equal(insulin.regionOf(56).id, 'bcJunction');
  assert.equal(insulin.regionOf(89).id, 'caJunction');
  assert.equal(insulin.regionOf(110).id, 'aChain');
  assert.equal(insulin.regionOfCodon(111).id, 'stop');
  assert.equal(insulin.codonAt(111).rnaCodon, 'UAG');
  assert.equal(insulin.codonAt(111).preproPos, null);
  assert.throws(() => insulin.codonAt(0), RangeError);
  assert.throws(() => insulin.codonAt(112), RangeError);
});

test('les six cystéines de la proinsuline sont celles des trois ponts disulfure', () => {
  const cysPro = sense.filter((c) => c.aa1 === 'C' && c.proPos !== null).map((c) => c.preproPos);
  const bonded = DISULFIDES.flatMap((b) => b.prepro).sort((a, b) => a - b);
  assert.equal(cysPro.length, 6);
  assert.deepEqual(cysPro, bonded);
  assert.equal(DISULFIDES.length, 3);
  const expected = [
    { prepro: [31, 96], pro: [7, 72], chain: ['B7', 'A7'], type: 'interchain' },
    { prepro: [43, 109], pro: [19, 85], chain: ['B19', 'A20'], type: 'interchain' },
    { prepro: [95, 100], pro: [71, 76], chain: ['A6', 'A11'], type: 'intrachain' },
  ];
  for (const [i, e] of expected.entries()) {
    const b = DISULFIDES[i];
    assert.deepEqual([b.prepro, b.pro, b.chain, b.type], [e.prepro, e.pro, e.chain, e.type]);
    assert.deepEqual(insulin.disulfidesOf(e.prepro[0])[0], b);
  }
});

test('les trois numérotations sont cohérentes entre elles', () => {
  for (const c of sense) {
    const r = REGIONS.find((x) => x.id === c.region);
    // préproinsuline ↔ proinsuline
    if (c.preproPos <= 24) assert.equal(c.proPos, null);
    else {
      assert.equal(c.proPos, c.preproPos - 24);
      assert.equal(insulin.proToPrepro(c.proPos), c.preproPos);
    }
    assert.equal(insulin.preproToPro(c.preproPos), c.proPos);
    // préproinsuline ↔ chaîne
    if (c.chain) {
      assert.equal(c.chainIndex, c.preproPos - r.prepro.start + 1, `codon ${c.index}`);
      assert.equal(c.chainLabel, `${c.chain}${c.chainIndex}`);
      assert.equal(insulin.chainToPrepro(c.chainLabel), c.preproPos);
      assert.equal(insulin.chainToPrepro(c.chain, c.chainIndex), c.preproPos);
      assert.deepEqual(insulin.preproToChain(c.preproPos), { chain: c.chain, index: c.chainIndex, label: c.chainLabel });
      if (c.proPos) assert.deepEqual(insulin.proToChain(c.proPos).label, c.chainLabel);
      assert.equal(insulin.chainToPro(c.chainLabel), c.proPos);
    } else {
      assert.ok(['bcJunction', 'caJunction'].includes(c.region));
      assert.equal(insulin.preproToChain(c.preproPos), null);
    }
  }
  // repères connus
  assert.equal(insulin.chainToPrepro('B1'), 25);
  assert.equal(insulin.chainToPrepro('B30'), 54);
  assert.equal(insulin.chainToPrepro('A1'), 90);
  assert.equal(insulin.chainToPrepro('A21'), 110);
  assert.equal(insulin.chainToPro('B10'), 10);
  assert.equal(insulin.codonForResidue(insulin.chainToPrepro('B10')).aa3, 'His');
  assert.equal(insulin.PRO_LENGTH, 86);
  assert.equal(insulin.PRO_OFFSET, 24);
  // cas limites : casse et espaces indifférents ; positions inconnues refusées
  assert.equal(insulin.chainToPrepro('b7'), 31);
  assert.equal(insulin.chainToPrepro('a', 21), 110);
  assert.equal(insulin.chainToPrepro(' B 19 '), 43);
  assert.throws(() => insulin.chainToPrepro('B07'), RangeError);
  assert.throws(() => insulin.chainToPrepro('A22'), RangeError);
  assert.equal(insulin.chainToPro('s5'), null);
  // disulfidesOf : entier 1–110 attendu
  assert.throws(() => insulin.disulfidesOf('31'), RangeError);
  assert.throws(() => insulin.disulfidesOf(0), RangeError);
  assert.throws(() => insulin.disulfidesOf(111), RangeError);
  assert.deepEqual(insulin.disulfidesOf(32), []);
  assert.deepEqual(insulin.disulfidesOf(95).map((b) => b.id), ['A6-A11']);
});

test('coupures : signal peptidase, PC1/3 aux deux jonctions, CPE ; PC2 hors du cas principal', () => {
  const byId = Object.fromEntries(CLEAVAGES.map((c) => [c.id, c]));
  assert.deepEqual(byId.signalPeptidase.after, { prepro: 24, pro: null, aa3: 'Ala' });
  assert.deepEqual(byId.pc13BC.after, { prepro: 56, pro: 32, aa3: 'Arg' });
  assert.deepEqual(byId.pc13CA.after, { prepro: 89, pro: 65, aa3: 'Arg' });
  assert.deepEqual([byId.cpeBC.removes.from, byId.cpeBC.removes.to], [55, 56]);
  assert.deepEqual([byId.cpeCA.removes.from, byId.cpeCA.removes.to], [88, 89]);
  assert.deepEqual([byId.cpeBC.removes.proFrom, byId.cpeBC.removes.proTo], [31, 32]);
  assert.deepEqual([byId.cpeCA.removes.proFrom, byId.cpeCA.removes.proTo], [64, 65]);
  assert.ok(byId.pc13BC.order < byId.pc13CA.order, 'B/C avant C/A');
  assert.ok(byId.pc13BC.order < byId.cpeBC.order && byId.pc13CA.order < byId.cpeCA.order);
  assert.ok(CLEAVAGES.every((c) => c.enzyme !== 'pc2'), 'PC2 absente du cas principal');
  assert.ok(ALTERNATIVE_CLEAVAGES.every((c) => c.mainStory === false && c.contestedInHumans === true));
  for (const c of CLEAVAGES.filter((x) => x.after)) {
    assert.equal(insulin.codonForResidue(c.after.prepro).aa3, c.after.aa3);
  }
});

// ---------------------------------------------------------------- gène

test("l'intron 2 tombe dans le codon 63, en phase 1 (G | UG)", () => {
  const s = GENE.intron2Split;
  const c63 = insulin.codonAt(63);
  const exon2 = GENE.segments.find((x) => x.type === 'exon' && x.number === 2);
  assert.equal(s.codonIndex, 63);
  assert.equal(c63.rnaCodon, 'GUG');
  assert.equal(c63.aa3, 'Val');
  assert.equal(c63.region, 'cPeptide');
  assert.ok(exon2.mrna.end >= c63.mrnaStart && exon2.mrna.end < c63.mrnaEnd, 'jonction dans le codon');
  assert.equal(exon2.mrna.end - c63.mrnaStart + 1, s.phase);
  assert.equal(s.phase, 1);
  assert.equal(s.rnaBefore + s.rnaAfter, c63.rnaCodon);
  assert.deepEqual([s.rnaBefore, s.rnaAfter], ['G', 'UG']);
  assert.deepEqual(c63.exons, [2, 3]);
  assert.deepEqual(c63.intronSplit, { intron: 2, phase: 1, ntBefore: 1, ntAfter: 2 });
  assert.equal(CODONS.filter((c) => c.intronSplit).length, 1);
  assert.equal(insulin.exonAtMrnaPos(246), 2);
  assert.equal(insulin.exonAtMrnaPos(247), 3);
  // l'intron 1 est dans la 5'UTR
  const exon1 = GENE.segments.find((x) => x.type === 'exon' && x.number === 1);
  assert.ok(exon1.mrna.end < MRNA.utr5.end);
});

test('somme des exons = longueur de l\'ARNm ; exons + introns = gène', () => {
  const exons = GENE.segments.filter((s) => s.type === 'exon');
  const introns = GENE.segments.filter((s) => s.type === 'intron');
  assert.equal(exons.length, 3);
  assert.equal(introns.length, 2);
  assert.equal(exons.reduce((a, s) => a + s.length, 0), MRNA.length);
  assert.equal(exons.reduce((a, s) => a + s.length, 0), SEQUENCES.mrna.seq.length);
  assert.equal(GENE.segments.reduce((a, s) => a + s.length, 0), GENE.length);
  assert.equal(GENE.end - GENE.start + 1, GENE.length);
  assert.deepEqual(introns.map((s) => s.length), [179, 787]);
  for (const i of introns) assert.ok(i.donor.startsWith('GT') && i.acceptor.endsWith('AG'));
  assert.equal(GENE.strand, '-');
});

// ---------------------------------------------------------------- génération

test('le fichier généré est à jour (relancer le générateur ne change rien)', () => {
  const onDisk = readFileSync(OUTPUT_PATH, 'utf8');
  assert.ok(onDisk.startsWith('// FICHIER GÉNÉRÉ — NE PAS ÉDITER À LA MAIN.'));
  assert.equal(generate(SCIENCE), onDisk, 'relancer : node tools/gen-insulin-data.mjs');
});

test('les données exportées sont gelées', () => {
  assert.ok(Object.isFrozen(CODONS) && Object.isFrozen(CODONS[0]) && Object.isFrozen(GENE.segments[0].chr));
  assert.ok(Object.isFrozen(aminoAcids.AMINO_ACIDS[0]) && Object.isFrozen(factsModule.FACTS[0]));
});

// ---------------------------------------------------------------- acides aminés

test('acides aminés : 20, classes identiques à DIRECTION-ARTISTIQUE.md §2.5', () => {
  const { AMINO_ACIDS, aminoAcid } = aminoAcids;
  assert.equal(AMINO_ACIDS.length, 20);
  const da = readFileSync(resolve(ROOT, 'docs/DIRECTION-ARTISTIQUE.md'), 'utf8');
  const sec = da.slice(da.indexOf('### 2.5'), da.indexOf('### 2.6'));
  const labelToClass = {
    Hydrophobe: 'hydrophobic',
    'Polaire non chargé': 'polar',
    'Basique, +': 'basic',
    'Acide, −': 'acidic',
    'Cystéine': 'cysteine',
  };
  const expected = {};
  for (const line of sec.split('\n')) {
    const m = line.match(/^\| (.+?) \(([A-Z ]+)\) \|/);
    if (!m) continue;
    const cls = labelToClass[m[1]];
    assert.ok(cls, `classe inconnue dans DIRECTION-ARTISTIQUE.md : ${m[1]}`);
    for (const code of m[2].split(' ')) expected[code] = cls;
  }
  assert.equal(Object.keys(expected).length, 20);
  for (const a of AMINO_ACIDS) assert.equal(a.class, expected[a.code1], a.code1);
  assert.deepEqual(new Set(AMINO_ACIDS.map((a) => a.class)), new Set(aminoAcids.AA_CLASSES.map((c) => c.id)));
  // cohérence avec les codons de l'insuline
  for (const c of sense) assert.equal(aminoAcid(c.aa1).code3, c.aa3);
  assert.equal(aminoAcid('*'), null);
});

// ---------------------------------------------------------------- faits

test('faits : une seule forme de valeur, champs complets', () => {
  const { FACTS, fact } = factsModule;
  const ids = new Set();
  for (const f of FACTS) {
    assert.ok(!ids.has(f.id), `doublon ${f.id}`);
    ids.add(f.id);
    const forms = ['value', 'range', 'dims'].filter((k) => f[k] !== undefined);
    assert.equal(forms.length, 1, f.id);
    if (f.range) assert.ok(f.range.length === 2 && f.range[0] < f.range[1], f.id);
    assert.equal(typeof f.verified, 'boolean');
    assert.ok(['approx', 'exact', 'lt', 'upTo', 'atLeast'].includes(f.qualifier), f.id);
    assert.match(f.section, /^§\d/);
    assert.ok(f.unit === null || f.unitKey === `data.unit.${f.unit}`, f.id);
  }
  assert.equal(fact('elongationCycles').value, insulin.CODON_COUNT - 2);
  assert.equal(fact('ribosome80sMass').verified, false);
  assert.equal(fact('translationElongationRate').value, 5.6);
  assert.throws(() => fact('inconnu'), RangeError);
  for (const f of FACTS.filter((x) => x.dims)) assert.ok([2, 3].includes(f.dims.length), f.id);
});

test('faits : corrections de la revue du 9 déc. 2026', () => {
  const { fact } = factsModule;
  // rapports d'échelle affichés en « × » : toujours ≥ 1 sauf l'identifiant obsolète gardé pour compatibilité
  assert.equal(fact('ratioRibosomeToDnaWidth').value, 15);
  assert.equal(fact('ratioDnaWidthToRibosome').value, 1 / 15);
  // queue poly(A) : 250 nt à l'ajout, médiane 67–96 nt à l'équilibre (PMID 24476825)
  assert.equal(fact('polyATailLength').value, 250);
  assert.deepEqual([...fact('polyATailMedianSteadyState').range], [67, 96]);
  assert.equal(fact('polyATailMedianSteadyState').source, 'PMID 24476825');
  // qualificatifs : valeurs arrondies, pas exactes
  assert.equal(fact('srpRnaLength').qualifier, 'approx');
  assert.equal(fact('proinsulinHalfConversionTime').qualifier, 'approx');
  assert.equal(fact('des6465Max').qualifier, 'approx');
  // 80 % de stocks anciens : chiffre cité par une revue
  assert.equal(fact('secretedFromOldStores').caveat, 'citedViaReview');
});

test("acides aminés : volet « aller plus loin » de la classe basique (histidine)", () => {
  const { AA_CLASSES } = aminoAcids;
  const basic = AA_CLASSES.find((c) => c.id === 'basic');
  assert.equal(basic.moreKey, 'data.aaClass.basicMore');
  assert.ok(AA_CLASSES.filter((c) => c.id !== 'basic').every((c) => c.moreKey === null));
  assert.match(fr[basic.moreKey], /histidine/i);
  assert.match(en[basic.moreKey], /histidine/i);
});

test('textes français : apostrophe typographique et prime (5′, 3′), jamais de guillemet droit', () => {
  for (const [k, v] of Object.entries(fr)) assert.ok(!v.includes("'"), `apostrophe droite dans ${k}`);
  const walk = (o, path) => {
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string') assert.ok(!v.includes("'"), `apostrophe droite dans ${path}${k}`);
      else walk(v, `${path}${k}.`);
    }
  };
  walk(frChapters, '');
});

test("chronologie : l'élongation se poursuit sur le RE ; la terminaison commence côté cytosol", async () => {
  const { manifestEntry } = await import('../src/chapters/manifest.js');
  assert.deepEqual(manifestEntry('termination').place, [[0, 'cytoplasm'], [0.61, 'erLumen']]);
  assert.match(frChapters.chapters.elongation.more, /54e–64e codon/);
  assert.match(frChapters.chapters.erTargeting.more, /codon 110/);
  assert.match(SCIENCE, /54–64 codons \(\*\*déduction\*\*/);
});

// ---------------------------------------------------------------- i18n

test('fr/data.js et en/data.js : mêmes clés, préfixe data., aucune valeur vide', () => {
  assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
  for (const dict of [fr, en]) {
    for (const [k, v] of Object.entries(dict)) {
      assert.ok(k.startsWith('data.'), k);
      assert.equal(typeof v, 'string', k);
      assert.ok(v.trim().length > 0, `valeur vide : ${k}`);
    }
  }
});

function collectKeys(value, out = new Set()) {
  if (typeof value === 'string') {
    if (/^data\.[A-Za-z0-9.]+$/.test(value)) out.add(value);
  } else if (Array.isArray(value)) value.forEach((v) => collectKeys(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectKeys(v, out));
  return out;
}

test('chaque clé i18n référencée par les données existe dans les deux langues', () => {
  const keys = new Set();
  for (const mod of [insulin, aminoAcids, factsModule, glossaryModule]) {
    for (const v of Object.values(mod)) if (typeof v !== 'function') collectKeys(v, keys);
  }
  // régions, nucléotides et sens de lecture utilisés par le code sans champ « key »
  for (const r of REGIONS) keys.add(`data.region.${r.id}`);
  for (const b of [...gc.DNA_BASES, ...gc.RNA_BASES]) keys.add(`data.nt.${b}`);
  for (const d of ['5to3', '3to5', 'NtoC']) keys.add(`data.direction.${d}`);
  keys.add(aminoAcids.STOP_KEY);
  assert.ok(keys.size > 100);
  for (const k of keys) {
    assert.ok(k in fr, `clé absente de fr/data.js : ${k}`);
    assert.ok(k in en, `clé absente de en/data.js : ${k}`);
  }
});

test('glossaire : repris tel quel de docs/SCIENCE.md §8, dans les deux langues', () => {
  const sec = SCIENCE.slice(SCIENCE.indexOf('## 8.'), SCIENCE.indexOf('## 9.'));
  const rows = sec
    .split('\n')
    .filter((l) => l.startsWith('| ') && !l.startsWith('| Terme français'))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  const { GLOSSARY } = glossaryModule;
  assert.equal(rows.length, GLOSSARY.length);
  for (const [i, [termFr, termEn, defFr, defEn]] of rows.entries()) {
    const g = GLOSSARY[i];
    assert.equal(fr[g.termKey], termFr, g.id);
    assert.equal(en[g.termKey], termEn, g.id);
    assert.equal(fr[g.definitionKey], defFr, g.id);
    assert.equal(en[g.definitionKey], defEn, g.id);
  }
});
