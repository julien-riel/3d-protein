// Chapitre 2 — Maturation du pré-ARNm (noyau). Raccord sans voile avec la fin du chapitre 1 : le même transcrit
// naissant de 48 nt sort de la Pol II ; la coiffe 5′ apparaît à son extrémité 5′. Ellipse : la Pol II arrive au
// bout du gène, le pré-ARNm complet pend derrière elle (exons, deux introns). Le splicéosome retire l'intron 1
// (lasso, exons liés), puis l'intron 2 ; l'ARN est coupé après le signal AAUAAA, la Pol II s'en va, et une queue
// poly(A) est ajoutée à l'extrémité 3′. Fin : l'ARNm mature, coiffe en 5′ et queue en 3′, toujours dans le noyau.
// Séquences et positions : src/data (GENE, MRNA) ; docs/SCIENCE.md §1.2, §3 étape 2.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { easeInOut, smoothstep } from '../core/math.js';
import { GENE, MRNA } from '../data/insulin.js';
import { fact } from '../data/facts.js';
import {
  createTranscriptionComplex, createRna, createSpliceosome, preMrnaModel, matureMrnaModel, splicingPhase, spliceShortening,
  prepareFactorGeometry, TRANSCRIPT_SHOWN_NT, SCENE_UNITS_PER_NM, BASE_ROLE,
} from '../molecules/index.js';
import { geneDrift, toGeneFrame, GENE_FRAME, GENE_UPSTREAM, GENE_DOWNSTREAM, GENE_RNA_TAIL, GENE_CUT } from './gene-scene.js';
import {
  createGeneEnd, looseCoil, looseCenter, blendedPath, LOOSE, END_SHOT, INTRON_SCALE, DOWNSTREAM_NT, POLYA_SHOWN, RNA_SEED, PROCESSING_DURATION,
} from './mrna-scene.js';

const DURATION = PROCESSING_DURATION;
// Temps forts (secondes) ; `at` des beats = fraction de la durée
const S = { cap: 0, transcribe: 7.5, intron1: 14, intron2: 26.5, cleavage: 35.4, polyA: 42, mature: 46 };
const BEATS = Object.values(S);
// épissage : instants où commencent approche, branchement, ligature, départ du lasso, et fin (phase 0 → 4) ;
// intron 1 en détail (gestes chimiques ralentis), intron 2 plus vite (même mécanisme)
const SPLICE1 = [16, 18.5, 21, 22.8, 25];
const SPLICE2 = [28, 29.3, 30.6, 31.8, 33.2];
const CUT_AT = S.cleavage + 2.2;       // coupure (1 s de calme avant, DIRECTION-ARTISTIQUE §5.2)
// l'ARN en aval se défait depuis son extrémité libre (coupée) : il recule vers la Pol II, loin de l'ARNm ; puis la
// Pol II s'éloigne vers l'aval (+x), dans le champ, et quitte l'ADN
const DEGRADE = [CUT_AT + 0.2, CUT_AT + 3.0];
const LEAVE = [CUT_AT + 1.6, S.polyA + 0.6];
const LEAVE_DIST = 7; // unités parcourues vers l'aval avant de quitter l'ADN
const TAIL = [S.polyA + 0.4, S.mature - 0.4]; // la queue poly(A) s'allonge
const GATHER = [S.mature + 0.2, S.mature + 2.8]; // la Pol II partie, l'ARNm mature se relâche en pelote lâche
// fin de la transcription en accéléré : le transcrit s'allonge à la Pol II jusqu'au bout du gène (pré-ARNm, puis
// ARN en aval du site de clivage) ; l'ADN du début du gène (bases connues) cède la place à celui du bout du gène
// (séquence absente de src/data) une fois la caméra reculée
const GROW = [S.transcribe + 0.6, S.transcribe + 4.6];
const DNA_SWAP = S.transcribe + 2.4;

/** Phase d'épissage (0..4) à l'instant s pour des repères [t0..t4]. */
export function splicePhaseAt(s, knots) {
  if (s <= knots[0]) return 0;
  for (let k = 0; k < 4; k++) if (s < knots[k + 1]) return k + (s - knots[k]) / (knots[k + 1] - knots[k]);
  return 4;
}

const PRE_LENGTH = preMrnaModel({ intronScale: INTRON_SCALE }).sequence.length;
const MATURE_N = matureMrnaModel().sequence.length + POLYA_SHOWN; // nucléotides de l'ARNm mature dessinés, queue comprise

/**
 * État du chapitre à l'instant s (fonction pure) : coiffe, ellipse, épissages, clivage, queue poly(A).
 */
