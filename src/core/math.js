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
