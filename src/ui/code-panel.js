// Panneau « Code génétique » de la visite. Bureau : dans la colonne de gauche, à la place du texte du chapitre
// (jamais plus loin dans la zone libre que la colonne), non modal, repliable en une ligne qui garde le codon lu ;
// l'étape en cours (titre et texte) est rappelée en tête du panneau, et le bandeau de séquence reste visible
// dessous. Écran étroit : plein écran, modal. Échap ferme. Quand la table ne tient pas en hauteur, le panneau fait
// défiler la case du codon lu dans son champ à chaque changement de codon (sans prendre le focus).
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
  // rappel de l'étape (texte du chapitre masqué pendant que la table est dépliée) : recopié de la colonne
  const stepTitle = el('p', { class: 'code-step-title' });
  // texte de l'étape limité à trois lignes (la table reste à l'écran) ; « Lire toute l'étape » le déplie
  const stepText = el('p', { class: 'code-step-text clamp', id: 'code-step-text' });
  const stepMore = el('button', { type: 'button', class: 'code-step-more', 'aria-controls': 'code-step-text', 'aria-expanded': 'false', hidden: true });
  let stepOpen = false;
  const stepBox = el('div', { class: 'code-step' }, stepTitle, stepMore, stepText); // bouton sur la ligne du titre
  const top = el('div', { class: 'code-top' },
    el('div', { class: 'code-head' }, title, summary, el('div', { class: 'code-actions' }, collapseBtn, closeBtn)),
    stepBox,
    table.el.querySelector('.ct-current'), // codon courant : reste visible quand la table défile
    table.el.querySelector('.ct-detail')); // puis la case consultée (aide quand il n'y en a pas)
  const panel = el('section', { class: 'code-panel panel', id: 'code-panel', 'aria-labelledby': 'code-title', tabindex: '-1', hidden: true }, top, body);
  // en-tête U C A G collant sous la tête du panneau (hauteur mesurée)
  new ResizeObserver(() => {
    const pad = parseFloat(getComputedStyle(panel).paddingTop) || 0;
    panel.style.setProperty('--ct-sticky', `${Math.max(0, top.offsetHeight - pad)}px`);
    fitStep();
    revealCurrent(); // l'étape a changé de hauteur : la case lue peut être sortie du champ
  }).observe(top);
  const btn = $('code-btn');
  const mq = matchMedia(NARROW);
  let open = false, collapsed = false, modal = false;

  function texts() {
    title.textContent = t('tools.code.title');
    const c = t(collapsed ? 'tools.code.expand' : 'tools.code.collapse');
    collapseBtn.setAttribute('aria-label', c); collapseBtn.title = c;
    collapseBtn.setAttribute('aria-expanded', String(!collapsed));
    closeBtn.setAttribute('aria-label', t('tools.close')); closeBtn.title = t('tools.close');
    summary.textContent = table.currentShort;
    stepMore.textContent = t(stepOpen ? 'tools.code.stepLess' : 'tools.code.stepMore');
  }

  // bouton « Lire toute l'étape » : seulement si le texte dépasse les trois lignes
  function fitStep() {
    stepText.classList.toggle('clamp', !stepOpen);
    const over = stepOpen || stepText.scrollHeight > stepText.clientHeight + 1;
    if (stepMore.hidden === over) stepMore.hidden = !over;
  }
  stepMore.addEventListener('click', () => {
    stepOpen = !stepOpen;
    stepMore.setAttribute('aria-expanded', String(stepOpen));
    texts(); fitStep();
  });

  // Étape en cours, recopiée de la colonne (#beat-step, #beat-text ; à défaut, titre et résumé du chapitre)
  function syncStep() {
    const beat = $('chapter-beat');
    const hasBeat = beat && !beat.hidden;
    const a = hasBeat ? $('beat-step')?.textContent ?? '' : $('chapter-title')?.textContent ?? '';
    const b = hasBeat ? $('beat-text')?.textContent ?? '' : $('chapter-essential')?.textContent ?? '';
    if (stepTitle.textContent !== a) stepTitle.textContent = a;
    if (stepText.textContent !== b) { stepText.textContent = b; fitStep(); }
  }

  // Case du codon lu dans le champ du panneau (défilement du panneau seulement, jamais de la page)
  function revealCurrent() {
    if (!open || (collapsed && !mq.matches)) return;
    const cell = table.currentCell;
    if (!cell) return;
    const pr = panel.getBoundingClientRect(), cr = cell.getBoundingClientRect();
    const head = panel.querySelector('.ct-table thead tr:last-child');
    const upper = Math.max(top.getBoundingClientRect().bottom, head ? head.getBoundingClientRect().bottom : 0);
    const lower = pr.bottom - (parseFloat(getComputedStyle(panel).paddingBottom) || 0);
    if (cr.top < upper + 2) panel.scrollTop -= upper + 2 - cr.top;
    else if (cr.bottom > lower - 2) panel.scrollTop += cr.bottom - (lower - 2);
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
        openModal(panel, { onClose: () => { table.resetLook(); modal = false; open = false; apply(); }, initial: closeBtn, backdrop: false });
      } else panel.hidden = false;
    }
    apply();
    syncStep();
    // focus sur le panneau (pas sur une case : la case consultée resterait figée) ; Tab mène à la case du codon lu
    requestAnimationFrame(() => { revealCurrent(); if (focus && !mq.matches) panel.focus({ preventScroll: true }); });
  }

  function hide({ restoreFocus = true } = {}) {
    if (!open) return;
    table.resetLook();
    if (modal) { closeModal(panel, { restoreFocus }); return; } // onClose remet l'état
    open = false;
    panel.hidden = true;
    apply();
    if (restoreFocus && panel.contains(document.activeElement)) btn?.focus();
  }

  collapseBtn.addEventListener('click', () => { collapsed = !collapsed; apply(); if (!collapsed) requestAnimationFrame(revealCurrent); });
  new ResizeObserver(() => revealCurrent()).observe(panel);
  closeBtn.addEventListener('click', () => hide());
  btn?.addEventListener('click', () => (open && !collapsed ? hide() : show()));
  mq.addEventListener('change', () => {
    if (!open) { place(); return; }
    // passage bureau ↔ écran étroit pendant que le panneau est ouvert : refermé puis rouvert à sa nouvelle place,
    // focus sur le panneau (bureau) ou sur son bouton de fermeture (écran étroit)
    const had = panel.contains(document.activeElement);
    hide({ restoreFocus: false });
    show({ focus: had });
  });
  place();
  texts();

  return {
    show, hide,
    get isOpen() { return open; },
    get isDockedOpen() { return open && !mq.matches; },
    collapse() { if (open && !mq.matches) { collapsed = true; apply(); } },
    /** À chaque image : codon lu (ou null) ; playing : lecture en cours (pas d'annonce aux lecteurs d'écran). */
    setCurrent(c, playing = false) {
      const changed = table.setCurrent(c, 'tour', { announce: !playing });
      if (summary.textContent !== table.currentShort) summary.textContent = table.currentShort;
      if (!open) return;
      syncStep();
      if (changed) revealCurrent();
    },
    render() { table.render(); texts(); },
  };
}
