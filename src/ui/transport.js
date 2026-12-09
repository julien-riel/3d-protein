// Commandes de lecture : lecture/pause, chapitre précédent/suivant, barre de temps avec repères
// de chapitres (glissement dans les deux sens), temps écoulé, vitesse.
import { $, el } from './dom.js';
import { t, formatNumber } from '../i18n/index.js';
import { SPEEDS, formatTime } from '../core/timeline.js';

export function createTransport({ timeline, chapters }) {
  const play = $('play'), prev = $('prev'), next = $('next');
  const scrub = $('scrub'), time = $('time'), speed = $('speed');
  const segWrap = $('segments'), track = $('track'), tip = $('track-tip');
  const total = timeline.duration;
  scrub.max = String(total);
  scrub.step = '0.01';

  // Repères : un segment par chapitre, proportionnel à sa durée.
  const segs = chapters.map((c) => {
    const s = el('span', { style: { flex: `${c.duration} 1 0` } }, el('i'));
    segWrap.append(s);
    return s;
  });

  let scrubbing = false;
  let lastShown = -1;
  let lastIndex = -1;

  const titleOf = (i) => t(`chapters.${chapters[i].id}.title`);

  function renderPlay() {
    const p = timeline.playing;
    play.querySelector('.i-play').toggleAttribute('hidden', p);
    play.querySelector('.i-pause').toggleAttribute('hidden', !p);
    const label = t(p ? 'ui.transport.pause' : 'ui.transport.play');
    play.setAttribute('aria-label', label);
    play.title = label;
  }

  function renderSpeedOptions() {
    speed.replaceChildren(...SPEEDS.map((s) => el('option', { value: String(s), text: t('ui.transport.speedValue', { v: formatNumber(s) }) })));
    speed.value = String(timeline.speed);
    speed.setAttribute('aria-label', t('ui.transport.speed'));
  }

  function renderTime(force = false) {
    const T = timeline.time;
    const i = timeline.index;
    if (!scrubbing) scrub.value = String(T);
    // remplissage des segments : passé plein, courant partiel
    if (force || Math.abs(T - lastShown) > 1e-3) {
      segs.forEach((s, k) => {
        const start = timeline.starts[k], d = chapters[k].duration;
        const f = Math.min(1, Math.max(0, (T - start) / d));
        s.firstChild.style.width = `${(f * 100).toFixed(2)}%`;
        s.classList.toggle('current', k === i);
      });
    }
    const sec = Math.floor(T);
    if (force || sec !== Math.floor(lastShown) || i !== lastIndex) {
      time.textContent = t('ui.transport.time', { time: formatTime(T), total: formatTime(total) });
      scrub.setAttribute('aria-valuetext', t('ui.transport.valueText', {
        time: formatTime(T), total: formatTime(total), n: i + 1, title: titleOf(i),
      }));
    }
    lastShown = T;
    lastIndex = i;
  }

  play.addEventListener('click', () => timeline.toggle());
  prev.addEventListener('click', () => timeline.prev());
  next.addEventListener('click', () => timeline.next());
  speed.addEventListener('change', () => timeline.setSpeed(Number(speed.value)));

  // Glissement : pendant le geste, l'horloge ne s'avance pas toute seule.
  scrub.addEventListener('pointerdown', () => { scrubbing = true; });
  window.addEventListener('pointerup', () => { scrubbing = false; });
  scrub.addEventListener('input', () => timeline.seek(Number(scrub.value)));
  scrub.addEventListener('change', () => { scrubbing = false; });
  scrub.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const dir = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
      timeline.seek(timeline.time + dir * (e.shiftKey ? 10 : 2));
    } else if (e.key === 'PageUp') { e.preventDefault(); timeline.next(); } else if (e.key === 'PageDown') { e.preventDefault(); timeline.prev(); }
  });

  // Info-bulle de la barre : titre du chapitre sous le pointeur.
  track.addEventListener('pointermove', (e) => {
    const r = scrub.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const i = timeline.locate(f * total).index;
    tip.replaceChildren(el('span', { class: 'n', text: String(i + 1) }), titleOf(i));
    tip.style.left = `${e.clientX - track.getBoundingClientRect().left}px`;
    tip.hidden = false;
  });
  track.addEventListener('pointerleave', () => { tip.hidden = true; });

  timeline.on('play', renderPlay);
  timeline.on('speed', () => { speed.value = String(timeline.speed); });

  function refresh() { renderPlay(); renderSpeedOptions(); renderTime(true); }
  refresh();

  return {
    get scrubbing() { return scrubbing; },
    update: () => renderTime(false),
    refresh,
  };
}
