// Aléatoire et bruit déterministes : graine fixe, jamais de Math.random.
// Module pur (sans DOM ni WebGL) : il s'importe aussi sous Node pour les tests.
//
// Deux familles d'outils :
//  - sans état, fonction pure de leurs arguments : hash32, rand01, noise1, drift3.
//    À utiliser dans update(t) : même temps => même valeur, dans les deux sens de lecture.
//  - avec état : createRng(seed). Suite reproductible pour une même graine.
//    À utiliser seulement dans enter() (placement initial), jamais dans update(t).

/** Hachage entier 32 bits de plusieurs entiers (dérivé de murmur3 fmix). */
export function hash32(...ints) {
  let h = 0x9e3779b9;
  for (let i = 0; i < ints.length; i++) {
    let k = Math.imul(ints[i] | 0, 0xcc9e2d51);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, 0x1b873593);
    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = (Math.imul(h, 5) + 0xe6546b64) | 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Nombre pseudo-aléatoire dans [0, 1), fonction pure de (seed, i, j). */
export function rand01(seed, i = 0, j = 0) {
  return hash32(seed, i, j) / 4294967296;
}

/** Générateur à état (mulberry32) : suite reproductible pour une graine donnée. */
export function createRng(seed = 1) {
  let a = hash32(seed) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** Réel dans [a, b). */
    range: (lo, hi) => lo + (hi - lo) * next(),
    /** Entier dans [lo, hi]. */
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    /** Élément d'un tableau. */
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    /** Signe aléatoire. */
    sign: () => (next() < 0.5 ? -1 : 1),
  };
}

const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * Bruit de gradient 1D (Perlin), lisse, dans [-1, 1] environ.
 * Fonction pure de (x, seed) : idéale pour l'agitation brownienne d'un objet en fonction du temps.
 */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const g0 = rand01(seed, i) * 2 - 1;
  const g1 = rand01(seed, i + 1) * 2 - 1;
  const v0 = g0 * f;
  const v1 = g1 * (f - 1);
  return 2 * (v0 + (v1 - v0) * fade(f));
}

/**
 * Dérive brownienne 3D lisse, fonction pure du temps.
 * @param {number} time   temps en secondes
 * @param {number} seed   graine propre à l'objet
 * @param {number} amp    amplitude (unités de scène)
 * @param {number} freq   fréquence dominante (Hz)
 * @param {number[]} [out] tableau de sortie [x, y, z]
 */
export function drift3(time, seed, amp = 1, freq = 0.15, out = [0, 0, 0]) {
  // deux octaves, axes décorrélés par la graine
  for (let k = 0; k < 3; k++) {
    const s = hash32(seed, k);
    const x = time * freq;
    out[k] = amp * (0.75 * noise1(x, s) + 0.25 * noise1(x * 2.1 + 13.7, s ^ 0x5bd1e995));
  }
  return out;
}
