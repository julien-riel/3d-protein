// Chapitre 7 — Adressage au RE (cytoplasme, face de la membrane du RE). PROVISOIRE : remplacé au jalon C5.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('erTargeting'),
  seed: 170,
  // provisoire : ses formes ne prolongent pas le 80S du chapitre 6 ; coupe sous un voile presque complet
  cut: true,
  veilPeak: 0.985,
  actors: [
    { role: 'srp', info: 'srp', size: 1.0, radii: [0.42, 1.9, 0.42], lobes: [{ dir: [1, 1, 0], amp: 0.5, width: 0.05 }], rot: [0, 0, 0.9] },
    { role: 'ribosome60S', info: 'ribosome60S', size: 2.2, radii: [1.1, 0.8, 0.9] },
    { role: 'sec61', info: 'sec61', kind: 'ring', size: 1.1, order: 3, rot: [-1.2, 0, 0] },
  ],
  membranes: [{ role: 'erMembrane', info: 'erMembrane', radius: 26, distance: 7, width: 1.3, height: 0.8, lift: -1 }],
});
