/**
 * Ribosome 80S : petite sous-unité 40S et grande sous-unité 60S, séparables.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   ribosomeLayout()  → points d'ancrage (repère local du ribosome assemblé, fonction pure) :
 *     mrnaAxis         direction de l'ARNm (+x : 5' → 3' ; le ribosome lit vers +x)
 *     sites.{A,P,E}    centres des codons des sites A, P, E sur l'ARNm (espacés d'un codon, CODON_SPACING)
 *     anticodon.{A,P,E}  position de l'anticodon d'un ARNt dans chaque site
 *     cca.{A,P,E}      direction visée par l'extrémité CCA (A et P convergent vers le centre peptidyl-transférase)
 *     ptc              centre peptidyl-transférase (dans la 60S, ARNr : ribozyme)
 *     tunnel[]         axe du tunnel de sortie, du PTC à la sortie ; tunnelExit ; tunnelExitNormal
 *     mrnaEntry, mrnaExit   entrée (côté 3', +x) et sortie (côté 5', −x) de l'ARNm
 *     decodingCenter   centre de décodage (site A, 40S)
 *     elbowDir         côté vers lequel pointent les coudes des ARNt (+z, face « avant »)
 *
 *     tunnelLength     longueur du tunnel (unités) ; gtpaseCenter (base de la tige P) ; ccaAT (CCA en état A/T)
 *     deliveryStart    d'où arrive le complexe ternaire (espace intersous-unités, côté A)
 *
 *   TUNNEL_CAPACITY { range: [30, 40], value } (facts exitTunnelCapacity) ;
 *   emergedResidues(chainLength) → { value, min, max } résidus sortis du tunnel ;
 *   aSiteDelivery({ arrive, accommodate, reject }) → { anticodon, cca, elbowHint, eef1a, visible } (pure) ;
 *   trnaElbowAt(anticodon, L, out) → direction du coude d'un ARNt selon la position de son anticodon : les plans des
 *     ARNt des sites A et P font ≈ 45° (facts trnaPlaneAngleAP), coudes écartés chacun de la moitié de part et
 *     d'autre de elbowDir ; interpolée pendant la translocation, bornée au-delà des sites (pure) ;
 *   peptidylAttach(transfer, L, { accommodate = 1 }) → { point, onA } : attache de l'extrémité C (P avant, A après le transfert).
 *
 *   createRibosome(style, { seed, emphasis, largeOpacity, smallOpacity, largeRimAlpha, cutaway,
 *                           largeSeeThrough, smallSeeThrough }) → {   (*SeeThrough : contenu visible au travers)
 *     cutaway : true → 60S ouverte en façade (+z) au-dessus des sites (vue en coupe : ARNt lisibles) ;
 *               { view: [x, y, z] } → en plus, ligne de vue dégagée vers l'ARNt du site P depuis cette direction ;
 *     group, small (40S, Mesh), large (60S, Mesh), layout,
 *     update(state), anchor(name, state?, out) (ex. 'sites.A', 'ptc', 'tunnelExit'), pickables, dispose()
 *   }
 *   state = {
 *     time, motion,
 *     assembly = 1,     // 0 : sous-unités séparées ; 1 : 80S assemblé
 *     ratchet = 0,      // rotation relative de la 40S autour de l'axe vertical (rad) ; amplitude stylisée
 *     emphasis: non géré ici (choisir le matériau à la construction : options.emphasis)
 *   }
 *   ribosomeGeometries() → { small, large } géométries partagées (relâcher avec releaseGeometry)
 *
 * L'ARNm passe ENTRE les deux sous-unités, au cou de la 40S (tête derrière, z < 0 ; corps devant), les ARNt
 * occupent l'espace entre elles, le tunnel traverse la 60S jusqu'à la face opposée à la 40S ; quatre ponts
 * relient les sous-unités hors du trajet des ARNt.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { boundElongation } from './phases.js';
import { CODON_SPACING, SIZES, nm } from './scale.js';
import { meshSdf, meshSdfSteps, ellipsoid, capsule, chain, box, smoothUnion, subtract } from './sdf.js';
import { sharedGeometry, prepareSharedGeometry, releaseGeometry, disposeObject, bodyDrift, smooth01, clamp01 } from './util.js';
import { fact } from '../data/facts.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** Capacité du tunnel de sortie (facts exitTunnelCapacity, valeur de manuel) : [min, max] et valeur retenue. */
export const TUNNEL_CAPACITY = Object.freeze({ range: fact('exitTunnelCapacity').range, value: Math.round((fact('exitTunnelCapacity').range[0] + fact('exitTunnelCapacity').range[1]) / 2) });

