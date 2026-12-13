// Chapitre 9 — Repliement, dans la lumière du RE. Raccord sans voile avec le chapitre 8 : la chaîne et
// l'environnement (membrane, Sec61, peptide signal coupé) sont repris à l'identique (er-scene.js, même horloge).
// La proinsuline libre se replie (hélices des chaînes B et A, conformation d'après 1MSO, peptide C en boucle
// flexible stylisée), aidée par une PDI ; trois ponts disulfure se forment dans l'ordre consensus B19–A20, B7–A7,
// A6–A11 (phases.js DISULFIDE_ORDER). docs/SCIENCE.md §3 étape 7, §7.1 n° 10, 13 et 39.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { trackPose, CAMERA_MIN_MOVE } from '../core/math.js';
import { DISULFIDES, REGIONS, SEQUENCES, PREPRO_LENGTH, regionOf } from '../data/insulin.js';
import { createFactor, prepareFactorGeometry, foldedProinsulin, REGION_ROLE, SCENE_UNITS_PER_NM, DISULFIDE_ORDER } from '../molecules/index.js';
import { FACTOR_INFO } from '../molecules/factors.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';
import { terminationClosingShot, TERMINATION_FOCUS, LUMEN_VIEW, LUMEN_VIEW_NARROW } from './08-termination.js';
import { DUR7, DUR8, CLOCK0, erState, buildErScene, disposeErScene, poseErEnv, chainState, setLoopProfile, N, chP, W, EXIT, SIGNAL, LAST_N, codon } from './er-scene.js';

const DURATION = 45;
const PULL_BACK = { lead: 3.6, scale: 1.6 }; // recul de fin de chapitre (s avant la fin, facteur de distance)
const S = { free: 0, collapse: 6.5, b19a20: 13, b7a7: 21, a6a11: 29, folded: 37 };
const BEATS = Object.values(S);
const G_END = DUR7 + DUR8; // horloge commune (er-scene) à la fin du chapitre 8
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ramp = (s, a, b) => sm((s - a) / (b - a));
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const region = (id) => REGIONS.find((r) => r.id === id).prepro;
const B = region('bChain'), A = region('aChain');
const mid = (r) => Math.round((r.start + r.end) / 2);
// pont → étape où il se forme (ordre consensus)
const BOND_BEAT = { 'B19-A20': 'b19a20', 'B7-A7': 'b7a7', 'A6-A11': 'a6a11' };
if (DISULFIDE_ORDER.some((id, k) => S[BOND_BEAT[id]] !== [S.b19a20, S.b7a7, S.a6a11][k])) throw new Error('09-folding : ordre des ponts incohérent');
// geste d'un pont (secondes depuis le début de son étape) : la PDI se place (0–1,4), calme (≥ 1 s), les cystéines
// se rapprochent lentement, puis le pont S–S apparaît
const GAP0 = 0.32;               // écart (unités) de chaque cystéine avant le geste
const CLOSE = [2.6, 4.2];         // rapprochement
const BRIDGE = [4.0, 4.9];        // apparition du pont
const PDI_MOVE = 1.4;
const BRIDGE_WIDTH = 1.8;        // ponts épaissis (DA §2.4 : bâtonnet et halo lisibles)
const SEC61_FADE = [3.0, 8.0];    // Sec61 estompé (secondes du chapitre)
const CHAIN_GAIN = 1.14; // gain de couleur des perles de la chaîne (compensation du lieu)
const bondBeat = (bi) => bi >= 2 && bi <= 4; // étapes des trois ponts (b19a20, b7a7, a6a11)
const PDI_SCALE = 0.7; // PDI stylisée, réduite : la proinsuline reste le sujet
const PDI_SITE = FACTOR_INFO.pdi.anchors.activeSiteA;
const BEAD_CLEAR = 0.34; // rayon (unités) autour d'un point du pont où une perle le cache

let b = null;
let pre = null;

// ── Géométrie (fonction de la mise en page : profil de la boucle du chapitre 8) ───────────────────────────────
/** Indices (0 = résidu 1 de la préproinsuline) de la partie mûre. */
const MATURE = Array.from({ length: LAST_N - SIGNAL.end }, (_, k) => SIGNAL.end + k);
const viewOf = (narrow) => v3(...(narrow ? LUMEN_VIEW_NARROW : LUMEN_VIEW)).normalize();

/** Orientation de la proinsuline repliée : les trois ponts vus en travers, sans résidu devant eux, boucle C de côté. */
function orient(F, V) {
  const q = new THREE.Quaternion(), e = new THREE.Euler(), P = F.map(() => new THREE.Vector3());
  const d = new THREE.Vector3(), m = new THREE.Vector3();
  const C = region('cPeptide');
  let best = null, bs = -Infinity;
  for (let a = 0; a < 8; a++) for (let bb = 0; bb < 6; bb++) for (let c = 0; c < 8; c++) {
    q.setFromEuler(e.set((a * Math.PI) / 4, (bb * Math.PI) / 6, (c * Math.PI) / 4));
    for (const i of MATURE) P[i].copy(F[i]).applyQuaternion(q);
    let score = 0;
    for (const bd of DISULFIDES) {
      const i = bd.prepro[0] - 1, j = bd.prepro[1] - 1;
      score -= 2 * Math.abs(d.subVectors(P[j], P[i]).normalize().dot(V));
      // résidus devant le milieu du pont et devant chacune des deux cystéines
      for (const [c, w] of [[-1, 1.5], [i, 1], [j, 1]]) {
        if (c < 0) m.copy(P[i]).add(P[j]).multiplyScalar(0.5); else m.copy(P[c]);
        for (const r of MATURE) {
          if (r === i || r === j) continue;
          d.subVectors(P[r], m);
          const z = d.dot(V);
          if (z > 0.05 && d.addScaledVector(V, -z).length() < 0.4) score -= w;
        }
      }
    }
    // boucle C : pas devant le cœur
    let cz = 0;
    for (let p = C.start; p <= C.end; p++) cz += P[p - 1].dot(V);
    score -= 0.4 * Math.max(0, cz / (C.end - C.start + 1));
    if (score > bs) { bs = score; best = q.clone(); }
  }
  return best;
}

