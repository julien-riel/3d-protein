// Mouvement réduit : arrêts de la lecture (fonctions pures, testées). La lecture s'arrête `cut` s avant chaque
// frontière d'étape ou de chapitre. Une lecture lancée dans le voile d'une frontière (moins de `cut` s avant elle)
// ne la franchit pas jusqu'à l'arrêt suivant : elle s'arrête à l'entrée de l'étape suivante, voile levé (frontière
// d'étape : g + cut ; frontière de chapitre : instant d'entrée du chapitre, après son voile).

/**
 * @param {number[]} beatTimes      frontières d'étape (secondes de la piste, hors débuts de chapitre)
 * @param {number[]} chapterStarts  débuts de chapitre (sauf le premier)
 * @param {(g: number) => number} entryOf  instant d'entrée du chapitre qui commence en g (voile levé)
 * @param {number} cut
 * @returns {{ at: number, entry: number }[]} arrêts triés : `at` = g − cut, `entry` = entrée de l'étape suivante
 */
export function buildStops(beatTimes, chapterStarts, entryOf, cut) {
  const starts = new Set(chapterStarts);
  const out = [
    ...beatTimes.filter((g) => g > 0 && !starts.has(g)).map((g) => ({ at: g - cut, entry: g + cut })),
    ...chapterStarts.map((g) => ({ at: g - cut, entry: Math.max(g + cut, entryOf(g)) })),
  ];
  return out.sort((p, q) => p.at - q.at);
}

/**
 * Instant d'arrêt de la lecture partie de `before` (ou undefined : pas d'arrêt avant la fin).
 * Partie d'un arrêt ou d'au-delà : l'arrêt suivant. Partie du voile d'une frontière (entre son arrêt et l'entrée de
 * l'étape suivante) : l'entrée de l'étape suivante.
 */
export function stopAfter(stops, before, eps = 1e-6) {
  for (const s of stops) {
    if (before > s.at + eps && before < s.entry - eps) return s.entry; // dans le voile : entrée de l'étape suivante
    if (s.at > before + eps) return s.at;
  }
  return undefined;
}