/**
 * Nombre de résidus sortis du tunnel quand la chaîne compte `chainLength` résidus (fonction pure).
 * @returns {{ value, min, max }}  min / max d'après la fourchette de capacité (30–40 aa)
 */
export function emergedResidues(chainLength, capacity = TUNNEL_CAPACITY.value) {
  const [lo, hi] = TUNNEL_CAPACITY.range;
  return { value: Math.max(0, chainLength - capacity), min: Math.max(0, chainLength - hi), max: Math.max(0, chainLength - lo) };
}

/** Hauteur de l'anticodon au-dessus de l'axe de l'ARNm (bases appariées). */
export const ANTICODON_LIFT = 0.24;

/** Points d'ancrage du ribosome assemblé (repère local), fonction pure. */
export function ribosomeLayout() {
  const c = CODON_SPACING;
  const span = nm(SIZES.trnaAnticodonToAminoAcid.nm);
  const ptc = v3(c * 0.5, ANTICODON_LIFT + span, 0);
  const tunnel = [ptc.clone(), v3(0.25, 1.95, -0.25), v3(0.1, 2.4, -0.6), v3(-0.05, 2.78, -0.92), v3(-0.15, 3.08, -1.2)];
  const exit = tunnel[tunnel.length - 1];
  return {
    mrnaAxis: v3(1, 0, 0),
    elbowDir: v3(0, 0, 1),
    sites: { A: v3(c, 0, 0), P: v3(0, 0, 0), E: v3(-c, 0, 0) },
    anticodon: { A: v3(c, ANTICODON_LIFT, 0), P: v3(0, ANTICODON_LIFT, 0), E: v3(-c, ANTICODON_LIFT, 0) },
    cca: { A: v3(ptc.x + 0.1, ptc.y, 0), P: v3(ptc.x - 0.1, ptc.y, 0), E: v3(-c - 0.35, ptc.y - 0.2, -0.25) },
    ptc,
    tunnel,
    tunnelExit: exit.clone(),
    tunnelExitNormal: exit.clone().sub(tunnel[tunnel.length - 2]).normalize(),
    tunnelLength: tunnel.reduce((acc, p, i) => (i ? acc + p.distanceTo(tunnel[i - 1]) : 0), 0),
    gtpaseCenter: v3(2.05, 1.3, 0.75),          // base de la tige P : eEF1A, eEF2 et eRF3 s'y lient
    ccaAT: v3(c + 0.75, ANTICODON_LIFT + span * 0.62, 0.7), // état A/T : extrémité CCA tenue par eEF1A hors du PTC
    deliveryStart: v3(c + 3.2, ANTICODON_LIFT + 1.5, 3.4), // le complexe ternaire arrive par l'espace intersous-unités, côté A
    mrnaEntry: v3(2.6, 0, 0),
    mrnaExit: v3(-2.6, 0, 0),
    decodingCenter: v3(c, 0.08, 0),
    codonSpacing: c,
    trnaSpan: span,
  };
}

const ELBOW_HALF = THREE.MathUtils.degToRad(fact('trnaPlaneAngleAP').value / 2);
/** Direction du coude d'un ARNt dont l'anticodon est en `anticodon` (repère du ribosome) : voir l'en-tête. */
export function trnaElbowAt(anticodon, L = ribosomeLayout(), out = new THREE.Vector3()) {
  const c = L.codonSpacing;
  const f = Math.max(-1, Math.min(1, (anticodon.x - c / 2) / (c / 2)));
  const a = f * ELBOW_HALF;
  // rotation de elbowDir (+z) autour de la normale à l'ARNm (+y) : vers −x (côté 5′) au site P, +x au site A
  return out.set(Math.sin(a), 0, Math.cos(a));
}

/**
 * Arrivée d'un aminoacyl-ARNt au site A (fonction pure ; positions dans le repère du ribosome assemblé).
 *   arrive 0..1      : le complexe ternaire eEF1A·GTP·aa-ARNt entre par l'espace entre les sous-unités, côté A
 *                      (près de la tige P / centre GTPase) ; à 1, l'anticodon est sur le codon (état A/T :
 *                      l'extrémité CCA reste tenue par eEF1A, hors du PTC)
 *   accommodate 0..1 : 0 → 0,3 hydrolyse du GTP, eEF1A part ; 0,3 → 1 l'ARNt pivote, CCA dans le PTC (A/A)
 *   reject 0..1      : mauvais ARNt (codon non apparié) : il repart par où il est venu, avec eEF1A
 *   Paramètres bornés par boundElongation : accommodate n'agit qu'une fois arrive = 1 et sans rejet.
 *   Pour un cycle complet ordonné, utiliser elongationCycle(phase) (phases.js).
 * @returns {{ anticodon, cca, elbowHint, eef1a, visible }}  eef1a : 1 accroché → 0 parti
 */
