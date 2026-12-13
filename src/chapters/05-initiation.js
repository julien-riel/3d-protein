// Chapitre 5 — Initiation de la traduction (cytoplasme). Raccord sans voile avec le chapitre 4 : le Met-ARNtᵢ
// chargé est repris à l'identique, dans le site P du complexe 43S (40S, facteurs d'initiation regroupés) qui
// apparaît autour de lui. Le 43S s'accroche près de la coiffe 5′ (eIF4F), balaie la 5′UTR de 5′ vers 3′ (ralenti
// ×SCAN_SLOW) jusqu'au premier AUG (nt 60–62) ; l'anticodon s'y apparie dans le site P ; les facteurs partent ;
// la 60S s'associe : le ribosome 80S porte le Met-ARNtᵢ au site P, le site A vide face au codon 2.
// docs/SCIENCE.md §3 étape 5a, §7.1 n° 8 et 32.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { easeInOut, smoothstep, trackPose } from '../core/math.js';
import { fact } from '../data/facts.js';
import { MRNA, SEQUENCES, CODONS } from '../data/insulin.js';
import { START_CODON, complementRna } from '../data/genetic-code.js';
import { aminoAcid } from '../data/amino-acids.js';
import {
  createRna, createRibosome, createTrna, createInitiationFactors, createCapComplex, prepareFactorGeometry,
  prepareRibosomeGeometry, ribosomeLayout, straightPath, NT_SPACING, SCENE_UNITS_PER_NM, SCAN_SLOW, INIT_MRNA_NT, DENSE,
} from '../molecules/index.js';
import { nucleotideGeometry, disposeObject } from '../molecules/util.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';
import {
  CHARGING_DURATION, INITIATION_DURATION, AUG_CENTER, ntX, LOAD_P, TRNAI_SEED, TRNA_LOOK, TRNAI_QUAT, RIB_START,
  RIB_LOADED, RIBO_VIEW,
} from './translation-scene.js';

const DURATION = INITIATION_DURATION;
const S = { cap: 0, scan: 6, start: 13, factors: 17.5, join: 21.5, ready: 26 };
const SMALL_CONTEXT = 0.45; // atténuation de la 40S (coiffe, balayage, codon initiateur)
const BEATS = Object.values(S);
const APPROACH = [1.4, 4.8];
// balayage : de LOAD_P à l'AUG (centre), ralenti ×SCAN_SLOW par rapport au fait scanningRate (≈ 100 nt/s, levure)
const SCAN_RATE = fact('scanningRate').value;
const SCAN_NT = AUG_CENTER - LOAD_P;
const SCAN = [6.8, 6.8 + (SCAN_NT / SCAN_RATE) * SCAN_SLOW];
const PAIR = [13.4, 14.4];     // appariement codon–anticodon au site P (mise en évidence)
const FACTORS_OFF = [18.6, 21.3];
const JOIN = [21.6, 24.6];
const A_SITE = 26.4;           // le codon 2 (site A, vide) mis en évidence

// faits affichés (src/data)
const INIT_ANTICODON = complementRna(START_CODON);
const CODON2 = CODONS[1];
const BEAT_PARAMS = {
  scan: { utr: String(MRNA.utr5.end - MRNA.utr5.start + 1), rate: String(SCAN_RATE) },
  start: { from: String(MRNA.startCodon.start), to: String(MRNA.startCodon.end), anticodon: INIT_ANTICODON, m3: MRNA.kozak.minus3, p4: MRNA.kozak.plus4 },
  ready: { codon: CODON2.rnaCodon, aa: aminoAcid(CODON2.aa1).code3 },
};
const SUBJECT = {
  cap: ['trna', 'ribosome40S', 'eif', 'cap'], scan: ['ribosome40S', 'mrna', 'trna'], start: ['trna', 'mrna', 'ribosome40S'],
  factors: ['eif', 'ribosome40S', 'trna'], join: ['ribosome60S', 'ribosome40S'], ready: ['ribosome60S', 'trna', 'mrna'],
};

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const L = ribosomeLayout();

// facteurs d'initiation regroupés (main) contre le flanc de la 40S côté sortie de l'ARNm (5′), sous l'ARNm
const HAND_POS = v3(-2.35, -1.05, 0.55);
// la face d'appui de la main (−y) contre le flanc de la 40S
const HAND_ROT = new THREE.Euler(0.25, 0, Math.PI / 2);
const HAND_OFF = v3(-1.4, 0.4, -2.8);    // départ des facteurs (décalage) : vers l'arrière, loin de l'interface
const LARGE_FROM = v3(0.4, 1.9, -3.4);  // arrivée de la 60S, d'en haut et de l'arrière (décalage depuis sa place)
// eIF4F : son bâton (eIF4G, +x local) monte de la coiffe vers l'avant, au-dessus de l'ARNm
const CAP_DIR = v3(0.32, 0.72, 0.62).normalize();
// eIF4F (≈ 0,6 × la forme de la bibliothèque) : nettement plus petit que la 40S (revue C3 : il paraissait plus grand)
const CAP_SCALE = 0.6;

/** Trapèze de vitesse : départ et arrivée adoucis (fraction `e` de la durée), vitesse constante entre les deux. */
function ramp(u, e = 0.14) {
  u = Math.min(1, Math.max(0, u));
  const v = 1 / (1 - e); // vitesse du plateau (aire totale = 1)
  if (u < e) return (v * u * u) / (2 * e);
  if (u > 1 - e) return 1 - (v * (1 - u) * (1 - u)) / (2 * e);
  return v * (u - e / 2);
}

/**
 * État du chapitre à l'instant s (fonction pure) : accrochage (0..1), indice du nucléotide au centre du site P,
 * appariement (0..1), départ des facteurs (0..1), arrivée de la 60S (0..1).
 */
