// Chapitre 2 — Maturation du pré-ARNm (noyau). PROVISOIRE : remplacé au jalon C2.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('processing'),
  seed: 120,
  actors: [
    { role: 'rnaPolII', info: 'rnaPolII', size: 1.8, emphasis: 'known' },
    { role: 'mrna', info: 'preMrna', size: 1.0, radii: [2.4, 0.5, 0.55], rot: [0.1, 0.4, 0.2] },
  ],
  membranes: [{ role: 'nuclearEnvelope', info: 'nuclearEnvelope', radius: 30, distance: 12, width: 1.3, height: 0.9 }],
});
