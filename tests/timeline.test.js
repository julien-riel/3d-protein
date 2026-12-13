// Ligne de temps (logique pure) et déterminisme de rng.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timeline, SPEEDS, formatTime } from '../src/core/timeline.js';
import { createRng, rand01, noise1, drift3, hash32 } from '../src/core/rng.js';
import { track, trackPose, angleBetween, moveDuration, CAMERA_MAX_RATE } from '../src/core/math.js';

// Chapitre factice : l'« image » est une fonction pure de t, plus un journal des appels.
function fakeChapter(id, duration, place, log) {
  const ch = {
    id, duration, place, frame: null,
    enter() { log.push(`enter:${id}`); },
    update(t, frame) { ch.frame = { t, seconds: frame.seconds, image: Math.sin(t * 17 + id.length) }; },
    exit() { log.push(`exit:${id}`); },
  };
  return ch;
}

function make(log = []) {
  const chapters = [
    fakeChapter('a', 10, 'nucleus', log),
    fakeChapter('b', 20, 'nucleus', log),
    fakeChapter('c', 5, 'pore', log),
    fakeChapter('d', 15, [[0, 'cytoplasm'], [0.5, 'erLumen']], log),
  ];
  return { tl: new Timeline(chapters), chapters, log };
}

test('durées et débuts cumulés', () => {
  const { tl } = make();
  assert.equal(tl.duration, 50);
  assert.deepEqual(tl.starts, [0, 10, 30, 35]);
});

test('locate : frontières et fin du film', () => {
  const { tl } = make();
  assert.equal(tl.locate(0).index, 0);
  assert.equal(tl.locate(9.999).index, 0);
  const b = tl.locate(10);
  assert.equal(b.index, 1);
  assert.equal(b.local, 0);
  const mid = tl.locate(20);
  assert.equal(mid.index, 1);
  assert.equal(mid.local, 0.5);
  const end = tl.locate(50);
  assert.equal(end.index, 3);
  assert.equal(end.local, 1);
  assert.equal(tl.locate(-5).index, 0);
  assert.equal(tl.locate(999).local, 1);
});

test('tick : avance seulement en lecture, multiplié par la vitesse', () => {
  const { tl } = make();
  tl.tick(1);
  assert.equal(tl.time, 0, 'en pause, le temps ne bouge pas');
  tl.play();
  tl.tick(1);
  assert.equal(tl.time, 1);
  tl.setSpeed(2);
  tl.tick(1);
  assert.equal(tl.time, 3);
  tl.setSpeed(0.5);
  tl.tick(1);
  assert.equal(tl.time, 3.5);
});

test('vitesse bornée de 0,5× à 2× et paliers', () => {
  const { tl } = make();
  tl.setSpeed(5);
  assert.equal(tl.speed, 2);
  tl.setSpeed(0.1);
  assert.equal(tl.speed, 0.5);
  tl.setSpeed(1);
  tl.stepSpeed(+1);
  assert.equal(tl.speed, 1.25);
  tl.stepSpeed(-1);
  tl.stepSpeed(-1);
  assert.equal(tl.speed, 0.75);
  for (let i = 0; i < 10; i++) tl.stepSpeed(+1);
  assert.equal(tl.speed, SPEEDS[SPEEDS.length - 1]);
});

test('passage au chapitre suivant pendant la lecture : exit puis enter, événement chapter', () => {
  const { tl, chapters, log } = make();
  const seen = [];
  tl.on('chapter', (i) => seen.push(i));
  tl.play();
  tl.sync({});
  assert.deepEqual(log, ['enter:a']);
  tl.tick(9.5);
  tl.sync({});
  tl.tick(1);
  tl.sync({});
  assert.deepEqual(log, ['enter:a', 'exit:a', 'enter:b']);
  assert.deepEqual(seen, [1]);
  assert.ok(Math.abs(chapters[1].frame.seconds - 0.5) < 1e-9);
});

