// Chapitre 4 — Charge des ARNt (cytoplasme). La méthionyl-ARNt synthétase (MetRS) active une méthionine avec de
// l'ATP (Met-AMP + PPi), écarte un ARNt dont l'anticodon ne convient pas (celui de l'alanine, qui lit le codon 2),
// reconnaît l'ARNt initiateur (anticodon 3′-UAC-5′), transfère la méthionine sur le A terminal de son extrémité
// CCA (l'AMP part), puis libère le Met-ARNtᵢ, qui rejoint au chapitre 5 la pose du complexe 43S (raccord sans
// voile). docs/SCIENCE.md §3 étape 4, §7.1 n° 31.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { runSteps } from './prepare-util.js';
import { easeInOut, smoothstep } from '../core/math.js';
import { START_CODON, complementRna, translate, HUMAN_TRNA } from '../data/genetic-code.js';
import { CODONS } from '../data/insulin.js';
import { aminoAcid, aminoAcidClass } from '../data/amino-acids.js';
import {
  createTrna, createSynthetase, prepareFactorGeometry, SCENE_UNITS_PER_NM, AA_RADIUS, PURINE_RADIUS_NM, nm,
  AA_CLASS_ROLE, AA_SHAPE, DENSE, aminoAcidOptions,
} from '../molecules/index.js';
import { aminoAcidGeometry, nucleotideGeometry, setInstance, disposeObject } from '../molecules/util.js';
import { roleMesh } from '../molecules/roles.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';
import { initiationOpeningShot } from './05-initiation.js';
import { CHARGING_DURATION, TRNAI_SEED, TRNA_LOOK, TRNAI_QUAT, HANDOFF, TRNAI_BOUND } from './translation-scene.js';

const DURATION = CHARGING_DURATION;
const S = { pool: 0, activate: 4.5, reject: 10, recognize: 14.3, transfer: 19.5, release: 23.5 }; // (recognize : dès que l’ARNt-Ala est sorti)
const BEATS = Object.values(S);
// gestes (secondes du chapitre) ; chaque geste clé est précédé d'environ 1 s de calme (DIRECTION-ARTISTIQUE §5.2)
const ATP_IN = [5.0, 7.0], MET_IN = [5.2, 7.2];
const REACT = 7.5;              // liaison Met–AMP : le pyrophosphate se détache
const PPI_OUT = [9.2, 13.6];    // (il reste un instant près du site, nommé, puis part)
const WRONG_IN = [9.4, 11.4], WRONG_TEST = 12.6, WRONG_OUT = [12.6, 13.8];
const RIGHT_IN = [13.9, 16.6];   // (entre dès que l’ARNt-Ala est sorti : dans le cadre dès l’étape « Le bon ARNt »)
const MOVE_MET = [20.2, 21.4];  // la méthionine passe de l'AMP au A terminal de l'ARNt
const AMP_OUT = [22.0, 24.4];
const RELEASE = [24.6, 27.4];

// faits affichés (src/data) : codon initiateur, ARNt rejeté = celui du codon 2 de l'ARNm d'INS (Ala, GCC)
const INIT_ANTICODON = complementRna(START_CODON); // aligné base à base sous AUG, lu 3′ → 5′
const WRONG_CODON = CODONS[1].rnaCodon;
// anticodon réel de l'ARNt-Ala qui lit GCC (inosine en 34 ; aucun ARNt-Ala GGC jugé fonctionnel chez l'humain), aligné 3′→5′ sous le codon
const ALA_TRNA = HUMAN_TRNA.AlaGCC;
if (ALA_TRNA.codon !== WRONG_CODON) throw new Error('chapitre 4 : le codon 2 d\'INS n\'est plus GCC (src/data)');
const WRONG_ANTICODON = ALA_TRNA.mature.split('').reverse().join('');
const MET = translate(START_CODON);
const BEAT_PARAMS = {
  pool: { start: START_CODON },
  reject: { anticodon: WRONG_ANTICODON, aa: aminoAcid(translate(WRONG_CODON)).code3, codon: WRONG_CODON },
  recognize: { anticodon: INIT_ANTICODON, start: START_CODON },
};
const SUBJECT = {
  pool: ['aars', 'aaHydrophobic', 'baseA'], activate: ['aaHydrophobic', 'baseA', 'aars'], reject: ['trna', 'aars'],
  recognize: ['trna', 'aars'], transfer: ['aaHydrophobic', 'trna', 'aars'], release: ['trna', 'aaHydrophobic'],
};

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;