export function aSiteDelivery(params = {}, L = ribosomeLayout()) {
  // ordre biologique (phases.js) : pas d'accommodation pendant l'approche ni après un rejet
  const { arrive, accommodate, reject } = boundElongation({ arrive: params.arrive ?? 1, accommodate: params.accommodate, reject: params.reject });
  const ar = smooth01(arrive) * (1 - smooth01(reject));
  const acc = smooth01((clamp01(accommodate) - 0.3) / 0.7);
  // trajectoire courbe : du large (deliveryStart) vers le site A, en contournant la tige P
  const u = 1 - ar;
  const bend = v3(0.6, 0.9, 0.4).multiplyScalar(Math.sin(Math.PI * u));
  const anticodon = L.anticodon.A.clone().lerp(L.deliveryStart, u).add(bend);
  const ccaArrive = L.ccaAT.clone().add(L.deliveryStart.clone().sub(L.anticodon.A).multiplyScalar(u)).add(bend);
  const cca = ccaArrive.lerp(L.cca.A, acc);
  const leave = smooth01(clamp01(accommodate) / 0.3);
  return { anticodon, cca, elbowHint: trnaElbowAt(anticodon, L), eef1a: Math.min(1 - leave, 1), visible: ar > 0.001 || reject < 1 ? 1 : 0 };
}

/**
 * Point d'attache de l'extrémité C de la chaîne naissante (fonction pure) : CCA de l'ARNt du site P avant
 * le transfert peptidyle, CCA de l'ARNt du site A après (transfer ≥ 0,5 : liaison peptidique formée par l'ARNr).
 * @returns {{ point: Vector3, onA: boolean }}
 */
export function peptidylAttach(transfer = 0, L = ribosomeLayout(), { accommodate = 1 } = {}) {
  // pas de transfert avant l'accommodation complète
  if (accommodate < 1) transfer = 0;
  const onA = transfer >= 0.5;
  const k = smooth01(transfer);
  return { point: L.cca.P.clone().lerp(L.cca.A, k), onA };
}

// (couche fine en crêtes divisée par deux et normales adoucies, revue D5 : relief « papier froissé » strié de reflets)
const BUMPS = [{ freq: 1.4, amp: 0.07 }, { freq: 3.6, amp: 0.04 }, { freq: 8, amp: 0.012, billow: true }];
const SOFT = 0.55;

export function smallSubunitSdf() {
  const body = ellipsoid([0.3, -0.8, 0.25], [1.95, 0.72, 1.35]);
  // tête : derrière l'ARNm (z < 0) et plus haute que lui ; le corps et l'épaule sont devant (z > 0)
  const head = ellipsoid([-0.35, -0.12, -1.0], [1.45, 0.58, 0.62]);
  const beak = capsule([-1.55, 0.05, -1.25], [-1.95, 0.12, -0.95], 0.26, 0.15);
  const platform = ellipsoid([-1.2, -0.42, 0.75], [0.7, 0.38, 0.55]);
  const shoulder = ellipsoid([1.4, -0.35, 0.95], [0.7, 0.42, 0.5]);
  const spur = capsule([0.9, -1.25, 0.6], [1.15, -1.62, 0.8], 0.32, 0.17);
  const lip = capsule([-1.8, -0.02, 0.48], [1.9, -0.02, 0.48], 0.14);   // bord avant du canal de l'ARNm
  let f = smoothUnion(0.35, body, head, beak, platform, shoulder, spur);
  f = smoothUnion(0.12, f, lip);
  f = subtract(f, capsule([-3.2, 0.0, 0], [3.2, 0.0, 0], 0.27), 0.1);          // canal de l'ARNm (cou)
  f = subtract(f, box([0, 0.95, 1.2], [4, 0.9, 1.7]), 0.15);                    // face d'interface (y > 0,05 devant)
  f = subtract(f, box([0, 1.32, -1.75], [4, 0.9, 1.25]), 0.15);                 // tête : jusqu'à y ≈ 0,42
  return f;
}

