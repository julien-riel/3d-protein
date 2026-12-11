// Décor commun des chapitres 4 (charge des ARNt) et 5 (initiation) : repère de l'ARNm, ARNt initiateur et point de
// passage d'un chapitre à l'autre (raccord sans voile, même lieu). Fonctions pures, aucune scène construite ici.
//
// Repère du monde : l'ARNm suit +x (5′ → 3′), bases vers +y ; le centre du codon AUG (nt 61, indice 60) est à
// l'origine, où le ribosome 80S se forme à la fin du chapitre 5 (le chapitre 6 commence là).
// Le Met-ARNtᵢ chargé quitte la MetRS (chapitre 4) jusqu'à la pose HANDOFF ; le chapitre 5 commence avec le
// complexe 43S posé de sorte que son ARNt du site P soit exactement à cette pose (même graine, même horloge).
import * as THREE from 'three';
import { MRNA } from '../data/insulin.js';
import { NT_SPACING, ribosomeLayout, trnaPose } from '../molecules/index.js';

/** Durées des chapitres 4 et 5 (s) : l'horloge d'agitation du chapitre 5 prolonge celle du chapitre 4. */
export const CHARGING_DURATION = 28;
export const INITIATION_DURATION = 31;

/** Indice (0-based) du nucléotide central du codon initiateur (AUG = nt 60–62 de NM_000207.3). */
export const AUG_CENTER = MRNA.startCodon.start; // nt 61, indice 60
/** Abscisse (monde) du nucléotide d'indice i de l'ARNm. */
export const ntX = (i) => (i - AUG_CENTER) * NT_SPACING;
/**
 * Indice du nucléotide au centre du site P quand le 43S s'accroche (position stylisée, SCIENCE.md §7.1 n° 32) :
 * la coiffe est alors juste à la sortie de l'ARNm de la 40S (mrnaExit, ≈ 13 nt en amont du site P).
 */
export const LOAD_P = 14;

/** Graine et options de style de l'ARNt initiateur (mêmes aux deux chapitres : raccord exact). */
export const TRNAI_SEED = 1401;
// liseré fort : l’ARNt, sombre, se détache du fond sombre du cytoplasme (contraste ≥ 3:1 visé, revue C3)
export const TRNA_LOOK = Object.freeze({ dense: true, rim: 3, rimAlpha: 0.8 });

const L = ribosomeLayout();
/** Orientation de l'ARNt initiateur au site P (repère du ribosome = monde, sans rotation du ribosome). */
export const TRNAI_QUAT = Object.freeze(trnaPose(L.anticodon.P, L.cca.P, L.elbowDir));

/** Position (monde) du groupe du 43S au début du chapitre 5 : en avant et au-dessus du site d'accrochage. */
export const RIB_START = Object.freeze(new THREE.Vector3(ntX(LOAD_P) + 0.9, 3.1, 3.2));
/** Position (monde) du groupe du 43S accroché (site P sur le nucléotide LOAD_P). */
export const RIB_LOADED = Object.freeze(new THREE.Vector3(ntX(LOAD_P), 0, 0));
/** Anticodon (monde) du Met-ARNtᵢ au passage d'un chapitre à l'autre. */
export const HANDOFF = Object.freeze(RIB_START.clone().add(L.anticodon.P));
/** Pose (monde) de l'ARNt initiateur fixé sur la MetRS (chapitre 4) : la MetRS partage son repère. */
export const TRNAI_BOUND = Object.freeze(HANDOFF.clone().add(new THREE.Vector3(1.9, -0.7, -0.9)));

/** Direction de vue des plans de l'initiation (depuis la gauche et l'avant : la coupe de la 60S y est taillée). */
export const RIBO_VIEW = Object.freeze([-0.65, 0.35, 0.75]);