test('fin du film : la lecture s\'arrête sur la dernière image', () => {
  const { tl } = make();
  let ended = 0;
  tl.on('end', () => ended++);
  tl.play();
  tl.tick(100);
  assert.equal(tl.time, 50);
  assert.equal(tl.playing, false);
  assert.equal(ended, 1);
  tl.play(); // relance depuis le début
  assert.equal(tl.time, 0);
});

test('glissement arrière : même instant => même état, par lecture ou par glissement', () => {
  const { tl, chapters, log } = make();
  // 1. on atteint t = 22,25 s par lecture image par image
  tl.play();
  tl.sync({});
  for (let i = 0; i < 89; i++) { tl.tick(0.25); tl.sync({}); }
  assert.ok(Math.abs(tl.time - 22.25) < 1e-9);
  const byPlay = { ...chapters[1].frame };
  // 2. on glisse loin devant, puis en arrière jusqu'au même instant
  tl.pause();
  tl.seek(47);
  tl.sync({});
  tl.seek(3);
  tl.sync({});
  tl.seek(22.25);
  tl.sync({});
  assert.deepEqual(chapters[1].frame, byPlay);
  // les chapitres traversés ont bien été quittés puis rouverts
  assert.deepEqual(log.slice(-6), ['exit:b', 'enter:d', 'exit:d', 'enter:a', 'exit:a', 'enter:b']);
});

test('glissement par-dessus plusieurs chapitres : seuls le sortant et l\'entrant sont appelés', () => {
  const { tl, log } = make();
  tl.sync({});
  tl.seek(40);
  tl.sync({});
  assert.deepEqual(log, ['enter:a', 'exit:a', 'enter:d']);
});

test('chapitre précédent / suivant', () => {
  const { tl } = make();
  tl.next();
  assert.equal(tl.index, 1);
  assert.equal(tl.time, tl.entryTime(1));
  tl.next();
  tl.next();
  assert.equal(tl.index, 3);
  tl.next();
  assert.equal(tl.time, 50, 'après le dernier chapitre : fin du film');
  tl.seek(30 + 0.9); // début du chapitre c
  tl.prev();
  assert.equal(tl.index, 1, 'au début d\'un chapitre, « précédent » remonte au chapitre d\'avant');
  tl.seek(25);
  tl.prev();
  assert.equal(tl.index, 1, 'au milieu d\'un chapitre, « précédent » revient à son début');
  assert.equal(tl.time, tl.entryTime(1));
  tl.goTo(0);
  tl.prev();
  assert.equal(tl.time, 0);
});

test('seek est borné', () => {
  const { tl } = make();
  tl.seek(-3);
  assert.equal(tl.time, 0);
  tl.seek(1e6);
  assert.equal(tl.time, 50);
});

test('ambiances : fondu continu et pur entre lieux', () => {
  const { tl } = make();
  assert.deepEqual(tl.placeWeights(5), { nucleus: 1 });
  assert.deepEqual(tl.placeWeights(20), { nucleus: 1 }, 'deux chapitres consécutifs au noyau : pas de fondu');
  const w = tl.placeWeights(30.9);
  assert.ok(w.nucleus > 0 && w.pore > 0);
  assert.ok(Math.abs(w.nucleus + w.pore - 1) < 1e-9);
  assert.deepEqual(tl.placeWeights(33), { pore: 1 });
  // changement de lieu à l'intérieur du chapitre d (à t = 0,5)
  assert.equal(tl.placeOf(42), 'cytoplasm');
  assert.equal(tl.placeOf(43), 'erLumen');
  // continuité : pas de saut à un changement de lieu
  const before = tl.placeWeights(30 - 1e-6);
  const after = tl.placeWeights(30 + 1e-6);
  assert.ok(Math.abs((before.nucleus ?? 0) - (after.nucleus ?? 0)) < 1e-3);
  // pureté : même temps => mêmes poids, quel que soit l'ordre des appels
  const a = tl.placeWeights(36.1);
  tl.placeWeights(2);
  assert.deepEqual(tl.placeWeights(36.1), a);
});

