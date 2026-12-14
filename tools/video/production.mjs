#!/usr/bin/env node
// Production des huit vidéos (longue FR et EN, trois shorts × deux langues) : plan → rendu → assemblage, dans
// video/out/final/. Les voix doivent être prêtes (tts.mjs). Chaque étape reprend ce qui est déjà fait (segments
// rendus en cache) ; --only insuline-fr,short-ribosome-en limite la liste ; --skip-render recompose seulement.
//
//   node tools/video/production.mjs [--only noms] [--skip-render] [--jobs 3] [--no-repo]
//
// Livraison : longues en CRF 19 plafonné à 22 Mb/s (< 2 Go), shorts en CRF 20 plafonné à 11 Mb/s (< 100 Mo, < 60 s) ;
// rendu intermédiaire en CRF 16 (video/out/segments/). Sous-titres incrustés pour les shorts seulement ; .srt pour
// toutes ; chapitres pour les longues ; variante de la longue FR avec nappe (--bed) : insuline-fr-bed.mp4.
import { copyFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, mediaDuration } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const FINAL = join(ROOT, 'video/out/final');
mkdirSync(FINAL, { recursive: true });

// Cadrages de production (revue éditoriale 2, R6 et R10 ; zooms conseillés par le scénariste) :
// hook-1 : l'hexamère entier au-dessus de l'accroche (×1,8 le faisait déborder dès 498,5 s) ;
// shorts : sujet remonté au-dessus de l'accroche, plans faibles grossis (gène ×1,3 ; insuline libérée ×1,4),
// première coupure (s2-4) recentrée sur PC1/3 et la pro-insuline coupée, qui sortaient du cadre 9:16.
const VIDEOS = [
  { name: 'insuline-fr', lang: 'fr', shot: 'hook-1:zoom=1.2,focus=zinc,dy=0.06' },
  { name: 'insuline-en', lang: 'en', shot: 'hook-1:zoom=1.2,focus=zinc,dy=0.06' },
  { name: 'short-ribosome-fr', lang: 'fr', short: 'short-ribosome', shot: 's1-1:zoom=0.9,dy=0.07' },
  { name: 'short-ribosome-en', lang: 'en', short: 'short-ribosome', shot: 's1-1:zoom=0.9,dy=0.07' },
  { name: 'short-origami-fr', lang: 'fr', short: 'short-origami', shot: 's2-1:dy=0.06;s2-4:zoom=0.85,focus=pc13;s2-6:zoom=1.4,dx=-0.07,dy=-0.1' },
  { name: 'short-origami-en', lang: 'en', short: 'short-origami', shot: 's2-1:dy=0.06;s2-4:zoom=0.85,focus=pc13;s2-6:zoom=1.4,dx=-0.07,dy=-0.1' },
  { name: 'short-noyau-fr', lang: 'fr', short: 'short-nucleus', shot: 's3-1:zoom=0.8,dy=0.12;s3-2:zoom=1.3' },
  { name: 'short-noyau-en', lang: 'en', short: 'short-nucleus', shot: 's3-1:zoom=0.8,dy=0.12;s3-2:zoom=1.3' },
];
const only = args.only ? new Set(String(args.only).split(',')) : null;

function sh(script, argv) {
  console.log(`\n$ node tools/video/${script} ${argv.join(' ')}`);
  const r = spawnSync('node', [join(ROOT, 'tools/video', script), ...argv], { stdio: 'inherit', cwd: ROOT });
  if (r.status !== 0) { console.error(`échec : ${script}`); process.exit(1); }
}

for (const v of VIDEOS) {
  if (only && !only.has(v.name)) continue;
  // shorts : coupe nette après la chute (la boucle repart), image tenue 0,3 s seulement
  const plan = ['--lang', v.lang, '--name', v.name, '--shot', v.shot, ...(v.short ? ['--short', v.short, '--tail', '0.3'] : []), ...(args['no-repo'] ? ['--no-repo'] : [])];
  sh('plan.mjs', plan);
  const montage = join(ROOT, 'video/out/plan', `${v.name}.json`);
  const muted = join(ROOT, 'video/out', `${v.name}-muette.mp4`);
  if (!args['skip-render'] || !existsSync(muted)) sh('render.mjs', [montage, '--out', muted, '--jobs', String(args.jobs ?? 3)]);
  const deliver = v.short ? ['--crf', '20', '--maxrate', '11M'] : ['--crf', '19', '--maxrate', '22M'];
  const common = ['--video', muted, '--narration', join(ROOT, 'video/out/plan', `${v.name}.narration.json`), '--format', v.short ? 'tall' : 'wide', '--lang', v.lang, ...deliver];
  sh('compose.mjs', [...common, '--out', join(FINAL, `${v.name}.mp4`)]);
  if (!v.short) copyFileSync(join(ROOT, 'video/out', `${v.name}.chapters.txt`), join(FINAL, `${v.name}.chapters.txt`));
  if (v.name === 'insuline-fr') {
    sh('compose.mjs', [...common, '--bed', '--out', join(FINAL, 'insuline-fr-bed.mp4'), '--srt', join(FINAL, '.bed.srt')]);
    rmSync(join(FINAL, '.bed.srt'), { force: true });
  }
  console.log(`${v.name} : ${mediaDuration(join(FINAL, `${v.name}.mp4`)).toFixed(2)} s`);
}
sh('describe.mjs', []);