export function processingState(s) {
  const sp1 = splicingPhase(splicePhaseAt(s, SPLICE1));
  const sp2 = splicingPhase(splicePhaseAt(s, SPLICE2));
  return {
    cap: smoothstep(1.4, 4.2, s),
    swapped: s >= GROW[0],
    grown: TRANSCRIPT_SHOWN_NT + (PRE_LENGTH + DOWNSTREAM_NT - TRANSCRIPT_SHOWN_NT) * easeInOut(smoothstep(GROW[0], GROW[1], s)),
    splice: [
      { segment: 'intron1', branch: sp1.branch, ligate: sp1.ligate, gone: sp1.gone },
      { segment: 'intron2', branch: sp2.branch, ligate: sp2.ligate, gone: sp2.gone },
    ],
    step1: sp1.step, step2: sp2.step,
    // splicéosomes : présents de la reconnaissance des sites au départ du lasso
    sos1: smoothstep(SPLICE1[0] - 1.2, SPLICE1[0] - 0.2, s) * (1 - smoothstep(SPLICE1[4] - 1.2, SPLICE1[4] - 0.1, s)),
    sos2: smoothstep(SPLICE2[0] - 1.0, SPLICE2[0] - 0.1, s) * (1 - smoothstep(SPLICE2[4] - 1.0, SPLICE2[4], s)),
    cut: s >= CUT_AT,
    leave: smoothstep(LEAVE[0], LEAVE[1], s),
    degrade: smoothstep(DEGRADE[0], DEGRADE[1], s),
    polyA: Math.round(POLYA_SHOWN * smoothstep(TAIL[0], TAIL[1], s)),
    signal: smoothstep(S.cleavage + 1, S.cleavage + 1.8, s) * (1 - smoothstep(S.polyA + 2, S.polyA + 3, s)),
    gather: easeInOut(smoothstep(GATHER[0], GATHER[1], s)),
    // point de branchement (A) mis en valeur pendant la 1re transestérification de l'intron 1
    branchGlow: smoothstep(SPLICE1[0] + 0.5, SPLICE1[1], s) * (1 - smoothstep(SPLICE1[2] + 0.6, SPLICE1[2] + 1.4, s)),
  };
}

// valeurs insérées dans les textes des temps forts (src/data)
const BEAT_PARAMS = {
  cap: { min: String(fact('capAddedAtLength').range[0]), max: String(fact('capAddedAtLength').range[1]) },
  transcribe: { gene: GENE.primaryTranscriptLength, introns: String(GENE.segments.filter((g) => g.type === 'intron').length) },
  intron1: { donor: GENE.segments[1].donorRna.slice(0, 2), acceptor: GENE.segments[1].acceptorRna.slice(-2), length: String(GENE.segments[1].length) },
  intron2: { length: String(GENE.segments[3].length), codon: String(GENE.intron2Split.codonIndex), codonRna: GENE.intron2Split.codonRna },
  cleavage: { signal: MRNA.polyASignal.motif, after: String(MRNA.polyASite - MRNA.polyASignal.end) },
  polyA: { real: String(fact('polyATailLength').value) },
  mature: { length: String(MRNA.utr3.end) },
};

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Indice (0-based, pré-ARNm) du premier A du signal AAUAAA : l'extrémité 3′ du pré-ARNm est le site de poly(A). */
const signalIndex = (rna) => rna.length - 1 - (MRNA.polyASite - MRNA.polyASignal.start);
/** État du complexe du chapitre 1 (fin de la transcription montrée), coiffe en cours de pose. */
const cxState = (cap) => ({ transcribed: TRANSCRIPT_SHOWN_NT, translocation: 1, bubbleOpen: 1, cap });
const toW = (v) => v.applyQuaternion(GENE_FRAME); // repère du gène → scène (sans l'agitation, pour les plans)
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));

let b = null;   // objets du chapitre (enter → exit)
let pre = null; // objets construits à l'avance par prepare() (repris par enter)

// complexe du chapitre 1 (mêmes options : raccord exact), avec la coiffe (posée ici)
function buildComplex(style) {
  return createTranscriptionComplex(style, {
    upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM, maxTranscript: TRANSCRIPT_SHOWN_NT, cap: true, cutaway: GENE_CUT, finish: 'broad', rnaTail: GENE_RNA_TAIL,
  });
}

// bout du gène, pré-ARNm complet (introns raccourcis) et ARN transcrit en aval du site de clivage (séquence
// absente de src/data : nucléotides N)
function buildScene(style, end = createGeneEnd(style)) {
  const model = preMrnaModel({ intronScale: INTRON_SCALE });
  const rna = createRna(style, { ...model, cap: true, polyA: POLYA_SHOWN, path: end.path, pickKey: 'molecules.items.preMrna', seed: RNA_SEED });
  // gris neutre (rnaDegraded) : ni bases colorées ni rôle d'intron ; il sera dégradé après la coupure
  const down = createRna(style, {
    sequence: 'N'.repeat(DOWNSTREAM_NT), path: end.path, pickKey: 'molecules.items.preMrna', seed: RNA_SEED + 1,
    backboneRole: 'rnaDegraded', neutralRole: 'rnaDegraded',
  });
  end.body.add(rna.group);
  end.pol.group.add(down.group); // l'ARN en aval reste dans la polymérase : il part avec elle après la coupure
  // liaison entre les deux morceaux avant la coupure (un pas de squelette)
  const bridge = style.mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), 'mrna');
  bridge.name = 'rna:cleavageBond';
  const bridgeHolder = new THREE.Group();
  bridgeHolder.add(bridge);
  end.body.add(bridgeHolder);
  const sos = [createSpliceosome(style, { seed: 1211 }), createSpliceosome(style, { seed: 1212 })];
  for (const f of sos) end.body.add(f.group);
  // pelote lâche de la fin (= départ du chapitre 3) ; abscisse de l'extrémité 5′ de l'ARNm mature
  const sp = rna.spacing;
  const loose = looseCoil(end.path, MATURE_N, sp);
  const s5 = (MATURE_N - 1 + DOWNSTREAM_NT) * sp;
  return { end, model, rna, down, bridge, bridgeHolder, sos, loose, looseC: looseCenter(loose), s5 };
}

