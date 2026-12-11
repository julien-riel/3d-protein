// Dictionnaires FR et EN : mêmes fichiers, mêmes clés, aucune valeur vide, pas de clé en double.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { flatten, mergeDictionaries, moduleDict, detectLang, interpolate, createI18n, formatParams } from '../src/i18n/core.js';
import { CHAPTER_MANIFEST } from '../src/chapters/manifest.js';

const root = new URL('../src/i18n/', import.meta.url);

async function load(lang) {
  const files = (await readdir(new URL(`${lang}/`, root))).filter((f) => f.endsWith('.js')).sort();
  const sources = [];
  for (const f of files) {
    const mod = await import(new URL(`${lang}/${f}`, root));
    sources.push({ name: f, dict: moduleDict(mod) });
  }
  return { files, sources };
}

const fr = await load('fr');
const en = await load('en');

test('les deux langues ont les mêmes fichiers de dictionnaire', () => {
  assert.deepEqual(fr.files, en.files);
  assert.ok(fr.files.includes('ui.js') && fr.files.includes('chapters.js'));
});

test('chaque fichier a exactement les mêmes clés en FR et en EN', () => {
  for (let i = 0; i < fr.sources.length; i++) {
    const kf = Object.keys(flatten(fr.sources[i].dict)).sort();
    const ke = Object.keys(flatten(en.sources[i].dict)).sort();
    const onlyFr = kf.filter((k) => !ke.includes(k));
    const onlyEn = ke.filter((k) => !kf.includes(k));
    assert.deepEqual(onlyFr, [], `${fr.sources[i].name} : clés seulement en français`);
    assert.deepEqual(onlyEn, [], `${en.sources[i].name} : clés seulement en anglais`);
  }
});

test('aucune valeur vide ni non textuelle', () => {
  for (const { sources } of [fr, en]) {
    for (const { name, dict } of sources) {
      for (const [k, v] of Object.entries(flatten(dict))) {
        assert.equal(typeof v, 'string', `${name} : ${k} n'est pas une chaîne`);
        assert.ok(v.trim().length > 0, `${name} : ${k} est vide`);
      }
    }
  }
});

test('aucune clé définie dans deux fichiers d\'une même langue', () => {
  for (const { sources } of [fr, en]) {
    assert.deepEqual(mergeDictionaries(sources).collisions, []);
  }
});

test('les mêmes paramètres {x} dans les deux langues', () => {
  const pf = flatten(Object.assign({}, ...fr.sources.map((s) => s.dict)));
  const pe = flatten(Object.assign({}, ...en.sources.map((s) => s.dict)));
  const params = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
  for (const k of Object.keys(pf)) {
    if (typeof pf[k] !== 'string' || typeof pe[k] !== 'string') continue; // parité des clés : test précédent
    assert.equal(params(pf[k]), params(pe[k]), `paramètres différents pour ${k}`);
  }
});

test('chaque chapitre a un titre, un lieu, un texte essentiel et un volet « aller plus loin »', () => {
  const { map } = mergeDictionaries(fr.sources);
  for (const { id } of CHAPTER_MANIFEST) {
    for (const f of ['title', 'where', 'essential', 'more']) assert.ok(map.has(`chapters.${id}.${f}`), `chapters.${id}.${f}`);
  }
});

test('langue initiale : ?lang, puis mémoire, puis navigateur', () => {
  assert.equal(detectLang({ search: '?lang=en', stored: 'fr', languages: ['fr-FR'] }), 'en');
  assert.equal(detectLang({ search: '?lang=xx', stored: 'en', languages: ['fr-FR'] }), 'en');
  assert.equal(detectLang({ search: '', stored: null, languages: ['en-GB', 'fr'] }), 'en');
  assert.equal(detectLang({ search: '', stored: null, languages: ['de-DE', 'fr-CA'] }), 'fr');
  assert.equal(detectLang({ search: '', stored: null, languages: ['de-DE'] }), 'fr');
});

test('t() : interpolation, repli et changement de langue', () => {
  const maps = { fr: mergeDictionaries(fr.sources).map, en: mergeDictionaries(en.sources).map };
  const i18n = createI18n(maps, 'fr');
  assert.equal(i18n.t('ui.transport.play'), 'Lecture');
  let seen = null;
  i18n.onLangChange((l) => { seen = l; });
  i18n.setLang('en');
  assert.equal(seen, 'en');
  assert.equal(i18n.t('ui.transport.play'), 'Play');
  assert.equal(i18n.t('ui.chapter.position', { n: 2, total: 11 }), 'Chapter 2 of 11');
  assert.equal(i18n.t('clé.absente'), 'clé.absente');
  assert.equal(interpolate('{a}-{b}', { a: 1 }), '1-{b}');
});

test('simplifications assumées : aucun « NaN », « undefined » ni paramètre non remplacé, FR et EN', async () => {
  const { SCALE_CHEATS } = await import('../src/molecules/scale.js');
  for (const [lang, d] of [['fr', fr], ['en', await load('en')]]) {
    const map = mergeDictionaries(d.sources).map;
    const fmt = (n) => new Intl.NumberFormat(lang).format(n);
    for (const c of SCALE_CHEATS) {
      const text = interpolate(map.get(c.key), formatParams(c.params, fmt));
      assert.equal(typeof text, 'string', `${lang} ${c.key} absent`);
      assert.ok(!/NaN|undefined|\{\w+\}/.test(text), `${lang} ${c.key} : ${text}`);
    }
  }
});
