// Moteur : un seul renderer WebGL, la scène, la caméra, l'ambiance, le post-traitement 09,
// la boucle d'animation, le redimensionnement et la qualité adaptative (§6).
//
//   const engine = new Engine(canvas);
//   engine.onFrame((dt) => { … });     // appelé à chaque image avant le rendu (dt réel en s)
//   engine.root                         // THREE.Group où les chapitres ajoutent leurs objets
//   engine.focusPoint                   // point focal (monde) : la mise au point suit sa profondeur
//   engine.veil, engine.grainTime       // voile de transition (0..1), temps du grain
//   engine.invalidate()                 // demande une image (le rendu se fait à la demande)
//   engine.canAdapt = () => bool        // la qualité adaptative n'agit que si vrai (ex. : en lecture, pas en pause)
//   engine.start() / engine.stop()
import * as THREE from 'three';
import { PostPipeline, POST_09, style } from '../style/index.js';

const DPR_STEPS = [1.75, 1.5, 1.25, 1];
// Palier de départ : temps GPU médian des images CALIB_FRAMES (après CALIB_SKIP images de mise en route),
// mesuré par une lecture synchrone ; le pixel ratio de départ est le plus grand qui tient dans CALIB_BUDGET ms.
const CALIB_SKIP = 4;
const CALIB_FRAMES = 8;
const CALIB_BUDGET = 14;

