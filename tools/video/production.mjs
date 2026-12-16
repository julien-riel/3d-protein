#!/usr/bin/env node
// Production des huit vidéos (longue FR et EN, trois shorts × deux langues) : plan → rendu → assemblage, dans
// video/out/final/. Les voix doivent être prêtes (tts.mjs). Chaque étape reprend ce qui est déjà fait (segments
// rendus en cache) ; --only insuline-fr,short-ribosome-en limite la liste ; --skip-render recompose seulement.
//
//   node tools/video/production.mjs [--only noms] [--skip-render] [--plan-only] [--jobs 3] [--no-repo] [--res 1080|1440|2160]
//        [--final video/out/x]   dossier de livraison (par défaut video/out/final, ou final-2160p…)
//        [--until 70]            aperçu des 70 premières secondes (plans <nom>-70s, sans carton de fin ni description)
//
// Livraison : longues en CRF 19 plafonné à 22 Mb/s (< 2 Go), shorts en CRF 20 plafonné à 11 Mb/s (< 100 Mo, < 60 s) ;
// rendu intermédiaire en CRF 16 (video/out/segments/). Sous-titres incrustés pour les shorts seulement ; .srt pour
// toutes ; chapitres pour les longues ; variantes des longues avec nappe (--bed) : insuline-fr-bed.mp4, insuline-en-bed.mp4.
// --res 2160 (ou 1440) : même montage rendu à l'échelle 3 (ou 2), dans video/out/final-2160p/ (vidéos muettes
// video/out/<nom>-2160p-muette.mp4, segments video/out/segments/<nom>-<format>-<langue>-2160p/) ; débits de livraison
// adaptés (DELIVER). Rien de la production 1080p n'est touché, hormis les plans (video/out/plan/), identiques.
import { copyFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, mediaDuration } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const res = Number(args.res ?? 1080);
if (![1080, 1440, 2160].includes(res)) { console.error(`--res : 1080, 1440 ou 2160 (${args.res})`); process.exit(2); }
const tag = res === 1080 ? '' : `-${res}p`;
const FINAL = args.final ? resolve(String(args.final)) : join(ROOT, `video/out/final${tag}`);
// aperçu du début (--until s) : plans, segments et vidéos muettes sous un autre nom ; rien de la production n'est touché
const until = Number(args.until ?? 0) > 0 ? Number(args.until) : 0;
// livraison par résolution : CRF et plafond (Mb/s) ; YouTube recommande 8 Mb/s en 1080p30, 16 en 1440p30, 35 à 45 en
// 2160p30 (support.google.com/youtube/answer/1722171) : le plafond reste au-dessus, YouTube réencode de toute façon
const DELIVER = {
  1080: { long: ['19', '22M'], short: ['20', '11M'] },
  1440: { long: ['19', '32M'], short: ['20', '20M'] },
  2160: { long: ['19', '50M'], short: ['20', '30M'] },
}[res];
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
// Passe 4 (revues des vidéos rendues, n° 3) : voiles de changement de scène sautés (SKIP) ; accroche qui tourne et
// avance sur l'hexamère, carton-titre raccourci ; ARNt montré dès « Les ARN de transfert » (b17) ; plans fixes animés
// (b01, b04, b08, b13, b28, b38–b42 : poussée, décalage ou rotation lente, raccordés au plan suivant) ; ribosome cadré
// plus haut (b21–b27 : le bandeau ne couvre plus l'appariement) ; étiquettes Cys A6 et A11 vues de biais (b41) ;
// shorts : chute de l'origami en quatre plans, lieux nommés (RE, granule), boucle du peptide C entière avant « cette
// longue boucle » ; noyau : un texte à la fois dans l'accroche, mRNP plus grande et désignée, U tenu pendant sa phrase ;
// ribosome : départ après le changement de mention, étiquettes masquées sur la chute.
// Bandeau de séquence au bas du cadre (mode capture) : décalages qui le contournaient retirés (b21–b27 dy=0.1 ;
// s1-1 dy=0.07), le cadrage de la page laisse déjà sa bande libre ; avec eux, ARNt, chaîne et eEF2 touchaient le haut.
// Passe 5 (finition, revues n° 4) : accroche qui tourne franchement dès la première image, sans les étiquettes
// techniques (His B10, 2 Zn²⁺) ; étiquettes du plan b01 masquées tant que le titre est à l'écran ; ARN polymérase dès
// « la machinerie de copie s'y installe » (b04 → piste 40,6, b05 depuis 42) ; pore entier (b15) ; cystéines allumées
// dès « Pour l'instant, c'est un fil », PDI pendant « deux à deux » (b39) ; shorts : lieu sous la mention de temps,
// mRNP suivie dans la zone sûre et désignée tout le plan, hélice du gène plus grande, jonction des exons à l'écran sur
// « se soudent », étiquettes du ribosome masquées avant la boucle, plan large resserré.
// Ouverture v2 (revue de contenu, déc. 2026 : rétention moyenne ≈ 3,5 s sur l'ancienne ouverture) : le ribosome en
// gros plan dès la première image (zoom qui compense le recul de la caméra du chapitre), puis la chaîne qui sort du
// tunnel et le premier pont (hook-2, plans calés par langue : HOOK), la plongée vers le noyau (hook-3), la chromatine
// et la double hélice (hook-4) ; mention de temps masquée sur les plans du ribosome et du repliement.
const LONG = [
  'hook-1:zoom=2/2.3,dy=-0.08,notime=1,noseq=1', 'hook-2:notime=1,noseq=1', 'hook-3:zoom=1/1.12', 'hook-4:zoom=1.05/1',
  'b01:zoom=1/1.15,nlu=2.2', 'b05:from=42,slow=2.7', 'b15:zoom=0.88', 'b02:zoom=1.15/1', 'b03:kws=2', 'b04:zoom=1.05/1.4', 'b05:zoom=1.4/1', 'b08:zoom=1/1.3', 'b09:zoom=1.3/1',
  'b13:zoom=1.05/1.4', 'b14:zoom=1.4/1', 'b17:focus=aars', 'b18:zoom=1.55/1.4,focus=aars', 'b20:from=190',
  'b28:zoom=1/1.5,dx=0/-0.12,dy=0/-0.18', 'b29:kws=2,zoom=1.5/1,dx=-0.12/0,dy=-0.18/0',
  'b38:zoom=1/1.35,rot=0/-10', 'b39:zoom=1.35/1.7,rot=-10/-20,dy=-0.03,hl=cys,hls=1,hld=0.3', 'b40:zoom=1.7/1,rot=-20/0',
  'b41:rot=0/-20', 'b42:rot=-20/0',
  'outro-1:kws=2', 'outro-2:notime=1', 'outro-3b:zoom=1/1.2',
].join(';');
// voiles de changement de scène de la piste (images vides de 0,3 à 0,5 s, mesurées sur les vidéos de la passe 3) :
// sautés par une coupe franche (plan.mjs --skip)
const SKIP = '13.6-14.4,160.7-161.35,188.5-189.05,266.25-266.95,323.45-324.15,420.8-421.55,436.65-437.4,447.75-448.5,463.75-464.35,24.3-24.55';
// ouverture : la chaîne sort du tunnel pendant « It's called insulin. And it's assembled one amino acid at a… »,
// puis le premier pont se forme (≈ 392–395 s de piste) sur la fin de la phrase et le blanc qui suit ; hook-4 plus
// court en français (voix plus brève : vitesse de piste ≤ 1,8)
const HOOK = {
  fr: 'hook-2:seq=266.95-271.5@4.0*1.5/1.65!-0.06+391.8-395.2*1.2;hook-4:to=31.6',
  en: 'hook-2:seq=266.95-271@3.2*1.5/1.65!-0.06+391.8-395.2*1.2',
};
// b06 : chaque paire dite pendant que le bandeau la surligne (T → A 49,5–50,5 ; C → G 51–51,9 ; A → U 56,5–57,4 s de
// piste), d'après les pauses mesurées dans les phrases enregistrées (« un A », « un G », « un U ») ; outro-2 :
// plans calés sur la durée de chaque langue ; b17 : MetRS, puis un ARNt chargé sur « Les ARN de transfert… », puis
// retour à la MetRS sur « Ici, une enzyme active la méthionine »
const PAIRS = {
  fr: 'b06:kf=50.45@1.71+51@1.96+51.85@3.57+56.1@4.9+56.4@6.1+57.35@6.75;outro-2:seq=49.5-51@1.4+262-264@1.4+414-416@1.4+466.5-468.5@1.4+18-22;b17:seq=161.35-164@5.43*1.35/1.5+175.5-178.5@5.82*1.6+165-171*1.5/1.6;b04:kf=40.6@6,to=42;b39:kf=385@8.2',
  en: 'b06:kf=50.45@1.76+51@2.01+51.85@3.43+56.1@4.6+56.4@5.25+57.35@5.85;outro-2:seq=49.5-51@1.1+262-264@1.1+414-416@1.1+466.5-468.5@1.1+19-22;b17:seq=161.35-164@5.84*1.35/1.5+175.5-178.5@4.57*1.6+165-171*1.5/1.6;b04:kf=40.3@4.6,to=42;b39:kf=385@6.5',
};
const RIBO = 's1-1:from=224.3,to=229,zoom=0.9/1.02;s1-2:from=229;s1-4:zoom=1.1/1.2;s1-5:to=343.1;s1-6:from=343.1,kw=low,nolabels=1';
// ARNt-Gly au site A (≈ 229,8–231,8 s de piste) pendant « Celui-ci ne colle pas : refusé », l'ARNt-Ala sur « Celui-là, si »
const RIBO_KF = { fr: 's1-2:kf=230.3@4.8+231.8@7.5+233.2@8.4', en: 's1-2:kf=230.3@3.1+231.8@5.15+233.2@5.9' };
// lieux sous la mention de temps (en haut à droite), jamais par-dessus
const ER = 'tags=erPlace@0.32/0.215', GR = 'tags=granulePlace@0.3/0.215';
const ORIG = [`s2-1:from=383.5,dy=0.06,zoom=1.06/0.88,${ER}`, `s2-2:zoom=0.72,dy=-0.1,${ER}`, `s2-3:zoom=0.56/0.62,dy=-0.14,notime=1,${ER}`,
  `s2-4:zoom=0.85/0.95,focus=chainA+chainB,${GR}`, `s2-5:${GR}`, `s2-6:focus=chainA+chainB,iso=chainBOther,${GR}`, 's2-7:kw=low,nolabels=1,iso=chainBOther'].join(';');
