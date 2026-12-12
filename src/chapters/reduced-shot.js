// Mouvement réduit (§5.4) : plan fixe d'une étape qui cadre le sujet net sur TOUTE l'étape. L'état d'un chapitre
// est une fonction pure du temps : on le pose à quelques instants de l'étape, on relève le point net et les
// points des acteurs proches (même profondeur, donc nets), puis la caméra cadre l'enveloppe de tous ces points.
// Si l'enveloppe ne tient pas dans un plan (brouillard du lieu, zone libre étroite), l'étape est coupée en
// plans fixes successifs, raccordés par un fondu de 200 ms (DIRECTION-ARTISTIQUE §5.4).
import * as THREE from 'three';

const _m = new THREE.Matrix4();
const NARROW_FOV = 52;
// dernier recours sur écran étroit, quand même un plan court ne tient pas sous le brouillard
const NARROW_FOV_MAX = 62;

/** Points (monde) des acteurs de `owners` à moins de `radius` de `focus` et à moins de `depth` de son plan net. */
function nearPoints(ctx, owners, focus, dir, radius, depth, out) {
  const inside = (o) => { for (let p = o; p; p = p.parent) if (owners.includes(p)) return true; return false; };
  const keep = (q) => {
    const dx = q.x - focus.x, dy = q.y - focus.y, dz = q.z - focus.z;
    if (dx * dx + dy * dy + dz * dz > radius * radius) return;
    if (Math.abs(dx * dir.x + dy * dir.y + dz * dir.z) > depth) return;
    out.push(q.clone());
  };
  for (const s of ctx.camera._subjects?.() ?? []) {
    if (!inside(s.object)) continue;
    if (s.object.isInstancedMesh) {
      const v = new THREE.Vector3();
      for (let i = 0; i < s.object.count; i++) {
        s.object.getMatrixAt(i, _m);
        if (Math.abs(_m.determinant()) < 1e-12) continue;
        keep(v.setFromMatrixPosition(_m).applyMatrix4(s.object.matrixWorld));
      }
    } else for (const q of s.points?.length ? s.points : [s.center]) keep(q);
  }
}

/**
 * Plans fixes d'une étape [s0, s1] : `pose(s)` pose la scène à l'instant s et renvoie le point net (monde) ;
 * `key` = { dir, dist } du plan d'origine (direction gardée, distance minimale). Échantillonne `n` instants,
 * garde le point net et les points proches, puis ctx.camera.fitShot ; coupe la plage en deux (jusqu'à `split`
 * fois) tant que l'enveloppe ne tient pas. Renvoie [{ from, shot }] (from : début du plan, secondes du
 * chapitre). La scène reste posée au dernier échantillon : l'appelant la repose à l'instant courant.
 */
// extra(s) : points à cadrer en plus à l'instant s (objet qui approche, hors du rayon du point net)
export function fitBeatShots(ctx, { owners, s0, s1, pose, key, n = 9, radius = 5, depth = 2.5, maxDist = 200, split = 3, extra = null }) {
  const dir = new THREE.Vector3(...key.dir).normalize();
  // écran étroit (portrait) : zone libre étroite au-dessus du panneau et distance bornée par le brouillard ; un
  // champ plus large y fait tenir le sujet entier (plan fixe seulement, sans mouvement de caméra)
  const fov = (ctx.camera.camera?.aspect ?? 1.6) < 1 ? NARROW_FOV : 34;
  const fitRange = (a, z, fv = fov) => {
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const s = a + ((z - a) * k) / n;
      const f = pose(s).clone();
      pts.push(f);
      nearPoints(ctx, owners, f, dir, radius, depth, pts);
      if (extra) pts.push(...extra(s));
    }
    return ctx.camera.fitShot(pts, dir, { minDist: key.dist, maxDist, fov: fv });
  };
  const parts = (a, z, depthLeft) => {
    const shot = fitRange(a, z);
    if (!shot.fits && depthLeft <= 0 && fov === NARROW_FOV) return [{ from: a, shot: fitRange(a, z, NARROW_FOV_MAX) }];
    if (shot.fits || depthLeft <= 0) return [{ from: a, shot }];
    const m = (a + z) / 2;
    return [...parts(a, m, depthLeft - 1), ...parts(m, z, depthLeft - 1)];
  };
  const list = parts(s0, s1, split);
  list[0].from = -Infinity;
  return list;
}

/** Plan fixe de l'instant s parmi les plans d'une étape. */
export const shotAt = (list, s) => list.reduce((cur, p) => (s >= p.from ? p : cur), list[0]).shot;
/** Instants des coupes internes (secondes du chapitre) de toutes les étapes déjà calculées. */
export const cutsOf = (fixed) => fixed.flatMap((l) => (l ?? []).slice(1).map((p) => p.from));
