// Mise en place commune aux chapitres 0 et 1 : le début du gène INS (promoteur puis transcrit), à l'origine de
// la scène, dans le repère de la Pol II, et les bras de chromatine qui le prolongent. Le chapitre 0 finit sur
// exactement cet ADN (sans polymérase) ; le chapitre 1 y fait arriver la Pol II : raccord sans voile.
import * as THREE from 'three';
import { createDna, createChromatin, transcriptionDnaSequence, dnaStateFor, TRANSCRIPTION_PATH } from '../molecules/index.js';
import { drift3, hash32 } from '../core/rng.js';

/** pb montrés en amont du +1 (boîte TATA comprise) et nt du transcrit primaire portés par l'ADN. */
export const GENE_UPSTREAM = 34;
export const GENE_DOWNSTREAM = 80;

/** État de l'ADN avant la transcription : fermé, +1 juste après le site actif de la future Pol II. */
export const GENE_DNA_STATE = Object.freeze(dnaStateFor({ upstream: GENE_UPSTREAM, transcribed: 0, bubbleOpen: 0 }));

const SHOT_DIR = new THREE.Vector3(0.12, 0.3, 1).normalize();
/**
 * Repère du gène dans la scène : tourné de 32° autour de l'axe du plan de raccord, pour que l'ADN (axe x du repère
 * de la Pol II) traverse l'image en diagonale (la caméra garde la verticale du monde).
 */
export const GENE_FRAME = Object.freeze(new THREE.Quaternion().setFromAxisAngle(SHOT_DIR, THREE.MathUtils.degToRad(32)));
/** Point ou direction du repère du gène → repère de la scène (GENE_FRAME). */
export const toGeneFrame = (a) => new THREE.Vector3(...a).applyQuaternion(GENE_FRAME).toArray();

/**
 * Plan de raccord : fin du chapitre 0, début du chapitre 1 (cible et direction dans le repère de la scène,
 * distance). L'axe de rotation de GENE_FRAME est la direction de vue : l'image tourne, le plan reste le même.
 */
export const GENE_SHOT = Object.freeze({ target: toGeneFrame([1.2, 0.25, 0]), dir: SHOT_DIR.toArray(), dist: 11 });

/** Repères du promoteur (TATA, +1) : au-dessus de leur base, reliés par un trait (chapitres 0 et 1, raccord). */
export const TAG_OFF = Object.freeze({ dx: 0, dy: -38 });

/**
 * Sortie de l'ARN naissant, au-delà du canal de la Pol II (repère de la Pol II) : elle remonte au-dessus de la
 * polymérase pour rester lisible depuis l'avant (chapitres 1 à 3 : même chemin, raccords sans voile).
 */
export const GENE_RNA_TAIL = Object.freeze([[-2.1, 2.4, -4.9], [-1.7, 3.1, -4.9], [-0.9, 3.55, -4.8], [0.1, 3.8, -4.7], [1.1, 3.9, -4.6], [2.1, 3.95, -4.5]]);

/** Coupe de la Pol II : ouverte vers les caméras des plans rapprochés (repère de la Pol II). */
export const GENE_CUT = Object.freeze({ view: [0.1, 0.75, 0.66] });

/** Cône laissé libre autour de la direction de vue (bras de chromatine, décor). */
export const GENE_CLEAR = Object.freeze({ dir: [0.15, 0.45, 1], angle: 0.55 });

/** ADN du gène seul (chapitre 0), dans l'état d'avant la transcription. */
export function createGeneDna(style) {
  const dna = createDna(style, { sequence: transcriptionDnaSequence({ upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM }), path: TRANSCRIPTION_PATH });
  dna.update(GENE_DNA_STATE);
  return dna;
}

/**
 * Bras de chromatine (collier de perles) qui prolongent les deux bouts de l'ADN du gène.
 * @param {object} dna  ADN du gène (createDna ou complexe.dna) ; ses bouts sont lus dans GENE_DNA_STATE
 */
export function createGeneArms(style, dna, { seed = 141 } = {}) {
  const st = GENE_DNA_STATE;
  const n = dna.length;
  const p0 = dna.axisPoint(0, new THREE.Vector3(), st), p0b = dna.axisPoint(6, new THREE.Vector3(), st);
  const p1 = dna.axisPoint(n - 1, new THREE.Vector3(), st), p1b = dna.axisPoint(n - 7, new THREE.Vector3(), st);
  return createChromatin(style, {
    ends: [
      { point: p0.toArray(), dir: p0.clone().sub(p0b).normalize().toArray() },
      { point: p1.toArray(), dir: p1.clone().sub(p1b).normalize().toArray() },
    ],
    armLength: 150, fibers: 0, clear: { ...GENE_CLEAR, radius: 10 }, seed, shareKey: `geneArms:${seed}`, fadeStart: 6,
    look: { role: 'dnaCoding', emphasis: 'known' }, // ADN en acteur (perles et lien lisibles sur le fond du noyau)
  });
}

/**
 * Pose du support du gène (ADN, bras, Pol II) : repère GENE_FRAME et agitation légère d'ensemble, fonction du
 * temps du film (identique dans les deux chapitres pendant le raccord). Écrit position et rotation de `holder`.
 */
const _gd = [0, 0, 0], _gr = [0, 0, 0], _ge = new THREE.Euler();
export function geneDrift(holder, time, motion) {
  const d = drift3(time, 1451, 0.05 * motion, 0.16, _gd);
  const r = drift3(time, hash32(1451, 3), 0.012 * motion, 0.11, _gr); // ≈ 0,7° au plus
  holder.position.set(d[0], d[1], d[2]);
  holder.quaternion.setFromEuler(_ge.set(r[0], r[1], r[2])).premultiply(GENE_FRAME);
  holder.updateMatrixWorld();
  return holder;
}