export class Engine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} [o]  maxDpr (≤ 2 ; ≤ 4 si adaptive est faux), mobile (démarre au ratio 1,5), adaptive (qualité adaptative),
   *   outlineScale (largeur du liseré d'encre, × 1 par défaut)
   */
  constructor(canvas, { maxDpr = 2, mobile = false, adaptive = true, outlineScale = 1 } = {}) {
    this.canvas = canvas;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    renderer.toneMapping = POST_09.toneMapping;
    renderer.toneMappingExposure = POST_09.exposure;
    renderer.setClearColor('#020d1a', 1);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.root.name = 'chapter-root';
    this.scene.add(this.root);
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);
    this.camera.position.set(0, 0, 14);
    this.ambience = style._createAmbience(this.scene);
    this.post = new PostPipeline(renderer);
    // largeur du liseré d'encre (pixels de l'image) : × outlineScale (capture 2160p : × 2, même dessin qu'en 1080p)
    this.post.gradeMat.uniforms.uOutlineWidth.value *= outlineScale;

    this.focusPoint = new THREE.Vector3();
    this.focusRange = null; // demi-profondeur de la zone nette (null : réglage de post.js)
    this.veil = 0;
    this.grainTime = 0;

    // site : pixel ratio plafonné à 2 ; capture vidéo (sans qualité adaptative) : jusqu'à 4 (2160p = page × 3)
    this.maxDpr = Math.min(adaptive ? 2 : 4, maxDpr);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr, mobile ? 1.5 : 4);
    this.adaptive = adaptive;
    this.tier = 0;
    this.cssSize = new THREE.Vector2(1, 1);
    this.fps = 0;
    this.frameMs = 0;

    this._frameFns = new Set();
    this._dirty = true;
    this.running = false;
    this._tick = this._tick.bind(this);
    this._renderTimes = [];
    this._slowSince = -1;
    this._lastAdapt = 0;
    this._fwd = new THREE.Vector3();
    this._tmp = new THREE.Vector3();
    this._qualityFns = new Set();
    this.canAdapt = () => true;
    this._calib = adaptive; // vrai tant que le palier de départ n'est pas choisi (première image)
    this._syncRT = null;
    this._syncPx = new Uint8Array(4);
  }

  /** Callback appelé à chaque image : fn(dt secondes réelles, now ms). Renvoie le désabonnement. */
  onFrame(fn) { this._frameFns.add(fn); return () => this._frameFns.delete(fn); }

  /** Callback appelé à chaque changement de palier de qualité : fn(tier, description). */
  onQualityChange(fn) { this._qualityFns.add(fn); return () => this._qualityFns.delete(fn); }

  invalidate() { this._dirty = true; }

  setSize(w, h) {
    this.cssSize.set(Math.max(1, w), Math.max(1, h));
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.cssSize.x, this.cssSize.y, false);
    this.camera.aspect = this.cssSize.x / this.cssSize.y;
    this.ambience.setAspect?.(this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.post.setSize(this.cssSize.x * this.dpr, this.cssSize.y * this.dpr, this.dpr);
    this._dirty = true;
  }

  /** Profondeur en espace vue du point focal. */
  focusDepth() {
    const c = this.camera;
    c.getWorldDirection(this._fwd);
    return Math.max(0.5, this._fwd.dot(this._tmp.subVectors(this.focusPoint, c.position)));
  }

  /** Rend une image immédiatement. */
  render() {
    const t0 = performance.now();
    this.camera.updateMatrixWorld();
    this.post.render(this.scene, this.camera, {
      focus: this.focusDepth(), range: this.focusRange, time: this.grainTime, veil: this.veil, veilColor: this.ambience.fogColor,
    });
    this._dirty = false;
    this.frameMs = performance.now() - t0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = performance.now();
    requestAnimationFrame(this._tick);
  }

  stop() { this.running = false; }

  _tick(now) {
    if (!this.running) return;
    requestAnimationFrame(this._tick);
    const dt = Math.min(0.1, Math.max(0, (now - this._last) / 1000));
    this._last = now;
    for (const fn of this._frameFns) fn(dt, now);
    if (!this._dirty) { this._renderTimes.length = 0; this._slowSince = -1; return; }
    if (this._calib) this._calibrate();
    this.render();
    this._measure(now, dt);
  }

  // Attend la fin du travail du GPU (lecture d'un pixel d'une petite cible).
  _gpuSync() {
    const r = this.renderer;
    this._syncRT ??= new THREE.WebGLRenderTarget(1, 1);
    r.setRenderTarget(this._syncRT);
    r.clear();
    const gl = r.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this._syncPx);
    r.setRenderTarget(null);
  }

  // Palier de départ, une fois, à la première image : quelques images de la scène de départ rendues et
  // mesurées une à une (≈ 0,1 à 0,3 s) ; le coût est supposé proportionnel au nombre de pixels.
  _calibrate() {
    const c = [];
    for (let i = 0; i < CALIB_SKIP + CALIB_FRAMES; i++) {
      const t0 = performance.now();
      this.render();
      this._gpuSync();
      c.push(performance.now() - t0);
    }
    const ms = c.slice(CALIB_SKIP).sort((p, q) => p - q)[CALIB_FRAMES >> 1];
    this._calib = null;
    this.calibMs = ms;
    const d0 = this.dpr;
    for (const d of DPR_STEPS) {
      if (ms * (this.dpr / d0) ** 2 <= CALIB_BUDGET) break;
      if (this.dpr > d + 1e-6) this._degrade(); // pixel ratio suivant (= d)
    }
  }

  // Cadence et dégradation adaptative : sous 55 i/s (palier 0) puis 45 i/s pendant 2 s, palier suivant ;
  // jamais de remontée.
  _measure(now, dt) {
    const times = this._renderTimes;
    if (dt > 0.25) times.length = 0; // onglet en arrière-plan, chargement : on repart à zéro
    times.push(now);
    while (times.length && now - times[0] > 1000) times.shift();
    this.fps = times.length;
    // jamais en pause : l'image à l'instant t ne dépend que de t (à qualité donnée)
    if (!this.canAdapt()) { times.length = 0; this._slowSince = -1; return; }
    if (!this.adaptive || times.length < 10 || now - this._lastAdapt < 1500) return;
    // palier 0 : on passe au palier 1 dès 55 i/s (cible 60, §6.1) ; ensuite seuil de 45 i/s
    if (this.fps < (this.tier === 0 ? 55 : 45)) {
      if (this._slowSince < 0) this._slowSince = now;
      if (now - this._slowSince > 2000) {
        this._degrade();
        this._lastAdapt = now;
        this._slowSince = -1;
        times.length = 0;
      }
    } else this._slowSince = -1;
  }

  _degrade() {
    const steps = [
      ...DPR_STEPS.map((d) => () => {
        if (this.dpr <= d + 1e-6) return null;
        this.dpr = d;
        this.setSize(this.cssSize.x, this.cssSize.y);
        return `dpr ${d}`;
      }),
      () => { if (this.post.bloom.nMips <= 3) return null; this.post.reduceBloom(); return 'bloom 3'; },
      () => { if (this.post.dofDiv >= 4) return null; this.post.quarterDof(); return 'dof 1/4'; },
      () => { if (style.quality.decorScale <= 0.5) return null; style._setQuality({ decorScale: 0.5 }); return 'decor 1/2'; },
      () => { if (!this.post.outlineOn) return null; this.post.outlineOn = false; return 'outline off'; },
      () => { if (this._microOff) return null; this._microOff = true; style._setQuality({ microRelief: false }); return 'micro off'; },
    ];
    for (const step of steps) {
      const what = step();
      if (what) {
        this.tier += 1;
        for (const fn of this._qualityFns) fn(this.tier, what);
        this._dirty = true;
        return;
      }
    }
  }

  dispose() {
    this.stop();
    this.post.dispose();
    this.ambience.dispose();
    this.renderer.dispose();
  }
}