/** État de l'ARN principal (fonction pure de s) : extrémité 3′ immobile au site de clivage pendant l'épissage. */
function mainState(st, sc, time, motion) {
  const { model } = sc;
  const down = downCount(st);
  return {
    time, motion, anchor: 'threePrime', cap: 1, polyA: st.polyA, splice: st.splice, wiggle: 0.03, branchGlow: st.branchGlow,
    path: st.gather > 0 ? blendedPath(sc.end.path, sc.loose, sc.s5, sc.rna.spacing, st.gather) : undefined,
    visible: Math.min(PRE_LENGTH, st.grown), shift: down - spliceShortening(model.segments, st.splice),
    // signal AAUAAA mis en valeur pendant la coupure
    highlight: st.signal > 0 ? { start: PRE_LENGTH - 1 - (MRNA.polyASite - MRNA.polyASignal.start), length: MRNA.polyASignal.motif.length, amount: st.signal } : null,
  };
}
/** Nucléotides transcrits après le site de clivage (ils repoussent le pré-ARNm le long de la sortie). */
const downCount = (st) => Math.max(0, Math.min(DOWNSTREAM_NT, st.grown - PRE_LENGTH));
/** ARN en aval : sur le chemin de sortie ; après la coupure, raccourci depuis son extrémité libre (dégradé). */
const downState = (st, time, motion) => ({ anchor: 'threePrime', wiggle: 0.03, visible: downCount(st) * (1 - st.degrade), time, motion });

// ── Plans ───────────────────────────────────────────────────────────────────────────────────────
function buildShots(ctx, sc) {
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const { rna, model } = sc;
  const seg = Object.fromEntries(model.segments.map((g) => [g.id, g]));
  const at = (s) => mainState(processingState(s), sc, 0, 0);
  const P = (i, s) => toW(rna.nucleotidePosition(i, at(s), new THREE.Vector3()));
  const junction = (id, s) => P(seg[id].from - 2, s).add(P(seg[id].to, s)).multiplyScalar(0.5);
  const lasso = (id, s) => { const g = seg[id]; return P(Math.round((g.from - 1 + rna.branchPoint(id)) / 2), s); };
  const key = (at, target, dir, dist) => ({ at, target: target.toArray(), dir: v3(...toGeneFrame(dir)).normalize().toArray(), dist });
  // directions données dans le repère du gène (rangées de l'ARN en diagonale à l'écran, comme l'ADN)
  const DIR = END_SHOT.dir;
  const J1 = junction('intron1', SPLICE1[2]).lerp(lasso('intron1', SPLICE1[2]), 0.35);
  // intron 1 entier (avant l'épissage) : ses bornes GU et AG dans le champ
  const I1 = P(Math.round((seg.intron1.from + seg.intron1.to) / 2), SPLICE1[0]);
  const J2 = junction('intron2', SPLICE2[2]).lerp(lasso('intron2', SPLICE2[2]), 0.35);
  // splicéosome (sous la jonction, en retrait) et lasso au centre du plan : visée entre la jonction et le splicéosome
  const J1S = J1.clone().addScaledVector(SOS_OFF, 0.4);
  const J2S = J2.clone().addScaledVector(SOS_OFF, 0.4);
  // intron 2 entier avant l'épissage (son splicéosome au milieu)
  const I2 = P(Math.round((seg.intron2.from + seg.intron2.to) / 2), SPLICE2[0]).addScaledVector(SOS_OFF, 0.4);
  const C = P(rna.length - 1, S.cleavage + 1).lerp(P(signalIndex(rna), S.cleavage + 1), 0.35); // signal et site de clivage
  // recul : site de clivage et trajet de la Pol II qui s'éloigne vers l'aval (+x du bout du gène)
  // écran étroit : le signal et le site d'abord (la Pol II, plus bas, passe sous le panneau)
  // Pol II à mi-chemin de son départ, avec l'ARN en aval qui se défait : site de clivage et Pol II dans le plan
  const polMid = toW(sc.end.pol.group.position.clone().add(v3(1.2 + LEAVE_DIST * 0.5, 0, 0)).add(v3(...POL_TOP)));
  // écran étroit (portrait) : pas la largeur pour l'ARNm et la Pol II à la fois ; la caméra suit la Pol II qui part
  const polCut = toW(sc.end.pol.group.position.clone().add(v3(1.2 + LEAVE_DIST * 0.2, 0, 0)).add(v3(...POL_TOP)));
  const CW = narrow ? polCut : C.clone().lerp(polMid, 0.45);
  // queue poly(A) entière (jusqu'à son extrémité 3′) et signal
  const T = P(rna.length + Math.round(POLYA_SHOWN * 0.8), S.mature).lerp(P(signalIndex(rna), S.mature), 0.2);
  // plan moyen sur la sortie de la Pol II et le début des lacets (la brume du noyau interdit un plan d'ensemble
  // de l'ARN étiré : 1 nt ≈ 0,2 unité, ≈ 110 unités de long), puis l'ARNm mature entier, en pelote lâche
  const exitView = toW(v3(2.2, 0.2, -1.6));
  const looseView = toW(sc.looseC.clone()); // = premier plan du chapitre 3
  const cap5 = toW(sc.capPoint.clone());
  // écran étroit : visée plus bas, la coiffe et la Pol II d'où sort l'ARN tiennent au-dessus du panneau
  const capT = cap5.clone().lerp(v3(...toGeneFrame([-0.8, 2.5, -1.0])), narrow ? 0.7 : 0.25);
  const shots = [
    { at: S.cap, target: toGeneFrame([-0.8, narrow ? 2.0 : 2.5, -1.0]), dir: v3(...toGeneFrame([0.24, 0.45, 1])).normalize().toArray(), dist: narrow ? 13.3 : 9.3 }, // = fin du chapitre 1
    key(S.cap + 0.6, capT, [0.2, 0.42, 1], narrow ? 12.5 : 7.8),
    // une clé marque le début d'un mouvement (≥ 2,2 s) : chaque plan part avant le texte de son étape
    key(S.transcribe - 1.4, exitView, DIR, narrow ? 19 : 13.5),
    // chaque mouvement (≥ 2,2 s) se termine avant le texte de son étape : un sujet net au début de chaque étape
    key(S.intron1 - 2.4, I1, DIR, narrow ? 17 : 13),
    key(SPLICE1[1], J1S, DIR, narrow ? 14 : 10),
    key(SPLICE1[2], J1S, DIR, narrow ? 13.6 : 9.6),
    // l'intron 2, directement (pas de plan de recul sans sujet)
    // un seul plan : le splicéosome glisse vite du milieu de l'intron à la jonction (début du branchement) ;
    // la visée entre les deux les garde dans le champ
    key(S.intron2 - 2.2, I2.clone().lerp(J2S, 0.65), DIR, narrow ? 17 : 15.5),
    // clivage : plan serré sur le signal et le site, puis recul sur la Pol II qui s'éloigne
    key(S.cleavage - 2.2, C, DIR, narrow ? 14 : 12),
    key(CUT_AT - 0.4, CW, DIR, narrow ? 17 : 26), // écran étroit : le guide recule déjà (≈ ×1,6)
    key(S.polyA - 0.8, T, DIR, narrow ? 15 : 12.5),
    // l'ARNm mature entier (coiffe et queue dans le champ) = premier plan du chapitre 3
    key(S.mature, looseView, narrow ? LOOSE.dirNarrow : LOOSE.dir, narrow ? LOOSE.distNarrow : LOOSE.dist),
  ];
  // plan fixe de chaque étape (mouvement réduit)
  const reduced = [1, 2, 4, 6, 7, 9, 10];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { shots, views, reduced, centers: { c0: exitView, c1: looseView } };
}

