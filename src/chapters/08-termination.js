// Chapitre 8 — Terminaison (RE). PROVISOIRE : remplacé au jalon C5.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('termination'),
  seed: 180,
  actors: [
    { role: 'sec61', info: 'sec61', kind: 'ring', size: 1.4, order: 3, rot: [-0.9, 0.2, 0] },
    { role: 'signalPeptide', info: 'signalPeptide', size: 0.8, radii: [1.4, 0.5, 0.5] },
  ],
  membranes: [{ role: 'erMembrane', info: 'erMembrane', radius: 26, distance: 8, width: 1.3, height: 0.8 }],
});