// ── Repère de la MetRS (local) : celui de l'ARNt fixé (anticodon à l'origine, extrémité CCA en +y, coude en +z) ──
// site actif : adénosine de l'ATP, phosphates α, β, γ, méthionine (en avant de la poche où se loge l'extrémité CCA)
const SITE = {
  // (phosphates au contact les uns des autres, ≈ 2 × PHOS_R entre centres : une chaînette, pas quatre objets)
  aden: v3(0.62, 1.52, 0.24), pa: v3(0.43, 1.43, 0.3), pb: v3(0.42, 1.339, 0.351), pg: v3(0.442, 1.246, 0.394),
  met: v3(0.2, 1.37, 0.32),
};
const ATP_FROM = v3(1.55, 0.55, 1.05);   // l'ATP arrive de la droite, en avant
const MET_FROM = v3(1.3, 1.65, 0.9);   // la méthionine, d'en haut à droite
const PPI_TO = v3(1.4, -0.9, 1.0);      // départ du pyrophosphate (décalage)
const PPI_TO_NARROW = v3(0.8, -0.5, 0.8); // écran étroit : reste dans l'image
let ppiTo = PPI_TO;
const AMP_TO = v3(0.3, 0.95, 0.95);      // départ de l'AMP (décalage) : vers le haut et l'avant, du côté de la caméra
const WRONG_FROM = v3(-1.2, 0.6, 1.5), WRONG_AT = v3(-0.24, -0.07, 0.34), WRONG_TO = v3(-1.9, 2.7, -0.6);
// sortie de l'ARNt rejeté (pas sur le trajet du suivant) : vers le haut et l'arrière ; écran étroit (interface en
// haut et en bas) : vers la gauche. Choisie à l'entrée et au changement de format ; fixe ensuite.
const WRONG_TO_NARROW = v3(-2.8, 0.9, 0.6);
let wrongTo = WRONG_TO;
const RIGHT_FROM = v3(-1.4, 0.3, 1.4);
const FRAME_Q = new THREE.Quaternion().copy(TRNAI_QUAT);
const FRAME_INV = FRAME_Q.clone().invert();
/** Pose de passage (repère local) : anticodon du Met-ARNtᵢ à HANDOFF (monde), même orientation. */
const HANDOFF_L = HANDOFF.clone().sub(TRNAI_BOUND).applyQuaternion(FRAME_INV);
// points de la MetRS (repère local) : enveloppe pour le cadrage, ancres d'étiquette sur sa face visible
const SYN_BOX = [v3(-0.3, -0.25, -0.8), v3(0.9, -0.25, 0.2), v3(0.9, 1.6, -0.8), v3(-0.3, 1.6, 0.2), v3(0.7, 0.7, -0.5)];
const SYN_MARKS = [v3(0.62, 0.62, -0.24), v3(0.6, 0.95, -0.28), v3(0.5, 0.32, -0.2), v3(0.42, 0.06, -0.05)];

// boîte de l'ARNt (repère de l'ARNt : anticodon à l'origine, coude vers +z) : cadrage
const TRNA_BOX = [-0.3, 0.3].flatMap((x) => [-0.3, 1.36].flatMap((y) => [-0.3, 1.05].map((z) => v3(x, y, z))));
/** Inclinaison des ARNt (autour de z local) pendant leur approche et leur départ ; redressés à l'arrivée. */
const tiltOf = (st, which, out) => out.setFromAxisAngle(_zAxis, which === 'wrong'
  ? 0.32 * (1 - st.wrongIn) + 0.3 * st.wrongOut + 0.08
  : 0.3 * (1 - st.rightIn));

/** Arc : de a vers b selon k (0..1), soulevé de `lift` au milieu. */
function arc(a, b, k, lift, out) {
  return out.copy(a).lerp(b, k).addScaledVector(lift, Math.sin(Math.PI * k));
}
const UPLIFT = v3(0, 0.35, 0.25);

/** Repères de temps (secondes du chapitre), pour les tests. */
export const CHARGING_TIMES = Object.freeze({ S, ATP_IN, MET_IN, REACT, PPI_OUT, WRONG_IN, WRONG_OUT, RIGHT_IN, MOVE_MET, AMP_OUT, RELEASE });

/**
 * État du chapitre à l'instant s (fonction pure) : arrivées (0..1), liaison Met–AMP faite, départs (0..1), ARNt
 * chargé, libération (0..1).
 */