function buildDecor(ctx, views, centers) {
  return ctx.style.createDecor({
    seed: 1203, center: [0, 0, 0], crowd: 90, views,
    foreground: 0, // pas de flou de premier plan (halo devant les gestes de l'épissage)
    avoid: [{ center: toGeneFrame([0, 0.5, -0.5]), radius: 6 }, { center: centers.c0.toArray(), radius: 12 }, { center: toW(v3(8, 14, -4.5)).toArray(), radius: 12 },
      { center: centers.c1.toArray(), radius: 10 }],
  });
}

export default {
  ...manifestEntry('processing'),
  duration: DURATION,
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id] })),
  cheats: ['processingOrder', 'capBead', 'intronsShortened', 'spliceosomeBlock', 'lariatBranchPoint', 'cleavageStylized', 'polyAShortened',
    'rnaFolded', 'rnaStretched', 'nucleotideBeads', 'polIIStylized', 'chromatinStylized', 'nucleoplasmSparse'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:processing';
    root.add(group);
    const holder = new THREE.Group();
    holder.name = 'gene';
    group.add(holder);

    const cx = pre?.cx ?? buildComplex(style);
    const sc = pre?.sc ?? buildScene(style);
    holder.add(cx.group, sc.end.group);
    // extrémité 5′ du transcrit naissant (plans du début)
    const q = cx.parts({ transcribed: TRANSCRIPT_SHOWN_NT });
    sc.capPoint = cx.rnaBase(0, new THREE.Vector3(), q);

    // objets cliquables, un nom par objet montré (« Dans la scène ») : ADN → gène INS, bases d'ARN → pré-ARNm (puis
    // ARNm mature), chromatine ; coiffe, intron, point de branchement, queue poly(A), Pol II, splicéosomes
    const reg = (o, k) => {
      if (typeof k === 'function') ctx.picking.register(o, (id) => chipKey(k(id)), { roleKey: k });
      else ctx.picking.register(o, /preMrna$/.test(k) ? () => chipKey(k) : chipKey(k)); // pré-ARNm, puis ARNm
    };
    for (const [o, k] of cx.pickables) reg(o, k);
    for (const [o, k] of sc.end.pickables) reg(o, k);
    for (const a of sc.end.arms.arms) for (const o of [a.linker, a.beads]) if (o) ctx.picking.register(o, 'molecules.items.chromatin');
    for (const [o, k] of sc.rna.pickables) reg(o, k);
    // ARN en aval : partie du transcrit primaire, puis, coupé, l'ARN qui sera dégradé
    for (const [o] of sc.down.pickables) ctx.picking.register(o, () => (b?.cut ? 'molecules.items.downstreamRna' : 'molecules.items.preMrna'));
    for (const f of sc.sos) for (const [o, k] of f.pickables) ctx.picking.register(o, k);

    const { shots, views, reduced, centers } = buildShots(ctx, sc);
    const decor = pre?.decor ?? buildDecor(ctx, views, centers);
    pre = null;
    group.add(decor.group);
    b = { group, holder, cx, sc, decor, shots, views, reduced, centers, mature: false, seg: Object.fromEntries(sc.model.segments.map((g) => [g.id, g])) };
  },

  /** Construit à l'avance, une étape par image : splicéosome (par tranches), complexe, bout du gène, ARN, décor. */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!prepareFactorGeometry('spliceosome', budget)) return false;
    pre ??= {};
    if (!pre.cx) { pre.cx = buildComplex(ctx.style); return false; }
    if (!pre.end) { pre.end = createGeneEnd(ctx.style); return false; }
    if (!pre.sc) { pre.sc = buildScene(ctx.style, pre.end); const q = pre.cx.parts({ transcribed: TRANSCRIPT_SHOWN_NT }); pre.sc.capPoint = pre.cx.rnaBase(0, new THREE.Vector3(), q); return false; }
    if (!pre.decor) { const r = buildShots(ctx, pre.sc); pre.decor = buildDecor(ctx, r.views, r.centers); return false; }
    return true;
  },

  relayout(ctx) {
    if (!b) return;
    Object.assign(b, buildShots(ctx, b.sc));
  },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const motion = ctx.motion;
    const st = processingState(s);
    const { cx, sc } = b;
    const time = frame.seconds;
    geneDrift(b.holder, frame.time, motion);
    // sortant du raccord : le chapitre 3 redessine à l'identique le gène et l'ARNm (raccord exact) ; deux copies
    // superposées de ces objets translucides donneraient une image qui dépend de l'ordre de création (tri)
    b.holder.visible = !frame.outgoing;
    b.mature = s >= S.mature; // « ARNm » seulement une fois la queue poly(A) complète (TAIL[1] < S.mature)
    b.cut = st.cut;

    // avant l'accéléré : le complexe du chapitre 1, coiffe posée ; ensuite : le bout du gène. Pol II identiques et
    // transcrit identique (mêmes 48 premiers nt, même chemin) : l'échange ne se voit pas ; l'ADN change de bases
    // (connues → N) une fois la caméra reculée. Aucun fondu d'opacité : visibilité de groupes et tailles seulement.
    const { end, rna, down } = sc;
    cx.group.visible = !st.swapped || s < DNA_SWAP;
    cx.update({ time, motion, ...cxState(st.cap), clamp: 1, polOffset: [0, 0, 0], polVisible: !st.swapped });
    cx.rna.group.visible = !st.swapped;
    end.update({ time, motion, bubbleOpen: 1 - smoothstep(LEAVE[0], LEAVE[1], s) });
    end.dna.group.visible = s >= DNA_SWAP;
    rna.group.visible = st.swapped;
    // la Pol II s'éloigne vers l'aval (+x) après la coupure, avec l'ARN en aval, puis sort du champ
    end.pol.group.visible = down.group.visible = st.swapped && st.leave < 1;
    // à la coupure, les deux bouts s'écartent nettement (la Pol II continue de transcrire), puis elle s'éloigne
    end.pol.group.position.set(1.2 * smoothstep(CUT_AT, CUT_AT + 0.5, s) + LEAVE_DIST * st.leave, 0, 0);

    const ms = mainState(st, sc, time, motion);
    const ds = downState(st, time, motion);
    // mis à jour même invisibles : l'état ne dépend que de l'instant (déterminisme d'un saut)
    rna.update(ms);
    down.update(ds);
    b.ms = ms; b.ds = ds;
    // liaison 3′-5′ entre le pré-ARNm et l'ARN en aval, rompue à la coupure
    sc.bridgeHolder.visible = st.swapped && ds.visible >= 1 && !st.cut;
    down.group.visible = down.group.visible && st.degrade < 1;
    // posée même invisible : son état ne dépend que de l'instant
    {
      rna.nucleotidePosition(rna.length - 1, ms, _a);
      down.nucleotidePosition(0, ds, _b);
      const r = 0.09;
      _c.subVectors(_b, _a);
      const len = _c.length();
      sc.bridge.position.addVectors(_a, _b).multiplyScalar(0.5);
      sc.bridge.quaternion.setFromUnitVectors(_y, _c.multiplyScalar(1 / Math.max(len, 1e-6)));
      sc.bridge.scale.set(r, len, r);
    }

    // splicéosomes : posés sur la jonction de leur intron, derrière l'ARN (vu de la caméra)
    sc.sos.forEach((f, i) => {
      const kk = i === 0 ? st.sos1 : st.sos2;
      f.group.visible = kk > 0;
      // jamais 0 : le maillage reste « visible » (c'est le groupe qui le cache) ; l'application règle seule ce
      // drapeau pendant les fondus de raccord
      const mv = f.mesh.visible; // drapeau du maillage : réservé aux fondus de raccord de l'application
      f.update({ time, motion, visible: Math.max(kk, 1e-3) });
      f.mesh.visible = mv;
      const g = b.seg[i === 0 ? 'intron1' : 'intron2'];
      rna.nucleotidePosition(g.from - 2, ms, _a);
      rna.nucleotidePosition(g.to, ms, _b);
      f.group.position.addVectors(_a, _b).multiplyScalar(0.5).add(_d.copy(SOS_OFF).applyQuaternion(INV_G));
      f.group.quaternion.copy(INV_G);
    });

    b.decor.update(time, motion);
    b.holder.updateMatrixWorld(true);

    // caméra : piste de plans ; en mouvement réduit, le plan fixe de l'étape
    if (ctx.reducedMotion) {
      const kb = b.shots[b.reduced[Math.max(0, BEATS.filter((x) => s >= x).length - 1)]];
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target);
    } else ctx.camera.follow(b.shots, s);

    focus(s, st, ms, ctx);
    labels(s, st, ms, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    b.cx.dispose();
    const { sc } = b;
    sc.rna.dispose(); sc.down.dispose();
    for (const f of sc.sos) f.dispose();
    sc.bridge.geometry.dispose(); sc.bridge.material.dispose();
    sc.end.dispose();
    b.group.removeFromParent();
    b = null;
  },
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _y = new THREE.Vector3(0, 1, 0);
const PRE_PTS_N = 19, PRE_POOL = Array.from({ length: PRE_PTS_N }, () => new THREE.Vector3()), PRE_PTS = [];
const MID_PTS = Array.from({ length: 10 }, () => new THREE.Vector3());
const INTRON_PTS = Array.from({ length: 8 }, () => new THREE.Vector3());
// « Dans la scène » : ADN (brins, bases, paires inconnues) → gène INS ; bases d'ARN → pré-ARNm, puis ARNm mature ;
// nucléosomes → chromatine
function chipKey(key) {
  if (typeof key !== 'string') return key;
  if (/items\.(templateStrand|codingStrand|dna|unknownBase|base[ACGT])$/.test(key)) return 'molecules.items.insGene';
  if (/rnaBase[ACGU]$|items\.preMrna$/.test(key)) return b?.mature ? 'molecules.items.mrna' : 'molecules.items.preMrna';
  if (/items\.nucleosome$/.test(key)) return 'molecules.items.chromatin';
  return key;
}
const INV_G = GENE_FRAME.clone().invert();
const POL_TOP = [-0.6, -0.5, 0.9]; // point dans le corps de la Pol II (repère de la Pol II) : le rayon touche sa surface
const SOS_OFF = new THREE.Vector3(0, -0.5, -2.0); // repère du monde : sous la jonction, en retrait
// point du repère du bout du gène → scène
const W = (v) => b.sc.end.body.localToWorld(v);

