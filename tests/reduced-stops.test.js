// Mouvement réduit : arrêts de la lecture à chaque frontière d'étape et de chapitre (src/core/reduced-stops.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStops, stopAfter } from '../src/core/reduced-stops.js';

const CUT = 0.1;
const stops = buildStops([10, 20, 30], [30, 50], (g) => g + 1.5, CUT);

test('arrêt avant chaque frontière, lecture reprise depuis un arrêt jusqu’au suivant', () => {
  assert.deepEqual(stops.map((s) => +s.at.toFixed(2)), [9.9, 19.9, 29.9, 49.9]);
  assert.equal(stopAfter(stops, 0), 9.9);
  assert.equal(+stopAfter(stops, 9.9).toFixed(2), 19.9); // reprise depuis l'arrêt : étape suivante en entier
  assert.equal(+stopAfter(stops, 12).toFixed(2), 19.9);
  assert.equal(stopAfter(stops, 60), undefined);
});

test('lecture lancée dans les 0,1 s avant une frontière : arrêt à l’entrée de l’étape suivante, voile levé', () => {
  assert.equal(+stopAfter(stops, 9.95).toFixed(2), 10.1); // frontière d'étape : g + CUT
  assert.equal(+stopAfter(stops, 10.05).toFixed(2), 10.1);
  assert.equal(+stopAfter(stops, 29.95).toFixed(2), 31.5); // frontière de chapitre : instant d'entrée
  assert.equal(+stopAfter(stops, 31.5).toFixed(2), 49.9); // depuis l'entrée : arrêt suivant
});

test('aucune frontière franchie en une image, quel que soit le départ', () => {
  for (let before = 0; before < 55; before += 0.013) {
    const s = stopAfter(stops, before);
    if (s === undefined) continue;
    // entre le départ et l'arrêt, aucun autre arrêt complet (g − CUT) n'est sauté
    const skipped = stops.filter((x) => x.at > before + 1e-6 && x.at < s - 1e-6);
    assert.equal(skipped.length, 0, `départ ${before.toFixed(3)} : arrêt ${s}, sautés ${skipped.map((x) => x.at)}`);
  }
});