export function chargingState(s) {
  const k = (r) => easeInOut(smoothstep(r[0], r[1], s));
  return {
    atp: k(ATP_IN), met: k(MET_IN), bonded: s >= REACT, ppi: k(PPI_OUT),
    wrongIn: k(WRONG_IN), wrongOut: k(WRONG_OUT), rightIn: k(RIGHT_IN),
    transfer: k(MOVE_MET), charged: s >= MOVE_MET[1], amp: k(AMP_OUT), release: k(RELEASE),
  };
}

/** Positions (repère local) des pièces à l'état st : écrit dans P (vecteurs réutilisés). */
function localPose(st, P) {
  // ATP : translation rigide de la chaîne A–Pα–Pβ–Pγ jusqu'au site
  const dAtp = _a.subVectors(ATP_FROM, SITE.aden).multiplyScalar(1 - st.atp);
  dAtp.addScaledVector(UPLIFT, 0.6 * Math.sin(Math.PI * st.atp));
  for (const n of ['aden', 'pa', 'pb', 'pg']) P[n].copy(SITE[n]).add(dAtp);
  // pyrophosphate (Pβ–Pγ) : part après la liaison
  if (st.ppi > 0) { _b.copy(ppiTo).multiplyScalar(st.ppi).addScaledVector(UPLIFT, -0.5 * Math.sin(Math.PI * st.ppi)); P.pb.add(_b); P.pg.add(_b); }
  // AMP (A–Pα) : part après le transfert
  if (st.amp > 0) { _b.copy(AMP_TO).multiplyScalar(st.amp).addScaledVector(UPLIFT, 0.4 * Math.sin(Math.PI * st.amp)); P.aden.add(_b); P.pa.add(_b); }
  arc(MET_FROM, SITE.met, st.met, UPLIFT, P.met);
  // ARNt de l'alanine : approche, essai à l'entrée du domaine de l'anticodon, départ
  if (st.wrongOut > 0) arc(WRONG_AT, wrongTo, st.wrongOut, UPLIFT, P.wrong); else arc(WRONG_FROM, WRONG_AT, st.wrongIn, UPLIFT, P.wrong);
  // ARNt initiateur : approche, fixation, puis libération vers la pose de passage
  if (st.release > 0) arc(_c.set(0, 0, 0), HANDOFF_L, st.release, _d.set(-0.2, 0.25, 0.3), P.right);
  else arc(RIGHT_FROM, _c.set(0, 0, 0), st.rightIn, UPLIFT, P.right);
  return P;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const newPose = () => Object.fromEntries(['aden', 'pa', 'pb', 'pg', 'met', 'wrong', 'right'].map((n) => [n, new THREE.Vector3()]));

let b = null;
let pre = null;

/** Monde ← repère local de la MetRS. */
const toWorld = (p, out = new THREE.Vector3()) => out.copy(p).applyQuaternion(FRAME_Q).add(TRNAI_BOUND);
// inclinaison d'un ARNt pendant son approche (autour de l'axe z local), redressé à l'arrivée
const _zAxis = new THREE.Vector3(0, 0, 1);

function buildScene(style) { return runSteps(buildSceneSteps(style)); }

// même construction, une pièce par pas (prepare : une pièce par image)
function* buildSceneSteps(style) {
  const frame = new THREE.Group();
  frame.name = 'metrs-frame';
  frame.position.copy(TRNAI_BOUND);
  frame.quaternion.copy(FRAME_Q);
  const syn = createSynthetase(style, { seed: 1402 });
  frame.add(syn.group);
  yield;
  const cls = aminoAcidClass(MET);
  const met = roleMesh(style, aminoAcidGeometry(AA_SHAPE[cls]), AA_CLASS_ROLE[cls], { ...aminoAcidOptions(AA_SHAPE[cls]), finish: 'lit' });
  met.name = 'charging:met';
  met.scale.setScalar(AA_RADIUS);
  // visibilité portée par des groupes : le fondu de présence d'un raccord rend visibles tous les maillages
  const metG = new THREE.Group(), adenG = new THREE.Group();
  metG.add(met);
  frame.add(metG);
  // ATP : adénosine (perle de la base A) et trois phosphates (petites perles ivoire du squelette de l'ARN)
  const aden = style.mesh(nucleotideGeometry(), 'baseA', { ...DENSE, finish: 'lit' });
  aden.name = 'charging:adenosine';
  const phosGeo = style.shapes.blobGeometry({ detail: 3, seed: 1403, radii: [1, 0.94, 0.97], bumps: [{ freq: 2.4, amp: 0.05 }] });
  const phos = style.instanced(phosGeo, 'mrna', 3, DENSE);
  phos.name = 'charging:phosphates';
  adenG.add(aden);
  frame.add(adenG, phos);
  yield;
  const wrong = createTrna(style, { codon: WRONG_CODON, anticodon: ALA_TRNA.mature, seed: 1404, ...TRNA_LOOK });
  yield;
  const right = createTrna(style, { codon: START_CODON, seed: TRNAI_SEED, ...TRNA_LOOK });
  // même ordre de dessin qu'au chapitre 5 (ARNt lu au travers de la 60S) : même rendu au raccord
  for (const t of [wrong, right]) { t.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; }); frame.add(t.group); }
  return { frame, syn, met, metG, aden, adenG, phos, phosGeo, wrong, right };
}

