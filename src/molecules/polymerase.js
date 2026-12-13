/**
 * ARN polymérase II : pince (mâchoire et pince mobile) autour d'un sillon où passe l'ADN, canal de
 * sortie de l'ARN à l'arrière. Taille : 15–16 nm (facts polIISize), soit environ la moitié d'un ribosome.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   polIILayout() → ancres locales, pures :
 *     dnaAxis (+x : sens d'avancée, vers l'aval), activeSite, dnaPath[] (aval +x → amont, avec coude),
 *     rnaChannel[] (du site actif vers la sortie), rnaExit, rnaExitDir, clamp (pince mobile)
 *   createPolII(style, { seed, emphasis, seeThrough, cutaway, finish }) → { group, mesh, layout, update(state), anchor(name, state?, out), pickables, dispose() }
 *   seeThrough : coque translucide (option du style, liseré atténué) qui laisse voir l'ADN et l'ARN dans le sillon
 *   cutaway : { view: [x, y, z] } → coque ouverte en façade : rien de la Pol II entre une caméra placée dans la
 *     direction `view` (repère local) et la bulle (brins écartés, hybride, début du canal de sortie)
 *   state = { time, motion, clamp = 1 (0 pince ouverte de 20° : relevée vers l'arrière, le sillon apparaît ; 1 fermée) }
 *
 *   HYBRID_BP { range: [8, 9], value: 9 } (facts rnaDnaHybridLength ; 9 pb dans PDB 1I6H) ;
 *   CAP_AT_NT { range: [20, 30] } (facts capAddedAtLength) : longueur du transcrit quand la coiffe est posée ;
 *   transcriptPath({ dna, active, dnaState, layout, hybrid }) → Vector3[] : chemin de l'ARN naissant, de son
 *     extrémité 3′ (site actif) vers la sortie : il longe d'abord le brin matrice sur `hybrid` pb (hybride
 *     ARN-ADN, au bout des bases de la matrice), puis s'engage dans le canal de sortie (layout.rnaChannel).
 *
 * Usage : poser l'ADN (createDna) sur layout.dnaPath et centrer la bulle sur activeSite ; faire sortir
 * l'ARN (createRna, anchor: 'threePrime') le long de layout.rnaChannel.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { SIZES, nm } from './scale.js';
import { meshSdf, meshSdfSteps, ellipsoid, capsule, chain, smoothUnion, subtract, box } from './sdf.js';
import { sharedGeometry, prepareSharedGeometry, disposeObject, bodyDrift, smooth01 } from './util.js';
import { fact } from '../data/facts.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _pv = new THREE.Vector3();

export const HYBRID_BP = Object.freeze({ range: fact('rnaDnaHybridLength').range, value: fact('rnaDnaHybridLength').range[1] });
export const CAP_AT_NT = Object.freeze({ range: fact('capAddedAtLength').range });

/**
 * Chemin de l'ARN naissant (fonction pure de l'état de l'ADN) : extrémité 3′ au pb `active` (dernier
 * nucléotide transcrit), puis le long des bases du brin matrice (pb active, active − 1, …) sur `hybrid` pb,
 * puis canal de sortie et au-delà. Points dans le repère commun de l'ADN et de la Pol II.
 */
export function transcriptPath({ dna, active, dnaState, layout = polIILayout(), hybrid = HYBRID_BP.value }) {
  const pts = [];
  for (let k = 0; k < hybrid; k++) pts.push(dna.templateBaseTip(active - k, dnaState, new THREE.Vector3()));
  const ch = layout.rnaChannel;
  const end = pts[pts.length - 1];
  // le canal reprend après le bout de l'hybride (points du canal plus éloignés que lui du site actif)
  const dEnd = end.distanceTo(layout.activeSite);
  for (const p of ch) if (p.distanceTo(layout.activeSite) > dEnd + 0.15) pts.push(p.clone());
  const exit = layout.rnaExit.clone();
  const dir = layout.rnaExitDir;
  for (const k of [1.2, 2.4, 3.4]) pts.push(exit.clone().addScaledVector(dir, k).add(v3(0, 0.35 * k * k * 0.2, 0)));
  return pts;
}

