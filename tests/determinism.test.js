// « Le temps commande tout » sans navigateur : la scène (objets, caméra, ordre de dessin des objets
// transparents) à l'instant t ne dépend pas du chemin suivi pour y arriver (lecture, saut depuis le début,
// depuis la fin, depuis un autre instant). Reproduit la boucle de src/main.js (step) sans rendu WebGL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

// OrbitControls (camera-rig) a besoin d'un élément DOM : bouchon minimal.
globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
const fakeDom = () => {
  const doc = { addEventListener() {}, removeEventListener() {} };
  return { addEventListener() {}, removeEventListener() {}, style: {}, ownerDocument: doc };
};

const { CameraRig } = await import('../src/core/camera-rig.js');
const { Timeline } = await import('../src/core/timeline.js');
const { style } = await import('../src/style/index.js');
const { default: betaCell } = await import('../src/chapters/00-beta-cell.js');
const { default: transcription } = await import('../src/chapters/01-transcription.js');
const { default: processing } = await import('../src/chapters/02-processing.js');
const { default: exportChapter } = await import('../src/chapters/03-export.js');

const f = (v) => (Object.is(v, -0) ? 0 : v).toFixed(9);

/** Application réduite : mêmes appels que step() de src/main.js (sans focusState ni rendu). */
function makeApp() {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(34, 1440 / 900, 0.1, 140);
  const rig = new CameraRig(camera, fakeDom());
  rig.setFraming({ x: 0.3, y: 0 });
  rig.setUiZones([[-1, -1, -0.35, 1], [-1, -1, 1, -0.82]]);
  rig.setSubjects(() => {
    const out = [];
    root.traverseVisible((o) => {
      if (!o.isMesh || !(o.material?.userData?.mask >= 1)) return;
      if ((o.material.uniforms?.uFade?.value ?? 1) < 0.5) return;
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const s = (o.isInstancedMesh ? o.boundingSphere : g.boundingSphere).clone().applyMatrix4(o.matrixWorld);
      if (s.radius > 0 && s.radius < 1e3) out.push({ center: s.center, radius: s.radius, object: o });
    });
    return out;
  });
  const chapters = [betaCell, transcription, processing, exportChapter];
  const timeline = new Timeline(chapters, { veilIn: 1.0, veilOut: 0.8, placeBlend: 1.8, overlap: 5.5 });
  // calque d'étiquettes : enregistre ce que les chapitres y écrivent (fait partie de l'empreinte)
  let overlayLog = [];
  const r = (v) => (v && typeof v === 'object' && 'x' in v ? [v.x, v.y, v.z] : v).map?.(f).join(',') ?? String(v);
  const overlay = {
    label(p, text, o = {}) { overlayLog.push(`label|${r(p)}|${text}|${JSON.stringify(o)}`); },
    labelAmong(pts, text, o = {}) { overlayLog.push(`among|${pts.length}|${text}|${JSON.stringify(o)}`); },
    scale(v) { overlayLog.push(`scale|${f(v)}`); },
    note(text) { overlayLog.push(`note|${text}`); },
    sequence(o) { overlayLog.push(`seq|${JSON.stringify(o)}`); },
  };
  const inert = { label() {}, labelAmong() {}, scale() {}, note() {}, sequence() {} };
  const ctx = {
    root, style, camera: rig, picking: { register() {} }, overlay, motion: 1, reducedMotion: false,
    t: (k, p) => (p ? `${k}${JSON.stringify(p)}` : k), formatNumber: (n) => String(n),
  };
  ctx.outgoing = Object.create(ctx, { camera: { value: rig.outgoing }, overlay: { value: inert } });
  let before = null;
  timeline.on('beforeenter', () => { before = new Set(root.children); });
  timeline.on('enter', (i) => { for (const o of root.children) if (!before.has(o)) o.userData.chapterScope = i; });
  timeline.on('exit', (i) => { for (const o of [...root.children]) if (o.userData.chapterScope === i) root.remove(o); });

  function step(dt) {
    timeline.tick(dt);
    overlayLog = [];
    timeline.sync(ctx);
    const present = timeline.presenceAt(timeline.time);
    const by = new Map(present.map((p) => [p.index, p.presence]));
    for (const o of root.children) {
      const k = by.get(o.userData.chapterScope) ?? 1;
      if (o.userData.presence !== k) { style.setPresence(o, k); o.userData.presence = k; }
    }
    const cur = present[present.length - 1];
    rig.setBridge(present.length > 1 ? { elapsed: cur.elapsed, window: timeline.options.overlap } : null);
    const nx = timeline.index + 1;
    if (nx < chapters.length && timeline.time > timeline.starts[nx] - 8) chapters[nx].prepare?.(ctx, 3);
    scene.updateMatrixWorld();
    rig.update(timeline.time, dt);
    render();
  }

  // Ce que fait WebGLRenderer avant de dessiner : sphère de tri calculée si absente (null), puis tri des
  // objets transparents par profondeur du centre (reversePainterSortStable : renderOrder, z, id).
  const proj = new THREE.Matrix4(), v = new THREE.Vector4();
  let lastOrder = [];
  function render() {
    camera.updateMatrixWorld();
    proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const list = [];
    scene.traverseVisible((o) => {
      if (!o.isMesh || !o.material.transparent) return;
      let c;
      if (o.boundingSphere !== undefined) {
        if (o.boundingSphere === null) o.computeBoundingSphere();
        c = o.boundingSphere.center;
      } else {
        if (o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere();
        c = o.geometry.boundingSphere.center;
      }
      v.set(c.x, c.y, c.z, 1).applyMatrix4(o.matrixWorld).applyMatrix4(proj);
      list.push({ o, z: v.z });
    });
    list.sort((a, b) => a.o.renderOrder - b.o.renderOrder || b.z - a.z || a.o.id - b.o.id);
    lastOrder = list.map((e) => `${e.o.material.name}#${e.o.userData.chapterScope ?? e.o.parent?.userData.chapterScope ?? ''}`);
  }

  /** Empreinte de l'image : caméra, point net, chaque maillage (pose, fondu, instances) et ordre de dessin. */
  function digest() {
    const head = [...overlayLog, `t=${f(timeline.time)}`, `cam=${[...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov].map(f)}`,
      `focus=${rig.focusPoint.toArray().map(f)}`, `order=${lastOrder.join(',')}`];
    // maillages par chapitre, triés : l'ordre des enfants dans le graphe (qui dépend de l'ordre d'entrée)
    // ne change pas l'image ; l'ordre de dessin réel est dans `order`
    const lines = [];
    for (const g of root.children) {
      g.traverse((o) => {
        if (!o.isMesh) return;
        let line = `${g.userData.chapterScope}|${o.material.name}|${o.visible}|${o.matrixWorld.elements.map(f)}|${f(o.material.uniforms?.uFade?.value ?? 1)}`;
        // sphère de tri (centre) : three la lit pour ordonner les objets transparents
        if (o.isInstancedMesh) line += `|${o.count}|${Array.from(o.instanceMatrix.array.subarray(0, o.count * 16), f)}|${o.boundingSphere?.center.toArray().map(f)}`;
        lines.push(line);
      });
    }
    return [...head, ...lines.sort()].join('\n');
  }

  return {
    timeline,
    seek(t) { timeline.pause(); timeline.seek(t); step(0); return digest(); },
    play(from, to, dt = 1 / 30) {
      timeline.seek(from); step(0);
      timeline.play();
      while (timeline.time < to - 1e-9) step(Math.min(dt, to - timeline.time));
      timeline.pause();
      return digest();
    },
  };
}

test('même instant, même scène : lecture, saut depuis le début, depuis la fin ou depuis ailleurs', () => {
  const app = makeApp();
  const D = app.timeline.duration;
  // autour des temps forts des chapitres 0 (38 s), 1 (42 s), 2 (51 s) et 3, et à ±0,5 s des frontières 38, 80 et
  // 131 (raccords sans voile : la plongée du chapitre 0 finit dans le noyau, comme le chapitre 1 ; 1 → 2 et 2 → 3
  // dans le noyau)
  for (const t of [3, 6.5, 13.5, 21, 24.5, 26, 31.5, 37.5, 38.5, 41, 45, 50.2, 55, 63, 71.5, 79.5, 80.5, 83,
    89, 96, 99, 104, 110.5, 115.5, 118, 122, 127.5, 130.5, 131.5, 135, 140, 145, 149.5, 152, 156, 160.5]) {
    const played = app.play(Math.max(0, t - 6), t);
    const T = app.timeline.time;
    const fromStart = (app.seek(0), app.seek(T));
    const fromEnd = (app.seek(D), app.seek(T));
    const fromElsewhere = (app.seek((T * 7919) % D), app.seek(T));
    for (const [name, d] of [['depuis le début', fromStart], ['depuis la fin', fromEnd], ['depuis ailleurs', fromElsewhere]]) {
      if (d !== played) {
        const a = played.split('\n'), b = d.split('\n');
        const i = a.findIndex((l, k) => l !== b[k]);
        assert.fail(`t = ${T} : saut ${name} ≠ lecture\n  lecture : ${a[i]?.slice(0, 240)}\n  saut    : ${b[i]?.slice(0, 240)}`);
      }
    }
  }
});

test('InstancedMesh du style : sphère englobante fonction des instances courantes', () => {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const m = style.instanced(geo, 'crowd', 3, { instanceColors: true });
  const place = (x) => {
    for (let i = 0; i < 3; i++) m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x + i * 2, 0, 0));
    m.instanceMatrix.needsUpdate = true;
  };
  place(0);
  const a = m.boundingSphere.clone();
  place(10);
  assert.ok(Math.abs(m.boundingSphere.center.x - (a.center.x + 10)) < 1e-9, 'la sphère suit les instances');
  m.boundingSphere = null; // three et le pointage y écrivent null : sans effet
  place(0);
  assert.ok(m.boundingSphere.equals(a), 'même instances, même sphère');
  m.count = 1;
  assert.ok(m.boundingSphere.radius < a.radius, 'la sphère suit le nombre d\'instances affichées');
  m.computeBoundingSphere();
  assert.ok(Math.abs(m.boundingSphere.center.x) < 1e-9);
  geo.dispose(); m.material.dispose();
});

test('caméra guidée : pose fonction pure du temps et du plan, quel que soit l\'historique ou dt', () => {
  const pose = (rig) => [...rig.camera.position.toArray(), ...rig.camera.quaternion.toArray(), ...rig.focusPoint.toArray()].map(f).join(',');
  const rig = new CameraRig(new THREE.PerspectiveCamera(34, 1.6, 0.1, 140), fakeDom());
  const at = (t, dt) => {
    rig.setShot([Math.sin(t) * 3, 2, 14], [0, 0, Math.cos(t)]);
    rig.setFocus([0.5, 0, 0]);
    rig.update(t, dt);
    return pose(rig);
  };
  const ref = at(7.3, 0);
  for (const t of [0, 100, 3, 7.2]) at(t, 0.05);
  assert.equal(at(7.3, 0.016), ref);
  assert.equal(at(7.3, 0.1), ref);
});