function buildShots(ctx, sc) {
  const narrow = narrowOf(ctx);
  wrongTo = narrow ? WRONG_TO_NARROW : WRONG_TO;
  ppiTo = narrow ? PPI_TO_NARROW : PPI_TO;
  const P = newPose();
  const W = (p) => toWorld(p);
  // points (monde) de l'instant x : ceux que nomme `which`
  const at = (x, which) => {
    localPose(chargingState(x), P);
    const out = [];
    for (const w of which) {
      if (w === 'syn') out.push(...SYN_BOX.map(W));
      else if (w === 'atp') out.push(W(P.aden), W(P.pg));
      else if (w === 'trnaW' || w === 'trnaR') {
        const o = w === 'trnaW' ? P.wrong : P.right;
        const q = tiltOf(chargingState(x), w === 'trnaW' ? 'wrong' : 'right', new THREE.Quaternion());
        out.push(...TRNA_BOX.map((c) => W(c.clone().applyQuaternion(q).add(o))));
      } else out.push(W(P[w]));
    }
    return out;
  };
  const F = narrow ? 0.85 : 1;
  const fk = (atS, pts, dir, minDist, margin = 0.06) => {
    const d = v3(...dir).normalize();
    const k = ctx.camera.fitShot(pts, d, { minDist: fogSafeDist(ctx, 'cytoplasm', minDist * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin });
    return { at: atS, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const DIR = [0.42, 0.3, 1], SIDE = [-0.55, 0.3, 0.85];
  // une clé marque le DÉBUT d'un mouvement (≥ 2,2 s) : la caméra est arrivée avant l'étape qu'elle prépare
  const shots = [
    // l'enzyme, la méthionine et l'ATP libres
    fk(0, [...at(0, ['syn', 'met', 'atp'])], DIR, 4.2),
    // activation : la méthionine et l'ATP depuis leur départ, le site actif, le départ du pyrophosphate
    fk(2.0, [...at(5.4, ['syn', 'met', 'atp']), ...at(7.6, ['met', 'atp']), ...at(9.6, ['pb', 'pg'])], [0.5, 0.32, 1], 3.6),
    // l'ARNt de l'alanine : approche, essai, départ — vu de côté (le L de l'ARNt se lit)
    fk(7.2, [...at(9.6, ['syn', 'trnaW']), ...at(10.6, ['trnaW']), ...at(WRONG_TEST, ['trnaW']), ...at(13.1, ['trnaW'])], SIDE, 4.4, 0.14),
    // l'ARNt initiateur : approche et fixation
    fk(11.8, [...at(14.2, ['syn', 'trnaR']), ...at(15.2, ['trnaR']), ...at(RIGHT_IN[1], ['trnaR'])], SIDE, 4.2, 0.14),
    // transfert : l'extrémité CCA, la méthionine et l'AMP qui part
    fk(17.2, [...at(20, ['trnaR', 'met', 'aden']), ...at(23.6, ['aden', 'pa']), ...at(20, ['syn'])], [-0.35, 0.3, 0.95], 3.8),
    // libération : le Met-ARNtᵢ rejoint la pose de passage (direction proche du premier plan du chapitre 5)
    fk(22.8, [...at(24, ['syn', 'trnaR']), ...at(DURATION, ['trnaR'])], [-0.3, 0.32, 1], 4.4, 0.13),
    // fin de la libération : recul jusqu'au premier plan du chapitre 5 (le 43S y apparaîtra sur place)
    { at: 25.2, ...initiationOpeningShot(ctx) },
  ];
  // mouvement réduit : plan d'origine de chaque étape (la direction et la distance minimale)
  const reducedShots = [shots[0], shots[1], shots[2], shots[3], shots[4], shots[5]];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 2.5 }));
  return { shots, views, reducedShots };
}

