#!/usr/bin/env node
// Contrôle du mode capture : même instant => même image (PNG sans perte, DOM compris), quel que soit le chemin suivi
// pour y arriver (ordre mélangé, détours par d'autres chapitres) ; renderer WebGL ; erreurs de la console.
//   node tools/video/check.mjs [--format wide|tall] [--lang fr|en] [--n 24] [--base http://localhost:5173] [--res 2160]
import { createHash } from 'node:crypto';
import { openCapture, parseArgs } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const cap = await openCapture({ base: args.base, format: args.format ?? 'wide', lang: args.lang ?? 'fr', res: args.res ?? 1080 });
const { info } = cap;
console.log(`WebGL : ${info.renderer} ; ${info.size.width}×${info.size.height} × ${info.size.dpr} ; piste ${info.duration} s, ` +
  `${info.chapters.length} chapitres, ${info.beats.length} étapes`);
const n = Number(args.n ?? 24);
const times = Array.from({ length: n }, (_, i) => +(((i + 0.5) / n) * info.duration).toFixed(3));
const hash = (b) => createHash('sha1').update(b).digest('hex').slice(0, 12);
const first = new Map();
for (const t of times) first.set(t, hash(await cap.shot(t, t, { png: true })));
// ordre mélangé (graine fixe), chaque instant précédé d'un détour
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const order = [...times].sort(() => rnd() - 0.5);
let bad = 0;
for (const t of order) {
  await cap.shot(times[Math.floor(rnd() * n)]);
  const h = hash(await cap.shot(t, t, { png: true }));
  if (h !== first.get(t)) { bad++; console.log(`  DIFFÉRENT à ${t} s : ${first.get(t)} / ${h}`); }
}
console.log(bad ? `${bad} instant(s) sur ${n} diffèrent` : `${n} instants : images identiques dans les deux passages`);
if (cap.problems.length) console.log(`console :\n  ${cap.problems.join('\n  ')}`); else console.log('console : aucune erreur ni avertissement');
await cap.close();
process.exit(bad ? 1 : 0);
