// Gallery: one shared WebGL renderer renders each style in turn into a still image,
// then animates live inside whichever card is hovered / focused.
import { Engine, STYLES, START_TIME } from './engine.js';

const grid = document.getElementById('grid');
const gridSynth = document.getElementById('grid-synth');
const pad = (n) => String(n).padStart(2, '0');

const cards = STYLES.map((st, i) => {
  const li = document.createElement('li');
  li.innerHTML = `
    <a class="card" href="./view.html?style=${i + 1}">
      <div class="thumb">
        <img alt="Aperçu : ${st.name}">
        <span class="loading">rendu…</span>
        <span class="live">EN DIRECT</span>
      </div>
      <div class="meta">
        <span class="n">${pad(i + 1)}</span>
        <div><h2>${st.name}</h2><div class="en">${st.nameEn}</div></div>
        <p class="intent">${st.intent}</p>
        <div class="foot">
          <div class="swatches" aria-label="Palette">${st.swatches.map((c) => `<span style="background:${c}" title="${c}"></span>`).join('')}</div>
          <span class="cost">GPU : ${st.cost}</span>
          <span class="open">Plein écran →</span>
        </div>
      </div>
    </a>`;
  (st.group === 'synthese' ? gridSynth : grid).appendChild(li);
  return li.querySelector('.card');
});

const canvas = document.createElement('canvas');
const engine = new Engine(canvas, { maxDpr: 2 });
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

let ready = false;
let liveCard = null;

async function renderThumbnails() {
  for (let i = 0; i < STYLES.length; i++) {
    await nextFrame();
    const thumb = cards[i].querySelector('.thumb');
    const { width, height } = thumb.getBoundingClientRect();
    const img = thumb.querySelector('img');
    img.src = engine.snapshot(i, Math.round(width) || 400, Math.round(height) || 250, START_TIME);
    img.onload = () => img.classList.add('ready');
    thumb.querySelector('.loading').remove();
  }
  ready = true;
}

function goLive(card) {
  if (!ready || engine.reducedMotion || liveCard === card) return;
  const i = cards.indexOf(card);
  const thumb = card.querySelector('.thumb');
  const { width, height } = thumb.getBoundingClientRect();
  liveCard?.classList.remove('is-live');
  liveCard = card;
  card.classList.add('is-live');
  engine.setStyle(i);
  engine.setSize(width, height);
  engine.setTime(START_TIME);
  thumb.insertBefore(canvas, thumb.querySelector('.live'));
  engine.start();
}

function stopLive(card) {
  if (liveCard !== card) return;
  engine.stop();
  canvas.remove();
  card.classList.remove('is-live');
  liveCard = null;
}

for (const card of cards) {
  card.addEventListener('pointerenter', () => goLive(card));
  card.addEventListener('pointerleave', () => stopLive(card));
  card.addEventListener('focus', () => goLive(card));
  card.addEventListener('blur', () => stopLive(card));
}

renderThumbnails();
window.__engine = engine;
