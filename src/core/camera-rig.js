// Caméra : trajectoire guidée par le chapitre (fonction pure du temps) + contrôle libre (orbite, zoom)
// + retour à la visite. Le cadrage place la cible du chapitre du côté opposé au panneau de texte (§5.3).
//
// API côté chapitre (ctx.camera) :
//   setShot(position, target, fov?)   pose guidée de l'image courante (Vector3 ou [x, y, z])
//   setFocus(point, { range })        point net (Vector3 ou [x, y, z]) : la mise au point suit sa profondeur ;
//                                     range : demi-profondeur de la zone nette (défaut : post.js dof.range)
//   scoreShot(shot, subjects)         note d'un plan candidat (0 = parfait), à minimiser au choix des plans :
//       shot = { position, target, fov? } ; subjects = [{ position, radius, role }] avec role
//       'target' (acteur net du plan), 'next' (cible du plan suivant : doit déjà être dans la zone sûre
//       de 80 %, pour que la mise au point qui précède la caméra tombe sur un objet visible) ou 'other'.
//       Pénalise tout acteur sous l'interface (colonne, barre de lecture, boutons) ou à moins de 6 % du bord,
//       et tout acteur autre que la cible dont la taille à l'écran dépasse 25 % de la hauteur.
//       shot.previous = { position, target } (plan précédent) : pénalise un écart angulaire de plus de
//       CAMERA_MAX_SHOT_ANGLE (60°) entre les deux directions de vue.
//   follow(keys, seconds, { instant })  pose guidée d'une piste de plans [{ at, target, dir, dist }] :
//       direction interpolée sur la sphère, durée de chaque mouvement allongée pour que la vitesse
//       angulaire ne dépasse jamais CAMERA_MAX_RATE (25 °/s ; limite §5.3 : 30 °/s). Appelle setShot.
//       À préférer à setShot + track() pour tout mouvement entre deux plans.
//   shotKey(at, position, target)     clé de piste { at, target, dir, dist } pour follow()
//   project(point, out?)              coordonnées écran (NDC) d'un point dans l'image réelle courante
//   viewOf(shot)                      { position, target, fov, aspect, framing } pour style.createDecor({ views })
//   guidedPosition(pos, target, time) position réelle d'un plan guidé (recul, dérive, cadrage ; fonction pure)
//   framing, uiZones                  lecture seule : cadrage et zones d'interface (NDC)
// Garde-fou de mise au point : tant que le point focal n'est pas dans la zone sûre (80 % de l'image),
// la profondeur de mise au point ne va qu'à mi-chemin entre la cible du plan et ce point (focusPoint).
// API côté application :
//   setSubjects(fn)       fn() -> [{ center: Vector3, radius, role? }] : acteurs présents (monde). En caméra
//       libre, la caméra ne peut pas entrer dans un acteur (image vide). En visite guidée, la caméra suit le
//       plan du chapitre tel quel : aucun recadrage calculé depuis la scène (il faisait sauter la caméra
//       quand un acteur entrait ou sortait du champ) ; c'est le plan qui garde les acteurs hors de l'interface.
//   uiOverlap(subject, camera?) part de la boîte écran d'un acteur couverte par l'interface (0..1)
//   update(time, realDt)  calcule la caméra réelle ; setFraming({ x, y }) ; setUiZones(rects) ;
//   setFocusObject(objet | null) (la mise au point suit un objet sélectionné) ; resume() ; mode ; onMode(fn)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { easeInOut, smoothstep, angleBetween, moveDuration, mixPose, posePosition, trackPose, CAMERA_MAX_SHOT_ANGLE } from './math.js';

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
    this.focusRange = null; // demi-profondeur de la zone nette (unités) ; null : réglage par défaut (post.js)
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

    // Raccord sans voile entre deux chapitres du même lieu : le chapitre sortant pose sa caméra dans
    // `_from` (via this.outgoing), puis la caméra glisse de ce plan au premier plan de l'entrant.
    this._from = { pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 34, focus: new THREE.Vector3(), set: false };
    this._bridge = null;
    const from = this._from;
    /** Vue de la caméra donnée au chapitre sortant (ctx.outgoing.camera) : ses poses ne sont qu'enregistrées. */
    this.outgoing = Object.create(this, {
      setShot: { value: (position, target, fov = 34) => { toVec(position, from.pos); toVec(target, from.target); from.fov = fov; from.set = true; } },
      setFocus: { value: (point) => { toVec(point, from.focus); } },
    });
  }

  /**
   * Raccord en cours (réglé par l'application à chaque image, fonction pure du temps) :
   * { elapsed: secondes depuis la frontière, window: durée du raccord } ou null.
   */
  setBridge(b) {
    this._bridge = b && this._from.set ? b : null;
    if (!b) this._from.set = false;
  }

  /** Clé de piste pour follow() : { at, target, dir, dist } à partir d'une position et d'une cible. */
  shotKey(at, position, target) {
    const p = toVec(position, new THREE.Vector3()), t = toVec(target, new THREE.Vector3());
    const d = p.sub(t);
    return { at, target: t.toArray(), dir: d.clone().normalize().toArray(), dist: d.length() };
  }

  /** Pose guidée d'une piste de plans (voir en-tête) ; appelle setShot et renvoie la pose. */
  follow(keys, seconds, { instant = false, fov = 34 } = {}) {
    const pose = trackPose(keys, seconds, { instant });
    if (pose) this.setShot(pose.position, pose.target, fov);
    return pose;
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

  /** Acteurs à garder hors de l'interface : fn() -> [{ center: Vector3, radius, role? }] (null : aucun). */
  setSubjects(fn) { this._subjects = fn ?? null; }

  /**
   * Boîte écran (NDC) d'un acteur vu par `cam` : { x0, y0, x1, y1, ry, d } ou null derrière la caméra.
   * Avec `points` (sommets échantillonnés, monde) : boîte serrée de la forme réelle ; sinon boîte de la sphère.
   */
  _box(cam, center, radius, points = null) {
    const fwd = cam.getWorldDirection(this._pb);
    const rel = this._pa.copy(center).sub(cam.position);
    const d = rel.dot(fwd);
    if (d <= 0.5) return null;
    if (points?.length) {
      cam.updateMatrixWorld();
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, ok = true;
      for (const q of points) {
        if (this._pa.copy(q).sub(cam.position).dot(fwd) <= 0.1) { ok = false; break; }
        const n = this._ndc.copy(q).project(cam);
        x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y);
      }
      if (ok) return { x0, x1, y0, y1, ry: (y1 - y0) / 2, d };
    }
    const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const n = this._ndc.copy(center).project(cam);
    const ry = radius / (d * tv), rx = ry / cam.aspect;
    return { x0: n.x - rx, x1: n.x + rx, y0: n.y - ry, y1: n.y + ry, ry, d };
  }

  /**
   * Boîte (NDC) d'une masse ou d'un brin qui traverse l'image : plus de 70 % de la largeur ou 85 % de la
   * hauteur, ou forme allongée (rapport > 3) sur plus de 40 % de l'image. uiScan ne la compte pas.
   */
  static spansFrame(b) {
    const w = b.x1 - b.x0, h = b.y1 - b.y0;
    return w > 1.4 || h > 1.7 || (w > 0.8 && w > 3 * h) || (h > 0.8 && h > 3 * w);
  }

  /** Part de la boîte écran d'un acteur couverte par les zones d'interface (0..1). */
  uiOverlap(subject, cam = this.camera) {
    const b = this._box(cam, subject.center, subject.radius, subject.points);
    if (!b) return 0;
    const area = Math.max(1e-6, (b.x1 - b.x0) * (b.y1 - b.y0));
    let cover = 0;
    for (const z of this.uiZones) {
      const ix = Math.max(0, Math.min(b.x1, z[2]) - Math.max(b.x0, z[0]));
      const iy = Math.max(0, Math.min(b.y1, z[3]) - Math.max(b.y0, z[1]));
      cover += ix * iy;
    }
    return Math.min(1, cover / area);
  }

  /** Caméra libre : jamais à l'intérieur d'un acteur (l'image deviendrait vide). */
  _keepOutside(v) {
    const list = this._subjects?.();
    if (!list) return;
    for (const s of list) {
      const r = s.radius * 1.05 + 0.4;
      const dv = this._pa.copy(v.position).sub(s.center);
      const d = dv.length();
      if (d < r && d > 1e-6) v.position.copy(s.center).addScaledVector(dv, r / d);
    }
  }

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

  /** Position guidée avant cadrage : plan + recul sur écran étroit + dérive lente (§5.3), dans `out`. */
  _guidedBase(position, target, time, out) {
    const fit = Math.max(1, 0.75 / Math.max(0.2, this.camera.aspect));
    const tgt = toVec(target, this._gt ??= new THREE.Vector3());
    toVec(position, out).sub(tgt).multiplyScalar(fit).add(tgt);
    if (!this.reducedMotion) {
      out.x += 0.8 * Math.sin((TAU * time) / 150);
      out.y += 0.45 * Math.sin((TAU * time) / 170 + 1);
      out.z += 0.6 * Math.sin((TAU * time) / 130 + 2);
    }
    return out;
  }

  /**
   * Fonction pure : position réelle de la caméra pour un plan guidé (position, cible) au temps global `time` —
   * recul sur écran étroit, dérive lente et cadrage compris. Même calcul que update() ; pour viser un point de
   * passage (chapitre 0).
   */
  guidedPosition(position, target, time, fov = 34, out = new THREE.Vector3()) {
    const p = this._probeGuided ??= new THREE.PerspectiveCamera();
    p.aspect = this.camera.aspect; p.fov = fov; p.near = this.camera.near; p.far = this.camera.far;
    p.updateProjectionMatrix();
    const tgt = toVec(target, new THREE.Vector3());
    this._guidedBase(position, tgt, time, p.position);
    p.lookAt(tgt);
    p.updateMatrixWorld();
    return this._applyFraming(p, p.position.distanceTo(tgt), out.copy(p.position));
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
    if (shot.previous) { // pas plus de 60° entre deux plans consécutifs (vitesse angulaire bornée)
      const a = toVec(shot.position, new THREE.Vector3()).sub(toVec(shot.target, new THREE.Vector3()));
      const b = toVec(shot.previous.position, new THREE.Vector3()).sub(toVec(shot.previous.target, new THREE.Vector3()));
      const over = THREE.MathUtils.radToDeg(angleBetween(a.toArray(), b.toArray())) - CAMERA_MAX_SHOT_ANGLE;
      if (over > 0) score += 2 + over * 0.5;
    }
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
      // un autre acteur (forcément flou) ne doit pas remplir l'image : au plus 25 % de la hauteur
      if (role !== 'target' && !outside) score += 12 * Math.max(0, ry - 0.25);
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

  /**
   * Plan fixe qui cadre des points (monde) vus dans la direction `dir` : tous dans la zone libre du cadrage
   * (framing.rect, NDC), à `margin` de ses bords. Distance au moins `minDist`, au plus `maxDist` (avant le recul
   * de l'écran étroit, comme les clés de piste). Renvoie une clé { target, dir, dist, fits } (pour setShot) ;
   * fits : faux si les points ne tiennent pas dans la zone libre à maxDist.
   */
  fitShot(points, dir, { minDist = 4, maxDist = 200, margin = 0.05, fov = 34 } = {}) {
    const cam = this.camera, a = cam.aspect, tv = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    const fit = Math.max(1, 0.75 / Math.max(0.2, a));
    const r = this.framing.rect ?? [-1, -1, 1, 1];
    const R = [r[0] + margin, r[1] + margin * a, r[2] - margin, r[3] - margin * a];
    const rcx = (R[0] + R[2]) / 2, rcy = (R[1] + R[3]) / 2, rw = Math.max(0.1, R[2] - R[0]), rh = Math.max(0.1, R[3] - R[1]);
    const d = toVec(dir, new THREE.Vector3()).normalize();
    const x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), y = new THREE.Vector3().crossVectors(d, x);
    const t = new THREE.Vector3();
    for (const p of points) t.add(p);
    t.multiplyScalar(1 / Math.max(1, points.length));
    const fx = this.framing.x, fy = this.framing.y;
    // boîte NDC des points pour une cible t et une distance réelle D (cadrage compris)
    const box = (D) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of points) {
        const q = this._pa.subVectors(p, t);
        const z = Math.max(0.3, D - q.dot(d));
        const px = (q.dot(x) + fx * D * tv * a) / (z * tv * a), py = (q.dot(y) + fy * D * tv) / (z * tv);
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      return { x0, x1, y0, y1 };
    };
    let D = Math.max(minDist * fit, 4);
    for (let it = 0; it < 40; it++) {
      const bx = box(D);
      const k = Math.max((bx.x1 - bx.x0) / rw, (bx.y1 - bx.y0) / rh);
      // recentrage : décalage latéral de la cible (à la profondeur de la cible)
      t.addScaledVector(x, ((bx.x0 + bx.x1) / 2 - rcx) * D * tv * a * 0.8).addScaledVector(y, ((bx.y0 + bx.y1) / 2 - rcy) * D * tv * 0.8);
      D = THREE.MathUtils.clamp(D * Math.pow(Math.max(k, 1e-3), 0.7), Math.max(minDist * fit, 2), maxDist * fit);
    }
    const bx = box(D);
    const fits = bx.x0 >= R[0] - 0.01 && bx.x1 <= R[2] + 0.01 && bx.y0 >= R[1] - 0.01 && bx.y1 <= R[3] + 0.01;
    return { target: t.toArray(), dir: d.toArray(), dist: D / fit, fov, fits };
  }

  // --- API des chapitres ---
  setShot(position, target, fov = 34) {
    toVec(position, this.shotPos);
    toVec(target, this.shotTarget);
    this.shotFov = fov;
  }

  /** Point net ; range : demi-profondeur de la zone nette (unités), à redonner à chaque image (défaut sinon). */
  setFocus(point, { range = null } = {}) { toVec(point, this.focus); this.focusRange = range; }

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
      this._keepOutside(v);
    } else {
      // pose guidée : plan du chapitre + recul sur écran étroit + dérive lente (§5.3)
      const g = this._bridgePose();
      this._guidedBase(g.pos, g.target, time, v.position);
      v.fov = g.fov;
      v.lookAt(g.target);
      c.target.copy(g.target);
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
    const gb = this._bridgePose();
    const anchor = this.mode === 'free' ? c.target : gb.target;
    this._guarded(gb.focus, anchor, this.focusPoint);
    if (this._focusObjW > 0 && this._focusObj) {
      const o = this._focusObj;
      if (!o.geometry?.boundingSphere) o.geometry?.computeBoundingSphere?.();
      const p = o.geometry?.boundingSphere ? this._ndc.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld) : o.getWorldPosition(this._ndc);
      const sel = this._guarded(p, anchor, new THREE.Vector3());
      this.focusPoint.lerp(sel, easeInOut(this._focusObjW));
    }
    return moving;
  }

  /**
   * Raccord sans voile : la mise au point rejoint d'abord la nouvelle cible (1 s), puis la caméra
   * glisse 0,4 s plus tard du plan sortant au plan entrant (direction sur la sphère, vitesse bornée).
   */
  _bridgePose() {
    const g = this._g ??= { pos: new THREE.Vector3(), target: new THREE.Vector3(), focus: new THREE.Vector3(), fov: 34 };
    g.pos.copy(this.shotPos); g.target.copy(this.shotTarget); g.focus.copy(this.focus); g.fov = this.shotFov;
    const b = this._bridge, f = this._from;
    if (!b || !f.set) return g;
    const lead = 0.4;
    const a = { target: f.target.toArray(), dir: f.pos.clone().sub(f.target).toArray(), dist: f.pos.distanceTo(f.target) };
    const z = { target: this.shotTarget.toArray(), dir: this.shotPos.clone().sub(this.shotTarget).toArray(), dist: this.shotPos.distanceTo(this.shotTarget) };
    const D = Math.min(Math.max(1.5, b.window - lead), moveDuration(angleBetween(a.dir, z.dir), { minDuration: 1.5 }));
    const k = smoothstep(lead, lead + D, b.elapsed);
    g.focus.lerpVectors(f.focus, this.focus, smoothstep(0, 1, b.elapsed));
    if (k >= 1) return g;
    const p = mixPose(a, z, k);
    toVec(posePosition(p), g.pos);
    toVec(p.target, g.target);
    g.fov = f.fov + (this.shotFov - f.fov) * k;
    return g;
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
