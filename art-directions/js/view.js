// Full-screen viewer: view.html?style=N (1..10), keys 1-9 and 0 (=10), ←/→ to switch, Space to pause, F for fps, Esc for gallery.
import { Engine, STYLES } from './engine.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const engine = new Engine(canvas, { adaptive: true });

const params = new URLSearchParams(location.search);
let index = (parseInt(params.get('style') || '1', 10) || 1) - 1;

function show(i) {
  engine.setStyle(i);
  index = engine.styleIndex;
  const st = STYLES[index];
  const pad = (n) => String(n).padStart(2, '0');
  $('num').textContent = `${pad(index + 1)} / ${pad(STYLES.length)}`;
  $('name').textContent = st.name;
  $('nameEn').textContent = st.nameEn;
  document.title = `${pad(index + 1)} · ${st.name} — Direction artistique`;
  for (const h of ['confocal', 'sem', 'histology']) $('hud-' + h).classList.toggle('on', st.hud === h);
  history.replaceState(null, '', `?style=${index + 1}`);
}

function resize() { engine.setSize(window.innerWidth, window.innerHeight); }

function togglePause(force) {
  engine.paused = force ?? !engine.paused;
  $('pausedNote').classList.toggle('on', engine.paused && engine.reducedMotion);
}

show(index);
resize();
togglePause(engine.paused);
engine.start();

window.addEventListener('resize', resize);
$('prev').addEventListener('click', () => show(index - 1));
$('next').addEventListener('click', () => show(index + 1));
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') show(index + 1);
  else if (e.key === 'ArrowLeft') show(index - 1);
  else if (e.key === ' ') { e.preventDefault(); togglePause(); }
  else if (e.key === 'f' || e.key === 'F') $('fps').classList.toggle('on');
  else if (e.key === 'Escape') location.href = './';
  else if (/^[0-9]$/.test(e.key)) show(e.key === '0' ? 9 : parseInt(e.key, 10) - 1); // 0 = style 10
});
document.addEventListener('visibilitychange', () => (document.hidden ? engine.stop() : engine.start()));

setInterval(() => {
  const el = $('fps');
  if (el.classList.contains('on')) el.textContent = `${engine.fps} i/s · ratio ${engine.dpr.toFixed(2)} · ${engine.style.cost ?? ''}`;
}, 500);

// Expose for debugging / screenshots.
window.__engine = engine;
