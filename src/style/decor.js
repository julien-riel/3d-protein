// Décor d'un lieu : foule moléculaire anonyme et neige marine (§2.7, §5.1).
// Placement tiré une fois (graine fixe) ; mouvement = fonction pure du temps.
import * as THREE from 'three';
import { blobGeometry } from './shapes.js';
import { CROWD_09 } from './palette.js';
import { createRng, drift3, noise1, hash32 } from '../core/rng.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _d = [0, 0, 0];

// Quatre familles de protéines cytoplasmiques anonymes (reprises du prototype).
const KINDS = [
  { id: 'globular', share: 0.32, geo: () => blobGeometry({ detail: 10, radii: [1, 0.85, 0.9], seed: 31, lobes: [{ dir: [1, 1, 0], amp: 0.25, width: 0.15 }, { dir: [-1, 0, 1], amp: 0.2, width: 0.12 }], bumps: [{ freq: 2.2, amp: 0.1 }, { freq: 6, amp: 0.07, billow: true }] }) },
  { id: 'dimer', share: 0.19, geo: () => blobGeometry({ detail: 10, radii: [1.35, 0.62, 0.7], seed: 37, lobes: [{ dir: [1, 0, 0], amp: 0.35, width: 0.15 }, { dir: [-1, 0, 0], amp: 0.35, width: 0.15 }], bumps: [{ freq: 2.5, amp: 0.1 }, { freq: 7, amp: 0.06, billow: true }] }) },
  { id: 'rod', share: 0.13, geo: () => blobGeometry({ detail: 9, radii: [0.36, 1.9, 0.36], seed: 41, bumps: [{ freq: 3.5, amp: 0.12 }, { freq: 8, amp: 0.08, billow: true }] }) },
  { id: 'small', share: 0.36, geo: () => blobGeometry({ detail: 6, radii: [0.45, 0.42, 0.4], seed: 43, bumps: [{ freq: 3, amp: 0.15 }] }) },
];

/**
 * Crée le décor.
 * @param {object} style    l'API de src/style/index.js (matériaux par rôle)
 * @param {object} o
 * @param {number} [o.seed=1]
 * @param {number[]} [o.center=[0,0,0]]   centre de la scène
 * @param {number} [o.crowd=110]          nombre de molécules de foule
 * @param {number} [o.particles=650]      nombre de particules
 * @param {number[]} [o.crowdRadius=[10, 42]] rayons min et max de la foule
 * @param {number[]} [o.clearDirection]   direction (depuis le centre) où se tient la caméra : on y garde la vue dégagée
 * @param {number} [o.clearAngle=0.75]    demi-angle (rad) du cône dégagé
 * @returns {{ group: THREE.Group, update(seconds:number, motion?:number):void, dispose():void }}
 */