// « un premier pont » / « a first bridge forms right here » pendant l'étiquette du pont B19–A20 (≈ 394–396,5 s) ;
// s2-3 : boucle du peptide C déjà compacte (≈ 413,5 s) quand commence « Mais une partie de ce fil » ;
// s2-6 : « se détache » sur le départ du peptide C (491–494,6 s), puis l'insuline seule (509,5–513,5 s) ;
// s2-7 : « Une chaîne, trois ponts, deux coupes » en plans de rappel (fil ouvert, trois ponts, coupe), puis l'insuline
const ORIG_L = {
  fr: 's2-2:kf=394.3@6.2+395.9@7.4;s2-3:kf=413.5@4.6;s2-6:seq=491-494.6@2.77*2+509.5-513.5*1.35/1;s2-7:seq=385-386@0.6*0.95!0+416-417@0.7*0.7!-0.1+479.5-480.5@0.7*1.2!0+514-518*1/1.1!0',
  en: 's2-2:kf=394.3@5.3+395.9@6.6;s2-3:kf=413.5@2.6;s2-6:seq=491-494.6@1.8*2+509.5-513.5*1.35/1;s2-7:seq=385-386@0.6*0.95!0+416-417@0.7*0.7!-0.1+479.5-480.5@0.7*1.2!0+514-518*1/1.1!0',
};
// noyau : U encadré (≈ 56,45–57,25 s de piste) tenu pendant « l'ARN met un U là où l'ADN aurait un T »
const NOYAU = 's3-1:from=147.5,to=148.8,zoom=0.95/1,dy=0.1/-0.04,notime=1,tags=cytoplasmSide@0.2/0.15+nucleusSide@0.2/0.45+mrnaPointer@0.72/0.45;s3-2:zoom=1.95/2.3,dy=-0.08,dx=0.05/-0.05,kw=off;s3-3:to=58.5;s3-5:zoom=0.9;s3-6:zoom=0.55,dy=0.05,kwy=0.6';
// s3-4 : jonction « Exon 1 | Exon 2 » (piste 102,6–104,4) à l'écran pendant « et les exons se soudent »
const NOYAU_KF = { fr: 's3-3:kf=56.45@6.2+57.25@11.2;s3-4:kf=102.6@5.2,to=104.3', en: 's3-3:kf=56.45@6.0+57.25@9.3;s3-4:kf=102.6@4.4,to=104.3' };
const VIDEOS = [
  { name: 'insuline-fr', lang: 'fr', shot: `${LONG};${HOOK.fr};${PAIRS.fr}` },
  { name: 'insuline-en', lang: 'en', shot: `${LONG};${HOOK.en};${PAIRS.en}` },
  { name: 'short-ribosome-fr', lang: 'fr', short: 'short-ribosome', shot: `${RIBO};${RIBO_KF.fr}` },
  { name: 'short-ribosome-en', lang: 'en', short: 'short-ribosome', shot: `${RIBO};${RIBO_KF.en}` },
  { name: 'short-origami-fr', lang: 'fr', short: 'short-origami', shot: `${ORIG};${ORIG_L.fr}`, pauses: ['--pause-segment', '0.25', '--pause-chapter', '0.3', '--pause-sentence', '0.15'] },
  { name: 'short-origami-en', lang: 'en', short: 'short-origami', shot: `${ORIG};${ORIG_L.en}` },
  { name: 'short-noyau-fr', lang: 'fr', short: 'short-nucleus', shot: `${NOYAU};${NOYAU_KF.fr}`, extra: ['--hook-sentence', '2', '--sub-strict'] },
  { name: 'short-noyau-en', lang: 'en', short: 'short-nucleus', shot: `${NOYAU};${NOYAU_KF.en}`, extra: ['--hook-sentence', '2', '--sub-strict'] },
];
const only = args.only ? new Set(String(args.only).split(',')) : null;