// mise au point : 5′ (coiffe), puis l'ARN entier, la jonction de l'intron étudié, le site de clivage, l'ARN entier
function focus(s, st, ms, ctx) {
  const { rna } = b.sc;
  const seg = b.seg;
  const q = b.cx.parts(cxState(st.cap));
  b.holder.localToWorld(b.cx.rnaBase(0, _c, q));
  const mid = Math.round(rna.length * 0.45);
  if (s > GROW[0] - 0.5) _c.lerp(W(rna.nucleotidePosition(mid, ms, _d)), smoothstep(GROW[0], GROW[1] + 0.5, s));
  // net dès le début de chaque étape (la mise au point arrive avec la caméra)
  _c.lerp(W(rna.nucleotidePosition(seg.intron1.from - 2, ms, _d)), fade(s, S.intron1 - 1.6, S.intron2 - 0.6, 1));
  _c.lerp(W(rna.nucleotidePosition(seg.intron2.from - 2, ms, _d)), fade(s, S.intron2 - 1.8, S.cleavage - 0.4, 1));
  _c.lerp(W(rna.nucleotidePosition(rna.length - 1, ms, _d)), fade(s, S.cleavage - 1.6, S.mature + 1.5, 1));
  // après la coupure, la Pol II qui part (et son ARN qui se dégrade) : nette sur écran étroit, où la caméra la suit ;
  // à mi-chemin avec l'extrémité 3′ sinon
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  b.sc.end.pol.group.getWorldPosition(_d);
  _c.lerp(_d, (narrow ? 1 : 0.5) * fade(s, CUT_AT + 0.6, S.polyA - 0.6, 1));
  _c.lerp(W(_d.copy(b.sc.looseC)), smoothstep(GATHER[0], GATHER[1], s));
  ctx.camera.setFocus(_c);
}

