// « Texte de la visite » : la visite se suit sans la 3D. Chapitres et étapes avec leur texte, puis « aller plus loin »
// et les simplifications assumées du chapitre, générés depuis l'i18n (mêmes clés et paramètres que la colonne).
// Deux usages : fenêtre modale ouverte depuis « Outils » (avec un lien vers chaque chapitre), et contenu du repli sans
// WebGL (sans lien).
import { el } from './dom.js';
import { t, has, formatNumber } from '../i18n/index.js';
import { formatParams } from '../i18n/core.js';
import { SCALE_CHEATS } from '../molecules/scale.js';
import { openModal, closeModal } from './modal.js';

const CHEATS = new Map(SCALE_CHEATS.map((c) => [c.id, c]));
const SVG_CLOSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>';
const fmt = (p) => p && Object.fromEntries(Object.entries(p).map(([n, v]) => [n, typeof v === 'number' ? formatNumber(v) : v]));

/**
 * Contenu : un <article> par chapitre (titre de niveau `level`, lieu, résumé, étapes numérotées, aller plus loin,
 * simplifications). onJump(i) : bouton « Aller à ce chapitre » (absent sans 3D).
 */
export function tourTextContent(chapters, { level = 3, onJump = null, idPrefix = 'tt' } = {}) {
  const H = `h${level}`, H2 = `h${level + 1}`;
  return chapters.map((c, i) => {
    const k = `chapters.${c.id}`;
    const hid = `${idPrefix}-${c.id}`;
    const beats = c.beats ?? [];
    const cheats = (c.cheats ?? []).filter((id) => CHEATS.has(id));
    return el('article', { class: 'tt-chapter', 'aria-labelledby': hid },
      el('div', { class: 'tt-head' },
        el(H, { id: hid, class: 'tt-title' }, el('span', { class: 'num', text: formatNumber(i + 1) }), ' ', t(`${k}.title`)),
        onJump ? el('button', { type: 'button', class: 'ref-jump', 'aria-label': t('tools.simpl.jumpLabel', { n: formatNumber(i + 1), title: t(`${k}.title`) }), onclick: () => onJump(i) }, t('tools.simpl.jump')) : null),
      el('p', { class: 'tt-where', text: t(`${k}.where`) }),
      el('p', { class: 'tt-essential', text: t(`${k}.essential`) }),
      beats.length ? el('ol', { class: 'tt-steps' }, beats.map((b) => {
        const bk = `${k}.beats.${b.id}`, p = fmt(b.params);
        return el('li', {}, el('p', { class: 'tt-step-title', text: t(`${bk}.title`, p) }), el('p', { class: 'tt-step-text', text: t(`${bk}.text`, p) }));
      })) : null,
      has(`${k}.more`) ? el('section', { class: 'tt-more' }, el(H2, { text: t('ui.chapter.more') }), el('p', { text: t(`${k}.more`) })) : null,
      cheats.length ? el('section', { class: 'tt-more' }, el(H2, { text: t('ui.chapter.cheats') }),
        el('ul', {}, cheats.map((id) => { const x = CHEATS.get(id); return el('li', { text: t(x.key, formatParams(x.params, formatNumber)) }); }))) : null);
  });
}

/** Fenêtre « Texte de la visite » (modale), comme le glossaire et les simplifications. */
export function createTourTextPanel({ chapters, onJump }) {
  const title = el('h2', { id: 'tour-text-title' });
  const lede = el('p', { class: 'ref-lede' });
  const close = el('button', { type: 'button', class: 'close' });
  close.innerHTML = SVG_CLOSE;
  const body = el('div', { class: 'ref-body tt-body' });
  const panel = el('section', { class: 'ref-dialog panel', id: 'tour-text-dialog', role: 'dialog', 'aria-labelledby': 'tour-text-title', hidden: true },
    el('header', { class: 'ref-head' }, el('div', {}, title, lede), close), body);
  document.body.append(panel);
  close.addEventListener('click', () => closeModal(panel));
  function render() {
    title.textContent = t('tools.tourText.title');
    lede.textContent = t('tools.tourText.lede');
    close.setAttribute('aria-label', t('tools.close')); close.title = t('tools.close');
    body.replaceChildren(...tourTextContent(chapters, { onJump: (i) => { closeModal(panel, { restoreFocus: false }); onJump({ chapter: i }); } }));
  }
  render();
  return {
    show(opener = document.activeElement) { render(); openModal(panel, { backdrop: true, opener, initial: close }); body.scrollTop = 0; },
    render,
    get panel() { return panel; },
  };
}
