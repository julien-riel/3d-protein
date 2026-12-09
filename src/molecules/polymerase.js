/**
 * ARN polymérase II : pince (mâchoire et pince mobile) autour d'un sillon où passe l'ADN, canal de
 * sortie de l'ARN à l'arrière. Taille : 15–16 nm (facts polIISize), soit environ la moitié d'un ribosome.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   polIILayout() → ancres locales, pures :
 *     dnaAxis (+x : sens d'avancée, vers l'aval), activeSite, dnaPath[] (aval +x → amont, avec coude),
 *     rnaChannel[] (du site actif vers la sortie), rnaExit, rnaExitDir, clamp (pince mobile)
 *   createPolII(style, { seed }) → { group, mesh, layout, update(state), anchor(name, state?, out), pickables, dispose() }
 *   state = { time, motion, clamp = 1 (0 pince ouverte, 1 fermée sur l'ADN : la pince pivote légèrement) }
 *
 * Usage : poser l'ADN (createDna) sur layout.dnaPath et centrer la bulle sur activeSite ; faire sortir
 * l'ARN (createRna, anchor: 'threePrime') le long de layout.rnaChannel.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { SIZES, nm } from './scale.js';
import { meshSdf, ellipsoid, capsule, chain, smoothUnion, subtract, box } from './sdf.js';
import { sharedGeometry, disposeObject, bodyDrift, smooth01 } from './util.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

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

const BUMPS = [{ freq: 1.8, amp: 0.06 }, { freq: 4.5, amp: 0.035 }, { freq: 9.5, amp: 0.02, billow: true }];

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

export function createPolII(style, { seed = 61, emphasis = 'actor' } = {}) {
  const L = polIILayout();
  const coreGeo = sharedGeometry('polII:core', () => meshSdf(coreSdf(L), { bounds: [[-1.8, -1.75, -1.6], [1.6, 0.95, 1.45]], res: 64, bumps: BUMPS, seed: 61 }));
  const clampGeo = sharedGeometry('polII:clamp', () => meshSdf(clampSdf(L), { bounds: [[-1.6, -0.3, -1.3], [1.0, 1.15, 0.05]], res: 56, bumps: BUMPS, seed: 62 }));
  const group = new THREE.Group();
  group.name = 'polII';
  const body = new THREE.Group();
  group.add(body);
  const core = style.mesh(coreGeo, 'rnaPolII', { emphasis });
  const clamp = style.mesh(clampGeo, 'rnaPolII', { emphasis });
  core.name = 'polII:core';
  clamp.name = 'polII:clamp';
  body.add(core, clamp);
  const pivot = v3(-0.2, 0.1, -0.85);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift, 0.015);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    // pince : rotation autour d'un axe parallèle à l'ADN (ouverte = relevée de 0,35 rad)
    const open = 1 - smooth01(state.clamp ?? 1);
    clamp.quaternion.setFromAxisAngle(L.dnaAxis, -0.35 * open);
    clamp.position.copy(pivot).sub(pivot.clone().applyQuaternion(clamp.quaternion));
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
