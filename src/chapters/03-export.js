// Chapitre 3 — Export par le pore nucléaire. Raccord sans voile avec la fin du chapitre 2 : l'ARNm mature (coiffe,
// exons liés, queue poly(A)) est encore étendu près du gène. Il se replie en mRNP, une pelote allongée et
// irrégulière (bâtonnet flexible, coiffe 5′ en tête) garnie de protéines et du récepteur NXF1–NXT1 ; il diffuse au
// hasard dans le nucléoplasme jusqu'au panier d'un pore, s'y accroche, traverse le canal en se déroulant en partie,
// puis NXF1–NXT1 se détache côté cytoplasme. L'ADN reste dans le noyau. docs/SCIENCE.md §3 étape 3, §7.1 n° 29–30.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { precompileAll, layoutKey } from './prepare-util.js';
import { easeInOut, smoothstep } from '../core/math.js';
import { fact } from '../data/facts.js';
import {
  createRna, createNxf1, nuclearEnvelopeSteps, matureMrnaModel, prepareFactorGeometry, Path, SCENE_UNITS_PER_NM, EXPORT_SLOW, EXPORT_PASS_SLOW,
} from '../molecules/index.js';
import { frameAt, newFrame, releaseGeometry, setInstance, hideInstance } from '../molecules/util.js';
import { blobGeometry } from '../style/shapes.js';
import { geneDrift, toGeneFrame, GENE_FRAME } from './gene-scene.js';
import {
  createGeneEnd, confinedWalk, looseCoil, looseCenter, blendedPath, fogSafeDist, LOOSE, DOWNSTREAM_NT, POLYA_SHOWN, RNA_SEED, PROCESSING_DURATION,
} from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';

const DURATION = 30;
// traversée ralentie (PMID 20844488) : accrochage au panier et libération ×EXPORT_SLOW ; passage du canal, trop bref
// à ce facteur, ralenti ×EXPORT_PASS_SLOW (≥ 2 s à l'écran ; facteur de chaque phase affiché)
const DOCK_S = (fact('mrnaExportDockingTime').value * EXPORT_SLOW) / 1000;
const PASS_S = (fact('mrnaExportTransportTime').range[1] * EXPORT_PASS_SLOW) / 1000;
const REL_S = (fact('mrnaExportReleaseTime').value * EXPORT_SLOW) / 1000;
const COIL = [0.6, 4.6];   // repliement en mRNP
const GRAINS = [2.8, 4.4]; // protéines et NXF1–NXT1 s'y fixent
const TRAVEL = [6.2, 12.8]; // diffusion jusqu'au panier
const DOCK = [TRAVEL[1], TRAVEL[1] + DOCK_S];
const PASS = [DOCK[1], DOCK[1] + PASS_S]; // la coiffe touche le canal au début de PASS
const REL = [PASS[1], PASS[1] + REL_S];
// dernier mouvement de caméra (≥ 2,2 s) juste après la libération, puis ≈ 1 s de calme ; NXF1–NXT1 se détache
// ensuite, en douceur, sur 3,6 s
const END_MOVE = PASS[1] + 2.1;
const NXF_OFF = [END_MOVE + 3.3, END_MOVE + 6.9];
const S = { mrnp: 0, travel: 6, dock: 12.4, cross: PASS[0], cytoplasm: REL[0] + 1.5 };
const BEATS = Object.values(S);
const TRAVEL_TIME = fact('mrnpTravelToPoreTime').range; // min, de la transcription au pore
const PLACE_POUR = 10.5;
const REDUCED_TRAVEL = 6; // mouvement réduit : errance montrée sur ses 6 dernières unités (voir exportState) // ambiance du pore quand l'enveloppe entre dans le champ

// mRNP : pelote allongée (bâtonnet) ; longueur ≈ 2 × la traversée du pore (deux membranes et leurs anneaux)
const ROD = Object.freeze({ length: 8.5, radius: 1.6 });
const UNWIND = [14, 22]; // nucléotides de tête déroulés : à l'entrée du canal, puis pendant le passage
const GRAIN_NT = [22, 58, 101, 137, 176, 214, 248, 283, 322, 357, 395, 431, 468]; // protéines génériques : nucléotides porteurs
const GRAIN_R = [0.42, 0.36, 0.48, 0.38, 0.45, 0.34, 0.44, 0.5, 0.37, 0.42, 0.46, 0.36, 0.4];
const NXF_NT = [90, 290]; // NXF1–NXT1 : nucléotides porteurs
// NXF1–NXT1 un peu agrandi (≈ 13 nm au lieu de ≈ 9) : silhouette en haltère nettement plus grosse que les grains
// (second indice que la couleur, DIRECTION-ARTISTIQUE §2.8 : nxf1 / mrna en deutéranopie)
const NXF_SCALE = 1.4;
// « ARNm » : nucléotides candidats entre les grains (jamais sous une protéine)
const MRNA_LABEL_NT = GRAIN_NT.slice(0, -1).map((g, k) => Math.round((g + GRAIN_NT[k + 1]) / 2));

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const toW = (v) => v.applyQuaternion(GENE_FRAME);
// sujet de chaque étape (rôles ; le premier : celui dont parle le texte), pour les contrôles de cadrage (debug.js)
const SUBJECT = {
  mrnp: ['mrna', 'cap', 'mrnpProtein'], travel: ['mrna', 'cap', 'mrnpProtein'], dock: ['nuclearPore', 'mrna', 'cap'],
  cross: ['cap', 'mrna', 'nuclearPore'], cytoplasm: ['mrna', 'nxf1', 'cap'],
};
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const UP = new THREE.Vector3(0, 1, 0); // axe du pore : vers le haut de l'image (cytoplasme en haut)
const CUT_DIR = new THREE.Vector3(0.15, 0, 1).normalize(); // moitié du pore et des membranes retirée (vers la caméra)

/**
 * État du chapitre à l'instant s (fonction pure) : repliement (0..1), protéines fixées (0..1), abscisse de la tête
 * (coiffe 5′) le long du trajet L, nucléotides de tête déroulés, départ de NXF1–NXT1 (0..1).
 * L = { h0, basket, entry, out } : abscisses du départ, du panier, de l'entrée du canal, de la sortie du passage.
 */
export function exportState(s, L, reduced = false) {
  // mouvement réduit : l'errance entière ne tient dans aucun plan fixe (brouillard) ; au changement d'étape (sous
  // le voile de coupe), la mRNP passe d'un coup au bout de son errance (L.near), d'où elle rejoint le panier
  const h0 = reduced && s >= S.travel && L.near != null ? L.near : L.h0 ?? 0;
  let head = h0 + (L.basket - h0) * easeInOut(smoothstep(TRAVEL[0], TRAVEL[1], s));
  head += (L.entry - L.basket) * easeInOut(smoothstep(DOCK[0], DOCK[1], s));
  head += (L.out - L.entry) * easeInOut(smoothstep(PASS[0], PASS[1], s));
  head += 4 * smoothstep(REL[0], REL[1], s) + 2 * smoothstep(REL[1], DURATION, s);
  const unwind = (UNWIND[0] * smoothstep(DOCK[0] + 0.8, DOCK[1], s) + (UNWIND[1] - UNWIND[0]) * smoothstep(PASS[0], PASS[1], s))
    * (1 - smoothstep(REL[0] + 0.3, REL[0] + 3, s));
  return {
    coil: easeInOut(smoothstep(COIL[0], COIL[1], s)),
    grains: smoothstep(GRAINS[0], GRAINS[1], s),
    head, unwind,
    release: smoothstep(NXF_OFF[0], NXF_OFF[1], s), // accélération et freinage doux (pas de double lissage)
  };
}

