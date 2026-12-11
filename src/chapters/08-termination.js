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
  DUR7, DUR8, S8, ELLIPSIS8, erState, buildErScene, disposeErScene, poseEr, chainPath, L, W, N, G, EXIT, MEMBRANE_VIEW, chP, POINTS,
  CYCLES, SIGNAL, RATE, codon, ELL_FROM, ELL_TO, LAST_N, STOP_N, CUT_SITE, LEAD_CODONS,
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
/** Vue depuis la lumière : dans le plan (y, N), un peu au-delà de la membrane (membrane en bas de l'image). */
const LUMEN_VIEW = (() => {
  const d0 = v3(0, 1, 0).addScaledVector(N, -N.y).normalize();
  const a = THREE.MathUtils.degToRad(22);
  return d0.multiplyScalar(Math.cos(a)).addScaledVector(N, Math.sin(a)).normalize().toArray();
})();
/** Vue de la coupure : depuis la lumière, en biais, du côté de Sec61 (le complexe signal peptidase ne la cache pas). */
const CUT_VIEW = MEMBRANE_VIEW.clone().multiplyScalar(0.7).addScaledVector(N, 0.55).addScaledVector(G, 0.55).normalize().toArray();
const sitePts = () => [L.anticodon.E, L.anticodon.A, L.cca.P, L.cca.A, L.ptc.clone().add(v3(0, 0.3, 0)), v3(L.sites.E.x - 0.2, -0.25, 0), v3(L.sites.A.x + 0.35, -0.25, 0), L.ccaAT, L.ccaAT.clone().add(v3(0.45, 0.2, 0.35))].map(W);
const releasePts = () => [...sitePts(), W(L.ccaAT.clone().add(v3(1.0, 0.6, 0.9)))];
const bondPts = () => [L.cca.P, L.cca.A, L.ptc.clone().add(v3(0, 0.3, 0)), L.cca.P.clone().add(v3(-0.1, -0.7, 0)), L.cca.A.clone().add(v3(0.1, -0.7, 0))].map(W);
const channelPts = () => [chP(-1.8, 0, -0.9), chP(1.8, 0, -0.9), chP(0, 0, 2.2), chP(-1.6, 0, 2.0), EXIT.clone().addScaledVector(N, -0.6)];
const recyclePts = () => [chP(-3, 0, -0.45), chP(3, 0, -0.45), chP(0, 0, 2.0), W(v3(0, 0.3, 0)), W(v3(0, 3.0, 0))];
/** Résidus de la partie mûre (25 à 110) à l'instant x du chapitre, et le canal : cadrage de la lumière. */
const lumenPts = (x) => {
  const st = erState(g0 + x), { posAt } = chainPath(st, W(L.cca.P));
  const pts = [chP(-1.0, 0, -0.5), chP(1.0, 0, -0.5)];
  if (posAt) for (let p = SIGNAL.end + 1; p <= LAST_N; p += 4) pts.push(posAt(p, new THREE.Vector3()));
  return pts;
};
const cutPts = () => { const c = CUT_SITE(0); return [c, POINTS.spc, chP(0.6, 0, 0.0), c.clone().addScaledVector(N, 1.0), chP(-0.6, 0, 1.6)]; };

