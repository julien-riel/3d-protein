// Outils de texte sans DOM (recherche du glossaire, découpage des longues simplifications), testés à part.

/** Clé de recherche insensible à la casse, aux accents et aux ligatures (« coeur » trouve « cœur »). */
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae');

/**
 * Texte long découpé en idées : une phrase par puce (le texte n'est pas changé, seulement coupé entre deux
 * phrases). Au-delà de `min` caractères seulement ; renvoie [texte] sinon.
 */
export function splitIdeas(text, min = 280) {
  if (text.length <= min) return [text];
  const parts = text.split(/(?<=[.!?])\s+(?=[\p{Lu}«“(])/u).map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts : [text];
}