export function createDecor(style, {
  seed = 1, center = [0, 0, 0], crowd = 110, particles = 650, crowdRadius = [10, 42],
  clearDirection = null, clearAngle = 0.75,
} = {}) {
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'decor';
  const C = new THREE.Vector3(...center);
  const clear = clearDirection ? new THREE.Vector3(...clearDirection).normalize() : null;
  const cosClear = Math.cos(clearAngle);
  const dir = new THREE.Vector3();

  // Point au hasard dans une coquille, hors du cône dégagé quand il est proche.
  const sample = (rMin, rMax, clearUpTo) => {
    for (let tries = 0; tries < 60; tries++) {
      dir.set(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1));
      if (dir.lengthSq() > 1 || dir.lengthSq() < 1e-4) continue;
      dir.normalize();
      const r = rMin + (rMax - rMin) * Math.pow(R.next(), 0.8);
      if (clear && r < clearUpTo && dir.dot(clear) > cosClear) continue;
      return dir.clone().multiplyScalar(r).add(C);
    }
    return dir.clone().multiplyScalar(rMax).add(C);
  };

  const meshes = [];
  KINDS.forEach((kind, ki) => {
    const count = Math.max(1, Math.round(crowd * kind.share));
    const items = [];
    for (let i = 0; i < count; i++) {
      const pos = sample(crowdRadius[0], crowdRadius[1], 24);
      items.push({
        pos, seed: hash32(seed, ki, i),
        amp: R.range(0.15, 0.4), freq: R.range(0.13, 0.31),
        axis: new THREE.Vector3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize(),
        rot0: new THREE.Quaternion().setFromEuler(new THREE.Euler(R.range(0, 6.3), R.range(0, 6.3), R.range(0, 6.3))),
        scale: R.range(0.55, kind.id === 'small' ? 1.45 : 1.3),
        color: R.int(0, 3), shade: R.range(0.75, 1.25),
      });
    }
    // les plus proches d'abord : réduire `count` retire les plus lointaines (§6.2, palier 4)
    items.sort((a, b) => a.pos.distanceTo(C) - b.pos.distanceTo(C));
    const mesh = style.instanced(kind.geo(), 'crowd', count, { instanceColors: true });
    const mean = new THREE.Color(style.palette.crowd);
    const col = new THREE.Color();
    items.forEach((it, i) => {
      col.set(CROWD_09[it.color]);
      col.setRGB(col.r / mean.r * it.shade, col.g / mean.g * it.shade, col.b / mean.b * it.shade);
      mesh.setColorAt(i, col);
    });
    mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    meshes.push({ mesh, items, count });
  });

  // Neige marine : petites particules, plus denses au loin.
  const pItems = [];
  for (let i = 0; i < particles; i++) {
    pItems.push({
      pos: sample(3, 40, 9), seed: hash32(seed, 99, i),
      amp: R.range(0.2, 0.6), scale: 0.025 + Math.pow(R.next(), 2.5) * 0.09, shade: R.range(0.5, 1.4),
    });
  }
  pItems.sort((a, b) => a.pos.distanceTo(C) - b.pos.distanceTo(C));
  const pGeo = new THREE.IcosahedronGeometry(1, 1);
  const pMesh = style.instanced(pGeo, 'particle', particles, { instanceColors: true });
  const pc = new THREE.Color();
  pItems.forEach((it, i) => pMesh.setColorAt(i, pc.setRGB(it.shade * 1.1, it.shade * 1.1, it.shade * 1.1)));
  pMesh.instanceColor.needsUpdate = true;
  group.add(pMesh);

  return {
    group,
    /** Position de chaque élément à l'instant `seconds` ; motion = 0 fige tout (mouvement réduit). */
    update(seconds, motion = 1) {
      const density = style.quality.decorScale;
      for (const { mesh, items, count } of meshes) {
        mesh.count = Math.max(1, Math.ceil(count * density));
        for (let i = 0; i < mesh.count; i++) {
          const it = items[i];
          drift3(seconds, it.seed, it.amp * motion, it.freq, _d);
          _p.set(it.pos.x + _d[0], it.pos.y + _d[1], it.pos.z + _d[2]);
          // rotation lente et irrégulière (au plus ≈ 0,06 rad/s), jamais à vitesse constante
          _q.setFromAxisAngle(it.axis, 1.6 * motion * noise1(seconds * 0.035, it.seed)).multiply(it.rot0);
          mesh.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(it.scale)));
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      pMesh.count = Math.max(1, Math.ceil(particles * density));
      for (let i = 0; i < pMesh.count; i++) {
        const it = pItems[i];
        drift3(seconds, it.seed, it.amp * motion, 0.12, _d);
        const rise = 0.3 * motion * noise1(seconds * 0.02, it.seed ^ 0x51ed);
        _p.set(it.pos.x + _d[0], it.pos.y + _d[1] + rise, it.pos.z + _d[2]);
        pMesh.setMatrixAt(i, _m.compose(_p, _q2.identity(), _s.setScalar(it.scale)));
      }
      pMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const { mesh } of meshes) { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }
      pGeo.dispose();
      pMesh.material.dispose();
      pMesh.dispose();
      group.removeFromParent();
    },
  };
}