function buildGeometry(narrow) {
  setLoopProfile(narrow);
  const V = viewOf(narrow);
  // boucle de la fin du chapitre 8 (sans agitation) : positions de départ
  const st0 = erState(G_END);
  const cs0 = { ...chainState(st0), motion: 0, wiggle: 0 };
  delete cs0.posAt;
  return { V, narrow, cs0 };
}

/** Positions de départ (boucle) et d'arrivée (repliée), ponts, poses de la PDI. */
export function layoutOf(chain, narrow) {
  const { V, cs0 } = buildGeometry(narrow);
  chain.update({ ...cs0, fold: 0 });
  const LOOP = Array.from({ length: PREPRO_LENGTH }, (_, i) => chain.residuePosition(i, { ...cs0, fold: 0 }, new THREE.Vector3()));
  const F = foldedProinsulin({ firstPrepro: 1, scale: 'beads' });
  const q = orient(F, V);
  const loopC = MATURE.reduce((acc, i) => acc.add(LOOP[i]), new THREE.Vector3()).multiplyScalar(1 / MATURE.length);
  // (un peu plus loin de la membrane que la boucle : la proinsuline s'en écarte en se repliant)
  const C0 = loopC.clone().addScaledVector(N, 0.5);
  const FOLD = LOOP.map((p, i) => (i < SIGNAL.end ? p.clone() : F[i].clone().applyQuaternion(q).add(C0)));
  const core = [...range(B.start, B.end), ...range(A.start, A.end)].map((p) => FOLD[p - 1]);
  const FC = core.reduce((acc, p) => acc.add(p), new THREE.Vector3()).multiplyScalar(1 / core.length);
  const right = new THREE.Vector3(0, 1, 0).cross(V.clone().negate()).normalize(); // droite de l'image (caméra le long de −V)
  const up0 = new THREE.Vector3().crossVectors(V.clone().negate(), right).negate();
  // perles devant un pont (deux cystéines, et quatre points le long du bâtonnet), vu selon dv
  const occluders = (dv, pairs) => {
    let occ = 0;
    const pt = new THREE.Vector3(), dd = new THREE.Vector3();
    for (const [i, j] of pairs) for (const u of [0, 0.25, 0.5, 0.75, 1]) {
      pt.copy(FOLD[i]).lerp(FOLD[j], u);
      for (const r of MATURE) {
        if (r === i || r === j) continue;
        dd.subVectors(FOLD[r], pt);
        const z = dd.dot(dv);
        if (z > 0.02 && dd.addScaledVector(dv, -z).length() < BEAD_CLEAR) occ += u === 0.5 ? 2 : 1;
      }
      // pont vu en bout : il se réduit à un point
    }
    // (pénalité forte : un pont à 35–55° de l'axe de vue se lisait comme un moignon ; revue D5 passe 2)
    for (const [i, j] of pairs) occ += 12 * Math.abs(FOLD[j].clone().sub(FOLD[i]).normalize().dot(dv)) ** 2;
    return occ;
  };
  // vue la plus proche de V (± 45°) où aucune perle ne cache le pont
  // (plusieurs ponts : le plus caché compte triple, sinon un pont reste derrière les perles ; recherche plus
  // large ; revue D5 passe 2 : B19–A20 caché au plan « proinsuline repliée »)
  const searchView = (pairs, [yMax, pMax] = [35, 25]) => {
    let best = V.clone(), bs = Infinity;
    for (let ya = -yMax; ya <= yMax; ya += 5) for (let pa = -pMax; pa <= pMax; pa += 5) {
      const dv = V.clone().applyAxisAngle(up0, THREE.MathUtils.degToRad(ya)).applyAxisAngle(right, THREE.MathUtils.degToRad(pa));
      const each = pairs.map((pr) => occluders(dv, [pr]));
      const sc = each.reduce((x, y) => x + y, 0) + (pairs.length > 1 ? 2 * Math.max(...each) : 0) + 0.06 * (Math.abs(ya) + Math.abs(pa)) / 10;
      if (sc < bs) { bs = sc; best = dv; }
    }
    return best;
  };
  // (A6–A11, dernier pont : recherche plus étroite, le mouvement depuis la vue de B7–A7 reste sous 30°/s)
  const viewFor = (i, j, last) => searchView([[i, j]], last ? [40, 30] : [50, 35]);
  const bonds = DISULFIDES.map((bd, index) => {
    const i = bd.prepro[0] - 1, j = bd.prepro[1] - 1;
    const view = viewFor(i, j, bd.id === DISULFIDE_ORDER[DISULFIDE_ORDER.length - 1]);
    const rightB = new THREE.Vector3(0, 1, 0).cross(view.clone().negate()).normalize();
    const upB = new THREE.Vector3().crossVectors(view.clone().negate(), rightB).negate();
    const m = FOLD[i].clone().add(FOLD[j]).multiplyScalar(0.5);
    const axis = FOLD[j].clone().sub(FOLD[i]).normalize();
    // côté extérieur, dans le plan de l'image : la PDI s'y pose sans cacher le pont
    const out = m.clone().sub(FC);
    out.addScaledVector(view, -out.dot(view));
    if (out.lengthSq() < 1e-6) out.copy(rightB);
    out.normalize();
    const yAxis = out.clone().negate();
    const zAxis = view.clone().addScaledVector(yAxis, -view.dot(yAxis)).normalize();
    const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
    const pq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
    // site actif (CGHC) d'un bras de la PDI au contact du pont, côté extérieur
    const grip = PDI_SITE.clone().multiplyScalar(PDI_SCALE).applyQuaternion(pq);
    // (juste derrière le plan du pont : elle le touche sans le cacher)
    const pos = m.clone().addScaledVector(out, 0.1).addScaledVector(view, -0.28).sub(grip);
    // étiquette du pont : perpendiculaire (image) à la direction de la PDI, du côté droit (hors du panneau)
    let lx = -out.dot(upB), ly = out.dot(rightB);
    if (lx < 0) { lx = -lx; ly = -ly; }
    const ln = Math.hypot(lx, ly) || 1;
    const tagDir = [lx / ln, -ly / ln]; // (px : y vers le bas)
    // A6–A11 : seule la cystéine A11 se déplace (A6, voisine de A7, déjà pontée, reste en place)
    const oneSide = bd.id === 'A6-A11';
    return { ...bd, index, i, j, m, axis, out, pos, q: pq, view, beat: BOND_BEAT[bd.id], oneSide, tagDir, iRight: FOLD[i].clone().sub(FOLD[j]).dot(rightB) > 0 };
  });
  const order = DISULFIDE_ORDER.map((id) => bonds.find((x) => x.id === id));
  const first = order[0], last = order[order.length - 1];
  // plan « proinsuline repliée » : les trois ponts visibles à la fois
  const foldedView = searchView(bonds.map((x) => [x.i, x.j]), [55, 40]);
  // pont le moins caché dans ce plan : ancre de l'étiquette « 3 ponts disulfure »
  const shownBond = bonds.reduce((m, x) => (occluders(foldedView, [[x.i, x.j]]) < occluders(foldedView, [[m.i, m.j]]) ? x : m), bonds[0]);
  return {
    V, narrow, LOOP, FOLD, FC, C0, bonds, order, foldedView, shownBond,
    // (arrivée du fond de la lumière, côté opposé à la membrane : la PDI ne sort pas du translocon ; elle apparaît
    // loin derrière, dans le brouillard, et s'approche : pas de matérialisation au milieu de l'image, revue C6 R-09)
    pdiOff: first.pos.clone().addScaledVector(N, 4).addScaledVector(first.out, 2).addScaledVector(V, -9),
    pdiAway: last.pos.clone().addScaledVector(last.out, 7).addScaledVector(V, -1.0),
  };
}
function range(a, z) { return Array.from({ length: z - a + 1 }, (_, k) => a + k); }

