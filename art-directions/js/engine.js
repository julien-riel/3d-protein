// Engine: one WebGL renderer, the shared molecular scene, the post pipeline and a style switcher.
import * as THREE from 'three';
import { MolecularScene, LAYOUT, CYCLE } from './scene.js';
import { PostPipeline } from './post.js';
import { STYLES } from './styles.js';

export { STYLES };
export const START_TIME = 0.3 * CYCLE; // a tRNA is mid-approach, one sits in P, one leaves E

const CAM_POS = LAYOUT.camPos;
const CAM_TARGET = LAYOUT.camTarget;

export class Engine {
  constructor(canvas, { maxDpr = 2, adaptive = false, preserveDrawingBuffer = false } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer });
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.maxDpr = maxDpr;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.adaptive = adaptive;
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 90);
    this.mol = new MolecularScene();
    this.post = new PostPipeline(this.renderer);
    this.ctx = { renderer: this.renderer };
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.paused = this.reducedMotion;
    this.time = START_TIME;
    this.cssSize = new THREE.Vector2(1, 1);
    this.styleIndex = -1;
    this.running = false;
    this.fps = 0;
    this._frames = [];
    this._lastStep = -1;
    this._dirty = true;
    this._tick = this._tick.bind(this);
    this._fwd = new THREE.Vector3();
    this.camPos = CAM_POS.clone();
    this.camTarget = CAM_TARGET.clone();
  }

  get style() { return STYLES[this.styleIndex]; }

  setStyle(i) {
    const n = STYLES.length;
    i = ((i % n) + n) % n;
    if (i === this.styleIndex) return;
    this.styleIndex = i;
    const st = STYLES[i];
    const r = this.renderer;
    r.toneMapping = st.toneMapping ?? THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = st.exposure ?? 1;
    r.shadowMap.enabled = !!st.shadows;
    r.setClearColor(st.palette.bgBottom, 1);
    this.mol.applyStyle(st, this.ctx);
    this.post.configure(st.post);
    this._lastStep = -1;
    this._dirty = true;
  }

  setSize(w, h) {
    this.cssSize.set(Math.max(1, w), Math.max(1, h));
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.cssSize.x, this.cssSize.y, false);
    this.camera.aspect = this.cssSize.x / this.cssSize.y;
    this.camera.updateProjectionMatrix();
    this.post.setSize(this.cssSize.x * this.dpr, this.cssSize.y * this.dpr);
    this._dirty = true;
  }

  setTime(t) { this.time = t; this._dirty = true; }

  _updateCamera(t, B) {
    const c = this.camera;
    // pull back on narrow viewports so the ribosome and the exiting chain stay in frame
    const fit = Math.max(1, Math.pow(1.55 / c.aspect, 0.85));
    const P = this.camPos, T = this.camTarget;
    c.position.copy(P).sub(T).multiplyScalar(fit).add(T);
    c.position.x += Math.sin(t * 0.05) * 0.9 * B;
    c.position.y += Math.sin(t * 0.037 + 1) * 0.45 * B;
    c.position.z += Math.sin(t * 0.043 + 2) * 0.6 * B;
    c.lookAt(T.x + Math.sin(t * 0.031) * 0.15 * B, T.y + Math.sin(t * 0.027) * 0.1 * B, T.z);
    c.getWorldDirection(this._fwd);
    return this._fwd.dot(this._tmp.subVectors(LAYOUT.focus, c.position)); // view-space depth of focus point
  }

  /** Render one frame at the current time. */
  render() {
    const st = this.style;
    const motion = st.motion ?? {};
    let t = this.time;
    if (motion.stepFps) t = Math.floor(t * motion.stepFps) / motion.stepFps; // stop-motion "on twos"
    const B = motion.brownian ?? 1;
    this.mol.update(t, B);
    const focus = this._updateCamera(t, 1);
    this.post.render(this.mol.scene, this.camera, this.mol.bg, { focus, time: t });
    this._dirty = false;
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
    const dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    if (!this.paused) this.time += dt;

    const step = this.style.motion?.stepFps;
    const stepIndex = step ? Math.floor(this.time * step) : -2;
    const needs = this._dirty || (!this.paused && (!step || stepIndex !== this._lastStep));
    if (!needs) return;
    this._lastStep = stepIndex;
    this.render();

    // fps meter + adaptive resolution (only steps down, never oscillates)
    this._frames.push(now);
    while (this._frames.length && now - this._frames[0] > 1000) this._frames.shift();
    if (!step) this.fps = this._frames.length;
    else this.fps = Math.round(1 / Math.max(dt, 1e-3));
    if (this.adaptive && !step && this._frames.length > 5) {
      this._slow = this.fps < 45 ? (this._slow ?? 0) + 1 : 0;
      if (this._slow > 120 && this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr - 0.25);
        this._slow = 0;
        this.setSize(this.cssSize.x, this.cssSize.y);
      }
    }
  }

  /** Render a still of style i at time t and return it as a data URL (gallery thumbnails). */
  snapshot(i, w, h, t = START_TIME, type = 'image/jpeg') {
    this.setStyle(i);
    this.setSize(w, h);
    this.time = t;
    this.render();
    this.render(); // second frame: programs compiled, shadows settled
    return this.canvas.toDataURL(type, 0.88);
  }
}

Engine.prototype._tmp = new THREE.Vector3();
