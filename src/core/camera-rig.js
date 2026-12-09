// Caméra : trajectoire guidée par le chapitre (fonction pure du temps) + contrôle libre (orbite, zoom)
// + retour à la visite. Le cadrage place la cible du chapitre du côté opposé au panneau de texte (§5.3).
//
// API côté chapitre (ctx.camera) :
//   setShot(position, target, fov?)   pose guidée de l'image courante (Vector3 ou [x, y, z])
//   setFocus(point)                   point net (Vector3 ou [x, y, z]) : la mise au point suit sa profondeur
//   scoreShot(shot, subjects)         note d'un plan candidat (0 = parfait), à minimiser au choix des plans :
//       shot = { position, target, fov? } ; subjects = [{ position, radius, role }] avec role
//       'target' (acteur net du plan), 'next' (cible du plan suivant : doit déjà être dans la zone sûre
//       de 80 %, pour que la mise au point qui précède la caméra tombe sur un objet visible) ou 'other'.
//       Pénalise tout acteur sous l'interface (colonne, barre de lecture, boutons) ou à moins de 6 % du bord.
//   project(point, out?)              coordonnées écran (NDC) d'un point dans l'image réelle courante
//   viewOf(shot)                      { position, target, fov, aspect, framing } pour style.createDecor({ views })
//   framing, uiZones                  lecture seule : cadrage et zones d'interface (NDC)
// Garde-fou de mise au point : tant que le point focal n'est pas dans la zone sûre (80 % de l'image),
// la profondeur de mise au point ne va qu'à mi-chemin entre la cible du plan et ce point (focusPoint).
// API côté application :
//   update(time, realDt)  calcule la caméra réelle ; setFraming({ x, y }) ; setUiZones(rects) ;
//   setFocusObject(objet | null) (la mise au point suit un objet sélectionné) ; resume() ; mode ; onMode(fn)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { easeInOut } from './math.js';

const TAU = Math.PI * 2;
const toVec = (v, out) => (Array.isArray(v) ? out.set(v[0], v[1], v[2]) : out.copy(v));