function buildDecor(ctx, shots, views) {
  const asp = ctx.camera.camera?.aspect ?? 1.6, rec = asp < 1 ? 0.75 / asp : 1;
  const sight = shots.flatMap((k) => [0.2, 0.4, 0.6, 0.8].map((u) => ({ center: v3(...k.dir).multiplyScalar(k.dist * rec * u).add(v3(...k.target)).toArray(), radius: 3 })));
  return ctx.style.createDecor({
    seed: 1405, center: TRNAI_BOUND.toArray(), crowd: 80, views, foreground: asp < 1 ? 0 : 1,
    avoid: [{ center: TRNAI_BOUND.toArray(), radius: 5 }, { center: HANDOFF.toArray(), radius: 4 }, ...sight],
  });
}

export default {
  ...manifestEntry('trnaCharging'),
  duration: DURATION,
  place: 'cytoplasm',
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  // coupe depuis le pore (autre lieu, autre plan) : fondu presque complet par la couleur du fond
  veilPeak: 0.985,
  cheats: ['trnaChargingStylized', 'trnaEqualArms', 'factorsStylized', 'aminoAcidBeads', 'nucleotideBeads'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:trnaCharging';
    root.add(group);
    const sc = pre?.sc ?? (pre?.scSteps ? runSteps(pre.scSteps) : buildScene(style));
    group.add(sc.frame);
    ctx.picking.register(sc.syn.mesh, 'molecules.items.metRs');
    // (la méthionine garde son nom une fois sur l'ARNt : même perle, même nom aux chapitres 4 et 5)
    ctx.picking.register(sc.met, () => (b?.st?.bonded && !b?.st?.charged ? 'molecules.items.metAmp' : 'molecules.items.methionine'));
    // (après le transfert, l'adénosine et son phosphate sont l'AMP, plus le Met-AMP)
    ctx.picking.register(sc.aden, () => (b?.st?.amp > 0 || b?.st?.transfer >= 0.5 ? 'molecules.items.amp' : b?.st?.bonded ? 'molecules.items.metAmp' : 'molecules.items.atp'));
    ctx.picking.register(sc.phos, (id) => (b?.st?.bonded && id > 0 ? 'molecules.items.pyrophosphate' : b?.st?.amp > 0 || b?.st?.transfer >= 0.5 ? 'molecules.items.amp' : b?.st?.bonded ? 'molecules.items.metAmp' : 'molecules.items.atp'));
    for (const [o, k] of sc.wrong.pickables) ctx.picking.register(o, k);
    const KEY4 = { 'molecules.items.trna': 'molecules.items.initiatorTrna', 'molecules.items.aminoAcid': 'molecules.items.methionine' };
    for (const [o, k] of sc.right.pickables) ctx.picking.register(o, KEY4[k] ? KEY4[k] : typeof k === 'function' ? (i) => (k(i) === 'molecules.items.trna' ? 'molecules.items.initiatorTrna' : k(i)) : k);
    const r = buildShots(ctx, sc);
    const decor = pre?.decor ?? buildDecor(ctx, r.shots, r.views);
    pre = null;
    group.add(decor.group);
    b = { group, sc, decor, ...r, fixed: [], P: newPose(), st: null };
  },

  /** Construit à l'avance : géométrie de la synthétase (par tranches), scène, décor. */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!prepareFactorGeometry('synthetase', budget)) return false;
    pre ??= {};
    if (!pre.sc) {
      pre.scSteps ??= buildSceneSteps(ctx.style);
      const r = pre.scSteps.next();
      if (r.done) pre.sc = r.value;
      return false;
    }
    if (!pre.decor) { const r = buildShots(ctx, pre.sc); pre.decor = buildDecor(ctx, r.shots, r.views); return false; }
    // shaders compilés en parallèle avant l'entrée (pas d'arrêt à la première image)
    if (!pre.compiled && ctx.precompile) {
      const g = new THREE.Group();
      g.children.push(pre.sc.frame, pre.decor.group);
      pre.compiled = ctx.precompile(g);
      g.children.length = 0;
      return false;
    }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    const r = buildShots(ctx, b.sc);
    Object.assign(b, { shots: r.shots, views: r.views, reducedShots: r.reducedShots, fixed: [] });
  },

  reducedCuts() { return b ? cutsOf(b.fixed) : []; },
  shotFits() { return b ? b.shots.map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    if (ctx.reducedMotion) {
      b.fixed[bi] ??= fitBeatShots(ctx, {
        owners: [b.group], s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: b.reducedShots[bi],
        maxDist: fogSafeDist(ctx, 'cytoplasm', 60), radius: 3, depth: 2,
        pose: (x) => { pose(x, frame, ctx); return focusPoint(x, new THREE.Vector3()); },
      });
    }
    pose(s, frame, ctx);
    // raccord sans voile avec le chapitre 5 : il reprend le Met-ARNtᵢ à l'identique ; cette copie se cache
    b.sc.right.group.visible = !frame.outgoing && b.sc.right.group.visible;
    // la MetRS s'efface avant la frontière (pas de fantôme pendant l'arrivée du 43S)
    b.sc.syn.group.userData.fade = 1 - smoothstep(RELEASE[1] - 0.2, DURATION - 0.3, s);
    ctx.style.setPresence(b.sc.syn.group, frame.presence);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else ctx.camera.follow(b.shots, s);
    ctx.camera.setFocus(focusPoint(s, _fp));
    labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    const { sc } = b;
    sc.syn.dispose(); sc.wrong.dispose(); sc.right.dispose();
    sc.phosGeo.dispose();
    disposeObject(sc.frame);
    b.group.removeFromParent();
    b = null;
  },
};

