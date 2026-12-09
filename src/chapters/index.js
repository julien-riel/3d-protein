/**
 * Registre des chapitres, dans l'ordre du récit (docs/CONCEPTION.md §2).
 *
 * Remplacer un chapitre provisoire par le vrai ne touche qu'un fichier : réécrire par exemple
 * 01-transcription.js en gardant `export default` d'un objet qui respecte le contrat ci-dessous.
 *
 * ─── Contrat d'un chapitre ────────────────────────────────────────────────────────────────────
 *   export default {
 *     id: 'transcription',      // clés i18n : chapters.<id>.title | where | essential | more
 *     duration: 30,             // secondes à 1× (le manifeste donne une valeur par défaut)
 *     place: 'nucleus',         // ou [[0, 'golgi'], [0.5, 'granule']] (t de 0 à 1) ; voir style.places
 *     enter(ctx) {},            // crée les objets (dans ctx.root), inscrit les objets cliquables
 *     update(t, frame, ctx) {}, // t ∈ [0, 1] ; frame = { seconds, duration, time, index }
 *     exit(ctx) {},             // retire et libère tout (géométries, matériaux, textures)
 *   };
 *
 * ctx (fourni par src/main.js) :
 *   ctx.root            THREE.Group du chapitre courant (vidé après exit par sécurité)
 *   ctx.style           API de src/style/index.js (matériaux par rôle, décor, formes)
 *   ctx.camera          setShot(position, cible, fov?) et setFocus(point) : à appeler à CHAQUE update
 *   ctx.picking         register(objet, clé | (instanceId) => clé) ; effacé automatiquement à la sortie
 *   ctx.motion          1, ou 0 en mouvement réduit : multiplier toute agitation / dérive par ctx.motion
 *   ctx.reducedMotion   booléen : transitions instantanées (track(…, instant = true))
 *
 * Règles (AGENTS.md) : l'état affiché est une fonction pure de t ; aucun hasard non déterministe (src/core/rng.js) ;
 * pas de couleur ni de matériau en dur (src/style) ; pas de fait biologique en dur (src/data) ;
 * pas de texte en dur (src/i18n).
 *
 * Exemple minimal :
 *   import * as THREE from 'three';
 *   import { manifestEntry } from './manifest.js';
 *   import { drift3 } from '../core/rng.js';
 *   let mesh, geo;
 *   export default {
 *     ...manifestEntry('initiation'),
 *     enter(ctx) {
 *       geo = ctx.style.shapes.blobGeometry({ detail: 24, radii: [2, 1.1, 1.5], seed: 23 });
 *       mesh = ctx.style.mesh(geo, 'ribosome40S');
 *       ctx.root.add(mesh);
 *       ctx.picking.register(mesh, 'chapters.actors.ribosome40S');
 *     },
 *     update(t, frame, ctx) {
 *       const d = drift3(frame.seconds, 1, 0.02 * ctx.motion, 0.15);
 *       mesh.position.set(d[0], d[1], d[2]);
 *       ctx.camera.setShot([0, 2, 14], [0, 0, 0]);
 *       ctx.camera.setFocus([0, 0, 0]);
 *     },
 *     exit() { mesh.removeFromParent(); geo.dispose(); mesh.material.dispose(); },
 *   };
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import betaCell from './00-beta-cell.js';
import transcription from './01-transcription.js';
import processing from './02-processing.js';
import exportChapter from './03-export.js';
import trnaCharging from './04-trna-charging.js';
import initiation from './05-initiation.js';
import elongation from './06-elongation.js';
import erTargeting from './07-er-targeting.js';
import termination from './08-termination.js';
import folding from './09-folding.js';
import finalMaturation from './10-final-maturation.js';

export const CHAPTERS = [
  betaCell, transcription, processing, exportChapter, trnaCharging, initiation,
  elongation, erTargeting, termination, folding, finalMaturation,
];
