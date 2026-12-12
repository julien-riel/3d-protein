// Panneaux modaux de l'interface (aide, glossaire, simplifications, « Ta séquence », code génétique sur écran
// étroit) : une pile ; le reste de la page devient inerte (inert), le focus reste dans le panneau (Tab et
// Maj+Tab bouclent), Échap ferme le panneau du dessus, et le focus revient à l'élément qui l'a ouvert.
// Options : backdrop (un clic hors du panneau le ferme : fenêtres de consultation seulement, pas « Ta séquence »
// où une saisie serait perdue) ; toggleKey (la touche qui a ouvert le panneau le referme, « ? » pour l'aide).

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

const stack = []; // { el, onClose, opener, inerted, backdrop, toggleKey }

/** Éléments focalisables visibles d'un panneau. */
export function focusables(el) {
  return [...el.querySelectorAll(FOCUSABLE)].filter((e) => !e.closest('[hidden]') && !e.closest('[inert]') && e.getClientRects().length > 0);
}

/** Un panneau modal est-il ouvert ? */
export const modalOpen = () => stack.length > 0;
/** Panneau modal du dessus (élément), ou null. */
export const topModal = () => stack[stack.length - 1]?.el ?? null;

/**
 * Ouvre `el` (élément enfant de <body>) en modal. `onClose` est appelé quand il se ferme (Échap, closeModal).
 * `initial` : élément à focaliser (par défaut, le premier focalisable).
 */
export function openModal(el, { onClose = null, initial = null, opener = document.activeElement, backdrop = false, toggleKey = null } = {}) {
  if (stack.some((s) => s.el === el)) return;
  // tout ce qui n'est pas le panneau devient inerte (lecteurs d'écran, clavier, pointeur)
  const inerted = [...document.body.children].filter((c) => c !== el && !c.inert && c.tagName !== 'SCRIPT');
  inerted.forEach((c) => { c.inert = true; });
  // le panneau du dessous (pile) aussi
  const below = stack[stack.length - 1];
  if (below) below.el.inert = true;
  stack.push({ el, onClose, opener, inerted, backdrop, toggleKey });
  el.inert = false;
  el.hidden = false;
  el.setAttribute('aria-modal', 'true');
  requestAnimationFrame(() => (initial ?? focusables(el)[0] ?? el).focus?.({ preventScroll: true }));
}

/** Ferme le panneau modal `el` (ou celui du dessus). */
export function closeModal(el = topModal(), { restoreFocus = true } = {}) {
  const i = stack.findIndex((s) => s.el === el);
  if (i < 0) return;
  const [s] = stack.splice(i, 1);
  s.inerted.forEach((c) => { c.inert = false; });
  const below = stack[stack.length - 1];
  if (below) {
    below.el.inert = false;
    // les éléments rendus inertes par celui qui se ferme, mais que le panneau du dessous garde inertes
    below.inerted.forEach((c) => { c.inert = true; });
  }
  el.removeAttribute('aria-modal');
  el.hidden = true;
  s.onClose?.();
  if (restoreFocus && s.opener?.isConnected && !s.opener.closest('[inert]')) s.opener.focus?.({ preventScroll: true });
}

// Tab et Maj+Tab bouclent dans le panneau du dessus ; Échap le ferme (avant tout autre raccourci)
window.addEventListener('keydown', (e) => {
  const top = stack[stack.length - 1];
  if (!top) return;
  if (e.key === 'Escape' || (top.toggleKey && e.key === top.toggleKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? ''))) {
    e.preventDefault();
    e.stopImmediatePropagation();
    closeModal(top.el);
    return;
  }
  if (e.key !== 'Tab') return;
  const list = focusables(top.el);
  if (!list.length) { e.preventDefault(); top.el.focus?.(); return; }
  const first = list[0], last = list[list.length - 1];
  const inside = top.el.contains(document.activeElement);
  if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
}, true);

// clic sur le voile (hors du panneau du dessus) : ferme les fenêtres de consultation ; le clic qui suit n'atteint
// pas la scène (pas de sélection d'objet par ce même clic)
let swallowClick = false;
window.addEventListener('pointerdown', (e) => {
  const top = stack[stack.length - 1];
  if (!top?.backdrop || top.el.contains(e.target)) return;
  e.preventDefault();
  e.stopPropagation();
  swallowClick = true;
  setTimeout(() => { swallowClick = false; }, 600);
  closeModal(top.el);
}, true);
for (const type of ['pointerup', 'click']) {
  window.addEventListener(type, (e) => {
    if (!swallowClick) return;
    e.preventDefault(); e.stopPropagation();
    if (type === 'click') swallowClick = false;
  }, true);
}
