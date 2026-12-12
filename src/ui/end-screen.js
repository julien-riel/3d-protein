// Écran de fin, discret : à la toute fin de la piste (temps = durée totale) seulement, dans la colonne de texte (pas
// sur le plan final) ; il disparaît dès qu'on recule la barre de temps. Fonction pure du temps. Quand la table du
// code génétique est ouverte dans la colonne, la carte se replie en une ligne (titre et « Revoir ») au-dessus d'elle.
import { el } from './dom.js';
import { t } from '../i18n/index.js';

export function createEndScreen({ column, timeline, actions }) {
  const title = el('h2', { id: 'end-title' });
  const text = el('p', { class: 'end-text' });
  const buttons = el('div', { class: 'end-actions' });
  const card = el('section', { class: 'end-card panel', id: 'end-card', 'aria-labelledby': 'end-title', hidden: true }, title, text, buttons);
  column.prepend(card);
  let shown = false, compact = false;

  function render() {
    title.textContent = t('tools.end.title');
    text.textContent = t('tools.end.text');
    const tool = (key, fn) => el('button', { type: 'button', class: 'chip end-tool', 'aria-haspopup': key === 'code' ? null : 'dialog', onclick: fn }, t(`tools.open.${key}`));
    buttons.replaceChildren(
      el('button', { type: 'button', class: 'end-primary', onclick: actions.replay }, t('tools.end.replay')),
      tool('code', actions.code),
      tool('sequence', actions.sequence),
      tool('glossary', actions.glossary),
      tool('simplifications', actions.simplifications),
    );
  }

  render();
  return {
    /**
     * À chaque image : visible si et seulement si la lecture est au bout de la piste ; repliée (une ligne) quand un
     * outil occupe la colonne. Renvoie vrai si l'affichage a changé.
     */
    update({ toolOpen = false } = {}) {
      const at = timeline.time >= timeline.duration - 1e-6;
      if (at === shown && toolOpen === compact) return false;
      shown = at;
      compact = toolOpen;
      card.hidden = !at;
      card.classList.toggle('compact', compact);
      column.classList.toggle('at-end', at);
      return true;
    },
    render,
    get shown() { return shown; },
  };
}