export function initiationState(s) {
  const k = (r) => easeInOut(smoothstep(r[0], r[1], s));
  return {
    approach: k(APPROACH),
    pIndex: LOAD_P + SCAN_NT * ramp((s - SCAN[0]) / (SCAN[1] - SCAN[0])),
    pair: smoothstep(PAIR[0], PAIR[1], s),
    factorsOff: k(FACTORS_OFF),
    join: k(JOIN),
  };
}

/** Position (monde) du groupe du ribosome : arrivée en avant de l'ARNm (le fil entre dans le cou de face), puis balayage. */
export function ribosomePosition(st, out = new THREE.Vector3()) {
  const a = st.approach;
  out.copy(RIB_START).sub(RIB_LOADED);
  out.x *= 1 - a; out.y *= 1 - a;
  out.z *= Math.sqrt(1 - a); // la profondeur se résorbe en dernier : la 40S glisse l'ARNm dans son cou par l'avant
  out.add(RIB_LOADED);
  out.x += (st.pIndex - LOAD_P) * NT_SPACING;
  return out;
}
/** Anticodon du Met-ARNtᵢ (monde) : toujours au site P du ribosome (jamais au site A). */
export function initiatorAnticodon(st, out = new THREE.Vector3()) {
  return ribosomePosition(st, out).add(L.anticodon.P);
}
/** Repères de temps (secondes du chapitre), pour les tests. */
export const INITIATION_TIMES = Object.freeze({ S, APPROACH, SCAN, PAIR, FACTORS_OFF, JOIN, A_SITE });

/** Décalage de suivi du balayage (monde, x) : la caméra accompagne le 43S. */
const scanShift = (s) => (initiationState(s).pIndex - LOAD_P) * NT_SPACING;

let b = null;
let pre = null;
const N = INIT_MRNA_NT;

function buildScene(style) {
  const sequence = SEQUENCES.mrna.seq.slice(0, N);
  const segments = [
    { id: 'utr5', type: 'utr5', from: MRNA.utr5.start, to: MRNA.utr5.end },
    { id: 'cds', type: 'cds', from: MRNA.cds.start, to: N },
  ];
  const rna = createRna(style, { sequence, segments, cap: true, path: straightPath([ntX(0), 0, 0], [1, 0, 0], (N - 1) * NT_SPACING), pickKey: 'molecules.items.mrna', seed: 1501 });
  const rib = createRibosome(style, { seed: 1502, cutaway: { view: [...RIBO_VIEW] } });
  const hand = createInitiationFactors(style, { seed: 1503 });
  hand.group.position.copy(HAND_POS);
  hand.group.rotation.copy(HAND_ROT);
  rib.group.add(hand.group);
  // 60S dans un groupe : sa visibilité (absente avant son arrivée) échappe au fondu de présence du raccord
  const largeG = new THREE.Group();
  rib.large.parent.add(largeG);
  largeG.add(rib.large);
  const capC = createCapComplex(style, { seed: 1504 });
  // la perle de coiffe du facteur double celle de l'ARNm : seule celle de l'ARNm est montrée
  // (rangée dans un groupe caché : le fondu de présence d'un raccord rend visibles les maillages, pas les groupes)
  const hidden = new THREE.Group();
  hidden.visible = false;
  capC.group.add(hidden);
  hidden.add(capC.group.getObjectByName('capComplex:cap'));
  capC.group.scale.setScalar(CAP_SCALE);
  const trna = createTrna(style, { codon: START_CODON, seed: TRNAI_SEED, ...TRNA_LOOK });
  trna.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; }); // lu au travers de la 60S
  // appariement codon–anticodon : copies des trois bases du codon AUG et des trois de l'anticodon, cerclées du
  // repère de mise en évidence (survol, sélection) pendant l'appariement (le repère ne se pose pas instance par instance)
  const pairHl = style.instanced(nucleotideGeometry(), 'baseA', 6, { instanceColors: true, ...DENSE });
  pairHl.name = 'initiation:pairHighlight';
  pairHl.frustumCulled = false;
  pairHl.material.depthTest = false; // vu au travers du bas de l'ARNt
  pairHl.renderOrder = 3;
  const pairG = new THREE.Group();
  pairG.add(pairHl);
  // cadre (contour de mise en évidence) : les trois paires de bases, puis le codon du site A (comme le bandeau)
  const frame = style.highlightFrame();
  frame.material.userData.mask = 0; // pas un sujet du cadrage ni de la mise au point
  return { rna, rib, hand, capC, trna, largeG, pairHl, pairG, frame };
}

/** État de l'ARNm (le tronçon dans le ribosome reste immobile). */
function rnaState(s, st, time, motion) {
  const p = Math.round(st.pIndex);
  let highlight = null;
  if (s >= SCAN[0] - 0.3 && s < PAIR[0]) highlight = { start: p - 1, length: 3, amount: fade(s, SCAN[0] - 0.3, PAIR[0] + 0.2, 0.3) };
  else if (s >= PAIR[0] && s < A_SITE) highlight = { start: AUG_CENTER - 1, length: 3, amount: 1 };
  else if (s >= A_SITE) highlight = { start: AUG_CENTER + 2, length: 3, amount: smoothstep(A_SITE, A_SITE + 0.6, s) };
  // une fois l'AUG trouvé, la 5′ UTR (non traduite, en partie au premier plan) est atténuée
  return { time, motion, cap: 1, wiggle: 0.02, still: [p - 15, p + 15], highlight, dim: s >= FACTORS_OFF[0] ? ['utr5'] : [] };
}

// boîtes (repère du ribosome) : 40S, ARNt au site P, 60S assemblée
const SMALL_BOX = [v3(-2.3, -1.6, -1.5), v3(2.2, -1.6, 1.4), v3(-2.3, 0.45, 1.4), v3(2.2, 0.45, -1.5), v3(0.1, 1.55, 0.5)];
const LARGE_BOX = [v3(-2.7, 0.2, -1.9), v3(2.6, 0.2, 1.3), v3(-2.7, 3.3, -1.9), v3(2.6, 3.3, 1.3)];
// plan de fin : vu du côté 3′ (l’ARNt est derrière le site P, à gauche du site A : le coude de l’ARNt ne passe
// pas devant le site A)
const END_VIEW = [0.45, 0.35, 0.85];
const HAND_BOX = [v3(-1.2, 0, -1.1), v3(1.2, 0.2, 1.1)];

