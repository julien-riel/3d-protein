// Chapitre 7 — Adressage au RE. Raccord sans voile avec le chapitre 6 : ARNm, ribosome 80S, ARNt du site P et chaîne
// naissante (peptide signal sorti du tunnel au codon 59) sont repris à l'identique. La SRP reconnaît le peptide signal
// (SRP54), son domaine Alu atteint le site des facteurs d'élongation (pause) ; le complexe est conduit au récepteur
// de la SRP sur la membrane du RE (GTP) ; le ribosome passe sur le translocon Sec61 ; le peptide signal s'insère en
// boucle et ouvre la porte latérale ; l'élongation reprend et la chaîne entre dans la lumière du RE par le canal.
// docs/SCIENCE.md §3 étape 6, §7.1 n° 35 et 36. Scène et état partagés avec le chapitre 8 : er-scene.js.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { trackPose, CAMERA_MIN_MOVE } from '../core/math.js';
import { fact } from '../data/facts.js';
import { prepareFactorGeometry, prepareRibosomeGeometry, prepareErMembraneGeometry, SCENE_UNITS_PER_NM } from '../molecules/index.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';
import { elongationClosingShot } from './06-elongation.js';
import { RIBO_VIEW } from './translation-scene.js';
import {
  DUR7, S7, erState, buildErScene, buildErSceneSteps, disposeErScene, poseEr, L, W, N, G, EXIT, MEMBRANE_VIEW, chP, POINTS,
  CYCLES, SIGNAL, SIGNAL_OUT_CODON, OPEN_CODONS, RESUME_CODONS, RATE, codon, APPROACH, HOVER_SR, SIGNAL_REGIONS,
  setLoopProfile,
} from './er-scene.js';
import { registerErPicking, erDecor, erLabels, erBand } from './er-chapter.js';

const DURATION = DUR7;
const S = S7;
const BEATS = Object.values(S);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

let b = null;
let pre = null;

// ── Plans ─────────────────────────────────────────────────────────────────────────────────────────────────────
const VIEW = MEMBRANE_VIEW.toArray();
// transfert : vue tournée autour de la normale de la membrane, la SRP (qui repart) n'est plus devant Sec61, sujet de
// l'étape (revue C5 passe 3)
const TRANSFER_VIEW = MEMBRANE_VIEW.clone().applyAxisAngle(N, THREE.MathUtils.degToRad(45)).toArray();
// sortie du tunnel et peptide signal (vue de l'avant, d'en haut : celle de la fin du chapitre 6, tournée vers la membrane)
const SIGNAL_VIEW = v3(-0.1, 0.75, 0.66).normalize().toArray();
const signalPts = () => [EXIT, EXIT.clone().addScaledVector(N, 1.6), EXIT.clone().addScaledVector(N, 0.7).addScaledVector(G, 1.0), EXIT.clone().addScaledVector(N, 0.7).addScaledVector(G, -1.0), POINTS.srpM, W(L.ptc)];
// (le domaine Alu, avant de se poser, est soulevé : sa position soulevée est cadrée aussi)
const srpPts = () => [...signalPts(), POINTS.srpNg, POINTS.alu, POINTS.aluLifted, POINTS.srpMidLifted, POINTS.factorSite, W(L.anticodon.A)];
// membrane arrimée (centre de Sec61), récepteur, ribosome
// (la membrane approchée de APPROACH : elle est dans le plan dès le début de l'étape)
const dockPts = () => [chP(-3.0, 0, -0.45, APPROACH + HOVER_SR), chP(3.0, 0, -0.45, APPROACH + HOVER_SR), chP(-3.0, 0, -0.45, HOVER_SR), chP(3.0, 0, -0.45, HOVER_SR),
  POINTS.srBase.clone().addScaledVector(N, HOVER_SR), W(L.anticodon.A), POINTS.srpM, POINTS.alu];