const BEAT_PARAMS = {
  dock: { min: String(fact('nuclearPoreDiameter').range[0]), max: String(fact('nuclearPoreDiameter').range[1]), order: String(fact('nuclearPoreSymmetry').value) },
  cross: {
    total: String(fact('mrnaExportTotalTime').value), dock: String(fact('mrnaExportDockingTime').value),
    min: String(fact('mrnaExportTransportTime').range[0]), max: String(fact('mrnaExportTransportTime').range[1]),
  },
};

/** Pelote de la mRNP : marche confinée dans le bâtonnet (repère du bâtonnet ; voir confinedWalk). */
const mrnpCoil = (N, step) => confinedWalk(N, step, 1331, ROD);

let b = null;
let pre = null;

function buildScene(style, end = createGeneEnd(style, { pol: false })) {
  end.update({ bubbleOpen: 0 });
  const model = matureMrnaModel();
  const rna = createRna(style, { ...model, cap: true, polyA: POLYA_SHOWN, path: end.path, pickKey: 'molecules.items.mrna', seed: RNA_SEED });
  end.body.add(rna.group);
  // départ : la pelote lâche de la fin du chapitre 2 (raccord exact)
  const N = rna.length + POLYA_SHOWN, sp = rna.spacing;
  const loose = looseCoil(end.path, N, sp);
  const s5 = (rna.length - 1 + POLYA_SHOWN + DOWNSTREAM_NT) * sp; // abscisse de l'extrémité 5′
  const loosePath = blendedPath(end.path, loose, s5, sp, 1);
  return { end, model, rna, loose, loosePath, s5 };
}

function buildActors(style, sc) { for (const _ of buildActorsSteps(style, sc)); }

// même construction, une pièce par pas (prepare : une pièce par image)
function* buildActorsSteps(style, sc) {
  const nxf = [createNxf1(style, { seed: 1311 }), createNxf1(style, { seed: 1312 })];
  for (const f of nxf) { f.group.scale.setScalar(NXF_SCALE); sc.end.body.add(f.group); }
  yield;
  // protéines génériques de la mRNP : grains d'un rôle neutre, un par nucléotide porteur
  const grainGeo = blobGeometry({ detail: 4, seed: 1321, radii: [1, 0.85, 0.92], bumps: [{ freq: 2.2, amp: 0.12 }, { freq: 5, amp: 0.05 }] });
  const grains = style.instanced(grainGeo, 'mrnpProtein', GRAIN_NT.length);
  grains.name = 'mrnp:proteins';
  sc.end.body.add(grains);
  yield;
  // pore en coupe : liseré réduit (le pore flou ne doit pas dépasser la mRNP nette en luminance)
  const env = yield* nuclearEnvelopeSteps(style, { radius: 34, pores: 1, seed: 1301, rimAlpha: 0.18 });
  Object.assign(sc, { nxf, grains, grainGeo, env });
}

/**
 * Géométrie du chapitre (repère du monde) : départ (extrémité 5′ de l'ARNm à la fin du chapitre 2), pore, trajet
 * de la tête (Path : amorce derrière le départ, errance dans le nucléoplasme, panier, canal, cytoplasme), abscisses.
 */
function layoutOf(sc) {
  const { rna, env } = sc;
  const s0 = { ...matureState(0, 0), path: sc.loosePath };
  const start = toW(rna.nucleotidePosition(0, s0, new THREE.Vector3()));
  const pore = start.clone().add(v3(2.5, 33, -3));
  const p0 = env.pores[0];
  const q = new THREE.Quaternion().setFromUnitVectors(p0.normal, UP);
  env.group.quaternion.copy(q);
  env.group.position.copy(pore).sub(p0.center.clone().applyQuaternion(q));
  const { gap, ringR } = env.dims;
  // coupe franche : la moitié avant du pore et des deux membranes (plan passant par l'axe du pore)
  env.cutaway(0, CUT_DIR.clone().applyQuaternion(q.clone().invert()), 0);
  const entry = pore.clone().addScaledVector(UP, -gap / 2 - 1.6);
  const basket = pore.clone().addScaledVector(UP, -gap / 2 - 6.5);
  const exit = pore.clone().addScaledVector(UP, gap / 2 + 1.6);
  // amorce derrière la tête : la pelote se forme là, en diagonale à l'écran
  const lead = start.clone().add(v3(-0.55, -1, 0.15).normalize().multiplyScalar(ROD.length + 4));
  // errance (diffusion) : trajet sinueux, déterministe
  const wander = [[-3.2, 3.2, 1.2], [1.8, 5.8, -0.8], [4.2, 4.6, 0.6], [2.4, 9.4, 1.4], [-2.6, 11.2, -0.6]]
    .map((a) => start.clone().add(v3(...a)));
  const away = pore.clone().addScaledVector(UP, gap / 2 + 16).add(v3(2.5, 0, 1));
  // approche finale presque droite : la pelote arrive au panier étendue, coiffe devant
  const approach = [basket.clone().addScaledVector(UP, -ROD.length - 3).add(v3(1.6, 0, 0.4)), basket.clone().addScaledVector(UP, -5).add(v3(0.4, 0, 0.1))];
  const pts = [lead, start, ...wander, ...approach, basket, entry, exit, exit.clone().addScaledVector(UP, 6), away];
  const traj = new Path(pts);
  const at = (p) => { let best = 0, d = Infinity; for (let u = 0; u <= traj.length; u += 0.05) { const e = traj.point(u).distanceToSquared(p); if (e < d) { d = e; best = u; } } return best; };
  const L = { h0: at(start), basket: at(basket), entry: at(entry), out: at(exit) + 5 };
  L.near = L.basket - REDUCED_TRAVEL; // départ de l'errance en mouvement réduit
  // points candidats des étiquettes (monde) : membrane interne (moitié gardée), anneau du pore, filaments FG
  const back = (p) => _p.subVectors(p, pore).setY(0).dot(CUT_DIR) < -0.5;
  const marks = {
    envelope: sheetPoints(env, q, pore, ringR + gap + 7, ringR + gap + 16).filter(back),
    // centres des pièces pleines gardées par la coupe (anneaux, rayons, panier), sur les côtés : jamais l'axe creux
    // ni un interstice, ni les pièces du fond (éteintes par la brume, derrière l'axe vu de la caméra)
    pore: env.ringMarks(0).map((p) => p.applyQuaternion(q).add(env.group.position)).filter((p) => {
      const d = _p.subVectors(p, pore).setY(0).dot(CUT_DIR);
      return d < ringR * 0.3 && d > -ringR * 0.25; // (la coupe retire les pièces au-delà de 0,3 × ringR)
    }),
    fg: env.fgMarks(0).map((p) => p.applyQuaternion(q).add(env.group.position)).filter((p) => _p.subVectors(p, pore).setY(0).dot(CUT_DIR) < -0.3),
    // tranches de la double membrane (liserés de la coupe), du côté droit de l'image : à 2–11 unités du bord du
    // trou, membrane externe puis interne (étiquette de l'enveloppe, cadrage de l'accrochage)
    membrane: env.cutEdges
      .filter((e) => e.side.clone().applyQuaternion(q).dot(_p.crossVectors(UP, CUT_DIR)) > 0)
      .flatMap((e) => [...e.outer.slice(3, 15), ...e.inner.slice(3, 15)])
      .map((p) => p.clone().applyQuaternion(q).add(env.group.position)),
  };
  cutArms(sc, env, q);
  return { marks, start, pore, entry, exit, basket, away, traj, L, gap, ringR };
}

