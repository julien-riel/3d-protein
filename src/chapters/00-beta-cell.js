// Chapitre 0 — La cellule β (vue d'ensemble). PROVISOIRE : remplacé au jalon C1.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('betaCell'),
  seed: 100,
  actors: [
    { role: 'granuleMembrane', info: 'secretoryGranule', size: 1.5, radii: [1, 0.95, 1], core: { role: 'granuleCore', scale: 0.55 } },
    { role: 'nuclearEnvelope', info: 'nucleus', size: 2.6, radii: [1, 0.9, 0.95] },
    { role: 'granuleMembrane', info: 'secretoryGranule', size: 1.2, radii: [1, 0.95, 1], core: { role: 'granuleCore', scale: 0.55 } },
  ],
  shots: [0, 1, 2],
});