test('voile de transition entre chapitres', () => {
  const { tl } = make();
  assert.equal(tl.veilAt(0), 0, 'pas de voile au tout début');
  assert.equal(tl.veilAt(5), 0);
  assert.equal(tl.veilAt(10), 1, 'voile complet à la frontière');
  assert.ok(tl.veilAt(9.8) > 0 && tl.veilAt(9.8) < 1);
  assert.equal(tl.veilAt(tl.entryTime(1)), 0, 'aller à un chapitre ne tombe jamais sur une image voilée');
});

test('formatTime', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(65.4), '1:05');
});

test('track : pistes à clés, fonction pure du temps', () => {
  const keys = [{ at: 0, value: 0 }, { at: 2, value: 10 }, { at: 3, value: [0] }].slice(0, 2);
  assert.equal(track(keys, 1), 0);
  assert.equal(track(keys, 2), 0);
  assert.equal(track(keys, 3), 10);
  assert.ok(track(keys, 2.5) > 0 && track(keys, 2.5) < 10);
  assert.equal(track(keys, 2.5, 1, true), 10, 'mouvement réduit : transition instantanée');
  const v = [{ at: 0, value: [0, 0] }, { at: 1, value: [2, 4] }];
  assert.deepEqual(track(v, 5), [2, 4]);
});

test('rng : même graine => même suite', () => {
  const a = createRng(42), b = createRng(42), c = createRng(43);
  const sa = Array.from({ length: 50 }, () => a.next());
  const sb = Array.from({ length: 50 }, () => b.next());
  const sc = Array.from({ length: 50 }, () => c.next());
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((x) => x >= 0 && x < 1));
  const r = createRng(7);
  for (let i = 0; i < 200; i++) {
    const n = r.int(2, 5);
    assert.ok(n >= 2 && n <= 5 && Number.isInteger(n));
  }
});

test('rng : fonctions sans état, pures et bornées', () => {
  assert.equal(hash32(1, 2, 3), hash32(1, 2, 3));
  assert.notEqual(hash32(1, 2, 3), hash32(3, 2, 1));
  assert.equal(rand01(9, 4), rand01(9, 4));
  // le bruit à un instant ne dépend pas des appels faits avant (pas d'état caché)
  const x = noise1(3.7, 11);
  for (let i = 0; i < 100; i++) noise1(i * 0.37, 11);
  assert.equal(noise1(3.7, 11), x);
  // borné et continu
  let prev = noise1(0, 5);
  for (let t = 0.01; t < 20; t += 0.01) {
    const v = noise1(t, 5);
    assert.ok(Math.abs(v) <= 1.0001);
    assert.ok(Math.abs(v - prev) < 0.1, 'bruit continu');
    prev = v;
  }
  assert.equal(noise1(4, 5), 0, 'nul aux nœuds entiers (bruit de gradient)');
  // dérive 3D : déterministe, amplitude respectée
  const d1 = drift3(12.5, 99, 0.3, 0.2);
  const d2 = drift3(12.5, 99, 0.3, 0.2);
  assert.deepEqual(d1, d2);
  for (let t = 0; t < 60; t += 0.7) for (const v of drift3(t, 3, 0.3)) assert.ok(Math.abs(v) <= 0.31);
});

test('le code des chapitres et de la ligne de temps n\'utilise pas Math.random', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const files = [
    '../src/core/timeline.js', '../src/core/rng.js', '../src/core/math.js',
    ...(await readdir(new URL('../src/chapters/', import.meta.url))).filter((f) => f.endsWith('.js')).map((f) => `../src/chapters/${f}`),
  ];
  for (const f of files) {
    const src = await readFile(new URL(f, import.meta.url), 'utf8');
    assert.ok(!/Math\.random\s*\(/.test(src), `${f} appelle Math.random()`);
  }
});