/** Ancres de la Pol II (repère local). */
export function polIILayout() {
  return {
    dnaAxis: v3(1, 0, 0),
    activeSite: v3(0.05, 0.02, 0),
    // aval (+x) : ADN double brin qui entre dans le sillon ; amont (−x) : ressort avec un coude
    dnaPath: [v3(3.2, 0.02, 0), v3(1.6, 0.02, 0), v3(0, 0.02, 0), v3(-1.0, 0.04, 0), v3(-1.7, 0.25, -0.35), v3(-2.5, 0.75, -1.1), v3(-3.3, 1.3, -1.8)],
    rnaChannel: [v3(0.0, 0.1, -0.12), v3(-0.25, 0.25, -0.55), v3(-0.55, 0.38, -1.05), v3(-0.75, 0.45, -1.5)],
    rnaExit: v3(-0.75, 0.45, -1.5),
    rnaExitDir: v3(-0.4, 0.15, -1).normalize(),
    clamp: v3(-0.35, 0.55, -0.62),
    size: nm(SIZES.polII.nm),
  };
}

// (couche fine en crêtes divisée par deux et normales adoucies, revue D5 : relief « papier froissé » strié de reflets)
const BUMPS = [{ freq: 1.8, amp: 0.06 }, { freq: 4.5, amp: 0.03 }, { freq: 9.5, amp: 0.01, billow: true }];
const SOFT = 0.55;

// Vue en coupe : tranchée le long de la bulle et de l'hybride, ouverte vers la caméra (direction `view`)
function cutSdf(f, L, view) {
  const d = new THREE.Vector3(...view).normalize();
  const pts = [];
  for (let x = -0.75; x <= 0.76; x += 0.25) pts.push(v3(x, 0.02, 0));            // bulle et hybride (axe de l'ADN)
  pts.push(L.rnaChannel[0].clone(), L.rnaChannel[1].clone());                      // entrée du canal de sortie
  for (const p of pts) {
    const q = p.clone().addScaledVector(d, 6);
    f = subtract(f, capsule([p.x, p.y, p.z], [q.x, q.y, q.z], 0.55), 0.3);
  }
  return f;
}

// Corps et mâchoire (fixes)
function coreSdf(L) {
  const core = ellipsoid([0.05, -0.62, 0.05], [1.35, 0.78, 1.2]);
  const jaw = chain([[-1.05, -0.15, 0.78], [0.0, 0.18, 0.82], [0.95, 0.3, 0.62]], [0.42, 0.46, 0.36], 0.2);
  const lobe = ellipsoid([0.55, 0.55, 0.55], [0.55, 0.42, 0.4]);
  const stalk = capsule([-0.85, -0.95, -0.85], [-1.35, -1.35, -1.2], 0.28, 0.2); // tige Rpb4/7
  const foot = ellipsoid([0.9, -0.9, -0.5], [0.5, 0.4, 0.5]);
  let f = smoothUnion(0.3, core, jaw, lobe, stalk, foot);
  f = subtract(f, capsule([-3, 0.02, 0], [3, 0.02, 0], 0.3), 0.12);       // sillon de l'ADN
  f = subtract(f, box([0, 0.9, 0.05], [3, 0.85, 0.24]), 0.15);           // ouverture du sillon vers le haut
  const ch = L.rnaChannel.map((p) => [p.x, p.y, p.z]);
  f = subtract(f, chain([...ch, [-0.9, 0.5, -1.9]], 0.13), 0.05);        // canal de sortie de l'ARN
  return f;
}

// Pince mobile (clamp) : se referme au-dessus du sillon
function clampSdf(L) {
  const c = L.clamp;
  let f = smoothUnion(0.2,
    ellipsoid([c.x, c.y, c.z], [0.95, 0.45, 0.48]),
    ellipsoid([c.x + 0.6, c.y + 0.15, c.z + 0.1], [0.45, 0.32, 0.35]),
    capsule([c.x - 0.6, c.y - 0.2, c.z - 0.1], [c.x - 1.0, c.y - 0.5, c.z + 0.1], 0.3, 0.22));
  f = subtract(f, capsule([-3, 0.02, 0], [3, 0.02, 0], 0.32), 0.12);
  const ch = L.rnaChannel.map((p) => [p.x, p.y, p.z]);
  f = subtract(f, chain([...ch, [-0.9, 0.5, -1.9]], 0.14), 0.05);
  return f;
}