const _fp = new THREE.Vector3();
const IDENT = new THREE.Quaternion();
const ADEN_R = nm(PURINE_RADIUS_NM) * 0.95; // perle de l'adénosine : celle d'un nucléotide d'ARN
const PHOS_R = 0.055; // phosphate : ≈ 0,4 × le rayon de la méthionine (second indice que la couleur, DA §2.8)

/** Pose la scène à l'instant s (fonction pure de s). */
function pose(s, frame, ctx) {
  const { sc } = b;
  const motion = ctx.motion, time = s;
  const st = chargingState(s);
  b.st = st;
  const P = localPose(st, b.P);
  sc.syn.update({ time, motion });
  // ARNt de l'alanine : présent de son arrivée à son départ
  const wv = s >= WRONG_IN[0] - 0.2 && s <= WRONG_OUT[1] + 0.2;
  sc.wrong.group.visible = wv;
  if (wv) {
    sc.wrong.group.position.copy(P.wrong);
    tiltOf(st, 'wrong', sc.wrong.group.quaternion);
    sc.wrong.update({ time, motion, charged: 0 });
  }
  // ARNt initiateur : arrive non chargé, chargé au transfert, libéré vers la pose de passage
  const rv = s >= RIGHT_IN[0] - 0.2;
  sc.right.group.visible = rv;
  if (rv) {
    sc.right.group.position.copy(P.right);
    tiltOf(st, 'right', sc.right.group.quaternion);
    sc.right.update({ time, motion, charged: st.charged ? 1 : 0 });
  }
  b.group.updateMatrixWorld(true);
  // méthionine : libre, puis liée à l'AMP, puis sur l'ARNt (la perle de l'ARNt prend le relais, au même point)
  sc.metG.visible = !st.charged;
  if (st.transfer > 0) {
    const target = sc.frame.worldToLocal(sc.right.group.localToWorld(sc.right.anchor('aminoAcid', { time, motion }, _a)));
    sc.met.position.copy(SITE.met).lerp(target, st.transfer).addScaledVector(UPLIFT, 0.25 * Math.sin(Math.PI * st.transfer));
  } else sc.met.position.copy(P.met);
  sc.met.rotation.set(0.3 * s * motion, 0.2 * s * motion, 0);
  // ATP → Met-AMP + PPi → AMP ; le pyrophosphate et l'AMP partis s'effacent hors du champ
  // (ils rapetissent sur la fin de leur départ : pas de disparition brusque)
  const kAmp = 1 - smoothstep(0.8, 1, st.amp), kPpi = 1 - smoothstep(0.8, 1, st.ppi);
  sc.aden.position.copy(P.aden);
  sc.aden.scale.setScalar(ADEN_R * Math.max(kAmp, 1e-4));
  sc.adenG.visible = kAmp > 0;
  setInstance(sc.phos, 0, P.pa, IDENT, PHOS_R * kAmp);
  setInstance(sc.phos, 1, P.pb, IDENT, PHOS_R * kPpi);
  setInstance(sc.phos, 2, P.pg, IDENT, PHOS_R * kPpi);
  sc.phos.instanceMatrix.needsUpdate = true;
  sc.phos.computeBoundingSphere();
  b.decor.update(s, motion);
  b.group.updateMatrixWorld(true);
}