export class CameraRig {
  /**
   * @param {THREE.PerspectiveCamera} camera  caméra réelle (rendue)
   * @param {HTMLElement} dom                 élément qui reçoit les gestes
   * @param {object} [o]  reducedMotion
   */
  constructor(camera, dom, { reducedMotion = false } = {}) {
    this.camera = camera;
    this.reducedMotion = reducedMotion;
    this.mode = 'guided'; // 'guided' | 'free' | 'returning'
    this.framing = { x: 0.3, y: 0 }; // position écran (NDC) de la cible guidée
    this.shotPos = new THREE.Vector3(0, 2, 14);
    this.shotTarget = new THREE.Vector3();
    this.shotFov = 34;
    this.focus = new THREE.Vector3();
    this.focusPoint = new THREE.Vector3(); // point focal effectif (après garde-fou), lu par le moteur
    this.uiZones = []; // rectangles NDC [x0, y0, x1, y1] occupés par l'interface
    this._focusObj = null;
    this._focusObjW = 0;
    this._listeners = new Set();
    this._probe = new THREE.PerspectiveCamera();
    this._ndc = new THREE.Vector3();
    this._pa = new THREE.Vector3();
    this._pb = new THREE.Vector3();

    // Caméra virtuelle pilotée par OrbitControls ; la caméra réelle = virtuelle + décalage de cadrage.
    this.virtual = new THREE.PerspectiveCamera(camera.fov, camera.aspect, camera.near, camera.far);
    const c = new OrbitControls(this.virtual, dom);
    c.enableDamping = true;
    c.dampingFactor = 0.08;
    c.enablePan = false;
    c.rotateSpeed = 0.55;
    c.zoomSpeed = 0.8;
    c.minDistance = 3;
    c.maxDistance = 60;
    this.controls = c;

    // Un clic (sans glisser) ne doit pas quitter la visite : seuil de 4 px ou molette.
    let down = null, moved = false;
    this._interacting = false;
    dom.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; moved = false; });
    dom.addEventListener('pointermove', (e) => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) moved = true;
    });
    window.addEventListener('pointerup', () => { down = null; });
    dom.addEventListener('wheel', () => { moved = true; }, { passive: true, capture: true });
    c.addEventListener('start', () => { this._interacting = true; });
    c.addEventListener('end', () => { this._interacting = false; });
    c.addEventListener('change', () => {
      if (this._interacting && moved && this.mode !== 'free') this._setMode('free');
    });

    this._ret = null;
    this._v = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3();
    this._q = new THREE.Quaternion();
  }

  onMode(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }

  _setMode(m) {
    if (m === this.mode) return;
    this.mode = m;
    for (const fn of this._listeners) fn(m);
  }

  /** Emplacement écran de la cible guidée (NDC, -1..1). Réglé par l'interface selon la mise en page. */
  setFraming(f) { this.framing = { ...this.framing, ...f }; }

  /** Zones de l'écran couvertes par l'interface, en NDC : [[x0, y0, x1, y1], …]. */
  setUiZones(rects) { this.uiZones = rects.map((r) => r.slice()); }

  /** La mise au point suit cet objet (sélection) ; null rend la main au chapitre. Fondu de 1 s. */
  setFocusObject(object) { this._focusObj = object ?? null; }

  /**
   * Vue d'un plan telle que la verra la caméra réelle (recul sur écran étroit compris), au format
   * attendu par style.createDecor({ views }) : { position, target, fov, aspect, framing }.
   */
  viewOf(shot) {
    const tgt = toVec(shot.target, new THREE.Vector3());
    const fit = Math.max(1, 0.75 / Math.max(0.2, this.camera.aspect));
    const pos = toVec(shot.position, new THREE.Vector3()).sub(tgt).multiplyScalar(fit).add(tgt);
    return { position: pos.toArray(), target: tgt.toArray(), fov: shot.fov ?? 34, aspect: this.camera.aspect, framing: { ...this.framing } };
  }

  /** Pose réelle (cadrage compris) d'un plan guidé, sans dérive, dans this._probe. */
  _posePlan(position, target, fov = 34) {
    const cam = this.camera, p = this._probe;
    p.aspect = cam.aspect; p.fov = fov; p.near = cam.near; p.far = cam.far;
    const tgt = toVec(target, this._v2);
    const fit = Math.max(1, 0.75 / Math.max(0.2, cam.aspect));
    toVec(position, p.position).sub(tgt).multiplyScalar(fit).add(tgt);
    p.lookAt(tgt);
    p.updateProjectionMatrix();
    p.updateMatrixWorld();
    this._applyFraming(p, p.position.distanceTo(tgt), p.position);
    p.updateMatrixWorld();
    return p;
  }

  /** Décale `out` (position de la caméra cam) pour amener sa cible au point de cadrage. */
  _applyFraming(cam, d, out) {
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    this._right.setFromMatrixColumn(cam.matrixWorld, 0);
    this._up.setFromMatrixColumn(cam.matrixWorld, 1);
    return out.addScaledVector(this._right, -this.framing.x * d * tv * cam.aspect)
      .addScaledVector(this._up, -this.framing.y * d * tv);
  }

  /** NDC d'un point dans l'image réelle (z > 1 : derrière la caméra). */
  project(point, out = new THREE.Vector3(), camera = this.camera) {
    const rel = toVec(point, this._pa).sub(camera.position);
    const behind = rel.dot(camera.getWorldDirection(this._pb)) <= 0;
    toVec(point, out).project(camera);
    if (behind) out.set(9, 9, 2); // derrière la caméra : loin hors champ
    return out;
  }

  /**
   * Note d'un plan candidat : 0 si tout est lisible, plus si un acteur passe sous l'interface,
   * est coupé par le bord, ou si la cible suivante n'est pas déjà dans la zone sûre.
   * @param {{ position, target, fov? }} shot
   * @param {Array<{ position, radius?: number, role?: 'target'|'next'|'other' }>} subjects
   */
  scoreShot(shot, subjects) {
    const cam = this._posePlan(shot.position, shot.target, shot.fov ?? 34);
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const fwd = cam.getWorldDirection(new THREE.Vector3());
    const ndc = new THREE.Vector3();
    const EDGE = 0.88; // 6 % de la largeur ou de la hauteur
    let score = 0;
    for (const s of subjects) {
      const role = s.role ?? 'other';
      const pos = toVec(s.position, new THREE.Vector3());
      const d = pos.clone().sub(cam.position).dot(fwd);
      if (d <= 0.5) { score += role === 'other' ? 0 : 50; continue; }
      ndc.copy(pos).project(cam);
      const ry = (s.radius ?? 1) / (d * tv), rx = ry / cam.aspect;
      const x0 = ndc.x - rx, x1 = ndc.x + rx, y0 = ndc.y - ry, y1 = ndc.y + ry;
      const outside = x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1;
      if (role === 'next') {
        const m = Math.max(Math.abs(ndc.x), Math.abs(ndc.y));
        score += 10 * Math.max(0, m - 0.8);
      }
      if (outside && role === 'other') continue;
      const w = role === 'other' ? 1 : 3;
      // coupé par le bord (marge de 6 %)
      score += w * (Math.max(0, x1 - EDGE) + Math.max(0, -EDGE - x0) + Math.max(0, y1 - EDGE) + Math.max(0, -EDGE - y0));
      // sous l'interface : part de l'acteur recouverte
      const area = Math.max(1e-6, (x1 - x0) * (y1 - y0));
      for (const z of this.uiZones) {
        const ix = Math.max(0, Math.min(x1, z[2]) - Math.max(x0, z[0]));
        const iy = Math.max(0, Math.min(y1, z[3]) - Math.max(y0, z[1]));
        score += 4 * (role === 'other' ? 2 : 3) * (ix * iy) / area;
      }
    }
    return score;
  }

  // --- API des chapitres ---
  setShot(position, target, fov = 34) {
    toVec(position, this.shotPos);
    toVec(target, this.shotTarget);
    this.shotFov = fov;
  }

  setFocus(point) { toVec(point, this.focus); }

  /** Revient à la trajectoire guidée (fondu de 1,2 s ; instantané en mouvement réduit). */
  resume() {
    if (this.mode === 'guided') return;
    this._ret = this.reducedMotion ? null : {
      t: 0, pos: this.camera.position.clone(), quat: this.camera.quaternion.clone(), fov: this.camera.fov,
    };
    this._setMode(this._ret ? 'returning' : 'guided');
  }

  /**
   * Calcule la caméra réelle.
   * @param {number} time    temps global de la ligne de temps (dérive pure du temps)
   * @param {number} realDt  secondes réelles (seulement pour le retour à la visite et l'inertie du mode libre)
   * @returns {boolean} vrai si la caméra a bougé pour une raison indépendante de la ligne de temps
   */
  update(time, realDt) {
    const cam = this.camera, v = this.virtual, c = this.controls;
    v.aspect = cam.aspect;
    let moving = false;
    if (this.mode === 'free') {
      moving = c.update(realDt);
    } else {
      // pose guidée : plan du chapitre + recul sur écran étroit + dérive lente (§5.3)
      const fit = Math.max(1, 0.75 / Math.max(0.2, cam.aspect));
      v.position.copy(this.shotPos).sub(this.shotTarget).multiplyScalar(fit).add(this.shotTarget);
      if (!this.reducedMotion) {
        v.position.x += 0.8 * Math.sin((TAU * time) / 150);
        v.position.y += 0.45 * Math.sin((TAU * time) / 170 + 1);
        v.position.z += 0.6 * Math.sin((TAU * time) / 130 + 2);
      }
      v.fov = this.shotFov;
      v.lookAt(this.shotTarget);
      c.target.copy(this.shotTarget);
    }
    v.updateProjectionMatrix();
    v.updateMatrixWorld();

    // cadrage : translation latérale pour amener la cible à (framing.x, framing.y) à l'écran
    this._applyFraming(v, v.position.distanceTo(c.target), this._v.copy(v.position));

    if (this.mode === 'returning' && this._ret) {
      const r = this._ret;
      r.t += realDt / 1.2;
      const k = easeInOut(r.t);
      cam.position.lerpVectors(r.pos, this._v, k);
      cam.quaternion.slerpQuaternions(r.quat, v.quaternion, k);
      cam.fov = r.fov + (v.fov - r.fov) * k;
      moving = true;
      if (r.t >= 1) { this._ret = null; this._setMode('guided'); }
    } else {
      cam.position.copy(this._v);
      cam.quaternion.copy(v.quaternion);
      cam.fov = v.fov;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    // Mise au point : objet sélectionné (fondu d'1 s en temps réel) ou point du chapitre,
    // avec garde-fou : hors de la zone sûre, la profondeur ne va qu'à mi-chemin depuis la cible.
    const objW = this._focusObjW;
    const wantObj = this._focusObj && this._focusObj.parent ? 1 : 0;
    if (objW !== wantObj) {
      this._focusObjW = this.reducedMotion ? wantObj : THREE.MathUtils.clamp(objW + Math.sign(wantObj - objW) * realDt, 0, 1);
      moving = true;
    }
    const anchor = this.mode === 'free' ? c.target : this.shotTarget;
    this._guarded(this.focus, anchor, this.focusPoint);
    if (this._focusObjW > 0 && this._focusObj) {
      const o = this._focusObj;
      if (!o.geometry?.boundingSphere) o.geometry?.computeBoundingSphere?.();
      const p = o.geometry?.boundingSphere ? this._ndc.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld) : o.getWorldPosition(this._ndc);
      const sel = this._guarded(p, anchor, new THREE.Vector3());
      this.focusPoint.lerp(sel, easeInOut(this._focusObjW));
    }
    return moving;
  }

  /** Garde-fou : point focal effectif pour `point`, ramené vers `anchor` s'il sort de la zone sûre. */
  _guarded(point, anchor, out) {
    const ndc = this.project(point, new THREE.Vector3());
    const m = Math.max(Math.abs(ndc.x), Math.abs(ndc.y));
    const k = 0.5 + 0.5 * (1 - THREE.MathUtils.smoothstep(m, 0.8, 1.0));
    return out.copy(anchor).lerp(point, k);
  }

  dispose() { this.controls.dispose(); }
}
