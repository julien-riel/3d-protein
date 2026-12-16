#!/usr/bin/env node
// Plan de montage : narration (segments du scénariste) + voix (index de tts.mjs) → montage pour render.mjs,
// narration horodatée pour compose.mjs, horodatages des chapitres YouTube, rapport.
//
//   node tools/video/plan.mjs --lang fr [--script video/narration.fr.json | --short short-ribosome]
//        [--format wide|tall] [--name long-fr] [--only ids | --limit n] [--voice video/out/voice/fr/index.json]
//        [--pause-sentence 0.25] [--pause-question 0.25] [--pause-segment 0.6] [--pause-chapter 1.2] [--lead 0.4]
//        [--slow 1.7] [--fast 0.6] [--max-speed 1.8] [--ramp 0.3]
//        [--burn | --no-burn] [--sub-chars 24] [--title-card 1.5] [--end 13] [--tail 0.8] [--hook-zoom 1] [--skip a-b,c-d]
//        [--shot "hook-1:zoom=2,focus=zinc;b05:hold=44.5"] [--repo https://github.com/… | --no-repo] [--site https://… | --no-site] [--dip outro-1]
//        [--hook-lift 0] [--hook-max 5] [--hook-sentence 1] [--hook-until 0] [--hook-pause 0.3] [--title-over 1]
//        [--until 70]   aperçu : seulement les segments qui commencent avant 70 s de vidéo, sans carton de fin
//
// Sorties : video/out/plan/<nom>.json (montage), <nom>.narration.json, <nom>.report.md ; video/out/<nom>.chapters.txt.
//
// Règles de temps (toutes réglables) :
//   créneau d'un segment = voix (phrases séparées de 0,25 s) + pause (0,6 s ; 1,2 s au changement de chapitre)
//   rythme propre au scénario : segment.gaps ([s, …] : blanc après chaque phrase), segment.pause (blanc après le
//   segment) ; --pause-question : blanc après une phrase qui finit par « ? » (la question porte)
//   vitesse de la piste = plage / créneau, bornée : créneau > 1,7 × plage → parcours à 1/1,7 puis gel en fin de
//   segment ; vitesse > 1,8 → plafonnée, le créneau s'allonge d'une respiration musicale (sans voix) ;
//   d'un segment au suivant (piste continue), la vitesse passe par une rampe de 0,3 s : pas de saut visible.
//   shot.hold : t → plan fixe sur l'instant t de la piste ; shot.zoom (facteur, ou [début, fin]), shot.focus (rôle
//   amené au centre de la zone libre), shot.dx, shot.dy : cadrage de capture ; shot.from, shot.to : plage de piste
//   remplacée ; shot.fz (instant de piste) et shot.fzd (s, 1 par défaut) : gel au milieu du segment (la voix
//   rattrape l'image) ; shot.kf (p@t+p@t… : instant de piste p atteint t s après le début du segment) ; mot-clé : shot.kws (n° de la phrase qui le porte), shot.kwd (retard, s), shot.kw ('low' :
//   au-dessus des sous-titres ; 'off' : masqué), shot.kwy (hauteur, fraction de l'image, centré).
//   Plans multiples sous une même voix : shot.seq (a-b@d+c-e@d+f-g : plages de piste coupées franc, durées en s,
//   le dernier morceau prend le reste). Effets de capture : shot.notime (mention de temps masquée), shot.iso
//   (rôles estompés : chainBOther ou chainBOther@0.85), shot.hl (mise en évidence : cys) à partir de la phrase
//   shot.hls (n°, 1 par défaut) + shot.hld s ; repères : shot.tags (clé@x/y+… : video.<clé>, parts de l'image).
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, cuesFrom } from './lib.mjs';
import { loadScript, spokenChunks } from './voice.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = parseArgs(process.argv.slice(2));
const lang = args.lang === 'en' ? 'en' : 'fr';
const short = args.short ?? null;
const script = resolve(args.script ?? (short ? join(ROOT, 'video/shorts.json') : join(ROOT, `video/narration.${lang}.json`)));
const format = args.format ?? (short ? 'tall' : 'wide');
const name = args.name ?? `${short ?? 'long'}-${lang}`;
const num = (k, d) => (args[k] != null && args[k] !== true ? Number(args[k]) : d);
const P = {
  sentence: num('pause-sentence', 0.25), question: num('pause-question', num('pause-sentence', 0.25)), segment: num('pause-segment', 0.6), chapter: num('pause-chapter', 1.2),
  lead: num('lead', 0.4), slow: num('slow', 1.7), fast: num('fast', 0.6), maxSpeed: num('max-speed', 1.8), ramp: num('ramp', 0.3),
};
const burn = args['no-burn'] ? false : args.burn ? true : !!short;
const subChars = num('sub-chars', burn ? (format === 'tall' ? 24 : 26) : 42);
const titleCard = num('title-card', short ? 0 : 1.5);
// carton de fin : 13 s (les éléments de fin de YouTube occupent les 5 à 20 dernières secondes)
// (--until s : aperçu du début, sans carton de fin)
const endCard = num('end', short || args.until ? 0 : 13);
const hookZoom = num('hook-zoom', 1);
const fps = num('fps', 30);
// carton de fin : adresse de la version interactive (--no-site : invitation sans adresse) et du dépôt (--no-repo : masquée)
const repo = args['no-repo'] ? null : args.repo ?? 'https://github.com/julien-riel/3d-protein';
const site = args['no-site'] ? null : args.site ?? 'https://julien-riel.github.io/3d-protein/';
// passages au noir avant ces segments (coupe adoucie) ; par défaut l'épilogue de la vidéo longue
const dips = new Set(String(args.dip ?? (short ? '' : 'outro-1')).split(',').filter(Boolean));

