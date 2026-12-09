// Raccourcis clavier (espace, flèches, + −, Échap, F) et fenêtre d'aide.
import { $ } from './dom.js';

const NATIVE = new Set(['INPUT', 'SELECT', 'TEXTAREA']);
const ACTIVATES = new Set(['BUTTON', 'SUMMARY', 'A']);

/**
 * @param {object} o  timeline, onEscape() (renvoie vrai si Échap a été consommé), toggleFps()
 */
export function createKeyboard({ timeline, onEscape, toggleFps }) {
  const btn = $('keys-btn'), dialog = $('keys-dialog');

  function setDialog(open) {
    dialog.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', () => setDialog(dialog.hidden));
  $('keys-close')?.addEventListener('click', () => { setDialog(false); btn.focus(); });
  document.addEventListener('pointerdown', (e) => {
    if (!dialog.hidden && !dialog.contains(e.target) && e.target !== btn) setDialog(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = e.target?.tagName;
    if (e.key === 'Escape') {
      if (!dialog.hidden) { setDialog(false); btn.focus(); return; }
      onEscape();
      return;
    }
    if (NATIVE.has(tag) || e.target?.isContentEditable) return; // la barre de temps et la vitesse gèrent leurs touches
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
      case '?':
        setDialog(dialog.hidden);
        break;
      default:
    }
  });
}