export function largeSubunitSdf(L, { cutaway = false, view = null } = {}) {
  const core = ellipsoid([0, 1.6, -0.2], [2.35, 1.5, 2.0]);
  const cp = ellipsoid([0.15, 2.92, -0.25], [0.72, 0.52, 0.72]);                // protubérance centrale
  const l1 = capsule([-1.85, 1.85, 0.2], [-2.55, 2.4, 0.7], 0.45, 0.3);         // tige L1
  const pStalk = capsule([2.0, 1.85, 0.4], [2.55, 2.5, 0.9], 0.24, 0.12);       // tige P (centre GTPase)
  const back = ellipsoid([0.2, 1.55, -1.55], [1.6, 1.05, 0.8]);
  let f = smoothUnion(0.4, core, cp, l1, pStalk, back);
  f = subtract(f, box([0, -1.0, 0], [4, 1.2, 3]), 0.2);                          // face d'interface (y ≈ 0,2)
  f = subtract(f, box([0, -0.35, -1.6], [2.4, 0.8, 1.05]), 0.2);                 // place de la tête de la 40S
  f = subtract(f, box([-0.15, 0.95, 0.3], [1.05, 0.8, 0.6]), 0.3);               // cavité des ARNt
  // ponts inter-sous-unités : piliers qui touchent la 40S hors du trajet des ARNt et de l'ARNm
  // (x, z, y du sommet de la 40S à cet endroit) : plateforme, épaule, deux ponts côté tête
  for (const [x, z, y] of [[-1.2, 0.8, -0.06], [1.4, 0.95, 0.04], [-0.95, -0.75, 0.3], [0.6, -0.8, 0.3]]) {
    if (cutaway && z > 0) continue; // vue en coupe : les ponts avant tomberaient dans la fenêtre (détachés)
    f = smoothUnion(0.2, f, capsule([x, 0.45, z], [x, y, z], 0.3, 0.24));
  }
  const t = L.tunnel.map((p) => [p.x, p.y, p.z]);
  const out = L.tunnelExit.clone().addScaledVector(L.tunnelExitNormal, 0.6);
  f = subtract(f, chain([...t, [out.x, out.y, out.z]], 0.13), 0.06);           // tunnel de sortie
  // vue en coupe : fenêtre arrondie dans la face avant (+z) au-dessus des sites A, P, E, pour voir les ARNt
  if (cutaway) f = subtract(f, box([-0.1, 1.45, 1.95], [1.95, 1.25, 1.45], 0.35), 0.4);
  // ligne de vue dégagée vers l'ARNt du site P (direction `view`, vers la caméra) : rien de la 60S entre
  // la caméra et l'ARNt ; la 60S reste derrière lui. Capsules étirées depuis l'anticodon, le milieu, le coude, le CCA
  if (cutaway && view) {
    const d = new THREE.Vector3(...view).normalize();
    const a = L.anticodon.P, c = L.cca.P;
    const mid = a.clone().lerp(c, 0.5), elbow = a.clone().lerp(c, 0.75).addScaledVector(L.elbowDir, 0.6);
    for (const p of [a, mid, elbow, c]) {
      const q = p.clone().addScaledVector(d, 7);
      f = subtract(f, capsule([p.x, p.y, p.z], [q.x, q.y, q.z], 0.62), 0.35);
    }
  }
  return f;
}

// Clé, SDF et options de maillage de chaque géométrie (mêmes pour la construction directe et anticipée)
const SMALL_PART = () => ['ribosome:40S:v3', () => smallSubunitSdf(), { bounds: [[-2.6, -1.9, -2.0], [2.3, 0.6, 2.0]], res: 72, bumps: BUMPS, seed: 23, normalSoft: SOFT }];
const LARGE_PART = () => ['ribosome:60S:v5', () => largeSubunitSdf(ribosomeLayout()), { bounds: [[-3.0, -0.25, -2.4], [2.8, 3.5, 2.0]], res: 76, bumps: BUMPS, seed: 11, normalSoft: SOFT }];
const CUT_PART = (view) => [`ribosome:60S:v6:cut${view ? `:${view.map((v) => v.toFixed(3)).join(',')}` : ''}`,
  () => largeSubunitSdf(ribosomeLayout(), { cutaway: true, view }), { bounds: [[-3.0, -0.25, -2.4], [2.8, 3.5, 2.0]], res: 92, bumps: BUMPS, seed: 11, normalSoft: SOFT }];
const getPart = ([key, f, o]) => sharedGeometry(key, () => meshSdf(f(), o));

/** Géométries des deux sous-unités (partagées : construction déterministe). */
export function ribosomeGeometries() {
  return { small: getPart(SMALL_PART()), large: getPart(LARGE_PART()) };
}

/**
 * 60S en coupe (fenêtre sur les sites, face +z ; option view : ligne de vue dégagée vers l'ARNt du site P) :
 * géométrie partagée, option cutaway de createRibosome (true ou { view: [x, y, z] }).
 */
export function largeCutawayGeometry(view = null) {
  return getPart(CUT_PART(view));
}