/** Sommets de la membrane interne (monde) à une distance de l'axe du pore comprise entre r0 et r1. */
function sheetPoints(env, q, pore, r0, r1) {
  const inner = env.group.getObjectByName('envelope:inner');
  const pos = inner.geometry.attributes.position, idx = inner.geometry.index.array, used = new Set(), out = [];
  for (let t = 0; t < idx.length; t += 21) used.add(idx[t]); // sommets de triangles gardés (pas ceux de la coupe)
  for (const i of used) {
    const p = new THREE.Vector3().fromBufferAttribute(pos, i).add(inner.position).applyQuaternion(q).add(env.group.position);
    const d = _p.subVectors(p, pore);
    const r = Math.hypot(d.x, d.z);
    if (r > r0 && r < r1) out.push(p);
  }
  return out;
}

/**
 * Bras de chromatine : coupés sous l'enveloppe (aucune fibre ne la traverse). Géométrie du lien copiée puis
 * réduite aux triangles côté noyau ; nucléosomes au-delà masqués.
 */
function cutArms(sc, env, q) {
  const inv = q.clone().invert(), ep = env.group.position, bend = env.anchors.curvature, gap = env.dims.gap;
  // sous la membrane interne (courbe), et jamais plus haut qu'elle au pore (au-delà du bord de la calotte aussi)
  const yMax = ep.y + env.pores[0].center.clone().applyQuaternion(q).y - gap / 2 - 1.5;
  const below = (w) => {
    if (w.y > yMax) return false;
    const l = _p.copy(w).sub(ep).applyQuaternion(inv);
    return l.y < -gap / 2 - 1.5 - bend * (l.x * l.x + l.z * l.z);
  };
  const toWorld = (o, v) => toW(v.add(o)); // repère du bras → monde (support du gène en GENE_FRAME, sans agitation)
  for (const a of sc.end.arms.arms) {
    const off = a.group.position;
    const g0 = a.linker.geometry, pos = g0.attributes.position, idx = g0.index.array, keep = [];
    const w = new THREE.Vector3();
    for (let t = 0; t < idx.length; t += 3) {
      let ok = true;
      for (let k = 0; k < 3 && ok; k++) ok = below(toWorld(off, w.fromBufferAttribute(pos, idx[t + k])));
      if (ok) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    if (keep.length < idx.length) {
      const g = g0.clone();
      g.setIndex(keep);
      a.linker.geometry = g;
      releaseGeometry(g0);
    }
    const m = new THREE.Matrix4();
    for (let i = 0; i < a.beads.count; i++) {
      a.beads.getMatrixAt(i, m);
      if (!below(toWorld(off, w.setFromMatrixPosition(m)))) hideInstance(a.beads, i);
    }
    a.beads.instanceMatrix.needsUpdate = true;
  }
}

/** État de l'ARNm (le chemin est donné à part) : extrémité 3′ (bout de la queue) au même point qu'au chapitre 2. */
function matureState(time, motion, polyA = POLYA_SHOWN) {
  return { time, motion, anchor: 'threePrime', cap: 1, polyA, shift: DOWNSTREAM_NT, wiggle: 0.03 };
}

// ── Forme de la mRNP à l'instant s : position (monde) de chaque nucléotide, et de l'axe du bâtonnet en face ──
const _f = newFrame(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _zW = new THREE.Vector3(0, 0, 1);
/**
 * Écrit RP[i] (monde) : les `unwind` premiers nucléotides sont tirés en fil le long du trajet, devant la pelote ;
 * les autres suivent la pelote, dont la tête est sur le trajet juste derrière le fil (le bâtonnet suit le trajet).
 */
function rodLayout(lay, st, coilPts, sp, RP, AX) {
  const U = st.unwind, gb = st.head - U * sp;
  for (let i = 0; i < coilPts.length; i++) {
    const w = coilPts[i];
    frameAt(lay.traj, gb + w.y, _zW, _f);
    AX[i].copy(_f.p);
    RP[i].copy(_f.p).addScaledVector(_f.n, w.x).addScaledVector(_f.b, w.z);
    const e = Math.min(1, Math.max(0, U - i)); // déroulé : sur l'axe du trajet, un nucléotide par pas
    if (e > 0) {
      frameAt(lay.traj, st.head - i * sp, _zW, _f);
      RP[i].lerp(_f.p, e);
      AX[i].lerp(_f.p, e);
    }
  }
}

function buildShots(ctx, sc, lay) {
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const { rna } = sc;
  const sp = rna.spacing;
  // = dernier plan du chapitre 2 : la pelote lâche entière
  const looseView = toW(looseCenter(sc.loose));
  // distance bornée par le brouillard du lieu (recul de l'écran étroit compris) : le sujet net ne s'éteint jamais
  const place = (at) => (at < PLACE_POUR ? 'nucleus' : 'pore');
  const gk = (at, target, dir, dist) => ({ at, target: target.toArray(), dir: v3(...toGeneFrame(dir)).normalize().toArray(), dist: fogSafeDist(ctx, place(at), dist) });
  const wk = (at, target, dir, dist) => ({ at, target: target.toArray(), dir: v3(...dir).normalize().toArray(), dist: fogSafeDist(ctx, place(at), dist) });
  // écran étroit : le guide recule déjà de 0,75/aspect (≈ ×1,6) ; au-delà, le brouillard efface la scène
  const F = narrow ? 0.78 : 1;
  // centre du bâtonnet à l'instant x : les plans de son trajet visent où il sera
  const rod = (x) => { const st = exportState(x, lay.L); return frameAt(lay.traj, st.head - st.unwind * sp - ROD.length * 0.5, _zW, newFrame()).p.clone(); };
  const head = (x) => frameAt(lay.traj, exportState(x, lay.L).head, _zW, newFrame()).p.clone();
  const pore = (k) => lay.pore.clone().addScaledVector(UP, k);
  // tête et haut du bâtonnet (la coiffe reste dans le cadre)
  const tip = (x) => head(x).lerp(rod(x), 0.4);
  // tête, centre et queue du bâtonnet aux instants donnés
  const along = (xs) => xs.flatMap((x) => { const st = exportState(x, lay.L); const t0 = st.head - st.unwind * sp;
    return [head(x), rod(x), frameAt(lay.traj, t0 - ROD.length, _zW, newFrame()).p.clone()]; });
  // anneau du pore (moitié gardée et coupe) à la hauteur h de son plan médian
  const ring = (h) => Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2;
    return lay.pore.clone().add(v3(Math.cos(a) * (lay.ringR + 0.6), 0, Math.sin(a) * (lay.ringR + 0.6))).addScaledVector(UP, h); });
  // NXF1–NXT1 au bout de son départ : à droite du bâtonnet (≈ 5 unités, voir update)
  const nxfEnd = () => [rod(DURATION).add(v3(5.2, 0.4, 0)), rod(DURATION).add(v3(5.2, -2.6, 0)), head(DURATION).add(v3(5.2, 0, 0))];
  // (écran étroit : si les sujets ne tiennent pas sous le brouillard, le plan cadre d'abord la coiffe : la tête et le
  // haut du bâtonnet aux instants `capXs`, au centre de la zone libre ; le reste du bâtonnet sort par le bas)
  // tranche de la double membrane à droite du pore (liserés de la coupe), jusqu'à ≈ 6 unités du bord du trou
  const edgeR = lay.marks.membrane.filter((_, i) => i % 12 < 6);
  const fk = (at, pts, dir, dist, capXs = null, keep = []) => {
    const d = v3(...dir).normalize();
    const o = { minDist: fogSafeDist(ctx, place(at), dist), maxDist: fogSafeDist(ctx, place(at), 200) };
    let k = ctx.camera.fitShot(pts, d, o);
    if (narrow && capXs && !k.fits) k = ctx.camera.fitShot([...capXs.flatMap((x) => [head(x), tip(x)]), ...keep], d, o);
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  // une clé marque le DÉBUT d'un mouvement : chaque plan vise où sera la mRNP à la fin du mouvement
  // un mouvement dure ≥ 2,2 s (CAMERA_MIN_MOVE) : chaque clé vise où sera la mRNP à son arrivée
  const M = 2.2;
  const shots = [
    gk(S.mrnp, narrow ? looseView.clone().add(v3(...LOOSE.aimNarrow)) : looseView, narrow ? LOOSE.dirNarrow : LOOSE.dir, narrow ? LOOSE.distNarrow : LOOSE.dist),
    // présentation : la pelote formée, coiffe en tête (35–60 % de la hauteur)
    // (écran étroit : vue plus plongeante, cadrée sur le bâtonnet entier de la fin du repliement au départ :
    // la coiffe sous l'encadré de l'échelle)
    narrow ? fk(COIL[0] + 0.4, along([COIL[1], TRAVEL[0]]), toGeneFrame([0.1, 0.6, 1]), 24 * F, [COIL[1], TRAVEL[0]])
      : gk(COIL[0] + 0.4, rod(COIL[1]).lerp(head(COIL[1]), 0.15), [0.1, 0.3, 1], 24 * F),
    // errance : la caméra suit la mRNP (trajet sinueux)
    // (écran étroit : visée sur le haut du bâtonnet, la coiffe dans la zone libre, sous l'en-tête)
    wk(TRAVEL[0], narrow ? tip(TRAVEL[0] + M) : rod(TRAVEL[0] + M), [0.05, -0.05, 1], 25 * F),
    wk(TRAVEL[0] + M, narrow ? tip(TRAVEL[0] + 2 * M) : rod(TRAVEL[0] + 2 * M), [0.1, -0.1, 1], 25 * F),
    // le pore entre dans le champ avant le texte de l'accrochage
    wk(TRAVEL[0] + 2 * M, rod(DOCK[0] + 0.6).lerp(pore(-4), 0.4), [0.15, -0.08, 1], 30 * F),
    // au pore, chaque plan cadre l'enveloppe de ses sujets (ctx.camera.fitShot) dans la zone libre de l'image :
    // anneau du pore, tête et bâtonnet aux instants de l'étape ; jamais plus près que le plan dessiné
    // accrochage au panier : pore en coupe, vu d'un peu en dessous ; puis on monte avec la traversée
    // (grand écran : et la tranche de la double membrane à droite du pore, ses deux liserés : l'enveloppe lisible)
    fk(DOCK[0] + 0.2, [...ring(-lay.gap / 2 - 1), ...ring(lay.gap / 2), pore(-6), ...along([DOCK[0], DOCK[1], PASS[0]]), ...(narrow ? [] : edgeR)], [0.16, -0.06, 1], 36 * F, [DOCK[1], PASS[0]], ring(-lay.gap / 2 - 1)),
    // traversée : la caméra monte avec la coiffe, de l'entrée du canal à sa sortie ; le pore (axe, barrière FG)
    // reste dans le champ pendant toute l'étape
    // (écran étroit : vue plus plongeante, la zone libre est au-dessus du panneau)
    // (la tête et le haut du bâtonnet : le bâtonnet entier, du panier à la sortie, ne tient pas sous le brouillard ;
    // écran étroit : la tête jusqu'au milieu du passage, puis elle sort par le haut, le pore reste au centre)
    // (grand écran, revue D5 passe 4 : plan de coupe de la sortie dès l'entrée dans le canal, le pore centré, ses deux
    // moitiés de part et d'autre du canal ; avant, l'enveloppe de la tranche ne tenait pas, la moitié gauche du pore
    // passait sous le panneau)
    narrow ? fk(PASS[0] - 0.3, [...ring(-lay.gap / 2 - 1), ...ring(lay.gap / 2), ...lay.marks.fg.slice(0, 12),
      ...[PASS[0], (PASS[0] + PASS[1]) / 2].map(head)], [0.14, 0.45, 1], 27 * F, [PASS[0], (PASS[0] + PASS[1]) / 2])
      : fk(PASS[0] - 0.3, [...ring(-lay.gap / 2), ...ring(lay.gap / 2), ...[PASS[0], PASS[1], REL[0] + 2].map(head), rod(PASS[1])], [0.12, 0.02, 1], 25),
    // libération côté cytoplasme : la tête et le bâtonnet ; puis départ de NXF1–NXT1 (vers la droite), la tête
    // suivie jusqu'à la fin du chapitre ; le dernier plan arrive avant le départ de NXF1–NXT1 (1 s de calme avant)
    fk(PASS[1] - 0.2, [...ring(lay.gap / 2), ...along([PASS[1], REL[0] + 2, REL[1]])], narrow ? [0.12, 0.5, 1] : [0.12, 0.06, 1], 24 * F, [PASS[1], REL[0] + 2, REL[1]]),
    // (grand écran : caméra à hauteur de la mRNP, l'enveloppe presque par la tranche ; l'anneau cytoplasmique du
    // pore, flou et clair, n'occupe plus le tiers inférieur)
    fk(END_MOVE, [...along([REL[1], DURATION]), ...nxfEnd()], narrow ? [0.12, 0.5, 1] : [0.12, -0.02, 1], 25 * F, [REL[1], DURATION]),
  ];
  // mouvement réduit : un plan fixe par étape (le plan de l'errance montre tout le trajet jusqu'au pore)
  const travelFixed = wk(0, rod(9.6), [0.08, -0.08, 1], 36 * F);
  // (mouvement réduit : la traversée entière dans un plan fixe)
  // écran étroit : visée plus haut (la coiffe sort par le haut d'un cadre en portrait)
  const passFixed = wk(PASS[0], head(PASS[0]).lerp(head(PASS[1]), narrow ? 0.9 : 0.5).lerp(rod(PASS[1]), narrow ? 0.1 : 0.25), [0.14, -0.04, 1], 32 * F);
  const reducedShots = [shots[1], travelFixed, shots[5], passFixed, shots[8]];
  const views = [...shots, travelFixed, passFixed].map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  // sujets de chaque plan, à l'arrivée de son mouvement (tête, centre du bâtonnet) : la foule ne passe pas entre
  // la caméra et eux (ils ne sont pas tous sur l'axe de visée : écran étroit, coiffe en haut du cadre)
  const aims = shots.map((k) => [head(k.at + M), rod(k.at + M)].map((p) => p.toArray()));
  return { shots, views, reducedShots, aims };
}

function buildDecor(ctx, views, lay, shots, aims = []) {
  // lignes de visée des plans dégagées (la foule ne passe pas entre la caméra et le pore ou la mRNP)
  // (écran étroit : la caméra recule de 0,75/aspect au-delà du plan)
  const asp = ctx.camera.camera?.aspect ?? 1.6, rec = asp < 1 ? 0.75 / asp : 1;
  // plans et milieux des mouvements entre deux plans (la caméra y passe aussi)
  const mids = shots.slice(1).map((k, i) => {
    const p = shots[i];
    return { target: v3(...p.target).lerp(v3(...k.target), 0.5).toArray(), dir: v3(...p.dir).lerp(v3(...k.dir), 0.5).normalize().toArray(), dist: (p.dist + k.dist) / 2 };
  });
  const sight = [...shots, ...mids].flatMap((k) => [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((u) => ({ center: v3(...k.dir).multiplyScalar(k.dist * rec * u).add(v3(...k.target)).toArray(), radius: 6 })));
  // lignes caméra -> sujets de chaque plan (et du mouvement qui y mène)
  const toAims = shots.flatMap((k, i) => {
    const cams = [v3(...k.dir).multiplyScalar(k.dist * rec).add(v3(...k.target))];
    if (i > 0) { const p = shots[i - 1]; cams.push(v3(...p.dir).multiplyScalar(p.dist * rec).add(v3(...p.target))); }
    return cams.flatMap((c) => (aims[i] ?? []).flatMap((a) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.92].map((u) => ({ center: c.clone().lerp(v3(...a), u).toArray(), radius: 3.5 }))));
  });
  return ctx.style.createDecor({
    seed: 1303, center: [0, 0, 0], crowd: 90, views,
    foreground: (ctx.camera.camera?.aspect ?? 1.6) < 1 ? 0 : 2,
    avoid: [{ center: lay.start.toArray(), radius: 9 }, { center: lay.pore.toArray(), radius: 16 }, { center: lay.away.toArray(), radius: 9 },
      ...[0.3, 0.5, 0.7].map((u) => ({ center: lay.traj.point(lay.L.h0 + (lay.L.basket - lay.L.h0) * u).toArray(), radius: 8 })), ...sight, ...toAims],
  });
}

export default {
  ...manifestEntry('export'),
  duration: DURATION,
  // raccord sans voile avec le chapitre 2 (noyau), puis l'ambiance du pore quand l'enveloppe entre dans le champ
  place: [[0, 'nucleus'], [PLACE_POUR / DURATION, 'pore']],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  cheats: ['mrnpCoil', 'exportPath', 'factorsStylized', 'membranesStylized', 'capBead', 'polyAShortened', 'nucleotideBeads', 'chromatinStylized', 'nucleoplasmSparse'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:export';
    root.add(group);
    // gène et ARNm : repris à l'identique de la fin du chapitre 2, qui cache sa copie pendant le raccord ; pleinement
    // présents dès la première image (pas de fondu d'entrée : sinon deux copies translucides superposées)
    const holder = new THREE.Group();
    holder.name = 'gene';
    holder.userData.noPresence = true;
    root.add(holder);
    const sc = pre?.sc ?? buildScene(style);
    if (!sc.env) { if (pre?.actors) for (const _ of pre.actors); else buildActors(style, sc); } // (préparation inachevée : on la termine)
    holder.add(sc.end.group);
    group.add(sc.env.group);
    const lay = pre?.lay ?? layoutOf(sc);
    sc.coilPts ??= pre?.coilPts ?? mrnpCoil(sc.rna.length + POLYA_SHOWN, sc.rna.spacing);
    // « Dans la scène » : seulement ce qui est montré (pas d'intron, ni de brins d'ADN détaillés)
    for (const o of sc.end.dna.pickables.map(([m]) => m)) ctx.picking.register(o, 'molecules.items.insGene');
    for (const a of sc.end.arms.arms) for (const o of [a.linker, a.beads]) ctx.picking.register(o, 'molecules.items.chromatin');
    for (const [o, k] of sc.rna.pickables) {
      if (/intron/.test(o.name)) continue;
      if (typeof k === 'function') ctx.picking.register(o, (id) => (k(id) === 'molecules.items.polyA' ? k(id) : 'molecules.items.mrna'), { roleKey: k });
      else ctx.picking.register(o, k);
    }
    ctx.picking.register(sc.grains, 'molecules.items.mrnpProtein');
    for (const f of sc.nxf) for (const [o, k] of f.pickables) ctx.picking.register(o, k);
    for (const [o, k] of sc.env.pickables) ctx.picking.register(o, k);
    // plans calculés dans prepare si la mise en page n'a pas changé
    const { shots, views, reducedShots, aims } = pre?.shots?.key === layoutKey(ctx) ? pre.shots.r : buildShots(ctx, sc, lay);
    const decor = pre?.decor ?? buildDecor(ctx, views, lay, shots, aims);
    pre = null;
    group.add(decor.group);
    const N = sc.coilPts.length;
    b = {
      group, holder, sc, lay, decor, shots, views, reducedShots, fixed: [],
      RP: Array.from({ length: N }, () => new THREE.Vector3()), AX: Array.from({ length: N }, () => new THREE.Vector3()),
      RPL: Array.from({ length: N }, () => new THREE.Vector3()), inv: new THREE.Matrix4(),
    };
  },

  /** Construit à l'avance, une étape par image : NXF1 (géométrie par tranches), scène, acteurs, mise en place, décor. */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!prepareFactorGeometry('nxf1', budget)) return false;
    pre ??= {};
    if (!pre.end) { pre.end = createGeneEnd(ctx.style, { pol: false }); return false; }
    if (!pre.sc) { pre.sc = buildScene(ctx.style, pre.end); return false; }
    if (!pre.sc.env) { pre.actors ??= buildActorsSteps(ctx.style, pre.sc); pre.actors.next(); return false; }
    if (!pre.coilPts) { pre.coilPts = mrnpCoil(pre.sc.rna.length + POLYA_SHOWN, pre.sc.rna.spacing); return false; }
    if (!pre.lay) { pre.lay = layoutOf(pre.sc); return false; }
    if (!pre.decor) { const r = buildShots(ctx, pre.sc, pre.lay); pre.shots = { key: layoutKey(ctx), r }; pre.decor = buildDecor(ctx, r.views, pre.lay, r.shots, r.aims); return false; }
    // shaders compilés en parallèle avant l'entrée (revue D4)
    if (!pre.compiled && ctx.precompile) { pre.compiled = precompileAll(ctx, [pre.decor, ...Object.values(pre.sc)]); return false; }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    Object.assign(b, buildShots(ctx, b.sc, b.lay), { fixed: [] });
  },

  /** Mouvement réduit : coupes internes des étapes (secondes du chapitre), fondues par l'application. */
  reducedCuts() { return b ? cutsOf(b.fixed) : []; },
  /** Débogage : plans du chapitre ([instant, cadrage tenu (fitShot), distance]). */
  shotFits() { return b ? b.shots.map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    // caméra : piste de plans ; en mouvement réduit, le plan fixe de l'étape (cadre le sujet sur toute l'étape)
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    if (ctx.reducedMotion) {
      b.fixed[bi] ??= fitBeatShots(ctx, {
        owners: [b.group, b.holder], s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: b.reducedShots[bi],
        maxDist: fogSafeDist(ctx, BEATS[bi] + 0.1 < PLACE_POUR ? 'nucleus' : 'pore', 200), depth: 3,
        pose: (x) => { const r = pose(x, frame, ctx); return focusPoint(x, r.st, new THREE.Vector3(), narrowOf(ctx)); },
      });
    }
    // grand écran, guidé : l'accrochage reprend le cadrage du mouvement réduit (la mRNP entière sur toute l'étape ;
    // le plan dessiné la coupait par le bas et la barre de lecture, revue D5 passe 2). Calculé une fois, avant la
    // première image (l'état reste une fonction du temps)
    if (!ctx.reducedMotion && !narrowOf(ctx) && !b.dockFit) {
      const di = BEATS.indexOf(S.dock);
      b.dockFit = fitBeatShots(ctx, {
        owners: [b.group, b.holder], s0: BEATS[di] + 0.1, s1: BEATS[di + 1] - 0.1, key: b.reducedShots[di],
        maxDist: fogSafeDist(ctx, 'pore', 200), depth: 3,
        // (horloge de l'agitation fixée par l'instant échantillonné : même cadrage quel que soit le chemin suivi)
        pose: (x) => { const r = pose(x, { ...frame, seconds: x, time: x }, ctx); return focusPoint(x, r.st, new THREE.Vector3(), false); },
        // et la tranche de la double membrane à droite du pore (l'enveloppe nommée dans le cadre, pas au bord)
        extra: () => b.lay.marks.membrane.filter((_, i) => i % 12 < 6),
      });
      const k = b.dockFit[0].shot, i = b.shots.indexOf(b.reducedShots[di]);
      if (b.dockFit.length === 1 && i >= 0) b.shots[i] = { ...b.shots[i], target: k.target, dir: k.dir, dist: k.dist };
    }
    const { st, ms } = pose(s, frame, ctx);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else ctx.camera.follow(b.shots, s);
    ctx.camera.setFocus(focusPoint(s, st, _fp, narrowOf(ctx)));
    labels(s, st, ms, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    const { sc } = b;
    sc.rna.dispose();
    for (const f of sc.nxf) f.dispose();
    sc.grains.removeFromParent(); sc.grains.dispose(); sc.grainGeo.dispose(); sc.grains.material.dispose();
    sc.env.dispose();
    sc.end.dispose();
    b.holder.removeFromParent();
    b.group.removeFromParent();
    b = null;
  },
};

