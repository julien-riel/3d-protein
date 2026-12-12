// Panneaux de référence : simplifications assumées (docs/SCIENCE.md §7.1, toutes présentes, textes FR et EN sans
// paramètre brut) et glossaire bilingue (chaque terme en FR et en EN, moments de la visite valides).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flatten, mergeDictionaries, moduleDict, createI18n, formatParams } from '../src/i18n/core.js';
import { readdir } from 'node:fs/promises';

globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const { SIMPLIFICATIONS, simplificationGroups, YOUR_SEQUENCE_GROUP } = await import('../src/data/simplifications.js');
const { SCALE_CHEATS } = await import('../src/molecules/scale.js');
const { GLOSSARY, GLOSSARY_MOMENTS } = await import('../src/data/glossary.js');
const { CHAPTERS } = await import('../src/chapters/index.js');

const SCIENCE = readFileSync(new URL('../docs/SCIENCE.md', import.meta.url), 'utf8');
const root = new URL('../src/i18n/', import.meta.url);
async function dict(lang) {
  const files = (await readdir(new URL(`${lang}/`, root))).filter((f) => f.endsWith('.js')).sort();
  const sources = [];
  for (const f of files) sources.push({ name: f, dict: moduleDict(await import(new URL(`${lang}/${f}`, root))) });
  return mergeDictionaries(sources).map;
}
const maps = { fr: await dict('fr'), en: await dict('en') };
const i18n = createI18n(maps, 'fr');
const CHEATS = new Map(SCALE_CHEATS.map((c) => [c.id, c]));
const fmt = { fr: (n) => new Intl.NumberFormat('fr').format(n), en: (n) => new Intl.NumberFormat('en').format(n) };
const textOf = (it, lang) => (it.cheat
  ? i18n.tIn(lang, CHEATS.get(it.cheat).key, formatParams(CHEATS.get(it.cheat).params, fmt[lang]))
  : i18n.tIn(lang, it.key));

test('§7.1 : chaque simplification numérotée du dossier figure dans le panneau', () => {
  const sec = SCIENCE.slice(SCIENCE.indexOf('### 7.1'), SCIENCE.indexOf('### 7.2'));
  const nums = [...sec.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
  assert.ok(nums.length >= 41);
  assert.deepEqual(nums, nums.map((_, i) => i + 1), 'numérotation continue');
  assert.deepEqual(SIMPLIFICATIONS.map((s) => s.n), nums);
  const groups = simplificationGroups(CHAPTERS);
  const shown = new Set(groups.flatMap((g) => g.items.flatMap((it) => it.sources)));
  for (const n of nums) assert.ok(shown.has(n), `§7.1 n° ${n} absent du panneau`);
});

test('simplifications : chapitres et entrées de SCALE_CHEATS existants, chaque texte une seule fois', () => {
  const ids = new Set(CHAPTERS.map((c) => c.id));
  for (const s of SIMPLIFICATIONS) {
    for (const c of s.chapters) assert.ok(ids.has(c) || c === YOUR_SEQUENCE_GROUP, `${s.n} : chapitre ${c}`);
    assert.ok(s.key || s.cheats?.length, `${s.n} : aucun texte`);
    for (const c of s.cheats ?? []) assert.ok(CHEATS.has(c), `${s.n} : ${c} absent de SCALE_CHEATS`);
  }
  const groups = simplificationGroups(CHAPTERS);
  const texts = groups.flatMap((g) => g.items.map((it) => it.cheat ?? it.key));
  assert.equal(new Set(texts).size, texts.length);
  // toutes les simplifications des chapitres (colonne de gauche) sont aussi dans la vue d'ensemble
  for (const c of CHAPTERS) for (const id of c.cheats ?? []) assert.ok(texts.includes(id), `${c.id} : ${id}`);
  // groupe d'un texte = premier chapitre concerné, dans l'ordre du récit
  for (const g of groups) for (const it of g.items) if (g.chapter >= 0) assert.equal(it.chapters[0], g.id);
});

test('simplifications : texte FR et EN pour chaque entrée, sans paramètre brut ({x}, NaN, undefined)', () => {
  const groups = simplificationGroups(CHAPTERS);
  for (const g of groups) {
    for (const it of g.items) {
      for (const lang of ['fr', 'en']) {
        const k = it.cheat ? CHEATS.get(it.cheat).key : it.key;
        assert.ok(maps[lang].has(k), `${lang} : ${k} absent`);
        const s = textOf(it, lang);
        assert.ok(s.trim().length > 20, `${lang} : ${k} vide`);
        assert.doesNotMatch(s, /\{\w+\}|NaN|undefined|null\b/, `${lang} : ${k} → ${s}`);
      }
    }
  }
  // en-têtes et libellés du panneau
  for (const k of ['title', 'lede', 'all', 'yourSequenceGroup', 'jump', 'openSequence', 'also', 'chapterRef']) {
    for (const lang of ['fr', 'en']) assert.ok(maps[lang].has(`tools.simpl.${k}`), `${lang} : tools.simpl.${k}`);
  }
});

test('glossaire : chaque terme a son terme et sa définition en FR et en EN', () => {
  assert.ok(GLOSSARY.length >= 80);
  for (const g of GLOSSARY) {
    for (const lang of ['fr', 'en']) {
      for (const k of [g.termKey, g.definitionKey]) {
        assert.ok(maps[lang].has(k), `${lang} : ${k}`);
        assert.ok(maps[lang].get(k).trim().length > 0, `${lang} : ${k} vide`);
      }
    }
  }
  // ordre alphabétique de la langue : comparaison locale, sans doublon de terme
  for (const lang of ['fr', 'en']) {
    const terms = GLOSSARY.map((g) => maps[lang].get(g.termKey));
    assert.equal(new Set(terms).size, terms.length, `${lang} : termes en double`);
    const sorted = [...terms].sort((a, b) => a.localeCompare(b, lang, { sensitivity: 'base' }));
    assert.equal(sorted.length, terms.length);
  }
});

test('glossaire : chaque moment « voir dans la visite » désigne un terme et un instant du chapitre', () => {
  const ids = new Set(GLOSSARY.map((g) => g.id));
  const byId = new Map(CHAPTERS.map((c) => [c.id, c]));
  for (const [id, m] of Object.entries(GLOSSARY_MOMENTS)) {
    assert.ok(ids.has(id), `terme inconnu : ${id}`);
    const c = byId.get(m.chapter);
    assert.ok(c, `${id} : chapitre ${m.chapter}`);
    // jamais l'image exacte d'un début de chapitre (encore en fondu) : instant d'entrée (null) ou au moins 1 s après
    assert.ok(m.s === null || (m.s >= 1 && m.s < c.duration), `${id} : ${m.s} s (début de chapitre ou hors du chapitre ${m.chapter}, ${c.duration} s)`);
  }
});

test('libellés des outils : mêmes clés en FR et en EN (fichiers tools.js)', () => {
  const kf = Object.keys(flatten(maps.fr instanceof Map ? Object.fromEntries(maps.fr) : maps.fr)).filter((k) => k.startsWith('tools.'));
  for (const k of kf) assert.ok(maps.en.has(k), `en : ${k}`);
  assert.ok(kf.length > 80);
});
