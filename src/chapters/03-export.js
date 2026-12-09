// Chapitre 3 — Export par le pore nucléaire. PROVISOIRE : remplacé au jalon C2.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('export'),
  seed: 130,
  actors: [
    { role: 'nuclearPore', info: 'nuclearPore', kind: 'ring', size: 2.4, order: 8, pos: [0, 0, -1.5], rot: [-0.35, 0.25, 0] },
    { role: 'mrna', info: 'mrna', size: 0.9, radii: [1.1, 0.8, 0.9], pos: [-5.4, 1.6, 0.2] },
  ],
  membranes: [{ role: 'nuclearEnvelope', info: 'nuclearEnvelope', radius: 34, distance: 11, width: 1.3, height: 0.9 }],
});
