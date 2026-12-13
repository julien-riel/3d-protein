/**
 * Chromatine stylisée du noyau (décor du lieu « noyau », DIRECTION-ARTISTIQUE §4 : fibres floues indigo,
 * nucléosomes en perles), pour la plongée du chapitre 0 vers le gène INS.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createChromatin(style, {
 *     ends = [],             // [{ point: [x,y,z], dir: [x,y,z] }] : bouts d'une double hélice détaillée (le gène) d'où
 *                            // partent les bras de fibre « en collier de perles » (ADN de liaison + nucléosomes)
 *     armLength = 160,       // longueur de chaque bras (unités ; 0,18 unité par nm)
 *     beadSpacing = 3.6,     // pas des nucléosomes le long d'un bras (unités) — stylisé
 *     fibers = 14,           // fibres « de territoire » (épaisses, floues) autour du gène
 *     territoryRadius = 600, // rayon de la zone qu'elles occupent (unités)
 *     fiberRadius = 4,       // rayon d'une fibre de territoire (unités) — stylisé, grossi pour rester visible
 *     clear: { dir: [x,y,z], angle = 0.6, radius = 60, center = [0,0,0] },  // cône (demi-angle, rad) et sphère
 *                            // laissés libres autour du gène (center) : la caméra y plonge sans traverser de fibre
 *     look: { role = 'crowd', emphasis, fiberRole, fiberEmphasis } : rôle et emphase des bras (lien + perles) et des
 *                            // fibres de territoire ; par défaut décor (crowd). Plongée du chapitre 0 : ADN en acteur
 *                            // (rôle dnaCoding), pour que perles et fibres se détachent du fond du noyau
 *     fadeStart = 0,         // longueur (unités) sur laquelle le départ de chaque bras apparaît en fondu
 *     shareKey,              // facultatif : géométries des bras partagées sous cette clé (mêmes bouts, même graine)
 *     seed,
 *   }) → { group, arms: [{ group, linker, beads, centers, links }], territory, update(state), pickables, pickKey, dispose(),
 *          nearestFiberPoint(p, out), beadPoint(arm, i, out) }   (points d'ancrage d'étiquettes)
 *   state = { territory = true, armOffsets: [[x,y,z], …] } : fibres de territoire visibles ; déplacement de chaque
 *     bras (il suit le bout d'ADN auquel il est raccordé quand l'ADN glisse dans la polymérase)
 *
 * Tout est en classe décor (rôle crowd : teinte de la foule du lieu) : la chromatine est la matière du noyau,
 * pas un acteur. Nucléosome : perle de 11 nm (facts nucleosomeDiameter) ; histones non détaillées.
 * Forme, épaisseur et disposition des fibres sont stylisées (SCALE_CHEATS chromatinStylized) ; la position
 * du gène dans le noyau est arbitraire.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng, noise1 } from '../core/rng.js';
import { DNA, SIZES, nm } from './scale.js';
import { fact } from '../data/facts.js';
import { setInstance, disposeObject, sharedGeometry } from './util.js';
import { blobGeometry } from '../style/shapes.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _m = new THREE.Matrix4();

/** Marche aléatoire persistante (déterministe) : liste de points, pas `step`, à partir de p0 dans la direction d0. */
function walk(R, p0, d0, n, step, { turn = 0.35, keep = null } = {}) {
  const pts = [p0.clone()];
  const d = d0.clone().normalize();
  const p = p0.clone();
  const r = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    r.set(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1));
    d.addScaledVector(r, turn).normalize();
    if (keep) keep(p, d);
    p.addScaledVector(d, step);
    pts.push(p.clone());
  }
  return pts;
}

