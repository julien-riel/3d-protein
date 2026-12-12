// Repli sans WebGL (ou contexte WebGL perdu) : la page reste utile. Message clair dans les deux langues, outils 2D
// (table du code génétique, « Ta séquence », glossaire, simplifications assumées), puis toute la visite en texte
// (« Texte de la visite », src/ui/tour-text.js).
import { $, el } from './dom.js';
import { t, getLang } from '../i18n/index.js';
import { tourTextContent } from './tour-text.js';
import { createCodeTable } from './code-table.js';

export function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

// éléments de la visite 3D masqués pendant le repli (rendus à la reprise du contexte)
const TOUR_IDS = ['stage', 'app', 'transport', 'keys-btn', 'code-btn'];

/**
 * @param {object[]} chapters
 * @param {object} o  lost : contexte perdu (message propre) ; tools : { sequence(), glossary(), simplifications() }
 */
export function renderFallback(chapters, { lost = false, tools = null } = {}) {
  const root = $('fallback');
  const other = getLang() === 'fr' ? 'en' : 'fr';
  const table = createCodeTable({ id: 'code-fallback' });
  const toolBtn = (key, fn) => el('li', {}, el('button', { type: 'button', class: 'chip', 'aria-haspopup': 'dialog', onclick: fn }, t(`tools.open.${key}`)));
  root.replaceChildren(el('div', { class: 'fallback-inner' },
    el('h1', { text: t('ui.fallback.title') }),
    el('p', { text: t(lost ? 'ui.fallback.lost' : 'ui.fallback.body') }),
    el('p', { class: 'fallback-other', lang: other, text: t('ui.fallback.other') }),
    lost ? el('p', {}, el('button', { type: 'button', class: 'chip', onclick: () => location.reload() }, t('ui.fallback.reload'))) : null,
    tools ? el('nav', { class: 'fallback-tools', 'aria-labelledby': 'fallback-tools-title' },
      el('h2', { id: 'fallback-tools-title', text: t('ui.fallback.tools') }),
      el('ul', { class: 'explore' }, toolBtn('sequence', tools.sequence), toolBtn('glossary', tools.glossary), toolBtn('simplifications', tools.simplifications)),
      el('details', { class: 'fallback-code' }, el('summary', { text: t('tools.code.title') }), table.el)) : null,
    el('h2', { class: 'fallback-tour-title', text: t('tools.tourText.title') }),
    ...tourTextContent(chapters, { level: 3, idPrefix: 'fb' }),
  ));
  root.hidden = false;
  for (const id of TOUR_IDS) { const e = $(id); if (e) e.hidden = true; }
}

/** Fin du repli (contexte WebGL rétabli) : la visite 3D revient. */
export function hideFallback() {
  const root = $('fallback');
  root.hidden = true;
  root.replaceChildren();
  for (const id of TOUR_IDS) { const e = $(id); if (e) e.hidden = false; }
}
