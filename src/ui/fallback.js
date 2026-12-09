// Repli sans WebGL : le récit complet en texte (le contenu reste lisible sans la 3D).
import { $, el } from './dom.js';
import { t, has } from '../i18n/index.js';

export function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

export function renderFallback(chapters) {
  const root = $('fallback');
  const k = (c, f) => `chapters.${c.id}.${f}`;
  root.replaceChildren(el('div', { class: 'fallback-inner' },
    el('h1', { text: t('ui.fallback.title') }),
    el('p', { text: t('ui.fallback.body') }),
    el('ol', {}, chapters.map((c, i) => el('li', { class: 'panel' },
      el('h2', { text: `${i + 1}. ${t(k(c, 'title'))}` }),
      el('p', { class: 'where', text: t(k(c, 'where')) }),
      el('p', { text: t(k(c, 'essential')) }),
      has(k(c, 'more')) ? el('p', { class: 'more', text: t(k(c, 'more')) }) : null,
    ))),
  ));
  root.hidden = false;
  for (const id of ['stage', 'app', 'transport', 'keys-btn']) $(id).hidden = true;
}
