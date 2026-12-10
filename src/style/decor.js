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
const UP = new THREE.Vector3(0, 1, 0);

// Quatre familles de protéines cytoplasmiques anonymes (reprises du prototype).
const KINDS = [
  { id: 'globular', extent: 1.6, share: 0.32, geo: () => blobGeometry({ detail: 10, radii: [1, 0.85, 0.9], seed: 31, lobes: [{ dir: [1, 1, 0], amp: 0.25, width: 0.15 }, { dir: [-1, 0, 1], amp: 0.2, width: 0.12 }], bumps: [{ freq: 2.2, amp: 0.1 }, { freq: 5, amp: 0.035 }] }) },
  { id: 'dimer', extent: 2.2, share: 0.19, geo: () => blobGeometry({ detail: 10, radii: [1.35, 0.62, 0.7], seed: 37, lobes: [{ dir: [1, 0, 0], amp: 0.35, width: 0.15 }, { dir: [-1, 0, 0], amp: 0.35, width: 0.15 }], bumps: [{ freq: 2.5, amp: 0.1 }, { freq: 5.5, amp: 0.03 }] }) },
  { id: 'rod', extent: 2.5, share: 0.13, geo: () => blobGeometry({ detail: 9, radii: [0.36, 1.9, 0.36], seed: 41, bumps: [{ freq: 3.5, amp: 0.1 }] }) },
  { id: 'small', extent: 0.75, share: 0.36, geo: () => blobGeometry({ detail: 6, radii: [0.45, 0.42, 0.4], seed: 43, bumps: [{ freq: 3, amp: 0.15 }] }) },
];

/**
 * Crée le décor.
 * @param {object} style    l'API de src/style/index.js (matériaux par rôle)
 * @param {object} o
 * @param {number} [o.seed=1]
 * @param {number[]} [o.center=[0,0,0]]   centre de la scène
 * @param {number} [o.crowd=110]          nombre de molécules de foule
 * @param {number} [o.particles=650]      nombre de particules
 * @param {Array<object>} [o.views]       plans du chapitre : { position, target, fov?, aspect?, framing?, radius? }.
 *   Recommandé. La foule est placée DANS le champ de ces plans (comme le prototype) : la plupart
 *   entre 9 et 25 unités de la caméra, quelques molécules très floues de premier plan sur les bords,
 *   l'axe de visée dégagé jusqu'à ~13 unités et la neige marine hors de la tranche nette.
 *   framing = { x, y } : position écran de la cible (CameraRig.framing), pour viser l'image réelle.
 *   radius : rayon de la cible (défaut 2) ; rien ne se place dans le cône caméra -> cible.
 *   Hors premier plan, aucune molécule à moins de 10 unités d'une caméra dans son champ.
 * @param {Array<object>} [o.avoid]       volumes à laisser libres : { center: [x,y,z], radius }
 * @param {number} [o.foreground=4]       molécules de premier plan (avec views)
 * @param {number[]} [o.crowdRadius=[10, 42]] sans views : rayons min et max de la foule autour du centre
 * @param {number[]} [o.clearDirection]   sans views : direction (depuis le centre) de la caméra, gardée dégagée
 * @param {number} [o.clearAngle=0.75]    sans views : demi-angle (rad) du cône dégagé
 * @returns {{ group: THREE.Group, update(seconds:number, motion?:number):void, dispose():void }}
 */
