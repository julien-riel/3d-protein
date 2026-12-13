// Chapitre 2 — Maturation du pré-ARNm (noyau). Raccord sans voile avec la fin du chapitre 1 : le même transcrit
// naissant de 48 nt sort de la Pol II ; la coiffe 5′ apparaît à son extrémité 5′. Ellipse : la Pol II arrive au
// bout du gène, le pré-ARNm complet pend derrière elle (exons, deux introns). Le splicéosome retire l'intron 1
// (lasso, exons liés), puis l'intron 2 ; l'ARN est coupé après le signal AAUAAA, la Pol II s'en va, et une queue
// poly(A) est ajoutée à l'extrémité 3′. Fin : l'ARNm mature, coiffe en 5′ et queue en 3′, toujours dans le noyau.
// Séquences et positions : src/data (GENE, MRNA) ; docs/SCIENCE.md §1.2, §3 étape 2.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { precompileAll, layoutKey, runSteps } from './prepare-util.js';
import { easeInOut, smoothstep, trackPose } from '../core/math.js';
import { GENE, MRNA } from '../data/insulin.js';
import { fact } from '../data/facts.js';
import {
  createTranscriptionComplex, transcriptionComplexSteps, createRna, createSpliceosome, preMrnaModel, matureMrnaModel, splicingPhase, spliceShortening,
  prepareFactorGeometry, TRANSCRIPT_SHOWN_NT, SCENE_UNITS_PER_NM, BASE_ROLE,
} from '../molecules/index.js';
import { geneDrift, toGeneFrame, GENE_FRAME, GENE_UPSTREAM, GENE_DOWNSTREAM, GENE_RNA_TAIL, GENE_CUT, transcriptEndShot } from './gene-scene.js';
import {
  createGeneEnd, looseCoil, looseCenter, blendedPath, fogSafeDist, LOOSE, END_SHOT, INTRON_SCALE, DOWNSTREAM_NT, POLYA_SHOWN, RNA_SEED, PROCESSING_DURATION,
} from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';

const DURATION = PROCESSING_DURATION;
// Temps forts (secondes) ; `at` des beats = fraction de la durée
const S = { cap: 0, transcribe: 7.5, intron1: 14, intron2: 26.5, cleavage: 35.4, polyA: 42, mature: 46 };
const BEATS = Object.values(S);
const SPLICE_TIME = fact('splicingTime').range; // s, excision d'un intron (cellules humaines, gène rapporteur)
// épissage : instants où commencent approche, branchement, ligature, départ du lasso, et fin (phase 0 → 4) ;
// intron 1 en détail (gestes chimiques ralentis), intron 2 plus vite (même mécanisme)
const SPLICE1 = [16, 18.5, 21, 22.8, 25];
const SPLICE2 = [28, 29.3, 30.6, 31.8, 33.2];
// coupure : dans le plan large (site, ARN en aval, Pol II), arrivé 1 s avant (calme, DIRECTION-ARTISTIQUE §5.2)
const CUT_AT = S.cleavage + 4.0;
// l'ARN en aval se défait depuis son extrémité libre (coupée) : il recule vers la Pol II, loin de l'ARNm ; puis la
// Pol II s'éloigne vers l'aval (+x), dans le champ, et quitte l'ADN
const DEGRADE = [CUT_AT + 0.2, CUT_AT + 3.0];
const LEAVE = [CUT_AT + 1.6, S.polyA + 1.2];
const LEAVE_DIST = 7; // unités parcourues vers l'aval avant de quitter l'ADN
const TAIL = [S.polyA + 0.4, S.mature - 0.4]; // la queue poly(A) s'allonge
// la Pol II partie, l'ARNm mature se relâche en pelote lâche, pendant le mouvement de la caméra vers son plan (la
// queue finit de s'allonger) : à l'étape, jamais deux lacets étirés en parallèle dans le cadre (revue C2 passe 4)
const GATHER = [S.mature - 2.0, S.mature + 0.6];
// fin de la transcription en accéléré : le transcrit s'allonge à la Pol II jusqu'au bout du gène (pré-ARNm, puis
// ARN en aval du site de clivage) ; l'ADN du début du gène (bases connues) cède la place à celui du bout du gène
// (séquence absente de src/data) une fois la caméra reculée
const GROW = [S.transcribe + 0.6, S.transcribe + 4.6];
// plan du pré-ARNm achevé (Pol II, site poly(A), exon 3 et intron 2) : le mouvement part après le nom de la Pol II,
// nette jusque-là ; puis le plan de l'intron 1 continue le long du transcrit, jusqu'à la coiffe
const PRE_AT = S.transcribe + 1.9;
const PRE_U = [6, 21]; // début du premier lacet du chemin de sortie (unités depuis la Pol II)
// (cadrage : le lacet jusqu'à 18 unités seulement ; jusqu'à 21, le plan ne tenait pas sous la brume et le pré-ARNm
// restait collé au bord haut, sous l'en-tête ; revue D5 passe 4 suite)
const PRE_FIT_END = 18;
const PRE_FOCUS_U = 15; // point net du pré-ARNm : au-delà de l'ARN en aval (≈ 11 unités une fois le transcrit achevé)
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

