// Chapitre 10 — Maturation finale (Golgi, puis granule de sécrétion). PROVISOIRE : remplacé au jalon C6.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('finalMaturation'),
  seed: 200,
  actors: [
    { role: 'cPeptide', info: 'cPeptide', size: 1.1, radii: [1.4, 0.6, 0.65] },
    { role: 'chainB', info: 'chainB', size: 1.2, radii: [1.3, 0.7, 0.7] },
    { role: 'granuleMembrane', info: 'secretoryGranule', size: 1.7, radii: [1, 0.95, 1], core: { role: 'granuleCore', scale: 0.5 } },
  ],
  membranes: [
    { role: 'golgiMembrane', info: 'golgi', radius: 18, distance: 9, width: 1.2, height: 0.35, lift: 3, layers: 1 },
    { role: 'golgiMembrane', info: 'golgi', radius: 19.5, distance: 10.5, width: 1.25, height: 0.32, lift: 0.5, layers: 1 },
    { role: 'golgiMembrane', info: 'golgi', radius: 21, distance: 12, width: 1.3, height: 0.3, lift: -2, layers: 1 },
  ],
});
