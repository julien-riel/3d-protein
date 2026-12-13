// Chapitre 8 — Terminaison, contre la membrane du RE. Raccord sans voile avec le chapitre 7 (même scène, même
// horloge : er-scene.js). Ellipse déclarée jusqu'au codon 108, puis les codons 109 (Cys) et 110 (Asn) ; le codon stop
// UAG arrive au site A : aucun ARNt ne le lit. eRF1 (protéine en forme d'ARNt) arrive avec eRF3·GTP, le GTP est
// hydrolysé, eRF3 part, le motif GGQ d'eRF1 atteint le centre peptidyl-transférase : la liaison chaîne–ARNt est
// hydrolysée, la chaîne libérée glisse dans la lumière du RE par Sec61. Les sous-unités se séparent (recyclage).
// Dans la lumière, le complexe signal peptidase coupe entre Ala24 et Phe25, côté lumière : il reste la proinsuline
// (86 aa, extrémité N : Phe). docs/SCIENCE.md §3 étapes 5c et 6, §7.1 n° 36 à 38.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { trackPose, CAMERA_MIN_MOVE } from '../core/math.js';
import { prepareFactorGeometry, prepareRibosomeGeometry, SCENE_UNITS_PER_NM } from '../molecules/index.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';
import { erTargetingClosingShot } from './07-er-targeting.js';
import { RIBO_VIEW } from './translation-scene.js';
import {
  DUR7, DUR8, S8, ELLIPSIS8, erState, buildErScene, disposeErScene, poseEr, chainPath, ribAway, L, W, N, G, EXIT, MEMBRANE_VIEW, chP, POINTS,
  CYCLES, SIGNAL, RATE, codon, ELL_FROM, ELL_TO, LAST_N, STOP_N, CUT_SITE, LEAD_CODONS,
  setLoopProfile,
} from './er-scene.js';
import { registerErPicking, erDecor, erLabels, erBand } from './er-chapter.js';

const DURATION = DUR8;
const S = S8;
const BEATS = Object.values(S);
const g0 = DUR7; // horloge commune au début du chapitre
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const LUMEN_AT = manifestEntry('termination').place[1][0] * DURATION; // la caméra passe dans la lumière

let b = null;
let pre = null;

