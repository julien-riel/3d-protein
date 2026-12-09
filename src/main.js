// Point d'entrée : assemble le moteur, la ligne de temps, les chapitres et l'interface.
import './ui/ui.css';
import { t, getLang, setLang, onLangChange, applyDom } from './i18n/index.js';
import { CHAPTERS } from './chapters/index.js';
import { Timeline } from './core/timeline.js';
import { Engine } from './core/engine.js';
import { CameraRig } from './core/camera-rig.js';
import { Picking } from './core/picking.js';
import { style } from './style/index.js';
import { $ } from './ui/dom.js';
import { createTransport } from './ui/transport.js';
import { createChapterPanel, createInfoPanel } from './ui/panels.js';
import { createKeyboard } from './ui/keyboard.js';
import { hasWebGL2, renderFallback } from './ui/fallback.js';

const NARROW = 760;

function setupLangToggle() {
  const buttons = [...document.querySelectorAll('[data-lang]')];
  const render = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  buttons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  render();
  onLangChange(render);
}

function showFallback() {
  renderFallback(CHAPTERS);
  onLangChange(() => renderFallback(CHAPTERS));
}

function start() {
  applyDom();
  document.title = t('ui.page.title');
  onLangChange(() => { document.title = t('ui.page.title'); });
  setupLangToggle();

  if (!hasWebGL2()) { showFallback(); return; }

  const canvas = $('stage');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = motionQuery.matches;
  const mobile = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

  let engine;
  try {
    engine = new Engine(canvas, { mobile });
  } catch {
    showFallback();
    return;
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); engine.stop(); showFallback(); });

  const rig = new CameraRig(engine.camera, canvas, { reducedMotion: reduced });
  const picking = new Picking(engine.camera, canvas);
  const veilOptions = (r) => (r ? { veilIn: 0.2, veilOut: 0.1, placeBlend: 0.2 } : { veilIn: 0.8, veilOut: 0.5, placeBlend: 1.8 });
  const timeline = new Timeline(CHAPTERS, veilOptions(reduced));

  // Contexte donné aux chapitres (voir src/chapters/index.js).
  const ctx = {
    root: engine.root, style, camera: rig, picking,
    motion: reduced ? 0 : 1, reducedMotion: reduced,
  };

  // Interface
  const transport = createTransport({ timeline, chapters: CHAPTERS });
  const info = createInfoPanel({ chapters: CHAPTERS, timeline });
  const chapterPanel = createChapterPanel({ timeline, chapters: CHAPTERS, onSelectItem: (key, role) => info.open(key, role) });
  const fpsEl = $('fps');
  const motionNote = $('motion-note');
  const resume = $('resume');

  createKeyboard({
    timeline,
    onEscape() {
      if (info.isOpen) info.close();
      else if (rig.mode !== 'guided') rig.resume();
    },
    toggleFps() { fpsEl.hidden = !fpsEl.hidden; },
  });
  $('resume-btn').addEventListener('click', () => rig.resume());
  rig.onMode((m) => { resume.hidden = m !== 'free'; });

  picking.on('hover', (h) => info.hover(h));
  picking.on('select', (s) => (s ? info.open(s.key, picking.roleOf(s.key)) : info.close()));

  timeline.on('chapter', () => chapterPanel.render());
  timeline.on('exit', () => {
    picking.clear();
    info.close();
    info.hover(null);
    // sécurité : rien ne doit survivre à un chapitre
    for (const child of [...engine.root.children]) engine.root.remove(child);
  });
  timeline.on('enter', () => chapterPanel.setItems(picking.items()));
  timeline.on('play', (p) => { if (p) motionNote.hidden = true; });

  onLangChange(() => {
    chapterPanel.render();
    info.render();
    info.hover(null);
    transport.refresh();
  });

  // Cadrage : l'acteur net se place du côté opposé au panneau de texte (§5.3).
  function updateLayout() {
    const W = window.innerWidth, H = window.innerHeight;
    engine.setSize(W, H);
    if (W > NARROW) {
      const col = $('column').getBoundingClientRect();
      const left = col.right + 24, right = W - 24, top = 64, bottom = H - 112;
      rig.setFraming({ x: ((left + right) / 2 / W) * 2 - 1, y: 1 - ((top + bottom) / 2 / H) * 2 });
    } else {
      const top = 56, bottom = H * 0.55;
      rig.setFraming({ x: 0, y: 1 - ((top + bottom) / 2 / H) * 2 });
    }
    engine.invalidate();
  }
  window.addEventListener('resize', updateLayout);

  function applyMotion(r) {
    reduced = r;
    ctx.motion = r ? 0 : 1;
    ctx.reducedMotion = r;
    rig.reducedMotion = r;
    Object.assign(timeline.options, veilOptions(r));
    needsSync = true;
  }
  motionQuery.addEventListener('change', (e) => applyMotion(e.matches));

  // Boucle : l'image est une fonction du temps de la ligne de temps (sauf caméra libre).
  let needsSync = true;
  let lastSynced = -1;
  function step(dt) {
    if (!transport.scrubbing) timeline.tick(dt);
    if (needsSync || timeline.time !== lastSynced) {
      timeline.sync(ctx);
      engine.ambience.apply(timeline.placeWeights(timeline.time));
      engine.veil = timeline.veilAt(timeline.time);
      engine.grainTime = reduced ? 0 : timeline.time;
      lastSynced = timeline.time;
      needsSync = false;
      engine.invalidate();
    }
    if (rig.update(timeline.time, dt)) engine.invalidate();
    engine.focusPoint.copy(rig.focus);
    picking.update();
    transport.update();
  }
  engine.onFrame(step);

  setInterval(() => {
    if (fpsEl.hidden) return;
    fpsEl.textContent = t('ui.fps', { fps: engine.fps, tier: engine.tier, dpr: engine.dpr.toFixed(2) });
  }, 500);

  document.addEventListener('visibilitychange', () => (document.hidden ? engine.stop() : engine.start()));

  updateLayout();
  chapterPanel.render();
  engine.start();
  if (reduced) motionNote.hidden = false;
  else requestAnimationFrame(() => timeline.play());

  // Outils de vérification (développement, ou ?debug) : même instant => même image.
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    window.__app = {
      timeline, engine, rig, picking, style,
      seek: (time) => { timeline.pause(); timeline.seek(time); step(0); engine.render(); },
      /** Empreinte FNV-1a des pixels de l'image rendue maintenant. */
      hash() {
        step(0);
        engine.render();
        const gl = engine.renderer.getContext();
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let x = 0x811c9dc5;
        for (let i = 0; i < px.length; i++) { x ^= px[i]; x = Math.imul(x, 0x01000193); }
        return (x >>> 0).toString(16);
      },
    };
  }
}

start();