/** Pose la scène à l'instant s (fonction pure de s) ; renvoie l'état et celui de l'ARNm. */
function pose(s, frame, ctx) {
  const motion = ctx.motion;
  const { sc, lay } = b;
  const st = exportState(s, lay.L, ctx.reducedMotion);
  // horloge de l'agitation : celle du chapitre 2, prolongée (même image au raccord)
  const time = PROCESSING_DURATION + frame.seconds;
  geneDrift(b.holder, frame.time, motion);
  sc.end.update({ time, motion, bubbleOpen: 0 });
  sc.env.update({ time, motion });
  sc.env.group.visible = s >= 9.5; // l'enveloppe entre dans le champ vers 10,6 s (liste « Dans la scène »)
  b.holder.updateMatrixWorld(true); // la dérive vient de bouger le support : matrices à jour avant l'inverse
  b.inv.copy(sc.end.body.matrixWorld).invert();

  // mRNP : forme du bâtonnet (monde), ramenée dans le repère de l'ARN ; chemin = celui du chapitre 2 replié
  const { rna } = sc, sp = rna.spacing, N = sc.coilPts.length;
  rodLayout(lay, st, sc.coilPts, sp, b.RP, b.AX);
  for (let i = 0; i < N; i++) b.RPL[i].copy(b.RP[i]).applyMatrix4(b.inv);
  const ms = matureState(time, motion);
  const coil = st.coil;
  ms.path = blendedPath(sc.loosePath, b.RPL, sc.s5, sp, coil);
  ms.wiggle = 0.03 * (1 - coil);
  ms.blend = coil;
  rna.update(ms);
  b.ms = ms;

  // protéines de la mRNP : posées sur leur nucléotide, du côté extérieur de la pelote
  const g = st.grains;
  GRAIN_NT.forEach((i, k) => {
    if (g <= 0) { hideInstance(sc.grains, k); return; }
    onDrawn(i, GRAIN_R[k] * 0.55, ms, _p);
    setInstance(sc.grains, k, _p.applyMatrix4(b.inv), _qq.identity(), GRAIN_R[k] * g);
  });
  sc.grains.instanceMatrix.needsUpdate = true;
  // NXF1–NXT1 : fixés sur la mRNP, puis détachés côté cytoplasme (écart net, toujours opaques)
  sc.nxf.forEach((f, i) => {
    f.group.visible = g > 0;
    const mv = f.mesh.visible; // drapeau du maillage : réservé aux fondus de raccord de l'application
    f.update({ time, motion, visible: Math.max(g, 1e-3) });
    f.mesh.visible = mv;
    onDrawn(NXF_NT[i], 0.35, ms, _p);
    // départ : vers l'extérieur, dans le plan de l'image (même profondeur que la pelote, donc net), vers la droite
    _q.subVectors(b.RP[NXF_NT[i]], b.AX[NXF_NT[i]]).setY(0).setZ(0);
    if (_q.x < 0) _q.x = -_q.x;
    _q.normalize().multiplyScalar(2.5).add(_d.set(2.2, 0.2 - 1.4 * i, 0));
    _p.addScaledVector(_q, st.release);
    f.group.position.copy(_p.applyMatrix4(b.inv));
    f.group.quaternion.copy(_qq.setFromRotationMatrix(_m.extractRotation(b.inv)));
  });

  b.decor.update(frame.seconds, motion);
  b.holder.updateMatrixWorld(true);
  return { st, ms };
}