test('le fondu d\'ambiance commence sous le voile de sortie, pas après la coupe', () => {
  const { tl } = make();
  // frontière b -> c (noyau -> pore) à 30 s ; voile de sortie de 0,8 s
  assert.deepEqual(tl.placeWeights(29.1), { nucleus: 1 }, 'avant le voile : lieu précédent intact');
  const w = tl.placeWeights(29.6);
  assert.ok(w.pore > 0 && w.pore < 0.2, 'le fondu a déjà commencé sous le voile');
  assert.ok(tl.veilAt(29.6) >= 0.5, 'et le voile couvre ce début');
  // un changement de lieu à l'intérieur d'un chapitre (d, t = 0,5) n'est pas avancé
  assert.deepEqual(tl.placeWeights(42.4), { cytoplasm: 1 });
  assert.ok(tl.placeWeights(42.6).erLumen > 0);
});

test('raccord sans voile entre deux chapitres du même lieu (overlap)', () => {
  const log = [];
  const chapters = [
    fakeChapter('a', 10, 'nucleus', log),
    fakeChapter('b', 20, 'nucleus', log),
    fakeChapter('c', 5, 'pore', log),
  ];
  const tl = new Timeline(chapters, { overlap: 3 });
  assert.equal(tl.isContinuous(1), true, 'noyau -> noyau');
  assert.equal(tl.isContinuous(2), false, 'noyau -> pore');
  assert.equal(tl.veilAt(10), 0, 'pas de voile sans changement de lieu');
  assert.equal(tl.veilAt(30), 1, 'voile au changement de lieu');
  const p = tl.presenceAt(11);
  assert.deepEqual(p.map((x) => x.index), [0, 1]);
  assert.ok(Math.abs(p[0].presence + p[1].presence - 1) < 1e-9);
  assert.deepEqual(tl.presenceAt(14).map((x) => x.index), [1], 'après le raccord : un seul chapitre');
  // pendant le raccord, le sortant reste en scène, figé sur sa dernière image
  tl.seek(11);
  tl.sync({});
  assert.deepEqual(log, ['enter:a', 'enter:b']);
  assert.equal(chapters[0].frame.t, 1);
  tl.seek(14);
  tl.sync({});
  assert.deepEqual(log, ['enter:a', 'enter:b', 'exit:a']);
  // aller au chapitre : à la fin du fondu du raccord (55 % de overlap, 1,8 s au plus), le sortant effacé
  assert.equal(tl.entryTime(1), 10 + 3 * 0.55);
  assert.equal(tl.presenceAt(tl.entryTime(1)).find((x) => x.outgoing).presence, 0);
  // sans overlap (mouvement réduit) : comportement d'origine
  assert.equal(new Timeline(chapters).isContinuous(1), false);
});

test('trackPose : direction sur la sphère, vitesse angulaire bornée', () => {
  const keys = [
    { at: 0, target: [0, 0, 0], dir: [0, 0.2, 1], dist: 10 },
    { at: 5, target: [4, 0, 0], dir: [1, 0.1, -0.2], dist: 14 },
    { at: 7, target: [0, 1, 0], dir: [-1, 0.3, 0.2], dist: 9 },
  ];
  let max = 0;
  let prev = trackPose(keys, 0);
  for (let t = 0.05; t < 16; t += 0.05) {
    const cur = trackPose(keys, t);
    max = Math.max(max, (angleBetween(prev.dir, cur.dir) * 180) / Math.PI / 0.05);
    prev = cur;
  }
  assert.ok(max <= CAMERA_MAX_RATE * 1.02, `vitesse de pointe ${max.toFixed(1)} °/s`);
  assert.ok(moveDuration(0) >= 2.2, 'au moins 2,2 s');
  // pureté : même instant, même pose
  assert.deepEqual(trackPose(keys, 6.3), trackPose(keys, 6.3));
  assert.deepEqual(trackPose(keys, 9, { instant: true }).target, [0, 1, 0]);
});

test('fondu entre lieux : voile visible au moins 1,6 s', () => {
  const { tl } = make();
  let on = 0;
  for (let t = 27; t < 33; t += 0.01) if (tl.veilAt(t) > 0) on += 0.01;
  assert.ok(on >= 1.6, `voile ${on.toFixed(2)} s`);
});