// ── État (fonction pure du temps, pour une mise en page donnée) ───────────────────────────────────────────────
const FOLD_AT = S.collapse + 0.4, FOLD_DUR = 4.2;
// (retard continu le long de la chaîne : B d'abord, A ensuite, la boucle C en dernier, son milieu plus tard)
const delayOf = (p) => (p <= B.end ? 0.3 * (p - B.start) / (B.end - B.start)
  : p >= A.start ? 0.5 + 0.2 * (p - A.start) / (A.end - A.start)
    : 0.3 + 0.2 * (p - B.end) / (A.start - B.end) + 0.8 * Math.sin(Math.PI * (p - B.end) / (A.start - B.end)));
/** Avancement du repliement du résidu p (préproinsuline). */
const foldOf = (s, p) => (p <= SIGNAL.end ? 0 : ramp(s, FOLD_AT + delayOf(p), FOLD_AT + delayOf(p) + FOLD_DUR));
/** Écart restant (0..1) entre les deux cystéines d'un pont. */
const gapOf = (s, beat) => 1 - ramp(s, S[beat] + CLOSE[0], S[beat] + CLOSE[1]);
/** Avancement de chaque pont (ordre de DISULFIDES). */
export const bridgesAt = (s) => DISULFIDES.map((bd) => ramp(s, S[BOND_BEAT[bd.id]] + BRIDGE[0], S[BOND_BEAT[bd.id]] + BRIDGE[1]));
const FALL = [1, 0.75, 0.5, 0.25];
/** Cystéines teintées « soufre » : celles des ponts dont le geste a commencé (elles le restent). */
const accentAt = (s) => DISULFIDES.filter((bd) => s >= S[BOND_BEAT[bd.id]] + 0.4).flatMap((bd) => bd.prepro);
/** Perles un peu réduites une fois la chaîne repliée (les hélices se lisent ; peptide signal compris, à l'écart). */
const BEAD_FOLDED = 0.82;
const beadScaleAt = (s) => 1 - (1 - BEAD_FOLDED) * ramp(s, FOLD_AT + 1, FOLD_AT + FOLD_DUR + 1);

