// Caméra : trajectoire guidée par le chapitre (fonction pure du temps) + contrôle libre (orbite, zoom)
// + retour à la visite. Le cadrage place la cible du chapitre du côté opposé au panneau de texte (§5.3).
//
// API côté chapitre (ctx.camera) :
//   setShot(position, target, fov?)   pose guidée de l'image courante (Vector3 ou [x, y, z])
//   setFocus(point)                   point net (Vector3 ou [x, y, z]) : la mise au point suit sa profondeur
// API côté application :
//   update(time, realDt)  calcule la caméra réelle ; setFraming({ x, y }) ; resume() ; mode ; onMode(fn)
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
    this._listeners = new Set();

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
    const d = v.position.distanceTo(c.target);
    const tv = Math.tan(THREE.MathUtils.degToRad(v.fov) / 2);
    this._right.setFromMatrixColumn(v.matrixWorld, 0);
    this._up.setFromMatrixColumn(v.matrixWorld, 1);
    this._v.copy(v.position)
      .addScaledVector(this._right, -this.framing.x * d * tv * v.aspect)
      .addScaledVector(this._up, -this.framing.y * d * tv);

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
    return moving;
  }

  dispose() { this.controls.dispose(); }
}
