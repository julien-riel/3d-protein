// Outils de vérification (développement, ou ?debug) : comptes de la foule, pipette, part d'un acteur
// au-dessus du seuil du bloom. Chargé à la demande par src/main.js ; jamais utilisé par le rendu.
export function installDebug(a) {
  const THREE_V = a.engine.camera.position.constructor;
  const H = {};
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
  H.bloomFrac = (role) => {
    const e = a.engine, post = e.post, r = e.renderer;
    e.render();
    let mesh = null;
    e.root.traverse((o) => { if (!mesh && o.isMesh && !o.isInstancedMesh && o.userData.role === role) mesh = o; });
    if (!mesh) return 'no mesh';
    mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox, cam = e.camera;
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
    for (let i = 0; i < 8; i++) {
      const v = new THREE_V(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(mesh.matrixWorld).project(cam);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const W = post.size.x, Hh = post.size.y;
    const X0 = Math.max(0, Math.floor((x0 + 1) / 2 * W)), X1 = Math.min(W, Math.ceil((x1 + 1) / 2 * W));
    const Y0 = Math.max(0, Math.floor((y0 + 1) / 2 * Hh)), Y1 = Math.min(Hh, Math.ceil((y1 + 1) / 2 * Hh));
    const w = X1 - X0, h = Y1 - Y0;
    if (w <= 0 || h <= 0) return 'off screen';
    const col = new Uint16Array(w * h * 4), mask = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(post.fullA, X0, Y0, w, h, col);
    r.readRenderTargetPixels(post.maskRT, X0, Y0, w, h, mask);
    const f = (b) => { const s = b >> 15, ex = (b >> 10) & 31, m = b & 1023; return (s ? -1 : 1) * (ex === 0 ? m / 1024 * 2 ** -14 : (1 + m / 1024) * 2 ** (ex - 15)); };
    let n = 0, over = 0;
    for (let i = 0; i < w * h; i++) {
      if (mask[i * 4] < 128) continue;
      n++;
      const L = 0.2126 * f(col[i * 4]) + 0.7152 * f(col[i * 4 + 1]) + 0.0722 * f(col[i * 4 + 2]);
      if (L > post.bloom.threshold) over++;
    }
    return { role, pixels: n, over: +(over / Math.max(1, n)).toFixed(3), box: [X0, Y0, w, h] };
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
  a.debug = H;
  return H;
}