/** Tube bosselé le long de points (Catmull-Rom), relief déterministe le long des normales. */
function bumpyTube(pts, radius, { segments, radial = 7, seed = 1, bump = 0.18 }) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, segments, radius, radial, false);
  const p = g.attributes.position, nr = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const ring = Math.floor(i / (radial + 1)), k = i % (radial + 1);
    const b = 1 + bump * (0.7 * noise1(ring * 0.21 + k * 1.7, seed) + 0.3 * noise1(ring * 0.9 + k * 3.1, seed ^ 0x3c1));
    p.setXYZ(i, p.getX(i) + nr.getX(i) * radius * (b - 1), p.getY(i) + nr.getY(i) * radius * (b - 1), p.getZ(i) + nr.getZ(i) * radius * (b - 1));
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

export function createChromatin(style, {
  ends = [], armLength = 160, beadSpacing = 3.6, fibers = 14, territoryRadius = 600, fiberRadius = 4, look = {}, shareKey = null,
  clear = {}, seed = 141, fadeStart = 0,
} = {}) {
  const R = createRng(seed);
  const group = new THREE.Group();
  group.name = 'chromatin';
  const body = new THREE.Group();
  group.add(body);
  const clearDir = v3(...(clear.dir ?? [0, 0, 1])).normalize();
  const cosClear = Math.cos(clear.angle ?? 0.6);
  const clearR = clear.radius ?? 60;
  const clearC = v3(...(clear.center ?? [0, 0, 0])); // centre de la zone libre (le gène), repère du groupe

  // ── Bras « en collier de perles » partant des bouts du gène (un groupe par bras : il suit son bout d'ADN) ──
  const beadR = nm(SIZES.nucleosome.nm) / 2;
  const armOpts = look.emphasis ? { emphasis: look.emphasis } : {};
  // shareKey : géométries des bras partagées (deux chapitres en scène avec les mêmes bras : rien à reconstruire)
  const shared = (k, build) => (shareKey ? sharedGeometry(`${shareKey}:${k}`, build) : build());
  // nucléosome (revue D5 passe 4) : cœur d'histones en disque, l'ADN de liaison enroulé autour en superhélice gauche de
  // nucleosomeTurns tours (≈ 1,65), axe de l'ADN à 0,76 rayon de la particule (≈ 4,2 nm pour 11 nm), pas stylisé
  const wrapR = beadR * 0.76, wrapPitch = DNA.radius * 2.6, TURNS = fact('nucleosomeTurns').value;
  const coreR = wrapR - DNA.radius * 0.55, coreH = Math.max(beadR * 0.42, TURNS * wrapPitch * 0.5);
  const beadGeo = ends.length ? shared('bead:v2', () => blobGeometry({ detail: 6, seed: seed + 9, radii: [coreR, coreH, coreR], bumps: [{ freq: 2.2, amp: 0.07 }, { freq: 5, amp: 0.03 }] })) : null;
  const arms = ends.map((e, a) => {
    const p0 = v3(...e.point), d0 = v3(...e.dir).normalize();
    // les bras s'écartent du cône de la caméra (ils ne passent pas devant le gène)
    const keep = (p, d) => {
      if (p.length() > 1e-3 && p.clone().normalize().dot(clearDir) > cosClear * 0.9) d.addScaledVector(clearDir, -0.25).normalize();
    };
    const step = beadSpacing / 2;
    const pts = walk(R, p0, d0, Math.ceil(armLength / step), step, { turn: 0.28, keep });
    const arm = new THREE.Group();
    arm.name = `chromatin:arm${a}`;
    // nucléosomes : un tous les beadSpacing environ, après un premier tronçon d'ADN de liaison nu (même tirage
    // qu'avant) ; chacun écarté de la marche du rayon d'enroulement, l'ADN fait le tour de son cœur
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const L = curve.getLength();
    const list = [];
    for (let s = beadSpacing * 1.4; s < L - beadR; s += beadSpacing * R.range(0.85, 1.2)) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R.range(0, 6.3), R.range(0, 6.3), R.range(0, 6.3)));
      list.push({ s, p: curve.getPointAt(s / L), q });
    }
    // chemin de l'ADN : marche échantillonnée, chaque nucléosome remplacé par sa superhélice (entrée tangente à la
    // marche au milieu de l'enroulement : centre C = P + N·R, base (−N, T, A) directe, avance −pas·θ/2π : gauche)
    const path = [];
    const Lb = wrapR * 1.9, ds = step / 3, T = new THREE.Vector3(), Ax = new THREE.Vector3(), N = new THREE.Vector3();
    let k = 0;
    for (let s = 0; s <= L + 1e-6; s += ds) {
      while (k < list.length && s > list[k].s + Lb) k++;
      const bd = list[k];
      if (bd && s >= bd.s - Lb && s <= bd.s + Lb) {
        if (bd.done) continue;
        bd.done = true;
        curve.getTangentAt(bd.s / L, T);
        Ax.set(0, 1, 0).applyQuaternion(bd.q).addScaledVector(T, -Ax.dot(T));
        if (Ax.lengthSq() < 1e-6) Ax.set(T.y, -T.x, 0);
        Ax.normalize();
        N.crossVectors(Ax, T).normalize();
        const C = bd.p.clone().addScaledVector(N, wrapR);
        const nW = Math.ceil(TURNS * 26);
        for (let w = 0; w <= nW; w++) {
          const th = -TURNS * Math.PI + (2 * TURNS * Math.PI * w) / nW;
          path.push(C.clone().addScaledVector(N, -wrapR * Math.cos(th)).addScaledVector(T, wrapR * Math.sin(th)).addScaledVector(Ax, (-wrapPitch * th) / (2 * Math.PI)));
        }
        bd.p = C;
        bd.q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), Ax);
        continue;
      }
      path.push(curve.getPointAt(Math.min(1, s / L)));
    }
    const linker = style.mesh(shared(`linker:v2:${a}`, () => {
      const g = bumpyTube(path, DNA.radius * 0.95, { segments: path.length * 2, radial: 7, seed: seed + a, bump: 0.12 });
      // départ du bras en fondu (ADN de liaison lisse raccordé à une double hélice détaillée : pas de cylindre net) ;
      // longueur comptée le long du chemin
      if (fadeStart > 0) {
        // (anneaux du tube répartis en abscisse curviligne : TubeGeometry)
        const segs = path.length * 2, n = g.attributes.position.count, f = new Float32Array(n);
        let Lp = 0;
        for (let i = 1; i < path.length; i++) Lp += path[i].distanceTo(path[i - 1]);
        for (let i = 0; i < n; i++) { const x = (Math.floor(i / 8) / segs) * Lp / fadeStart; f[i] = x >= 1 ? 1 : x * x * (3 - 2 * x); }
        g.setAttribute('edgeFade', new THREE.BufferAttribute(f, 1));
      }
      return g;
    }), look.role ?? 'crowd', armOpts);
    linker.name = 'chromatin:linker';
    const beads = style.instanced(beadGeo, look.role ?? 'crowd', Math.max(1, list.length), armOpts);
    beads.name = 'chromatin:nucleosomes';
    list.forEach((b, i) => setInstance(beads, i, b.p, b.q, 1));
    beads.count = list.length;
    beads.instanceMatrix.needsUpdate = true;
    arm.add(linker, beads);
    body.add(arm);
    // centers : nucléosomes ; links : ADN de liaison à mi-chemin de deux nucléosomes voisins (repère du bras)
    const links = list.slice(0, -1).map((x, i) => curve.getPointAt((x.s + list[i + 1].s) / 2 / L));
    return { group: arm, linker, beads, centers: list.map((x) => x.p), links };
  });

  // ── Fibres de territoire : épaisses et floues, hors de la sphère et du cône libres ──
  const tGeos = [];
  const tPoints = []; // axes des fibres (repère du groupe) : points d'ancrage d'étiquettes
  const rel = new THREE.Vector3();
  const keepOut = (p, d) => {
    const r = p.length();
    if (r > territoryRadius) d.addScaledVector(p, -0.6 / r).normalize();                 // reste dans la zone (le noyau)
    rel.subVectors(p, clearC);
    const rc = rel.length();
    if (rc < clearR * 1.6) d.addScaledVector(rel, 0.8 / Math.max(rc, 1e-3)).normalize(); // s'écarte du gène
    else if (rel.normalize().dot(clearDir) > cosClear) d.addScaledVector(rel.sub(clearDir), 1.2).normalize();
  };
  const inClear = (p) => { rel.subVectors(p, clearC); return rel.length() < clearR * 1.6 || rel.normalize().dot(clearDir) > cosClear - 0.1; };
  for (let f = 0; f < fibers; f++) {
    let p0;
    // la moitié des fibres reste autour du gène (elles bordent la plongée), les autres parcourent tout le noyau
    const near = f % 2 === 0;
    for (let tries = 0; tries < 200; tries++) {
      const r = near ? clearR * R.range(1.7, 3.5) : territoryRadius * (0.25 + 0.7 * R.next());
      p0 = v3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize().multiplyScalar(r);
      if (near) p0.add(clearC);
      if (p0.length() < territoryRadius && !inClear(p0)) break;
    }
    const d0 = v3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1));
    const step = near ? clearR * 0.35 : territoryRadius * 0.05;
    const keep = near ? (p, d) => {
      keepOut(p, d);
      rel.subVectors(p, clearC);
      if (rel.length() > clearR * 5) d.addScaledVector(rel.normalize(), -0.7).normalize(); // reste près du gène
    } : keepOut;
    const pts = walk(R, p0, d0, 40, step, { turn: 0.45, keep });
    for (const q of pts) if (q.length() > territoryRadius) q.setLength(territoryRadius); // jamais hors de la zone
    tPoints.push(...pts);
    tGeos.push(bumpyTube(pts, fiberRadius * R.range(0.8, 1.25), { segments: 160, radial: 8, seed: seed + 20 + f, bump: 0.3 }));
  }
  let territory = null;
  // visibilité portée par un groupe : l'application règle celle des maillages (fondus de raccord)
  const territoryHolder = new THREE.Group();
  if (tGeos.length) {
    territory = style.mesh(mergeGeometries(tGeos), look.fiberRole ?? 'crowd', look.fiberEmphasis ? { emphasis: look.fiberEmphasis } : {});
    territory.name = 'chromatin:territory';
    tGeos.forEach((g) => g.dispose());
    territoryHolder.add(territory);
    body.add(territoryHolder);
  }

  function update(state = {}) {
    // chaque bras suit le bout d'ADN auquel il est raccordé (armOffsets : déplacement de ce bout) ;
    // pas d'agitation propre : le collier reste raccordé au gène
    const off = state.armOffsets;
    arms.forEach((a, i) => { const o = off?.[i]; if (o) a.group.position.set(o[0] ?? o.x, o[1] ?? o.y, o[2] ?? o.z); else a.group.position.set(0, 0, 0); });
    territoryHolder.visible = state.territory ?? true;
  }
  update({});

  const key = 'molecules.items.chromatin';
  return {
    group, arms, territory,
    update,
    /** Points d'axe des fibres de territoire (repère du groupe), lecture seule. */
    fiberPoints: tPoints,
    /** Point d'axe d'une fibre de territoire le plus proche de p (repère du groupe). */
    nearestFiberPoint(p, out = new THREE.Vector3()) {
      let best = null, bd = Infinity;
      for (const q of tPoints) { const d = q.distanceToSquared(p); if (d < bd) { bd = d; best = q; } }
      return best ? out.copy(best) : null;
    },
    /** Centre du nucléosome i du bras a (repère du bras). */
    beadPoint(a, i, out = new THREE.Vector3()) {
      const m = arms[a]?.beads;
      if (!m || i >= m.count) return null;
      m.getMatrixAt(i, _m);
      return out.setFromMatrixPosition(_m).add(arms[a].group.position);
    },
    pickKey: key,
    pickables: [...arms.flatMap((a) => [a.linker, a.beads]), territory].filter(Boolean).map((o) => [o, key]),
    dispose() { beadGeo?.dispose(); disposeObject(group); },
  };
}