const _o = new THREE.Vector3(), _w = new THREE.Vector3();
export function chainTargets(s, g, out) {
  for (let i = 0; i < PREPRO_LENGTH; i++) {
    const p = i + 1;
    const w = foldOf(s, p);
    out[i].copy(g.LOOP[i]);
    if (w <= 0) continue;
    out[i].lerp(g.FOLD[i], w);
    // trajet en arc (vers l'extérieur puis vers le cœur) : la chaîne se replie, elle ne glisse pas en ligne droite
    _o.subVectors(g.LOOP[i], g.C0).normalize();
    out[i].addScaledVector(_o, 0.5 * Math.sin(Math.PI * w));
    // cystéines encore écartées (ponts à venir), voisines comprises
    for (const bd of g.bonds) {
      const k = gapOf(s, bd.beat) * GAP0 * w;
      if (k <= 0) continue;
      const di = Math.abs(i - bd.i), dj = Math.abs(i - bd.j);
      if (!bd.oneSide && di < FALL.length) out[i].addScaledVector(bd.axis, -k * FALL[di]);
      if (dj < FALL.length) out[i].addScaledVector(bd.axis, (bd.oneSide ? 2 : 1) * k * FALL[dj]);
    }
  }
  return out;
}

const _q = new THREE.Quaternion();
/** Pose de la PDI : arrivée (décélération), passage d'un pont à l'autre, départ. Renvoie la présence (0..1). */
export function pdiPose(s, g, group) {
  const [b1, b2, b3] = g.order;
  const x = clamp01((s - (S.collapse + 1.5)) / 3.0), e = 1 - (1 - x) ** 3;
  const pos = group.position.copy(g.pdiOff).lerp(b1.pos, e);
  group.quaternion.copy(b1.q);
  for (const [from, to] of [[b1, b2], [b2, b3]]) {
    const k = ramp(s, S[to.beat], S[to.beat] + PDI_MOVE);
    if (k <= 0) continue;
    // (arc vers l'extérieur : elle contourne la molécule)
    pos.copy(from.pos).lerp(to.pos, k).addScaledVector(_w.copy(from.out).add(to.out).normalize(), 0.6 * Math.sin(Math.PI * k));
    group.quaternion.copy(from.q).slerp(to.q, k);
  }
  const away = clamp01((s - (S.folded + 0.6)) / 3.0);
  if (away > 0) pos.copy(b3.pos).lerp(g.pdiAway, away * away);
  return Math.min(ramp(s, S.collapse + 1.5, S.collapse + 2.1), 1 - ramp(s, S.folded + 3.0, S.folded + 3.6));
}