// ── Plans ─────────────────────────────────────────────────────────────────────────────────────────────────────
const DECODE_VIEW = [-0.4, 0.4, 0.82];
const BOND_VIEW = [0.05, 0.3, 1];
const RELEASE_VIEW = [0.55, 0.35, 0.76];
// coupure : dans le plan de la membrane (bicouche horizontale), tournée de 15° vers −G (complexe en arrière du site)
const CUT_VIEW = MEMBRANE_VIEW.clone().multiplyScalar(Math.cos(0.26)).addScaledVector(G, -Math.sin(0.26)).normalize().toArray();
/** Vue depuis la lumière : dans le plan (y, N), 22° au-delà de la membrane (membrane en bas de l’image). */
const lumenView = (deg) => {
  const d0 = v3(0, 1, 0).addScaledVector(N, -N.y).normalize();
  const a = THREE.MathUtils.degToRad(deg);
  return d0.multiplyScalar(Math.cos(a)).addScaledVector(N, Math.sin(a)).normalize().toArray();
};
export const LUMEN_VIEW = lumenView(22);
// écran étroit, proinsuline : presque de face (6°) ; le bas de la boucle n'est pas plus loin que le haut, il ne
// passe pas dans le brouillard quand la caméra recule pour cadrer la boucle entière (revue C5)
export const LUMEN_VIEW_NARROW = lumenView(6);
const sitePts = () => [L.anticodon.E, L.anticodon.A, L.cca.P, L.cca.A, L.ptc.clone().add(v3(0, 0.3, 0)), v3(L.sites.E.x - 0.2, -0.25, 0), v3(L.sites.A.x + 0.35, -0.25, 0), L.ccaAT, L.ccaAT.clone().add(v3(0.45, 0.2, 0.35))].map(W);
const releasePts = () => [...sitePts(), W(L.ccaAT.clone().add(v3(1.0, 0.6, 0.9)))];
const bondPts = () => [L.cca.P, L.cca.A, L.ptc.clone().add(v3(0, 0.3, 0)), L.cca.P.clone().add(v3(-0.1, -0.7, 0)), L.cca.A.clone().add(v3(0.1, -0.7, 0))].map(W);
// chaîne libérée : du centre peptidyl-transférase à la sortie du tunnel, et le canal (la chaîne coulisse dans le
// tunnel puis dans Sec61) ; un peu de lumière au-dessus
// (avec le bas de l'eRF1 et de l'ARNt, au site de décodage : au-dessus de la barre de lecture)
const slidePts = () => [W(L.ptc), ...L.tunnel.map(W), chP(-1.0, 0, -0.5), chP(1.0, 0, -0.5), chP(0, 0, 1.1), chP(-1.0, 0, 0.9), W(v3(0, -0.9, 0))];
// (avec la position de la 40S à la fin de l'étape : elle reste dans le plan en s'éloignant ; la 60S reste)
const recyclePts = () => [chP(-3, 0, -0.45), chP(3, 0, -0.45), chP(0, 0, 2.0), W(v3(0, 0.3, 0)), W(v3(0, 3.0, 0)), W(v3(0, -0.6, 0)).add(ribAway(g0 + S.lumen - 0.7))];
// (écran étroit : avec la 40S à l'instant où le plan quitte la membrane ; elle reste au-dessus du panneau)
const recycleNarrowPts = () => [chP(0, 0, 1.2), W(v3(0, 3.0, 0)), W(v3(-2.0, 1.2, 0)), W(v3(2.0, 1.2, 0)), W(v3(0, -1.8, 0)), W(v3(0, -1.6, 0)).add(ribAway(g0 + S.lumen - 1.6))];
/** Résidus de la partie mûre (25 à 110) à l'instant x du chapitre, et le canal : cadrage de la lumière. */
// (point net au milieu de la boucle : elle reste nette en entier, peptide C compris)
const LUMEN_FOCUS = chP(-0.5, 0, 2.8);
const PRO_FOCUS = chP(-0.6, 0, 3.4);
// zone nette de la proinsuline : 3,0 → 3,8, le haut de l'arc du peptide C, hors foyer, s'assombrissait (D4) ;
// reprise telle quelle au début du chapitre 9
const PRO_RANGE = 3.8;
const lumenPts = (x) => {
  const st = erState(g0 + x), { posAt } = chainPath(st, W(L.cca.P));
  const pts = [chP(-1.0, 0, -0.5), chP(1.0, 0, -0.5)];
  if (posAt) for (let p = SIGNAL.end + 1; p <= LAST_N; p += 4) pts.push(posAt(p, new THREE.Vector3()));
  return pts;
};
// coupure : le site au centre, la bicouche de part et d'autre (peptide signal dans la membrane), un peu de lumière
const cutPts = () => { const c = CUT_SITE(0); return [c, c.clone().addScaledVector(G, -1.4), c.clone().addScaledVector(G, 1.4), c.clone().addScaledVector(N, 1.1), c.clone().addScaledVector(N, -1.5)]; };

