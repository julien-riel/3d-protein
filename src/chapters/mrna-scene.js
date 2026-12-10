// Mise en place commune aux chapitres 2 et 3 : la fin du gène INS (ADN sans séquence connue, paires N), la Pol II
// qui l'a transcrit, le chemin du pré-ARNm qui sort de la polymérase et se replie en lacets au-dessus d'elle, et
// l'état de l'ARN mature (coiffe, exons liés, queue poly(A)) qui termine le chapitre 2 et ouvre le chapitre 3 :
// raccord sans voile. Repère : celui de la Pol II (support du gène, GENE_FRAME). docs/SCIENCE.md §3 étapes 2–3.
import * as THREE from 'three';
import {
  createDna, createPolII, dnaStateFor, transcriptPath, polIILayout, TRANSCRIPTION_PATH, TRANSCRIPT_SHOWN_NT, CLEAVAGE_DOWNSTREAM_NT, Path,
} from '../molecules/index.js';
import { bodyDrift } from '../molecules/util.js';
import { createRng } from '../core/rng.js';
import { PLACES } from '../style/palette.js';
import { GENE_UPSTREAM, GENE_DOWNSTREAM, GENE_RNA_TAIL, GENE_CUT, createGeneArms } from './gene-scene.js';

/** Introns raccourcis à l'écran (intron 1 : 40 nt, intron 2 : 63 nt dessinés ; SCALE_CHEATS intronsShortened). */
export const INTRON_SCALE = 0.08;
/** Nucléotides d'ARN dessinés en aval du site de clivage (raccourci : SCALE_CHEATS cleavageStylized). */
export const DOWNSTREAM_NT = CLEAVAGE_DOWNSTREAM_NT;
/** A de la queue poly(A) dessinés (SCALE_CHEATS polyAShortened). */
export const POLYA_SHOWN = 40;
/** Graine de l'ARN (agitation, relief) : la même aux chapitres 2 et 3, pour un raccord exact. */
export const RNA_SEED = 211;
/** Durée du chapitre 2 : horloge de l'agitation reprise par le chapitre 3 (même image au raccord). */
export const PROCESSING_DURATION = 51;
/**
 * Plan de fin du chapitre 2 = premier plan du chapitre 3 : extrémité 5′ de l'ARNm mature (coiffe) et début de
 * l'exon 2 (exonOffset nt après la jonction exon 1 | exon 2). Direction dans le repère du gène.
 */
export const END_SHOT = Object.freeze({ dir: [0.16, 0.34, 1], dist: 15, distNarrow: 20, exonOffset: 2 });

/**
 * Distance de plan sûre dans le brouillard : le guide recule déjà d'un facteur 0,75/aspect sur écran étroit ; au-delà
 * d'une certaine distance, le brouillard du lieu couvre le sujet net presque entièrement (il n'est plus compensé :
 * image presque noire). Renvoie `dist` borné pour que le sujet (à `depth` unités derrière la cible au plus) reste
 * sous 95 % de brouillard une fois le recul appliqué.
 */
export function fogSafeDist(ctx, place, dist, depth = 3) {
  const fit = Math.max(1, 0.75 / Math.max(0.2, ctx.camera.camera?.aspect ?? 1.6));
  const max = Math.sqrt(-Math.log(0.05)) / PLACES[place].density; // 1 − exp(−(ρd)²) = 0,95
  return Math.min(dist, (max - depth) / fit);
}

/**
 * Marche persistante confinée (fonction pure de la graine) : N pas de `step`, tirée de la tête (y = 0, extrémité 5′)
 * vers la queue (y = −length), dans un fuseau de rayon variable et irrégulier. Points dans le repère du fuseau
 * (y : axe, vers la tête ; x, z : écart latéral). Sert à la pelote lâche de l'ARNm (fin du chapitre 2) et au
 * bâtonnet de la mRNP (chapitre 3).
 */
export function confinedWalk(N, step, seed, { length, radius, push = 1.05, pull = 0.45 }) {
  const R = createRng(seed);
  const pts = [];
  const p = new THREE.Vector3(), d = new THREE.Vector3(0.3, -1, 0.2).normalize(), r = new THREE.Vector3();
  for (let k = 0; k < N; k++) {
    pts.push(p.clone());
    // rayon permis : étroit à la tête, plein au milieu, arrondi à la queue ; irrégulier
    const u = k / (N - 1);
    const rmax = radius * (0.25 + 0.75 * Math.min(1, k / 45)) * (0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.85) / 0.15)))) * (0.85 + 0.25 * Math.sin(u * 17 + 1.3));
    r.set(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1));
    d.addScaledVector(r, push);
    // avance le long de l'axe vers la position visée (pas irrégulier : aller-retour local permis)
    const yT = -length * u;
    d.y += pull * Math.max(-1, Math.min(1, (yT - p.y) / 0.5));
    const rr = Math.hypot(p.x, p.z);
    if (rr > rmax * 0.55) { const k2 = 1.6 * (rr / rmax) ** 2; d.x -= (p.x / rr) * k2; d.z -= (p.z / rr) * k2; }
    d.normalize();
    p.addScaledVector(d, step);
  }
  return pts;
}

