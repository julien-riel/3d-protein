// Panneaux de référence, modaux : « Simplifications assumées » (vue d'ensemble de docs/SCIENCE.md §7.1, groupée par
// chapitre, avec un lien vers chaque chapitre) et « Glossaire » (termes FR et EN, définition dans la langue
// courante, recherche, lien vers le premier moment où la molécule est nommée).
import { el } from './dom.js';
import { t, tn, tIn, getLang, formatNumber } from '../i18n/index.js';
import { fold, splitIdeas } from '../core/text.js';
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
      if (g.chapter >= 0) {
        head.append(el('button', { type: 'button', class: 'ref-jump', 'aria-describedby': `simpl-g-${g.id}`, onclick: () => { closeModal(d.panel, { restoreFocus: false }); onJump({ chapter: g.chapter }); } }, t('tools.simpl.jump')));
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
      const node = el('div', { class: 'gl-entry', id: `gl-${g.id}` },
        el('dt', {}, el('span', { class: 'gl-term', lang, text: term }), el('span', { class: 'gl-alt', lang: other, text: alt })),
        el('dd', {}, el('span', { lang, text: def }),
          m ? el('button', { type: 'button', class: 'ref-jump', 'aria-label': t('tools.glossary.jumpLabel', { term, title: t(`chapters.${m.chapter}.title`) }), onclick: () => { closeModal(d.panel, { restoreFocus: false }); onJump({ chapter: index.get(m.chapter), seconds: m.s }); } }, t('tools.glossary.jump')) : null));
      return { node, term, key: fold(`${term} ${alt} ${def}`) };
    }).sort((a, b) => a.term.localeCompare(b.term, lang, { sensitivity: 'base' }));
    list.replaceChildren(el('dl', {}, entries.map((e) => e.node)));
    filter();
  }

  function filter() {
    const q = fold(search.value.trim());
    let n = 0;
    for (const e of entries) { const on = !q || e.key.includes(q); e.node.hidden = !on; if (on) n++; }
    count.textContent = q ? tn('tools.glossary.countFiltered', n, { total: formatNumber(entries.length) }) : tn('tools.glossary.count', entries.length);
    empty.hidden = n > 0;
  }
  search.addEventListener('input', filter);
  build();
  return {
    show(opener = document.activeElement) { openModal(d.panel, { initial: search, backdrop: true, opener }); },
    render: build,
    get panel() { return d.panel; },
  };
}