/** Point net : le sujet de l'instant (site actif, ARNt qui arrive ou part). */
function focusPoint(s, out) {
  const { sc } = b;
  // points fixes (repère local) enchaînés par fondus : la profondeur nette (et la barre d'échelle) varie sans saut
  const site = _a.copy(SITE.met).lerp(SITE.aden, 0.4);
  // dès le début : entre le site actif et la méthionine (et l'ATP) qui attendent, nets tous deux (revue C3)
  out.copy(site).lerp(FOCUS_IN, 0.55);
  out.lerp(_b.copy(site).lerp(FOCUS_IN, 0.4), smoothstep(S.activate - 0.6, S.activate, s));
  out.lerp(site, smoothstep(MET_IN[1] - 1, MET_IN[1], s));
  // ARNt qui arrivent : la mise au point les accompagne jusqu'à leur place (l'ARNt rejeté : jusqu'à l'essai)
  const st = b.st;
  arc(WRONG_FROM, WRONG_AT, st.wrongIn, UPLIFT, _b).add(_c.set(0, 0.6, 0.3)).lerp(FOCUS_ENZ, 0.25);
  out.lerp(_b, smoothstep(S.reject - 0.6, S.reject, s));
  _b.copy(b.P.right).add(_c.set(0, 0.62, 0.3));
  out.lerp(_b, smoothstep(S.recognize - 0.6, S.recognize, s));
  out.lerp(_b.copy(SITE.met).lerp(_c.set(0, 1.2, 0), 0.5), smoothstep(S.transfer - 0.6, S.transfer, s));
  // libération : suit l'ARNt (immobile au début de la libération : pas de saut)
  out.lerp(_b.copy(b.P.right).add(_c.set(0, 0.62, 0.3)), smoothstep(RELEASE[0] - 0.8, RELEASE[0], s));
  sc.frame.localToWorld(out);
  return out;
}

const FOCUS_ENZ = v3(0.6, 0.8, -0.3), FOCUS_IN = MET_FROM.clone().lerp(ATP_FROM, 0.5);
const ON_TRNA = 'trna|baseA|baseU|baseC|baseG|baseI|aaHydrophobic';
const _l = new THREE.Vector3();
const SYN_W = SYN_MARKS.map(() => new THREE.Vector3());

