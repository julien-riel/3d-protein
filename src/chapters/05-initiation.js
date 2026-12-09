// Chapitre 5 — Initiation de la traduction (cytoplasme). PROVISOIRE : remplacé au jalon C3.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('initiation'),
  seed: 150,
  actors: [
    { role: 'mrna', info: 'mrna', size: 1.0, radii: [3.0, 0.32, 0.36], pos: [-1.5, -1.6, 1.4], rot: [0, 0, 0.05], focus: false },
    { role: 'ribosome40S', info: 'ribosome40S', size: 2.0, radii: [1.05, 0.55, 0.75], pos: [-0.6, -0.4, 0] },
    { role: 'ribosome60S', info: 'ribosome60S', size: 2.2, radii: [1.1, 0.8, 0.9], pos: [4.6, 1.8, -3.0] },
  ],
});