// ── Étiquettes ────────────────────────────────────────────────────────────────────────────────────
// Au plus 3 à la fois (DIRECTION-ARTISTIQUE §7.5) ; chaque terme du texte de l'étape reste ≥ 2,5 s.
const ON_RNA = 'key:molecules.items.preMrna|key:molecules.items.mrna|key:molecules.items.intron|key:molecules.items.rnaBaseU|key:molecules.items.rnaBaseA|key:molecules.items.rnaBaseG|key:molecules.items.rnaBaseC|key:molecules.items.branchPoint';
function labels(s, st, ms, ctx) {
  const ov = ctx.overlay;
  const tr = ctx.t;
  const P = ctx.style.palette;
  const { rna, down } = b.sc;
  const seg = b.seg;
  const R = (i, out) => W(rna.nucleotidePosition(i, ms, out));
  const L = (p, text, o) => ov.label(p, text, o);

  // coiffe : 5′ du transcrit naissant (puis de l'ARN complet), nommée dès son apparition
  if (s < GROW[0]) {
    const q = b.cx.parts(cxState(st.cap));
    const A = b.cx.anchors(q);
    const k5 = fade(s, -1, GROW[0]);
    b.holder.localToWorld(_a.copy(A.rna5));
    L(_a, '5′', { kind: 'end', color: P.mrna, alpha: k5 * (1 - smoothstep(1.6, 2.2, s)), dx: -24, dy: -22, expect: `${BASE_ROLE[b.cx.model.sequence[0]]}|mrna` });
    const kc = fade(s, 2.0, GROW[0]);
    if (kc > 0) {
      capWorld(_b, q);
      L(_b, tr('data.molecule.cap'), { alpha: kc, dx: -60, dy: 46, expect: 'cap' });
    }
  }

  // fin de la transcription en accéléré : le pré-ARNm qui sort de la Pol II
  const kAll = fade(s, S.transcribe + 1.2, S.intron1 - 2.2);
  if (kAll > 0) {
    // nucléotide à 16 unités de la Pol II le long de la sortie (ancre fixe à l'écran pendant que l'ARN défile)
    // points fixes du chemin de l'ARN (1 à 19 unités de la Pol II) : l'étiquette se pose sur celui qui est dans le
    // champ ; près de la Pol II, c'est l'ARN en aval du site poly(A), qui fait encore partie du transcrit primaire
    PRE_PTS.length = 0;
    for (let k = 0; k < PRE_PTS_N; k++) PRE_PTS.push(W(b.sc.end.path.point(1 + k, PRE_POOL[k])));
    ov.labelAmong(PRE_PTS, tr('data.molecule.preMrna'), { alpha: kAll, dx: 40, dy: 50, prefer: [0.45, 0.25], expect: ON_RNA });
    L(b.sc.end.pol.group.localToWorld(_b.set(POL_TOP[0], POL_TOP[1], POL_TOP[2])), tr('molecules.items.rnaPolII.name'), { alpha: kAll, dx: -50, dy: -40, expect: 'rnaPolII' });
  }

  splicingLabels(s, st, ms, ctx, 'intron1', SPLICE1, st.sos1, GENE.segments[0].key, GENE.segments[2].key, true);
  splicingLabels(s, st, ms, ctx, 'intron2', SPLICE2, st.sos2, GENE.segments[2].key, GENE.segments[4].key, false);

  // clivage : signal AAUAAA (6 nt, mis en valeur), site de clivage ; puis extrémité 3′ et queue poly(A)
  const off = signalIndex(rna);
  const kSig = fade(s, S.cleavage + 0.6, CUT_AT + 1.6);
  if (kSig > 0) L(R(off + 2.5, _a), MRNA.polyASignal.motif, { kind: 'tag', alpha: kSig, dx: -10, dy: 44, expect: ON_RNA });
  const kSite = fade(s, S.cleavage + 0.6, CUT_AT + 1.6);
  if (kSite > 0) L(R(rna.length - 1, _b), tr('chapters.processing.labels.cleavageSite'), { alpha: kSite, dx: 50, dy: -46, expect: ON_RNA });
  // Pol II : nommée dès le signal (elle est dans le plan), jusqu'à sa sortie du champ
  const kDown = fade(s, CUT_AT + 1.3, LEAVE[1] - 0.1);
  if (kDown > 0) L(b.sc.end.pol.group.localToWorld(_c.set(POL_TOP[0], POL_TOP[1], POL_TOP[2])), tr('molecules.items.rnaPolII.name'), { alpha: kDown, dx: 60, dy: -50, expect: 'rnaPolII' });
  // queue poly(A) : étiquette sur son extrémité 3′ (le dernier A ajouté), jusqu'à la fin
  const kTail = fade(s, TAIL[0] + 0.8, DURATION + 1);
  if (kTail > 0 && st.polyA > 4) L(baseWorld(rna, rna.length + st.polyA - 1, _c), `${tr('data.molecule.polyATail')} · 3′`, { alpha: kTail, dx: 50, dy: 46, expect: 'key:molecules.items.polyA' });

  // fin : l'ARNm mature entier, en pelote lâche : coiffe 5′, nom (queue poly(A) 3′ ci-dessus)
  const kEnd = fade(s, GATHER[1] - 0.6, DURATION + 1);
  if (kEnd > 0) {
    capOfMain(_a, ms);
    L(_a, tr('data.molecule.cap'), { alpha: kEnd, dx: -40, dy: -40, expect: 'cap' });
    const e2 = seg.exon2, e3 = seg.exon3;
    for (let k = 0; k < MID_PTS.length; k++) R(Math.round(k < 5 ? e2.from + ((e2.to - e2.from) * (k + 0.5)) / 5 : e3.from + ((e3.to - e3.from) * (k - 4.5)) / 5), MID_PTS[k]);
    ov.labelAmong(MID_PTS, tr('data.molecule.mrna'), { alpha: kEnd, dx: 46, dy: -44, prefer: [0.45, 0.3], expect: ON_RNA });
  }

  // facteurs de temps
  if (s >= GROW[0] - 0.4 && s < S.intron1 - 0.2) ov.note(tr('ui.chapter.ellipsis'));
  else if (s >= S.intron1 && s < S.mature + 3) ov.note(tr('ui.chapter.accelerated'));
  ov.scale(1 / SCENE_UNITS_PER_NM);
}