/**
 * ARNm mature relâché (fin du chapitre 2, ouverture du chapitre 3) : une fois la Pol II partie, l'ARNm quitte ses
 * lacets étirés pour une pelote lâche et allongée, entière dans le champ (coiffe 5′ en haut à droite, queue
 * poly(A) près de la sortie de la Pol II). Repère de la Pol II ; dir/dist (dirNarrow/distNarrow, aimNarrow) : plan qui la montre entière.
 */
export const LOOSE = Object.freeze({ length: 9.5, radius: 3, seed: 1241, axis: [0.85, 0.5, 0.1], lift: [0, 1.5, 0], dir: [0.16, 0.3, 1], dist: 23,
  // écran étroit : vue plus en enfilade le long de la pelote (sa longueur projetée tient dans la hauteur libre)
  dirNarrow: [0.75, 0.55, 0.9], distNarrow: 20,
  // écran étroit : visée relevée (repère de la scène) ; la pelote descend dans la zone libre, la coiffe sous
  // l'encadré de l'échelle (revue C2 passe 4)
  aimNarrow: [0, 1.2, 0] });

/** Points (repère de la Pol II) de la pelote lâche, de l'extrémité 5′ (0) au bout de la queue (N − 1). */
export function looseCoil(path, N, sp) {
  const w = confinedWalk(N, sp, LOOSE.seed, { length: LOOSE.length, radius: LOOSE.radius, push: 1.2, pull: 0.3 });
  const a = new THREE.Vector3(...LOOSE.axis).normalize(); // vers la tête
  const bx = new THREE.Vector3(0, 0, 1).cross(a).normalize(), bz = new THREE.Vector3().crossVectors(a, bx);
  // queue près de la sortie de la Pol II (là où finit le pré-ARNm coupé), tête vers le haut et la droite
  const tail = path.point(DOWNSTREAM_NT * sp, new THREE.Vector3()).add(new THREE.Vector3(...LOOSE.lift));
  const head = tail.clone().addScaledVector(a, LOOSE.length);
  return w.map((q) => head.clone().addScaledVector(a, q.y).addScaledVector(bx, q.x).addScaledVector(bz, q.z));
}

/** Centre (repère de la Pol II) de la pelote lâche : cible du plan qui la montre entière. */
export function looseCenter(pts) {
  const c = new THREE.Vector3();
  for (const p of pts) c.add(p);
  return c.multiplyScalar(1 / pts.length);
}

/**
 * Chemin de l'ARNm (abscisse x, comme `base`) qui passe de `base` à la pelote `pts` (k : 0..1). Nucléotide ι depuis
 * l'extrémité 5′ : x = s5 − ι·sp. Les points de la pelote sont lus sans copie : fonction pure de k.
 */
export function blendedPath(base, pts, s5, sp, k) {
  const N = pts.length, q = new THREE.Vector3();
  return new Path((x, o) => {
    base.point(x, o);
    if (k <= 0) return o;
    const u = (s5 - x) / sp, i0 = Math.max(0, Math.min(N - 2, Math.floor(u))), f = Math.max(0, Math.min(1, u - i0));
    q.subVectors(pts[i0 + 1], pts[i0]).multiplyScalar(f).add(pts[i0]);
    return o.lerp(q, k);
  });
}

/** État de l'ADN au bout du gène : bulle ouverte sous la Pol II (même place qu'au chapitre 1), ou refermée. */
export const geneEndDnaState = (bubbleOpen = 1) => dnaStateFor({ upstream: GENE_UPSTREAM, transcribed: TRANSCRIPT_SHOWN_NT, bubbleOpen });