// ── Plans ─────────────────────────────────────────────────────────────────────────────────────────────────────
function pdiPts(g, bd) { return [v3(-0.6, 0.6, 0), v3(0.6, 0.6, 0), v3(0, -0.4, 0)].map((p) => p.multiplyScalar(PDI_SCALE).applyQuaternion(bd.q).add(bd.pos)); }
// plan « proinsuline repliée » : sujet décalé vers la droite (en NDC, ≈ 70 px à 1440 px de large) : la boucle C,
// qui déborde du cadrage, ne passe plus sous le panneau (revue C6 R-11)
const FOLDED_SHIFT = 0.1;
const BOND_LEAD = 2.5;
function buildShots(ctx, g) {
  const narrow = g.narrow;
  const shiftRight = (k, ndc) => {
    if (!ndc) return k;
    const d = v3(...k.dir).normalize(), x = v3(0, 1, 0).cross(d).normalize();
    const w = ndc * k.dist * Math.tan(THREE.MathUtils.degToRad(17)) * (ctx.camera.camera?.aspect ?? 1.6);
    return { ...k, target: v3(...k.target).addScaledVector(x, -w).toArray() };
  };
  const fk = (at, pts, minDist, margin = 0.08, dir = g.V) => {
    const k = ctx.camera.fitShot(pts, dir, { minDist: fogSafeDist(ctx, 'erLumen', minDist), maxDist: fogSafeDist(ctx, 'erLumen', 60), margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const closing = { at: 0, ...terminationClosingShot(ctx) };
  const mature = MATURE.map((i) => g.FOLD[i]);
  const core = [...range(B.start, B.end), ...range(A.start, A.end)].map((p) => g.FOLD[p - 1]);
  const [b1, b2, b3] = g.order;
  const keys = [
    closing,
    // (repliement : la proinsuline entière et la PDI qui arrive)
    fk(S.collapse + 2.2, [...mature, ...pdiPts(g, b1)], 4, 0.06, b1.view),
    // (ponts : le cœur (chaînes B et A) et la PDI, plus serrés ; la boucle C peut déborder)
    fk(S.b19a20 - 1.4, [...core, ...pdiPts(g, b1)], 3.4, narrow ? 0.1 : 0.2, b1.view),
    // (départ 2,5 s avant l'étape, 0,6 s après la formation du pont précédent : le mouvement, long quand les deux
    // vues sont éloignées, est fini avant le rapprochement des cystéines ; revue D5 passe 2)
    fk(S.b7a7 - BOND_LEAD, [...core, ...pdiPts(g, b2)], 3.4, narrow ? 0.1 : 0.2, b2.view),
    { ...fk(S.a6a11 - BOND_LEAD, [...core, ...pdiPts(g, b3)], 3.4, narrow ? 0.1 : 0.2, b3.view), maxRate: 21 },
    // (proinsuline repliée : le cœur et ses trois ponts, le début de la boucle C ; la boucle peut déborder)
    shiftRight(fk(S.folded - 0.4, [...core, ...range(B.end + 1, B.end + 8).map((p) => g.FOLD[p - 1]), ...range(A.start - 8, A.start - 1).map((p) => g.FOLD[p - 1])], 3.4, narrow ? 0.1 : 0.14, g.foldedView), narrow ? 0 : FOLDED_SHIFT),
  ];
  // recul avant le voile vers la vésicule du chapitre 10 : le saut d'échelle s'annonce (revue D5 passe 3)
  const last = keys[keys.length - 1];
  keys.push({ ...last, at: DURATION - PULL_BACK.lead, dist: last.dist * PULL_BACK.scale });
  const views = keys.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { keys, views };
}

const _fp = new THREE.Vector3();
function focusPoint(s, g, out, reduced = false) {
  out.copy(TERMINATION_FOCUS.point);
  const step = (a, w) => (reduced ? +(s >= a) : ramp(s, a - w / 2, a + w / 2));
  out.lerp(g.FC, reduced ? +(s >= S.collapse) : ramp(s, S.collapse + 1, S.collapse + 1 + CAMERA_MIN_MOVE));
  for (const bd of g.order) out.lerp(bd.m, step(S[bd.beat], 1.2));
  out.lerp(g.FC, step(S.folded, 1.2));
  return out;
}
const R0 = TERMINATION_FOCUS.range; // (zone nette de la fin du chapitre 8 : raccord)
const focusRange = (s) => R0 + (2.2 - R0) * ramp(s, S.collapse + 1, S.collapse + 3) + (1.5 - 2.2) * ramp(s, S.b19a20 - 0.6, S.b19a20 + 0.6) + (2.2 - 1.5) * ramp(s, S.folded - 0.6, S.folded + 0.6);

// sujet de chaque étape : le premier rôle est le rôle principal
// (les perles de la chaîne ont le rôle chainB, couleur par région par instance)
const SUBJECT = { free: ['chainB'], collapse: ['chainB', 'pdi'], b19a20: ['chainB', 'disulfide', 'pdi'], b7a7: ['chainB', 'disulfide', 'pdi'], a6a11: ['chainB', 'disulfide', 'pdi'], folded: ['chainB', 'disulfide'] };
const cysParams = (id) => { const bd = DISULFIDES.find((x) => x.id === id); return { a: bd.chain[0], b: bd.chain[1], ia: String(bd.prepro[0]), ib: String(bd.prepro[1]) }; };
// ponts entre les chaînes A et B, et pont interne à la chaîne A (§2.4)
const BOND_COUNT = { n: String(DISULFIDES.length), inter: String(DISULFIDES.filter((x) => x.type === 'interchain').length), intra: String(DISULFIDES.filter((x) => x.type === 'intrachain').length) };
const BEAT_PARAMS = {
  free: { n: String(LAST_N - SIGNAL.end) },
  collapse: {},
  b19a20: cysParams('B19-A20'),
  b7a7: cysParams('B7-A7'),
  a6a11: cysParams('A6-A11'),
  folded: BOND_COUNT,
};

export const FOLDING_STEPS = S;
export default {
  ...manifestEntry('folding'),
  duration: DURATION,
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  cheats: ['foldingStylized', 'proinsulinFold', 'aminoAcidBeads', 'factorsStylized', 'membranesStylized'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:folding';
    root.add(group);
    const holder = new THREE.Group();
    holder.name = 'folding-molecules';
    holder.userData.noPresence = true; // copie exacte de la fin du chapitre 8 : pleinement présente au raccord
    root.add(holder);
    const target = pre?.target ?? Array.from({ length: PREPRO_LENGTH }, () => new THREE.Vector3());
    const sc = pre?.sc ?? buildErScene(style, { lumenOnly: true, chainFolded: target });
    holder.add(sc.mol, sc.env);
    // comme à la fin du chapitre 8 : ribosomes arrimés et leurs translocons retirés (côté cytosol, derrière la membrane)
    for (const n of ['er:40S', 'er:60S', 'er:sec61']) { const o = sc.er.group.getObjectByName(n); if (o) o.visible = false; }
    const pdi = pre?.pdi ?? createFactor(style, 'pdi', { seed: 2101 });
    pdi.group.scale.setScalar(PDI_SCALE);
    group.add(pdi.group);
    const g = layoutOf(sc.chain, narrowOf(ctx));
    const r = buildShots(ctx, g);
    const decor = pre?.decor ?? lumenDecor(ctx, r.views, g);
    pre = null;
    group.add(decor.group);
    // « Dans la scène »
    for (const [o, k] of sc.chain.pickables) ctx.picking.register(o, k);
    for (const [o, k] of pdi.pickables) ctx.picking.register(o, k);
    for (const [o, k] of sc.er.pickables) ctx.picking.register(o, k);
    for (const [o, k] of sc.sec61.pickables) ctx.picking.register(o, k);
    ctx.picking.register(sc.plug, 'molecules.items.sec61');
    for (const m of sc.gateRods) ctx.picking.register(m, 'molecules.items.sec61');
    // Sec61 (déjà vu au chapitre 8) : passe à la teinte « molécule déjà vue » du style, la proinsuline reste le sujet
    const known = [];
    sc.sec61.group.parent?.traverse((o) => {
      const u = o.material?.uniforms?.uColor, role = o.material?.userData?.role;
      if (!o.isMesh || !u || role !== 'sec61') return;
      // (désaturée de moitié, même clarté : la teinte « déjà vue » du style, §2.1, réglages propres du rôle compris)
      const from = u.value.clone(), l = from.r * 0.2126 + from.g * 0.7152 + from.b * 0.0722;
      known.push({ u, from, to: from.clone().lerp(new THREE.Color(l, l, l), 0.5) });
    });
    b = { group, holder, sc, pdi, decor, target, g, ...r, fixed: [], known };
  },

  prepare(ctx, budget = 3) {
    if (b) return true;
    for (const k of ['sec61', 'sec61Core', 'signalPeptidase', 'srpReceptor', 'pdi']) if (!prepareFactorGeometry(k, budget)) return false;
    pre ??= {};
    if (!pre.sc) { pre.target = Array.from({ length: PREPRO_LENGTH }, () => new THREE.Vector3()); pre.sc = buildErScene(ctx.style, { lumenOnly: true, chainFolded: pre.target }); return false; }
    if (!pre.pdi) { pre.pdi = createFactor(ctx.style, 'pdi', { seed: 2101 }); return false; }
    if (!pre.decor) { const g = layoutOf(pre.sc.chain, narrowOf(ctx)); pre.decor = lumenDecor(ctx, buildShots(ctx, g).views, g); return false; }
    if (!pre.compiled && ctx.precompile) {
      const grp = new THREE.Group();
      grp.children.push(pre.sc.mol, pre.sc.env, pre.pdi.group, pre.decor.group);
      pre.compiled = ctx.precompile(grp);
      grp.children.length = 0;
      return false;
    }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    b.g = layoutOf(b.sc.chain, narrowOf(ctx));
    Object.assign(b, buildShots(ctx, b.g), { fixed: [] });
  },

  reducedCuts() { return b ? cutsOf(b.fixed) : []; },
  shotFits() { return b ? b.keys.map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    const pose = (x) => {
      const st = erState(G_END + x);
      // membrane du RE atténuée tant que la PDI travaille (fond clair derrière elle : contraste ≥ 3:1 sans auréole)
      st.erDim = ramp(x, S.collapse, S.collapse + 1.5) * (1 - ramp(x, S.folded, S.folded + 1.5));
      poseErEnv(b.sc, st, ctx);
      chainTargets(x, b.g, b.target);
      b.cs = {
        time: CLOCK0 + G_END + x, motion: ctx.motion, fold: 1, visible: PREPRO_LENGTH, wiggle: 0.01, colorBy: 'region',
        cut: [SIGNAL.end], bridges: bridgesAt(x), beadScale: beadScaleAt(x), bridgeWidth: BRIDGE_WIDTH, accent: accentAt(x),
        hide: [{ from: SIGNAL.start, to: SIGNAL.end, amount: 0.3 }], dim: [{ from: SIGNAL.start, to: SIGNAL.end, amount: 0.75 }],
      };
      b.sc.chain.update(b.cs);
      b.pdiK = pdiPose(x, b.g, b.pdi.group);
      b.pdi.update({ time: CLOCK0 + G_END + x, motion: ctx.motion * 0.5 });
      b.pdi.group.visible = b.pdiK > 0.01;
      b.decor.update(x, ctx.motion);
      const kk = ramp(x, 0.6, 3.6);
      for (const k of b.known) k.u.value.copy(k.from).lerp(k.to, kk);
      return b.cs;
    };
    if (ctx.reducedMotion) {
      // ponts B7–A7 et A6–A11 sur grand écran : plan fixe serré (la molécule n'occupait que 28 % de la hauteur) ;
      // écran étroit : le plan large tient déjà le sujet (le serrer le fait passer sous l'interface)
      const tightBond = (k) => (k === 3 || k === 4) && !narrowOf(ctx);
      const owners = [[b.sc.chain.group], [b.sc.chain.group, b.pdi.group], [b.sc.chain.group, b.pdi.group], [b.sc.chain.group, b.pdi.group], [b.sc.chain.group, b.pdi.group], [b.sc.chain.group]][bi];
      const key = trackPose(b.keys, Math.min(DURATION, (BEATS[bi + 1] ?? DURATION) - 0.2));
      b.fixed[bi] ??= fitBeatShots(ctx, {
        owners, s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: { dir: key.dir, dist: key.dist },
        maxDist: fogSafeDist(ctx, 'erLumen', 60), radius: bi === 0 ? 6 : tightBond(bi) ? 3 : 5, depth: tightBond(bi) ? 2 : 3,
        pose: (x) => { pose(x); return focusPoint(x, b.g, new THREE.Vector3(), true); },
      });
    }
    pose(s);
    ctx.style.setPresence(b.pdi.group, b.pdiK * frame.presence);
    // Sec61 (déjà vu, flou au bord du cadre ou sous l'interface) : estompé une fois la chaîne repliée sur elle-même
    b.sc.sec61.group.userData.fade = b.sc.plug.userData.fade = 1 - ramp(s, SEC61_FADE[0], SEC61_FADE[1]);
    // (repris à l'identique du chapitre 8, sous le support noPresence : présence pleine au raccord, seul le fondu
    // propre compte ; revue C6 C10-01)
    ctx.style.setPresence(b.sc.sec61.group, 1);
    ctx.style.setPresence(b.sc.plug, 1);
    // lumière de la lumière du RE : la chaîne B sortait plus sombre que son hex (clarté 0,73 pour 0,77, revue C6
    // C10-07) ; gain de couleur des perles, en fondu après le raccord (pas de saut avec le chapitre 8)
    const gain = 1 + (CHAIN_GAIN - 1) * ramp(s, 0.5, 2.5);
    b.sc.chain.group.traverse((o) => { const u = o.isInstancedMesh && !o.material?.userData?.role?.startsWith('disulfide') && o.material?.uniforms?.uGain; if (u) u.value = gain; });
    if (frame.presence < 1) ctx.style.setPresence(b.decor.group, frame.presence);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      const p = trackPose(b.keys, s);
      ctx.camera.setShot(v3(...p.position), p.target);
    }
    // mouvement réduit, ponts : plan fixe serré sur la paire, champ net resserré d'autant
    const bi2 = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    ctx.camera.setFocus(focusPoint(s, b.g, _fp, ctx.reducedMotion), { range: ctx.reducedMotion && bondBeat(bi2) ? Math.min(focusRange(s), 1.6) : focusRange(s) });
    if (!frame.outgoing) labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    b.pdi.dispose();
    disposeErScene(b.sc);
    b.holder.removeFromParent();
    b.group.removeFromParent();
    b = null;
  },
};

/** Foule de la lumière (comme au chapitre 8), sans rien autour de la proinsuline qui se replie. */
function lumenDecor(ctx, views, g) {
  const R = 60;
  const avoid = [
    { center: chP(0, 0, -(R - 0.6)).toArray(), radius: R },
    { center: W(v3(0, 1.5, 0)).toArray(), radius: 6 },
    { center: EXIT.toArray(), radius: 3 },
    { center: g.C0.toArray(), radius: 5 },
  ];
  return ctx.style.createDecor({ seed: 1906, center: chP(0, 0, 3).toArray(), crowd: 50, views, foreground: g.narrow ? 0 : 1, avoid });
}

// ── Étiquettes, bandeau, temps ────────────────────────────────────────────────────────────────────────────────
const fade = (s, a, z, w = 0.5) => sm((s - a) / w) * (1 - sm((s - (z - w)) / w));
// chaînes nommées au début de chaque plan de pont : ≥ 2,8 s lisibles (fondus de 0,5 s compris), puis les cystéines
const CHAIN_LABEL = 3.3;
const WIN = {
  // (suite des étiquettes de la fin du chapitre 8 : mêmes ancres au raccord)
  proinsulin: [-1, S.collapse + 1.6],
  // (chaînes nommées au début de chaque plan de pont, avant les cystéines : en deutéranopie, vert et orange se
  // rapprochent ; revue C6 C10-08)
  chainB: [-1, S.b19a20 + CHAIN_LABEL],
  chainA: [-1, S.b19a20 + CHAIN_LABEL],
  pdi: [S.collapse + 1.9, S.b19a20 + 2.4],
};
for (const id of DISULFIDE_ORDER) {
  const a = S[BOND_BEAT[id]], z = [...BEATS, DURATION].find((x) => x > a);
  if (a > S.b19a20) { WIN[`chainB:${id}`] = [a, a + CHAIN_LABEL]; WIN[`chainA:${id}`] = [a, a + CHAIN_LABEL]; }
  WIN[`cysI:${id}`] = [a + CHAIN_LABEL, z - 0.3];
  WIN[`cysJ:${id}`] = [a + CHAIN_LABEL + 0.1, z - 0.3];
  WIN[`bond:${id}`] = [a + BRIDGE[0] + 0.3, z - 0.2];
}
Object.assign(WIN, { folded: [S.folded + 0.3, DURATION + 1], cLoop: [S.folded + 0.7, DURATION + 1], bonds: [S.folded + 1.1, DURATION + 1] });
// (pendant le premier pont, la PDI garde son nom jusqu'à l'apparition de l'étiquette du pont : au plus 3)
WIN.pdi[1] = Math.min(WIN.pdi[1], WIN['bond:B19-A20'][0]);

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function labels(s, ctx) {
  const tr = ctx.t, pal = ctx.style.palette, narrow = narrowOf(ctx);
  const L_ = (k, p) => tr(`chapters.folding.labels.${k}`, p);
  const res = (p, out) => b.sc.chain.residuePosition(p - 1, b.cs, out);
  const ON_CHAIN = 'chainB';
  // cœur replié (une perle sur deux des chaînes B et A) : pastilles posées hors de sa boîte écran
  // (avec la PDI quand elle est là : une pastille ne naît pas sur elle ; ses points glissent depuis le centre du
  // cœur selon sa présence : boîte continue, pas de saut de pastille quand elle arrive ou repart)
  // (étiquettes du plan replié : sans la PDI, qui s'en va ; sa boîte, emportée au loin, faisait courir la pastille)
  // (pastilles des chaînes hors du cœur une fois le repliement avancé : à 2 s, le tracé irrégulier de la boucle
  // n'était pas encore ramassé, la pastille de la chaîne A sautait de 50 px ; à 3 s, ≤ 34 px ; revue D5 passe 4 suite)
  const CLEAR_AFTER = 3;
  const coreClear = (withPdi = true) => {
    const pts = [...range(B.start, B.end), ...range(A.start, A.end)].filter((p) => p % 2 === 0).map((p) => res(p, new THREE.Vector3()));
    const k = withPdi && b.pdi.group.visible ? clamp01(b.pdiK) : 0;
    if (k > 0) {
      const c = pts.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
      for (const q of [[0, 0, 0], [0.8, 0, 0], [-0.8, 0, 0], [0, 0.8, 0], [0, -0.8, 0]]) pts.push(c.clone().lerp(b.pdi.group.localToWorld(new THREE.Vector3(...q)), k));
    }
    return pts;
  };
  const spec = {
    // (mêmes ancres et décalages qu'à la fin du chapitre 8, er-chapter.js)
    proinsulin: () => ({ p: res(narrow ? mid(region('cPeptide')) : 60, _a), text: tr('chapters.termination.labels.proinsulin', { n: String(LAST_N - SIGNAL.end) }), o: { dx: narrow ? 30 : 110, dy: narrow ? 50 : -40, expect: ON_CHAIN } }),
    chainB: () => ({ p: res(mid(B), _a), text: tr('chapters.termination.labels.chainB'), o: { dx: narrow ? -40 : -90, dy: -40, expect: ON_CHAIN, ...(s > S.collapse + CLEAR_AFTER && { clear: coreClear() }) } }),
    chainA: (at = mid(A)) => ({ p: res(at, _a), text: tr('chapters.termination.labels.chainA'), o: { dx: narrow ? 40 : 90, dy: 40, expect: ON_CHAIN, ...(s > S.collapse + CLEAR_AFTER && { clear: coreClear() }) } }),
    pdi: () => b.pdi.group.visible && { p: b.pdi.group.localToWorld(_a.set(0, -0.3, 0)), text: L_('pdi'), o: { dx: narrow ? 40 : 100, dy: 70, expect: 'pdi', clear: coreClear(), side: 'bottom' } },
    folded: () => ({ p: res(mid(B), _a), text: L_('folded'), o: { dx: narrow ? -40 : -100, dy: -50, expect: ON_CHAIN, clear: coreClear(false) } }),
    cLoop: () => ({ p: res(region('cPeptide').start + 3, _a), text: L_('cLoop'), o: { dx: narrow ? 40 : 100, dy: -40, expect: ON_CHAIN, clear: coreClear(false) } }),
    bonds: () => { const bd = b.g.shownBond; return { p: _a.copy(res(bd.prepro[0], _a)).add(res(bd.prepro[1], _b)).multiplyScalar(0.5), text: L_('bonds', { n: String(DISULFIDES.length) }), o: { dx: narrow ? 60 : 100, dy: narrow ? 80 : 50, expect: `disulfide|${ON_CHAIN}|aaCysteine`, clear: coreClear(false) } }; },
  };
  for (const bd of b.g.bonds) {
    const side = (right) => (right ? 1 : -1) * (narrow ? 70 : 130);
    const cys = (p, right, up) => ({ p: res(p, _a), text: L_('cys', { label: codon(p).chainLabel }), o: { dx: side(right), dy: up ? -48 : 48, color: pal.aaCysteine, expect: `${ON_CHAIN}|aaCysteine`, clear: coreClear() } });
    spec[`cysI:${bd.id}`] = () => cys(bd.prepro[0], bd.iRight, true);
    spec[`cysJ:${bd.id}`] = () => cys(bd.prepro[1], !bd.iRight, false);
    spec[`bond:${bd.id}`] = () => ({ p: _a.copy(res(bd.prepro[0], _a)).add(res(bd.prepro[1], _b)).multiplyScalar(0.5), text: L_('bond', { a: bd.chain[0], b: bd.chain[1] }), o: { kind: 'tag', dx: bd.tagDir[0] * (narrow ? 90 : 160), dy: bd.tagDir[1] * (narrow ? 90 : 160), expect: `disulfide|disulfideHalo|${ON_CHAIN}|aaCysteine`, clear: coreClear() } });
  }
  // (écran étroit : aux plans des ponts 2 et 3, le milieu de la chaîne A sort à gauche du cadre : ancre sur A5 ;
  // la première fenêtre garde le milieu, comme l'étiquette du chapitre précédent qu'elle prolonge)
  for (const bd of b.g.bonds) { spec[`chainB:${bd.id}`] = spec.chainB; spec[`chainA:${bd.id}`] = () => spec.chainA(narrow ? A.start + 4 : mid(A)); }
  for (const [k, w] of Object.entries(WIN)) {
    const a = fade(s, w[0], w[1]);
    if (a <= 0) continue;
    const r = spec[k]?.();
    if (r && r.p) ctx.overlay.label(r.p, r.text, { ...r.o, alpha: a });
  }
  band(s, ctx);
  ctx.overlay.note(tr('ui.chapter.timeUnquantified'));
  ctx.overlay.scale(1 / SCENE_UNITS_PER_NM);
}

/** Bandeau : pendant chaque pont, les deux cystéines au centre de deux rangées (chaîne B ou A), « S–S » une fois formé. */
function band(s, ctx) {
  const bd = b.g.order.find((x) => s >= S[x.beat] && s < [...BEATS, DURATION + 1].find((y) => y > S[x.beat]));
  if (!bd) return;
  const tr = ctx.t, pal = ctx.style.palette, H = narrowOf(ctx) ? 4 : 7;
  const seq = SEQUENCES.preproinsulin.seq;
  const row = (p) => {
    const r = regionOf(p);
    const cols = Array.from({ length: 2 * H + 1 }, (_, c) => p - H + c);
    const inChain = (q) => q >= r.prepro.start && q <= r.prepro.end;
    return {
      label: tr(`chapters.termination.labels.${r.id === 'bChain' ? 'chainB' : 'chainA'}`), five: 'N', three: 'C', color: pal[REGION_ROLE[r.id]], plain: true,
      letters: cols.map((q) => (inChain(q) ? seq[q - 1] : ' ')), colors: cols.map((q) => (inChain(q) ? pal[REGION_ROLE[r.id]] : null)),
    };
  };
  const formed = bridgesAt(s)[bd.index] >= 0.5;
  ctx.overlay.sequence({
    rows: [row(bd.prepro[0]), row(bd.prepro[1])], cursor: H, cursorSpan: 1, mark: -1,
    sites: formed ? [{ col: H, span: 1, text: tr('chapters.folding.seq.ss') }] : [],
  });
}