/** Point net : la tête (coiffe), puis le milieu de la pelote (NXF1–NXT1 part à la même profondeur). */
function focusPoint(s, st, out, narrow = false) {
  const N = b.RP.length;
  out.copy(b.RP[0]).lerp(b.RP[Math.round(N * 0.35)], st.coil * (1 - fade(s, DOCK[0] + 1, REL[0] + 1.5, 1)));
  // écran étroit : pendant le passage, le canal du pore (la tête y passe, au même plan net) ; la tête sort par le
  // haut d'un cadre en portrait
  // (rendue à la tête quand la caméra du plan de libération l'a rattrapée : elle sort du cadre jusque-là)
  if (narrow) out.lerp(b.lay.pore, fade(s, PASS[0] - 0.2, PASS[1] + 1.6, 0.8));
  return out;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _fp = new THREE.Vector3();
const _qq = new THREE.Quaternion(), _m = new THREE.Matrix4();
/** Point (monde) à `off` unités au-dessus du nucléotide i, du côté extérieur de la pelote. */
function surfacePoint(i, off, out) {
  _a.subVectors(b.RP[i], b.AX[i]);
  if (_a.lengthSq() < 1e-4) _a.set(1, 0, 0);
  return out.copy(b.RP[i]).addScaledVector(_a.normalize(), off);
}
/** Comme surfacePoint, mais sur le nucléotide tel que dessiné (pelote en cours de formation comprise). */
function onDrawn(i, off, ms, out) {
  surfacePoint(i, off, out).sub(b.RP[i]);
  return out.add(b.sc.rna.group.localToWorld(b.sc.rna.nucleotidePosition(i, ms, _c)));
}
/**
 * Celui des nucléotides MRNA_LABEL_NT tourné vers la caméra (face extérieure de la pelote : visible), tel que
 * dessiné. Direction de la caméra : celle des plans de la fin (fonction pure du temps, pas la caméra lissée).
 */
const TO_CAMERA = new THREE.Vector3(0.12, 0.12, 1).normalize();
function facingNt(ctx, ms, out) {
  let best = -Infinity, bi = MRNA_LABEL_NT[0];
  for (const i of MRNA_LABEL_NT) {
    _a.subVectors(b.RP[i], b.AX[i]).normalize();
    const f = _a.dot(TO_CAMERA);
    if (f > best) { best = f; bi = i; }
  }
  return onDrawn(bi, 0.05, ms, out);
}
const MRNP_PTS = Array.from({ length: 10 }, () => new THREE.Vector3());
// lobes de NXF1–NXT1 (repère du facteur, src/molecules/factors.js) : domaine NTF2 et NXT1, loin de l'ARN
const NXF_LOBES = [new THREE.Vector3(0.78, 0.82, 0.05), new THREE.Vector3(1.05, 0.7, 0.28)];
const _n = new THREE.Vector3();
const NXF_POOL = Array.from({ length: 4 }, () => new THREE.Vector3()), NXF_SCORE = [0, 0, 0, 0], NXF_W = [0, 0, 0, 0], NXF_E = [], NXF_A = [];
/**
 * Lobes de NXF1–NXT1 qui dépassent de la pelote dans l'image : écart (dans le plan de l'image) au nucléotide
 * dessiné le plus proche, sans être derrière lui ; poids (NXF_W) des lobes qui dépassent au moins à 60 % du
 * meilleur, en fondu de 50 à 70 % (l'étiquette choisit ensuite, parmi eux, celui qui est hors interface ; un lobe
 * qui cesse de dépasser s'efface au lieu de sortir d'un coup : pas de saut d'ancre, revue D4).
 */
function nxfLobes(nt) {
  const n = b.sc.rna.length;
  let k = 0, best = 0;
  for (const f of b.sc.nxf) for (const lobe of NXF_LOBES) {
    const l = f.group.localToWorld(NXF_POOL[k].copy(lobe));
    let d2 = Infinity;
    for (let i = 0; i < n; i += 6) {
      // écart dans le plan de l'image (direction de vue des plans du chapitre, TO_CAMERA : fonction du temps seul)
      const r = nt(i, _n).sub(l);
      const along = r.dot(TO_CAMERA);
      NXF_E[i / 6] = r.lengthSq() - along * along;
      NXF_A[i / 6] = -along; // > 0 : le lobe est devant ce nucléotide
      d2 = Math.min(d2, NXF_E[i / 6]);
    }
    // devant / derrière : moyenne sur les nucléotides les plus proches (pondérée), continue quand le plus proche change
    let dz = 0, sw = 0;
    for (let j = 0; j * 6 < n; j++) { const w = Math.exp(-(NXF_E[j] - d2) / 0.08); dz += w * NXF_A[j]; sw += w; }
    dz /= sw;
    NXF_SCORE[k] = Math.sqrt(d2) + 0.5 * Math.min(dz, 1);
    best = Math.max(best, NXF_SCORE[k]);
    k++;
  }
  for (let j = 0; j < NXF_W.length; j++) NXF_W[j] = j < k && best > 0 ? THREE.MathUtils.smoothstep(NXF_SCORE[j] / best, 0.5, 0.7) : 0;
  return NXF_POOL;
}
const ON_RNA = 'key:molecules.items.mrna|key:molecules.items.polyA|key:molecules.items.mrnpProtein';

// Au plus 3 étiquettes à la fois ; chaque terme du texte de l'étape reste ≥ 2,5 s.
function labels(s, st, ms, ctx) {
  const ov = ctx.overlay;
  const tr = ctx.t;
  const { rna, nxf } = b.sc;
  const lay = b.lay;
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const L = (p, text, o) => ov.label(p, text, o);
  // coiffe : point de sa moitié extérieure (au centre, la perle de la base 1 peut la masquer)
  const capW = () => { const a = rna.anchors(ms); return rna.group.localToWorld(_a.copy(a.cap).addScaledVector(_b.subVectors(a.cap, a.fivePrime), 0.55)); };
  // nucléotide i tel que dessiné (monde)
  const nt = (i, out) => rna.group.localToWorld(rna.nucleotidePosition(i, ms, out));
  // coiffe 5′ en tête : à la présentation, puis à l'entrée du canal et pendant la traversée
  const kCap = fade(s, -1, 5.5) + fade(s, DOCK[1] - 1.8, PASS[1] + 0.6);
  // (au passage, au-dessus de l'étiquette du canal central, posée juste en dessous : sans contact)
  if (kCap > 0) L(capW(), tr('data.molecule.cap'), { alpha: kCap, dx: s > DOCK[0] ? 54 : -50, dy: s > DOCK[0] ? -76 : -44, expect: 'cap' });
  // mRNP : un point de la pelote hors de l'interface
  // (écran étroit : jusqu'à 6,6 s, ensuite NXF1 passe devant la pelote)
  const kM = fade(s, 2.5, narrow ? 6.6 : 8.5);
  if (kM > 0) {
    for (let k = 0; k < MRNP_PTS.length; k++) nt(Math.round(rna.length * (0.3 + 0.05 * k)), MRNP_PTS[k]);
    // (écran étroit : pastille au-dessus du point, vers le milieu : sous le point, elle tomberait sur le panneau ;
    // l'ancre suit `prefer`, sans barycentre : le premier point de la pelote y est caché par NXF1, le barycentre tombe
    // entre les spires ; écran large : premier point visible de la liste)
    ov.labelAmong(MRNP_PTS, tr('chapters.export.labels.mrnp'), { blend: !narrow, order: !narrow, alpha: kM, dx: 50, dy: narrow ? -46 : 46, prefer: narrow ? [-0.1, 0.1] : [0.5, -0.1], maxDepth: 50, expect: ON_RNA });
  }
  // NXF1–NXT1 : fixé, puis qui se détache
  const kN = st.grains * (fade(s, 4, 8.5) + fade(s, S.cytoplasm, NXF_OFF[1] + 2.5));
  if (kN > 0.02) ov.labelAmong(nxfLobes(nt), tr('molecules.items.nxf1.name'), { weights: NXF_W, blend: true, order: true, near: [60, 160], alpha: Math.min(1, kN), dx: 46, dy: -44, prefer: narrow ? [0, 0.3] : [0.4, 0.3], maxDepth: 60, expect: 'nxf1' });
  // (pore, barrière FG : pièces d'un même anneau, plein ; l'ancre glisse de l'une à l'autre plutôt que de s'effacer)
  // pore, puis enveloppe : l'un après l'autre (≥ 2,5 s lisibles chacun), jamais deux pastilles sur la même pièce ;
  // l'enveloppe sur la tranche de sa double membrane (liserés de la coupe), sinon sur la membrane gardée
  const kP = fade(s, 11.4, 15.1); // (≥ 2,8 s lisibles, revue D5 passe 2)
  if (kP > 0) ov.labelAmong(lay.marks.pore, tr('molecules.items.nuclearPore.name'), { blend: true, near: [60, 160], alpha: kP, dx: 56, dy: -40, prefer: [0.55, 0.1], maxDepth: 60, expect: 'nuclearPore' });
  const kE = fade(s, 14.9, 18.6);
  // (grand écran : l'accrochage cadre la tranche de la double membrane, à droite du pore ; l'étiquette vise la
  // ligne du haut, pastille dessous, entre les deux membranes ; l'ancre glisse le long de la tranche)
  if (kE > 0) ov.labelAmong(lay.marks.membrane.length && narrow ? lay.marks.membrane : lay.marks.envelope, tr('molecules.items.nuclearEnvelope.name'),
    // (grand écran : pastille à gauche de l'ancre, la tranche part vers le bord droit ; candidats dispersés)
    { blend: true, near: narrow ? [90, 200] : [160, 340], alpha: kE, dx: narrow ? 40 : -40, dy: narrow ? -40 : 40, prefer: narrow ? [0.4, 0.5] : [0.8, 0.72], maxDepth: narrow ? 60 : 90, expect: 'nuclearEnvelope' });
  // barrière FG : dans le canal, nommé (revue D5 passe 4 : « canal central (barrière FG) » ; écran étroit : « canal
  // central », pastille courte, la barrière FG reste dans « Dans la scène »)
  const kF = fade(s, PASS[0] - 0.4, PASS[1] + 0.9);
  if (kF > 0) ov.labelAmong(lay.marks.fg, tr(narrow ? 'chapters.export.labels.channelShort' : 'chapters.export.labels.channel'), { blend: true, order: !narrow, near: [60, 160], alpha: kF, dx: 64, dy: 30, prefer: [0.6, -0.1], maxDepth: 60, expect: 'key:molecules.items.fgBarrier' });
  // côtés de l'enveloppe, une fois la mRNP sortie
  // (noyau : 0,8 s plus tôt, il sort du champ pendant le mouvement vers le cytoplasme ; ≥ 2,5 s lisibles)
  const kSn = fade(s, PASS[1] - 0.4, PASS[1] + 4.6);
  // (à droite du pore : à gauche, l'ancre passait sous la colonne de texte au début du mouvement vers le cytoplasme)
  if (kSn > 0) L(_a.copy(lay.pore).add(_b.set(narrow ? -5.5 : 5.5, 0, 0)).addScaledVector(UP, -lay.gap / 2 - 0.7), tr('chapters.export.labels.nucleusSide'), { kind: 'tag', alpha: kSn });
  const kS = fade(s, PASS[1] + 0.4, PASS[1] + 4.6);
  if (kS > 0) {
    // cytoplasme : à gauche de la mRNP qui en sort (toujours au-dessus de l'enveloppe)
    const top = lay.pore.y + lay.gap / 2 + 3;
    _c.copy(b.RP[Math.round(b.RP.length * 0.2)]).add(_b.set(-5, 0, 0));
    L(_c.setY(Math.max(top, _c.y)), tr('chapters.export.labels.cytoplasmSide'), { kind: 'tag', alpha: kS });
  }
  // fin : l'ARNm dans le cytoplasme
  const kR = fade(s, NXF_OFF[0] + 0.6, DURATION + 1);
  if (kR > 0) L(facingNt(ctx, ms, _b), tr('data.molecule.mrna'), { alpha: kR, dx: -50, dy: 46, expect: 'key:molecules.items.mrna|key:molecules.items.polyA' });

  // facteurs de temps : errance accélérée ; accrochage et libération ralentis ×EXPORT_SLOW, passage ×EXPORT_PASS_SLOW
  if (s >= DOCK[0] && s < REL[1]) ov.note(tr('ui.chapter.slowedBy', { x: ctx.formatNumber(s >= PASS[0] && s < PASS[1] ? EXPORT_PASS_SLOW : EXPORT_SLOW) }));
  else if (s >= TRAVEL[0] && s < DOCK[0]) ov.note(tr('ui.chapter.acceleratedTravel', { min: ctx.formatNumber(TRAVEL_TIME[0]), max: ctx.formatNumber(TRAVEL_TIME[1]) }));
  ov.scale(1 / SCENE_UNITS_PER_NM);
}
