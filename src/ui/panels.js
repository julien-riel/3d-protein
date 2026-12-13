// Panneau du chapitre (titre, lieu, texte « essentiel », volet « aller plus loin », objets de la scène)
// et fiche d'information (survol : info-bulle ; clic : fiche).
import { $, el } from './dom.js';
import { t, has, formatNumber } from '../i18n/index.js';
import { formatParams } from '../i18n/core.js';
import { style } from '../style/index.js';
import { SCALE_CHEATS } from '../molecules/scale.js';

const CHEATS = new Map(SCALE_CHEATS.map((c) => [c.id, c]));
/** Texte d'une tricherie déclarée (molecules.cheat.*), paramètres mis en forme. */
const cheatText = (c) => t(c.key, formatParams(c.params, formatNumber));

/** Temps fort d'un chapitre à la position t (0..1) : rang dans chapter.beats (triés par `at`), ou -1. */
export function beatIndex(chapter, local) {
  const b = chapter?.beats;
  if (!b?.length) return -1;
  let i = 0;
  while (i + 1 < b.length && b[i + 1].at <= local) i++;
  return i;
}

export function createChapterPanel({ timeline, chapters, onSelectItem }) {
  const title = $('chapter-title'), where = $('chapter-where'), essential = $('chapter-essential');
  const moreText = $('chapter-more-text'), more = $('chapter-more');
  const items = $('scene-items'), list = $('scene-list'), provisional = $('chapter-provisional');
  const beatBox = $('chapter-beat'), beatStep = $('beat-step'), beatText = $('beat-text');
  const cheats = $('chapter-cheats'), cheatList = $('chapter-cheats-list');
  let sceneItems = [];
  let beat = -1;
  let shown = -1;

  function render() {
    const i = timeline.index;
    const c = chapters[i];
    // nouveau chapitre : panneau défilé en haut, titre du chapitre visible (revue D5 passe 3)
    if (i !== shown) { shown = i; $('chapter').scrollTop = 0; $('column').scrollTop = 0; }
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
    // simplifications assumées du chapitre (SCALE_CHEATS de src/molecules/scale.js)
    const ids = (c.cheats ?? []).filter((id) => CHEATS.has(id));
    cheats.hidden = ids.length === 0;
    cheatList.replaceChildren(...ids.map((id) => el('li', { text: cheatText(CHEATS.get(id)) })));
    renderBeat();
    renderItems();
  }

  // Temps fort courant : « Étape n sur N · titre », puis son texte (chapters.<id>.beats.<beat>.*)
  function renderBeat() {
    const c = chapters[timeline.index];
    const b = c?.beats?.[beat];
    // écran étroit : à partir de la 2ᵉ étape, l'introduction se replie et le panneau revient en haut (le texte de
    // l'étape est lisible sans faire défiler)
    $('chapter').classList.toggle('beyond-intro', beat >= 1);
    if (matchMedia('(max-width: 760px)').matches) $('column').scrollTop = 0;
    beatBox.hidden = !b;
    if (!b) return;
    const k = `chapters.${c.id}.beats.${b.id}`;
    // paramètres numériques : séparateurs de la langue (1 431 / 1,431)
    const params = b.params && Object.fromEntries(Object.entries(b.params).map(([n, v]) => [n, typeof v === 'number' ? formatNumber(v) : v]));
    beatStep.replaceChildren(
      el('span', { class: 'num', text: t('ui.chapter.beat', { n: beat + 1, total: c.beats.length }) }), ' · ', t(`${k}.title`, params));
    beatText.textContent = t(`${k}.text`, params);
    beatStep.title = beatStep.textContent; // ligne tronquée en écran étroit resserré : titre complet au survol
  }

  function renderItems() {
    items.hidden = sceneItems.length === 0;
    list.replaceChildren(...sceneItems.map(({ key, role }) => el('li', {},
      el('button', { type: 'button', class: 'chip', onclick: () => onSelectItem(key, role) },
        // 'bases' : objet fait de perles de plusieurs bases (anticodon) : pastille en quartiers de leurs couleurs
        role === 'bases' ? el('span', { class: 'sw', style: { background: `conic-gradient(${['baseA', 'baseU', 'baseG', 'baseC'].map((r, i) => `${style.palette[r]} ${i * 25}% ${(i + 1) * 25}%`).join(', ')})` } })
          // assemblage (proinsuline, hexamère) : pastille à bandes, une par segment (jamais la couleur d'une seule chaîne)
          : Array.isArray(role) ? el('span', { class: 'sw', style: { background: `linear-gradient(90deg, ${role.map((r, i) => `${style.palette[r]} ${(i * 100) / role.length}% ${((i + 1) * 100) / role.length}%`).join(', ')})` } })
          : role && style.palette[role] ? el('span', { class: 'sw', style: { background: style.palette[role] } }) : null,
        t(`${key}.name`)))));
  }

  return {
    render,
    setItems(list) { sceneItems = list; renderItems(); },
    /** Temps fort courant (rang dans chapter.beats) ; ne refait le texte que s'il change. */
    setBeat(i) { if (i !== beat) { beat = i; renderBeat(); } },
    get beat() { return beat; },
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
    const color = currentRole ? style.palette[Array.isArray(currentRole) ? currentRole[0] : currentRole] : null;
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