function buildShots(ctx) {
  const F = narrowOf(ctx) ? 0.85 : 1;
  const fk = (at, pts, dir, minDist, margin = 0.06, place = 'cytoplasm') => {
    const k = ctx.camera.fitShot(pts, v3(...dir).normalize(), { minDist: fogSafeDist(ctx, place, minDist * F), maxDist: fogSafeDist(ctx, place, 60), margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const closing = { at: 0, ...erTargetingClosingShot(ctx) };
  // (piste lue seulement après l'ellipse : premier plan dès la coupe)
  const decode = fk(0, sitePts(), DECODE_VIEW, 4.4, 0.08);
  // avant l'ellipse : le plan de fin du chapitre 7 ; après : piste séparée (coupe sous voile)
  const before = [closing];
  const after = [
    decode,
    fk(S.release, releasePts(), DECODE_VIEW, 4.8, 0.06),
    fk(S.hydrolysis - 0.6, bondPts(), BOND_VIEW, 3.6, 0.12),
    fk(S.hydrolysis + 1.6, channelPts(), MEMBRANE_VIEW.toArray(), 5, 0.08),
    fk(S.recycle, recyclePts(), MEMBRANE_VIEW.toArray(), 7, 0.04),
    fk(S.lumen - 2.5, lumenPts(S.lumen + 2), LUMEN_VIEW, 5.5, 0.06, 'erLumen'),
    fk(S.cleave - 0.6, cutPts(), CUT_VIEW, 5, 0.1, 'erLumen'),
    fk(S.proinsulin, lumenPts(DURATION), LUMEN_VIEW, 5.5, 0.06, 'erLumen'),
  ];
  const reducedShots = [after[0], after[0], after[1], after[2], after[4], after[5], after[6], after[7]];
  const views = [...before, ...after].map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { before, after, views, reducedShots };
}

function focusPoint(s, out, reduced = false) {
  // (mouvement réduit : l'étape « derniers codons » est vue au site A, où les codons sont lus)
  if (s < ELLIPSIS8 && !reduced) return out.copy(chP(-0.4, 0, 0.9)).lerp(chP(0.2, 0, 0.1), 0.4);
  out.copy(W(v3(L.sites.A.x * 0.5, 0.75, 0.15)));
  out.lerp(W(L.ptc.clone().lerp(L.cca.P, 0.4)), sm((s - S.hydrolysis + 0.6) / CAMERA_MIN_MOVE) * (1 - sm((s - S.hydrolysis - 1.6) / CAMERA_MIN_MOVE)));
  out.lerp(chP(0, 0, 0.3), sm((s - S.hydrolysis - 1.6) / CAMERA_MIN_MOVE));
  out.lerp(chP(-0.4, 0, 1.6), sm((s - LUMEN_AT) / CAMERA_MIN_MOVE));
  out.lerp(CUT_SITE(0), sm((s - S.cleave + 0.6) / CAMERA_MIN_MOVE) * (1 - sm((s - S.proinsulin) / CAMERA_MIN_MOVE)));
  return out;
}
const focusRange = (s) => (s < ELLIPSIS8 ? 1.0 : s < S.hydrolysis + 1.6 ? 0.8 : s < S.recycle ? 1.0 : s < LUMEN_AT ? 2.2 : 1.4);

const SUBJECT = {
  last: ['chainB', 'trna'], stop: ['mrna', 'trna'], release: ['trna', 'erf1'], hydrolysis: ['erf1', 'trna'],
  recycle: ['ribosome60S', 'ribosome40S'], lumen: ['chainB', 'sec61'], cleave: ['signalPeptidase', 'chainB'], proinsulin: ['chainB'],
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
    b = { group, holder, sc, decor, decorL, ...r, fixed: [], cs: null, ms: null, st: null };
  },

  prepare(ctx, budget = 3) {
    if (b) return true;
    for (const k of ['eef1a', 'eef2', 'erf1', 'erf3', 'sec61', 'srpReceptor', 'signalPeptidase']) if (!prepareFactorGeometry(k, budget)) return false;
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
        [sc.erf1.group, sc.erf3.group, sc.trnas.get(LAST_N).group], [sc.erf1.group, sc.ptc, sc.chain.group], [sc.rib.group, sc.sec61.group],
        [sc.chain.group, sc.sec61.group], [sc.spc.group, sc.chain.group], [sc.chain.group],
      ][bi] ?? [sc.chain.group];
      b.fixed[bi] ??= fitBeatShots(ctx, {
        owners, s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: b.reducedShots[bi],
        maxDist: fogSafeDist(ctx, s >= LUMEN_AT ? 'erLumen' : 'cytoplasm', 60), radius: bi >= 5 ? 3 : bi === 2 || bi === 3 ? 1.6 : 2.2, depth: 2.5,
        pose: (x) => { pose(x); return focusPoint(x, new THREE.Vector3(), true); },
      });
    }
    pose(s);
    if (frame.presence < 1) ctx.style.setPresence(b.group, frame.presence);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      const p = s < ELLIPSIS8 ? trackPose(b.before, s) : trackPose(b.after, s);
      ctx.camera.setShot(v3(...p.position), p.target);
    }
    ctx.camera.setFocus(focusPoint(s, _fp, ctx.reducedMotion), { range: focusRange(s) });
    labels(s, ctx);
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
  incoming109: [loc(C109.start) + 0.3, loc(C109.end) - 0.2],
  incoming110: [loc(C110.start) + 0.3, loc(C110.end) + 0.2],
  stop: [S.stop - 0.4, S.release + 0.8],
  trnaP: [S.stop + 0.6, S.release - 0.2],
  erf1: [S.release + 3.6, S.hydrolysis + 0.4],
  erf3: [S.release + 0.9, S.release + 4.2],
  ggq: [S.hydrolysis - 0.6, S.hydrolysis + 2.6],
  trnaP2: [S.hydrolysis + 1.0, S.recycle - 0.2],
  released: [S.hydrolysis + 1.8, S.recycle + 0.8],
  subunits: [S.recycle + 0.4, LUMEN_AT - 0.4],
  signalMembrane: [S.recycle + 1.2, S.cleave - 0.2],
  lumen: [LUMEN_AT + 1.4, S.cleave - 0.6],
  spc: [S.lumen + 3.6, S.cleave + 2.6],
  cutSite: [S.cleave + 0.6, S.proinsulin - 0.4],
  signalCut: [S.cleave + 2.0, S.cleave + 4.8],
  proinsulin: [S.proinsulin + 0.4, DURATION + 1],
  nPhe: [S.proinsulin + 0.6, DURATION + 1],
  cAsn: [S.proinsulin + 0.8, DURATION + 1],
};
// clés de spécification (er-chapter.js) des fenêtres qui en partagent une
const ALIAS = { incoming109: 'incoming', incoming110: 'incoming', trnaP2: 'trnaP', signalCut: 'signalMembrane' };

function labels(s, ctx) {
  const win = {};
  for (const [k, w] of Object.entries(WIN)) win[k] = w;
  erLabels(ctx, b, s, win, 'termination', ALIAS);
  erBand(ctx, b);
  const tr = ctx.t;
  const c = CYCLES[b.st.el.cycle];
  let note;
  if (s >= ELLIPSIS8 && s < ELLIPSIS8 + 3.4) note = tr('ui.chapter.ellipsisCodons', { from: String(ELL_FROM), to: String(ELL_TO), s: ctx.formatNumber(Math.round((ELL_TO - ELL_FROM + 1) / RATE)) });
  else if (c && c.d > 0 && b.st.g >= c.start - 0.4 && b.st.g < c.end + 0.4) note = tr('ui.chapter.slowedBy', { x: ctx.formatNumber(Math.round(c.d * RATE)) });
  else note = tr('ui.chapter.timeUnquantified');
  ctx.overlay.note(note);
  ctx.overlay.scale(1 / SCENE_UNITS_PER_NM);
}
