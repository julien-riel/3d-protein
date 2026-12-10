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
  createTranscriptionComplex, createRna, createSpliceosome, preMrnaModel, splicingPhase, spliceShortening,
  TRANSCRIPT_SHOWN_NT, SCENE_UNITS_PER_NM, BASE_ROLE,
} from '../molecules/index.js';
import { geneDrift, toGeneFrame, GENE_FRAME, GENE_UPSTREAM, GENE_DOWNSTREAM, GENE_RNA_TAIL, GENE_CUT } from './gene-scene.js';
import { createGeneEnd, INTRON_SCALE, DOWNSTREAM_NT, POLYA_SHOWN, RNA_SEED, PROCESSING_DURATION, END_SHOT } from './mrna-scene.js';

const DURATION = PROCESSING_DURATION;
// Temps forts (secondes) ; `at` des beats = fraction de la durée
const S = { cap: 0, transcribe: 7.5, intron1: 14, intron2: 26.5, cleavage: 34, polyA: 40, mature: 45 };
const BEATS = Object.values(S);
// épissage : instants où commencent approche, branchement, ligature, départ du lasso, et fin (phase 0 → 4) ;
// intron 1 en détail (gestes chimiques ralentis), intron 2 plus vite (même mécanisme)
const SPLICE1 = [16, 18.5, 21, 23.5, 26];
const SPLICE2 = [28, 29.3, 30.8, 32.2, 33.6];
const CUT_AT = S.cleavage + 2.6;       // coupure (1 s de calme avant, DIRECTION-ARTISTIQUE §5.2)
const LEAVE = [CUT_AT + 0.4, CUT_AT + 4]; // la Pol II s'éloigne avec l'ARN en aval
const TAIL = [S.polyA + 0.4, S.mature - 0.3]; // la queue poly(A) s'allonge
// fin de la transcription en accéléré : le transcrit s'allonge à la Pol II jusqu'au bout du gène (pré-ARNm, puis
// ARN en aval du site de clivage) ; l'ADN du début du gène (bases connues) cède la place à celui du bout du gène
// (séquence absente de src/data) une fois la caméra reculée
const GROW = [S.transcribe + 0.8, S.transcribe + 5.8];
const DNA_SWAP = S.transcribe + 3;

/** Phase d'épissage (0..4) à l'instant s pour des repères [t0..t4]. */
export function splicePhaseAt(s, knots) {
  if (s <= knots[0]) return 0;
  for (let k = 0; k < 4; k++) if (s < knots[k + 1]) return k + (s - knots[k]) / (knots[k + 1] - knots[k]);
  return 4;
}

const PRE_LENGTH = preMrnaModel({ intronScale: INTRON_SCALE }).sequence.length;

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
    polyA: Math.round(POLYA_SHOWN * smoothstep(TAIL[0], TAIL[1], s)),
    signal: smoothstep(S.cleavage + 1, S.cleavage + 1.8, s) * (1 - smoothstep(S.polyA + 2, S.polyA + 3, s)),
  };
}

