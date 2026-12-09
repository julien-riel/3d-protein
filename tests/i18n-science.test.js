// Garde-fou scientifique et typographique des textes affichés : parcourt TOUS les fichiers de
// src/i18n/fr/ et src/i18n/en/ et échoue sur les formulations interdites (revue science, docs/SCIENCE.md).
// Liste extensible : ajouter une entrée { id, langs, test, why } dans FORBIDDEN.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'i18n');

// Codon d'ARN affiché avec un T (ex. « codon ATG » dans un texte sur l'ARNm) : un triplet en capitales
// contenant T dans une phrase qui parle d'ARN sans parler d'ADN.
const RNA_CONTEXT = /\b(ARNm?|ARNt|mRNA|tRNA|RNA|codon|anticodon)s?\b/i;
const DNA_CONTEXT = /\b(ADN|DNA|brin codant|brin matrice|coding strand|template strand)\b/i;
const tInRnaCodon = (s) => RNA_CONTEXT.test(s) && !DNA_CONTEXT.test(s) && /(^|[^A-Za-z])(?=[ACGTU]{3}([^A-Za-z]|$))[ACGU]*T[ACGTU]*/.test(s);

export const FORBIDDEN = [
  { id: 'subunitSum', langs: ['fr', 'en'], test: (s) => /40\s*S\s*\+\s*60\s*S\s*=/.test(s) || /=\s*80\s*S\b/.test(s), why: 'les valeurs en S ne s’additionnent pas' },
  { id: 'onlyMrnaLeaves', langs: ['fr'], test: (s) => /\bseule?s?\s+l[’']ARNm\b/i.test(s), why: 'ARNt et sous-unités du ribosome sortent aussi du noyau' },
  { id: 'onlyMrnaLeavesEn', langs: ['en'], test: (s) => /\bonly\s+(the\s+)?mRNAs?\s+(leaves?|exits?|gets?\s+out|is\s+exported)/i.test(s), why: 'tRNAs and ribosomal subunits also leave the nucleus' },
  { id: 'subunits80S', langs: ['fr', 'en'], test: (s) => /\b80\s*S\s+subunits?\b/i.test(s) || /\bsous-unités?\s+(du\s+ribosome\s+)?80\s*S\b/i.test(s), why: 'le 80S est le ribosome entier, pas une sous-unité' },
  { id: 'tInRnaCodon', langs: ['fr', 'en'], test: tInRnaCodon, why: 'un codon d’ARN s’écrit avec U, jamais T' },
  { id: 'straightApostropheFr', langs: ['fr'], test: (s) => /'/.test(s), why: 'apostrophe typographique ’ en français' },
  { id: 'straightPrimeFr', langs: ['fr'], test: (s) => /\d'/.test(s) || /\d′?\s*'/.test(s), why: '5′ / 3′ avec le prime ′' },
];

function strings(obj, prefix = '') {
  if (typeof obj === 'string') return [[prefix, obj]];
  if (obj && typeof obj === 'object') return Object.entries(obj).flatMap(([k, v]) => strings(v, prefix ? `${prefix}.${k}` : k));
  return [];
}

async function load(lang) {
  const dir = path.join(ROOT, lang);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.js'));
  const out = [];
  for (const f of files) {
    const mod = await import(pathToFileURL(path.join(dir, f)).href);
    for (const [key, text] of strings(mod.default)) out.push({ file: `${lang}/${f}`, key, text });
  }
  return out;
}

test('le garde-fou reconnaît les formulations interdites (auto-test)', () => {
  const hit = (id, s) => FORBIDDEN.find((r) => r.id === id).test(s);
  assert.ok(hit('subunitSum', 'sous-unités 40S + 60S = 80S'));
  assert.ok(hit('subunitSum', 'small and large = 80S'));
  assert.ok(!hit('subunitSum', 'ensemble, elles forment le ribosome 80S'));
  assert.ok(hit('onlyMrnaLeaves', 'Seul l’ARNm en sort'));
  assert.ok(hit('onlyMrnaLeavesEn', 'Only the mRNA leaves the nucleus'));
  assert.ok(hit('subunits80S', 'the 80S subunits'));
  assert.ok(hit('tInRnaCodon', 'Le codon ATG de l’ARNm'));
  assert.ok(!hit('tInRnaCodon', 'Le codon AUG de l’ARNm'));
  assert.ok(!hit('tInRnaCodon', 'ATG sur le brin codant de l’ADN, AUG dans l’ARNm'));
  assert.ok(hit('straightApostropheFr', "l'ARN"));
  assert.ok(hit('straightPrimeFr', "extrémité 5'"));
  assert.ok(!hit('straightPrimeFr', 'extrémité 5′'));
});

for (const lang of ['fr', 'en']) {
  test(`textes ${lang} : aucune formulation interdite dans src/i18n/${lang}/`, async () => {
    const all = await load(lang);
    assert.ok(all.length > 50, 'des textes ont bien été lus');
    const bad = [];
    for (const { file, key, text } of all) {
      for (const rule of FORBIDDEN) if (rule.langs.includes(lang) && rule.test(text)) bad.push(`${file} ${key} [${rule.id} : ${rule.why}] « ${text.slice(0, 90)} »`);
    }
    assert.deepEqual(bad, []);
  });
}
