// Chapitre 6 — Élongation (cytoplasme). PROVISOIRE : remplacé au jalon C4.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('elongation'),
  seed: 160,
  // provisoire : ses formes ne prolongent pas le 80S du chapitre 5 ; coupe sous un voile presque complet
  // (aucun objet ne saute d'une image à l'autre) au lieu d'un raccord sans voile
  cut: true,
  veilPeak: 0.985,
  actors: [
    { role: 'ribosome60S', info: 'ribosome60S', size: 2.3, radii: [1.1, 0.75, 0.9], pos: [0, 1.1, -0.6] },
    { role: 'ribosome40S', info: 'ribosome40S', size: 2.0, radii: [1.05, 0.5, 0.75], pos: [0.1, -1.4, -0.3], focus: false },
    { role: 'trna', info: 'trna', size: 1.0, radii: [0.55, 1.1, 0.45], pos: [4.8, 1.6, 1.8], lobes: [{ dir: [0, 1, 0], amp: 0.6, width: 0.06 }, { dir: [-1, 0.9, 0], amp: 0.55, width: 0.05 }] },
  ],
});