// cadrages donnés en ligne de commande (sans toucher au scénario) : "id:k=v,k=v;id2:…"
const shotArg = {};
for (const part of String(args.shot ?? '').split(';').filter(Boolean)) {
  const [id, kv] = part.split(':');
  // un même segment peut revenir (cadrage commun puis calage propre à la langue) : options fusionnées
  shotArg[id] = { ...shotArg[id], ...Object.fromEntries((kv ?? '').split(',').filter(Boolean).map((x) => {
    const [k, v] = x.split('=');
    // zoom=2/1.2 : resserrement qui se relâche sur la durée du segment (compense la poussée de la caméra du chapitre)
    if (['zoom', 'dx', 'dy', 'rot'].includes(k) && String(v).includes('/')) return [k, String(v).split('/').map(Number)];
    // focus=chainA+chainB : centre de plusieurs rôles ; focus=x/y/z : point fixe de la scène
    if (k === 'focus' && String(v).includes('+')) return [k, String(v).split('+')];
    if (k === 'focus' && String(v).includes('/')) return [k, String(v).split('/').map(Number)];
    return [k, Number.isFinite(Number(v)) ? Number(v) : v];
  })) };
}

const { segments: all, meta } = loadScript(script, { lang, short });
let segs = all;
if (args.only) { const ids = String(args.only).split(','); segs = ids.map((id) => all.find((s) => s.id === id)).filter(Boolean); }
if (args.limit) segs = segs.slice(0, Number(args.limit));
if (!segs.length) { console.error('aucun segment retenu'); process.exit(1); }