function sh(script, argv) {
  console.log(`\n$ node tools/video/${script} ${argv.join(' ')}`);
  const r = spawnSync('node', [join(ROOT, 'tools/video', script), ...argv], { stdio: 'inherit', cwd: ROOT });
  if (r.status !== 0) { console.error(`échec : ${script}`); process.exit(1); }
}

for (const v0 of VIDEOS) {
  if (only && !only.has(v0.name)) continue;
  const v = until ? { ...v0, name: `${v0.name}-${until}s` } : v0;
  // shorts : coupe nette après la chute (la boucle repart), image tenue 0,3 s ; pauses courtes (0,45 s entre
  // segments, 0,5 s au changement de chapitre), voix dès 0,1 s
  // (origami FR : pauses resserrées, la voix française étant plus longue)
  const shortArgs = ['--short', v.short, '--tail', '0.3', ...(v.pauses ?? ['--pause-segment', '0.45', '--pause-chapter', '0.5']), '--lead', '0.1'];
  // longues : carton-titre de 0,7 s (blanc de ≈ 1 s), titre tenu 1,6 s sur les premiers mots ; voix dès 0,15 s ;
  // blanc d'une demi-seconde après une question (« So who translates? »)
  const longArgs = ['--title-card', '0.7', '--title-over', '1.6', '--hook-until', '2', '--lead', '0.15', '--pause-question', '0.5'];
  const plan = ['--lang', v.lang, '--name', v.name, '--shot', v.shot, '--skip', SKIP, ...(v.short ? shortArgs : longArgs), ...(v.extra ?? []), ...(args['no-repo'] ? ['--no-repo'] : []),
    ...(until ? ['--until', String(until)] : [])];
  sh('plan.mjs', plan);
  if (args['plan-only']) continue;
  const montage = join(ROOT, 'video/out/plan', `${v.name}.json`);
  const muted = join(ROOT, 'video/out', `${v.name}${tag}-muette.mp4`);
  if (!args['skip-render'] || !existsSync(muted)) sh('render.mjs', [montage, '--out', muted, '--jobs', String(args.jobs ?? (res === 1080 ? 3 : 1)), ...(tag ? ['--res', String(res)] : [])]);
  const [crf, maxrate] = v.short ? DELIVER.short : DELIVER.long;
  const deliver = ['--crf', crf, '--maxrate', maxrate];
  const common = ['--video', muted, '--narration', join(ROOT, 'video/out/plan', `${v.name}.narration.json`), '--format', v.short ? 'tall' : 'wide', '--lang', v.lang, ...deliver,
    ...(v.extra?.includes('--sub-strict') ? ['--sub-strict'] : [])];
  // longues : queue de nappe très discrète sous le carton de fin (13 s), pour ne pas finir en silence numérique
  const tailBed = v.short || until ? [] : ['--tail-bed', '13'];
  sh('compose.mjs', [...common, ...tailBed, '--out', join(FINAL, `${v.name}.mp4`)]);
  if (!v.short) copyFileSync(join(ROOT, 'video/out', `${v.name}.chapters.txt`), join(FINAL, `${v.name}.chapters.txt`));
  // variantes avec nappe (le choix voix seule / nappe revient à l'auteur) : insuline-fr-bed.mp4, insuline-en-bed.mp4
  if (!v.short) {
    sh('compose.mjs', [...common, '--bed', ...tailBed, '--out', join(FINAL, `${v.name}-bed.mp4`), '--srt', join(FINAL, '.bed.srt')]);
    rmSync(join(FINAL, '.bed.srt'), { force: true });
  }
  console.log(`${v.name} : ${mediaDuration(join(FINAL, `${v.name}.mp4`)).toFixed(2)} s`);
}
if (!args['plan-only'] && !until) sh('describe.mjs', tag || args.final ? ['--out', FINAL] : []);
