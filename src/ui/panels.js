// Panneau du chapitre (titre, lieu, texte « essentiel », volet « aller plus loin », objets de la scène)
// et fiche d'information (survol : info-bulle ; clic : fiche).
import { $, el } from './dom.js';
import { t, has } from '../i18n/index.js';
import { style } from '../style/index.js';

export function createChapterPanel({ timeline, chapters, onSelectItem }) {
  const title = $('chapter-title'), where = $('chapter-where'), essential = $('chapter-essential');
  const moreText = $('chapter-more-text'), more = $('chapter-more');
  const items = $('scene-items'), list = $('scene-list'), provisional = $('chapter-provisional');
  let sceneItems = [];

  function render() {
    const i = timeline.index;
    const c = chapters[i];
    const k = `chapters.${c.id}`;
    title.textContent = t(`${k}.title`);
    where.replaceChildren(
      t(`${k}.where`), ' · ',
      el('span', { class: 'num', text: t('ui.chapter.position', { n: i + 1, total: chapters.length }) }),
    );
    essential.textContent = t(`${k}.essential`);
    const hasMore = has(`${k}.more`);
    more.hidden = !hasMore;
    if (hasMore) moreText.textContent = t(`${k}.more`);
    provisional.hidden = !c.provisional;
    renderItems();
  }

  function renderItems() {
    items.hidden = sceneItems.length === 0;
    list.replaceChildren(...sceneItems.map(({ key, role }) => el('li', {},
      el('button', { type: 'button', class: 'chip', onclick: () => onSelectItem(key, role) },
        role && style.palette[role] ? el('span', { class: 'sw', style: { background: style.palette[role] } }) : null,
        t(`${key}.name`)))));
  }

  return {
    render,
    setItems(list) { sceneItems = list; renderItems(); },
  };
}

export function createInfoPanel({ chapters, timeline, onClose }) {
  const panel = $('info'), titleEl = $('info-title'), summary = $('info-summary'), sw = $('info-swatch');
  const more = $('info-more'), moreText = $('info-more-text'), prov = $('info-provisional');
  const tooltip = $('tooltip');
  let currentKey = null, currentRole = null;

  function render() {
    if (!currentKey) return;
    titleEl.textContent = t(`${currentKey}.name`);
    summary.textContent = t(`${currentKey}.summary`);
    const hasMore = has(`${currentKey}.more`);
    more.hidden = !hasMore;
    if (hasMore) moreText.textContent = t(`${currentKey}.more`);
    const color = currentRole ? style.palette[currentRole] : null;
    sw.hidden = !color;
    if (color) sw.style.background = color;
    prov.hidden = !chapters[timeline.index]?.provisional;
  }

  function open(key, role) {
    if (!key) { close(); return; }
    if (key !== currentKey) more.open = false;
    currentKey = key;
    currentRole = role;
    render();
    panel.hidden = false;
  }

  function close() {
    const was = currentKey !== null || !panel.hidden;
    currentKey = null;
    panel.hidden = true;
    if (was) onClose?.();
  }

  function hover(h) {
    if (!h) { tooltip.hidden = true; return; }
    tooltip.replaceChildren(t(`${h.key}.name`), el('span', { class: 'hint', text: t('ui.info.hint') }));
    tooltip.style.left = `${h.x}px`;
    tooltip.style.top = `${h.y}px`;
    const flipX = h.x > window.innerWidth - 320, flipY = h.y > window.innerHeight - 160;
    tooltip.style.transform = `translate(${flipX ? 'calc(-100% - 14px)' : '14px'}, ${flipY ? 'calc(-100% - 14px)' : '14px'})`;
    tooltip.hidden = false;
  }

  $('info-close').addEventListener('click', close);

  return {
    open, close, hover, render,
    get isOpen() { return !panel.hidden; },
    renderTooltipLang() { tooltip.hidden = true; },
  };
}