const voiceFile = resolve(args.voice ?? join(ROOT, 'video/out/voice', lang, 'index.json'));
if (!existsSync(voiceFile)) { console.error(`index de voix introuvable : ${voiceFile} (lancer tts.mjs)`); process.exit(1); }
const voiceDir = dirname(voiceFile);
const voice = JSON.parse(readFileSync(voiceFile, 'utf8')).segments ?? {};
const problems = [];
for (const s of segs) {
  const v = voice[s.id];
  if (!v) { problems.push(`${s.id} : pas de voix (tts.mjs --only ${s.id})`); continue; }
  const want = spokenChunks(s), have = v.chunks.map((c) => c.say);
  if (JSON.stringify(want) !== JSON.stringify(have)) problems.push(`${s.id} : voix périmée (le texte prononcé a changé ; relancer tts.mjs)`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

// blanc après la phrase k d'un segment : segment.gaps[k] s'il est donné, sinon plus long après une question
const gapAfter = (s, chunks, k) => (Array.isArray(s.gaps) && Number.isFinite(s.gaps[k]) ? s.gaps[k]
  : /\?[»"”’)\s]*$/u.test(chunks[k]?.say ?? '') ? P.question : P.sentence);
const gapsBefore = (s, chunks, n) => chunks.slice(0, n).reduce((x, c, k) => x + c.duration + gapAfter(s, chunks, k), 0);

// ——— 1. créneaux et vitesses ———
const near = (a, b) => Math.abs(a - b) < 0.05;
const rows = segs.map((s, i) => {
  const v = voice[s.id];
  const shot = { ...(s.shot ?? {}), ...(shotArg[s.id] ?? {}) };
  if (hookZoom !== 1 && /^hook/.test(s.id) && shot.zoom == null) shot.zoom = hookZoom;
  const next = segs[i + 1];
  const voiceDur = gapsBefore(s, v.chunks, v.chunks.length - 1) + v.chunks[v.chunks.length - 1].duration;
  // fin de l'ouverture : courte pause, le carton de titre suit sans silence prolongé (revue des longues, I5)
  const lastHook = /^hook/.test(s.id) && next && !/^hook/.test(next.id) && titleCard > 0;
  // segment.pause : blanc voulu par le scénario (rythme de l'ouverture), à la place des règles
  const pause = !next ? 0 : Number.isFinite(s.pause) ? s.pause : lastHook ? num('hook-pause', 0.3) : next.chapter !== s.chapter ? P.chapter : P.segment;
  const lead = i === 0 ? P.lead : 0;
  const D = lead + voiceDur + pause;
  const fixed = Number.isFinite(shot.hold);
  const from = fixed ? shot.hold : shot.from ?? s.from, to = fixed ? shot.hold : shot.to ?? s.to;
  const R = to - from;
  let move = D, freeze = 0, breath = 0, status = 'normal';
  if (R <= 0) status = 'fixe';
  // shot.slow : ralenti maximal propre au plan (piste lente plutôt qu'une image gelée)
  else if (D > (shot.slow ?? P.slow) * R) { move = (shot.slow ?? P.slow) * R; freeze = D - move; status = 'gel'; }
  else if (R / D > P.maxSpeed) { move = R / P.maxSpeed; breath = move - D; status = 'respiration'; }
  else if (D < P.fast * R) status = 'accéléré';
  return { s, v, shot, lead, voiceDur, pause, D, from, to, R, move, freeze, breath, status, cruise: R > 0 ? R / move : 0 };
});
// --until s : aperçu, on garde les segments qui commencent avant s (carton de titre compris)
if (num('until', 0) > 0) {
  const hooks = rows.filter((r) => /^hook/.test(r.s.id)).length;
  let acc = 0, n = 0;
  for (const [i, r] of rows.entries()) {
    if (titleCard > 0 && hooks && i === hooks) acc += titleCard;
    if (acc >= num('until', 0)) break;
    n = i + 1;
    acc += r.D + r.breath;
  }
  rows.splice(Math.max(1, n));
}
// vitesses aux raccords : moyenne des deux vitesses de croisière si la piste continue, 0 après un gel ou vers un
// plan fixe, sinon (coupe) la vitesse propre du segment
rows.forEach((r, i) => {
  const p = rows[i - 1], n = rows[i + 1];
  r.vIn = !p || !near(p.to, r.from) ? r.cruise : p.freeze > 0 || p.R <= 0 ? 0 : (p.cruise + r.cruise) / 2;
  r.vOut = r.freeze > 0 ? 0 : !n || !near(r.to, n.from) ? r.cruise : n.R <= 0 ? 0 : (r.cruise + n.cruise) / 2;
  // rampe impossible sur une plage trop courte : vitesse constante
  const ramp = Math.min(P.ramp, r.move / 2);
  const vm = r.move > ramp ? (r.R - (ramp * (r.vIn + r.vOut)) / 2) / (r.move - ramp) : 0;
  if (r.R > 0 && !(vm > 0)) { r.vIn = r.vOut = r.cruise; }
});

// ——— 2. temps de la vidéo ———
const montageSegs = [], narration = [], overlays = [], chapters = [];
let t = 0;
const coldOpen = rows.filter((r) => /^hook/.test(r.s.id)).length;
rows.forEach((r, i) => {
  // carton de titre après l'ouverture (segments hook-*) : plan fixe sur le début du segment suivant
  if (titleCard > 0 && coldOpen && i === coldOpen) {
    montageSegs.push({ id: 'title', from: r.from, to: r.from, duration: titleCard, ease: 'linear' });
    // le carton reste un instant sur les premiers mots du segment suivant (pas de long silence)
    overlays.push({ type: 'hook', start: t, end: t + titleCard + num('title-over', 1), fadeIn: 0.4, fadeOut: 0.5 });
    t += titleCard;
  }
  r.start = t;
  if (dips.has(r.s.id) && i > 0) overlays.push({ type: 'black', start: +(t - 0.45).toFixed(3), end: +(t + 0.45).toFixed(3), fadeIn: 0.45, fadeOut: 0.45 });
  const seg = { id: r.s.id, from: r.from, to: r.to, duration: r.R > 0 ? r.move : r.D + r.breath, ease: r.R > 0 ? 'profile' : 'linear' };
  if (r.R > 0) Object.assign(seg, { vIn: +r.vIn.toFixed(4), vOut: +r.vOut.toFixed(4), ramp: P.ramp });
  if (r.freeze > 0) seg.hold = +r.freeze.toFixed(3);
  for (const k of ['zoom', 'focus', 'dx', 'dy', 'rot']) if (r.shot[k] != null) seg[k] = r.shot[k];
  // effets de capture (capture.js, fx)
  if (r.shot.notime) seg.notime = true;
  // noseq=1 : bandeau de séquence masqué (accroche : on montre, on n'explique pas encore)
  if (r.shot.noseq) seg.noseq = true;
  // nolabels=1 : étiquettes de la scène masquées ; nlu=s : masquées les s premières secondes du segment
  if (r.shot.nolabels) seg.nolabels = true;
  if (r.shot.lin) seg.lin = true;
  else if (Number(r.shot.nlu) > 0) seg.nolabels = Number(r.shot.nlu);
  if (r.shot.iso) { const [roles, a] = String(r.shot.iso).split('@'); seg.iso = { roles: roles.split('+'), ...(a ? { amount: Number(a) } : {}) }; }
  if (r.shot.hl) {
    const n = Math.max(1, Math.min(r.v.chunks.length, r.shot.hls ?? 1));
    const at = t + r.lead + gapsBefore(r.s, r.v.chunks, n - 1) + (r.shot.hld ?? 0);
    seg.hl = { what: String(r.shot.hl), from: +at.toFixed(3) };
  }
  // repères fixes (clés video.*) pendant tout le segment
  for (const tg of String(r.shot.tags ?? '').split('+').filter(Boolean)) {
    // clé@x/y[/durée] : durée en s depuis le début du segment (par défaut, tout le segment)
    const [key, pos] = tg.split('@'), [x, y, d] = (pos ?? '0.5/0.5').split('/').map(Number);
    const end = t + Math.min(r.D + r.breath, d > 0 ? d : Infinity);
    // même repère au même endroit sur le segment précédent : prolongé (pas de clignotement à la coupe)
    const prev = overlays.find((o) => o.small && o.key === `video.${key}` && o.x === x && o.y === y && Math.abs(o.end - t) < 0.05);
    if (prev) prev.end = +end.toFixed(3);
    else overlays.push({ type: 'keyword', small: true, key: `video.${key}`, x, y, start: +t.toFixed(3), end: +end.toFixed(3), fadeIn: i === 0 ? 0 : 0.4, fadeOut: 0.4 });
  }
  const FX = ['zoom', 'focus', 'dx', 'dy', 'rot', 'notime', 'noseq', 'nolabels', 'iso', 'hl', 'lin'];
  const fz = r.shot.fz, fzd = r.shot.fzd ?? 1;
  // points de calage (kf=50.45@1.71+51@1.96…) : l'instant de piste p est atteint t s après le début du segment ;
  // morceaux à vitesse propre, raccordés par la moyenne des vitesses voisines (pas de saut visible)
  const kf = typeof r.shot.kf === 'string' ? r.shot.kf.split('+').map((x) => x.split('@').map(Number)) : null;
  // plans multiples (seq=389-392@1.5+413-418@1.5+466-470) : coupes franches, chaque morceau à vitesse constante
  // un morceau peut porter son propre zoom (*) et son décalage vertical (!) : 491-494.6@2.8*1.5, 509.5-513.5*1.3/1,
  // 416-417@0.7*0.62!-0.12
  const seq = typeof r.shot.seq === 'string' ? r.shot.seq.split('+').map((x) => {
    const [main, dyS] = x.split('!'), [body, z] = main.split('*'), [rg, d] = body.split('@'), [a, b] = rg.split('-').map(Number);
    return { a, b: Number.isFinite(b) ? b : a, d: d != null ? Number(d) : null, ...(z ? { zoom: z.includes('/') ? z.split('/').map(Number) : Number(z) } : {}),
      ...(dyS != null ? { dy: Number(dyS) } : {}) };
  }) : null;
  if (seq) {
    const slot = r.D + r.breath, fixedD = seq.reduce((x, p) => x + (p.d ?? 0), 0), free = seq.filter((p) => p.d == null).length;
    const common = Object.fromEntries(FX.filter((k) => seg[k] != null).map((k) => [k, seg[k]]));
    if (!(slot - fixedD > 0.3) && free) problems.push(`${r.s.id} : plans multiples plus longs que le créneau`);
    seq.forEach((p, k) => {
      const d = p.d ?? Math.max(0.3, (slot - fixedD) / Math.max(1, free)), v = d > 0 ? (p.b - p.a) / d : 0;
      montageSegs.push({ id: k ? `${r.s.id}~${k + 1}` : r.s.id, from: p.a, to: p.b, duration: +d.toFixed(4),
        ...(p.b !== p.a ? { ease: 'profile', vIn: +v.toFixed(4), vOut: +v.toFixed(4), ramp: 0 } : { ease: 'linear' }), ...common, ...(p.zoom != null ? { zoom: p.zoom } : {}), ...(p.dy != null ? { dy: p.dy } : {}) });
    });
  } else if (kf && r.R > 0 && kf.every(([p, q]) => p > r.from && p < r.to && q > 0 && q < r.move)) {
    const pts = [[r.from, 0], ...kf, [r.to, r.move]];
    const v = pts.slice(1).map(([p, q], k) => (p - pts[k][0]) / (q - pts[k][1]));
    const common = Object.fromEntries(FX.filter((k) => seg[k] != null).map((k) => [k, seg[k]]));
    const drift = ['zoom', 'dx', 'dy', 'rot'].some((k) => Array.isArray(seg[k]));
    for (let k = 0; k + 1 < pts.length; k++) {
      const last = k + 2 === pts.length;
      // dérive (zoom a/b…) répartie sur les morceaux par leur part du temps
      if (drift) common.pq = [+(pts[k][1] / r.move).toFixed(4), +(pts[k + 1][1] / r.move).toFixed(4)];
      montageSegs.push({ id: k ? `${r.s.id}~${k + 1}` : r.s.id, from: pts[k][0], to: pts[k + 1][0], duration: +(pts[k + 1][1] - pts[k][1]).toFixed(4), ease: 'profile',
        vIn: +(k ? (v[k - 1] + v[k]) / 2 : r.vIn).toFixed(4), vOut: +(last ? (r.freeze > 0 ? 0 : r.vOut) : (v[k] + v[k + 1]) / 2).toFixed(4),
        ramp: Math.min(P.ramp, (pts[k + 1][1] - pts[k][1]) / 3), ...(last && r.freeze > 0 ? { hold: seg.hold } : {}), ...common });
    }
  } else if (kf) { problems.push(`${r.s.id} : points de calage hors du segment, ignorés`); montageSegs.push(seg); }
  else if (Number.isFinite(fz) && r.R > 0 && fz > r.from && fz < r.to && r.move > fzd + 0.6) {
    // gel au milieu : avant (jusqu'à fz, arrêt en douceur), plan fixe, après (départ en douceur) ; durée inchangée
    const m = r.move - fzd, dA = (m * (fz - r.from)) / r.R;
    const common = Object.fromEntries(FX.filter((k) => seg[k] != null).map((k) => [k, seg[k]]));
    montageSegs.push({ ...seg, to: fz, duration: +dA.toFixed(4), vOut: 0, hold: undefined, ...common });
    montageSegs.push({ id: `${r.s.id}~gel`, from: fz, to: fz, duration: fzd, ease: 'linear', ...common });
    montageSegs.push({ ...seg, id: `${r.s.id}~2`, from: fz, duration: +(m - dA).toFixed(4), vIn: 0, ...common });
    montageSegs[montageSegs.length - 3].hold = undefined;
  } else montageSegs.push(seg);
  // phrases de la voix
  let v = t + r.lead;
  r.sentences = r.v.chunks.map((c, k) => {
    const it = { id: r.s.id, file: resolve(voiceDir, c.file), start: +v.toFixed(3), end: +(v + c.duration).toFixed(3), text: c.text };
    v += c.duration + gapAfter(r.s, r.v.chunks, k);
    narration.push(it);
    return it;
  });
  r.voiceStart = t + r.lead;
  if (r.s.chapterTitle) {
    chapters.push({ t: i === 0 ? 0 : t, title: r.s.chapterTitle });
    // ouverture (hook-*) : chapitre YouTube seulement, pas de titre à l'écran (ce n'est pas le chapitre de la visite)
    // épilogue (« Épilogue : le cycle recommence ») : carton sans numéro, titre sans le préfixe
    const ep = String(r.s.chapterTitle).match(/^(?:Épilogue|Epilogue)\s*:\s*(.+)$/u);
    const title = ep ? ep[1].charAt(0).toUpperCase() + ep[1].slice(1) : r.s.chapterTitle;
    // premier chapitre après le carton de titre : son titre attend que le carton se soit effacé
    const c0 = titleCard > 0 && coldOpen && i === coldOpen ? r.voiceStart + num('title-over', 1) : r.voiceStart;
    if (!/^hook/.test(r.s.id)) overlays.push({ type: 'chapter', chapter: r.s.chapter, text: title, ...(ep ? { epilogue: true } : {}), start: +c0.toFixed(3), end: +(c0 + 3).toFixed(3) });
  }
  t += r.D + r.breath;
  r.end = t;
});
const voiceEnd = t;
// sans carton de fin : l'image continue un instant après le dernier mot (plan fixe sur la fin de la plage)
const tail = num('tail', endCard > 0 ? 0 : 0.8);
if (tail > 0) {
  const last = rows[rows.length - 1];
  // même cadrage et mêmes effets que la fin du dernier plan (étiquettes masquées, zoom final) : pas de saut
  const ls = montageSegs[montageSegs.length - 1], endOf = (x) => (Array.isArray(x) ? x[1] : x);
  const keep = Object.fromEntries(['zoom', 'focus', 'dx', 'dy', 'rot', 'notime', 'noseq', 'iso', 'hl'].filter((k) => ls?.[k] != null).map((k) => [k, endOf(ls[k])]));
  if (ls?.nolabels) keep.nolabels = true;
  montageSegs.push({ id: 'tail', from: last.to, to: last.to, duration: tail, ease: 'linear', ...keep });
  t += tail;
}
if (endCard > 0) {
  const last = rows[rows.length - 1];
  montageSegs.push({ id: 'end', from: last.to, to: last.to, duration: endCard, ease: 'linear' });
  // fondu au noir, puis carton (le décor et ses étiquettes ne transparaissent plus sous les adresses)
  overlays.push({ type: 'black', start: t, end: t + endCard, fadeIn: 0.6, fadeOut: 0 });
  overlays.push({ type: 'end', side: format === 'wide' ? 'left' : undefined, start: t + 0.2, end: t + endCard, fadeOut: 0, ...(site ? { url: site } : { invite: true }), ...(repo ? { repo } : {}) });
  t += endCard;
}
const total = t;

// mots-clés : pendant la phrase qui les contient (sinon la première) ; accroche du short dès la première image
const norm = (x) => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function sentenceOf(r, kw) {
  const k = norm(kw).split(' ').filter(Boolean);
  let best = r.sentences[0], score = -1;
  for (const it of r.sentences) {
    const w = new Set(norm(it.text).split(' '));
    const sc = k.filter((x) => w.has(x)).length;
    if (sc > score) { score = sc; best = it; }
  }
  return best;
}
// accroche : celle du short, sinon le mot-clé du premier segment (vidéo longue) ; en très gros, centrée juste
// au-dessus des sous-titres (revue éditoriale 2, R6 et R10), dès la première image, le temps de la première phrase
const hookText = meta.hookOnScreen ?? meta.hook ?? rows[0].s.onScreen ?? null;
const hookLift = num('hook-lift', 0);
rows.forEach((r, i) => {
  const kw = r.s.onScreen;
  if (i === 0 && hookText) {
    // --hook-sentence n : l'accroche n'apparaît qu'avec la phrase n (avant, le sous-titre seul : un texte à la fois)
    const hs = Math.min(r.sentences.length, Math.max(1, num('hook-sentence', 1))) - 1;
    const start = hs ? Math.max(0, r.sentences[hs].start - 0.1) : 0;
    // --hook-until n : tenue jusqu'à la fin de la phrase n (l'accroche accompagne la phrase qui la nuance)
    const hu = Math.min(r.sentences.length, num('hook-until', 0)) - 1;
    const end = hs ? r.sentences[hs].end + 0.4 : hu >= 0 ? r.sentences[hu].end + 0.2 : Math.min(num('hook-max', 5), Math.max(2.5, r.sentences[0].end + 0.4));
    overlays.push({ type: 'keyword', big: true, pos: 'low', lift: hookLift, text: hookText, start: +start.toFixed(3), end: +end.toFixed(3), fadeIn: hs ? 0.25 : 0, fadeOut: 0.35 });
    if (!kw || norm(kw) === norm(hookText)) return;
  }
  if (!kw || r.shot.kw === 'off') return;
  const k = Number.isFinite(r.shot.kws) ? Math.min(r.sentences.length, Math.max(1, r.shot.kws)) - 1 : r.sentences.indexOf(sentenceOf(r, kw));
  const it = r.sentences[k], nextIt = r.sentences[k + 1];
  const start = (i === 0 ? 0 : Math.max(r.start, it.start - 0.1)) + (r.shot.kwd ?? 0);
  // jusqu'à la fin de sa phrase (+ 0,6 s, 2,2 s au moins), sans déborder sur la phrase suivante
  const end = Math.min(r.end, nextIt ? Math.max(nextIt.start, start + 2.2) : Infinity, Math.max(it.end + 0.6, start + 2.2));
  const place = r.shot.kw === 'low' ? { pos: 'low', lift: 0 } : Number.isFinite(r.shot.kwy) ? { x: 0.5, y: r.shot.kwy } : {};
  overlays.push({ type: 'keyword', text: kw, ...place, start: +start.toFixed(3), end: +end.toFixed(3), fadeIn: i === 0 ? 0.15 : 0.35 });
});

// sous-titres incrustés (shorts) : blocs de deux lignes courtes, depuis `text`, à l'instant de chaque phrase
if (burn) {
  for (const c of cuesFrom(narration, { max: subChars, lang, strict: !!args['sub-strict'] })) {
    overlays.push({ type: 'subtitle', text: c.text, start: +c.start.toFixed(3), end: +Math.min(c.end, voiceEnd).toFixed(3), fadeIn: 0.06, fadeOut: 0.06 });
  }
}
overlays.sort((a, b) => a.start - b.start);

// ——— 3. sorties ———
const planDir = join(ROOT, 'video/out/plan');
mkdirSync(planDir, { recursive: true });
// plages de piste à sauter (--skip a-b,c-d) : voiles de changement de scène, où l'image n'a plus que le fond. Un
// segment qui en contient une est coupé franc de part et d'autre (durée totale inchangée) ; un segment qui y entre ou
// en sort s'arrête avant ou commence après.
const SKIPS = String(args.skip ?? '').split(',').filter(Boolean).map((x) => x.split('-').map(Number));
const part = (x, k0, k1) => (Array.isArray(x) ? [x[0] + (x[1] - x[0]) * k0, x[0] + (x[1] - x[0]) * k1] : x);
for (const [a, b] of SKIPS) {
  for (let i = 0; i < montageSegs.length; i++) {
    const p = montageSegs[i];
    if (!(p.to > p.from) || p.to <= a || p.from >= b || (p.from >= a && p.to <= b)) continue;
    if (p.from < a && p.to > b) {
      const R = a - p.from + (p.to - b), dur = p.duration, dA = (dur * (a - p.from)) / R, v = R / dur, tot = dur + (p.hold ?? 0), k = dA / tot;
      const A = { ...p, to: a, duration: +dA.toFixed(4), hold: undefined, ...(p.ease === 'profile' ? { vOut: +v.toFixed(4), ramp: Math.min(p.ramp ?? 0.3, dA / 3) } : {}) };
      const B = { ...p, id: `${p.id}~saut`, from: b, duration: +(dur - dA).toFixed(4), ...(p.ease === 'profile' ? { vIn: +v.toFixed(4), ramp: Math.min(p.ramp ?? 0.3, (dur - dA) / 3) } : {}) };
      for (const key of ['zoom', 'dx', 'dy', 'rot']) { if (Array.isArray(p[key])) { A[key] = part(p[key], 0, k); B[key] = part(p[key], k, 1); } }
      montageSegs.splice(i, 1, A, B);
      i++;
    } else if (p.from < a) p.to = a;
    else p.from = b;
  }
}

const montage = { format, lang, fps, repo, site, mode: { burn }, source: { script, short, voice: voiceFile }, segments: montageSegs, overlays };
writeFileSync(join(planDir, `${name}.json`), `${JSON.stringify(montage, null, 1)}\n`);
writeFileSync(join(planDir, `${name}.narration.json`), `${JSON.stringify(narration, null, 1)}\n`);

// chapitres YouTube : le premier à 0:00 ; au moins 10 s chacun (les plus courts sont fusionnés au précédent)
const mmss = (s) => { const k = Math.floor(s); const h = Math.floor(k / 3600), m = Math.floor(k / 60) % 60, x = k % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
if (!chapters.length || chapters[0].t > 0) chapters.unshift({ t: 0, title: 'Introduction' });
const yt = [];
for (const c of chapters) {
  const prev = yt[yt.length - 1];
  if (prev && c.t - prev.t < 10) { problems.push(`chapitre « ${prev.title} » : moins de 10 s, fusionné avec « ${c.title} »`); prev.title = `${prev.title} · ${c.title}`; continue; }
  yt.push({ ...c });
}
const chaptersFile = join(ROOT, 'video/out', `${name}.chapters.txt`);
writeFileSync(chaptersFile, `${yt.map((c) => `${mmss(c.t)} ${c.title}`).join('\n')}\n`);
if (yt.length < 3) problems.push(`${yt.length} chapitre(s) : YouTube en demande au moins 3 pour les afficher`);

// rapport
const f2 = (x) => x.toFixed(2);
const L = [`# Plan ${name}`, '',
  `Scénario : ${script.replace(`${ROOT}/`, '')}${short ? ` (${short})` : ''} ; voix : ${voiceFile.replace(`${ROOT}/`, '')} ; format ${format}, ${lang} ; sous-titres ${burn ? `incrustés (${subChars} caractères par ligne)` : 'en .srt seul'}.`, '',
  `Durée totale : **${mmss(total)}** (${f2(total)} s), dont voix ${f2(rows.reduce((n, r) => n + r.voiceDur, 0))} s, pauses ${f2(rows.reduce((n, r) => n + r.pause + r.lead, 0))} s, respirations ${f2(rows.reduce((n, r) => n + r.breath, 0))} s${titleCard && coldOpen ? `, carton de titre ${f2(titleCard)} s` : ''}${endCard ? `, carton de fin ${f2(endCard)} s` : ''}.`, '',
  `Pauses ${P.sentence} (question ${P.question}) / ${P.segment} / ${P.chapter} s ; vitesse bornée à [1/${P.slow} ; ${P.maxSpeed}] ; rampes ${P.ramp} s.`, '',
  '| segment | début | voix (s) | plage piste (s) | vitesse | entrée → sortie | état |', '|---|---:|---:|---:|---:|---|---|'];
for (const r of rows) {
  const st = r.status === 'gel' ? `gel ${f2(r.freeze)} s` : r.status === 'respiration' ? `respiration ${f2(r.breath)} s` : r.status;
  L.push(`| ${r.s.id} | ${mmss(r.start)} (${f2(r.start)}) | ${f2(r.voiceDur)} | ${f2(r.from)} → ${f2(r.to)} (${f2(r.R)}) | ×${f2(r.cruise)} | ${f2(r.vIn)} → ${f2(r.vOut)} | ${st}${r.shot.zoom ? ` ; zoom ${r.shot.zoom}${r.shot.focus ? ` sur ${r.shot.focus}` : ''}` : ''} |`);
}
const count = (k) => rows.filter((r) => r.status === k).map((r) => r.s.id);
L.push('', `Gelés : ${count('gel').join(', ') || '—'}. Accélérés : ${[...count('accéléré'), ...count('respiration')].join(', ') || '—'} (dont plafonnés, avec respiration : ${count('respiration').join(', ') || '—'}). Plans fixes : ${count('fixe').join(', ') || '—'}.`);
L.push('', '## Chapitres YouTube', '', '```', ...yt.map((c) => `${mmss(c.t)} ${c.title}`), '```');
if (problems.length) L.push('', '## À noter', '', ...problems.map((p) => `- ${p}`));
writeFileSync(join(planDir, `${name}.report.md`), `${L.join('\n')}\n`);

console.log(`plan ${name} : ${rows.length} segments, ${mmss(total)} (${f2(total)} s) ; gelés ${count('gel').length}, accélérés ${count('accéléré').length + count('respiration').length}`);
console.log(`montage   video/out/plan/${name}.json\nnarration video/out/plan/${name}.narration.json\nrapport   video/out/plan/${name}.report.md\nchapitres video/out/${name}.chapters.txt`);
for (const p of problems) console.warn(`! ${p}`);
