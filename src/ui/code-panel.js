// Panneau « Code génétique » de la visite. Bureau : dans la colonne de gauche, à la place du texte du chapitre
// (jamais plus loin dans la zone libre que la colonne), non modal, repliable en une ligne qui garde le codon lu ;
// le bandeau de séquence reste visible dessous. Écran étroit : plein écran, modal. Échap ferme.
import { $, el } from './dom.js';
import { t } from '../i18n/index.js';
import { createCodeTable } from './code-table.js';
import { openModal, closeModal } from './modal.js';

const NARROW = '(max-width: 760px)';

export function createCodePanel({ column, onLayout = () => {}, onOpen = () => {} }) {
  const table = createCodeTable({ id: 'code-tour' });
  const title = el('h2', { id: 'code-title' });
  const summary = el('p', { class: 'code-summary', 'aria-hidden': 'true' });
  const collapseBtn = el('button', { type: 'button', class: 'icon-btn code-collapse', 'aria-controls': 'code-body' });
  collapseBtn.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 9l4-4 4 4"/></svg>';
  const closeBtn = el('button', { type: 'button', class: 'close' });
  closeBtn.innerHTML = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>';
  const body = el('div', { class: 'code-body', id: 'code-body' }, table.el);
  const panel = el('section', { class: 'code-panel panel', id: 'code-panel', 'aria-labelledby': 'code-title', tabindex: '-1', hidden: true },
    el('div', { class: 'code-top' },
      el('div', { class: 'code-head' }, title, summary, el('div', { class: 'code-actions' }, collapseBtn, closeBtn)),
      table.el.querySelector('.ct-current')), // codon courant : reste visible quand la table défile
    body);
  const btn = $('code-btn');
  const mq = matchMedia(NARROW);
  let open = false, collapsed = false, modal = false;

  function texts() {
    title.textContent = t('tools.code.title');
    const c = t(collapsed ? 'tools.code.expand' : 'tools.code.collapse');
    collapseBtn.setAttribute('aria-label', c); collapseBtn.title = c;
    collapseBtn.setAttribute('aria-expanded', String(!collapsed));
    closeBtn.setAttribute('aria-label', t('tools.close')); closeBtn.title = t('tools.close');
    summary.textContent = table.currentText;
  }

  // place du panneau : dans la colonne (bureau), ou enfant de <body> (écran étroit, modal)
  function place() {
    const narrow = mq.matches;
    if (narrow && panel.parentElement !== document.body) document.body.append(panel);
    if (!narrow && panel.parentElement !== column) column.prepend(panel);
    panel.classList.toggle('is-modal', narrow);
    panel.setAttribute('role', narrow ? 'dialog' : 'region');
  }

  function apply() {
    panel.classList.toggle('collapsed', collapsed && !mq.matches);
    body.hidden = collapsed && !mq.matches;
    column.classList.toggle('code-open', open && !mq.matches && !collapsed);
    column.classList.toggle('code-docked', open && !mq.matches);
    btn?.setAttribute('aria-expanded', String(open));
    texts();
    onLayout();
  }

  function show({ focus = true } = {}) {
    place();
    collapsed = false;
    if (!open) {
      open = true;
      onOpen();
      if (mq.matches) {
        modal = true;
        openModal(panel, { onClose: () => { modal = false; open = false; apply(); }, initial: closeBtn });
      } else panel.hidden = false;
    }
    apply();
    if (focus && !mq.matches) requestAnimationFrame(() => table.focusGrid());
  }

  function hide({ restoreFocus = true } = {}) {
    if (!open) return;
    if (modal) { closeModal(panel, { restoreFocus }); return; } // onClose remet l'état
    open = false;
    panel.hidden = true;
    apply();
    if (restoreFocus && panel.contains(document.activeElement)) btn?.focus();
  }

  collapseBtn.addEventListener('click', () => { collapsed = !collapsed; apply(); });
  closeBtn.addEventListener('click', () => hide());
  btn?.addEventListener('click', () => (open && !collapsed ? hide() : show()));
  mq.addEventListener('change', () => {
    if (!open) { place(); return; }
    // passage bureau ↔ écran étroit pendant que le panneau est ouvert : on le referme proprement
    hide({ restoreFocus: false });
  });
  place();
  texts();

  return {
    show, hide,
    get isOpen() { return open; },
    get isDockedOpen() { return open && !mq.matches; },
    collapse() { if (open && !mq.matches) { collapsed = true; apply(); } },
    setCurrent(c) {
      table.setCurrent(c, 'tour');
      if (summary.textContent !== table.currentText) summary.textContent = table.currentText;
    },
    render() { table.render(); texts(); },
  };
}