function buildShots(ctx) {
  setLoopProfile(narrowOf(ctx)); // (boucle de la lumière : profil selon l'écran, avant les points cadrés)
  const narrow = narrowOf(ctx), F = narrow ? 0.85 : 1;
  // (proinsuline libre : la boucle entière est cadrée ; sur écran étroit, sans les points du canal : la membrane
  // peut passer sous le panneau, la boucle reste dans la zone libre ; revue C5)
  const lumenSel = (pts) => (narrow ? pts.slice(2) : pts);
  const fk = (at, pts, dir, minDist, margin = 0.06, place = 'cytoplasm', far = 1) => {
    const k = ctx.camera.fitShot(pts, v3(...dir).normalize(), { minDist: fogSafeDist(ctx, place, minDist * F), maxDist: fogSafeDist(ctx, place, 60) * far, margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const closing = { at: 0, ...erTargetingClosingShot(ctx) };
  // (piste lue seulement après l'ellipse : premier plan dès la coupe)
  const decode = fk(0, sitePts(), DECODE_VIEW, 4.4, 0.08);
  // avant l'ellipse : le plan de fin du chapitre 7 ; après : piste séparée (coupe sous voile)
  const before = [closing];
  const after = [
    decode,
    // (vu du côté du site A : eRF3, posé devant eRF1 vu de face, ne le cache pas)
    fk(S.release - 0.4, releasePts(), RELEASE_VIEW, 4.8, 0.1),
    // (écran étroit : eRF1 et l'ARNt entiers, ribosome seul, lumière vue le long de la boucle)
    fk(S.hydrolysis - 0.6, narrow ? [...bondPts(), W(L.anticodon.P), W(L.anticodon.A)] : bondPts(), BOND_VIEW, 3.6, 0.14),
    // (après l'hydrolyse : plan élargi, sortie du tunnel et canal ; la 60S est estompée)
    fk(S.hydrolysis + 1.2, slidePts(), MEMBRANE_VIEW.toArray(), 5, 0.1),
    // (écran étroit : plan amorcé plus tôt, la 40S est dans la zone libre dès le début de l'étape ; revue C5)
    fk(S.recycle - (narrow ? 1.4 : 0.2), narrow ? recycleNarrowPts() : recyclePts(), MEMBRANE_VIEW.toArray(), 7, 0.04),
    // (canal compris : la chaîne y reste attachée par son peptide signal)
    fk(S.lumen - (narrow ? 2.0 : 0.7), lumenPts(S.lumen + 2), LUMEN_VIEW, 4, 0.06, 'erLumen'),
    // (vue de la coupe, presque dans le plan de la membrane : le complexe, en arrière, ne cache pas le site)
    // (avec l'hélice du peptide signal dans la porte, qui sortait du cadre à droite : coupé, il y reste ; revue C5)
    // (amorcé plus tôt : la signal peptidase assez grande dès le début de l'étape ; revue C5 passe 3)
    fk(S.cleave - 1.8, [...cutPts(), chP(0.85, 0.05, 0.3), chP(0.85, 0.05, -0.5)], CUT_VIEW, 4.5, 0.1, 'erLumen'),
    // (écran étroit : la boucle entière, ≈ 7 unités de large, demande de reculer au-delà de la distance sûre du
    // brouillard ; les acteurs en compensent l'effet, la boucle reste lisible, revue C5)
    fk(S.proinsulin - (narrow ? 1.8 : 2.0), lumenSel([...lumenPts(S.proinsulin), ...lumenPts(DURATION)]), narrow ? LUMEN_VIEW_NARROW : LUMEN_VIEW, 4, narrow ? 0.03 : 0.06, 'erLumen', narrow ? 1.12 : 1),
  ];
  // (mouvement réduit : l'hydrolyse vue de près, eRF1 et l'ARNt assez grands ; le plan élargi où la chaîne coulisse
  // reste celui de la lecture normale)
  // (arrêt : vu du côté du site A, l'ARNm en diagonale passe au-dessus du panneau ; revue C5)
  const reducedShots = [after[0], after[1], after[1], after[2], after[4], after[5], after[6], after[7]];
  const views = [...before, ...after].map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { before, after, views, reducedShots };
}

/** Dernier plan du chapitre (repère monde) : premier plan du chapitre 9 (raccord sans voile). */
export function terminationClosingShot(ctx) {
  const k = buildShots(ctx).after.at(-1);
  return { target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
}
/** Point net et zone nette de la fin du chapitre (raccord avec le chapitre 9). */
export const TERMINATION_FOCUS = Object.freeze({ point: PRO_FOCUS.clone(), range: PRO_RANGE });

const _ra = new THREE.Vector3();
function focusPoint(s, out, reduced = false, narrow = false) {
  // (écran étroit : plan de la coupure amorcé plus tôt, le point net le suit)
  const cutLead = narrow ? 1.8 : 0.6;
  // (mouvement réduit : l'étape « derniers codons » est vue au site A, où les codons sont lus)
  if (s < ELLIPSIS8 && !reduced) return out.copy(chP(-0.4, 0, 0.9)).lerp(chP(0.2, 0, 0.1), 0.4);
  out.copy(W(v3(L.sites.A.x * 0.5, 0.75, 0.15)));
  out.lerp(W(L.ptc.clone().lerp(L.cca.P, 0.4)), sm((s - S.hydrolysis + 0.6) / CAMERA_MIN_MOVE) * (1 - sm((s - S.hydrolysis - 1.2) / CAMERA_MIN_MOVE)));
  // (chaîne libérée : du tunnel au canal)
  out.lerp(EXIT.clone().lerp(chP(0, 0, -0.2), 0.5), sm((s - S.hydrolysis - 1.2) / CAMERA_MIN_MOVE) * (1 - sm((s - S.recycle + 0.2) / CAMERA_MIN_MOVE)));
  out.lerp(chP(0, 0, 0.3), sm((s - S.recycle + 0.2) / CAMERA_MIN_MOVE));
  // (mouvement réduit : plan fixe ; le point net suit la 40S qui s'éloigne)
  if (reduced && s < S.lumen) out.lerp(W(v3(0, 0.2, 0)).add(ribAway(g0 + s, _ra).multiplyScalar(0.5)), sm((s - S.recycle) / CAMERA_MIN_MOVE));
  // (mouvement réduit : le point net change aux coupes, au début des étapes)
  out.lerp(LUMEN_FOCUS, reduced ? +(s >= S.lumen) : sm((s - LUMEN_AT) / CAMERA_MIN_MOVE));
  out.lerp(CUT_SITE(0), reduced ? +(s >= S.cleave && s < S.proinsulin) : sm((s - S.cleave + cutLead) / CAMERA_MIN_MOVE) * (1 - sm((s - S.proinsulin + 1.2) / CAMERA_MIN_MOVE)));
  // (proinsuline : le point net au milieu de la boucle, qui reste nette en entier : ses teintes restent lisibles)
  out.lerp(PRO_FOCUS, reduced ? +(s >= S.proinsulin) : sm((s - S.proinsulin + 1.2) / CAMERA_MIN_MOVE));
  return out;
}
// (lumière : zone nette large, la boucle entière garde ses teintes ; le peptide C flou virait à l'indigo)
// (arrêt et libération : 1,3, les sous-unités autour du site A restent lisibles à leur couleur ; revue C5)
const focusRange = (s, reduced = false) => (s < ELLIPSIS8 ? 1.0 : s < S.hydrolysis + 1.2 ? 1.3 : s < S.recycle ? 1.6 : s < LUMEN_AT ? (reduced ? 3.2 : 2.2) : s < S.cleave ? 3.0 : s < S.proinsulin ? 1.8 : PRO_RANGE);

// sujet de chaque étape : le premier rôle est le rôle principal (l'acteur que le texte annonce)
const SUBJECT = {
  last: ['chainB', 'trna'], stop: ['mrna', 'trna'], release: ['trna', 'erf1'], hydrolysis: ['erf1', 'trna'],
  recycle: ['ribosome40S', 'ribosome60S'], lumen: ['chainB', 'sec61'], cleave: ['signalPeptidase', 'chainB'], proinsulin: ['chainB'],
};
const BEAT_PARAMS = {
  last: { a: String(LEAD_CODONS[0] + 1), b: String(LEAD_CODONS[1]), from: String(ELL_FROM), to: String(ELL_TO), c109: codon(LAST_N - 1).rnaCodon, a109: codon(LAST_N - 1).aa3, c110: codon(LAST_N).rnaCodon, a110: codon(LAST_N).aa3, n: String(LAST_N) },
  stop: { stop: codon(STOP_N).rnaCodon, n: String(LAST_N) },
  release: {},
  hydrolysis: {},
  recycle: {},
  lumen: {},
  cleave: { a: codon(SIGNAL.end).aa3, ia: String(SIGNAL.end), b: codon(SIGNAL.end + 1).aa3, ib: String(SIGNAL.end + 1) },
  proinsulin: { n: String(LAST_N - SIGNAL.end), first: codon(SIGNAL.end + 1).aa3, last: codon(LAST_N).aa3 },
};

export default {
  ...manifestEntry('termination'),
  duration: DURATION,
  ellipses: [ELLIPSIS8],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  cheats: ['terminationStylized', 'signalCleavageTiming', 'translocatedLoop', 'factorsStylized', 'membranesStylized', 'erRibosomeCount', 'aminoAcidBeads', 'nucleotideBeads', 'tunnelShortened', 'rnaStretched'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:termination';
    root.add(group);
    const holder = new THREE.Group();
    holder.name = 'termination-molecules';
    holder.userData.noPresence = true;
    root.add(holder);
    const sc = pre?.sc ?? buildErScene(style, { srp: false, release: true });
    holder.add(sc.mol);
    holder.add(sc.env); // environnement repris à l'identique du chapitre 7
    registerErPicking(ctx, sc, () => b?.cs);
    const r = buildShots(ctx);
    const decor = pre?.decor ?? erDecor(ctx, r.views, 1805);
    const decorL = pre?.decorL ?? erDecor(ctx, r.views, 1806, { lumen: true });
    pre = null;
    group.add(decor.group, decorL.group);
    const erRibs = ['er:40S', 'er:60S'].map((n) => sc.er.group.getObjectByName(n)), erSec = sc.er.group.getObjectByName('er:sec61');
    b = { group, holder, sc, decor, decorL, erRibs, erSec, ...r, fixed: [], cs: null, ms: null, st: null };
  },

  prepare(ctx, budget = 3) {
    if (b) return true;
    for (const k of ['eef1a', 'eef2', 'erf1', 'erf3', 'sec61', 'sec61Core', 'srpReceptor', 'signalPeptidase']) if (!prepareFactorGeometry(k, budget)) return false;
    if (!prepareRibosomeGeometry({ cutaway: { view: [...RIBO_VIEW] } }, budget)) return false;
    pre ??= {};
    if (!pre.sc) { pre.sc = buildErScene(ctx.style, { srp: false, release: true }); return false; }
    if (!pre.decor) { pre.decor = erDecor(ctx, buildShots(ctx).views, 1805); return false; }
    if (!pre.decorL) { pre.decorL = erDecor(ctx, buildShots(ctx).views, 1806, { lumen: true }); return false; }
    if (!pre.compiled && ctx.precompile) {
      const g = new THREE.Group();
      g.children.push(pre.sc.mol, pre.sc.env, pre.decor.group, pre.decorL.group);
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
  shotFits() { return b ? [...b.before, ...b.after].map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    const pose = (x) => {
      const st = erState(g0 + x);
      const r = poseEr(b.sc, st, ctx);
      b.st = st; b.cs = r.cs; b.ms = r.ms;
      b.sc.env.userData.fade = 1;
      b.decor.update(x, ctx.motion);
      b.decorL.update(x, ctx.motion);
      return r;
    };
    if (ctx.reducedMotion) {
      const sc = b.sc;
      const owners = [
        [...[...sc.trnas.values()].map((t) => t.group), sc.rna.group, sc.chain.group], [sc.trnas.get(LAST_N).group, sc.rna.group],
        [sc.erf1.group, sc.erf3.group, sc.trnas.get(LAST_N).group], [sc.erf1.group, sc.ptc, sc.trnas.get(LAST_N).group], [sc.rib.group, sc.sec61.group],
        [sc.chain.group, sc.sec61.group], [sc.spc.group, sc.chain.group], [sc.chain.group],
      ][bi] ?? [sc.chain.group];
      // (écran étroit : plan fixe en grand champ, la boucle de la lumière entière ; libération plus serrée)
      const narrow = narrowOf(ctx), key = b.reducedShots[bi];
      b.fixed[bi] ??= fitBeatShots(ctx, {
        owners, s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: narrow && bi === 2 ? { ...key, dist: key.dist * 0.8 } : key,
        maxDist: fogSafeDist(ctx, bi >= 5 ? 'erLumen' : 'cytoplasm', 60),
        // (coupure : plan serré sur le site, comme la lecture normale ; revue C5 passe 3)
        radius: (narrow ? [4.2, 2.2, 1.6, 2.6, 3.5, 7, 4.5, 7] : [4.2, 2.2, 1.6, 2.6, 2.6, 4.2, 3.9, 2.2])[bi] ?? 3, depth: bi >= 5 ? 4 : 2.5,
        pose: (x) => { pose(x); return focusPoint(x, new THREE.Vector3(), true); },
      });
    }
    const r = pose(s);
    // raccord avec le chapitre 7 : grande sous-unité estompée comme à sa fin, jusqu'à la coupe de l'ellipse ; de
    // nouveau estompée une fois la chaîne libérée (elle coulisse dans le tunnel), puis elle s'efface (recyclage)
    // (0,52 : la 60S reste un sujet de l'étape du recyclage jusqu'à sa fin ; revue C5)
    const dim60 = s < ELLIPSIS8 ? 0.45 : 1 - 0.48 * sm((s - S.hydrolysis - 0.8) / 1.2);
    ctx.style.setPresence(b.sc.rib.large, Math.min(r.kLarge, dim60));
    // (petite sous-unité : estompée comme à la fin du chapitre 7 jusqu'à la coupe de l'ellipse)
    if (s < ELLIPSIS8) ctx.style.setPresence(b.sc.rib.small, 0.35);
    // libération : la chaîne dans le tunnel, vive, est estompée tant qu'eRF1 est le sujet
    ctx.style.setPresence(b.sc.chain.group, 1 - 0.5 * sm((s - S.release + 0.5) / 1.0) * (1 - sm((s - S.hydrolysis + 1.2) / 1.0)));
    // côté lumière : les ribosomes arrimés au RE (côté cytosol, derrière la membrane) sont retirés une fois la
    // caméra dans la lumière (pas de fondu : leur matériau est partagé avec le ribosome du sujet)
    for (const m of b.erRibs) m.visible = s < S.lumen + 0.9;
    // (de même pour les translocons de ces ribosomes : flous au fond de la lumière, ils faisaient des taches bleu vif
    // et carrées ; revue C5 passe 3)
    b.erSec.visible = s < S.lumen + 0.9;
    // foule de la lumière : dessinée seulement à partir du passage de la caméra dans la lumière (côté cytosol, elle
    // est derrière la membrane ; budget de rendu, revue C5 passe 3)
    b.decorL.group.visible = s >= LUMEN_AT - 0.5;
    if (frame.presence < 1) ctx.style.setPresence(b.group, frame.presence);
    // raccord sans voile avec le chapitre 9 : il reprend à l'identique la chaîne et l'environnement (copie sans fondu)
    b.holder.visible = !frame.outgoing;
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      const p = s < ELLIPSIS8 ? trackPose(b.before, s) : trackPose(b.after, s);
      ctx.camera.setShot(v3(...p.position), p.target);
    }
    ctx.camera.setFocus(focusPoint(s, _fp, ctx.reducedMotion, narrowOf(ctx)), { range: focusRange(s, ctx.reducedMotion) });
    if (!frame.outgoing) labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    b.decorL.dispose();
    disposeErScene(b.sc);
    b.holder.removeFromParent();
    b.group.removeFromParent();
    b = null;
  },
};
const _fp = new THREE.Vector3();

// ── Étiquettes, bandeau, temps ────────────────────────────────────────────────────────────────────────────────
const C109 = CYCLES[CYCLES.length - 2], C110 = CYCLES[CYCLES.length - 1];
const loc = (g) => g - g0;
const WIN = {
  // (suite du chapitre 7, jusqu'à l'ellipse ; puis l'ARNt du site P qui porte la chaîne)
  lumen0: [-1, ELLIPSIS8 - 0.2],
  cytosol0: [-1, ELLIPSIS8 - 0.2],
  chainIn0: [-1, ELLIPSIS8 - 0.2],
  trnaPe: [ELLIPSIS8 + 0.2, loc(C109.start) + 1.6],
  // (nommés une fois l'arrivée rapide finie : la pastille ne file pas à plus de 40 px par image ; revue D4)
  incoming109: [loc(C109.start) + 0.55, loc(C109.end) + 0.45],
  incoming110: [loc(C110.start) + 0.55, loc(C110.end) + 0.5],
  stop: [S.stop - 0.4, S.release - 0.1],
  trnaP: [S.stop + 0.6, S.release - 0.2],
  // (eRF1·eRF3 entrent au début de leur étape, nommés aussitôt)
  erf1: [S.release + 1.3, S.hydrolysis + 0.4],
  erf3: [S.release + 0.3, S.release + 4.6],
  ggq: [S.hydrolysis - 0.6, S.hydrolysis + 3.0],
  trnaP2: [S.hydrolysis + 0.8, S.hydrolysis + 4.3],
  // (éteinte avant que les résidus du tunnel ne s'effacent : l'extrémité C passerait d'un coup à un autre résidu ; revue D4)
  released: [S.hydrolysis + 1.2, S.recycle - 0.85],
  sec61: [S.hydrolysis + 2.8, S.recycle + 0.9],
  subunits: [S.recycle - 0.4, S.lumen + 0.1],
  large60S: [S.recycle + 0.5, S.lumen - 0.1],
  signalMembrane: [S.recycle + 1.2, S.lumen + 1.3],
  lumen: [LUMEN_AT + 1.2, S.lumen + 5.0],
  // (dans la lumière : les chaînes B et A nommées tôt, lisibles aussi en deutéranopie ; au plus 3 étiquettes)
  chainBName0: [S.lumen + 1.5, S.cleave + 0.4],
  chainAName0: [S.lumen + 1.6, S.cleave + 0.4],
  spc: [S.lumen + 5.0, S.cleave + 6.0], // (nommée jusqu’à ≈ 366 s, tant qu’elle est au site de coupure ; revue D5 passe 2)
  cutSite: [S.cleave + 0.6, S.proinsulin - 0.4],
  signalCut: [S.cleave + 1.6, S.cleave + 5.0],
  proinsulin: [S.proinsulin + 0.4, DURATION + 1],
  nPhe: [S.proinsulin + 0.6, S.proinsulin + 4.2],
  cAsn: [S.proinsulin + 0.8, S.proinsulin + 4.4],
  chainBName: [S.proinsulin + 4.6, DURATION + 1],
  chainAName: [S.proinsulin + 4.8, DURATION + 1],
};
// clés de spécification (er-chapter.js) des fenêtres qui en partagent une
const ALIAS = { incoming109: 'incoming', incoming110: 'incoming', trnaP2: 'trnaP', trnaPe: 'trnaP', signalCut: 'signalMembrane', chainBName0: 'chainBName', chainAName0: 'chainAName', lumen0: 'lumen', cytosol0: 'cytosol', chainIn0: 'chainIn' };

function labels(s, ctx) {
  const win = {};
  for (const [k, w] of Object.entries(WIN)) win[k] = w;
  // (écran étroit : la caméra quitte la 40S plus tôt pour cadrer la lumière ; la 40S est nommée dès la séparation)
  if (narrowOf(ctx)) { win.subunits = [S.recycle - 0.9, WIN.subunits[1]]; win.large60S = [S.recycle + 0.1, WIN.large60S[1]]; win.spc = [S.cleave - 0.3, WIN.spc[1]]; }
  erLabels(ctx, b, s, win, 'termination', ALIAS);
  // le ribosome parti, plus de lecture : pas de bandeau
  if (b.st.gone < 0.5) erBand(ctx, b);
  const tr = ctx.t;
  const c = CYCLES[b.st.el.cycle];
  let note;
  if (s >= ELLIPSIS8 && s < ELLIPSIS8 + 3.4) note = tr('ui.chapter.ellipsisCodons', { from: String(ELL_FROM), to: String(ELL_TO), s: ctx.formatNumber(Math.round((ELL_TO - ELL_FROM + 1) / RATE)) });
  else if (c && c.d > 0 && b.st.g >= c.start - 0.4 && b.st.g < c.end + 0.4) note = tr('ui.chapter.slowedBy', { x: ctx.formatNumber(Math.round(c.d * RATE)) });
  else note = tr('ui.chapter.timeUnquantified');
  ctx.overlay.note(note);
  ctx.overlay.scale(1 / SCENE_UNITS_PER_NM);
}
