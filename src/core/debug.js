// Outils de vérification (développement, ou ?debug) : comptes de la foule, pipette, part d'un acteur
// au-dessus du seuil du bloom, vitesse angulaire de la caméra (angularScan).
// Chargé à la demande par src/main.js ; jamais utilisé par le rendu.
import * as THREE from 'three';
import { linearToOklab, srgbToLinear, hexToSrgb } from '../style/color.js';

const lab = (hex) => linearToOklab(srgbToLinear(hexToSrgb(hex)));

export function installDebug(a) {
  const THREE_V = a.engine.camera.position.constructor;
  const H = {};
  // pixels d'un rôle : image avec et sans les objets de ce rôle (bloom coupé), écart > 2/255 ; indépendant
  // de la passe de masque (qui ne dessine pas les InstancedMesh). Tableau à la résolution de l'écran.
  const roleMask = (role) => {
    const e = a.engine, post = e.post, k = post.bloom.strength;
    const objs = [];
    e.root.traverse((o) => { if (o.isMesh && o.visible && o.userData.role === role) objs.push(o); });
    if (!objs.length) return null;
    post.bloom.strength = 0;
    e.render(); const A = readScreen();
    objs.forEach((o) => { o.visible = false; });
    e.render(); const B = readScreen();
    objs.forEach((o) => { o.visible = true; });
    post.bloom.strength = k; e.render();
    const m = new Uint8Array(A.W * A.H);
    for (let i = 0; i < m.length; i++) {
      const j = i * 4;
      m[i] = Math.max(Math.abs(A.px[j] - B.px[j]), Math.abs(A.px[j + 1] - B.px[j + 1]), Math.abs(A.px[j + 2] - B.px[j + 2])) > 2 ? 1 : 0;
    }
    return { m, W: A.W, H: A.H };
  };
  const readScreen = () => {
    const gl = a.engine.renderer.getContext(), W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight;
    const px = new Uint8Array(W * Hh * 4);
    gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return { px, W, H: Hh };
  };
  /**
   * Apport réel du bloom : image rendue avec et sans bloom (même pose), écart par pixel (0..255, max des
   * canaux). Renvoie la part de l'image à plus de `thr`/255, l'écart max ; avec `role` : part des pixels
   * de l'objet touchés (`onObject`) et halo autour de lui (pixels touchés hors de l'objet, rapportés à la
   * surface de l'objet : `halo`).
   */
  H.bloomDiff = (role = null, thr = 10) => {
    const e = a.engine, post = e.post, k = post.bloom.strength;
    post.bloom.strength = 0; e.render();
    const A = readScreen();
    post.bloom.strength = k; e.render();
    const B = readScreen();
    const mk = role ? roleMask(role) : null;
    if (role && !mk) return 'no mesh';
    let n = 0, mx = 0, objN = 0, objHit = 0, halo = 0;
    for (let y = 0; y < A.H; y++) for (let x = 0; x < A.W; x++) {
      const i = (y * A.W + x) * 4;
      const d = Math.max(B.px[i] - A.px[i], B.px[i + 1] - A.px[i + 1], B.px[i + 2] - A.px[i + 2]);
      if (d > mx) mx = d;
      const hit = d > thr;
      if (hit) n++;
      if (mk) {
        const inObj = mk.m[Math.floor(y * mk.H / A.H) * mk.W + Math.floor(x * mk.W / A.W)];
        if (inObj) { objN++; if (hit) objHit++; } else if (hit) halo++;
      }
    }
    const out = { image: +(n / (A.W * A.H)).toFixed(4), max: mx };
    if (mk) Object.assign(out, { role, pixels: objN, onObject: +(objHit / Math.max(1, objN)).toFixed(4), halo: +(halo / Math.max(1, objN)).toFixed(4) });
    return out;
  };
  H.crowd = () => {
    const cam = a.engine.camera;
    cam.updateMatrixWorld();
    const res = { inField: 0, d9_20: 0, d20_25: 0, under9: 0, total: 0 };
    a.engine.scene.traverse((o) => {
      if (!o.isInstancedMesh || o.userData.role !== 'crowd') return;
      const m = new o.matrixWorld.constructor();
      const p = new THREE_V();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
        res.total++;
        const d = p.distanceTo(cam.position);
        const v = p.clone().project(cam);
        const front = p.clone().sub(cam.position).dot(cam.getWorldDirection(new THREE_V())) > 0;
        if (front && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) {
          res.inField++;
          if (d < 9) res.under9++; else if (d <= 20) res.d9_20++; else if (d <= 25) res.d20_25++;
        }
      }
    });
    return res;
  };
  /**
   * Contrôle des étiquettes ancrées (outil de vérification) : pour chaque étiquette à trait de rappel affichée,
   * un rayon lancé au bout du trait (point d'ancrage) doit toucher d'abord un objet du rôle attendu
   * (`expect`, option de overlay.label ; « a|b » : l'un ou l'autre ; « key:… » : clé d'information). `rivals` : rôles qui ne doivent pas apparaître à moins de `radius` px
   * de l'ancre (ex. brin codant près d'une étiquette du brin matrice). Renvoie une ligne par étiquette :
   * { text, hit, obj, expect, ok, rivalPx } (obj : objet touché « nom:rôle » ; rivalPx : distance du plus proche rival, null si aucun).
   */
  // rôle de la palette dont la couleur est exactement celle de l'instance (null si aucun : instance atténuée)
  const _irc = new THREE.Color();
  const instanceRole = (o, id) => {
    o.getColorAt(id, _irc);
    for (const r of Object.keys(a.style.palette)) {
      let c;
      try { c = a.style.color(r, { screen: true }); } catch { continue; }
      if (c && Math.abs(c.r - _irc.r) + Math.abs(c.g - _irc.g) + Math.abs(c.b - _irc.b) < 0.01) return r;
    }
    return null;
  };
  H.labelRays = ({ radius = 25, rivals = { dnaTemplate: ['dnaCoding'], dnaCoding: ['dnaTemplate'] } } = {}) => {
    a.engine.render();
    const cam = a.engine.camera;
    cam.updateMatrixWorld();
    const rc = new THREE.Raycaster();
    const W = innerWidth, Hh = innerHeight;
    const meshes = [];
    a.engine.root.traverseVisible((o) => {
      if (!o.isMesh || !o.material?.userData || /:depth$/.test(o.name)) return;
      if ((o.material.uniforms?.uFade?.value ?? 1) < 0.05) return;
      meshes.push(o);
    });
    const ndc = new THREE.Vector2();
    let lastObj = null;
    const roleAt = (x, y, byKey = false) => {
      rc.setFromCamera(ndc.set(x / W * 2 - 1, 1 - y / Hh * 2), cam);
      const h = rc.intersectObjects(meshes, false)[0];
      lastObj = h ? `${h.object.name || h.object.type}:${h.object.material.userData?.role ?? '?'}<${h.object.parent?.name ?? ''}<${h.object.parent?.parent?.name ?? ''} d ${h.distance.toFixed(1)}${h.object.isInstancedMesh ? ` i ${h.instanceId} @ ${new THREE.Vector3().setFromMatrixPosition(h.object.getMatrixAt(h.instanceId, new THREE.Matrix4()).premultiply(h.object.matrixWorld)).toArray().map((v) => v.toFixed(1))}` : ''}` : null;
      if (!h) return null;
      // instance : rôle porté par sa clé (bases), sinon celui de l'objet ; « key:… » : la clé d'information
      if (byKey) { const k = a.picking.entries.get(h.object); return `key:${typeof k === 'function' ? k(h.instanceId) : k}`; }
      // perle à couleur par instance (chaîne colorée par région) : le rôle dont c'est exactement la couleur
      if (h.object.isInstancedMesh && h.object.instanceColor && h.instanceId != null) {
        const r = instanceRole(h.object, h.instanceId);
        if (r) return r;
      }
      return a.picking.roleAt(h.object, h.instanceId) ?? h.object.material.userData.role ?? h.object.name;
    };
    const out = [];
    for (const el of document.querySelectorAll('.ov-label')) {
      if (el.hidden || !el.dataset.leader || +el.style.opacity < 0.2) continue;
      const ax = +el.dataset.ax, ay = +el.dataset.ay;
      const expect = el.dataset.expect ?? null;
      const r = { text: el.textContent, hit: roleAt(ax, ay, expect?.startsWith('key:')), obj: lastObj, expect, ok: expect ? null : undefined, rivalPx: null };
      if (expect) {
        r.ok = expect.split('|').includes(r.hit);
        const bad = rivals[expect] ?? [];
        search: for (let d = 3; d <= radius; d += 3) {
          for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            if (bad.includes(roleAt(ax + d * Math.cos(ang), ay + d * Math.sin(ang)))) { r.rivalPx = d; break search; }
          }
        }
      }
      out.push(r);
    }
    return out;
  };
  H.pick = (pts) => {
    a.engine.render();
    const gl = a.engine.renderer.getContext();
    const W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, s = W / innerWidth;
    const px = new Uint8Array(4);
    return pts.map(([x, y]) => {
      gl.readPixels(Math.round(x * s), Math.round(Hh - y * s), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    });
  };
  // part des pixels d'un acteur (masque) au-dessus du seuil du bloom, dans la boîte écran de l'objet
  // Mesure AVANT l'ajout du bloom (intensité mise à 0 le temps d'une image), avec la luminance du filtre
  // du bloom de three (Rec. 709) : part des pixels de l'acteur qui alimentent le halo.
  H.bloomFrac = (role) => {
    const e = a.engine, post = e.post, r = e.renderer;
    const strength = post.bloom.strength;
    post.bloom.strength = 0;
    e.render();
    post.bloom.strength = strength;
    const W = post.size.x, Hh = post.size.y;
    const col = new Uint16Array(W * Hh * 4);
    r.readRenderTargetPixels(post.fullA, 0, 0, W, Hh, col);
    const mk = roleMask(role);
    e.render();
    if (!mk) return 'no mesh';
    const f = (b) => { const s = b >> 15, ex = (b >> 10) & 31, m = b & 1023; return (s ? -1 : 1) * (ex === 0 ? m / 1024 * 2 ** -14 : (1 + m / 1024) * 2 ** (ex - 15)); };
    let n = 0, over = 0;
    for (let i = 0; i < W * Hh; i++) {
      if (!mk.m[Math.floor(Math.floor(i / W) * mk.H / Hh) * mk.W + Math.floor((i % W) * mk.W / W)]) continue;
      n++;
      const L = 0.2126729 * f(col[i * 4]) + 0.7151522 * f(col[i * 4 + 1]) + 0.072175 * f(col[i * 4 + 2]);
      if (L > post.bloom.threshold) over++;
    }
    return { role, pixels: n, over: +(over / Math.max(1, n)).toFixed(3) };
  };
  H.center = (role) => {
    let mesh = null;
    a.engine.root.traverse((o) => { if (!mesh && o.isMesh && !o.isInstancedMesh && o.userData.role === role) mesh = o; });
    if (!mesh) return null;
    const v = mesh.getWorldPosition(new THREE_V()).project(a.engine.camera);
    return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)];
  };
  /** Planche contact : une vignette par instant (affichée par-dessus la page ; H.sheet(null) la retire). */
  H.sheet = (times, cols = 4) => {
    let img = document.getElementById('__sheet');
    if (!times) { img?.remove(); return 0; }
    const cv = a.engine.renderer.domElement;
    const w = Math.floor(innerWidth / cols), h = Math.round((w * cv.height) / cv.width);
    const out = document.createElement('canvas');
    out.width = cols * w; out.height = Math.ceil(times.length / cols) * h;
    const c2 = out.getContext('2d');
    c2.font = '14px monospace'; c2.fillStyle = '#fff';
    times.forEach((t, i) => {
      a.seek(t);
      c2.drawImage(cv, (i % cols) * w, Math.floor(i / cols) * h, w, h);
      c2.fillText(String(t), (i % cols) * w + 4, Math.floor(i / cols) * h + 16);
    });
    if (!img) {
      img = document.createElement('img');
      img.id = '__sheet';
      img.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100%;background:#000';
      document.body.append(img);
    }
    img.src = out.toDataURL('image/jpeg', 0.85);
    return out.height;
  };
  /**
   * Instants (pas de `step` s) où aucun acteur visible n'est net : cercle de confusion (formule de
   * post.js) supérieur à `px` pixels sur tout le volume de chaque acteur dans le champ. Voile exclu.
   */
  H.blurScan = (t0 = 0, t1 = a.timeline.duration, step = 0.25, px = 0.6) => {
    const e = a.engine, post = e.post, cam = e.camera, s = post.settings.dof;
    const bad = [];
    const fwd = new THREE_V(), p = new THREE_V(), v = new THREE_V();
    for (let t = t0; t <= t1; t += step) {
      a.seek(t);
      if (e.veil > 0.3) continue;
      const focus = e.focusDepth();
      cam.getWorldDirection(fwd);
      let best = Infinity;
      e.root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.material?.userData || !o.material.userData.mask) return;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere.radius > 10) return; // voiles de membrane du décor
        p.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
        const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() * 0.7;
        v.copy(p).project(cam);
        if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95 || v.z > 1) return;
        const z = p.clone().sub(cam.position).dot(fwd);
        const dz = Math.max(0, Math.abs(z - focus) - r - s.range);
        const coc = (s.aperture * dz / Math.max(0.5, z)) * post.shared.uHalfH.value * post.shared.uCocScale.value;
        best = Math.min(best, coc);
      });
      if (best > px) bad.push([+t.toFixed(2), best === Infinity ? 'aucun acteur' : +best.toFixed(2)]);
    }
    return bad;
  };
  /**
   * Vitesse angulaire de la caméra guidée (°/s), mesurée au pas `step` par __app.seek sur [t0, t1].
   * Les pas où le voile dépasse `veil` (changement de lieu) sont exclus. Renvoie le maximum, l'instant
   * du maximum et la liste des pas au-dessus de `limit`.
   */
  H.angularScan = (t0 = 0, t1 = a.timeline.duration, step = 0.1, limit = 30, veil = 0.02) => {
    const cam = a.engine.camera;
    let prevQ = null, prevDir = null, prevVeil = 1;
    let max = 0, at = null;
    const over = [];
    const fwd = new THREE_V();
    for (let t = t0; t <= t1 + 1e-9; t += step) {
      a.seek(t);
      const q = cam.quaternion.clone();
      const dir = cam.getWorldDirection(fwd).clone();
      const v = a.engine.veil;
      if (prevQ && v <= veil && prevVeil <= veil) {
        const ang = (prevQ.angleTo(q) * 180) / Math.PI;
        const rate = ang / step;
        const view = (prevDir.angleTo(dir) * 180) / Math.PI / step;
        if (rate > max) { max = rate; at = +t.toFixed(2); }
        if (rate > limit) over.push([+t.toFixed(2), +rate.toFixed(1), +view.toFixed(1)]);
      }
      prevQ = q; prevDir = dir; prevVeil = v;
    }
    return { max: +max.toFixed(2), at, over };
  };
  /**
   * Sauts de caméra et d'étiquettes en lecture : parcourt [t0, t1] au pas `dt` (1/60 s, sans rendu WebGL) et
   * mesure, d'une image à la suivante :
   *   - move : déplacement de la caméra rapporté à sa distance au point focal (limite `move`, 3 %) ;
   *   - rate : vitesse angulaire (°/s, limite `rate`, 30) ;
   *   - scale : variation relative des nm par pixel de la barre d'échelle (limite `scale`, 5 %) ;
   *   - labels : nombre d'étiquettes visibles (opacité ≥ 0,2 ; limite `labels`, 3) ;
   *   - luma (si `luma` > 0, image rendue à chaque pas) : écart moyen de luminance (0–255) entre deux images
   *     consécutives, sur 24 lignes de l'image (un pixel sur 8) ; limite `luma` ;
   *   - jump : saut d'une pastille d'étiquette (même texte, opacité > 0,2 aux deux images ; limite `jump`, 40 px),
   *     voile compris (revue C6 passe 4 : côté de pastille qui basculait d'une image à l'autre).
   * Voile au-dessus de `veil` exclu (changement de lieu) pour move, rate, scale, luma. Asynchrone (rend la main
   * toutes les 240 images).
   * Renvoie { frames, max: { move, rate, scale, labels, jump } (valeur et instant), over: { move: [[t, valeur]…], … },
   * jumps: [[t, px, texte]…] }.
   */
  H.cameraScan = async ({ t0 = 0, t1 = 80, dt = 1 / 60, move = 0.03, rate = 30, scale = 0.05, labels = 3, veil = 0.02, luma = 0, jump = 40 } = {}) => {
    const cam = a.engine.camera;
    const gl = a.engine.renderer.getContext();
    let row = null;
    // luminance échantillonnée de l'image rendue (24 lignes, un pixel sur 8)
    const lumaOf = () => {
      a.engine.render();
      const W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, out = [];
      row ??= new Uint8Array(W * 4);
      for (let r = 0; r < 24; r++) {
        gl.readPixels(0, Math.round(((r + 0.5) / 24) * (Hh - 1)), W, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
        for (let x = 0; x < W; x += 8) out.push(0.2126 * row[x * 4] + 0.7152 * row[x * 4 + 1] + 0.0722 * row[x * 4 + 2]);
      }
      return out;
    };
    const nmPerPx = () => {
      const el = document.querySelector('.scalebar');
      if (!el || el.hidden) return null;
      const bar = el.querySelector('i'), txt = el.querySelector('span:not(.scalebar-note)');
      if (!bar || bar.hidden) return null;
      const m = /([\d.,]+)\s*(µm|nm)/.exec(txt.textContent.replace(/\s/g, ' '));
      const w = parseFloat(bar.style.width);
      if (!m || !(w > 0)) return null;
      return parseFloat(m[1].replace(',', '.')) * (m[2] === 'µm' ? 1000 : 1) / w;
    };
    const countLabels = () => [...document.querySelectorAll('.ov-label')].filter((el) => !el.hidden && +el.style.opacity >= 0.2).length;
    // pastilles posées (texte → centre px, opacité) : saut d'une image à l'autre > `jump` px, opacité > 0,2 aux deux
    const pills = () => {
      const m = new Map();
      for (const el of document.querySelectorAll('.ov-label')) {
        if (el.hidden) continue;
        const r = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(el.style.transform);
        if (!r) continue;
        let k = el.textContent, i = 1;
        while (m.has(k)) k = `${el.textContent}#${++i}`;
        m.set(k, { x: +r[1], y: +r[2], o: +el.style.opacity });
      }
      return m;
    };
    const jumps = [];
    let prevPills = null;
    const max = { move: [0, null], rate: [0, null], scale: [0, null], labels: [0, null], luma: [0, null], jump: [0, null] };
    const over = { move: [], rate: [], scale: [], labels: [], luma: [] };
    let prev = null, n = 0;
    const steps = Math.round((t1 - t0) / dt);
    for (let k = 0; k <= steps; k++) {
      const t = t0 + k * dt;
      a.seek(t, false);
      // repère mis à l'échelle (plongée du chapitre 0, groupe « world ») : déplacement mesuré dans ce repère
      const world = a.engine.root.getObjectByName('world');
      const inv = world ? world.matrixWorld.clone().invert() : null;
      const p = cam.position.clone(), f = a.rig.focusPoint.clone();
      if (inv) { p.applyMatrix4(inv); f.applyMatrix4(inv); }
      const cur = { p, q: cam.quaternion.clone(), d: p.distanceTo(f), s: nmPerPx(), v: a.engine.veil, w: world, l: luma > 0 ? lumaOf() : null };
      if (prev && cur.l && prev.l && cur.v <= veil && prev.v <= veil) {
        let sum = 0;
        for (let i = 0; i < cur.l.length; i++) sum += Math.abs(cur.l[i] - prev.l[i]);
        const ml = sum / cur.l.length, tl = +t.toFixed(3);
        if (ml > max.luma[0]) max.luma = [+ml.toFixed(2), tl];
        if (ml > luma) over.luma.push([tl, +ml.toFixed(2)]);
      }
      if (prev && prev.w !== world) prev = null; // changement de repère (raccord) : pas de comparaison
      const L = countLabels();
      const tt = +t.toFixed(3);
      const pl = pills();
      if (prevPills) {
        for (const [k, c] of pl) {
          const q = prevPills.get(k);
          if (!q || c.o <= 0.2 || q.o <= 0.2) continue;
          const d = Math.hypot(c.x - q.x, c.y - q.y);
          if (d > max.jump[0]) max.jump = [+d.toFixed(1), tt, k];
          if (d > jump) jumps.push([tt, Math.round(d), k]);
        }
      }
      prevPills = pl;
      if (L > max.labels[0]) max.labels = [L, tt];
      if (L > labels) over.labels.push([tt, L]);
      if (prev && cur.v <= veil && prev.v <= veil) {
        const mv = cur.p.distanceTo(prev.p) / Math.max(1e-6, prev.d);
        const rt = (prev.q.angleTo(cur.q) * 180) / Math.PI / dt;
        const sc = cur.s && prev.s ? Math.abs(cur.s / prev.s - 1) : 0;
        for (const [key, val, lim] of [['move', mv, move], ['rate', rt, rate], ['scale', sc, scale]]) {
          if (val > max[key][0]) max[key] = [+val.toFixed(4), tt];
          if (val > lim) over[key].push([tt, +val.toFixed(3)]);
        }
      }
      prev = cur;
      n++;
      if (n % (luma > 0 ? 30 : 240) === 0) await new Promise((r) => setTimeout(r, 0));
    }
    // instants consécutifs regroupés en plages [début, fin, pire valeur]
    const runs = (list) => list.reduce((acc, [t, v]) => {
      const last = acc[acc.length - 1];
      if (last && t - last[1] <= dt * 1.5 + 1e-6) { last[1] = t; last[2] = Math.max(last[2], v); } else acc.push([t, t, v]);
      return acc;
    }, []);
    return { frames: n, max, over: Object.fromEntries(Object.entries(over).map(([k, l]) => [k, runs(l)])), jumps };
  };
  /**
   * Point net dans l'image, à chaque pas de t0 à t1 (s, temps global ; pas dt) : le point de mise au point du
   * chapitre (rig.focus, avant le garde-fou) doit rester dans l'image (|x|, |y| ≤ `inside`, NDC ; devant la caméra) et hors des
   * zones d'interface (rig.uiZones). Voile au-dessus de `veil` exclu (coupe, changement de lieu).
   * Renvoie { frames, worst: [marge minimale au bord (NDC), t], out: [[début, fin, pire |x|ou|y|]…], ui: [[début, fin]…] }.
   */
  H.focusScan = async ({ t0 = 0, t1 = 80, dt = 0.1, inside = 0.95, veil = 0.02 } = {}) => {
    const cam = a.engine.camera, p = new THREE.Vector3();
    const out = [], ui = [];
    let worst = [Infinity, null], n = 0;
    const steps = Math.round((t1 - t0) / dt);
    for (let k = 0; k <= steps; k++) {
      const t = t0 + k * dt, tt = +t.toFixed(3);
      a.seek(t, false);
      n++;
      if (n % 60 === 0) await new Promise((r) => setTimeout(r, 0));
      if (a.engine.veil > veil) continue;
      cam.updateMatrixWorld();
      p.copy(a.rig.focus).project(cam); // point net demandé par le chapitre (avant le garde-fou)
      const m = Math.max(Math.abs(p.x), Math.abs(p.y));
      if (1 - m < worst[0]) worst = [+(1 - m).toFixed(3), tt];
      if (m > inside || p.z >= 1) out.push([tt, +m.toFixed(3)]);
      else if (a.rig.uiZones.some((z) => p.x >= z[0] && p.x <= z[2] && p.y >= z[1] && p.y <= z[3])) ui.push([tt, 0]);
    }
    const runs = (list) => list.reduce((acc, [t, v]) => {
      const last = acc[acc.length - 1];
      if (last && t - last[1] <= dt * 1.5 + 1e-6) { last[1] = t; last[2] = Math.max(last[2], v); } else acc.push([t, t, v]);
      return acc;
    }, []);
    return { frames: n, worst, out: runs(out), ui: runs(ui).map(([s, e]) => [s, e]) };
  };
  /**
   * Pipette au centre d'un acteur (moyenne d'un carré de 2r+1 px autour du centre projeté, ou du
   * point [x, y] donné) comparée à l'hex de son rôle : distance OKLab et écart de teinte (°).
   */
  H.swatch = (role, r = 3, at = null) => {
    const c = at ?? H.center(role);
    if (!c) return null;
    const pts = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) pts.push([c[0] + dx, c[1] + dy]);
    const hexes = H.pick(pts);
    const acc = [0, 0, 0];
    for (const h of hexes) { const v = lab(h); acc[0] += v[0]; acc[1] += v[1]; acc[2] += v[2]; }
    const m = acc.map((v) => v / hexes.length);
    const ref = lab(a.style.palette[role]);
    const dE = Math.hypot(m[0] - ref[0], m[1] - ref[1], m[2] - ref[2]);
    const hue = (v) => (Math.atan2(v[2], v[1]) * 180) / Math.PI;
    let dh = Math.abs(hue(m) - hue(ref)); if (dh > 180) dh = 360 - dh;
    return { role, at: c, center: hexes[Math.floor(hexes.length / 2)], ref: a.style.palette[role], dE: +dE.toFixed(3), dHue: +dh.toFixed(1), L: +m[0].toFixed(3), C: +Math.hypot(m[1], m[2]).toFixed(3), refL: +ref[0].toFixed(3), refC: +Math.hypot(ref[1], ref[2]).toFixed(3) };
  };
  /**
   * Pipette au « centre éclairé » : dans un carré de ±span px autour du centre projeté (pas de 4 px),
   * le point au 80e centile de clarté (la zone éclairée, sans le cœur des reflets), moyenné sur 7 × 7 px.
   */
  /**
   * Pipette au « centre éclairé » (§8.2) : parmi les points de l'acteur seul sur le rayon (hors recouvrement, par
   * un autre acteur ou par une seconde couche de lui-même),
   * ceux dont la normale est la plus proche de normalize(V + 0,8 L) ; moyenne OKLab des 5 meilleurs.
   */
  // instance : pipette par instance (perles d'une chaîne, couleur par instance) : seuls comptent les points d'une
  // instance dont la couleur est celle du rôle ; la boîte est celle de ces instances (revue C6)
  H.swatchLit = (role, { instance = false } = {}) => {
    const e = a.engine, cam = e.camera;
    e.render();
    const subs = a.rig._subjects?.() ?? [];
    const objs = subs.map((x) => x.object);
    const want = a.style.color(role, { screen: instance }), _ic = new THREE.Color();
    const sameColor = (o, id) => o.instanceColor && id != null && (o.getColorAt(id, _ic), Math.abs(_ic.r - want.r) + Math.abs(_ic.g - want.g) + Math.abs(_ic.b - want.b) < 0.01);
    let s = instance ? null : subs.find((x) => x.role === role);
    let b = null;
    if (s) b = a.rig._box(cam, s.center, s.radius, s.points);
    else if (instance) {
      // boîte écran des instances de la couleur du rôle, dans tous les sujets instanciés
      const m4 = new THREE.Matrix4(), v = new THREE_V();
      let x0 = 1, y0 = 1, x1 = -1, y1 = -1;
      for (const x of subs) {
        const o = x.object;
        if (!o.isInstancedMesh || !o.instanceColor) continue;
        for (let i = 0; i < o.count; i++) {
          if (!sameColor(o, i)) continue;
          o.getMatrixAt(i, m4);
          if (Math.abs(m4.determinant()) < 1e-12) continue;
          v.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld).project(cam);
          if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) continue;
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
        }
      }
      if (x1 > x0) b = { x0, x1, y0, y1 };
    }
    if (!b) return null;
    // la lumière est donnée en espace caméra (materials.js) : passage au monde
    const L = new THREE_V(...a.style.lightDir).normalize().transformDirection(cam.matrixWorld);
    const rc = new a.picking.raycaster.constructor();
    const cand = [];
    for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
      const x = b.x0 + (b.x1 - b.x0) * i / 30, y = b.y0 + (b.y1 - b.y0) * j / 30;
      if (Math.abs(x) > 0.97 || Math.abs(y) > 0.97) continue;
      rc.setFromCamera({ x, y }, cam);
      let hits = rc.intersectObjects(objs, false);
      // objet à profondeur rapprochée (uDepthBias : ponts disulfure, dessinés devant les perles qui les
      // contiennent) : rangé à sa profondeur affichée ; les objets derrière lui ne comptent pas
      const bias = s?.object.material?.uniforms?.uDepthBias?.value ?? 0;
      if (bias > 0 && !instance) {
        hits = hits.map((h) => ({ h, d: h.object === s.object ? h.distance - bias : h.distance })).sort((p, q) => p.d - q.d).map((x) => x.h);
        const k = hits.findIndex((h) => h.object === s.object);
        if (k === 0) hits = hits.filter((h) => h.object === s.object);
      }
      // une seule couche de l'acteur sur le rayon : une coque ouverte (Pol II en coupe) montre ailleurs sa face
      // extérieure ET la face intérieure de sa paroi du fond, deux couches translucides qui s'additionnent
      if (instance) {
        // première perle touchée : une instance de la couleur du rôle, sans autre couche devant
        if (!hits.length || !hits[0].face || !sameColor(hits[0].object, hits[0].instanceId)) continue;
      } else {
        if (!hits.length || hits[0].object !== s.object || hits.some((h) => h.object !== s.object) || !hits[0].face) continue;
        if (!s.object.isInstancedMesh && hits.length > 1) continue;
      }
      const n = hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld);
      const V = cam.position.clone().sub(hits[0].point).normalize();
      if (n.dot(V) < 0) n.negate(); // face vue de l'avant
      const want = V.clone().addScaledVector(L, 0.8).normalize();
      cand.push([n.dot(want), [(x + 1) / 2 * innerWidth, (1 - y) / 2 * innerHeight]]);
    }
    if (cand.length < 5) return null;
    cand.sort((p, q) => q[0] - p[0]);
    const best = cand.slice(0, 5).map((c) => c[1]);
    const labs = H.pick(best).map(lab);
    const m = [0, 1, 2].map((k) => labs.reduce((p, q) => p + q[k], 0) / labs.length);
    const ref = lab(a.style.palette[role]);
    const C = Math.hypot(m[1], m[2]), refC = Math.hypot(ref[1], ref[2]);
    return { role, at: best[0], dE: +Math.hypot(m[0] - ref[0], m[1] - ref[1], m[2] - ref[2]).toFixed(3), L: +m[0].toFixed(3), C: +C.toFixed(3), refL: +ref[0].toFixed(3), refC: +refC.toFixed(3), dC: +(C - refC).toFixed(3), n: cand.length };
  };
  /** Rôle de l'acteur mis au point à l'instant courant (le plus proche du point focal). */
  H.focused = () => {
    let best = null, bd = Infinity;
    const p = new THREE_V();
    a.engine.root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.material?.userData?.mask || o.material.userData.mask < 1) return;
      const d = o.getWorldPosition(p).distanceTo(a.rig.focus);
      if (d < bd) { bd = d; best = o.userData.role; }
    });
    return best;
  };
  /**
   * Temps d'une image (ms) à l'instant courant : rendu puis attente de la fin du travail du GPU (lecture d'un
   * pixel d'une petite cible), image après image ; médiane et p95 sur `frames`. Pas de minuteur
   * EXT_disjoint_timer_query : il compte aussi l'attente de l'affichage (mesuré : 20 ms pour 16 ms réels).
   */
  H.frameTime = (frames = 120) => {
    const e = a.engine, t = [];
    for (let i = 0; i < 10; i++) e.render();
    e._gpuSync();
    for (let i = 0; i < frames; i++) {
      const t0 = performance.now();
      e.render();
      e._gpuSync();
      t.push(performance.now() - t0);
    }
    t.sort((x, y) => x - y);
    const gl = e.renderer.getContext();
    return { median: +t[frames >> 1].toFixed(2), p95: +t[Math.floor(frames * 0.95)].toFixed(2), size: [gl.drawingBufferWidth, gl.drawingBufferHeight], dpr: e.dpr, tier: e.tier };
  };
  /**
   * Acteurs sous l'interface : balaie [t0, t1] au pas `step` (voile exclu) et liste tout acteur dont plus de
   * `frac` de la boîte écran entre dans une zone d'interface (colonne, barre de lecture, marque, boutons).
   * Les masses de plus de 60 % de la hauteur de l'image (fond) et les acteurs sortis à plus de moitié par le
   * bord de l'image ne comptent pas.
   */
  H.uiScan = (t0 = 0, t1 = a.timeline.duration, step = 0.5, frac = 0.1) => {
    const out = [];
    for (let t = t0; t <= t1 + 1e-9; t += step) {
      a.seek(t);
      if (a.engine.veil > 0.3) continue;
      for (const s of a.rig._subjects?.() ?? []) {
        const b = a.rig._box(a.engine.camera, s.center, s.radius, s.points);
        if (!b || a.rig.constructor.spansFrame(b)) continue; // masses et brins qui traversent l'image (comme le rig)
        const fin = (Math.max(0, Math.min(1, b.x1) - Math.max(-1, b.x0)) * Math.max(0, Math.min(1, b.y1) - Math.max(-1, b.y0))) / Math.max(1e-6, (b.x1 - b.x0) * (b.y1 - b.y0));
        if (fin < 0.5) continue; // sorti à plus de moitié par le bord de l'image
        const f = a.rig.uiOverlap(s);
        if (f > frac) out.push([+t.toFixed(2), s.role, +f.toFixed(2)]);
      }
    }
    return out;
  };
  /** Part des pixels d'un acteur (masque) dont la clarté OKLab à l'écran dépasse L (plaques blanches). */
  H.brightFrac = (role, L = 0.9) => {
    const e = a.engine, post = e.post, r = e.renderer;
    e.render();
    let mesh = null;
    e.root.traverse((o) => { if (!mesh && o.isMesh && o.userData.role === role) mesh = o; });
    if (!mesh) return 'no mesh';
    const gl = r.getContext(), GW = gl.drawingBufferWidth, GH = gl.drawingBufferHeight;
    const px = new Uint8Array(GW * GH * 4);
    gl.readPixels(0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const W = post.size.x, Hh = post.size.y, mask = new Uint8Array(W * Hh * 4);
    // masque de cet objet seul
    const vis = [];
    e.root.traverse((o) => { if (o.isMesh && o !== mesh && o.visible) { vis.push(o); o.visible = false; } });
    post._renderMask(e.scene, e.camera);
    vis.forEach((o) => { o.visible = true; });
    r.readRenderTargetPixels(post.maskRT, 0, 0, W, Hh, mask);
    const sx = W / GW;
    let n = 0, over = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (mask[(Math.floor(y * sx) * W + Math.floor(x * sx)) * 4] < 128) continue;
      n++;
      const i = (y * GW + x) * 4;
      if (lab('#' + [px[i], px[i + 1], px[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join(''))[0] > L) over++;
    }
    e.render();
    return { role, pixels: n, over: +(over / Math.max(1, n)).toFixed(4) };
  };
  /**
   * Contraste (WCAG, luminance relative Y) d'un acteur contre le fond qui l'entoure : pixels de son masque (médiane et
   * 10e centile de Y) contre ceux d'un anneau de `ring` px autour (médiane). Revue C6 passe 4 (PC1/3, PDI).
   */
  H.contrastOf = (role, { ring = 10 } = {}) => {
    const e = a.engine, post = e.post, r = e.renderer;
    e.render();
    const meshes = [];
    e.root.traverse((o) => { if (o.isMesh && o.visible && o.userData.role === role) meshes.push(o); });
    if (!meshes.length) return 'no mesh';
    const gl = r.getContext(), GW = gl.drawingBufferWidth, GH = gl.drawingBufferHeight;
    const px = new Uint8Array(GW * GH * 4);
    gl.readPixels(0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const W = post.size.x, Hh = post.size.y, mask = new Uint8Array(W * Hh * 4);
    const vis = [];
    e.root.traverse((o) => { if (o.isMesh && !meshes.includes(o) && o.visible) { vis.push(o); o.visible = false; } });
    post._renderMask(e.scene, e.camera);
    vis.forEach((o) => { o.visible = true; });
    r.readRenderTargetPixels(post.maskRT, 0, 0, W, Hh, mask);
    const sx = W / GW;
    const inM = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && mask[(Math.floor(y * sx) * W + Math.floor(x * sx)) * 4] >= 128;
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const Y = (i) => 0.2126 * lin(px[i]) + 0.7152 * lin(px[i + 1]) + 0.0722 * lin(px[i + 2]);
    const obj = [], bg = [];
    const R = Math.round(ring * GW / (gl.canvas.clientWidth || GW));
    for (let y = 0; y < GH; y += 2) for (let x = 0; x < GW; x += 2) {
      const i = (y * GW + x) * 4;
      if (inM(x, y)) { obj.push(Y(i)); continue; }
      if (inM(x + R, y) || inM(x - R, y) || inM(x, y + R) || inM(x, y - R)) bg.push(Y(i));
    }
    e.render();
    if (!obj.length || !bg.length) return { role, pixels: obj.length };
    const q = (l, k) => l.sort((u, v) => u - v)[Math.floor(k * (l.length - 1))];
    const o50 = q(obj, 0.5), o10 = q(obj, 0.1), b50 = q(bg, 0.5);
    const cr = (u, v) => +((Math.max(u, v) + 0.05) / (Math.min(u, v) + 0.05)).toFixed(2);
    return { role, pixels: obj.length, Y: +o50.toFixed(3), Y10: +o10.toFixed(3), bg: +b50.toFixed(3), ratio: cr(o50, b50), ratio10: cr(o10, b50) };
  };
  /**
   * Objets flous contre acteur net. Pour chaque acteur : points de sa boîte écran où le rayon le touche en
   * premier (grille 12 × 12) ; cercle de flou de chaque point par la formule du flou de profondeur
   * (post.js, cocAt) ; luminance lue à l'écran (pipette). Net : l'acteur au plus petit flou médian ;
   * flous : médiane du cercle > 1,6 pixel réduit. Renvoie le pire rapport flou / net et la liste.
   */
  H.blurLum = () => {
    const e = a.engine, cam = e.camera, post = e.post, sh = post.shared;
    e.render();
    const rc = new a.picking.raycaster.constructor();
    const fwd = cam.getWorldDirection(new THREE_V());
    const all = a.rig._subjects?.() ?? [];
    const objs = all.map((s) => s.object);
    const focus = sh.uFocus.value, range = sh.uRange.value;
    const cocK = sh.uAperture.value * sh.uHalfH.value * sh.uCocScale.value;
    const list = [];
    for (const s of all) {
      const b = a.rig._box(cam, s.center, s.radius, s.points);
      if (!b || b.x1 < -1 || b.x0 > 1 || b.y1 < -1 || b.y0 > 1) continue;
      const pts = [], cocs = [];
      for (let i = 1; i < 13; i++) for (let j = 1; j < 13; j++) {
        const x = b.x0 + (b.x1 - b.x0) * i / 13, y = b.y0 + (b.y1 - b.y0) * j / 13;
        if (Math.abs(x) > 0.98 || Math.abs(y) > 0.98) continue;
        rc.setFromCamera({ x, y }, cam);
        const hits = rc.intersectObjects(objs, false), hit = hits[0];
        // seulement les points où l'acteur est seul sur le rayon (une coque translucide devant un autre
        // acteur montrerait la luminance de celui-ci)
        if (hit?.object !== s.object || hits.some((h) => h.object !== s.object)) continue;
        const z = hit.point.clone().sub(cam.position).dot(fwd);
        cocs.push(cocK * Math.max(0, Math.abs(z - focus) - range) / z);
        pts.push([(x + 1) / 2 * innerWidth, (1 - y) / 2 * innerHeight]);
      }
      if (pts.length < 4) continue;
      const LB = H.pick(pts).map(lab), Y = LB.map((l) => l[0] ** 3);
      const Ls = LB.map((l) => l[0]).sort((p, q) => p - q);
      const spread = +(Ls[Math.floor(Ls.length * 0.9)] - Ls[Math.floor(Ls.length * 0.1)]).toFixed(3);
      const chroma = +(LB.reduce((p, l) => p + Math.hypot(l[1], l[2]), 0) / LB.length).toFixed(3);
      const hexC = (() => { const r = lab(a.style.palette[s.role] ?? '#808080'); return Math.hypot(r[1], r[2]); })();
      cocs.sort((p, q) => p - q);
      // uOof.x < 0 : flou décidé par instance (shader) ; ici, celui de l'instance médiane des points lus
      const ux = s.object.material.uniforms.uOof?.value.x ?? 0, cm = cocs[cocs.length >> 1];
      const sk = Math.min(1, Math.max(0, (cm - 0.5) / 1.1)), oof = ux >= 0 ? ux : sk * sk * (3 - 2 * sk);
      list.push({ role: s.role, oof, spread, cRel: +(chroma / Math.max(1e-3, hexC)).toFixed(2), coc: +cocs[cocs.length >> 1].toFixed(2), y: +(Y.reduce((p, q) => p + q, 0) / Y.length).toFixed(4), n: pts.length});
    }
    if (!list.length) return null;
    list.sort((p, q) => p.oof - q.oof || p.coc - q.coc);
    const sharp = list[0];
    let worst = null;
    for (const s of list.slice(1)) {
      if (!(s.oof > 0.5)) continue; // flou décidé par acteur par l'application (uOof)
      const r = s.y / Math.max(1e-4, sharp.y);
      if (!worst || r > worst.ratio) worst = { role: s.role, ratio: +r.toFixed(2) };
    }
    return { sharp: sharp.role, worst, list };
  };
  /**
   * Luminance du sujet net : balaie [t0, t1] au pas `step` (voile exclu) ; à chaque instant, luminance
   * moyenne (Y, pipette) de l'acteur le plus net (blurLum). Renvoie { min: [y, t, rôle], none: [t…], list:
   * [[t, rôle, y, flou]] } ; none : instants sans acteur net (cercle de flou médian > 1,6 px), hors du minimum.
   * Comparer le minimum d'un format étroit à celui du bureau (le sujet ne doit pas s'éteindre).
   */
  H.subjectLum = (t0 = 0, t1 = a.timeline.duration, step = 0.5) => {
    const list = [], none = [];
    let min = null;
    for (let t = t0; t <= t1 + 1e-9; t += step) {
      a.seek(t);
      if (a.engine.veil > 0.3) continue;
      const r = H.blurLum();
      if (!r) continue;
      const s = r.list[0], row = [+t.toFixed(2), s.role, s.y, s.coc];
      list.push(row);
      if (s.coc > 1.6) { none.push(row[0]); continue; } // aucun acteur net dans l'image
      if (!min || s.y < min[0]) min = [s.y, row[0], s.role];
    }
    return { min, none, list };
  };
  /**
   * Sujet net dans le cadre et hors interface, à l'instant courant. Le sujet : le point de mise au point demandé
   * par le chapitre (l'élément dont parle le texte) et, autour de lui (à moins de `radius` unités), les points
   * nets (cercle de flou ≤ `px`) des acteurs : sommets échantillonnés, ou centres des instances d'un InstancedMesh.
   * Mesure la part de ces points hors de l'image (|NDC| > 1) et sous une zone d'interface (zones du cadrage,
   * panneau, encadré de la barre d'échelle). Si l'étape courante nomme son sujet (beats[k].subject : rôles), seuls
   * ces rôles comptent : un autre acteur net près du point focal ne suffit pas (roles : liste imposée ; null : tous).
   * Renvoie { focus: { out, ui }, n, out, ui, worst: rôle, list, roles }.
   */
  H.beatSubject = (t = a.timeline.time) => {
    const { chapter: c, local } = a.timeline.locate(t);
    const beats = c.beats ?? [];
    let k = -1;
    beats.forEach((g, i) => { if (g.at <= local + 1e-9) k = i; });
    return beats[k]?.subject ?? null;
  };
  H.frameCheck = ({ px = 1.6, radius = 5, roles = H.beatSubject() } = {}) => {
    const e = a.engine, cam = e.camera, sh = e.post.shared;
    e.render();
    cam.updateMatrixWorld();
    const fwd = cam.getWorldDirection(new THREE_V());
    const focus = sh.uFocus.value, range = sh.uRange.value, cocK = sh.uAperture.value * sh.uHalfH.value * sh.uCocScale.value;
    const zones = [...a.rig.uiZones];
    const toNdc = (r) => [(r.left / innerWidth) * 2 - 1, 1 - (r.bottom / innerHeight) * 2, (r.right / innerWidth) * 2 - 1, 1 - (r.top / innerHeight) * 2];
    for (const sel of ['#column', '.scalebar']) {
      const el = document.querySelector(sel);
      if (el && !el.hidden && el.offsetParent !== null) zones.push(toNdc(el.getBoundingClientRect()));
    }
    const inZ = (x, y) => zones.some((z) => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]);
    const f = a.rig.focus.clone();
    const fv = f.clone().project(cam);
    const fOut = Math.abs(fv.x) > 1 || Math.abs(fv.y) > 1 || f.clone().sub(cam.position).dot(fwd) <= 0.3;
    const m = new THREE.Matrix4(), p = new THREE_V();
    const list = [];
    let N = 0, OUT = 0, UI = 0;
    for (const s of a.rig._subjects?.() ?? []) {
      if (roles && !roles.includes(s.role)) continue;
      let pts = s.points;
      if (s.object.isInstancedMesh) {
        pts = [];
        for (let i = 0; i < s.object.count; i++) {
          s.object.getMatrixAt(i, m);
          if (Math.abs(m.determinant()) < 1e-12) continue;
          pts.push(new THREE_V().setFromMatrixPosition(m).applyMatrix4(s.object.matrixWorld));
        }
      }
      if (!pts?.length) pts = [s.center];
      let n = 0, out = 0, ui = 0;
      for (const q of pts) {
        if (q.distanceTo(f) > radius) continue;
        const z = p.copy(q).sub(cam.position).dot(fwd);
        if (z <= 0.3 || cocK * Math.max(0, Math.abs(z - focus) - range) / z > px) continue;
        p.copy(q).project(cam);
        n++;
        if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) out++; else if (inZ(p.x, p.y)) ui++;
      }
      if (!n) continue;
      N += n; OUT += out; UI += ui;
      list.push({ role: s.role, n, out: +(out / n).toFixed(3), ui: +(ui / n).toFixed(3) });
    }
    list.sort((x, y) => y.out + y.ui - x.out - x.ui);
    return {
      focus: { out: fOut, ui: !fOut && inZ(fv.x, fv.y) }, n: N,
      out: +(OUT / Math.max(1, N)).toFixed(3), ui: +(UI / Math.max(1, N)).toFixed(3), worst: list[0]?.role ?? (roles ? `sujet absent (${roles.join(', ')})` : null), list, roles,
    };
  };
  /**
   * Mouvement réduit (§5.4) : pour chaque étape des chapitres qui touchent [t0, t1], au début (après le voile de
   * coupe) et à la fin (avant l'arrêt), le sujet net doit être entier dans l'image et hors interface (frameCheck) ;
   * le sujet : les rôles que nomme l'étape (beats[k].subject), sinon tout acteur net près du point focal.
   * Une étape coupée en plans fixes successifs (chapter.reducedCuts) : chaque plan vérifié (« début* », « fin* »).
   * Taille : hauteur occupée par le sujet nommé (subjectSpan) au moins `minSpan` de la zone libre (0 : non
   * contrôlée ; le sujet du chapitre 6 est contrôlé à 0,35).
   * À lancer avec prefers-reduced-motion actif. Renvoie { reduced, rows: [[t, chapitre, étape, 'début'|'fin',
   * points nets du sujet, pire rôle (ou foyer hors cadre / sous l'interface, ou « petit »), part hors cadre, part
   * sous l'interface, ok, hauteur]], fails }.
   */
  H.reducedCheck = (t0 = 0, t1 = a.timeline.duration, { tol = 0.02, px = 1.6, radius = 5, minSpan = 0 } = {}) => {
    const tl = a.timeline, rows = [];
    const reduced = a.rig.reducedMotion;
    tl.chapters.forEach((c, i) => {
      const st = tl.starts[i], en = st + c.duration;
      if (en <= t0 || st >= t1) return;
      const beats = (c.beats ?? [{ id: 'start', at: 0 }]).map((b) => st + b.at * c.duration);
      beats.forEach((g, k) => {
        const g1 = k + 1 < beats.length ? beats[k + 1] : en;
        // plans fixes successifs d'une étape (coupes internes, voir reduced-shot.js) : chacun vérifié aussi
        a.seek(Math.min(g1 - 0.12, g + 0.15));
        const cuts = (c.reducedCuts?.() ?? []).map((x) => st + x).filter((x) => x > g && x < g1);
        const edges = [g, ...cuts, g1];
        for (let e = 0; e + 1 < edges.length; e++) {
          for (const [when, t] of [[e ? 'début*' : 'début', edges[e] + 0.15], [e + 2 < edges.length ? 'fin*' : 'fin', edges[e + 1] - 0.12]]) {
            if (t < t0 || t > t1) continue;
            a.seek(t);
            const roles = c.beats?.[k]?.subject ?? null;
            const r = H.frameCheck({ px, radius, roles });
            const span = H.subjectSpan(roles, { px }).span;
            const small = minSpan > 0 && span < minSpan;
            const ok = r.n > 0 && !r.focus.out && !r.focus.ui && r.out <= tol && r.ui <= tol && !small;
            rows.push([+t.toFixed(2), c.id, c.beats?.[k]?.id ?? '', when, r.n, r.focus.out ? 'foyer hors cadre' : r.focus.ui ? 'foyer sous UI' : small ? 'petit' : r.worst, r.out, r.ui, ok, span]);
          }
        }
      });
    });
    return { reduced, rows, fails: rows.filter((r) => !r[8]) };
  };
  /**
   * Sujet nommé de l'étape (rôles) à l'instant courant : ses points nets (cercle de flou ≤ `px`) devant la caméra,
   * sans limite de rayon ; part hors de l'image (et, à part, celle des points à moins de `radius` du point de
   * mise au point, par défaut 60 % de la demi-hauteur de l'image à sa profondeur : une longue molécule peut déborder, pas la partie dont parle le texte), part sous l'interface des
   * points dans l'image, hauteur occupée par les points dans l'image rapportée à la hauteur de la zone libre du
   * cadrage (framing.rect), point de mise au point hors cadre ou sous l'interface.
   * Renvoie { n, out, ui, span, main: { n, out, ui } (points près du point net), focus: { out, ui } }.
   */
  H.subjectSpan = (roles, { px = 1.6, radius = null } = {}) => {
    const e = a.engine, cam = e.camera, sh = e.post.shared;
    e.render();
    cam.updateMatrixWorld();
    const fwd = cam.getWorldDirection(new THREE_V());
    const focus = sh.uFocus.value, range = sh.uRange.value, cocK = sh.uAperture.value * sh.uHalfH.value * sh.uCocScale.value;
    const zones = [...a.rig.uiZones];
    const toNdc = (r) => [(r.left / innerWidth) * 2 - 1, 1 - (r.bottom / innerHeight) * 2, (r.right / innerWidth) * 2 - 1, 1 - (r.top / innerHeight) * 2];
    for (const sel of ['#column', '.scalebar', '.top-left', '.top-actions', '#transport']) {
      const el = document.querySelector(sel);
      if (el && !el.hidden && el.offsetParent !== null) zones.push(toNdc(el.getBoundingClientRect()));
    }
    const inZ = (x, y) => zones.some((z) => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]);
    const rect = a.rig.framing.rect ?? [-1, -1, 1, 1];
    const m = new THREE.Matrix4(), p = new THREE_V();
    let n = 0, out = 0, ui = 0, y0 = Infinity, y1 = -Infinity;
    const main = { n: 0, out: 0, ui: 0, first: 0 }; // first : points nets du premier rôle dans l'image, hors interface
    const f = a.rig.focus.clone(), fv = f.clone().project(cam);
    // rayon par défaut : 60 % de la demi-hauteur de l'image à la profondeur du point net (plan serré : petit rayon)
    radius ??= 0.6 * Math.max(1, f.clone().sub(cam.position).dot(fwd)) * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const fOut = Math.abs(fv.x) > 1 || Math.abs(fv.y) > 1 || f.clone().sub(cam.position).dot(fwd) <= 0.3;
    for (const s of a.rig._subjects?.() ?? []) {
      if (roles && !roles.includes(s.role)) continue;
      let pts = s.points;
      if (s.object.isInstancedMesh) {
        pts = [];
        for (let i = 0; i < s.object.count; i++) {
          s.object.getMatrixAt(i, m);
          if (Math.abs(m.determinant()) < 1e-12) continue;
          pts.push(new THREE_V().setFromMatrixPosition(m).applyMatrix4(s.object.matrixWorld));
        }
      }
      if (!pts?.length) pts = [s.center];
      for (const q of pts) {
        const z = p.copy(q).sub(cam.position).dot(fwd);
        if (z <= 0.3 || cocK * Math.max(0, Math.abs(z - focus) - range) / z > px) continue;
        // près du point net, rôle principal (le premier nommé : une molécule voisine qui continue hors champ ne compte pas)
        const isMain = q.distanceTo(f) <= radius && (!roles || s.role === roles[0]);
        p.copy(q).project(cam);
        n++;
        if (isMain) main.n++;
        if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) { out++; if (isMain) main.out++; continue; }
        if (inZ(p.x, p.y)) { if (isMain) main.ui++; ui++; continue; }
        if (s.role === roles?.[0]) main.first++;
        y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
    }
    main.ui = +(main.ui / Math.max(1, main.n - main.out)).toFixed(3);
    main.out = +(main.out / Math.max(1, main.n)).toFixed(3);
    return { n, out: +(out / Math.max(1, n)).toFixed(3), ui: +(ui / Math.max(1, n - out)).toFixed(3), span: y1 > y0 ? +((y1 - y0) / (rect[3] - rect[1])).toFixed(2) : 0, main, focus: { out: fOut, ui: !fOut && inZ(fv.x, fv.y) } };
  };
  /**
   * Début de chaque étape (chapitres qui touchent [t0, t1]) : de −0,2 à +1,0 s autour du début (pas `step`), le
   * sujet nommé (beats[k].subject) est net (au moins `minN` points), le point de mise au point dans l'image et hors
   * interface, les points du sujet près de lui hors de l'image au plus `tol`, et, parmi eux, ceux dans l'image sous
   * l'interface au plus `tol`, et il occupe au moins `minSpan` de la hauteur
   * libre (subjectSpan). Voile de raccord exclu. Renvoie une ligne par étape : [début, chapitre, étape, pire
   * instant, n, hors cadre, sous UI (près du point net), hauteur, ok, défaut].
   * Le PREMIER rôle de beats[k].subject est le rôle principal : au moins un de ses points nets doit être dans
   * l'image, hors interface (défaut « <rôle> absent ») ; les chapitres le placent en tête (revue C5).
   */
  H.stepStartCheck = (t0 = 0, t1 = a.timeline.duration, { step = 0.2, tol = 0.15, minSpan = 0.3, minN = 3 } = {}) => {
    const tl = a.timeline, rows = [];
    tl.chapters.forEach((c, i) => {
      const st = tl.starts[i], en = st + c.duration;
      if (en <= t0 || st >= t1) return;
      (c.beats ?? []).forEach((b) => {
        const g = st + b.at * c.duration;
        if (g < t0 || g > t1) return;
        const roles = b.subject ?? null;
        let worst = null;
        for (let t = g - 0.2; t <= g + 1.0 + 1e-9; t += step) {
          if (t < st || t > en) continue; // (avant le début du chapitre : la scène du précédent)
          a.seek(t);
          if (a.engine.veil > 0.3) continue;
          const r = H.subjectSpan(roles);
          const why = r.n < minN ? 'sujet non net' : roles && r.main.first < 1 ? `${roles[0]} absent` : r.focus.out ? 'foyer hors cadre' : r.focus.ui ? 'foyer sous UI' : r.main.out > tol ? 'hors cadre' : r.main.ui > tol ? 'sous UI' : r.span < minSpan ? 'petit' : '';
          const score = (why === 'sujet non net' ? 4 : why === 'petit' ? 1 : why ? 2 : 0) + r.main.out + r.main.ui;
          if (!worst || score > worst.score) worst = { t, r, why, score };
        }
        if (!worst) return;
        rows.push([+g.toFixed(2), c.id, b.id, +worst.t.toFixed(2), worst.r.n, worst.r.main.out, worst.r.main.ui, worst.r.span, !worst.why, worst.why]);
      });
    });
    return rows;
  };
  /**
   * Coût processeur d'un saut (a.seek sans rendu WebGL : chapitres, caméra, étiquettes), image après image de t0
   * à t1 au pas `dt`. Renvoie { max: [ms, t], p95, median, n }.
   */
  H.seekCost = ({ t0 = 0, t1 = a.timeline.duration, dt = 1 / 30 } = {}) => {
    const list = [];
    for (let t = t0; t <= t1 + 1e-9; t += dt) {
      const s = performance.now();
      a.seek(t, false);
      list.push([performance.now() - s, t]);
    }
    const ms = list.map((x) => x[0]).sort((p, q) => p - q);
    const mx = list.reduce((m, x) => (x[0] > m[0] ? x : m), [0, 0]);
    return { max: [+mx[0].toFixed(1), +mx[1].toFixed(2)], p95: +ms[Math.floor(ms.length * 0.95)].toFixed(1), median: +ms[ms.length >> 1].toFixed(1), n: list.length };
  };
  /**
   * Durée d'affichage de chaque étiquette : balaie [t0, t1] au pas `step` (sans rendu WebGL) ; une
   * étiquette compte quand son opacité est ≥ `alpha`. Renvoie les plages continues [texte, début, durée],
   * triées par durée croissante (les plus brèves d'abord).
   */
  H.labelDurations = (t0 = 0, t1 = a.timeline.duration, step = 0.1, alpha = 0.5) => {
    const open = new Map(), runs = [];
    for (let t = t0; t <= t1 + 1e-9; t += step) {
      a.seek(t, false);
      const seen = new Set();
      for (const el of document.querySelectorAll('.ov-label')) {
        if (el.hidden || +el.style.opacity < alpha) continue;
        const txt = el.textContent.trim();
        seen.add(txt);
        if (!open.has(txt)) open.set(txt, t);
      }
      for (const [txt, s] of open) if (!seen.has(txt)) { runs.push([txt, +s.toFixed(2), +(t - s).toFixed(2)]); open.delete(txt); }
    }
    for (const [txt, s] of open) runs.push([txt, +s.toFixed(2), +(t1 - s + step).toFixed(2), 'fin']);
    return runs.sort((p, q) => p[2] - q[2]);
  };
  /**
   * Repère de survol / sélection : met `role` en surbrillance (v = 0,5 survol, 1 sélection), lit les pixels
   * juste à gauche des bords de l'objet ; renvoie l'écart OKLab moyen à #FFD166 et la largeur médiane
   * (pixels de l'écran) de l'anneau.
   */
  H.ringColor = (role, v = 0.5) => {
    let m = null;
    a.engine.root.traverse((o) => { if (!m && o.isMesh && o.userData.role === role) m = o; });
    if (!m) return 'no mesh';
    a.style.setHighlight(m, v);
    const e = a.engine, post = e.post, r = e.renderer;
    e.render();
    const W = post.size.x, Hh = post.size.y, mask = new Uint8Array(W * Hh * 4);
    r.readRenderTargetPixels(post.maskRT, 0, 0, W, Hh, mask);
    const gl = r.getContext(), GW = gl.drawingBufferWidth, GH = gl.drawingBufferHeight;
    const px = new Uint8Array(GW * GH * 4);
    gl.readPixels(0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, px);
    a.style.setHighlight(m, 0);
    const sx = W / GW, ref = lab('#FFD166');
    const at = (x, y) => { const i = (y * GW + x) * 4; return lab('#' + [px[i], px[i + 1], px[i + 2]].map((c) => c.toString(16).padStart(2, '0')).join('')); };
    let n = 0; const acc = [0, 0, 0], widths = [];
    for (let y = 2; y < GH - 2; y += 9) for (let x = 14; x < GW - 2; x++) {
      if (mask[(Math.floor(y * sx) * W + Math.floor(x * sx)) * 4 + 1] > 10) continue;
      if (mask[(Math.floor(y * sx) * W + Math.floor((x + 1) * sx)) * 4 + 1] < 10) continue;
      const c = at(x - 1, y); acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2]; n++;
      let w = 0;
      for (let k = 0; k < 12; k++) { const l = at(x - k, y); if (Math.hypot(l[0] - ref[0], l[1] - ref[1], l[2] - ref[2]) < 0.1) w++; else break; }
      widths.push(w);
    }
    if (!n) return 'no edge';
    const mm = acc.map((c) => c / n);
    widths.sort((p, q) => p - q);
    return { role, v, n, dE: +Math.hypot(mm[0] - ref[0], mm[1] - ref[1], mm[2] - ref[2]).toFixed(3), width: widths[widths.length >> 1], dpr: r.getPixelRatio() };
  };
  /**
   * « Le temps commande tout » : pour chaque instant (par défaut ±0,5 s de chaque frontière de chapitre et
   * `n` instants répartis), image atteinte en lecture (depuis t − `lead` s, images de 1/30 s) comparée à
   * l'image après UN seul seek(t) en pause depuis le début, depuis la fin et depuis un autre instant.
   * Empreinte FNV-1a de tous les octets. Qualité adaptative coupée pendant la mesure (elle changerait
   * l'image). Renvoie la liste des instants en écart (vide = conforme).
   */
  H.seekCheck = (n = 6, { times = null, lead = 8 } = {}) => {
    const e = a.engine, tl = a.timeline, D = tl.duration, out = [];
    const adaptive = e.adaptive;
    e.adaptive = false;
    const shot = () => {
      e.render();
      const gl = e.renderer.getContext(), px = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let x = 0x811c9dc5;
      for (let i = 0; i < px.length; i++) { x ^= px[i]; x = Math.imul(x, 0x01000193); }
      return (x >>> 0).toString(16);
    };
    const list = times ?? [
      ...tl.starts.slice(1).flatMap((s) => [s - 0.5, s + 0.5]),
      ...Array.from({ length: n }, (_, k) => 2 + (D - 4) * (k + 0.5) / n),
    ].sort((p, q) => p - q);
    for (const t0 of list) {
      // lecture jusqu'à t0 (dernier pas raccourci pour y tomber)
      a.seek(Math.max(0, t0 - lead));
      tl.play();
      while (tl.time < t0 - 1e-9) a.advance(Math.min(1 / 30, t0 - tl.time));
      tl.pause();
      const t = tl.time, hPlay = shot();
      a.seek(0); a.seek(t); const h0 = shot();
      a.seek(D); a.seek(t); const hD = shot();
      a.seek((t * 7919) % D); a.seek(t); const hO = shot();
      if (h0 !== hPlay || hD !== hPlay || hO !== hPlay) out.push({ t: +t.toFixed(3), play: hPlay, fromStart: h0, fromEnd: hD, fromElsewhere: hO });
    }
    e.adaptive = adaptive;
    return out;
  };
  a.debug = H;
  return H;
}