/**
 * Construit à l'avance, par tranches de `budgetMs` ms, les géométries de createRibosome(style, { cutaway }) ;
 * vrai quand elles sont prêtes (aucun effet visible).
 */
export function prepareRibosomeGeometry({ cutaway = false } = {}, budgetMs = 3) {
  const parts = [SMALL_PART(), cutaway ? CUT_PART(cutaway === true ? null : cutaway.view ?? null) : LARGE_PART()];
  const t0 = performance.now();
  for (const [key, f, o] of parts) {
    const left = budgetMs - (performance.now() - t0);
    if (left <= 0 || !prepareSharedGeometry(key, () => meshSdfSteps(f(), o), left)) return false;
  }
  return true;
}

/** Pose de chaque sous-unité pour un état (fonction pure). */
export function subunitPose(state = {}, out = {}) {
  const a = smooth01(state.assembly ?? 1);
  const sep = 1 - a;
  const arc = Math.sin(Math.PI * sep * 0.5); // trajectoire courbe : s'écarte puis bascule
  out.small = out.small ?? { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  out.large = out.large ?? { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  out.small.p.set(0.15 * arc, -0.75 * sep, 0.35 * arc);
  out.small.q.setFromEuler(new THREE.Euler(0.18 * arc, (state.ratchet ?? 0), -0.1 * arc));
  out.large.p.set(-0.35 * arc, 1.25 * sep, -0.45 * arc);
  out.large.q.setFromEuler(new THREE.Euler(-0.22 * arc, 0.2 * arc, 0.12 * arc));
  return out;
}

// Ancres liées à chaque sous-unité
const LARGE_ANCHORS = new Set(['ptc', 'tunnelExit', 'cca.A', 'cca.P', 'cca.E', 'gtpaseCenter', 'ccaAT']);

export function createRibosome(style, { seed = 31, emphasis = 'actor', largeOpacity, smallOpacity, largeRimAlpha, cutaway = false, largeSeeThrough = false, smallSeeThrough = false } = {}) {
  const L = ribosomeLayout();
  // 60S en coupe : la 60S entière n'est pas construite (elle serait aussitôt relâchée)
  const geos = cutaway ? { small: getPart(SMALL_PART()), large: largeCutawayGeometry(cutaway.view ?? null) } : ribosomeGeometries();
  const group = new THREE.Group();
  group.name = 'ribosome';
  const body = new THREE.Group();
  group.add(body);
  // opacités facultatives : 60S plus transparente pour voir les ARNt à l'interface (planche, gros plans)
  // *SeeThrough : coque qui n'écrit pas la profondeur pendant sa passe de couleur (option seeThrough du style)
  const small = style.mesh(geos.small, 'ribosome40S', { emphasis, ...(smallOpacity != null && { opacity: smallOpacity }), ...(smallSeeThrough && { seeThrough: true }) });
  // largeRimAlpha : liseré de Fresnel réduit pour voir les ARNt au travers de la 60S (option rimAlpha du style)
  const large = style.mesh(geos.large, 'ribosome60S', { emphasis, ...(largeOpacity != null && { opacity: largeOpacity }), ...(largeRimAlpha != null && { rimAlpha: largeRimAlpha }), ...(largeSeeThrough && { seeThrough: true }) });
  small.name = 'ribosome:40S';
  large.name = 'ribosome:60S';
  body.add(small, large);

  const pose = {};
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift, 0.015);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    subunitPose(state, pose);
    small.position.copy(pose.small.p);
    small.quaternion.copy(pose.small.q);
    large.position.copy(pose.large.p);
    large.quaternion.copy(pose.large.q);
  }

  /** Ancre dans le repère du groupe, pour l'état courant (ou donné). name : 'sites.A', 'ptc', … */
  function anchor(name, state = cur, out = new THREE.Vector3()) {
    const [k, sub] = name.split('.');
    const p = sub ? L[k][sub] : L[k];
    if (!p) throw new Error(`ribosome : ancre inconnue « ${name} »`);
    subunitPose(state, pose);
    const sp = LARGE_ANCHORS.has(name) || k === 'tunnel' ? pose.large : pose.small;
    out.copy(p).applyQuaternion(sp.q).add(sp.p);
    bodyDrift(state, seed, drift, 0.015);
    return out.applyQuaternion(drift.q).add(drift.p);
  }

  update({});
  return {
    group, small, large, layout: L,
    update, anchor,
    pickKey: 'molecules.items.ribosome',
    pickables: [[small, 'molecules.items.ribosome40S'], [large, 'molecules.items.ribosome60S']],
    dispose() { disposeObject(group); },
  };
}