// valeurs insérées dans les textes des temps forts (src/data)
const BEAT_PARAMS = {
  cap: { min: String(fact('capAddedAtLength').range[0]), max: String(fact('capAddedAtLength').range[1]) },
  transcribe: { gene: GENE.primaryTranscriptLength, introns: String(GENE.segments.filter((g) => g.type === 'intron').length) },
  intron1: { donor: GENE.segments[1].donorRna.slice(0, 2), acceptor: GENE.segments[1].acceptorRna.slice(-2), length: String(GENE.segments[1].length) },
  intron2: { length: String(GENE.segments[3].length) },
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
function buildScene(style) {
  const end = createGeneEnd(style);
  const model = preMrnaModel({ intronScale: INTRON_SCALE });
  const rna = createRna(style, { ...model, cap: true, polyA: POLYA_SHOWN, path: end.path, pickKey: 'molecules.items.preMrna', seed: RNA_SEED });
  const down = createRna(style, { sequence: 'N'.repeat(DOWNSTREAM_NT), path: end.path, pickKey: 'molecules.items.preMrna', seed: RNA_SEED + 1 });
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
  return { end, model, rna, down, bridge, bridgeHolder, sos };
}

/** État de l'ARN principal (fonction pure de s) : extrémité 3′ immobile au site de clivage pendant l'épissage. */
function mainState(st, model, time, motion) {
  const down = downCount(st);
  return {
    time, motion, anchor: 'threePrime', cap: 1, polyA: st.polyA, splice: st.splice, wiggle: 0.03,
    visible: Math.min(PRE_LENGTH, st.grown), shift: down - spliceShortening(model.segments, st.splice),
    // signal AAUAAA mis en valeur pendant la coupure
    highlight: st.signal > 0 ? { start: PRE_LENGTH - 1 - (MRNA.polyASite - MRNA.polyASignal.start), length: MRNA.polyASignal.motif.length, amount: st.signal } : null,
  };
}
/** Nucléotides transcrits après le site de clivage (ils repoussent le pré-ARNm le long de la sortie). */
const downCount = (st) => Math.max(0, Math.min(DOWNSTREAM_NT, st.grown - PRE_LENGTH));
const downState = (st, time, motion) => ({ anchor: 'threePrime', wiggle: 0.03, visible: downCount(st), time, motion });

// ── Plans ───────────────────────────────────────────────────────────────────────────────────────
function buildShots(ctx, sc) {
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const { rna, model } = sc;
  const seg = Object.fromEntries(model.segments.map((g) => [g.id, g]));
  const at = (s) => mainState(processingState(s), model, 0, 0);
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
  const C = P(rna.length - 1, S.cleavage + 1).lerp(P(signalIndex(rna), S.cleavage + 1), 0.35); // signal et site de clivage
  // plan large : signal, site de clivage et trajet de la Pol II qui s'éloigne vers l'aval (+x du bout du gène)
  // écran étroit : le signal et le site d'abord (la Pol II, plus bas, passe sous le panneau)
  const CW = C.clone().lerp(toW(v3(6, 0, 0)), narrow ? 0.3 : 0.78);
  const T = P(rna.length + 8, S.mature).lerp(P(signalIndex(rna), S.mature), 0.4); // queue poly(A) et signal
  // plan moyen sur la sortie de la Pol II et le début des lacets (la brume du noyau interdit un plan d'ensemble
  // de l'ARN entier : 1 nt ≈ 0,2 unité, ≈ 110 unités de long), puis sur l'extrémité 3′ de l'ARNm mature
  const exitView = toW(v3(2.2, 0.2, -1.6));
  const endView = P(0, DURATION).lerp(P(seg.intron1.to + END_SHOT.exonOffset, DURATION), 0.45); // extrémité 5′ : coiffe et jonction exon 1 | exon 2
  const cap5 = toW(sc.capPoint.clone());
  const capT = cap5.clone().lerp(v3(...toGeneFrame([-0.8, 2.5, -1.0])), 0.45);
  const shots = [
    { at: S.cap, target: toGeneFrame([-0.8, narrow ? 2.0 : 2.5, -1.0]), dir: v3(...toGeneFrame([0.24, 0.45, 1])).normalize().toArray(), dist: narrow ? 13.3 : 9.3 }, // = fin du chapitre 1
    key(S.cap + 2.6, capT, [0.2, 0.42, 1], narrow ? 11 : 7.6),
    key(S.transcribe, capT, [0.2, 0.42, 1], narrow ? 10.6 : 7.3),
    key(S.transcribe + 1.2, exitView, DIR, narrow ? 19 : 13.5),
    key(S.intron1 - 0.4, I1, DIR, narrow ? 16 : 11.5),
    key(SPLICE1[1], J1, DIR, narrow ? 13 : 8.5),
    key(SPLICE1[2], J1, DIR, narrow ? 12.6 : 8.2),
    key(S.intron2 - 0.5, J2, DIR, narrow ? 15 : 10.5),
    // clivage : extrémité 3′ et Pol II ; puis la queue poly(A) qui pousse ; puis l'extrémité 5′
    key(S.cleavage + 0.2, CW, DIR, narrow ? 16 : 22), // écran étroit : le guide recule déjà (≈ ×1,6)
    key(LEAVE[1] - 0.2, T, DIR, narrow ? 14 : 10),
    key(S.mature, T, DIR, narrow ? 12.5 : 8.6),
    // = premier plan du chapitre 3 (raccord exact) ; une clé marque le début d'un mouvement
    key(S.mature + 1.6, endView, END_SHOT.dir, narrow ? END_SHOT.distNarrow : END_SHOT.dist),
  ];
  // plan fixe de chaque étape (mouvement réduit)
  const reduced = [1, 3, 5, 7, 8, 9, 11];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { shots, views, reduced, centers: { c0: exitView, c1: endView } };
}

function buildDecor(ctx, views, centers) {
  return ctx.style.createDecor({
    seed: 1203, center: [0, 0, 0], crowd: 90, views,
    foreground: (ctx.camera.camera?.aspect ?? 1.6) < 1 ? 0 : 3,
    avoid: [{ center: toGeneFrame([0, 0.5, -0.5]), radius: 6 }, { center: centers.c0.toArray(), radius: 12 }, { center: toW(v3(8, 14, -4.5)).toArray(), radius: 12 }],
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

    // objets cliquables : complexe (bases d'ARN : pré-ARNm), bout du gène, pré-ARNm (puis ARNm mature), splicéosomes
    const rnaKey = (k) => (id) => { const key = typeof k === 'function' ? k(id) : k; return /rnaBase[AGC]$|items\.preMrna$/.test(key) && b?.mature ? 'molecules.items.mrna' : /rnaBase[AGC]$/.test(key) ? 'molecules.items.preMrna' : key; };
    const cxRna = new Set(cx.rna.pickables.map(([o]) => o));
    for (const [o, k] of cx.pickables) ctx.picking.register(o, cxRna.has(o) && typeof k === 'function' ? (id) => (/rnaBase[AGC]$/.test(k(id)) ? 'molecules.items.preMrna' : k(id)) : k, typeof k === 'function' ? { roleKey: k } : undefined);
    for (const [o, k] of sc.end.pickables) ctx.picking.register(o, k);
    for (const a of sc.end.arms.arms) {
      if (a.linker) ctx.picking.register(a.linker, 'molecules.items.chromatin');
      if (a.beads) ctx.picking.register(a.beads, 'molecules.items.nucleosome');
    }
    for (const [o, k] of sc.rna.pickables) ctx.picking.register(o, rnaKey(k), typeof k === 'function' ? { roleKey: k } : undefined);
    for (const [o] of sc.down.pickables) ctx.picking.register(o, 'molecules.items.preMrna');
    for (const f of sc.sos) for (const [o, k] of f.pickables) ctx.picking.register(o, k);

    const { shots, views, reduced, centers } = buildShots(ctx, sc);
    const decor = pre?.decor ?? buildDecor(ctx, views, centers);
    pre = null;
    group.add(decor.group);
    b = { group, holder, cx, sc, decor, shots, views, reduced, centers, mature: false, seg: Object.fromEntries(sc.model.segments.map((g) => [g.id, g])) };
  },

  /** Construit à l'avance, une étape par image : complexe, bout du gène et ARN, puis décor. */
  prepare(ctx) {
    if (b) return true;
    pre ??= {};
    if (!pre.cx) { pre.cx = buildComplex(ctx.style); return false; }
    if (!pre.sc) { pre.sc = buildScene(ctx.style); const q = pre.cx.parts({ transcribed: TRANSCRIPT_SHOWN_NT }); pre.sc.capPoint = pre.cx.rnaBase(0, new THREE.Vector3(), q); return false; }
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
    b.mature = s >= SPLICE2[3];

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
    end.pol.group.position.set(14 * st.leave, 0, 0);

    const ms = mainState(st, sc.model, time, motion);
    const ds = downState(st, time, motion);
    // mis à jour même invisibles : l'état ne dépend que de l'instant (déterminisme d'un saut)
    rna.update(ms);
    down.update(ds);
    b.ms = ms; b.ds = ds;
    // liaison 3′-5′ entre le pré-ARNm et l'ARN en aval, rompue à la coupure
    sc.bridgeHolder.visible = st.swapped && ds.visible >= 1 && !st.cut;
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
  _c.lerp(W(rna.nucleotidePosition(seg.intron1.from - 2, ms, _d)), fade(s, S.intron1 + 1, S.intron2 + 1, 1));
  _c.lerp(W(rna.nucleotidePosition(seg.intron2.from - 2, ms, _d)), fade(s, S.intron2 + 0.4, S.cleavage + 1, 1));
  _c.lerp(W(rna.nucleotidePosition(rna.length - 1, ms, _d)), fade(s, S.cleavage + 0.4, S.mature + 1.5, 1));
  _c.lerp(W(rna.nucleotidePosition(mid, ms, _d)), smoothstep(S.mature + 1, S.mature + 3, s));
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
    const ke = fade(s, -1, GROW[0]);
    const e1 = GENE.segments[0];
    L(b.holder.localToWorld(b.cx.rnaBase(Math.round(e1.length * 0.7), _c, q)), tr(e1.key), { alpha: ke, dx: 46, dy: -44, expect: ON_RNA });
  }

  // fin de la transcription en accéléré : le pré-ARNm qui sort de la Pol II
  const kAll = fade(s, S.transcribe + 3, S.intron1 + 0.3);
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
  const kSig = fade(s, S.cleavage + 1.0, CUT_AT + 1.6);
  if (kSig > 0) L(R(off + 2.5, _a), MRNA.polyASignal.motif, { kind: 'tag', alpha: kSig, dx: -10, dy: 44, expect: ON_RNA });
  const kSite = fade(s, S.cleavage + 1.0, CUT_AT + 1.6);
  if (kSite > 0) L(R(rna.length - 1, _b), tr('chapters.processing.labels.cleavageSite'), { alpha: kSite, dx: 50, dy: -46, expect: ON_RNA });
  // Pol II : nommée dès le signal (elle est dans le plan), jusqu'à sa sortie du champ
  const kDown = fade(s, S.cleavage + 1.2, LEAVE[1] - 0.2);
  if (kDown > 0) L(b.sc.end.pol.group.localToWorld(_c.set(POL_TOP[0], POL_TOP[1], POL_TOP[2])), tr('molecules.items.rnaPolII.name'), { alpha: kDown, dx: 60, dy: -50, expect: 'rnaPolII' });
  const kTail = fade(s, TAIL[0] + 1, S.mature + 2.2);
  if (kTail > 0 && st.polyA > 4) L(baseWorld(rna, rna.length + Math.min(6, st.polyA - 1), _c), `${tr('data.molecule.polyATail')} · 3′`, { alpha: kTail, dx: 50, dy: -46, expect: 'key:molecules.items.polyA' });

  // fin : l'ARNm mature entier, coiffe 5′ et queue poly(A) 3′
  const kEnd = fade(s, S.mature + 2.6, DURATION + 1);
  if (kEnd > 0) {
    capOfMain(_a, ms);
    L(_a, tr('data.molecule.cap'), { alpha: kEnd, dx: -40, dy: -40, expect: 'cap' });
    L(R(Math.round(GENE.segments[0].length / 2), _b), tr('data.molecule.mrna'), { alpha: kEnd, dx: 40, dy: 46, expect: ON_RNA });
    L(R(seg.intron1.from - 2, _c), `${tr(GENE.segments[0].key)} | ${tr(GENE.segments[2].key)}`, { alpha: kEnd, dx: -40, dy: -50, expect: ON_RNA });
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
  const lo = K[0] - (detail ? 2 : 1.2);
  if (detail) {
    // reconnaissance des bornes (texte de l'étape) : GU au début, AG à la fin, l'intron nommé
    const kEnds = fade(s, K[0] - 0.1, K[1] + 0.4);
    if (kEnds > 0) {
      // GU et AG : chacune du côté opposé à l'autre (les deux bornes se rapprochent quand l'intron se replie)
      R(g.from - 0.5, _a); R(g.to - 1.5, _b);
      ov.label(_a, gene.donorRna.slice(0, 2), { kind: 'tag', alpha: kEnds, dx: 24, dy: -36, away: _b, expect: ON_RNA });
      ov.label(_b, gene.acceptorRna.slice(-2), { kind: 'tag', alpha: kEnds, dx: 24, dy: -36, away: _a, expect: ON_RNA });
      ov.label(R(Math.round((g.from + rna.branchPoint(id)) / 2), _c), tr(gene.key), { alpha: kEnds, dx: 40, dy: -50, expect: ON_RNA });
    }
    const kBr = fade(s, K[1] + 0.5, K[2] + 0.9);
    if (kBr > 0) ov.label(baseWorld(rna, rna.branchPoint(id), _a), tr('molecules.items.branchPoint.name'), { alpha: kBr, dx: 46, dy: 46, expect: 'key:molecules.items.branchPoint|baseA' });
  } else {
    const kI = fade(s, lo, K[2] + 0.9);
    if (kI > 0) ov.label(R(Math.round((g.from + rna.branchPoint(id)) / 2), _a), tr(gene.key), { alpha: kI, dx: 40, dy: 50, expect: ON_RNA });
  }
  // splicéosome : nommé de son arrivée au branchement (≥ 2,5 s)
  const kS = Math.min(kSos, fade(s, detail ? K[1] + 0.5 : lo + 0.6, detail ? K[2] + 1 : K[2] + 0.6));
  if (kS > 0) ov.label(b.sc.sos[detail ? 0 : 1].group.getWorldPosition(_d).add(_e.set(0, 0.8, 0)), tr('molecules.items.spliceosome.name'), { alpha: kS, dx: -50, dy: -48, expect: 'spliceosome' });
  // lasso : du branchement à son départ
  const kL = fade(s, K[2] + (detail ? 1.1 : -0.3), K[4] - (detail ? 1.4 : 0));
  if (kL > 0) ov.label(R(Math.round((g.from - 1 + rna.branchPoint(id)) / 2), _b), tr('data.molecule.lariat'), { alpha: kL, dx: 46, dy: 46, expect: ON_RNA });
  // jonction des exons, après la 2e transestérification
  const kJ = fade(s, K[3] - (detail ? 0.2 : 0.4), detail ? K[4] + 0.4 : K[4] + 1.2);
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
function capOfMain(out, ms) {
  const a = b.sc.rna.anchors(ms);
  return b.sc.rna.group.localToWorld(out.copy(a.cap));
}
