// Accords et textes de « Ta séquence » : règles de pluriel (0 et 1 au singulier en français), messages d'étape
// accordés, position des caractères refusés (espaces non comptés), « … » au-delà des caractères cités ; recherche
// du glossaire (ligatures) et découpage des longues simplifications.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { moduleDict, mergeDictionaries, createI18n, pluralForm } from '../src/i18n/core.js';
import { parseDna, analyze, buildSteps, stateAt } from '../src/core/your-sequence.js';
import { stepMessage, MESSAGE_UNITS } from '../src/core/sequence-text.js';
import { fold, splitIdeas } from '../src/core/text.js';

const root = new URL('../src/i18n/', import.meta.url);
async function dict(lang) {
  const files = (await readdir(new URL(`${lang}/`, root))).filter((f) => f.endsWith('.js')).sort();
  const sources = [];
  for (const f of files) sources.push({ name: f, dict: moduleDict(await import(new URL(`${lang}/${f}`, root))) });
  return mergeDictionaries(sources).map;
}
const maps = { fr: await dict('fr'), en: await dict('en') };
const i18n = createI18n(maps, 'fr');
const ctx = (lang) => {
  const fmt = (n) => new Intl.NumberFormat(lang).format(n);
  return { lang, fmt, t: (k, p) => i18n.tIn(lang, k, p), tn: (k, n, p) => { i18n.setLang(lang); return i18n.tn(k, n, p, fmt); } };
};

/** Tous les messages de toutes les étapes d'une saisie, dans une langue. */
function allMessages(dna, lang) {
  const a = analyze(parseDna(dna).seq);
  const steps = buildSteps(a);
  return steps.map((_, k) => stepMessage(stateAt(a, steps, k).message, ctx(lang)));
}

test('pluriel : 0 et 1 au singulier en français, 1 seul au singulier en anglais', () => {
  assert.deepEqual([0, 1, 1.5, 2, 10].map((n) => pluralForm('fr', n)), ['one', 'one', 'one', 'other', 'other']);
  assert.deepEqual([0, 1, 2].map((n) => pluralForm('en', n)), ['other', 'one', 'other']);
});

test('unités accordées : chaque clé existe au singulier et au pluriel, dans les deux langues', () => {
  const units = new Set(Object.values(MESSAGE_UNITS).flatMap((u) => Object.values(u)));
  for (const lang of ['fr', 'en']) for (const u of units) for (const f of ['one', 'other']) {
    assert.ok(maps[lang].has(`tools.seq.unit.${u}.${f}`), `${lang} : tools.seq.unit.${u}.${f}`);
  }
  for (const lang of ['fr', 'en']) for (const k of ['count', 'countFiltered']) for (const f of ['one', 'other']) {
    assert.ok(maps[lang].has(`tools.glossary.${k}.${f}`), `${lang} : tools.glossary.${k}.${f}`);
  }
});

test('messages : aucun pluriel fautif (1 acides, 0 nucléotides, 1 termes) ni intervalle d’un seul nucléotide', () => {
  const inputs = ['ATG', 'ATGTAA', 'CATGTAA', 'ATGGCC', 'ATGGCCT', 'CCCATGGCCTAGA', 'GGG', 'G', 'ATGGCCTAAGG', 'CATGGCCTAAG'];
  const badFr = /\b1 (acides|nucléotides|codons|termes)\b|\b0 (acides|nucléotides|codons)\b|nucléotides (\d+) à \3\b|et 0 /;
  const badEn = /\b1 (amino acids|nucleotides|codons|terms)\b|nucleotides (\d+) to \2\b|and 0 /;
  for (const dna of inputs) {
    for (const m of allMessages(dna, 'fr')) assert.doesNotMatch(m, badFr, `${dna} : ${m}`);
    for (const m of allMessages(dna, 'en')) assert.doesNotMatch(m, badEn, `${dna} : ${m}`);
    for (const lang of ['fr', 'en']) for (const m of allMessages(dna, lang)) assert.doesNotMatch(m, /\{\w+\}|tools\.seq/, `${lang} ${dna} : ${m}`);
  }
  // cas cités par la revue
  const one = allMessages('ATGTAA', 'fr').join(' ');
  assert.match(one, /1 acide aminé[ ,.]/);
  const g = allMessages('G', 'fr');
  assert.ok(g.some((m) => /nucléotide 1\b/.test(m) || /1 nucléotide\b/.test(m)), g.join(' / '));
  // pas de « et 0 nucléotide en fin d'ARNm » quand le stop est le dernier codon
  const exact = allMessages('ATGTAA', 'fr').at(-1);
  assert.doesNotMatch(exact, /\b0\b/);
});

test('messages : noms d’acides aminés en minuscule en milieu de phrase', () => {
  const msgs = allMessages('ATGGCCTAA', 'fr').join(' ');
  assert.match(msgs, /alanine/);
  assert.doesNotMatch(msgs, /[^.:] Alanine/);
});

test('saisie : position du premier caractère refusé sans compter les espaces, « … » au-delà de trois', () => {
  const r = parseDna('AT G\nX');
  const e = r.errors.find((x) => x.code === 'invalid' || x.code === 'invalidOne');
  assert.equal(e.params.pos, 4); // A T G X : 4e caractère compté
  assert.equal(e.params.more, false);
  const many = parseDna('ATGXZ1QW').errors.find((x) => x.code === 'invalid');
  assert.deepEqual(many.params.chars, ['X', 'Z', '1']);
  assert.equal(many.params.more, true);
  for (const lang of ['fr', 'en']) assert.equal(typeof maps[lang].get('tools.seq.error.more'), 'string');
});

test('recherche du glossaire : casse, accents et ligatures', () => {
  assert.equal(fold('Cœur ÉLÉMENT'), 'coeur element');
  assert.equal(fold('Æquorine'), 'aequorine');
  assert.ok(fold('Ribosome à cœur').includes(fold('coeur')));
});

test('simplifications : découpage en phrases sans perte de texte', () => {
  const s = 'Première idée assez longue. Deuxième idée (avec 2,5 s). « Troisième » idée. '.repeat(5).trim();
  const parts = splitIdeas(s, 100);
  assert.ok(parts.length > 3);
  assert.equal(parts.join(' '), s);
  assert.deepEqual(splitIdeas('Court. Texte.', 280), ['Court. Texte.']);
});