export function createDecor(style, {
  seed = 1, center = [0, 0, 0], crowd = 110, particles = 650, crowdRadius = [10, 42],
  clearDirection = null, clearAngle = 0.75, views = null, avoid = [], foreground = 4,
} = {}) {
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'decor';
  const C = new THREE.Vector3(...center);
  const clear = clearDirection ? new THREE.Vector3(...clearDirection).normalize() : null;
  const cosClear = Math.cos(clearAngle);
  const dir = new THREE.Vector3();
  const avoidList = avoid.map((a) => ({ c: new THREE.Vector3(...a.center), r: a.radius }));
  const tooClose = (p, margin) => avoidList.some((a) => p.distanceTo(a.c) < a.r + margin);

  // Sans plans : point au hasard dans une coquille, hors du cône dégagé quand il est proche.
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

  // Avec plans : repère de chaque caméra, pour placer en coordonnées d'écran et tester le champ.
  const V = (views ?? []).map((v) => {
    const cam = new THREE.Vector3(...v.position), tgt = new THREE.Vector3(...v.target);
    const fwd = tgt.clone().sub(cam).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd);
    const tv = Math.tan(THREE.MathUtils.degToRad(v.fov ?? 34) / 2);
    const aspect = v.aspect ?? 16 / 9;
    const focusD = cam.distanceTo(tgt);
    const fr = v.framing ?? { x: 0, y: 0 };
    // décalage latéral de la caméra réelle (voir CameraRig : cadrage par translation)
    const shiftX = fr.x * focusD * tv * aspect, shiftY = fr.y * focusD * tv;
    // caméra réelle (décalée par le cadrage) et axe de visée vers la cible
    const real = cam.clone().addScaledVector(right, -shiftX).addScaledVector(up, -shiftY);
    const axis = tgt.clone().sub(real);
    const axisLen = axis.length();
    axis.normalize();
    return { cam, fwd, right, up, tv, aspect, focusD, shiftX, shiftY, real, axis, axisLen, radius: v.radius ?? 2 };
  });
  /** Point à la profondeur d, aux coordonnées écran (x, y) de l'image réelle du plan v. */
  const atScreen = (v, d, x, y) => v.cam.clone().addScaledVector(v.fwd, d)
    .addScaledVector(v.right, x * d * v.tv * v.aspect - v.shiftX)
    .addScaledVector(v.up, y * d * v.tv - v.shiftY);
  /** Coordonnées écran réelles et profondeur d'un point pour le plan v. */
  const toScreen = (v, p) => {
    const rel = p.clone().sub(v.cam);
    const d = rel.dot(v.fwd);
    return { d, x: (rel.dot(v.right) + v.shiftX) / (d * v.tv * v.aspect), y: (rel.dot(v.up) + v.shiftY) / (d * v.tv) };
  };
  // Axe de visée dégagé : rien entre l'objectif et la cible, jusqu'à ~13 unités.
  const blocksAView = (p, margin) => V.some((v) => {
    const s = toScreen(v, p);
    if (s.d <= 0.5 || s.d > v.focusD + 1) return false; // tout ce qui est devant la cible (≈ 9 à 13 u)
    const fx = (v.shiftX / (v.focusD * v.tv * v.aspect)), fy = v.shiftY / (v.focusD * v.tv);
    return Math.abs(s.x - fx) < 0.42 + margin / s.d && Math.abs(s.y - fy) < 0.5 + margin / s.d;
  });
  // Cône de visée : la silhouette de la cible vue de la caméra réelle, plus une marge.
  const inSightCone = (p, margin) => V.some((v) => {
    const rel = p.clone().sub(v.real);
    const t = rel.dot(v.axis);
    if (t <= 0.3 || t > v.axisLen + v.radius) return false;
    const lat = rel.addScaledVector(v.axis, -t).length();
    return lat < (v.radius * 1.3 * t) / v.axisLen + margin;
  });
  // Trop près d'une caméra et dans son champ (< 10 unités : masse floue de premier plan).
  const tooNearAView = (p, extent) => V.some((v) => {
    const s = toScreen(v, p);
    const m = extent / Math.max(s.d, 0.5);
    return s.d > 0 && s.d < 10 && Math.abs(s.x) < 1.05 + m / (v.tv * v.aspect) && Math.abs(s.y) < 1.05 + m / v.tv;
  });
  // Jamais dans la tranche nette d'un plan (± 2,5 unités autour de la cible) : une molécule de décor nette
  // montre ses facettes et vole l'attention à l'acteur.
  const inSharpSliceOf = (p, extent) => V.some((v) => {
    const s = toScreen(v, p);
    return Math.abs(s.d - v.focusD) < 2.5 + extent * 0.5 && Math.abs(s.x) < 1.15 && Math.abs(s.y) < 1.15;
  });
  const nearest = (p) => (V.length ? Math.min(1e3, ...V.map((v) => toScreen(v, p).d).filter((d) => d > 0)) : p.distanceTo(C));

  const crowdPos = (globalIndex, fg, extent) => {
    const v = V[globalIndex % V.length];
    let pos = null;
    for (let tries = 0; tries < 80; tries++) {
      if (fg) {
        // premier plan très flou, en partie hors cadre sur le bord droit ou dans un coin droit
        // (la gauche est sous le texte, le bas sous la barre de lecture)
        const edge = (globalIndex + tries) % 3;
        const d = R.range(4.5, 7);
        pos = edge === 0 ? atScreen(v, d, R.range(1.0, 1.15), R.range(-0.5, 0.6))
          : atScreen(v, d, R.range(0.7, 1.1), (edge === 1 ? 1 : -1) * R.range(0.95, 1.1));
      } else {
        const d = R.next() < 0.72 ? 9 + 16 * Math.pow(R.next(), 1.15) : R.range(25, 44);
        pos = atScreen(v, d, R.range(-1.15, 1.15), R.range(-1.1, 1.1));
      }
      if (tooClose(pos, extent + (fg ? 0.8 : 0.4)) || blocksAView(pos, extent + 0.4) || inSightCone(pos, extent + 0.5)) continue;
      if (!fg && (tooNearAView(pos, extent) || inSharpSliceOf(pos, extent))) continue;
      return pos;
    }
    // aucune place valide : au fond, derrière la cible du plan (au moins 6 unités : jamais dans la tranche nette ni
    // devant le sujet, même quand la caméra est loin, écran étroit) et hors des volumes à laisser libres
    for (let tries = 0; tries < 40; tries++) {
      pos = atScreen(v, Math.max(28, v.focusD + 6) + R.range(0, 12), R.range(-1, 1), R.range(-1, 1));
      if (!tooClose(pos, extent + 0.4)) return pos;
    }
    return pos;
  };

  const meshes = [];
  let globalIndex = 0;
  const fgKinds = [0, 1, 3, 0, 1, 3]; // familles des molécules de premier plan (pas de bâtonnet)
  KINDS.forEach((kind, ki) => {
    const fgCount = V.length ? fgKinds.slice(0, foreground).filter((k) => k === ki).length : 0;
    const count = Math.max(1, Math.round(crowd * kind.share)) + fgCount;
    const items = [];
    for (let i = 0; i < count; i++) {
      const pos = V.length ? crowdPos(globalIndex++, i < fgCount, kind.extent) : sample(crowdRadius[0], crowdRadius[1], 24);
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
    for (const it of items) it.near = nearest(it.pos);
    items.sort((a, b) => a.near - b.near);
    const mesh = style.instanced(kind.geo(), 'crowd', count, { instanceColors: true });
    // Variations autour de la teinte du lieu : surtout en clarté (rapport de luminance des couleurs
    // CROWD_09), avec 15 % seulement de leur écart de teinte. Sinon, sur un lieu chaud (granule), les
    // rapports par canal faits pour la foule bleutée de 09 donnent une foule multicolore.
    const mean = new THREE.Color(style.palette.crowd);
    const lumOf = (c) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    const col = new THREE.Color();
    items.forEach((it, i) => {
      col.set(CROWD_09[it.color]);
      const k = (lumOf(col) / lumOf(mean)) * it.shade;
      const hue = 0.15;
      col.setRGB(
        it.shade * (hue * col.r / mean.r + (1 - hue) * k / it.shade),
        it.shade * (hue * col.g / mean.g + (1 - hue) * k / it.shade),
        it.shade * (hue * col.b / mean.b + (1 - hue) * k / it.shade),
      );
      mesh.setColorAt(i, col);
    });
    mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    meshes.push({ mesh, items, count });
  });

  // À moins de `margin` unités du segment caméra -> acteur net (devant l'acteur) : une particule floue y
  // passerait devant l'acteur en disque clair.
  const nearSightLine = (p, margin) => V.some((v) => {
    const rel = p.clone().sub(v.real);
    const t = rel.dot(v.axis);
    if (t <= 0 || t >= v.axisLen) return false;
    return rel.addScaledVector(v.axis, -t).length() < margin;
  });
  // Neige marine : petites particules, plus denses au loin.
  const pItems = [];
  // Avec plans : jamais dans la tranche nette (sinon elles se lisent comme des bulles cerclées) :
  // premier plan < 5 unités (très flou) ou fond > 14 unités.
  const particlePos = (i) => {
    const v = V[i % V.length];
    let pos = null;
    for (let tries = 0; tries < 60; tries++) {
      const near = R.next() < 0.04;
      const d = near ? R.range(3, 5) : R.range(14, 42);
      // premier plan : juste au-delà des bords ; la dérive de la caméra les fait entrer par les côtés,
      // jamais au centre (un gros disque flou masquerait la cible)
      const x = near ? R.sign() * R.range(1.0, 1.25) : R.range(-1.2, 1.2), y = R.range(-1.2, 1.2);
      pos = atScreen(v, d, x, y);
      const inSharpSlice = V.some((w) => {
        const s = toScreen(w, pos);
        return s.d > 5 && s.d < Math.max(14, w.focusD + 3) && Math.abs(s.x) < 1.25 && Math.abs(s.y) < 1.25;
      });
      if (!inSharpSlice && !blocksAView(pos, near ? 1.5 : 0.6) && !tooClose(pos, 0.6) && !nearSightLine(pos, 9)) return pos;
    }
    // aucune place valide : au fond, derrière tout
    return atScreen(v, R.range(30, 40), R.range(-1, 1), R.range(-1, 1));
  };
  for (let i = 0; i < particles; i++) {
    pItems.push({
      pos: V.length ? particlePos(i) : sample(3, 40, 9), seed: hash32(seed, 99, i),
      amp: R.range(0.2, 0.6), scale: 0.025 + Math.pow(R.next(), 2.5) * 0.09, shade: R.range(0.5, 1.4),
    });
  }
  for (const it of pItems) it.near = nearest(it.pos);
  pItems.sort((a, b) => a.near - b.near);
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