// sujet nommé par chaque étape (rôles) : c'est lui qui doit être net, entier et hors interface (debug.frameCheck)
const SUBJECT = {
  cap: ['mrna', 'cap'], // (la coiffe est posée pendant l'étape, de 1,4 à 4,2 s : au début, le sujet est l'extrémité 5′)
  // (et la Pol II, que le texte de l'étape nomme deux fois : au début de l'étape, le pré-ARNm ne fait que sortir)
  transcribe: ['mrna', 'intron', 'cap', 'rnaPolII'],
  intron1: ['intron', 'mrna', 'spliceosome'],
  intron2: ['intron', 'mrna', 'spliceosome'],
  cleavage: ['mrna', 'rnaPolII'], // le site, puis la Pol II qui s'en va (texte de l'étape)
  polyA: ['mrna', 'baseA'],
  mature: ['mrna', 'cap'],
};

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
// départ du recul après la coupure (s) : le plan serré du clivage garde la coupure et l'écart qui s'ouvre (revue D5)
const POLYA_SHOT = CUT_AT + 0.8;
const TAIL_DIM = 0.7; // estompage de la chromatine floue pendant le plan de la queue poly(A)
// départ du mouvement vers l'ARNm entier avant l'étape (s)
const matureLead = (narrow) => (narrow ? 1.4 : 2.2);
// écran étroit : inclinaison de la direction d'un plan vers l'axe d'un sujet trop long (intron 1, course de la Pol II ;
// voir tilted). (≤ 0,74 : rotation ≤ 36° depuis la direction commune, faite dans le mouvement minimal de 2,2 s à 25 °/s de pointe ;
// au-delà, le mouvement s'allonge et arrive après le début de l'étape. À 0,7 le plan ne tient pas en entier sous
// la brume : GU reste à ≈ 36 px du bord droit, hors de la bande où son étiquette s'efface)
const NARROW_TILT = 0.7;
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));

let b = null;   // objets du chapitre (enter → exit)
let pre = null; // objets construits à l'avance par prepare() (repris par enter)