/**
 * Premier plan du chapitre (le 43S, la coiffe et le début de l'ARNm) : le chapitre 4 finit sa libération sur ce
 * même plan (raccord sans mouvement de caméra : le 43S apparaît sur place, à sa distance nette).
 */
export function initiationOpeningShot(ctx) {
  const p = ribosomePosition(initiationState(0));
  // (le cœur du 43S, l'ARNt et son acide aminé compris : l'ARNt ≥ 30 % de la hauteur de l'image ; la coiffe entre
  // dans le champ au plan suivant)
  const pts = [-0.8, 0.8].flatMap((x) => [v3(x, -0.9, 0.5), v3(x, -0.9, -0.5)]).map((q) => q.add(p)).concat([p.clone().add(v3(0, 2.0, 0))]);
  const k = ctx.camera.fitShot(pts, v3(-0.12, 0.32, 1).normalize(), { minDist: fogSafeDist(ctx, 'cytoplasm', 3.7 * (narrowOf(ctx) ? 0.85 : 1)), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin: 0.06 });
  return { target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
}

/**
 * Dernier plan du chapitre (le 80S entier, sites P et A, l'ARNm côté 3′) : le chapitre 6 commence sur ce même plan
 * (raccord sans mouvement de caméra). Fonction pure de l'image (format).
 */
export function initiationClosingShot(ctx, { world = false } = {}) {
  const st = initiationState(DURATION);
  const p = ribosomePosition(st), dx = scanShift(DURATION);
  const pts = [...SMALL_BOX.map((q) => q.clone().add(p)), ...LARGE_BOX.map((q) => q.clone().add(p)),
    ...[AUG_CENTER - 2, AUG_CENTER + 16].map((i) => v3(ntX(i), 0, 0))].map((q) => q.add(v3(-dx, 0, 0)));
  const F = narrowOf(ctx) ? 0.85 : 1;
  const k = ctx.camera.fitShot(pts, v3(...END_VIEW).normalize(), { minDist: fogSafeDist(ctx, 'cytoplasm', 7 * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin: 0.06 });
  // world : dans le repère de la scène (décalage du balayage rajouté, comme dans update) — plan du chapitre 6
  if (world) k.target[0] += dx;
  return { target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
}

function buildShots(ctx, sc) {
  const narrow = narrowOf(ctx);
  // points (monde) de l'instant x, ramenés dans le repère qui suit le balayage (− scanShift(x))
  const ribAt = (x, box) => { const p = ribosomePosition(initiationState(x)); return box.map((q) => q.clone().add(p).add(v3(-scanShift(x), 0, 0))); };
  const handAt = (x) => { const st = initiationState(x); const p = ribosomePosition(st).add(HAND_POS).addScaledVector(HAND_OFF, st.factorsOff); return HAND_BOX.map((q) => q.clone().applyEuler(HAND_ROT).add(p).add(v3(-scanShift(x), 0, 0))); };
  const largeAt = (x) => { const st = initiationState(x); const p = ribosomePosition(st).addScaledVector(LARGE_FROM, 1 - st.join); return LARGE_BOX.map((q) => q.clone().add(p).add(v3(-scanShift(x), 0, 0))); };
  const nts = (x, i0, i1) => [i0, i1].map((i) => v3(ntX(i) - scanShift(x), 0, 0));
  // Met-ARNtᵢ au site P : de son anticodon (et du codon dessous) à son acide aminé
  const pairPts = (x) => {
    const ac = initiatorAnticodon(initiationState(x)).add(v3(-scanShift(x), 0, 0));
    return [0, 0.7, 1.4].map((h) => ac.clone().add(v3(0, h, 0).applyQuaternion(TRNAI_QUAT))).concat([ac.clone().add(v3(0, -0.35, 0))]);
  };
  // Met-ARNtᵢ entier (anticodon → méthionine), à l'instant x
  const trnaPts = (x) => {
    const ac = initiatorAnticodon(initiationState(x)).add(v3(-scanShift(x), 0, 0));
    return [0, 1.0, 2.0].map((h) => ac.clone().add(v3(0, h, 0).applyQuaternion(TRNAI_QUAT)));
  };
  const capPts = () => [v3(ntX(-3), 0, 0), v3(ntX(-2), -0.4, 0), v3(ntX(0), 0, 0).addScaledVector(CAP_DIR, 2.5)];
  const F = narrow ? 0.85 : 1;
  const fk = (at, pts, dir, minDist, margin = 0.06) => {
    const k = ctx.camera.fitShot(pts, v3(...dir).normalize(), { minDist: fogSafeDist(ctx, 'cytoplasm', minDist * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const D1 = [-0.3, 0.32, 1];
  const shots = [
    // le 43S autour du Met-ARNtᵢ, au-dessus du début de l'ARNm et de sa coiffe (eIF4F)
    { at: 0, ...initiationOpeningShot(ctx) },
    // accroché près de la coiffe ; la caméra suit ensuite le balayage (décalage scanShift)
    // (part plus tôt : la coiffe et eIF4F, sujets de l'étape, restaient sous le panneau jusqu'à ≈ 195 s ; revue D5
    // passe 2 ; avant 2,4 s)
    // (revue D5 passe 4 : le 43S en approche et le Met-ARNtᵢ entier, de l'anticodon à la méthionine, dans le cadre ;
    // avant, seule la position d'arrivée était cadrée : 43S coupé en haut à droite, ARNt sous les boutons à 192 s,
    // eIF4F dominant au premier plan ; recul ≈ 25 %)
    fk(0.8, [...[APPROACH[0] + 1.2, APPROACH[1]].flatMap((x) => [...ribAt(x, SMALL_BOX), ...trnaPts(x)]), ...handAt(APPROACH[1]), ...capPts(), ...nts(APPROACH[1], 0, 30)], D1, 8.5 * 1.25, 0.1),
    // l'AUG dans le site P : gros plan, presque à l'horizontale, sur l'appariement (codon sous l'anticodon, les trois
    // paires de bases lisibles) ; l'ARNt entier, les codons voisins
    // (écran étroit : vu un peu plus haut, la 40S ne passe pas devant l'AUG)
    fk(10.8, [...pairPts(PAIR[0]), ...nts(PAIR[0], AUG_CENTER - 5, AUG_CENTER + 5)], narrow ? [-0.16, 0.3, 1] : [-0.16, 0.1, 1], 4.2, 0.12),
    // départ des facteurs
    fk(15.3, [...ribAt(18, SMALL_BOX), ...handAt(18), ...handAt(FACTORS_OFF[1])], D1, 7),
    // arrivée de la 60S
    fk(19.8, [...ribAt(JOIN[0], SMALL_BOX), ...largeAt(JOIN[1]), ...largeAt(JOIN[0])], [-0.7, 0.3, 0.85], 7), // (vu du côté 5′ : la coiffe, proche de la caméra, sort du champ)
    // le 80S entier, recentré côté 3′ (sites P et A et l'ARNm qui suit) : l'espace libre au-dessus du codon du
    // site A se lit (revue C3 passe 2) ; même plan au début du chapitre 6 (initiationClosingShot)
    { at: 24.0, ...initiationClosingShot(ctx) },
  ];
  const reducedShots = [shots[0], shots[1], shots[2], shots[3], shots[4], shots[5]];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  // (le balayage déplace la caméra le long de x : la foule est placée aussi pour le plan de fin de balayage)
  views.push({ ...ctx.camera.viewOf({ position: v3(...shots[1].dir).multiplyScalar(shots[1].dist).add(v3(...shots[1].target)).add(v3(SCAN_NT * NT_SPACING, 0, 0)), target: v3(...shots[1].target).add(v3(SCAN_NT * NT_SPACING, 0, 0)) }), radius: 3 });
  return { shots, views, reducedShots };
}

function buildDecor(ctx, shots, views) {
  const asp = ctx.camera.camera?.aspect ?? 1.6, rec = asp < 1 ? 0.75 / asp : 1;
  const sight = shots.flatMap((k) => [0, SCAN_NT * NT_SPACING * 0.5, SCAN_NT * NT_SPACING].flatMap((dx) =>
    [0.2, 0.4, 0.6, 0.8].map((u) => ({ center: v3(...k.dir).multiplyScalar(k.dist * rec * u).add(v3(...k.target)).add(v3(dx, 0, 0)).toArray(), radius: 3.5 }))));
  return ctx.style.createDecor({
    seed: 1505, center: [ntX(30), 0, 0], crowd: 90, views, foreground: asp < 1 ? 0 : 1,
    avoid: [{ center: [ntX(0), 1, 0], radius: 5 }, { center: [ntX(30), 1, 0], radius: 6 }, { center: [0, 1.5, 0], radius: 6 }, { center: RIB_START.toArray(), radius: 4 }, ...sight],
  });
}

export default {
  ...manifestEntry('initiation'),
  duration: DURATION,
  place: 'cytoplasm',
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  cheats: ['initiationStylized', 'smallSubunitStylized', 'factorsStylized', 'eif3Small', 'capBead', 'rnaStretched', 'nucleotideBeads', 'abcSitesOneCodon', 'noPolysome'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:initiation';
    root.add(group);
    // Met-ARNtᵢ : repris à l'identique de la fin du chapitre 4 (qui cache sa copie pendant le raccord) ; pleinement
    // présent dès la première image (pas de fondu croisé de deux copies superposées)
    const holder = new THREE.Group();
    holder.name = 'initiator-trna';
    holder.userData.noPresence = true;
    root.add(holder);
    const sc = pre?.sc ?? buildScene(style);
    group.add(sc.rna.group, sc.rib.group, sc.capC.group, sc.pairG, sc.frame);
    holder.add(sc.trna.group);
    for (const [o, k] of sc.rna.pickables) {
      if (k === 'molecules.items.intron') continue;
      if (typeof k === 'function') ctx.picking.register(o, () => 'molecules.items.mrna', { roleKey: k });
      else ctx.picking.register(o, k);
    }
    for (const [o, k] of sc.rib.pickables) ctx.picking.register(o, k);
    for (const [o, k] of sc.hand.pickables) ctx.picking.register(o, k);
    for (const [o, k] of sc.capC.pickables) if (k !== 'molecules.items.cap') ctx.picking.register(o, k);
    const KEY5 = { 'molecules.items.trna': 'molecules.items.initiatorTrna', 'molecules.items.aminoAcid': 'molecules.items.methionine' };
    for (const [o, k] of sc.trna.pickables) ctx.picking.register(o, KEY5[k] ? KEY5[k] : typeof k === 'function' ? (i) => (k(i) === 'molecules.items.trna' ? 'molecules.items.initiatorTrna' : k(i)) : k);
    const r = buildShots(ctx, sc);
    const decor = pre?.decor ?? buildDecor(ctx, r.shots, r.views);
    pre = null;
    group.add(decor.group);
    b = { group, holder, sc, decor, ...r, fixed: [], st: null };
  },

  /** Construit à l'avance : géométries des facteurs et du ribosome (par tranches), scène, décor. */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!prepareFactorGeometry('capComplex', budget)) return false;
    if (!prepareFactorGeometry('initiationFactors', budget)) return false;
    if (!prepareRibosomeGeometry({ cutaway: { view: [...RIBO_VIEW] } }, budget)) return false;
    pre ??= {};
    if (!pre.sc) { pre.sc = buildScene(ctx.style); return false; }
    if (!pre.decor) { const r = buildShots(ctx, pre.sc); pre.decor = buildDecor(ctx, r.shots, r.views); return false; }
    // shaders compilés en parallèle avant l'entrée (sinon ≈ 1 s d'arrêt à la première image)
    if (!pre.compiled && ctx.precompile) {
      const g = new THREE.Group();
      for (const o of [pre.sc.rna.group, pre.sc.rib.group, pre.sc.capC.group, pre.sc.trna.group, pre.decor.group]) g.children.push(o);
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
        owners: [b.group, b.holder], s0: BEATS[bi] + 0.1, s1: (BEATS[bi + 1] ?? DURATION) - 0.1, key: b.reducedShots[bi],
        maxDist: fogSafeDist(ctx, 'cytoplasm', 60), radius: 4, depth: 2.5,
        pose: (x) => { pose(x, ctx); return focusPoint(x, new THREE.Vector3()); },
      });
    }
    pose(s, ctx);
    // raccord sans voile vers le chapitre 6 : il reprend ARNm, ribosome et Met-ARNtᵢ à l'identique ; ce chapitre
    // cache ses copies (son décor seul s'efface)
    const show = !frame.outgoing;
    for (const o of [b.sc.rna.group, b.sc.rib.group, b.sc.capC.group]) o.visible = show;
    if (!show) { b.sc.frame.visible = false; b.sc.pairG.visible = false; }
    b.holder.visible = show;
    // fondu du chapitre réappliqué après les fondus propres (60S, facteurs) : sinon, une fois la présence
    // stabilisée (0 en sortie), applyPresence ne repasse plus et l'image dépendrait du chemin suivi
    if (frame.presence < 1) ctx.style.setPresence(b.group, frame.presence);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      // piste de plans (repère qui suit le balayage) + décalage du balayage : le 43S reste à sa place dans l'image
      const p = trackPose(b.shots, s);
      const dx = scanShift(s);
      p.target[0] += dx;
      ctx.camera.setShot(v3(p.position[0] + dx, p.position[1], p.position[2]), p.target);
    }
    ctx.camera.setFocus(focusPoint(s, _fp));
    labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    const { sc } = b;
    sc.rna.dispose(); sc.hand.dispose(); sc.rib.dispose(); sc.capC.dispose(); sc.trna.dispose(); disposeObject(sc.pairG); disposeObject(sc.frame);
    b.holder.removeFromParent();
    b.group.removeFromParent();
    b = null;
  },
};

const _fp = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _rp = new THREE.Vector3();
const _q = new THREE.Quaternion(), _qc = new THREE.Quaternion();
const X = v3(1, 0, 0), DOWN = v3(0, -1, 0), _ax = new THREE.Vector3(), _ax0 = v3(1, 0, 0).applyQuaternion(TRNAI_QUAT);

/** Pose la scène à l'instant s (fonction pure de s). */
function pose(s, ctx) {
  const { sc } = b;
  const motion = ctx.motion;
  // horloge de l'agitation : celle du chapitre 4, prolongée (même image au raccord)
  const time = CHARGING_DURATION + s;
  const st = initiationState(s);
  b.st = st;
  const rp = ribosomePosition(st, _rp);
  sc.rib.group.position.copy(rp);
  sc.rib.update({ time, motion, assembly: 1 });
  // 60S : absente avant son arrivée, puis descend à sa place
  sc.largeG.visible = s >= S.join - 0.5;
  if (sc.largeG.visible) ctx.style.setPresence(sc.largeG, smoothstep(S.join - 0.5, S.join, s));
  sc.rib.large.position.addScaledVector(LARGE_FROM, 1 - st.join);
  // facteurs d'initiation : sur la 40S, puis partent
  sc.hand.group.position.copy(HAND_POS).addScaledVector(HAND_OFF, st.factorsOff);
  sc.hand.update({ time, motion, visible: 1 - smoothstep(0.55, 1, st.factorsOff) });
  sc.hand.group.visible = st.factorsOff < 1;
  // ARNm
  const ms = rnaState(s, st, time, motion);
  sc.rna.update(ms);
  b.ms = ms;
  // eIF4F sur la coiffe (reste en place)
  b.group.updateMatrixWorld(true);
  const capW = sc.rna.group.localToWorld(_a.copy(sc.rna.anchors(ms).cap));
  sc.capC.group.quaternion.setFromUnitVectors(X, CAP_DIR);
  sc.capC.update({ time, motion });
  sc.capC.group.position.copy(capW).sub(_b.copy(sc.capC.anchors.capSite).multiplyScalar(CAP_SCALE).applyQuaternion(sc.capC.group.quaternion));
  // Met-ARNtᵢ au site P (anticodon tenu sur l'ARNm une fois le 43S accroché)
  initiatorAnticodon(st, sc.trna.group.position);
  sc.trna.group.quaternion.copy(TRNAI_QUAT);
  _ax.copy(_ax0).lerp(X, st.approach).normalize();
  sc.trna.update({ time, motion, charged: 1, anticodonAxis: _ax, anticodonDown: DOWN });
  b.decor.update(s, motion);
  // 40S atténuée de la coiffe au codon initiateur (sujets : coiffe, balayage de la 5′UTR, ARNt et AUG ; revue D5)
  ctx.style.setContext(sc.rib.small, SMALL_CONTEXT * smoothstep(S.cap, S.cap + 0.8, s) * (1 - smoothstep(S.factors - 1.2, S.factors - 0.4, s)));
  b.group.updateMatrixWorld(true);
  b.holder.updateMatrixWorld(true);
  // appariement : les six bases (codon AUG, anticodon UAC) cerclées pendant l'étape du codon initiateur
  const kHl = smoothstep(PAIR[0] - 0.3, PAIR[0] + 0.2, s) * (1 - smoothstep(S.factors - 0.4, S.factors, s));
  sc.pairG.visible = kHl > 0.5;
  const bases = sc.rna.group.getObjectByName('rna:bases');
  _lo.set(Infinity, Infinity, Infinity); _hi.set(-Infinity, -Infinity, -Infinity);
  if (sc.pairG.visible) {
    const ac = sc.trna.group.getObjectByName('trna:anticodon+cca');
    // l'anticodon est dessiné juste au-dessus de son codon, bases agrandies, lisible au travers du corps de
    // l'ARNt (dans le modèle, ses perles sont noyées dans celles du codon) : trois paires de bases empilées
    for (let k = 0; k < 3; k++) {
      bases.getMatrixAt(AUG_CENTER - 1 + k, _m4).premultiply(bases.matrixWorld);
      _m4.decompose(_a, _q, _c);
      _m4.multiply(HL_GROW);
      sc.pairHl.setMatrixAt(k, _m4);
      bases.getColorAt(AUG_CENTER - 1 + k, _col);
      sc.pairHl.setColorAt(k, _col);
      const rAc = _c.x * 0.75;
      _b.copy(_a).addScaledVector(UP, _c.y * 1.45 + rAc * 1.45 + 0.012);
      sc.pairHl.setMatrixAt(k + 3, _m4.compose(_b, _q, _c.setScalar(rAc)));
      if (k === 2) AC_TIP.copy(_b).addScaledVector(UP, rAc * 1.2); // étiquette : au-dessus de la 3e base (C)
      ac.getColorAt(k, _col);
      sc.pairHl.setColorAt(k + 3, _col);
    }
    sc.pairHl.instanceMatrix.needsUpdate = true;
    sc.pairHl.instanceColor.needsUpdate = true;
    for (let k = 0; k < 6; k++) { sc.pairHl.getMatrixAt(k, _m4); growBox(_m4); }
  } else if (s >= A_SITE) {
    // site A vide : son codon encadré
    for (let k = 0; k < 3; k++) { bases.getMatrixAt(AUG_CENTER + 2 + k, _m4).premultiply(bases.matrixWorld); growBox(_m4); }
  }
  const on = _lo.x < Infinity;
  sc.frame.visible = on;
  ctx.style.setHighlight(sc.frame, on ? 1 : 0);
  if (on) {
    sc.frame.position.addVectors(_lo, _hi).multiplyScalar(0.5);
    sc.frame.scale.subVectors(_hi, _lo).addScalar(0.06);
    sc.frame.scale.z = 0.002;
    sc.frame.parent.worldToLocal(sc.frame.position);
    sc.frame.updateMatrixWorld();
  }
}
const _lo = new THREE.Vector3(), _hi = new THREE.Vector3(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(), _bq = new THREE.Quaternion();
function growBox(m) {
  m.decompose(_bp, _bq, _bs);
  // perle : rayon r, 1,45 r de haut (l'ARNm est le long de x, bases vers +y) ; cadre plat (épaisseur nulle en z)
  _d1.set(_bs.x, _bs.y * 1.45, 0);
  _lo.min(_d2.copy(_bp).sub(_d1)); _hi.max(_d2.copy(_bp).add(_d1));
}
const _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
const AC_TIP = new THREE.Vector3(), UP = v3(0, 1, 0), _m4 = new THREE.Matrix4(), _col = new THREE.Color(), HL_GROW = new THREE.Matrix4().makeScale(1.04, 1.04, 1.04);

/** Point net : le site P (ARNt et codon lu), puis le centre du 80S à l'arrivée de la 60S. */
function focusPoint(s, out) {
  const rp = ribosomePosition(b.st ?? initiationState(s), _c);
  out.copy(rp).add(_b.set(0, 0.55, 0.2));
  if (s < APPROACH[1]) out.lerp(_a.set(ntX(4), 0.4, 0), 0.25 * smoothstep(APPROACH[0], APPROACH[1], s));
  if (s >= JOIN[0] - 1) out.lerp(_a.copy(rp).add(_b.set(0, 1.1, 0)), smoothstep(JOIN[0] - 1, JOIN[1], s));
  return out;
}

const ON_TRNA = 'trna|baseA|baseU|baseC|baseG|aaHydrophobic';
const ON_RNA = 'mrna|baseA|baseU|baseC|baseG|cap';
const SMALL_MARKS = [v3(0.2, -0.85, 1.5), v3(1.2, -0.75, 1.3), v3(-0.9, -0.95, 1.3), v3(1.6, -1.2, 0.9)];
const LARGE_MARKS = [v3(-1.6, 2.4, 0.9), v3(-2.0, 1.9, 0.6), v3(0.2, 2.95, 0.4), v3(1.9, 2.3, 0.8), v3(-0.6, 2.8, 0.7)];
const HAND_MARKS = [v3(-0.9, 0.12, 0.9), v3(0.3, 0.1, 1.1), v3(-1.1, 0.1, -0.2), v3(0.9, 0.15, 0.5)];
const UTR_PTS = Array.from({ length: Math.floor((AUG_CENTER - 4) / 3) }, (_, k) => 2 + 3 * k); // 5′UTR seulement
const W_UTR = UTR_PTS.map(() => new THREE.Vector3()), W_UTR_W = UTR_PTS.map(() => 1), _utr = new THREE.Vector3();
// (sous-unités : objets pleins, l'ancre glisse d'une marque à l'autre plutôt que de s'effacer ; revue D4)
export const NEAR_RIB = [50, 130];
const W_SMALL = SMALL_MARKS.map(() => new THREE.Vector3()), W_LARGE = LARGE_MARKS.map(() => new THREE.Vector3()), W_HAND = HAND_MARKS.map(() => new THREE.Vector3());

// Au plus 3 étiquettes à la fois, par fenêtres successives sans chevauchement ; chaque terme reste ≥ 2,5 s.
const WIN = {
  hold: [1.0, 4.4],            // le 43S : Met-ARNtᵢ, 40S, facteurs (après le glissement de caméra du raccord)
  cap: [4.0, 7.5],             // la coiffe et eIF4F, les extrémités 5′ et 3′
  scan: [7.5, 12.6],           // le balayage, la 5′UTR
  scanOut: 12.1,               // (fin des deux étiquettes du balayage : avant, un fragment de 0,2 s au bout du fondu ; revue D5 passe 4 suite)
  start: [12.6, 17.3],         // l'AUG, le Met-ARNtᵢ
  factors: [17.3, 21.6],       // les facteurs qui partent, la 40S
  join: [21.6, 26.1],          // la 60S
  ready: [26.1],               // le 80S, sites P et A
};
function labels(s, ctx) {
  const ov = ctx.overlay, tr = ctx.t;
  const { sc } = b;
  const st = b.st, ms = b.ms;
  const narrow = narrowOf(ctx);
  const nt = (i, out) => sc.rna.group.localToWorld(sc.rna.nucleotidePosition(i, ms, out));
  const tPoint = (name) => sc.trna.group.localToWorld(sc.trna.anchor(name, undefined, _a));
  // eIF4F sur la coiffe, puis l'extrémité 5′
  const kC = fade(s, WIN.cap[0], WIN.cap[1]);
  if (kC > 0) ov.label(sc.capC.group.localToWorld(_a.copy(sc.capC.anchors.eif4g)), tr('chapters.initiation.labels.capComplex'), { alpha: kC, dx: -50, dy: -44, expect: 'eif|cap' });
  const k5 = fade(s, WIN.cap[0], WIN.cap[1]);
  if (k5 > 0) ov.label(sc.rna.group.localToWorld(_b.copy(sc.rna.anchors(ms).cap)), '5′', { kind: 'end', alpha: k5, dx: -26, dy: 26, color: ctx.style.palette.mrna, expect: 'mrna|cap|eif' }); // (sous eIF4F, lié à la coiffe)
  // 40S et Met-ARNtᵢ
  // (pas à l'étape 1 : le plan d'ouverture, serré sur l'ARNt, ne montre la 40S entière qu'à la fin de l'étape)
  const kS = fade(s, WIN.factors[0], WIN.factors[1]);
  if (kS > 0) { SMALL_MARKS.forEach((p, i) => W_SMALL[i].copy(p).applyMatrix4(sc.rib.small.matrixWorld)); ov.labelAmong(W_SMALL, tr('chapters.initiation.labels.small'), { blend: true, near: NEAR_RIB, alpha: kS, dx: 50, dy: 46, prefer: narrow ? [0.2, -0.1] : [0.3, -0.45], maxDepth: 60, expect: 'ribosome40S' }); }
  const kH = fade(s, WIN.hold[0], WIN.hold[1]), kT = fade(s, WIN.start[0], WIN.start[1]);
  // (étape du codon initiateur : le Met-ARNtᵢ nommé à son coude, l'anticodon et l'AUG à l'interface)
  if (kT > 0) ov.label(tPoint('elbow'), tr('chapters.initiation.labels.initiator'), { alpha: kT, dx: -56, dy: -40, expect: ON_TRNA });
  // (étape 1, écran étroit seulement, à mi-hauteur du bras de l'anticodon : au grand écran, la caméra part tôt vers la
  // coiffe et l'ARNt sort du champ par la droite à 191,2 s (deux éclairs de 1 s) ; il vient d'être nommé à la fin du
  // chapitre 5 ; revue D5 passe 2)
  if (kH > 0 && narrow) ov.label(tPoint('anticodon').lerp(sc.trna.group.localToWorld(sc.trna.anchor('elbow', undefined, _b)), 0.4), tr('chapters.initiation.labels.initiator'), { alpha: kH, dx: 60, dy: -30, expect: ON_TRNA });
  // balayage : le 43S en marche et la 5′UTR qu'il parcourt
  const kB = fade(s, WIN.scan[0], WIN.scanOut);
  // (sur la 40S qui avance, pas sur l'ARNt)
  if (kB > 0) { SMALL_MARKS.forEach((p, i) => W_SMALL[i].copy(p).applyMatrix4(sc.rib.small.matrixWorld)); ov.labelAmong(W_SMALL, tr('chapters.initiation.labels.scan'), { kind: 'tag', blend: true, near: NEAR_RIB, alpha: kB, dx: 56, dy: 40, prefer: narrow ? [0.25, -0.1] : [0.35, -0.4], maxDepth: 60, expect: 'ribosome40S' }); }
  const kU = fade(s, WIN.scan[0], WIN.scanOut);
  if (kU > 0) {
    // un point visible de la 5′UTR, en aval du 43S (encore à parcourir) ou en amont (déjà parcouru) : abscisses fixes
    // par rapport au 43S qui avance (fractionnaires, dans la 5′UTR) ; des nucléotides fixes défilaient sous la caméra
    // qui suit le 43S et l'ancre sautait d'un point au suivant (revue D4)
    // (hors de la 5′UTR : poids nul, en fondu sur 3 nt ; pas de points empilés à la borne ; points alignés et
    // proches en balance avec `prefer` : fondu large)
    const uMin = UTR_PTS[0], uMax = UTR_PTS[UTR_PTS.length - 1];
    UTR_PTS.forEach((_, k) => {
      const u = st.pIndex + 3 * (k - (UTR_PTS.length >> 1)), x = Math.min(uMax, Math.max(uMin, u)), i0 = Math.floor(x);
      nt(i0, W_UTR[k]).lerp(nt(Math.min(i0 + 1, uMax), _utr), x - i0);
      W_UTR_W[k] = smoothstep(uMin, uMin + 3, u) * (1 - smoothstep(uMax - 3, uMax, u));
    });
    ov.labelAmong(W_UTR, tr('chapters.initiation.labels.utr5'), { kind: 'tag', blend: true, order: !narrow, near: [80, 160], weights: W_UTR_W, alpha: kU, dx: 30, dy: 40, prefer: [0.45, -0.25], maxDepth: 60, expect: ON_RNA });
  }
  // l'AUG au site P
  const kA = fade(s, WIN.start[0], WIN.start[1]);
  if (kA > 0) ov.label(nt(AUG_CENTER, _c), tr('chapters.initiation.labels.aug'), { kind: 'tag', alpha: kA, dx: 40, dy: 48, expect: ON_RNA });
  // et l'anticodon de l'ARNt, apparié au-dessus
  const kAc = fade(s, WIN.start[0], Math.min(WIN.start[1], WIN.factors[0] - 0.3)); // (≤ 3 étiquettes : fini quand les facteurs sont nommés)
  if (kAc > 0 && b.sc.pairG.visible) ov.label(AC_TIP, tr('chapters.trnaCharging.labels.anticodon', { anticodon: INIT_ANTICODON }), { kind: 'tag', alpha: kAc, dx: narrow ? 46 : 64, dy: narrow ? -34 : -44, expect: ON_TRNA });
  // facteurs d'initiation : nommés avant et pendant leur départ
  // facteurs : nommés tant qu'ils sont encore sur la 40S (ils s'effacent en partant)
  // (tenu toute l'étape, ≥ 4 s, jusqu'à la fin de leur départ ; avant 2,6 s, éteint dès 209 s : revue D5 passe 3)
  const kF = fade(s, WIN.factors[0] - 0.3, FACTORS_OFF[1] + 0.3);
  if (kF > 0 && sc.hand.group.visible) { HAND_MARKS.forEach((p, i) => W_HAND[i].copy(p).applyMatrix4(sc.hand.mesh.matrixWorld)); ov.labelAmong(W_HAND, tr('chapters.initiation.labels.factors'), { alpha: Math.min(1, kF), dx: -48, dy: -46, prefer: narrow ? [-0.2, 0.3] : [-0.2, 0.4], maxDepth: 60, expect: 'eif' }); }
  // 60S, puis le ribosome 80S
  const kL = fade(s, WIN.join[0], WIN.join[1]);
  const k80 = fade(s, WIN.ready[0], DURATION + 1);
  if ((kL > 0 || k80 > 0) && sc.largeG.visible) {
    LARGE_MARKS.forEach((p, i) => W_LARGE[i].copy(p).applyMatrix4(sc.rib.large.matrixWorld));
    if (kL > 0) ov.labelAmong(W_LARGE, tr('chapters.initiation.labels.large'), { blend: true, near: NEAR_RIB, alpha: kL, dx: 52, dy: -42, prefer: narrow ? [0.2, 0.35] : [0.4, 0.5], maxDepth: 60, expect: 'ribosome60S' });
    if (k80 > 0) ov.labelAmong(W_LARGE, tr('chapters.initiation.labels.ribosome80S'), { blend: true, near: NEAR_RIB, alpha: k80, dx: 52, dy: -42, prefer: narrow ? [-0.2, 0.35] : [-0.3, 0.5], maxDepth: 60, expect: 'ribosome60S|ribosome40S' });
  }
  // sites P et A
  const kP = fade(s, WIN.ready[0], DURATION + 1);
  if (kP > 0) ov.label(tPoint('elbow'), tr('chapters.initiation.labels.siteP'), { alpha: kP, dx: -60, dy: -36, expect: ON_TRNA });
  const kAs = fade(s, WIN.ready[0], DURATION + 1);
  if (kAs > 0) ov.label(nt(AUG_CENTER + 3, _c), tr('chapters.initiation.labels.siteA', { codon: CODON2.rnaCodon }), { kind: 'tag', alpha: kAs, dx: 50, dy: 46, expect: ON_RNA });
  // vers l'extrémité 3′ (l'ARNm continue au-delà du tronçon dessiné)
  const k3 = fade(s, WIN.cap[0], WIN.cap[1]);
  if (k3 > 0) ov.label(nt(N - 1, _c), tr('chapters.initiation.labels.toward3'), { kind: 'end', alpha: k3, dx: 36, dy: 22, color: ctx.style.palette.mrna });

  // bandeau : l'ARNm autour du site P et l'anticodon du Met-ARNtᵢ (antiparallèles) ; +1 = le A de l'AUG
  if (s >= SCAN[0] - 1.2) {
    const H = narrow ? 4 : 8, c = Math.round(st.pIndex); // 17 colonnes au bureau, 9 sur écran étroit (le bandeau tient)
    const cols = Array.from({ length: 2 * H + 1 }, (_, k) => c - H + k);
    const seq = SEQUENCES.mrna.seq;
    ov.sequence({
      rows: [
        { label: tr('chapters.initiation.seq.mrna'), five: '5′', three: '3′', color: ctx.style.palette.mrna, letters: cols.map((i) => (i >= 0 && i < seq.length ? seq[i] : ' ')) },
        { label: tr('chapters.initiation.seq.anticodon'), five: '3′', three: '5′', color: ctx.style.palette.trna, letters: cols.map((i) => (Math.abs(i - c) <= 1 ? INIT_ANTICODON[i - c + 1] : ' ')) },
      ],
      cursor: H - 1, cursorSpan: 3, mark: cols.indexOf(MRNA.startCodon.start - 1),
      // codon lu (table du code génétique) : l'AUG, une fois au site P ; aucun pendant le balayage
      codon: c === AUG_CENTER ? { codon: START_CODON, site: 'P' } : undefined,
    });
  }
  // temps : balayage ralenti ×SCAN_SLOW (fait scanningRate) ; ailleurs, durée réelle non chiffrée
  ov.note(s >= SCAN[0] - 0.4 && s < SCAN[1] + 0.4 ? tr('ui.chapter.slowedBy', { x: ctx.formatNumber(SCAN_SLOW) }) : tr('ui.chapter.timeUnquantified'));
  ov.scale(1 / SCENE_UNITS_PER_NM);
}
