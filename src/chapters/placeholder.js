// Chapitre provisoire : quelques formes gélatineuses aux couleurs des acteurs du chapitre, une membrane
// si le lieu en a une, le décor du lieu, une dérive lente et un plan focal qui passe d'un acteur à l'autre.
// Aucune biologie détaillée : les vrais chapitres (phase C) remplacent chaque fichier un par un.
import * as THREE from 'three';
import { createRng, drift3, hash32, noise1 } from '../core/rng.js';
import { track, trackPose, angleBetween } from '../core/math.js';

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
export function createPlaceholderChapter({ id, duration, place, seed = 1, actors, membranes = [], shots, cut, veilPeak }) {
  let built = null;

  // Géométries : décrites par des fonctions pures (mêmes tirages que l'entrée), construites à l'avance
  // par prepare() quelques secondes avant la frontière, par petites tranches (pas d'à-coup à l'entrée).
  function specs() {
    const R = createRng(hash32(seed, 7));
    const n = actors.length;
    return actors.map((a, k) => {
      const size = a.size ?? 1.5;
      const pos = a.pos ? new THREE.Vector3(...a.pos) : new THREE.Vector3(
        (k - (n - 1) / 2) * 4.6 + R.range(-0.6, 0.6),
        R.range(-1.0, 1.0),
        [0, -3.2, 1.6, -1.6][k % 4] + R.range(-0.5, 0.5),
      );
      let geo;
      if (a.kind === 'ring') {
        geo = { fn: 'ringGeometry', p: { radius: size, tube: size * 0.3, order: a.order ?? 8, seed: hash32(seed, k) % 1000, relief: 1, tubularSegments: 192, radialSegments: 32 } };
      } else {
        // forme allongée (fuseau d'ARNm…) : bruit plus fin et plus marqué, sinon elle paraît lisse
        const rr = a.radii ?? [1, 0.82, 0.9];
        const elong = Math.max(...rr) / Math.min(...rr);
        const f = elong > 2 ? Math.sqrt(elong) * 0.75 : 1, amp = elong > 2 ? 1.35 : 1;
        geo = { fn: 'blobGeometry', p: {
          detail: elong > 2 ? 40 : 28, seed: hash32(seed, k) % 1000,
          radii: rr.map((r) => r * size),
          lobes: a.lobes ?? [
            { dir: [R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)], amp: 0.28 * size, width: 0.12 },
            { dir: [R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)], amp: 0.2 * size, width: 0.08 },
          ],
          bumps: [{ freq: 1.7 * f, amp: 0.08 * amp }, { freq: 4.3 * f, amp: 0.045 * amp }, { freq: 9 * f, amp: 0.008 * amp, billow: true }],
        } };
      }
      const rot0 = new THREE.Euler(R.range(-0.5, 0.5), R.range(0, Math.PI * 2), R.range(-0.4, 0.4));
      if (a.rot) rot0.set(...a.rot);
      const core = a.core ? { fn: 'blobGeometry', p: { detail: 18, seed: hash32(seed, k, 3) % 1000, radii: [size * a.core.scale, size * a.core.scale * 0.92, size * a.core.scale], bumps: [{ freq: 2.4, amp: 0.1 }, { freq: 7, amp: 0.05, billow: true }] } } : null;
      return { size, pos, rot0, geo, core };
    });
  }
  const membraneSpec = (m, l) => ({ fn: 'membraneGeometry', p: {
    radius: m.radius ?? 26, width: m.width ?? 1.4, height: m.height ?? 0.9,
    offset: l * (m.gap ?? 0.45), seed: hash32(seed, 50, l) % 1000,
  } });
  function allSpecs() {
    const out = [];
    for (const sp of specs()) { out.push(sp.geo); if (sp.core) out.push(sp.core); }
    membranes.forEach((m) => { for (let l = 0; l < (m.layers ?? 2); l++) out.push(membraneSpec(m, l)); });
    return out;
  }
  const keyOf = (g) => `${g.fn}:${JSON.stringify(g.p)}`;
  const prepared = new Map(); // clé -> géométrie construite à l'avance
  let steps = null;
  /** Géométrie d'une description : celle préparée à l'avance si elle existe (elle change de mains), sinon neuve. */
  function take(style, g) {
    const k = keyOf(g);
    const geo = prepared.get(k);
    if (geo) { prepared.delete(k); return geo; }
    return style.shapes[g.fn](g.p);
  }


  // Plans : chaque plan met au point un acteur ; la mise au point change 0,4 s avant la caméra (§3.5).
  // Le plan est choisi pour que : rien ne passe devant la cible, la caméra reste du côté concave
  // des membranes, aucun acteur ne tombe sous l'interface ni contre un bord, aucun autre acteur ne
  // remplisse l'image, la cible du plan suivant soit déjà dans la zone sûre, et la caméra ne tourne
  // pas de plus de 60° d'un plan au suivant. Premier et dernier plans regardent dans l'axe commun
  // (raccord sans voile avec les chapitres voisins du même lieu). Calculé pour l'image réelle
  // (recul sur écran étroit, rapport largeur/hauteur, cadrage) : recalculé par relayout().
  function planShots(ctx) {
    const b = built;
    const { items, center, viewDir, spheres } = b;
    const order = shots ?? items.map((it, k) => k).filter((k) => items[k].focusable);
    const span = duration / order.length;
    const keys = [], focusKeys = [], views = [];
    const seg = new THREE.Line3();
    const closest = new THREE.Vector3();
    const radiusOf = (o) => o.size * (o.kind === 'ring' ? 1.35 : 1.15);
    const fit = ctx.camera.camera ? Math.max(1, 0.75 / Math.max(0.2, ctx.camera.camera.aspect)) : 1;
    const halfW = Math.tan(THREE.MathUtils.degToRad(17)) * (ctx.camera.camera?.aspect ?? 16 / 9) * 0.9;
    let prev = null;
    order.forEach((k, s) => {
      const it = items[k];
      const next = order[s + 1];
      const dist = Math.max(8, it.size * 7.2);
      const at = s === 0 ? 0 : s * span;
      const orbit = 0.006 * (at + span / 2) * ctx.motion; // rotation lente au milieu du plan
      const ends = s === 0 || s === order.length - 1;
      const prefer = ends ? 0 : (s % 2 ? 0.34 : -0.34) + (k % 2 ? 0.08 : -0.08);
      let best = null;
      for (let c = 0; c <= 30; c++) {
        const az = prefer + (c % 2 ? 1 : -1) * Math.ceil(c / 2) * 0.12;
        for (const el of [0, 0.22, -0.18, 0.45]) {
          const dir = viewDir.clone().applyAxisAngle(UP, az);
          dir.applyAxisAngle(new THREE.Vector3().crossVectors(UP, dir).normalize(), -el).normalize();
          const realDist = dist * fit; // distance réelle de la caméra (recul sur écran étroit compris)
          seg.set(it.pos.clone().addScaledVector(dir, realDist), it.pos);
          let penalty = 0;
          items.forEach((o, j) => {
            if (j === k) return;
            seg.closestPointToPoint(o.pos, true, closest);
            penalty += Math.max(0, o.size * 1.5 + 0.8 - closest.distanceTo(o.pos));
            // pas d'autre acteur plus près de la caméra que la cible (gros flou de premier plan)
            penalty += 0.4 * Math.max(0, realDist + o.size - seg.start.distanceTo(o.pos));
          });
          for (const sp of spheres) {
            penalty += 2 * Math.max(0, seg.start.distanceTo(sp.c) - (sp.r - 4));
            // regarder vers la membrane (elle est derrière la scène), jamais le long de sa surface
            const away = _p.copy(sp.c).sub(center).normalize().dot(dir);
            penalty += 4 * Math.max(0, 0.55 - away);
            // sur toute la largeur de l'image, la membrane reste au-delà de la cible : jamais un pan de
            // membrane rasant au premier plan sur un côté
            const fwd = dir.clone().negate();
            const side = new THREE.Vector3().crossVectors(fwd, UP).normalize();
            const D = realDist + 2;
            for (const sx of [-1, 1]) {
              const q = seg.start.clone().addScaledVector(fwd, D).addScaledVector(side, sx * D * halfW);
              penalty += 2 * Math.max(0, q.distanceTo(sp.c) - (sp.r - 1));
            }
          }
          const camPos = it.pos.clone().addScaledVector(dir.clone().applyAxisAngle(UP, orbit), dist);
          // écart avec le plan précédent : au plus 60° (contrainte dure), sinon la caméra fouette
          const turn = prev ? THREE.MathUtils.radToDeg(angleBetween(dir.toArray(), prev.dir.toArray())) : 0;
          const frame = ctx.camera.scoreShot?.({
            position: camPos, target: it.pos,
            previous: prev ? { position: prev.camPos, target: prev.target } : undefined,
          }, items.map((o, j) => ({
            position: o.pos, radius: radiusOf(o), role: j === k ? 'target' : j === next ? 'next' : 'other',
          }))) ?? 0;
          const score = (turn > 60 ? 1e4 : 0) + penalty * 10 + frame * 4 + Math.abs(az - prefer) * (ends ? 8 : 1)
            + Math.abs(el) * 0.5 + turn * 0.01;
          if (!best || score < best.score) best = { score, dir, camPos };
        }
      }
      focusKeys.push({ at, value: it.pos.toArray() });
      // la caméra est stockée en direction depuis la cible + distance : la transition tourne autour, sans traverser
      keys.push({ at: s === 0 ? 0 : at + 0.4, target: it.pos.toArray(), dir: best.dir.toArray(), dist });
      views.push({ ...(ctx.camera.viewOf ? ctx.camera.viewOf({ position: best.camPos, target: it.pos })
        : { position: best.camPos.toArray(), target: it.pos.toArray() }), radius: radiusOf(it) });
      prev = { dir: best.dir, camPos: best.camPos, target: it.pos };
    });

    // Décor dans le champ des plans (foule entre 9 et 25 unités, premier plan flou sur les bords
    // seulement sur écran large : sur écran étroit, rien à moins de 9 unités dans le champ).
    b.decor?.dispose();
    const aspect = ctx.camera.camera?.aspect ?? 16 / 9;
    b.decor = ctx.style.createDecor({
      seed: hash32(seed, 99), center: center.toArray(), crowd: 130, views,
      foreground: aspect < 1 ? 0 : 4,
      avoid: items.map((o) => ({ center: o.pos.toArray(), radius: radiusOf(o) + 0.6 })),
    });
    b.group.add(b.decor.group);
    b.keys = keys;
    b.focusKeys = focusKeys;
  }

  const chapter = {
    id, duration, place, provisional: true, cut, veilPeak,

    enter(ctx) {
      const { style, root } = ctx;
      const group = new THREE.Group();
      group.name = `chapter:${id}`;
      root.add(group);
      const disposables = [];
      const items = [];

      // Disposition : acteurs étalés en x, profondeurs décalées pour que la mise au point ait du sens.
      const n = actors.length;
      specs().forEach((sp, k) => {
        const a = actors[k];
        const { size, pos, rot0 } = sp;
        const geo = take(style, sp.geo);
        const mesh = style.mesh(geo, a.role, { emphasis: a.emphasis });
        mesh.position.copy(pos);
        mesh.rotation.copy(rot0);
        group.add(mesh);
        disposables.push(geo, mesh.material);
        if (a.info) ctx.picking.register(mesh, `chapters.actors.${a.info}`);
        if (sp.core) {
          const cg = take(style, sp.core);
          const core = style.mesh(cg, a.core.role);
          mesh.add(core);
          disposables.push(cg, core.material);
          if (a.info) ctx.picking.register(core, `chapters.actors.${a.info}`);
        }
        items.push({ mesh, pos, rot0, size, kind: a.kind, seed: hash32(seed, k, 11), focusable: a.focus !== false });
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
          const geo = take(style, membraneSpec(m, l));
          const mesh = style.mesh(geo, m.role);
          // la calotte est centrée sur -z à `radius` du centre : on la recule de `distance` derrière la scène
          mesh.position.copy(center).add(new THREE.Vector3(0, m.lift ?? 0, (m.radius ?? 26) - (m.distance ?? 9)));
          mesh.rotation.set(m.tiltX ?? 0, m.tiltY ?? 0, 0);
          group.add(mesh);
          disposables.push(geo, mesh.material);
          if (m.info && l === 0) ctx.picking.register(mesh, `chapters.actors.${m.info}`);
        }
      }

      built = { group, items, decor: null, disposables, keys: [], focusKeys: [], center, viewDir, spheres, layout: '' };
      planShots(ctx);
    },

    /**
     * Construit à l'avance les géométries du chapitre, au plus `budget` ms par appel (à rappeler à chaque
     * image tant qu'il renvoie false). Sans effet sur l'image : enter() les reprend telles quelles.
     */
    prepare(ctx, budget = 4) {
      if (built) return true;
      const t0 = performance.now();
      steps ??= allSpecs().filter((g) => !prepared.has(keyOf(g)));
      while (steps.length) {
        const g = steps.shift();
        prepared.set(keyOf(g), ctx.style.shapes[g.fn](g.p));
        if (performance.now() - t0 > budget) break;
      }
      return steps.length === 0;
    },

    /** Mise en page changée (taille, cadrage) : plans et décor recalculés pour l'image réelle. */
    relayout(ctx) {
      if (built) planShots(ctx);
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
      // caméra : piste de plans à direction sphérique et vitesse angulaire bornée (core/math.js trackPose),
      // plus une très lente rotation autour de la cible ; mise au point : fonction pure de s
      const pose = trackPose(b.keys, s, { instant });
      const orbit = 0.006 * s * motion;
      _p.set(...pose.dir).multiplyScalar(pose.dist).applyAxisAngle(UP, orbit);
      const tg = pose.target;
      ctx.camera.setShot([tg[0] + _p.x, tg[1] + _p.y, tg[2] + _p.z], tg);
      ctx.camera.setFocus(track(b.focusKeys, s, 1.0, instant));
    },

    exit() {
      const b = built;
      if (!b) return;
      b.decor?.dispose();
      for (const d of b.disposables) d.dispose();
      steps = null;
      b.group.removeFromParent();
      built = null;
    },
  };
  return chapter;
}
