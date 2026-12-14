#!/usr/bin/env node
// Descriptions YouTube prêtes à coller, tirées de video/youtube.md (section « Description » de chaque fiche) :
// citation Markdown retirée, gras et italique retirés (YouTube ne les rend pas), horodatages des chapitres remplacés
// par ceux du montage réel (video/out/<plan>.chapters.txt). {{DEPOT}} et {{SITE}} remplacés (--depot, --site) ;
// {{VIDEO_LONGUE}} reste tel quel tant que --video-longue n'est pas donné. Commentaire épinglé des longues :
// <nom>.pinned.txt. Limites vérifiées : description ≤ 5 000 caractères, commentaire ≤ 10 000 (sortie en échec sinon).
//
//   node tools/video/describe.mjs [--md video/youtube.md] [--out video/out/final]
//        [--map "1=insuline-fr:insuline-fr,2=insuline-en:insuline-en,3=short-ribosome-fr,…"] (nom:plan)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const md = readFileSync(resolve(args.md ?? join(ROOT, 'video/youtube.md')), 'utf8');
const outDir = resolve(args.out ?? join(ROOT, 'video/out/final'));
mkdirSync(outDir, { recursive: true });
// fiche n° → nom de sortie et plan (chapitres)
const MAP = String(args.map ?? '1=insuline-fr:insuline-fr,2=insuline-en:insuline-en,3=short-ribosome-fr,4=short-ribosome-en,5=short-origami-fr,6=short-origami-en,7=short-noyau-fr,8=short-noyau-en')
  .split(',').map((x) => { const [n, rest] = x.split('='); const [name, plan] = rest.split(':'); return { n: Number(n), name, plan }; });

const sections = md.split(/^## /m).slice(1);
const placeholders = new Set();
const tooLong = [];
// Markdown retiré (YouTube ne le rend pas), lignes vides réduites, adresses remplies
function clean(lines) {
  const text = lines.join('\n')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[\s(«“])\*([^*\n]+)\*(?=[\s).,;:»”]|$)/gm, '$1$2')
    .replace(/\n{3,}/g, '\n\n').trim()
    .replace(/\{\{[A-Z_]+\}\}/g, (p) => FILL[p] ?? p);
  for (const p of text.match(/\{\{[A-Z_]+\}\}/g) ?? []) placeholders.add(p);
  return text;
}
const FILL = {
  '{{DEPOT}}': args.depot ?? 'https://github.com/julien-riel/3d-protein',
  '{{SITE}}': args.site ?? 'https://julien-riel.github.io/3d-protein/',
  ...(args['video-longue'] ? { '{{VIDEO_LONGUE}}': args['video-longue'] } : {}),
};
for (const { n, name, plan } of MAP) {
  const sec = sections.find((s) => s.startsWith(`${n}.`));
  if (!sec) { console.warn(`fiche ${n} absente`); continue; }
  const m = sec.match(/### Description\s*\n([\s\S]*?)(?=\n#{2,3} |\n\*\*[^*\n]+\*\* ?:|\n---|$)/);
  if (!m) { console.warn(`fiche ${n} : pas de description`); continue; }
  let lines = m[1].split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, ''));
  // chapitres : bloc d'horodatages remplacé (ou {{CHAPITRES}})
  const chapFile = plan ? join(ROOT, 'video/out', `${plan}.chapters.txt`) : null;
  if (chapFile) {
    if (!existsSync(chapFile)) { console.error(`${name} : ${chapFile} absent (lancer plan.mjs)`); process.exit(1); }
    const chap = readFileSync(chapFile, 'utf8').trim().split('\n');
    const i = lines.findIndex((l) => /^\d+:\d\d /.test(l) || l.includes('{{CHAPITRES}}'));
    if (i >= 0) {
      let j = i;
      while (j < lines.length && (/^\d+:\d\d(:\d\d)? /.test(lines[j]) || lines[j].includes('{{CHAPITRES}}'))) j++;
      lines.splice(i, j - i, ...chap);
    } else console.warn(`${name} : pas de bloc de chapitres dans la description`);
  }
  const text = clean(lines);
  writeFileSync(join(outDir, `${name}.description.txt`), `${text}\n`);
  const n1 = [...text].length;
  console.log(`${name}.description.txt  ${n1} caractères${n1 > 5000 ? '  ** DÉPASSE 5 000 : refusé par YouTube **' : ''}`);
  if (n1 > 5000) tooLong.push(`${name}.description.txt`);
  // commentaire épinglé (vidéos longues) : sources complètes et simplifications, ≤ 10 000 caractères
  const pin = sec.match(/### (?:Commentaire épinglé|Pinned comment)[^\n]*\n([\s\S]*?)(?=\n#{2,3} |\n---|$)/);
  if (pin) {
    const ptext = clean(pin[1].split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^> ?/, '')));
    writeFileSync(join(outDir, `${name}.pinned.txt`), `${ptext}\n`);
    const n2 = [...ptext].length;
    console.log(`${name}.pinned.txt  ${n2} caractères${n2 > 10000 ? '  ** DÉPASSE 10 000 **' : ''}`);
    if (n2 > 10000) tooLong.push(`${name}.pinned.txt`);
  }
}
if (tooLong.length) { console.error(`trop long : ${tooLong.join(', ')}`); process.exitCode = 1; }
console.log(`à remplir : ${[...placeholders].join(', ') || 'rien'}`);