// lacets du pré-ARNm, dans le repère de la Pol II (comme le transcrit du chapitre 1 : mêmes bases, même côté ;
// rangées en diagonale à l'écran, comme l'ADN), depuis le bout de la sortie :
// premier tronçon vers la droite, puis rangées de ROW unités reliées par des demi-tours de rayon TURN.
// Longueurs choisies pour que les deux introns tombent au milieu d'une rangée (épissage lisible) : intron 2 sur la
// 1re rangée, intron 1 sur la 2e ; le site de clivage juste après la sortie, au-dessus de la Pol II.
const FIRST = 21.5, ROW = 34, TURN = 3.5;
function meander(start) {
  const pts = [];
  const z = (x, k) => start.z + 0.5 * Math.sin(x / 6.5 + k * 1.7);
  const y0 = start.y + 1.0;
  const x0 = start.x;
  // premier tronçon
  for (let i = 1; i <= 8; i++) { const u = i / 8, x = x0 + 0.6 + u * (FIRST - 0.6); pts.push([x, start.y + (y0 - start.y) * Math.min(1, u * 3), z(x, 0)]); }
  let xr = x0 + FIRST, y = y0, dir = -1;
  for (let k = 0; k < 3; k++) {
    // demi-tour vers le haut, du côté où finit la rangée
    const cx = xr, cy = y + TURN, side = dir < 0 ? 1 : -1;
    for (let j = 1; j < 8; j++) { const a = -Math.PI / 2 + (j / 8) * Math.PI; pts.push([cx + side * TURN * Math.cos(a), cy + TURN * Math.sin(a), z(cx, k + 0.5)]); }
    y += 2 * TURN;
    for (let i = 0; i <= 10; i++) { const x = xr + dir * ROW * (i / 10); pts.push([x, y, z(x, k + 1)]); }
    xr += dir * ROW;
    dir = -dir;
  }
  return pts.map((p) => new THREE.Vector3(...p));
}

/**
 * Chemin de l'ARN au bout du gène (repère de la Pol II), de son extrémité 3′ au site actif (s = 0) vers l'amont :
 * canal de sortie, sortie relevée (GENE_RNA_TAIL), puis lacets. Fonction pure de l'ADN (son état au bout du gène).
 */
export function geneEndRnaPath(dna) {
  const dnaState = geneEndDnaState();
  const pts = transcriptPath({ dna, active: GENE_UPSTREAM + TRANSCRIPT_SHOWN_NT - 1, dnaState, layout: polIILayout() });
  for (const p of GENE_RNA_TAIL) pts.push(new THREE.Vector3(...p));
  for (const p of meander(pts[pts.length - 1])) pts.push(p);
  return new Path(pts);
}

/**
 * Bout du gène : support (même agitation que le complexe du chapitre 1), ADN (paires N : séquence au-delà du
 * transcrit absente de src/data), bras de chromatine, Pol II (optionnelle) et chemin de l'ARN.
 * → { group, body, dna, pol, arms, path, armOffsets, update({ time, motion, bubbleOpen }), pickables, dispose() }
 */
export function createGeneEnd(style, { pol = true } = {}) {
  const group = new THREE.Group();
  group.name = 'geneEnd';
  const body = new THREE.Group(); // agitation commune (graine et amplitude du complexe de transcription)
  group.add(body);
  const dna = createDna(style, { sequence: 'N'.repeat(GENE_UPSTREAM + GENE_DOWNSTREAM), path: TRANSCRIPTION_PATH });
  dna.update(geneEndDnaState());
  body.add(dna.group);
  const pl = pol ? createPolII(style, { cutaway: GENE_CUT, finish: 'broad' }) : null;
  if (pl) body.add(pl.group);
  const arms = createGeneArms(style, dna);
  group.add(arms.group);
  // bras : décalés comme à la fin du chapitre 1 (ADN glissé de 48 pb dans la polymérase)
  const q0 = dnaStateFor({ upstream: GENE_UPSTREAM, transcribed: 0, bubbleOpen: 0 }), q1 = geneEndDnaState();
  const off = [0, dna.length - 1].map((i) => dna.axisPoint(i, new THREE.Vector3(), q1).sub(dna.axisPoint(i, new THREE.Vector3(), q0)).toArray());
  arms.update({ armOffsets: off });
  const path = geneEndRnaPath(dna);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let lastBubble = 1;
  return {
    group, body, dna, pol: pl, arms, path, armOffsets: off,
    update({ time = 0, motion = 1, bubbleOpen = 1 } = {}) {
      bodyDrift({ time, motion }, 71, drift, 0.012); // = createTranscriptionComplex (graine 71)
      body.position.copy(drift.p);
      body.quaternion.copy(drift.q);
      if (bubbleOpen !== lastBubble) { dna.update(geneEndDnaState(bubbleOpen)); lastBubble = bubbleOpen; }
      pl?.update({ time, motion: 0, clamp: 1 });
    },
    pickables: [...dna.pickables, ...(pl?.pickables ?? [])],
    dispose() { arms.dispose(); dna.dispose(); pl?.dispose(); group.removeFromParent(); },
  };
}
