#!/usr/bin/env node
// Production des huit vidéos (longue FR et EN, trois shorts × deux langues) : plan → rendu → assemblage, dans
// video/out/final/. Les voix doivent être prêtes (tts.mjs). Chaque étape reprend ce qui est déjà fait (segments
// rendus en cache) ; --only insuline-fr,short-ribosome-en limite la liste ; --skip-render recompose seulement.
//
//   node tools/video/production.mjs [--only noms] [--skip-render] [--plan-only] [--jobs 3] [--no-repo]
//
// Livraison : longues en CRF 19 plafonné à 22 Mb/s (< 2 Go), shorts en CRF 20 plafonné à 11 Mb/s (< 100 Mo, < 60 s) ;
// rendu intermédiaire en CRF 16 (video/out/segments/). Sous-titres incrustés pour les shorts seulement ; .srt pour
// toutes ; chapitres pour les longues ; variantes des longues avec nappe (--bed) : insuline-fr-bed.mp4, insuline-en-bed.mp4.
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
// Passe 3 (revues des vidéos rendues, n° 2) : accroche sans mention de temps, hook-1 qui avance, hook-3 en trois plans
// (un pont, proinsuline repliée, coupe PC1/3) ; cystéines mises en évidence sur le fil (b39) dès « les cystéines » ;
// MetRS recadrée (b17, b18) ; récapitulatif en quatre plans (outro-2) ; shorts : ARNt-Gly tenu au site A jusqu'à
// « refusé », « un premier pont » sur l'étiquette du pont B19–A20, boucle du peptide C entière (s2-3), départ du
// peptide C en gros plan, voisines estompées, puis insuline isolée (s2-6) ; mRNP remontée et repères
// « Cytoplasme ↑ / Noyau ↓ » dès la première image (s3-1, s3-6).
const LONG = 'hook-1:zoom=1.38/1.15,focus=zinc,dy=0.06,notime=1;hook-2:notime=1;hook-3:notime=1;b03:kws=2;b17:zoom=1.35/1.6,focus=aars;b18:zoom=1.55/1.4,focus=aars;b20:from=190;b29:kws=2;outro-1:kws=2;b38:zoom=1/1.2;b39:zoom=1.3/1.55,dy=-0.03,hl=cys,hls=2,hld=1.8;outro-2:notime=1;outro-3b:zoom=1/1.2';
// b06 : chaque paire dite pendant que le bandeau la surligne (T → A 49,5–50,5 ; C → G 51–51,9 ; A → U 56,5–57,4 s de
// piste), d'après les pauses mesurées dans les phrases enregistrées (« un A », « un G », « un U ») ; hook-3 et outro-2 :
// plans calés sur la durée de chaque langue
const PAIRS = {
  fr: 'b06:kf=50.45@1.71+51@1.96+51.85@3.57+56.1@4.9+56.4@6.1+57.35@6.75;hook-3:seq=389-392@1.5+413-418@1.5+466-470;outro-2:seq=49.5-51@1.4+262-264@1.4+414-416@1.4+466.5-468.5@1.4+18-22',
  en: 'b06:kf=50.45@1.76+51@2.01+51.85@3.43+56.1@4.6+56.4@5.25+57.35@5.85;hook-3:seq=389-392@1.4+413-418@1.4+466-470;outro-2:seq=49.5-51@1.1+262-264@1.1+414-416@1.1+466.5-468.5@1.1+19-22',
};
const RIBO = 's1-1:from=224,to=229,zoom=0.9/1.02,dy=0.07;s1-2:from=229;s1-4:zoom=1/1.1;s1-6:kw=low';
// ARNt-Gly au site A (≈ 229,8–231,8 s de piste) pendant « Celui-ci ne colle pas : refusé », l'ARNt-Ala sur « Celui-là, si »
const RIBO_KF = { fr: 's1-2:kf=230.3@4.8+231.8@7.5+233.2@8.4', en: 's1-2:kf=230.3@3.1+231.8@5.15+233.2@5.9' };
const ORIG = 's2-1:from=383.5,dy=0.06,zoom=1.06/0.88;s2-2:zoom=0.78,dy=-0.06;s2-3:zoom=0.64/0.62,dy=-0.12,notime=1;s2-4:zoom=0.85/0.95,focus=chainA+chainB;s2-6:focus=chainA+chainB,iso=chainBOther;s2-7:kw=low,zoom=1/1.12';
// « un premier pont » / « a first bridge forms right here » pendant l'étiquette du pont B19–A20 (≈ 394–396,5 s) ;
// s2-6 : « se détache » sur le départ du peptide C (491–494,6 s), puis l'insuline seule (509,5–513,5 s)
const ORIG_L = {
  fr: 's2-2:kf=394.3@6.2+395.9@7.4;s2-6:seq=491-494.6@2.77*1.5+509.5-513.5*1.35/1',
  en: 's2-2:kf=394.3@5.3+395.9@6.6;s2-6:seq=491-494.6@1.8*1.5+509.5-513.5*1.35/1',
};
const NOYAU = 's3-1:from=147,zoom=0.52/0.58,dy=0.1,tags=cytoplasmSide@0.2/0.13+nucleusSide@0.2/0.34;s3-2:zoom=1.5/1.75,dy=-0.08,kw=off;s3-5:zoom=0.9;s3-6:zoom=0.55,dy=0.05,kwy=0.6';
const VIDEOS = [
  { name: 'insuline-fr', lang: 'fr', shot: `${LONG};${PAIRS.fr}` },
  { name: 'insuline-en', lang: 'en', shot: `${LONG};${PAIRS.en}` },
  { name: 'short-ribosome-fr', lang: 'fr', short: 'short-ribosome', shot: `${RIBO};${RIBO_KF.fr}` },
  { name: 'short-ribosome-en', lang: 'en', short: 'short-ribosome', shot: `${RIBO};${RIBO_KF.en}` },
  { name: 'short-origami-fr', lang: 'fr', short: 'short-origami', shot: `${ORIG};${ORIG_L.fr}` },
  { name: 'short-origami-en', lang: 'en', short: 'short-origami', shot: `${ORIG};${ORIG_L.en}` },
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
  if (args['plan-only']) continue;
  const montage = join(ROOT, 'video/out/plan', `${v.name}.json`);
  const muted = join(ROOT, 'video/out', `${v.name}-muette.mp4`);
  if (!args['skip-render'] || !existsSync(muted)) sh('render.mjs', [montage, '--out', muted, '--jobs', String(args.jobs ?? 3)]);
  const deliver = v.short ? ['--crf', '20', '--maxrate', '11M'] : ['--crf', '19', '--maxrate', '22M'];
  const common = ['--video', muted, '--narration', join(ROOT, 'video/out/plan', `${v.name}.narration.json`), '--format', v.short ? 'tall' : 'wide', '--lang', v.lang, ...deliver];
  // longues : queue de nappe très discrète sous le carton de fin (13 s), pour ne pas finir en silence numérique
  sh('compose.mjs', [...common, ...(v.short ? [] : ['--tail-bed', '13']), '--out', join(FINAL, `${v.name}.mp4`)]);
  if (!v.short) copyFileSync(join(ROOT, 'video/out', `${v.name}.chapters.txt`), join(FINAL, `${v.name}.chapters.txt`));
  // variantes avec nappe (le choix voix seule / nappe revient à l'auteur) : insuline-fr-bed.mp4, insuline-en-bed.mp4
  if (!v.short) {
    sh('compose.mjs', [...common, '--bed', '--out', join(FINAL, `${v.name}-bed.mp4`), '--srt', join(FINAL, '.bed.srt')]);
    rmSync(join(FINAL, '.bed.srt'), { force: true });
  }
  console.log(`${v.name} : ${mediaDuration(join(FINAL, `${v.name}.mp4`)).toFixed(2)} s`);
}
if (!args['plan-only']) sh('describe.mjs', []);
