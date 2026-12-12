// Panneaux de référence, modaux : « Simplifications assumées » (vue d'ensemble de docs/SCIENCE.md §7.1, groupée par
// chapitre, avec un lien vers chaque chapitre) et « Glossaire » (termes FR et EN, définition dans la langue
// courante, recherche, lien vers le premier moment où la molécule est nommée).
import { el } from './dom.js';
import { t, tn, tIn, getLang, formatNumber } from '../i18n/index.js';
import { fold, splitIdeas, findFolded } from '../core/text.js';
import { formatParams } from '../i18n/core.js';
import { SCALE_CHEATS } from '../molecules/scale.js';
import { simplificationGroups, YOUR_SEQUENCE_GROUP } from '../data/simplifications.js';
import { GLOSSARY, GLOSSARY_MOMENTS } from '../data/glossary.js';
import { openModal, closeModal } from './modal.js';

const CHEATS = new Map(SCALE_CHEATS.map((c) => [c.id, c]));
const SVG_CLOSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>';

/** Texte d'une simplification : entrée de SCALE_CHEATS (paramètres mis en forme) ou clé propre. */
export function simplificationText(item, tr = t, fmt = formatNumber) {
  if (item.cheat) { const c = CHEATS.get(item.cheat); return tr(c.key, formatParams(c.params, fmt)); }
  return tr(item.key);
}

/** Squelette commun : <section role=dialog> enfant de <body>, titre, chapeau, bouton de fermeture, corps. */
function dialogShell(id) {
  const title = el('h2', { id: `${id}-title` });
  const lede = el('p', { class: 'ref-lede' });
  const close = el('button', { type: 'button', class: 'close' });
  close.innerHTML = SVG_CLOSE;
  const body = el('div', { class: 'ref-body' });
  const panel = el('section', { class: 'ref-dialog panel', id, role: 'dialog', 'aria-labelledby': `${id}-title`, hidden: true },
    el('header', { class: 'ref-head' }, el('div', {}, title, lede), close), body);
  document.body.append(panel);
  close.addEventListener('click', () => closeModal(panel));
  const closeText = () => { close.setAttribute('aria-label', t('tools.close')); close.title = t('tools.close'); };
  return { panel, title, lede, body, closeText };
}

export function createSimplificationsPanel({ chapters, onJump, onOpenSequence }) {
  const d = dialogShell('simpl-dialog');
  const groups = simplificationGroups(chapters);
  const index = new Map(chapters.map((c, i) => [c.id, i]));
  const chapterName = (id) => t('tools.simpl.chapterRef', { n: formatNumber(index.get(id) + 1), title: t(`chapters.${id}.title`) });

  const groupName = (g) => (g.id === 'all' ? t('tools.simpl.all') : g.id === YOUR_SEQUENCE_GROUP ? t('tools.simpl.yourSequenceGroup') : t(`chapters.${g.id}.title`));

  function render() {
    d.title.textContent = t('tools.simpl.title');
    d.lede.textContent = t('tools.simpl.lede');
    d.closeText();
    // sommaire : un lien par groupe (défilement dans le panneau, focus sur le titre du groupe)
    const toc = el('nav', { class: 'ref-toc', 'aria-labelledby': 'simpl-toc-title' },
      el('h3', { id: 'simpl-toc-title', class: 'ref-toc-title', text: t('tools.simpl.contents') }),
      el('ol', {}, groups.map((g) => el('li', {}, el('a', {
        href: `#simpl-g-${g.id}`,
        onclick: (e) => { e.preventDefault(); const h = d.panel.querySelector(`#simpl-g-${g.id}`); h.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); },
      }, g.chapter >= 0 ? el('span', { class: 'num', text: formatNumber(g.chapter + 1) }) : null, g.chapter >= 0 ? ' ' : null, groupName(g))))));
    d.body.replaceChildren(toc, ...groups.map((g) => {
      const head = el('div', { class: 'ref-group-head' });
      const h = el('h3', { id: `simpl-g-${g.id}`, tabindex: '-1' });
      if (g.chapter >= 0) h.append(el('span', { class: 'num', text: formatNumber(g.chapter + 1) }), ' ');
      h.append(groupName(g));
      head.append(h);
      if (g.chapter >= 0 && onJump) {
        head.append(el('button', { type: 'button', class: 'ref-jump', 'aria-label': t('tools.simpl.jumpLabel', { n: formatNumber(g.chapter + 1), title: groupName(g) }), onclick: () => { closeModal(d.panel, { restoreFocus: false }); onJump({ chapter: g.chapter }); } }, t('tools.simpl.jump')));
      } else if (g.id === YOUR_SEQUENCE_GROUP) {
        head.append(el('button', { type: 'button', class: 'ref-jump', onclick: () => { closeModal(d.panel, { restoreFocus: false }); onOpenSequence(); } }, t('tools.simpl.openSequence')));
      }
      const list = el('ul', {}, g.items.map((it) => {
        const others = it.chapters.slice(1).filter((c) => c !== YOUR_SEQUENCE_GROUP);
        const [lead, ...rest] = splitIdeas(simplificationText(it));
        return el('li', {}, lead,
          rest.length ? el('ul', { class: 'ref-sub' }, rest.map((x) => el('li', { text: x }))) : null,
          others.length ? el('span', { class: 'ref-also', text: t('tools.simpl.also', { list: others.map(chapterName).join(t('tools.listSep')) }) }) : null);
      }));
      return el('section', { class: 'ref-group', 'aria-labelledby': `simpl-g-${g.id}` }, head, list);
    }));
  }
  render();
  return {
    show(opener = document.activeElement) { render(); openModal(d.panel, { backdrop: true, opener }); d.panel.querySelector('.ref-body').scrollTop = 0; },
    render,
    get panel() { return d.panel; },
  };
}


