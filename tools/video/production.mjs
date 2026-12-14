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

// Cadrages de production (revue éditoriale 2, R6 et R10 ; revues des vidéos rendues, n° 1), sans toucher au scénario :
// longues : hook-1 entier au-dessus de l'accroche ; bandeaux calés sur leur phrase (b03, b29, outro-1) ;
// ou calage des paires dites sur les paires surlignées (b06) ; recadrage progressif dans le RE presque immobile (b38, b39, outro-3b) ;
// shorts : ouvertures qui bougent dès la première seconde (plages avancées), coupe n° 1 suivie sur les chaînes A et B
// (s2-4), peptide C grossi (s2-6), chute et « pas encore de l'insuline » au-dessus des sous-titres, traversée du pore
// dans la zone sûre avec « ≈ 180 ms » sous le pore (s3-6), plan du gène court et sans bandeau redondant (s3-2).
const LONG = 'hook-1:zoom=1.2,focus=zinc,dy=0.06;b03:kws=2;b20:from=190;b29:kws=2;outro-1:kws=2;b38:zoom=1/1.2;b39:zoom=1.2/1.5,dy=-0.06;outro-3b:zoom=1/1.2';
// b06 : chaque paire dite pendant que le bandeau la surligne (T → A 49,5–50,5 ; C → G 51–51,9 ; A → U 56,5–57,4 s de
// piste), d'après les pauses mesurées dans les phrases enregistrées (« un A », « un G », « un U »)
const PAIRS = {
  fr: 'b06:kf=50.45@1.71+51@1.96+51.85@3.57+56.1@4.9+56.4@6.1+57.35@6.75',
  en: 'b06:kf=50.45@1.76+51@2.01+51.85@3.43+56.1@4.6+56.4@5.25+57.35@5.85',
};
const RIBO = 's1-1:from=224,to=229,zoom=0.9/1.02,dy=0.07;s1-2:from=229;s1-4:zoom=1/1.1;s1-6:kw=low';
const ORIG = 's2-1:from=383.5,dy=0.06,zoom=1.06/0.88;s2-4:zoom=0.85/0.95,focus=chainA+chainB;s2-6:zoom=1.4/1.6,focus=chainA+chainB,dx=0.18;s2-7:kw=low,zoom=1/1.12';
const NOYAU = 's3-1:from=147,zoom=0.85/0.93,dy=-0.1;s3-2:zoom=1.5/1.75,dy=-0.08,kw=off;s3-5:zoom=0.9;s3-6:zoom=0.85,dy=-0.1,kwy=0.5';
const VIDEOS = [
  { name: 'insuline-fr', lang: 'fr', shot: `${LONG};${PAIRS.fr}` },
  { name: 'insuline-en', lang: 'en', shot: `${LONG};${PAIRS.en}` },
  { name: 'short-ribosome-fr', lang: 'fr', short: 'short-ribosome', shot: RIBO },
  { name: 'short-ribosome-en', lang: 'en', short: 'short-ribosome', shot: RIBO },
  { name: 'short-origami-fr', lang: 'fr', short: 'short-origami', shot: ORIG },
  { name: 'short-origami-en', lang: 'en', short: 'short-origami', shot: ORIG },
  { name: 'short-noyau-fr', lang: 'fr', short: 'short-nucleus', shot: NOYAU },
  { name: 'short-noyau-en', lang: 'en', short: 'short-nucleus', shot: NOYAU },
];
const only = args.only ? new Set(String(args.only).split(',')) : null;

function sh(script, argv) {
  console.log(`\n$ node tools/video/${script} ${argv.join(' ')}`);
  const r = spawnSync('node', [join(ROOT, 'tools/video', script), ...argv], { stdio: 'inherit', cwd: ROOT });
  if (r.status !== 0) { console.error(`échec : ${script}`); process.exit(1); }
}

for (const v of VIDEOS) {
  if (only && !only.has(v.name)) continue;
  // shorts : coupe nette après la chute (la boucle repart), image tenue 0,3 s ; pauses courtes (0,45 s entre
  // segments, 0,5 s au changement de chapitre), voix dès 0,1 s
  const shortArgs = ['--short', v.short, '--tail', '0.3', '--pause-segment', '0.45', '--pause-chapter', '0.5', '--lead', '0.1'];
  const plan = ['--lang', v.lang, '--name', v.name, '--shot', v.shot, ...(v.short ? shortArgs : []), ...(args['no-repo'] ? ['--no-repo'] : [])];
  sh('plan.mjs', plan);
  const montage = join(ROOT, 'video/out/plan', `${v.name}.json`);
  const muted = join(ROOT, 'video/out', `${v.name}-muette.mp4`);
  if (!args['skip-render'] || !existsSync(muted)) sh('render.mjs', [montage, '--out', muted, '--jobs', String(args.jobs ?? 3)]);
  const deliver = v.short ? ['--crf', '20', '--maxrate', '11M'] : ['--crf', '19', '--maxrate', '22M'];
  const common = ['--video', muted, '--narration', join(ROOT, 'video/out/plan', `${v.name}.narration.json`), '--format', v.short ? 'tall' : 'wide', '--lang', v.lang, ...deliver];
  // longues : queue de nappe très discrète sous le carton de fin (13 s), pour ne pas finir en silence numérique
  sh('compose.mjs', [...common, ...(v.short ? [] : ['--tail-bed', '13']), '--out', join(FINAL, `${v.name}.mp4`)]);
  if (!v.short) copyFileSync(join(ROOT, 'video/out', `${v.name}.chapters.txt`), join(FINAL, `${v.name}.chapters.txt`));
  if (v.name === 'insuline-fr') {
    sh('compose.mjs', [...common, '--bed', '--out', join(FINAL, 'insuline-fr-bed.mp4'), '--srt', join(FINAL, '.bed.srt')]);
    rmSync(join(FINAL, '.bed.srt'), { force: true });
  }
  console.log(`${v.name} : ${mediaDuration(join(FINAL, `${v.name}.mp4`)).toFixed(2)} s`);
}
sh('describe.mjs', []);
