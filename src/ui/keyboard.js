// Raccourcis clavier (espace, flèches, + −, Échap, C, S, G, ?, F) et fenêtre d'aide (modale : focus gardé dedans).
// Panneau modal ouvert (aide, glossaire, simplifications, « Ta séquence ») : aucun raccourci de la visite ; Échap
// le ferme (src/ui/modal.js).
import { $ } from './dom.js';
import { openModal, closeModal, modalOpen } from './modal.js';

const NATIVE = new Set(['INPUT', 'SELECT', 'TEXTAREA']);
const ACTIVATES = new Set(['BUTTON', 'SUMMARY', 'A']);

/**
 * @param {object} o  timeline, onEscape() (Échap hors panneau modal), toggleFps(), open(nom) ('code', 'sequence',
 *                    'glossary', 'simplifications')
 */
export function createKeyboard({ timeline, onEscape, toggleFps, open }) {
  const btn = $('keys-btn'), dialog = $('keys-dialog');

  function setDialog(show) {
    if (show && dialog.hidden) {
      btn.setAttribute('aria-expanded', 'true');
      openModal(dialog, { opener: btn, onClose: () => btn.setAttribute('aria-expanded', 'false') });
    } else if (!show && !dialog.hidden) closeModal(dialog);
  }
  btn.addEventListener('click', () => setDialog(dialog.hidden));
  $('keys-close')?.addEventListener('click', () => setDialog(false));
  // clic sur le voile autour de la fenêtre : fermeture
  document.addEventListener('pointerdown', (e) => {
    if (!dialog.hidden && !dialog.contains(e.target) && e.target !== btn) setDialog(false);
  });
  // « Explorer » : la fenêtre d'aide se ferme, le panneau demandé s'ouvre
  for (const b of dialog.querySelectorAll('[data-open]')) {
    b.addEventListener('click', () => { closeModal(dialog, { restoreFocus: false }); open(b.dataset.open, btn); });
  }

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (modalOpen()) return; // Échap et Tab : src/ui/modal.js
    const tag = e.target?.tagName;
    if (e.key === 'Escape') {
      onEscape();
      return;
    }
    // la barre de temps garde flèches, espace, début et fin ; ses lettres restent des raccourcis
    const range = tag === 'INPUT' && e.target.type === 'range';
    if ((NATIVE.has(tag) && !range) || e.target?.isContentEditable) return;
    if (range && e.key.length !== 1) return;
    if (range && e.key === ' ') return;
    switch (e.key) {
      case ' ':
      case 'Spacebar':
        if (ACTIVATES.has(tag)) return; // espace active le bouton qui a le focus
        e.preventDefault();
        timeline.toggle();
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (e.shiftKey) timeline.seek(timeline.time + 5); else timeline.next();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (e.shiftKey) timeline.seek(timeline.time - 5); else timeline.prev();
        break;
      case '+':
      case '=':
        timeline.stepSpeed(+1);
        break;
      case '-':
      case '_':
        timeline.stepSpeed(-1);
        break;
      case 'f':
      case 'F':
        toggleFps();
        break;
      case 'c':
      case 'C':
        open('code');
        break;
      case 's':
      case 'S':
        e.preventDefault();
        open('sequence');
        break;
      case 'g':
      case 'G':
        e.preventDefault();
        open('glossary');
        break;
      case '?':
        setDialog(dialog.hidden);
        break;
      default:
    }
  });
}
