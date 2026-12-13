// Petites fonctions pures d'interpolation (sans DOM ni WebGL).

export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;

/** Rampe lissée d'Hermite : 0 avant a, 1 après b. */
export function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Accélération puis décélération (cubique). */
export const easeInOut = (x) => {
  x = clamp01(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

/**
 * Valeur d'une piste à clés, fonction pure du temps.
 * keys : [{ at: secondes, value: nombre | number[] }], triées par `at`.
 * Entre deux clés, transition de `duration` secondes qui commence à la clé (accélération puis décélération).
 * Avant la première clé : première valeur ; ensuite la valeur reste sur la dernière clé atteinte.
 * @param {number} instant  si vrai (mouvement réduit), les transitions sont instantanées.
 */
export function track(keys, seconds, duration = 1, instant = false) {
  if (!keys.length) return undefined;
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].at <= seconds) i++;
  const cur = keys[i];
  if (i === 0 || instant) return cur.value;
  // NB : mélange composante par composante. Pour une caméra, utiliser trackPose (direction sphérique).
  const prev = trackValueAt(keys, i - 1, cur.at, duration);
  const k = easeInOut((seconds - cur.at) / Math.max(1e-6, duration));
  return mixValue(prev, cur.value, k);
}

// Valeur exacte au début de la clé i (la transition précédente peut ne pas être finie).
function trackValueAt(keys, i, seconds, duration) {
  if (i === 0) return keys[0].value;
  const prev = trackValueAt(keys, i - 1, keys[i].at, duration);
  const k = easeInOut((seconds - keys[i].at) / Math.max(1e-6, duration));
  return mixValue(prev, keys[i].value, k);
}

function mixValue(a, b, k) {
  if (typeof a === 'number') return lerp(a, b, k);
  return a.map((v, j) => lerp(v, b[j], k));
}

// --- Mouvements de caméra (§5.3) -----------------------------------------------------------------
// Une pose guidée = { target: [x,y,z], dir: [x,y,z] (de la cible vers la caméra), dist }.
// La caméra regarde la cible : son orientation ne dépend que de `dir`. Interpoler `dir` sur la sphère
// (azimut et élévation, et non composante par composante) donne une vitesse angulaire bornée et connue d'avance.

/** Vitesse angulaire de pointe visée pour la caméra guidée (°/s) ; la limite du §5.3 est 30 °/s. */
export const CAMERA_MAX_RATE = 25;
/** Écart angulaire maximal entre deux plans consécutifs (°). */
export const CAMERA_MAX_SHOT_ANGLE = 60;
/** Durée minimale d'un mouvement de caméra entre deux plans (s). */
export const CAMERA_MIN_MOVE = 2.2;
// Rampe de Hermite : vitesse de pointe = 1,5 × vitesse moyenne.
const PEAK = 1.5;

const norm3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// Azimut (autour de l'axe vertical y) et élévation d'une direction.
const azEl = (a) => {
  const u = norm3(a);
  return [Math.atan2(u[0], u[2]), Math.asin(clamp(u[1], -1, 1))];
};
const wrapPi = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI));

/**
 * Rotation (radians) d'une caméra qui regarde le long de -a puis de -b, horizon gardé (lookAt) :
 * hypot(Δazimut, Δélévation). C'est la norme de la vitesse angulaire de la caméra quand la direction
 * est interpolée par slerpDir (rotation autour de la verticale + rotation autour de l'axe horizontal).
 */
export function angleBetween(a, b) {
  const [az0, el0] = azEl(a), [az1, el1] = azEl(b);
  return Math.hypot(wrapPi(az1 - az0), el1 - el0);
}

/**
 * Interpolation de deux directions sur la sphère, en azimut et élévation (plus court chemin) :
 * la caméra tourne à vitesse angulaire proportionnelle à la rampe, sans roulis. Résultat normé.
 */
export function slerpDir(a, b, k) {
  const [az0, el0] = azEl(a), [az1, el1] = azEl(b);
  const az = az0 + wrapPi(az1 - az0) * k, el = el0 + (el1 - el0) * k;
  const c = Math.cos(el);
  return [Math.sin(az) * c, Math.sin(el), Math.cos(az) * c];
}

/**
 * Durée d'un mouvement de caméra qui tourne de `angle` radians : au moins `minDuration`, et assez
 * longue pour que la vitesse angulaire de pointe ne dépasse pas `maxRate` (°/s).
 */
export function moveDuration(angle, { minDuration = CAMERA_MIN_MOVE, maxRate = CAMERA_MAX_RATE } = {}) {
  return Math.max(minDuration, (PEAK * angle * 180) / Math.PI / maxRate);
}

/** Pose intermédiaire : cible et distance linéaires, direction sphérique, même rampe k (0..1). */
export function mixPose(a, b, k) {
  return {
    target: [lerp(a.target[0], b.target[0], k), lerp(a.target[1], b.target[1], k), lerp(a.target[2], b.target[2], k)],
    dir: slerpDir(a.dir, b.dir, k),
    dist: lerp(a.dist, b.dist, k),
  };
}

/** Position de la caméra d'une pose : cible + dir × dist. */
export function posePosition(p) {
  const d = norm3(p.dir);
  return [p.target[0] + d[0] * p.dist, p.target[1] + d[1] * p.dist, p.target[2] + d[2] * p.dist];
}

/**
 * Pose guidée d'une piste de plans, fonction pure du temps.
 * keys : [{ at, target, dir, dist }] triées par `at`. Chaque mouvement commence à sa clé et dure
 * moveDuration(angle) (rampe de Hermite) : la vitesse angulaire de pointe reste sous `maxRate`.
 * Si une clé arrive avant la fin du mouvement précédent, le suivant part de la pose atteinte.
 * @returns {{ target, dir, dist, position }}
 */
export function trackPose(keys, seconds, { instant = false, minDuration = CAMERA_MIN_MOVE, maxRate = CAMERA_MAX_RATE } = {}) {
  if (!keys.length) return undefined;
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].at <= seconds) i++;
  const opts = { minDuration, maxRate };
  const pose = instant || i === 0 ? keys[i] : poseStep(keys, i, seconds, opts);
  const out = { target: pose.target.slice(), dir: norm3(pose.dir), dist: pose.dist };
  out.position = posePosition(out);
  return out;
}

// Pose au temps `seconds` pendant le mouvement qui mène à la clé i (i ≥ 1).
function poseStep(keys, i, seconds, opts) {
  const from = i === 1 ? keys[0] : poseStep(keys, i - 1, keys[i].at, opts);
  const to = keys[i];
  // (clé à vitesse propre : maxRate plus bas quand la cible se déplace aussi, revue D5 passe 2)
  const D = moveDuration(angleBetween(from.dir, to.dir), to.maxRate ? { ...opts, maxRate: Math.min(opts.maxRate, to.maxRate) } : opts);
  return mixPose(from, to, smoothstep(0, D, seconds - to.at));
}
