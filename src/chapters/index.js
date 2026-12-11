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
 *     update(t, frame, ctx) {}, // t ∈ [0, 1] ; frame = { seconds, duration, time, index, presence, outgoing }
 *     exit(ctx) {},             // retire et libère tout (géométries, matériaux, textures)
 *     prepare(ctx, budgetMs) {}, // facultatif : prépare les géométries à l'avance (8 s avant), par tranches ;
 *                               // renvoie true quand tout est prêt. Aucun effet visible.
 *     relayout(ctx) {},         // facultatif : la taille ou le cadrage de l'image a changé (plans, décor)
 *     beats: [{ id, at, params }], // facultatif : temps forts (at : t de début) ; le panneau affiche
 *                               // chapters.<id>.beats.<beat>.title | text (params insérés)
 *     cheats: ['id', …],        // facultatif : simplifications assumées (SCALE_CHEATS de src/molecules/scale.js)
 *     veilPeak: 0.985,          // facultatif : pic du voile de la frontière qui ouvre ce chapitre (défaut 0,88)
 *     cut: true,                // facultatif : coupe sous voile même sans changement de lieu (pas de raccord sans voile)
 *     ellipses: [s, …],         // facultatif : instants (secondes du chapitre) d'une ellipse déclarée, coupe sous un
 *                               // voile de ± 0,45 s dans les deux modes de mouvement (saut de temps, changement de plan)
 *   };
 *
 * Raccord sans voile : entre deux chapitres du même lieu, le sortant reste en scène 5,5 s après la
 * frontière, figé (update(1, { outgoing: true }, ctx.outgoing)) ; ses objets s'effacent pendant que
 * ceux de l'entrant apparaissent (l'application règle leur opacité) et la caméra glisse de son dernier
 * plan au premier plan de l'entrant (vitesse angulaire bornée). Pour un raccord doux, le premier et le
 * dernier plan d'un chapitre regardent de préférence dans l'axe commun (caméra du côté +z).
 *
 * ctx (fourni par src/main.js) :
 *   ctx.root            THREE.Group du chapitre courant (vidé après exit par sécurité)
 *   ctx.style           API de src/style/index.js (matériaux par rôle, décor, formes)
 *   ctx.camera          setShot(position, cible, fov?) et setFocus(point) : à appeler à CHAQUE update ;
 *                       pour passer d'un plan à l'autre : follow(clés, secondes) (voir core/camera-rig.js)
 *   ctx.picking         register(objet, clé | (instanceId) => clé) ; effacé automatiquement à la sortie
 *   ctx.overlay         étiquettes 3D en DOM, barre d'échelle, mention de temps, bandeau de séquence (src/ui/overlay.js) :
 *                       à appeler à chaque update pour chaque élément voulu ; inerte pour le chapitre sortant
 *   ctx.t, ctx.formatNumber   traduction (clé, paramètres) et nombres dans la langue courante (src/i18n)
 *   ctx.motion          1, ou 0 en mouvement réduit : multiplier toute agitation / dérive par ctx.motion
 *   ctx.reducedMotion   booléen : transitions instantanées (track(…, instant = true))
 *   ctx.precompile(obj) compile à l'avance, en parallèle, les shaders des matériaux d'un objet préparé (hors scène) :
 *                       renvoie une fonction ready() (vrai quand tout est compilé), pour prepare()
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