// corps et pince : clé du cache, fonction distance et options de maillage (vue en coupe : voir cutSdf)
function polIIParts(view) {
  const L = polIILayout();
  const tag = view ? `:cut:${view.map((v) => v.toFixed(3)).join(',')}` : '';
  const cut = (f) => (view ? cutSdf(f, L, view) : f);
  return {
    core: [`polII:core:v2${tag}`, () => cut(coreSdf(L)), { bounds: [[-1.8, -1.75, -1.6], [1.6, 0.95, 1.45]], res: 64, bumps: BUMPS, seed: 61, normalSoft: SOFT }],
    clamp: [`polII:clamp:v2${tag}`, () => cut(clampSdf(L)), { bounds: [[-1.6, -0.3, -1.3], [1.0, 1.15, 0.05]], res: 56, bumps: BUMPS, seed: 62, normalSoft: SOFT }],
  };
}

/** Géométries (partagées) du corps et de la pince ; `view` : vue en coupe (voir cutSdf). */
export function polIIGeometries(view = null) {
  const P = polIIParts(view);
  const get = ([key, f, o]) => sharedGeometry(key, () => meshSdf(f(), o));
  return { core: get(P.core), clamp: get(P.clamp) };
}

/** Construit à l'avance les géométries de polIIGeometries(view), par tranches de `budgetMs` ms ; vrai si prêtes. */
export function preparePolIIGeometries(view = null, budgetMs = 3) {
  const P = polIIParts(view);
  const t0 = performance.now();
  for (const [key, f, o] of [P.core, P.clamp]) {
    const left = budgetMs - (performance.now() - t0);
    if (left <= 0 || !prepareSharedGeometry(key, () => meshSdfSteps(f(), o), left)) return false;
  }
  return true;
}

export function createPolII(style, { seed = 61, emphasis = 'actor', seeThrough = false, cutaway = null, finish } = {}) {
  const L = polIILayout();
  const { core: coreGeo, clamp: clampGeo } = polIIGeometries(cutaway?.view ?? null);
  const group = new THREE.Group();
  group.name = 'polII';
  const body = new THREE.Group();
  group.add(body);
  const shell = { ...(seeThrough ? { emphasis, seeThrough: true, rimAlpha: 0.12 } : { emphasis }), finish };
  const core = style.mesh(coreGeo, 'rnaPolII', shell);
  const clamp = style.mesh(clampGeo, 'rnaPolII', shell);
  core.name = 'polII:core';
  clamp.name = 'polII:clamp';
  body.add(core, clamp);
  const pivot = v3(-0.2, 0.05, -1.3); // charnière à l'arrière : la pince se relève et découvre le sillon
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift, 0.015);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    // pince : rotation autour d'un axe parallèle à l'ADN (ouverte = relevée de 20°)
    const open = 1 - smooth01(state.clamp ?? 1);
    clamp.quaternion.setFromAxisAngle(L.dnaAxis, -THREE.MathUtils.degToRad(20) * open);
    clamp.position.copy(pivot).sub(_pv.copy(pivot).applyQuaternion(clamp.quaternion));
  }
  update({});

  return {
    group, mesh: core, layout: L,
    update,
    anchor(name, state = cur, out = new THREE.Vector3()) {
      const p = L[name];
      if (!p?.isVector3) throw new Error(`polII : ancre inconnue « ${name} »`);
      bodyDrift(state, seed, drift, 0.015);
      return out.copy(p).applyQuaternion(drift.q).add(drift.p);
    },
    pickKey: 'molecules.items.rnaPolII',
    pickables: [[core, 'molecules.items.rnaPolII'], [clamp, 'molecules.items.rnaPolII']],
    dispose() { disposeObject(group); },
  };
}