export function createGlossaryPanel({ chapters, onJump }) {
  const d = dialogShell('glossary-dialog');
  const index = new Map(chapters.map((c, i) => [c.id, i]));
  const searchLabel = el('label', { for: 'gl-search', class: 'gl-search-label' });
  const search = el('input', { type: 'search', id: 'gl-search', class: 'gl-search', autocomplete: 'off', spellcheck: 'false' });
  const count = el('p', { class: 'gl-count', 'aria-live': 'polite' });
  const list = el('div', { class: 'gl-list' });
  const empty = el('p', { class: 'gl-empty', hidden: true });
  d.body.append(el('div', { class: 'gl-search-row' }, searchLabel, search), count, list, empty);
  let entries = [];

  function build() {
    d.title.textContent = t('tools.glossary.title');
    d.lede.textContent = t('tools.glossary.lede');
    d.closeText();
    searchLabel.textContent = t('tools.glossary.search');
    search.placeholder = t('tools.glossary.placeholder');
    empty.textContent = t('tools.glossary.empty');
    const lang = getLang(), other = lang === 'fr' ? 'en' : 'fr';
    entries = GLOSSARY.map((g) => {
      const term = tIn(lang, g.termKey), alt = tIn(other, g.termKey), def = tIn(lang, g.definitionKey);
      const m = GLOSSARY_MOMENTS[g.id];
      const termEl = el('span', { class: 'gl-term', lang, text: term });
      const altEl = el('span', { class: 'gl-alt', lang: other, text: alt });
      const defEl = el('span', { lang, text: def });
      const node = el('div', { class: 'gl-entry', id: `gl-${g.id}` },
        el('dt', {}, termEl, altEl),
        el('dd', {}, defEl,
          m && onJump ? el('button', { type: 'button', class: 'ref-jump', 'aria-label': t('tools.glossary.jumpLabel', { term, title: t(`chapters.${m.chapter}.title`) }), onclick: () => { closeModal(d.panel, { restoreFocus: false }); onJump({ chapter: index.get(m.chapter), seconds: m.s }); } }, t('tools.glossary.jump')) : null));
      return { node, term, alt, def, termEl, altEl, defEl, names: [fold(term), fold(alt)], name: fold(`${term} ${alt}`), key: fold(`${term} ${alt} ${def}`) };
    }).sort((a, b) => a.term.localeCompare(b.term, lang, { sensitivity: 'base' }));
    list.replaceChildren(el('dl', {}, entries.map((e) => e.node)));
    filter();
  }

  // passage trouvé surligné (<mark>), texte seulement
  function mark(node, text, q) {
    const r = findFolded(text, q);
    node.replaceChildren(...(r ? [text.slice(0, r[0]), el('mark', { text: text.slice(r[0], r[1]) }), text.slice(r[1])] : [text]));
  }

  // Termes dont le nom (FR ou EN) correspond d'abord, puis ceux trouvés dans la définition ; ordre alphabétique sinon
  function filter() {
    const q = fold(search.value.trim());
    let n = 0;
    // rang : nom exact, nom qui commence par la recherche, nom qui la contient, définition seule (ordre stable)
    const rank = (e) => {
      if (!q) return 0;
      if (e.names.includes(q)) return 0;
      if (e.names.some((x) => x.startsWith(q))) return 1;
      return e.name.includes(q) ? 2 : 3;
    };
    const groups = [[], [], [], []];
    for (const e of entries) {
      const on = !q || e.key.includes(q);
      e.node.hidden = !on;
      if (on) n++;
      groups[rank(e)].push(e.node);
      mark(e.termEl, e.term, q); mark(e.altEl, e.alt, q); mark(e.defEl, e.def, q);
    }
    list.firstChild?.replaceChildren(...groups.flat());
    count.textContent = q ? tn('tools.glossary.countFiltered', n, { total: formatNumber(entries.length) }) : tn('tools.glossary.count', entries.length);
    empty.hidden = n > 0;
  }
  search.addEventListener('input', filter);
  build();
  return {
    // écran tactile ou étroit : pas de focus automatique sur la recherche (le clavier virtuel masquerait la liste)
    show(opener = document.activeElement) {
      const touch = matchMedia('(max-width: 760px), (hover: none)').matches;
      openModal(d.panel, { initial: touch ? d.panel.querySelector('.close') : search, backdrop: true, opener });
    },
    render: build,
    get panel() { return d.panel; },
  };
}
