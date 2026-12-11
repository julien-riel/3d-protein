// Chapitre 9 — Repliement (lumière du RE). PROVISOIRE : remplacé au jalon C6.
import { manifestEntry } from './manifest.js';
import { createPlaceholderChapter } from './placeholder.js';

export default createPlaceholderChapter({
  ...manifestEntry('folding'),
  seed: 190,
  // provisoire : ses formes ne prolongent pas la proinsuline du chapitre 8 ; coupe sous un voile presque complet
  cut: true,
  veilPeak: 0.985,
  actors: [
    { role: 'chainB', info: 'chainB', size: 1.3, radii: [1.3, 0.7, 0.7] },
    { role: 'cPeptide', info: 'cPeptide', size: 1.2, radii: [1.4, 0.6, 0.65] },
    { role: 'chainA', info: 'chainA', size: 1.1, radii: [1.1, 0.7, 0.7] },
  ],
  membranes: [{ role: 'erMembrane', info: 'erMembrane', radius: 24, distance: 10, width: 1.5, height: 1.0, lift: 2 }],
});
