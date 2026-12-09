// Chapitre 4 — Charge des ARNt (cytoplasme). PROVISOIRE : remplacé au jalon C3.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

const L_SHAPE = [
  { dir: [0, 1, 0], amp: 0.6, width: 0.06 },
  { dir: [-1, 0.9, 0], amp: 0.55, width: 0.05 },
];

export default createPlaceholderChapter({
  ...manifestEntry('trnaCharging'),
  seed: 140,
  actors: [
    { role: 'trna', info: 'trna', size: 1.2, radii: [0.55, 1.1, 0.45], lobes: L_SHAPE },
    { role: 'trna', info: 'trna', size: 1.0, radii: [0.55, 1.1, 0.45], lobes: L_SHAPE },
  ],
});
