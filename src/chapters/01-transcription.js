// Chapitre 1 — Transcription (noyau). PROVISOIRE : remplacé au jalon C1.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('transcription'),
  seed: 110,
  actors: [
    { role: 'dnaTemplate', info: 'templateStrand', size: 1.0, radii: [2.6, 0.42, 0.42], rot: [0, 0.3, 0.1] },
    { role: 'rnaPolII', info: 'rnaPolII', size: 1.9 },
    { role: 'dnaCoding', info: 'codingStrand', size: 1.0, radii: [2.6, 0.32, 0.32], rot: [0, -0.2, -0.1] },
  ],
  membranes: [{ role: 'nuclearEnvelope', info: 'nuclearEnvelope', radius: 30, distance: 12, width: 1.3, height: 0.9 }],
});
