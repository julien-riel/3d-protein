// Chapitre provisoire : quelques formes gélatineuses aux couleurs des acteurs du chapitre, une membrane
// si le lieu en a une, le décor du lieu, une dérive lente et un plan focal qui passe d'un acteur à l'autre.
// Aucune biologie détaillée : les vrais chapitres (phase C) remplacent chaque fichier un par un.
import * as THREE from 'three';
import { createRng, drift3, hash32, noise1 } from '../core/rng.js';
import { track } from '../core/math.js';

const UP = new THREE.Vector3(0, 1, 0);
const _p = new THREE.Vector3();
const _d = [0, 0, 0];
const _d2 = [0, 0, 0];

/**
 * @param {object} o
 * @param {string} o.id
 * @param {number} o.duration
 * @param {string|Array} o.place
 * @param {number} [o.seed]
 * @param {Array<object>} o.actors     { role, info, size, radii?, lobes?, kind?: 'blob'|'ring', pos?, emphasis?, core?: { role, scale } }
 * @param {Array<object>} [o.membranes] { role, info, radius, width, height, distance, tiltX?, tiltY?, layers? }
 * @param {Array<number>} [o.shots]    ordre des acteurs mis au point (indices) ; par défaut tous, dans l'ordre
 */
export function createPlaceholderChapter({ id, duration, place, seed = 1, actors, membranes = [], shots }) {
  let built = null;

  const chapter = {
    id, duration, place, provisional: true,

    enter(ctx) {
      const { style, root } = ctx;
      const R = createRng(hash32(seed, 7));
      const group = new THREE.Group();
      group.name = `chapter:${id}`;
      root.add(group);
      const disposables = [];
      const items = [];

      // Disposition : acteurs étalés en x, profondeurs décalées pour que la mise au point ait du sens.
      const n = actors.length;
      actors.forEach((a, k) => {
        const size = a.size ?? 1.5;
        const pos = a.pos ? new THREE.Vector3(...a.pos) : new THREE.Vector3(
          (k - (n - 1) / 2) * 4.6 + R.range(-0.6, 0.6),
          R.range(-1.0, 1.0),
          [0, -3.2, 1.6, -1.6][k % 4] + R.range(-0.5, 0.5),
        );
        let geo;
        if (a.kind === 'ring') {
          geo = style.shapes.ringGeometry({ radius: size, tube: size * 0.3, order: a.order ?? 8, seed: hash32(seed, k) % 1000 });
        } else {
          geo = style.shapes.blobGeometry({
            detail: 28, seed: hash32(seed, k) % 1000,
            radii: (a.radii ?? [1, 0.82, 0.9]).map((r) => r * size),
            lobes: a.lobes ?? [
              { dir: [R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)], amp: 0.28 * size, width: 0.12 },
              { dir: [R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)], amp: 0.2 * size, width: 0.08 },
            ],
            bumps: [{ freq: 1.7, amp: 0.08 }, { freq: 4.3, amp: 0.045 }, { freq: 9, amp: 0.03, billow: true }],
          });
        }
        const mesh = style.mesh(geo, a.role, { emphasis: a.emphasis });
        mesh.position.copy(pos);
        const rot0 = new THREE.Euler(R.range(-0.5, 0.5), R.range(0, Math.PI * 2), R.range(-0.4, 0.4));
        if (a.rot) rot0.set(...a.rot);
        mesh.rotation.copy(rot0);
        group.add(mesh);
        disposables.push(geo, mesh.material);
        if (a.info) ctx.picking.register(mesh, `chapters.actors.${a.info}`);
        let core = null;
        if (a.core) {
          const cg = style.shapes.blobGeometry({ detail: 18, seed: hash32(seed, k, 3) % 1000, radii: [size * a.core.scale, size * a.core.scale * 0.92, size * a.core.scale], bumps: [{ freq: 2.4, amp: 0.1 }, { freq: 7, amp: 0.05, billow: true }] });
          core = style.mesh(cg, a.core.role);
          mesh.add(core);
          disposables.push(cg, core.material);
          if (a.info) ctx.picking.register(core, `chapters.actors.${a.info}`);
        }
        items.push({ mesh, pos, rot0, size, seed: hash32(seed, k, 11), focusable: a.focus !== false });
      });

      // Centre et direction de vue de base (caméra du côté +z, un peu au-dessus).
      const center = new THREE.Vector3();
      items.forEach((it) => center.add(it.pos));
      center.multiplyScalar(1 / n);
      const viewDir = new THREE.Vector3(0.18, 0.26, 1).normalize();

      // Membranes : voiles derrière la scène (jamais entre la caméra et l'acteur net).
      const spheres = []; // centre et rayon de chaque voile : la caméra doit rester du côté concave
      for (const m of membranes) {
        spheres.push({ c: center.clone().add(new THREE.Vector3(0, m.lift ?? 0, (m.radius ?? 26) - (m.distance ?? 9))), r: m.radius ?? 26 });
        const layers = m.layers ?? 2;
        for (let l = 0; l < layers; l++) {
          const geo = style.shapes.membraneGeometry({
            radius: m.radius ?? 26, width: m.width ?? 1.4, height: m.height ?? 0.9,
            offset: l * (m.gap ?? 0.45), seed: hash32(seed, 50, l) % 1000,
          });
          const mesh = style.mesh(geo, m.role);
          // la calotte est centrée sur -z à `radius` du centre : on la recule de `distance` derrière la scène
          mesh.position.copy(center).add(new THREE.Vector3(0, m.lift ?? 0, (m.radius ?? 26) - (m.distance ?? 9)));
          mesh.rotation.set(m.tiltX ?? 0, m.tiltY ?? 0, 0);
          group.add(mesh);
          disposables.push(geo, mesh.material);
          if (m.info && l === 0) ctx.picking.register(mesh, `chapters.actors.${m.info}`);
        }
      }

      const decor = style.createDecor({ seed: hash32(seed, 99), center: center.toArray(), clearDirection: viewDir.toArray() });
      root.add(decor.group);

      // Plans : chaque plan met au point un acteur ; la mise au point change 0,4 s avant la caméra (§3.5).
      const order = shots ?? items.map((it, k) => k).filter((k) => items[k].focusable);
      const span = duration / order.length;
      const camKeys = [], tgtKeys = [], focusKeys = [];
      const seg = new THREE.Line3();
      const closest = new THREE.Vector3();
      order.forEach((k, s) => {
        const it = items[k];
        const dist = Math.max(8, it.size * 7.2);
        // direction de vue : la plus proche de la direction préférée qui ne passe derrière aucun autre acteur
        const prefer = (s - (order.length - 1) / 2) * 0.32 + (k % 2 ? 0.12 : -0.12);
        let best = null;
        for (let c = 0; c <= 24; c++) {
          const az = prefer + (c % 2 ? 1 : -1) * Math.ceil(c / 2) * 0.12;
          for (const el of [0, 0.22, -0.18, 0.45]) {
            const dir = viewDir.clone().applyAxisAngle(UP, az);
            dir.applyAxisAngle(new THREE.Vector3().crossVectors(UP, dir).normalize(), -el).normalize();
            seg.set(it.pos.clone().addScaledVector(dir, dist), it.pos);
            let penalty = 0;
            items.forEach((o, j) => {
              if (j === k) return;
              seg.closestPointToPoint(o.pos, true, closest);
              penalty += Math.max(0, o.size * 1.5 + 0.8 - closest.distanceTo(o.pos));
              // pas d'autre acteur plus près de la caméra que la cible (gros flou de premier plan)
              penalty += 0.4 * Math.max(0, dist + o.size - seg.start.distanceTo(o.pos));
            });
            for (const sp of spheres) penalty += 2 * Math.max(0, seg.start.distanceTo(sp.c) - (sp.r - 4));
            const score = penalty * 10 + Math.abs(az - prefer) + Math.abs(el) * 0.5;
            if (!best || score < best.score) best = { score, dir };
          }
        }
        const dir = best.dir;
        const at = s === 0 ? 0 : s * span;
        focusKeys.push({ at, value: it.pos.toArray() });
        // la caméra est stockée en décalage depuis la cible (+ longueur) : la transition tourne autour, sans traverser
        camKeys.push({ at: s === 0 ? 0 : at + 0.4, value: [...dir.toArray(), dist] });
        tgtKeys.push({ at: s === 0 ? 0 : at + 0.4, value: it.pos.toArray() });
      });

      built = { group, items, decor, disposables, camKeys, tgtKeys, focusKeys };
    },

    update(t, frame, ctx) {
      const b = built;
      if (!b) return;
      const s = frame.seconds;
      const motion = ctx.motion;
      const instant = ctx.reducedMotion;
      // acteurs : agitation brownienne fine + dérive lente, rotation d'au plus 1° (§5.1)
      for (const it of b.items) {
        drift3(s, it.seed, 0.02 * motion, 0.15, _d);
        const slow = drift3(s, it.seed ^ 0xabc, 0.12 * motion, 0.035, _d2);
        it.mesh.position.set(it.pos.x + _d[0] + slow[0], it.pos.y + _d[1] + slow[1], it.pos.z + _d[2] + slow[2]);
        const wob = 0.017 * motion;
        it.mesh.rotation.set(
          it.rot0.x + wob * noise1(s * 0.12, it.seed),
          it.rot0.y + wob * noise1(s * 0.1, it.seed + 1),
          it.rot0.z + wob * noise1(s * 0.11, it.seed + 2),
        );
      }
      b.decor.update(s, motion);
      // caméra et mise au point, fonctions pures de s
      const tgt = track(b.tgtKeys, s, 2.2, instant);
      const off = track(b.camKeys, s, 2.2, instant);
      const orbit = 0.006 * s * motion; // très lente rotation autour de la cible
      _p.set(off[0], off[1], off[2]).normalize().multiplyScalar(off[3]).applyAxisAngle(UP, orbit);
      ctx.camera.setShot([tgt[0] + _p.x, tgt[1] + _p.y, tgt[2] + _p.z], tgt);
      ctx.camera.setFocus(track(b.focusKeys, s, 1.0, instant));
    },

    exit() {
      const b = built;
      if (!b) return;
      b.decor.dispose();
      for (const d of b.disposables) d.dispose();
      b.group.removeFromParent();
      built = null;
    },
  };
  return chapter;
}