// (écran étroit : la membrane cadrée à sa place d'arrimage seulement, elle entre dans le plan en approchant ; à
// distance d'approche, le plan ne tenait pas dans la zone libre ; la SRP entière, bas du domaine Alu compris)
const dockNarrowPts = () => [chP(-1.2, 0, -0.45, HOVER_SR), chP(1.2, 0, -0.45, HOVER_SR), chP(0, 0, 1.0, HOVER_SR),
  POINTS.srBase.clone().addScaledVector(N, HOVER_SR), W(L.anticodon.A), POINTS.srpM, POINTS.srpNg, POINTS.alu, POINTS.alu.clone().addScaledVector(N, -0.6)];
const channelPts = () => [chP(-1.6, 0, -1.1), chP(2.0, 0, -0.9), chP(0, 0, 1.8), chP(-1.4, 0, 1.4), chP(0, 0, -1.6)];
const lumenPts = () => [chP(-2.0, 0, -1.2), chP(2.2, 0, -1.0), chP(-1.8, 0, 2.6), chP(1.0, 0, 2.8), chP(0, 0, -1.6)];

/** Plan de fin du chapitre (la chaîne entre dans la lumière), pour le raccord du chapitre 8. */
export function erTargetingClosingShot(ctx) {
  const F = narrowOf(ctx) ? 0.85 : 1;
  const k = ctx.camera.fitShot(lumenPts(), MEMBRANE_VIEW.clone(), { minDist: fogSafeDist(ctx, 'cytoplasm', 5 * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin: 0.08 });
  return { target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
}

function buildShots(ctx) {
  setLoopProfile(narrowOf(ctx)); // (boucle de la lumière : profil selon l'écran, avant les points cadrés)
  const F = narrowOf(ctx) ? 0.85 : 1;
  const fk = (at, pts, dir, minDist, margin = 0.06) => {
    const k = ctx.camera.fitShot(pts, v3(...dir).normalize(), { minDist: fogSafeDist(ctx, 'cytoplasm', minDist * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const closing = { at: 0, ...elongationClosingShot(ctx) };
  const shots = [
    closing,
    // (avec l'ARNt du site P et les bases lues : au-dessus de l'encadré d'échelle et de la barre de lecture ; revue C5)
    // (grand écran seulement : sur écran étroit, le plan suivant, celui de la SRP, sortait du cadre)
    fk(0.6, narrowOf(ctx) ? signalPts() : [...signalPts(), W(L.anticodon.P), W(L.anticodon.E), W(L.anticodon.A)], SIGNAL_VIEW, 5.5, 0.1),
    // la SRP entière dès son arrivée (elle s'étend de la sortie du tunnel au site des facteurs)
    // (écran étroit : mouvement amorcé 2,4 s avant l'étape ; parti à − 0,3 s, il laissait la SRP sortir du cadre de
    // 14–20 % par la droite jusqu'à 279,3 s ; revue D5 passe 3)
    fk(S.srp - (narrowOf(ctx) ? 2.4 : 0.3), srpPts(), VIEW, 7, 0.08),
    // (mouvement amorcé avant l'étape : membrane et récepteur dans le cadre quand le texte les annonce ; revue C5)
    // (écran étroit : la SRP entière, bas du domaine Alu compris, au-dessus du panneau)
    fk(S.target - (narrowOf(ctx) ? 0.8 : 2.4), narrowOf(ctx) ? dockNarrowPts() : dockPts(), VIEW, 9, narrowOf(ctx) ? 0.08 : 0.06),
    // (amorcé plus tôt : Sec61 assez grand dès le début de l'étape ; revue C5 passe 3 ; 1 → 2,4 s, Sec61 n'occupait
    // que 18 % de la hauteur à 296,6 s, D4)
    fk(S.transfer - (narrowOf(ctx) ? 0 : 2.4), [...channelPts(), POINTS.srBase, POINTS.srpM, POINTS.srpNg], TRANSFER_VIEW, 6, 0.08),
    // (après le départ de la SRP, nommé dans le plan du transfert)
    fk(S.open + 1.2, channelPts(), VIEW, 4.2, 0.1),
    { at: S.resume, ...erTargetingClosingShot(ctx) },
  ];
  // (mouvement réduit : un plan fixe par étape ; la SRP entière dès son arrivée)
  const reducedShots = [shots[1], shots[2], shots[2], shots[3], shots[4], shots[5], shots[6]];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { shots, views, reducedShots };
}

/** Point net de l'instant s : la sortie du tunnel (peptide signal), la SRP, puis le canal. */
function focusPoint(s, out) {
  out.copy(EXIT).addScaledVector(N, 0.5);
  out.lerp(POINTS.srpM.clone().lerp(POINTS.alu, 0.5), 0.6 * sm((s - S.pause + 0.2) / CAMERA_MIN_MOVE) * (1 - sm((s - S.target) / CAMERA_MIN_MOVE)));
  out.lerp(chP(0, 0, -0.6), sm((s - S.target) / CAMERA_MIN_MOVE) * (1 - sm((s - S.open) / CAMERA_MIN_MOVE)) * 0.6);
  out.lerp(chP(0.2, 0, 0.1), sm((s - S.open) / CAMERA_MIN_MOVE));
  out.lerp(chP(-0.4, 0, 0.9), sm((s - S.resume) / CAMERA_MIN_MOVE) * 0.6);
  return out;
}
// (peptide signal et SRP54 : zone nette resserrée après le raccord, progressivement ; un peu moins à la pause,
// où le domaine Alu, à l'autre bout de la SRP, doit rester lisible ; revue C5)
const tight = (s) => sm(s / 2.5) * (0.4 - 0.2 * sm((s - S.pause) / CAMERA_MIN_MOVE)) * (1 - sm((s - S.target) / CAMERA_MIN_MOVE));
const focusRange = (s) => 1.0 - tight(s) + 0.6 * sm((s - S.target) / CAMERA_MIN_MOVE) * (1 - sm((s - S.transfer) / CAMERA_MIN_MOVE));

// sujet de chaque étape : le premier rôle est le rôle principal (l'acteur que le texte annonce)
const SUBJECT = {
  signal: ['chainB', 'ribosome60S'], srp: ['srp', 'chainB'], pause: ['srp', 'ribosome60S'],
  target: ['srp', 'erMembrane', 'ribosome60S'], transfer: ['sec61', 'srp'], open: ['chainB', 'sec61'], resume: ['chainB', 'sec61'],
};
// textes : faits affichés (src/data)
const BEAT_PARAMS = {
  signal: { n: String(SIGNAL_OUT_CODON), signal: String(SIGNAL.end), next: codon(SIGNAL_OUT_CODON + 1).rnaCodon, hFrom: String(SIGNAL_REGIONS.h.from), hTo: String(SIGNAL_REGIONS.h.to) },
  srp: { nt: String(fact('srpRnaLength').value), proteins: String(fact('srpProteins').value) },
  pause: { codon: codon(SIGNAL_OUT_CODON + 1).rnaCodon },
  target: {},
  transfer: {},
  open: { from: String(OPEN_CODONS[0] + 1), to: String(OPEN_CODONS[1]) },
  resume: { from: String(RESUME_CODONS[0] + 1), to: String(RESUME_CODONS[1]), min: String(fact('srpWindowCodons').range[0]), max: String(fact('srpWindowCodons').range[1]) },
};

export default {
  ...manifestEntry('erTargeting'),
  duration: DURATION,
  place: 'cytoplasm',
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  cheats: ['erTargetingStylized', 'translocatedLoop', 'factorsStylized', 'membranesStylized', 'erRibosomeCount', 'aminoAcidBeads', 'nucleotideBeads', 'tunnelShortened', 'rnaStretched', 'noPolysome'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:erTargeting';
    root.add(group);
    // molécules reprises à l'identique du chapitre 6 (qui cache ses copies pendant le raccord)
    const holder = new THREE.Group();
    holder.name = 'erTargeting-molecules';
    holder.userData.noPresence = true;
    root.add(holder);
    // (construction commencée dans prepare : menée à son terme, jamais refaite)
    let sc = pre?.sc;
    if (!sc && pre?.steps) for (let r = pre.steps.next(); ; r = pre.steps.next()) if (r.done) { sc = r.value; break; }
    sc ??= buildErScene(style, { srp: true, release: false });
    holder.add(sc.mol);
    group.add(sc.env);
    registerErPicking(ctx, sc, () => b?.cs);
    const r = buildShots(ctx);
    const decor = pre?.decor ?? erDecor(ctx, r.views, 1705);
    pre = null;
    group.add(decor.group);
    b = { group, holder, sc, decor, ...r, fixed: [], cs: null, ms: null, st: null };
  },

  prepare(ctx, budget = 3) {
    if (b) return true;
    for (const k of ['eef1a', 'eef2', 'srp', 'sec61', 'sec61Core', 'srpReceptor', 'signalPeptidase']) if (!prepareFactorGeometry(k, budget)) return false;
    if (!prepareRibosomeGeometry({ cutaway: { view: [...RIBO_VIEW] } }, budget)) return false;
    // citerne du RE (mêmes options que buildErScene) et ses ribosomes arrimés (sous-unités entières, non coupées) :
    // construits d'un bloc à l'entrée de la membrane, ils faisaient le gel de 120 à 150 ms à 267,7 s (revue D4)
    if (!prepareErMembraneGeometry({ size: 26, seed: 707 }, budget) || !prepareRibosomeGeometry({}, budget)) return false;
    pre ??= {};
    // scène construite pas à pas (une molécule par pas, tant que la tranche de temps le permet)
    if (!pre.sc) {
      pre.steps ??= buildErSceneSteps(ctx.style, { srp: true, release: false });
      const t0 = performance.now();
      do { const r = pre.steps.next(); if (r.done) { pre.sc = r.value; pre.steps = null; break; } } while (performance.now() - t0 < budget);
      return false;
    }
    if (!pre.decor) { pre.decor = erDecor(ctx, buildShots(ctx).views, 1705); return false; }
    if (!pre.compiled && ctx.precompile) {
      const g = new THREE.Group();
      g.children.push(pre.sc.mol, pre.sc.env, pre.decor.group);
      pre.compiled = ctx.precompile(g);
      g.children.length = 0;
      return false;
    }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    Object.assign(b, buildShots(ctx), { fixed: [] });
  },

  reducedCuts() { return b ? cutsOf(b.fixed) : []; },
  shotFits() { return b ? b.shots.map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    const pose = (x) => {
      const st = erState(x);
      const r = poseEr(b.sc, st, ctx);
      b.st = st; b.cs = r.cs; b.ms = r.ms;
      // la membrane et son environnement apparaissent à l'approche
      b.sc.env.userData.fade = sm((x - S.target + 1.5) / 2.0);
      b.decor.update(x, ctx.motion);
      return r;
    };
    if (ctx.reducedMotion && bi === 4 && !b.fixed[bi]) {
      // transfert : deux plans fixes, la SRP qui repart (avec son récepteur), puis le canal seul, plus serré
      const at = S.transfer + 3.6, end = (BEATS[bi + 1] ?? DURATION) - 0.1;
      const common = { maxDist: fogSafeDist(ctx, 'cytoplasm', 60), depth: 2.5, pose: (x) => { pose(x); return focusPoint(x, new THREE.Vector3()); } };
      const A = fitBeatShots(ctx, { ...common, owners: [b.sc.sec61.group, b.sc.srp.group], s0: BEATS[bi] + 0.1, s1: at, key: b.reducedShots[4], radius: 3.6 });
      const B = fitBeatShots(ctx, { ...common, owners: [b.sc.sec61.group, b.sc.srp.group], s0: at, s1: end, key: { ...b.reducedShots[5], dist: b.reducedShots[5].dist * 0.75 }, radius: 5 }); // (2,6 → 5 : la SRP, qui part plus loin, reste dans le plan ; D4)
      B[0].from = at;
      // (écran étroit : un seul plan fixe pour l'étape ; le second, plus serré, mettait la SRP sous le panneau)
      b.fixed[bi] = narrowOf(ctx)
        ? fitBeatShots(ctx, { ...common, owners: [b.sc.sec61.group, b.sc.srp.group], s0: BEATS[bi] + 0.1, s1: end, key: b.reducedShots[4], radius: 3.6 })
        : [...A, ...B];
    }
    if (ctx.reducedMotion) {
      b.fixed[bi] ??= fitBeatShots(ctx, {
        // (par étape : les molécules nommées par le texte ; rayon autour du point net)
        owners: [[b.sc.chain.group, b.sc.rib.group], [b.sc.srp.group, b.sc.chain.group], [b.sc.srp.group, b.sc.chain.group, b.sc.rib.group],
          [b.sc.srp.group, b.sc.chain.group, b.sc.rib.group], [b.sc.sec61.group, b.sc.srp.group], [b.sc.sec61.group, b.sc.chain.group],
          [b.sc.sec61.group, b.sc.chain.group]][bi],
        s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: b.reducedShots[bi],
        maxDist: fogSafeDist(ctx, 'cytoplasm', 60), radius: [2.6, 4, 4, 4, 3.6, 2.6, 2.6][bi], depth: 2.5,
        pose: (x) => { pose(x); return focusPoint(x, new THREE.Vector3()); },
        // (vers la membrane : la membrane qui approche et le récepteur cadrés dès le début de l'étape ; revue C5)
        extra: bi === 3 ? (x) => { const off = erState(x).off; return [chP(-1.5, 0, -0.45, off), chP(1.5, 0, -0.45, off), chP(0.9, 0, -1.0, off)]; } : null,
      });
    }
    pose(s);
    // raccord sans voile vers le chapitre 8 : il reprend toutes les molécules à l'identique ; ce chapitre cache les siennes
    b.holder.visible = !frame.outgoing;
    b.sc.env.visible = !frame.outgoing;
    // canal et chaîne : les sous-unités, grandes masses claires hors du sujet (souvent floues), sont estompées
    // (et, du peptide signal à la pause, la 60S, grande masse claire qui dominait le peptide signal : estompée
    // à 0,6 après le raccord, progressivement, jusqu'au ciblage où elle se pose sur la membrane ; revue C5)
    const dim60 = 0.4 * sm(s / 2.5) * (1 - sm((s - S.target) / CAMERA_MIN_MOVE));
    ctx.style.setPresence(b.sc.rib.large, Math.min(1 - dim60, 1 - 0.55 * sm((s - S.open + 1.5) / 1.5)));
    // (40S, floue au premier plan une fois le canal ouvert : estompée plus nettement, jamais plus claire que le sujet
    // net ; revue C5 passe 3)
    ctx.style.setPresence(b.sc.rib.small, 1 - 0.65 * sm((s - S.open + 1.5) / 1.5));
    ctx.style.setPresence(b.group, frame.presence);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      const p = trackPose(b.shots, s);
      ctx.camera.setShot(v3(...p.position), p.target);
    }
    ctx.camera.setFocus(focusPoint(s, _fp), { range: focusRange(s) });
    // (raccord vers le chapitre 8 : il reprend les étiquettes et le bandeau)
    if (!frame.outgoing) labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    disposeErScene(b.sc);
    b.holder.removeFromParent();
    b.group.removeFromParent();
    b = null;
  },
};
const _fp = new THREE.Vector3();

// ── Étiquettes, bandeau, temps ────────────────────────────────────────────────────────────────────────────────
// Au plus 3 étiquettes à la fois ; chaque terme reste ≥ 2,8 s (fenêtres en secondes du chapitre).
const WIN = {
  signal: [-1, S.srp + 3.0],
  nTerm: [-1, S.srp + 0.4],
  exit: [-1, 3.0],
  // (dès que la SRP est entrée dans le champ : nommée plus tôt, elle clignotait 0,7 s à 279,2 s ; revue D5 passe 2)
  srp: [S.srp + 2.0, S.pause + 0.4],
  m: [S.srp + 3.4, S.pause + 1.0],
  alu: [S.pause + 1.8, S.target + 0.2],
  factorSite: [S.pause + 1.8, S.target + 0.2],
  aEmpty: [S.pause + 0.4, S.target - 0.6],
  // membrane du RE nommée jusqu'à 306 s, sauf pendant « GTP hydrolysés » et « La SRP repart » (3 étiquettes au
  // plus ; revue D5 passe 2)
  er: [S.target + 2.2, S.transfer + 2.4], // (écran étroit : clignement de 0,1 s à 291,6 s quand elle partait de + 1,2)
  er2: [S.transfer + 6.2, S.open + 3.7],
  sr: [S.target + 2.4, S.transfer + 0.2],
  srp54: [S.target + 3.6, S.transfer + 0.9],
  // transfert : Sec61 nommé dès que le ribosome s'y pose, puis GTP hydrolysés et départ de la SRP
  sec61: [S.transfer + 0.6, S.open + 1.6],
  // (GTP nommés une fois le peptide signal engagé, départ nommé quand la SRP bouge (≈ 299,6 s), les deux finis
  // avant l'étape 6 ; D4)
  gtp: [S.transfer + 2.6, S.transfer + 6.0],
  srpLeave: [S.transfer + 2.7, S.transfer + 6.2],
  gate: [S.open + 3.3, S.resume + 0.2],
  // (nommé quand la boucle se lit, insertion à mi-course : il l'était dès 304,5 s, avant la boucle ; D4)
  signalIn: [S.open + 4.6, S.resume],
  // (après « Translocon Sec61 », dont la pastille couvrait la sienne de 304,2 à 304,7 s ; pendant que le bouchon bouge)
  plug: [S.open + 1.8, S.open + 5.4],
  lumen: [S.resume + 0.4, DURATION + 1],
  cytosol: [S.resume + 0.4, DURATION + 1],
  chainIn: [S.resume + 1.8, DURATION + 1],
};

function labels(s, ctx) {
  // (écran étroit : le récepteur nommé une fois la membrane descendue sous l'encadré d'échelle, sans clignement ;
  // GTP et départ de la SRP aux mêmes instants qu'au bureau, tôt : la SRP qui repart sort du cadre ; D4)
  erLabels(ctx, b, s, narrowOf(ctx) ? { ...WIN, sr: [S.target + 3.5, WIN.sr[1]] } : WIN, 'erTargeting');
  erBand(ctx, b);
  const tr = ctx.t;
  // temps : durée non chiffrée (reconnaissance, adressage), pause déclarée, puis ralenti des cycles
  let note;
  const c = CYCLES[b.st.el.cycle];
  if (s >= S.pause && s < CYCLES[0].from) note = tr('ui.chapter.elongationPaused');
  else if (c && s >= c.start - 0.4 && s < DURATION) note = tr('ui.chapter.slowedBy', { x: ctx.formatNumber(Math.round(c.d * RATE)) });
  else note = tr('ui.chapter.timeUnquantified');
  ctx.overlay.note(note);
  ctx.overlay.scale(1 / SCENE_UNITS_PER_NM);
}