// étiquettes d'un épissage : bornes GU…AG et intron ; splicéosome et point de branchement ; lasso, puis jonction
function splicingLabels(s, st, ms, ctx, id, K, kSos, leftKey, rightKey, detail) {
  const ov = ctx.overlay;
  const tr = ctx.t;
  const { rna } = b.sc;
  const g = b.seg[id];
  const gene = GENE.segments.find((x) => x.key === `data.gene.${id}`);
  const R = (i, out) => W(rna.nucleotidePosition(i, ms, out));
  const lo = K[0] - (detail ? 2 : 1.5);
  if (detail) {
    // reconnaissance des bornes (texte de l'étape) : GU au début, AG à la fin, l'intron nommé
    const kEnds = fade(s, S.intron1 + 0.4, K[1]);
    if (kEnds > 0) {
      // GU et AG : chacune du côté opposé à l'autre (les deux bornes se rapprochent quand l'intron se replie)
      R(g.from - 0.5, _a); R(g.to - 1.5, _b);
      ov.label(_a, gene.donorRna.slice(0, 2), { kind: 'tag', alpha: kEnds, dx: 24, dy: -36, away: _b, expect: ON_RNA });
      ov.label(_b, gene.acceptorRna.slice(-2), { kind: 'tag', alpha: kEnds, dx: 24, dy: -36, away: _a, expect: ON_RNA });
      ov.label(R(Math.round((g.from + rna.branchPoint(id)) / 2), _c), tr(gene.key), { alpha: kEnds, dx: 40, dy: -50, expect: ON_RNA });
    }
    // jusqu'à la liaison 2′–5′ (ensuite, l'extrémité 5′ de l'intron se pose sur le A et le masque)
    const kBr = fade(s, K[1] - 0.1, K[2] + 0.4);
    if (kBr > 0) ov.label(beadTip(rna, rna.branchPoint(id), ms, _a), tr('molecules.items.branchPoint.name'), { alpha: kBr, dx: 46, dy: 46, expect: 'key:molecules.items.branchPoint|baseA' });
  } else {
    const kI = fade(s, lo, K[1] + 0.3); // puis « Lasso », au même endroit
    // sur celui des nucléotides de l'intron qui est dans le champ, hors interface
    if (kI > 0) {
      for (let k = 0; k < INTRON_PTS.length; k++) R(Math.round(g.from + ((g.to - g.from) * (k + 0.5)) / INTRON_PTS.length), INTRON_PTS[k]);
      ov.labelAmong(INTRON_PTS, tr(gene.key), { alpha: kI, dx: 40, dy: 50, prefer: [0.35, -0.1], expect: ON_RNA });
    }
  }
  // splicéosome : nommé de son arrivée au branchement (≥ 2,5 s)
  const kS = Math.min(kSos, fade(s, detail ? K[1] + 0.5 : lo + 1.3, detail ? K[2] + 1 : K[2] + 0.6));
  if (kS > 0) ov.label(b.sc.sos[detail ? 0 : 1].group.getWorldPosition(_d).add(_e.set(0, 0.8, 0)), tr('molecules.items.spliceosome.name'), { alpha: kS, dx: -50, dy: -48, expect: 'spliceosome' });
  // lasso : du branchement à son départ
  const kL = fade(s, detail ? K[2] + 0.5 : K[1] + 0.3, K[4] - (detail ? 0.4 : 0));
  if (kL > 0) ov.label(R(Math.round((g.from - 1 + rna.branchPoint(id)) / 2), _b), tr('data.molecule.lariat'), { alpha: kL, dx: 46, dy: 46, expect: ON_RNA });
  // jonction des exons, après la 2e transestérification
  const kJ = fade(s, K[3] - (detail ? 0.4 : 0.6), K[4] + (detail ? 0.6 : 2.0));
  if (kJ > 0) ov.label(R(g.from - 2, _c), `${tr(leftKey)} | ${tr(rightKey)}`, { alpha: kJ, dx: -40, dy: -50, expect: ON_RNA });
}

// perle de la base i (monde), telle que posée par la dernière mise à jour de l'ARN
const _m4 = new THREE.Matrix4();
function baseWorld(rna, i, out) {
  const mesh = rna.pickables.find(([, k]) => typeof k === 'function')[0];
  mesh.getMatrixAt(i, _m4);
  return mesh.localToWorld(out.setFromMatrixPosition(_m4));
}

function capWorld(out, q) {
  const a = b.cx.rna.anchors(q.rnaState);
  return b.cx.rna.group.localToWorld(out.copy(a.cap));
}
// coiffe : point de sa moitié extérieure (au centre, la perle de la base 1 peut la masquer)
function capOfMain(out, ms) {
  const a = b.sc.rna.anchors(ms);
  return b.sc.rna.group.localToWorld(out.copy(a.cap).addScaledVector(_e.subVectors(a.cap, a.fivePrime), 0.9));
}
// perle d'une base : point de sa moitié extérieure (côté opposé au squelette)
function beadTip(rna, i, ms, out) {
  baseWorld(rna, i, out);
  const p = W(rna.nucleotidePosition(i, ms, _e));
  return out.addScaledVector(p.sub(out), -0.5);
}
