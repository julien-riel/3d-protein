// Écran de fin, discret : à la toute fin de la piste (temps = durée totale) seulement, dans la colonne de texte (pas
// sur le plan final) ; il disparaît dès qu'on recule la barre de temps. Fonction pure du temps.
import { el } from './dom.js';
import { t } from '../i18n/index.js';

export function createEndScreen({ column, timeline, actions }) {
  const title = el('h2', { id: 'end-title' });
  const text = el('p', { class: 'end-text' });
  const buttons = el('div', { class: 'end-actions' });
  const card = el('section', { class: 'end-card panel', id: 'end-card', 'aria-labelledby': 'end-title', hidden: true }, title, text, buttons);
  column.prepend(card);
  let shown = false;

  function render() {
    title.textContent = t('tools.end.title');
    text.textContent = t('tools.end.text');
    buttons.replaceChildren(
      el('button', { type: 'button', class: 'end-primary', onclick: actions.replay }, t('tools.end.replay')),
      el('button', { type: 'button', class: 'chip', onclick: actions.code }, t('tools.open.code')),
      el('button', { type: 'button', class: 'chip', onclick: actions.sequence }, t('tools.open.sequence')),
      el('button', { type: 'button', class: 'chip', onclick: actions.glossary }, t('tools.open.glossary')),
    );
  }

  render();
  return {
    /** À chaque image : visible si et seulement si la lecture est au bout de la piste. */
    update() {
      const at = timeline.time >= timeline.duration - 1e-6;
      if (at === shown) return false;
      shown = at;
      card.hidden = !at;
      column.classList.toggle('at-end', at);
      return true;
    },
    render,
    get shown() { return shown; },
  };
}