// complexe du chapitre 1 (mêmes options : raccord exact), avec la coiffe (posée ici)
const COMPLEX_OPTS = {
  upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM, maxTranscript: TRANSCRIPT_SHOWN_NT, cap: true, cutaway: GENE_CUT, finish: 'broad', rnaTail: GENE_RNA_TAIL,
};
function buildComplex(style) { return createTranscriptionComplex(style, COMPLEX_OPTS); }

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
  // un état par instant (même objet : l'ARN ne recalcule pas sa forme d'un point à l'autre du même instant)
  const memo = new Map();
  const at = (s) => { if (!memo.has(s)) memo.set(s, mainState(processingState(s), sc, 0, 0)); return memo.get(s); };
  const P = (i, s) => toW(rna.nucleotidePosition(i, at(s), new THREE.Vector3()));
  const junction = (id, s) => P(seg[id].from - 2, s).add(P(seg[id].to, s)).multiplyScalar(0.5);
  const lasso = (id, s) => { const g = seg[id]; return P(Math.round((g.from - 1 + rna.branchPoint(id)) / 2), s); };
  const key = (at, target, dir, dist) => ({ at, target: target.toArray(), dir: v3(...toGeneFrame(dir)).normalize().toArray(), dist });
  // directions données dans le repère du gène (rangées de l'ARN en diagonale à l'écran, comme l'ADN)
  const DIR = END_SHOT.dir;
  // chaque plan cadre l'enveloppe de ses sujets (points du monde, aux instants où ils comptent) dans la zone libre
  // de l'image (ctx.camera.fitShot) : rien sous le panneau ni sous la barre de lecture, quel que soit le format
  const dirW = v3(...toGeneFrame(DIR)).normalize();
  const fogMax = fogSafeDist(ctx, 'nucleus', 200);
  const fit = (at, pts, dist, distNarrow, dir = dirW, margin = 0.05) => {
    const k = ctx.camera.fitShot(pts, dir, { minDist: narrow ? distNarrow : dist, maxDist: fogMax, margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  // écran étroit : l'intron 1 étendu (≈ 2 largeurs d'image sous la brume) vu un peu en biais, la direction inclinée
  // vers son axe (raccourci) : ses deux bornes GU et AG dans l'image ; grand écran : direction commune
  const tilted = (from, to) => (narrow ? dirW.clone().addScaledVector(to.clone().sub(from).normalize(), NARROW_TILT).normalize() : dirW);
  const alongIntron = (id, x) => tilted(P(seg[id].from - 2, x), P(seg[id].to, x));
  // boule de rayon r autour d'un point (acteur massif : Pol II, splicéosome)
  const ball = (p, r) => [p, ...[[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]].map((o) => p.clone().add(v3(...o)))];
  // Pol II (centre de son corps) à l'instant x : elle s'écarte à la coupure, puis s'éloigne vers l'aval
  const polAt = (x) => toW(v3(1.2 * smoothstep(CUT_AT, CUT_AT + 0.5, x) + LEAVE_DIST * smoothstep(LEAVE[0], LEAVE[1], x), 0, 0).add(v3(...POL_TOP)));
  // un épissage : bornes GU et AG, point de branchement, lasso, jonction et splicéosome (sous la jonction, en retrait)
  const splice = (id, times) => times.flatMap((x) => {
    const g = seg[id], gu = P(g.from - 2, x), ag = P(g.to, x);
    const sos = gu.clone().add(ag).multiplyScalar(0.5).add(SOS_OFF);
    return [gu, ag, P(rna.branchPoint(id), x), lasso(id, x), ...ball(sos, 1.6)];
  });
  const site = (x) => P(rna.length - 1, x), signal = (x) => P(signalIndex(rna), x);
  // nucléotides répartis le long d'un intron (sa boucle), aux instants donnés
  const loop = (id, times) => times.flatMap((x) => Array.from({ length: 9 }, (_, k) => P(Math.round(seg[id].from + ((seg[id].to - seg[id].from) * k) / 8), x)));
  // plan moyen sur la sortie de la Pol II et le début des lacets (la brume du noyau interdit un plan d'ensemble
  // de l'ARN étiré : 1 nt ≈ 0,2 unité, ≈ 110 unités de long), puis l'ARNm mature entier, en pelote lâche
  const exitView = toW(v3(2.2, 0.2, -1.6));
  // la Pol II et le premier lacet du chemin de sortie (l'ARN y défile : pré-ARNm coloré, puis l'exon 3 et le site
  // poly(A) une fois le transcrit achevé ; l'ARN en aval ne couvre que les premières unités)
  const preB = [...ball(polAt(0), 1.5), ...Array.from({ length: 7 }, (_, k) => toW(sc.end.path.point(PRE_U[0] + ((PRE_FIT_END - PRE_U[0]) * k) / 6, new THREE.Vector3())))];
  const exitPts = [...ball(polAt(0), 2.2), ...Array.from({ length: 10 }, (_, k) => toW(sc.end.path.point(1 + k, new THREE.Vector3())))];
  const looseView = toW(sc.looseC.clone()); // = premier plan du chapitre 3
  const cap5 = toW(sc.capPoint.clone());
  // écran étroit : la coiffe (sujet de l'étape) au milieu de la zone libre, sous l'encadré d'échelle ; la Pol II
  // d'où sort l'ARN peut passer sous le panneau
  const capT = cap5.clone().lerp(v3(...toGeneFrame([-0.8, 2.5, -1.0])), narrow ? 0.35 : 0.25);
  const shots = [
    { at: S.cap, ...transcriptEndShot(ctx) }, // = fin du chapitre 1
    // (écran étroit : départ immédiat, la coiffe naît sous l'encadré d'échelle dans le plan de fin du chapitre 1)
    key(S.cap + (narrow ? 0.1 : 0.6), capT, [0.2, 0.42, 1], narrow ? 12.5 : 7.8),
    // une clé marque le début d'un mouvement (≥ 2,2 s) : chaque plan arrive avant le texte de son étape
    // fin de la transcription : la Pol II et la sortie de l'ARN (point net fixe sur ce chemin)
    fit(S.transcribe - 1.4, exitPts, 13.5, 19),
    // le pré-ARNm : la Pol II et le premier lacet (le transcrit entier, en lacets sur ≈ 39 × 27 unités, ne tient pas
    // sous la brume du noyau : le plan suivant continue le long de l'ARN, par l'intron 2, jusqu'à l'intron 1)
    fit(PRE_AT, preB, 14, 19),
    // intron 1 entier, ses bornes et son splicéosome, avant l'épissage : mouvement achevé 1,2 s avant l'étape (son
    // sujet cadré et net dès le changement de texte ; écran étroit : le pré-ARNm sort aussi par le haut à la fin du
    // plan précédent)
    // (écran étroit : et un point de l'exon 1 en amont de GU, qui décale le cadre vers GU, au bord droit)
    fit(S.intron1 - 3.4, [...splice('intron1', [SPLICE1[0], SPLICE1[1]]), ...(narrow ? [P(seg.intron1.from - 12, SPLICE1[0])] : [])], 10, 14, alongIntron('intron1', SPLICE1[0])),
    // épissage de l'intron 1 jusqu'au départ du lasso : la jonction reste cadrée jusqu'au début de l'étape suivante
    fit(SPLICE1[1], splice('intron1', [SPLICE1[1], SPLICE1[2], SPLICE1[3], SPLICE1[4]]), 9.6, 13.6),
    // l'intron 2, directement (pas de plan de recul sans sujet) : le mouvement part 1,5 s avant l'étape (sujet cadré
    // au changement de texte), une fois le lasso de l'intron 1 parti
    // (l'intron 2 étendu, au début de l'approche, ne tient qu'en plan large, où le brouillard éteint le splicéosome :
    // le plan suit le splicéosome et la jonction, du branchement au départ du lasso)
    // (et la boucle de l'intron entière, au branchement et à la ligature : rien sous la barre de lecture)
    // (écran étroit : la boucle au branchement et à la ligature seulement ; étendue, elle ne tient pas)
    // (écran étroit : départ 2,4 s avant, le trajet traverse un champ vide : arrivé avant le changement de texte)
    fit(S.intron2 - (narrow ? 2.4 : 1.5), [...splice('intron2', [SPLICE2[1], SPLICE2[2], SPLICE2[3]]), ...loop('intron2', narrow ? [SPLICE2[1], SPLICE2[2]] : [SPLICE2[0], SPLICE2[1], SPLICE2[2]])], 12, 15),
    // puis, la boucle repliée (au branchement), recadrage lent sur le splicéosome et le lasso : la boucle étendue de
    // l'approche, gardée dans le cadre, les laissait dans le coin haut droit (revue D5)
    ...(narrow ? [] : [fit(SPLICE2[1] - 0.2, [...splice('intron2', [SPLICE2[1], SPLICE2[2], SPLICE2[3]]), ...loop('intron2', [SPLICE2[1], SPLICE2[2]])], 13, 15)]),
    // clivage : plan serré du site : le signal AAUAAA et le site de clivage (≥ 35 % de la hauteur libre), arrivé à
    // l'étape, tenu jusqu'après la coupure : l'écart net qui s'ouvre entre l'extrémité 3′ et l'ARN en aval (avant : recul
    // avant la coupure, coupure d'un fil de 1 px dans le plan large ; revue D5) ; puis recul sur la queue poly(A)
    fit(S.cleavage - 2.2, [site(S.cleavage + 1), signal(S.cleavage + 1), ...ball(site(S.cleavage + 1), 0.8), ...ball(signal(S.cleavage + 1), 0.8)], 6, 8),
    // queue poly(A) entière (jusqu'à son extrémité 3′) et signal, avec la Pol II partie (entière dans le cadre
    // jusqu'à la fin de sa course) ; l'extrémité 3′ reste en place : le site de clivage recule à mesure que la
    // queue s'allonge ; écran étroit : la queue seule, du site au début de l'étape à sa position finale)
    // (grand écran : marge plus large et le début de la queue en boule : elle restait collée au bord haut ; revue D5
    // passe 2 ; boule de 3 autour du site : la jonction queue / ARNm restait sous l'en-tête droit ; passe 4 suite)
    fit(POLYA_SHOT, [site(S.polyA), site(S.mature), ...(narrow ? [P(rna.length + POLYA_SHOWN - 1, S.mature), ...ball(site(S.mature), 1.5)] : [...ball(polAt(LEAVE[1]), 1.6), P(rna.length + POLYA_SHOWN - 1, S.mature), signal(S.mature), ...ball(site(S.mature), 3)])], 11, 14, dirW, narrow ? 0.05 : 0.1),
    // l'ARNm mature entier (coiffe et queue dans le champ) = premier plan du chapitre 3 ; arrivé au début de l'étape
    // (écran étroit : départ 1,4 s avant l'étape ; plus tôt, la queue passe sous le panneau pendant sa propre étape)
    key(S.mature - matureLead(narrow), narrow ? looseView.clone().add(v3(...LOOSE.aimNarrow)) : looseView, narrow ? LOOSE.dirNarrow : LOOSE.dir, narrow ? LOOSE.distNarrow : LOOSE.dist),
  ];
  // plan fixe de chaque étape (mouvement réduit)
  // (grand écran : un plan de plus pour l'intron 2, le recadrage sur le splicéosome)
  const reduced = narrow ? [1, 3, 5, 6, 7, 8, 9] : [1, 3, 5, 7, 8, 9, 10];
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
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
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

    const cx = pre?.cx ?? (pre?.cxSteps ? runSteps(pre.cxSteps) : buildComplex(style));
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

    // plans calculés dans prepare si la mise en page n'a pas changé (entrée du chapitre en une image courte)
    const { shots, views, reduced, centers } = pre?.shots?.key === layoutKey(ctx) ? pre.shots.r : buildShots(ctx, sc);
    const decor = pre?.decor ?? buildDecor(ctx, views, centers);
    pre = null;
    group.add(decor.group);
    b = { group, holder, cx, sc, decor, shots, views, reduced, centers, fixed: [], mature: false, seg: Object.fromEntries(sc.model.segments.map((g) => [g.id, g])) };
  },

  /** Construit à l'avance, une étape par image : splicéosome (par tranches), complexe, bout du gène, ARN, décor. */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!prepareFactorGeometry('spliceosome', budget)) return false;
    pre ??= {};
    if (!pre.cx) {
      pre.cxSteps ??= transcriptionComplexSteps(ctx.style, COMPLEX_OPTS);
      const r = pre.cxSteps.next();
      if (r.done) pre.cx = r.value;
      return false;
    }
    if (!pre.end) { pre.end = createGeneEnd(ctx.style); return false; }
    if (!pre.sc) { pre.sc = buildScene(ctx.style, pre.end); const q = pre.cx.parts({ transcribed: TRANSCRIPT_SHOWN_NT }); pre.sc.capPoint = pre.cx.rnaBase(0, new THREE.Vector3(), q); return false; }
    if (!pre.shots) { pre.shots = { key: layoutKey(ctx), r: buildShots(ctx, pre.sc) }; return false; }
    if (!pre.decor) { pre.decor = buildDecor(ctx, pre.shots.r.views, pre.shots.r.centers); return false; }
    // shaders compilés en parallèle avant l'entrée (première image du chapitre à 51 ms sinon ; revue D4)
    if (!pre.compiled && ctx.precompile) { pre.compiled = precompileAll(ctx, [pre.cx, pre.decor, ...Object.values(pre.sc)]); return false; }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    Object.assign(b, buildShots(ctx, b.sc), { fixed: [] });
  },

  /** Mouvement réduit : coupes internes des étapes (secondes du chapitre), fondues par l'application. */
  reducedCuts() { return b ? cutsOf(b.fixed) : []; },
  /** Débogage : plans du chapitre ([instant, cadrage tenu (fitShot), distance]). */
  shotFits() { return b ? b.shots.map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },
  /** Débogage : plans fixes calculés ({ from, fits, dist } par étape). */
  reducedShots() { return b ? b.fixed.map((l) => l?.map((p) => ({ from: p.from, fits: p.shot.fits, dist: +p.shot.dist.toFixed(1) }))) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    // caméra : piste de plans ; en mouvement réduit, le plan fixe de l'étape (cadre le sujet sur toute l'étape)
    if (ctx.reducedMotion) {
      const i = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
      b.fixed[i] ??= fitBeatShots(ctx, {
        owners: [b.group], s0: BEATS[i] + 0.1, s1: (BEATS[i + 1] ?? DURATION) - 0.1, key: b.shots[b.reduced[i]], maxDist: fogSafeDist(ctx, 'nucleus', 200),
        pose: (x) => { const r = pose(x, frame, ctx); return focusPoint(x, r.st, r.ms, ctx, new THREE.Vector3()); },
      });
    }
    const { st, ms } = pose(s, frame, ctx);
    b.s = s; // instant courant, relu par « Dans la scène » (nom des objets : fonction de l'instant seul)
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[Math.max(0, BEATS.filter((x) => s >= x).length - 1)], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else ctx.camera.follow(b.shots, s);
    ctx.camera.setFocus(focusPoint(s, st, ms, ctx, _f));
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

/** Pose la scène à l'instant s (fonction pure de s) ; renvoie l'état et celui de l'ARN principal. */
function pose(s, frame, ctx) {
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
  // plan de la queue poly(A) : la chromatine et l'ADN, flous au premier plan, s'estompent (rampe du mouvement de
  // caméra, aller et retour) ; le sujet reste la queue (revue D5 passe 4 suite)
  const narrowNow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const kTail = smoothstep(POLYA_SHOT, POLYA_SHOT + 2.2, s) * (1 - smoothstep(S.mature - matureLead(narrowNow), S.mature - matureLead(narrowNow) + 2.2, s));
  end.arms.group.userData.fade = end.dna.group.userData.fade = 1 - TAIL_DIM * kTail;
  // (appliqué à chaque image, présence du raccord comprise : l'état reste une fonction de l'instant)
  for (const g of [end.arms.group, end.dna.group]) ctx.style.setPresence(g, frame.presence ?? 1);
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
  return { st, ms };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _y = new THREE.Vector3(0, 1, 0), _f = new THREE.Vector3();
const PRE_PTS_N = 37, PRE_POOL = Array.from({ length: PRE_PTS_N }, () => new THREE.Vector3()), PRE_PTS = [];
const MID_PTS = Array.from({ length: 10 }, () => new THREE.Vector3());
const INTRON_PTS = Array.from({ length: 24 }, () => new THREE.Vector3()); // (serrés : l'ancre glisse de l'un à l'autre)
// « Dans la scène » : ADN (brins, bases, paires inconnues) → gène INS ; bases d'ARN → pré-ARNm, puis ARNm mature ;
// nucléosomes → chromatine
function chipKey(key) {
  if (typeof key !== 'string') return key;
  if (/items\.(templateStrand|codingStrand|dna|unknownBase|base[ACGT])$/.test(key)) return 'molecules.items.insGene';
  if (/rnaBase[ACGU]$|items\.preMrna$/.test(key)) return b?.mature ? 'molecules.items.mrna' : 'molecules.items.preMrna';
  // point de branchement : une base du pré-ARNm tant que le texte n'en parle pas (étape de l'intron 1)
  if (/items\.branchPoint$/.test(key) && (b?.s ?? 0) < S.intron1) return 'molecules.items.preMrna';
  if (/items\.nucleosome$/.test(key)) return 'molecules.items.chromatin';
  return key;
}
const INV_G = GENE_FRAME.clone().invert();
const POL_TOP = [-0.6, -0.5, 0.9]; // point dans le corps de la Pol II (repère de la Pol II) : le rayon touche sa surface
const SOS_OFF = new THREE.Vector3(0, -0.5, -2.0); // repère du monde : sous la jonction, en retrait
// point du repère du bout du gène → scène
const W = (v) => b.sc.end.body.localToWorld(v);

// mise au point : 5′ (coiffe), puis l'ARN entier, la jonction de l'intron étudié, le site de clivage, l'ARN entier
function focusPoint(s, st, ms, ctx, out) {
  const { rna } = b.sc;
  const seg = b.seg;
  const q = b.cx.parts(cxState(st.cap));
  b.holder.localToWorld(b.cx.rnaBase(0, _c, q));
  // la mise au point glisse avec la caméra, sur la même rampe (démarrée 0,2 s avant elle) : le point net reste
  // dans l'image pendant tout le mouvement, et un sujet net à tout instant (le sujet suivant est hors champ au départ)
  // mouvement réduit (plans fixes par étape) : une rampe qui enjambe un changement d'étape bascule à ce changement,
  // sous le voile de la coupe (sinon le point net traverse l'étape suivante et la coupe en plans fixes successifs)
  const up = (a, snap = true) => {
    if (ctx.reducedMotion && snap) { const g = BEATS.find((x) => x >= a && x <= a + 3.8); if (g !== undefined) return s >= g ? 1 : 0; }
    return smoothstep(a, a + 2.2, s); // rampe d'un mouvement de caméra (CAMERA_MIN_MOVE)
  };
  // fin de la transcription : la Pol II (nommée, nette), puis un point fixe du chemin de sortie au milieu du
  // pré-ARNm cadré (l'ARN y défile, net), pas un nucléotide qui file
  _c.lerp(b.sc.end.pol.group.localToWorld(_d.set(POL_TOP[0], POL_TOP[1], POL_TOP[2])), up(S.transcribe - 1.6));
  // (mouvement réduit : le pré-ARNm dès le début de l'étape, un seul plan fixe pour la Pol II et le pré-ARNm ; le
  // point net suit le bout de l'ARN qui sort, jusqu'au milieu du pré-ARNm cadré)
  const uF = ctx.reducedMotion ? 3 + (PRE_FOCUS_U - 3) * smoothstep(S.transcribe, GROW[0] + 1.2, s) : PRE_FOCUS_U;
  _c.lerp(W(b.sc.end.path.point(uF, _d)), up(ctx.reducedMotion ? S.transcribe - 1.6 : PRE_AT - 0.2));
  // épissage : à mi-profondeur entre la jonction et son splicéosome (en retrait de 2 unités) : les deux nets
  _c.lerp(spliceFocus(0, ms, _d), up(S.intron1 - 3.6));
  // (intron 2 : la jonction n'entre dans le plan qu'au branchement ; jusque-là, le point net reste à la cible de la
  // caméra, voir plus bas)
  const j2 = smoothstep(SPLICE2[1] - 0.2, SPLICE2[1] + 0.5, s);
  // (0,2 s avant le plan de l'intron 2, parti plus tôt sur écran étroit)
  const i2 = S.intron2 - ((ctx.camera.camera?.aspect ?? 1.6) < 1 ? 2.6 : 1.7);
  _c.lerp(spliceFocus(1, ms, _d), up(i2));
  _c.lerp(W(rna.nucleotidePosition(rna.length - 1, ms, _d)), up(S.cleavage - 2.4));
  // après la coupure : l'extrémité 3′ reste nette (plan serré, puis plan de la queue poly(A))
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  // (dès le mouvement vers le plan de l'ARNm entier, qui commence 2,2 s avant l'étape : l'extrémité 3′ en sort)
  // (sur la rampe de la caméra : le point net reste dans l'image)
  // (écran étroit : plan de la queue seule ; le site de clivage, poussé par la queue qui s'allonge, sort du champ :
  // point net sur l'extrémité 3′ de la queue, cadrée et nommée)
  if (narrow) _c.lerp(W(rna.nucleotidePosition(rna.length + Math.max(0, st.polyA - 1), ms, _d)), up(POLYA_SHOT));
  _c.lerp(W(_d.copy(b.sc.looseC)), up(S.mature - matureLead(narrow)));
  // au milieu d'un mouvement vers un sujet hors champ (épissages, clivage), le point net passe par la cible de la
  // caméra (au centre du cadre, dans le plan de l'ARN) : il ne sort jamais de l'image
  if (!ctx.reducedMotion) {
    // (intron 2 : tenu à la cible de l'arrivée du mouvement jusqu'au branchement, voir j2)
    const u2 = up(i2);
    let w = (u2 < 0.5 ? 4 * u2 * (1 - u2) : 1) * (1 - j2);
    for (const a of [S.intron1 - 3.6, S.cleavage - 2.4]) { const u = up(a); w = Math.max(w, 4 * u * (1 - u)); }
    if (w > 0) _c.lerp(_d.fromArray(trackPose(b.shots, s).target), w);
  }
  return out.copy(_c);
}

/** Point net d'un épissage (0 : intron 1, 1 : intron 2) : entre la jonction (fin de l'exon amont) et le splicéosome. */
function spliceFocus(i, ms, out) {
  const g = b.seg[i === 0 ? 'intron1' : 'intron2'];
  W(b.sc.rna.nucleotidePosition(g.from - 2, ms, out));
  return out.addScaledVector(SOS_OFF, 0.5);
}

// ── Étiquettes ────────────────────────────────────────────────────────────────────────────────────
// Au plus 3 à la fois (DIRECTION-ARTISTIQUE §7.5) ; chaque terme du texte de l'étape reste ≥ 2,5 s.
const ON_RNA = 'key:molecules.items.preMrna|key:molecules.items.mrna|key:molecules.items.intron|key:molecules.items.rnaBaseU|key:molecules.items.rnaBaseA|key:molecules.items.rnaBaseG|key:molecules.items.rnaBaseC|key:molecules.items.branchPoint';
function labels(s, st, ms, ctx) {
  const ov = ctx.overlay;
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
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
    // (même décalage qu'à la fin du chapitre 1, à l'opposé du 2e nucléotide : la marque ne saute pas au raccord)
    L(_a, '5′', { kind: 'end', color: P.mrna, alpha: k5 * (1 - smoothstep(1.6, 2.2, s)), dx: -24, dy: -22, away: b.holder.localToWorld(b.cx.rnaBase(2, _f, q)), expect: `${BASE_ROLE[b.cx.model.sequence[0]]}|mrna` });
    const kc = fade(s, 2.0, GROW[0]);
    if (kc > 0) {
      capWorld(_b, q);
      L(_b, tr('data.molecule.cap'), { alpha: kc, dx: -60, dy: 46, expect: 'cap' });
    }
  }

  // fin de la transcription en accéléré : la Pol II, nommée tant qu'elle est nette (point focal), puis le pré-ARNm
  const kPol = fade(s, S.transcribe - 0.6, PRE_AT + 0.9);
  if (kPol > 0) L(b.sc.end.pol.group.localToWorld(_b.set(POL_TOP[0], POL_TOP[1], POL_TOP[2])), tr('molecules.items.rnaPolII.name'), { alpha: kPol, dx: -50, dy: -40, expect: 'rnaPolII' });
  // (jusqu'au milieu du mouvement vers l'intron 1 : ensuite, l'ARN du lacet passe sous l'encadré d'échelle ou hors champ)
  // (écran étroit : 0,9 s plus tôt, et jusqu'au départ du mouvement vers l'intron 1, où le lacet sort du champ)
  const kAll = narrow ? fade(s, S.transcribe - 0.05, S.intron1 - 3.25) : fade(s, S.transcribe + 0.9, S.intron1 - 2.2);
  if (kAll > 0) {
    // l'étiquette se pose sur celui des points qui est dans le champ, jamais sur l'ARN en aval, près de la Pol II
    PRE_PTS.length = 0;
    // nucléotides dessinés du pré-ARNm, à 25 du dernier transcrit (hors de la Pol II) vers l'amont, tous les 5, puis
    // tous les 60 (écran étroit : le lacet proche peut sortir du cadre) ; un point du chemin manque le fil (agitation)
    // (abscisses fractionnaires, fixes par rapport au dernier nucléotide transcrit : les points glissent le long de
    // l'ARN qui sort au lieu de sauter d'un nucléotide à chaque ajout ; revue D4, sauts d'étiquettes)
    const last = Math.min(st.grown, rna.length) - 1;
    for (let k = 0; k < PRE_PTS_N; k++) {
      const x = Math.max(0, last - 25 - (k < 28 ? 5 * k : 135 + 60 * (k - 27))), i0 = Math.floor(x);
      PRE_PTS.push(R(i0, PRE_POOL[k]).lerp(R(Math.min(i0 + 1, rna.length - 1), _e), x - i0));
    }
    ov.labelAmong(PRE_PTS, tr('data.molecule.preMrna'), { blend: true, order: true, alpha: kAll, dx: 40, dy: 50, prefer: narrow ? [-0.1, 0.2] : [0.45, 0.25], maxDepth: 45, expect: ON_RNA });
  }

  splicingLabels(s, st, ms, ctx, 'intron1', SPLICE1, st.sos1, GENE.segments[0].key, GENE.segments[2].key, true);
  splicingLabels(s, st, ms, ctx, 'intron2', SPLICE2, st.sos2, GENE.segments[2].key, GENE.segments[4].key, false);

  // clivage : signal AAUAAA (6 nt, mis en valeur), site de clivage ; puis extrémité 3′ et queue poly(A)
  const off = signalIndex(rna);
  // (le signal cède sa place à la Pol II peu après la coupure : jamais plus de 3 étiquettes)
  // (écran étroit : dès l'arrivée du plan serré, il sort du champ au recul)
  const kSig = fade(s, S.cleavage + (narrow ? -0.7 : 0.2), CUT_AT + 1.0); // ≥ 2,5 s lisibles (opacité ≥ 0,5)
  if (kSig > 0) L(R(off + 2.5, _a), MRNA.polyASignal.motif, { kind: 'tag', alpha: kSig, dx: -10, dy: 44, expect: ON_RNA });
  const kSite = fade(s, S.cleavage + (narrow ? 0 : 0.6), CUT_AT + 1.6);
  if (kSite > 0) L(R(rna.length - 1, _b), tr('chapters.processing.labels.cleavageSite'), { alpha: kSite, dx: 50, dy: -46, expect: ON_RNA });
  // (Pol II : plus nommée au clivage : le plan serré tenu jusqu'après la coupure ne la montre plus, et le recul vers
  // la queue ne la garde que 1,3 s ; elle est nommée au début du chapitre et à la fin de la transcription)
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
    ov.labelAmong(MID_PTS, tr('data.molecule.mrna'), { blend: true, order: !narrow, alpha: kEnd, dx: 46, dy: -44, prefer: [0.45, 0.3], maxDepth: 45, expect: ON_RNA });
  }

  // facteurs de temps
  if (s >= GROW[0] - 0.4 && s < S.intron1 - 0.2) ov.note(tr('ui.chapter.ellipsis'));
  // épissage : durée réelle d'une excision d'intron (fait splicingTime)
  else if (s >= S.intron1 && s < S.cleavage) ov.note(tr('ui.chapter.acceleratedSplicing', { min: ctx.formatNumber(SPLICE_TIME[0]), max: ctx.formatNumber(SPLICE_TIME[1]) }));
  // (ellipse déclarée : pas d'ordre de grandeur sourcé de la durée de la coupure et de la polyadénylation)
  else if (s >= S.cleavage && s < S.mature + 3) ov.note(tr('ui.chapter.acceleratedEnd'));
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
    // (jusqu'à l'arrivée du point de branchement : jamais plus de 3 étiquettes)
    const kEnds = fade(s, S.intron1 - 1.0, K[1] - 1.3); // (dès l'arrivée du plan, 0,75 s avant l'étape)
    if (kEnds > 0) {
      // GU et AG : chacune du côté opposé à l'autre (les deux bornes se rapprochent quand l'intron se replie)
      R(g.from - 0.5, _a); R(g.to - 1.5, _b);
      ov.label(_a, gene.donorRna.slice(0, 2), { kind: 'tag', alpha: kEnds, dx: 24, dy: -36, away: _b, expect: ON_RNA });
      ov.label(_b, gene.acceptorRna.slice(-2), { kind: 'tag', alpha: kEnds, dx: 24, dy: -36, away: _a, expect: ON_RNA });
      ov.label(R(Math.round((g.from + rna.branchPoint(id)) / 2), _c), tr(gene.key), { alpha: kEnds, dx: 40, dy: -50, expect: ON_RNA });
    }
    // jusqu'à l'approche de la liaison 2′–5′ (ensuite, l'extrémité 5′ de l'intron se pose sur le A et le masque)
    const kBr = fade(s, K[1] - 0.9, K[2] - 0.4);
    if (kBr > 0) ov.label(beadTip(rna, rna.branchPoint(id), ms, _a), tr('molecules.items.branchPoint.name'), { alpha: kBr, dx: 46, dy: 46, expect: 'key:molecules.items.branchPoint|baseA' });
  } else {
    const kI = fade(s, lo, K[1] + 1.2); // puis « Lasso », un peu avant (≥ 2,5 s lisibles chacune)
    // sur celui des nucléotides de l'intron qui est dans le champ, hors interface
    if (kI > 0) {
      for (let k = 0; k < INTRON_PTS.length; k++) R(Math.round(g.from + ((g.to - g.from) * (k + 0.5)) / INTRON_PTS.length), INTRON_PTS[k]);
      // (écran étroit : point visé vers le milieu et pastille au-dessus : ni le bord droit ni le panneau)
      const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
      ov.labelAmong(INTRON_PTS, tr(gene.key), { blend: true, order: true, alpha: kI, dx: 40, dy: narrow ? -50 : 50, prefer: narrow ? [-0.1, 0.25] : [0.35, -0.1], maxDepth: 45, expect: ON_RNA });
    }
  }
  // splicéosome : nommé dès qu'il est posé sur l'intron (intron 1 : relais des bornes, sans trou d'étiquettes),
  // jusqu'après le branchement (≥ 2,5 s)
  // (intron 2 : tenu ≥ 4 s, revue D5 passe 3 ; avant K[2] + 0,6, 2,9 s)
  const kS = Math.min(kSos, fade(s, detail ? K[0] + 1.0 : lo + 1.3, detail ? K[2] + 1 : K[2] + 1.8));
  if (kS > 0) ov.label(b.sc.sos[detail ? 0 : 1].group.getWorldPosition(_d).add(_e.set(0, 0.8, 0)), tr('molecules.items.spliceosome.name'), { alpha: kS, dx: -50, dy: -48, expect: 'spliceosome' });
  // lasso : du branchement à son départ
  const kL = fade(s, detail ? K[2] + 0.5 : K[1] + 0.1, K[4] + (detail ? -0.4 : 0.3));
  // (écran étroit : pastille au-dessus, le lasso qui part descend vers le panneau)
  const up = (ctx.camera.camera?.aspect ?? 1.6) < 1 ? -1 : 1;
  if (kL > 0) ov.label(R(Math.round((g.from - 1 + rna.branchPoint(id)) / 2), _b), tr('data.molecule.lariat'), { alpha: kL, dx: 46, dy: 46 * up, expect: ON_RNA });
  // jonction des exons, après la 2e transestérification
  // (écran étroit, intron 1 : 0,5 s plus tôt ; le plan de l'intron 2 y part 0,9 s plus tôt)
  const narrowJ = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const kJ = fade(s, K[3] - (detail ? (narrowJ ? 0.9 : 0.4) : 0.6), K[4] + (detail ? 0.6 : 2.0));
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