// Au plus 3 étiquettes à la fois ; chaque terme du texte de l'étape reste ≥ 2,5 s.
function labels(s, ctx) {
  const ov = ctx.overlay, tr = ctx.t;
  const { sc } = b;
  const narrow = narrowOf(ctx);
  const W = (p) => sc.frame.localToWorld(_l.copy(p));
  const trnaPoint = (t, name) => t.group.localToWorld(t.anchor(name, undefined, _l));
  // MetRS : sur sa face visible (dos de la pince), au début et à la fin
  const kS = fade(s, 0.3, 5.7); // (pas en fin de chapitre : la MetRS y est floue, hors du plan de netteté)
  if (kS > 0) { SYN_MARKS.forEach((p, i) => W(p) && SYN_W[i].copy(_l)); ov.labelAmong(SYN_W, tr('chapters.trnaCharging.labels.metRs'), { blend: true, near: [50, 130], alpha: kS, dx: 54, dy: 44, prefer: narrow ? [0.3, 0.3] : [0.5, -0.2], maxDepth: 40, expect: 'aars' }); }
  // méthionine libre, puis Met-AMP
  const kM = fade(s, 0.6, MET_IN[1] + 0.2);
  if (kM > 0) ov.label(W(sc.met.position), tr('chapters.trnaCharging.labels.met'), { alpha: kM, dx: 46, dy: -40, expect: 'aaHydrophobic' });
  const kA = fade(s, 1.2, REACT + 0.1);
  if (kA > 0) ov.label(W(sc.aden.position), tr('chapters.trnaCharging.labels.atp'), { alpha: kA, dx: 48, dy: 40, expect: 'baseA|mrna' });
  const kMA = fade(s, REACT - 0.5, S.reject + 0.3);
  if (kMA > 0) ov.label(W(sc.met.position), tr('chapters.trnaCharging.labels.metAmp'), { alpha: kMA, dx: -50, dy: -42, expect: 'aaHydrophobic|baseA|mrna' });
  // PPi nommé une fois sorti de la poche (avant, il n'est vu qu'à travers l'enzyme)
  const kP = fade(s, PPI_OUT[0] - 0.1, PPI_OUT[0] + 3.4); // fini avant que le PPi ne s’efface (dernier cinquième de sa sortie)
  if (kP > 0) ov.label(W(_d.copy(b.P.pb)), tr('chapters.trnaCharging.labels.ppi'), { alpha: kP, dx: 40, dy: 34, expect: 'mrna' });
  // ARNt de l'alanine : nommé, puis son anticodon non reconnu
  const kW = fade(s, WRONG_IN[0], WRONG_OUT[0] + 0.1); // éteint avant que l'ARNt rejeté ne gagne le bord haut
  if (kW > 0 && sc.wrong.group.visible) ov.label(trnaPoint(sc.wrong, 'elbow'), tr('chapters.trnaCharging.labels.wrongTrna'), { alpha: kW, dx: -54, dy: -40, expect: ON_TRNA });
  // (éteint avant que l'ARNt rejeté ne file : sinon la pastille le suit à plus de 40 px par image ; revue D4)
  const kWa = smoothstep(S.reject + 0.02, S.reject + 0.52, s) * (1 - smoothstep(WRONG_OUT[0] + 0.35, WRONG_OUT[0] + 0.6, s)); // dès le départ du nom du Met-AMP (≤ 3 étiquettes)
  if (kWa > 0 && sc.wrong.group.visible) ov.label(trnaPoint(sc.wrong, 'anticodon'), tr('chapters.trnaCharging.labels.wrongAnticodon', { anticodon: WRONG_ANTICODON }), { alpha: kWa, kind: 'tag', dx: narrow ? 40 : -60, dy: 40, expect: ON_TRNA });
  // ARNt initiateur : nommé, son anticodon, son extrémité 3′
  const kI = fade(s, RIGHT_IN[0] + 0.3, S.transfer + 0.5);
  if (kI > 0) ov.label(trnaPoint(sc.right, 'elbow'), tr('chapters.trnaCharging.labels.initiator'), { alpha: kI, dx: -56, dy: -40, expect: ON_TRNA });
  const kAc = fade(s, RIGHT_IN[1] - 0.8, S.transfer + 0.8);
  if (kAc > 0) ov.label(trnaPoint(sc.right, 'anticodon'), tr('chapters.trnaCharging.labels.anticodon', { anticodon: INIT_ANTICODON }), { alpha: kAc, kind: 'tag', dx: narrow ? 40 : -60, dy: 40, expect: ON_TRNA });
  const kC = fade(s, RIGHT_IN[1] - 0.2, MOVE_MET[1] + 0.9);
  if (kC > 0) ov.label(trnaPoint(sc.right, 'cca'), tr('chapters.trnaCharging.labels.cca'), { alpha: kC, kind: 'tag', dx: narrow ? 50 : -64, dy: -30, expect: ON_TRNA });
  // AMP qui part
  const kAmp = fade(s, MOVE_MET[0] + 0.3, AMP_OUT[0] + 2.0);
  if (kAmp > 0) ov.label(W(sc.aden.position), tr('chapters.trnaCharging.labels.amp'), { alpha: kAmp, dx: 44, dy: 36, expect: 'baseA|mrna' });
  // Met-ARNtᵢ chargé
  const kQ = fade(s, MOVE_MET[1] + 0.9, DURATION + 1);
  if (kQ > 0) ov.label(trnaPoint(sc.right, 'aminoAcid'), tr('chapters.trnaCharging.labels.charged'), { alpha: kQ, dx: -60, dy: -36, expect: ON_TRNA });

  // bandeau : anticodons comparés (essai), puis codon et anticodon de l'ARNt initiateur (antiparallèles)
  const letters = (x) => x.split('');
  if (s >= S.reject && s < S.recognize) {
    ov.sequence({ rows: [
      { label: tr('chapters.trnaCharging.seq.metTrna'), five: '3′', three: '5′', color: ctx.style.palette.trna, letters: letters(INIT_ANTICODON) },
      { label: tr('chapters.trnaCharging.seq.alaTrna'), five: '3′', three: '5′', color: ctx.style.palette.trna, letters: letters(WRONG_ANTICODON) },
    ], cursor: -1, mark: -1 });
  } else if (s >= S.recognize) {
    ov.sequence({ rows: [
      { label: tr('chapters.trnaCharging.seq.codon'), five: '5′', three: '3′', color: ctx.style.palette.mrna, letters: letters(START_CODON) },
      { label: tr('chapters.trnaCharging.seq.anticodon'), five: '3′', three: '5′', color: ctx.style.palette.trna, letters: letters(INIT_ANTICODON) },
    ], cursor: -1, mark: -1 });
  }
  ov.note(tr('ui.chapter.timeUnquantified'));
  ov.scale(1 / SCENE_UNITS_PER_NM);
}
