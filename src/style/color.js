// Outils de couleur : OKLab / OKLCh (interpolation des ambiances sans passer par le gris) et
// inverse du rendu des tons ACES de three (un fond dessiné avant le rendu des tons arrive à
// l'écran avec exactement l'hex demandé). Module pur, sans WebGL.

const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

/** '#RRGGBB' -> [r, g, b] sRGB 0..1 */
export function hexToSrgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function srgbToHex([r, g, b]) {
  const h = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

export const srgbToLinear = (rgb) => rgb.map(srgbToLin);
export const linearToSrgb = (rgb) => rgb.map((c) => linToSrgb(Math.max(0, c)));

/** Linéaire sRGB -> OKLab [L, a, b] */
export function linearToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab -> linéaire sRGB */
export function oklabToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function oklabToOklch([L, a, b]) { return [L, Math.hypot(a, b), Math.atan2(b, a)]; }
export function oklchToOklab([L, C, h]) { return [L, C * Math.cos(h), C * Math.sin(h)]; }

export const hexToOklch = (hex) => oklabToOklch(linearToOklab(srgbToLinear(hexToSrgb(hex))));

/** Écart de teinte au-delà duquel le fondu passe par un milieu désaturé (OKLab linéaire). */
export const HUE_DETOUR_LIMIT = (100 * Math.PI) / 180;

/**
 * Interpolation OKLCh, teinte par le plus court chemin : un fondu vert -> lilas tourne
 * autour du cercle des teintes au lieu de traverser le gris. Au-delà de 100° d'écart (Golgi lilas ->
 * granule ambré), le plus court chemin traverserait une teinte étrangère aux deux lieux (le rouge) :
 * on interpole alors en OKLab, par un milieu désaturé.
 */
export function lerpOklch(a, b, t) {
  let ha = a[2], hb = b[2];
  // une couleur presque grise n'a pas de teinte : on prend celle de l'autre
  if (a[1] < 1e-4) ha = hb;
  if (b[1] < 1e-4) hb = ha;
  let dh = hb - ha;
  if (dh > Math.PI) dh -= 2 * Math.PI;
  if (dh < -Math.PI) dh += 2 * Math.PI;
  if (Math.abs(dh) > HUE_DETOUR_LIMIT && a[1] > 0.01 && b[1] > 0.01) {
    const A = oklchToOklab(a), B = oklchToOklab(b);
    const m = oklabToOklch([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
    m[1] *= 1 - 0.75 * Math.sin(Math.PI * t); // milieu presque gris : aucune teinte étrangère ne se lit
    return m;
  }
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ha + dh * t];
}

/**
 * Mélange pondéré de couleurs OKLCh ({ lch, w }[]), par interpolations successives.
 * Pour deux couleurs, c'est exactement lerpOklch.
 */
export function mixOklch(list) {
  let acc = null, total = 0;
  for (const { lch, w } of list) {
    if (!(w > 0)) continue;
    if (!acc) { acc = lch.slice(); total = w; continue; }
    total += w;
    acc = lerpOklch(acc, lch, w / total);
  }
  return acc ?? [0, 0, 0];
}

export const oklchToLinear = (lch) => oklabToLinear(oklchToOklab(lch)).map((c) => Math.max(0, c));

// --- Inverse du rendu des tons ACES de three (tonemapping_pars_fragment, r187) ---
// Matrices écrites ligne par ligne (les mat3 GLSL de three sont données colonne par colonne).
const ACES_IN = [
  [0.59719, 0.35458, 0.04823],
  [0.07600, 0.90834, 0.01566],
  [0.02840, 0.13383, 0.83777],
];
const ACES_OUT = [
  [1.60475, -0.53108, -0.07367],
  [-0.10208, 1.10813, -0.00605],
  [-0.00327, -0.07276, 1.07602],
];

function invert3(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}
const mul3 = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);

export const ACES_IN_INV = invert3(ACES_IN);
export const ACES_OUT_INV = invert3(ACES_OUT);

/** Inverse de RRTAndODTFit, pour une composante (racine positive). */
function rrtInv(y) {
  const A = 0.983729 * y - 1, B = 0.432951 * y - 0.0245786, C = 0.238081 * y + 0.000090537;
  if (Math.abs(A) < 1e-9) return -C / B;
  const disc = Math.max(0, B * B - 4 * A * C);
  return (-B - Math.sqrt(disc)) / (2 * A);
}

/** ACES de three, pour vérifier l'inverse. */
export function acesForward(lin, exposure) {
  const v = mul3(ACES_IN, lin.map((c) => (c * exposure) / 0.6));
  const r = v.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081));
  return mul3(ACES_OUT, r).map((c) => Math.min(1, Math.max(0, c)));
}

/**
 * Couleur linéaire à donner AVANT le rendu des tons pour obtenir `lin` (linéaire) à l'écran.
 * @param {number[]} lin  couleur voulue à l'écran, linéaire sRGB (0..~0,9)
 * @param {number} exposure
 */
export function acesInverse(lin, exposure) {
  const v = mul3(ACES_OUT_INV, lin.map((c) => Math.min(0.95, c)));
  const x = v.map((y) => Math.max(0, rrtInv(Math.max(0, y))));
  return mul3(ACES_IN_INV, x).map((c) => Math.max(0, (c * 0.6) / exposure));
}

/** Clarté OKLab d'un hex (pour les vérifications §4 : fonds ≤ 0,35). */
export const oklabL = (hex) => linearToOklab(srgbToLinear(hexToSrgb(hex)))[0];
