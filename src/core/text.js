// Outils de texte sans DOM (recherche du glossaire, découpage des longues simplifications), testés à part.

/** Clé de recherche insensible à la casse, aux accents et aux ligatures (« coeur » trouve « cœur »). */
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae');

/**
 * Passage trouvé dans `text` pour la requête déjà repliée `q` (fold), en indices du texte d'origine : [début, fin[,
 * ou null. Sert à surligner le passage (recherche du glossaire).
 */
export function findFolded(text, q) {
  if (!q) return null;
  let f = '';
  const at = []; // indice d'origine de chaque caractère replié
  for (let i = 0; i < text.length; i++) {
    const part = fold(text[i]);
    for (let j = 0; j < part.length; j++) at.push(i);
    f += part;
  }
  const k = f.indexOf(q);
  if (k < 0) return null;
  return [at[k], at[k + q.length - 1] + 1];
}

/**
 * Texte long découpé en idées : une phrase par puce (le texte n'est pas changé, seulement coupé entre deux
 * phrases). Au-delà de `min` caractères seulement ; renvoie [texte] sinon.
 */
export function splitIdeas(text, min = 280) {
  if (text.length <= min) return [text];
  const parts = text.split(/(?<=[.!?])\s+(?=[\p{Lu}«“(])/u).map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts : [text];
}
