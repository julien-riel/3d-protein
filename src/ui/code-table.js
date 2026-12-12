// Table du code génétique (64 codons d'ARN, disposition classique 4 × 4 × 4) : composant réutilisable (panneau de
// la visite, mode « Ta séquence »). Lettres des bases et classes d'acides aminés aux couleurs de la direction
// artistique (§2.2, §2.5), passées par des variables CSS posées depuis src/style (main.js).
// Survol ou focus d'une case : nom de l'acide aminé et ses autres codons (synonymes) surlignés ; clic ou Entrée :
// l'acide aminé est gardé (tous ses codons). Grille au clavier : une seule tabulation, flèches, Début, Fin.
import { el } from './dom.js';
import { t, getLang } from '../i18n/index.js';
import { GENETIC_CODE, STOP, START_CODON } from '../data/genetic-code.js';
import { aminoAcid, AA_CLASSES } from '../data/amino-acids.js';

const ORDER = ['U', 'C', 'A', 'G'];
// grille 16 × 4 : rangée = 1re base × 4 + 3e base, colonne = 2e base
const codonAt = (r, c) => ORDER[r >> 2] + ORDER[c] + ORDER[r & 3];

/** Lettres d'un codon (ou d'un brin), chacune dans un span coloré par sa base (classe CSS b-X). */
export function baseLetters(seq, cls = 'bases') {
  return el('span', { class: cls }, [...seq].map((b) => el('span', { class: `b-${b}`, text: b })));
}

/** Nom traduit, codes et classe d'un codon. */
export function codonInfo(codon) {
  const one = GENETIC_CODE[codon];
  if (one === STOP) return { codon, stop: true, start: false, one: STOP, aa: null };
  const aa = aminoAcid(one);
  return { codon, stop: false, start: codon === START_CODON, one, aa };
}

/** Nom (acide aminé, classe) en milieu de phrase : initiale en minuscule (« → méthionine (Met) »). */
export const midSentence = (s) => (s ? s.charAt(0).toLocaleLowerCase(getLang()) + s.slice(1) : s);

/** Signe de charge d'une classe (second indice, en plus de la couleur ; DA §2.5) : « + » basique, « − » acide. */
export const classSign = (cls) => (cls === 'basic' ? '+' : cls === 'acidic' ? '−' : '');

/**
 * Code à trois lettres suivi du signe de charge éventuel (texte du signe masqué aux lecteurs d'écran). Pas de signe
 * pour l'histidine : rangée parmi les basiques mais seulement partiellement chargée à pH 7,4 (nuance dans le détail).
 */
export function threeWithSign(aa, cls = 'ct-three') {
  const sign = aa.code1 === 'H' ? '' : classSign(aa.class);
  return el('span', { class: cls }, aa.code3, sign ? el('span', { class: 'sgn', 'aria-hidden': 'true', text: sign }) : null);
}

const synonymsOf = (codon) => {
  const one = GENETIC_CODE[codon];
  return Object.keys(GENETIC_CODE).filter((c) => GENETIC_CODE[c] === one);
};

export function createCodeTable({ id }) {
  const root = el('div', { class: 'codetable' });
  const current = el('p', { class: 'ct-current', id: `${id}-current`, 'aria-live': 'polite' });
  let live = true; // annonce du codon courant : pas pendant la lecture (un codon toutes les quelques secondes)
  const table = el('table', { class: 'ct-table', role: 'grid', id: `${id}-grid` });
  const detail = el('p', { class: 'ct-detail', id: `${id}-detail`, 'aria-live': 'polite' });
  const legend = el('ul', { class: 'ct-legend' });
  const hint = el('p', { class: 'ct-hint' });
  root.append(current, detail, table, hint, legend); // détail juste sous le codon lu, au-dessus de la table

  const cells = []; // [r][c] -> td
  let focusR = 0, focusC = 0;
  let hoverCodon = null, focusCodon = null, pinned = null; // pinned : code 1 lettre (ou '*')
  // case consultée : seulement après un geste de l'utilisateur dans la table (survol, clic, flèches) ; avant, aucune
  // case n'est consultée et la case active du clavier suit le codon lu
  let engaged = false;
  let cur = null; // { codon, site } codon courant (visite ou « Ta séquence »)
  let curSource = 'tour';

  function build() {
    const head1 = el('tr', {}, el('td', { class: 'ct-corner' }), el('th', { class: 'ct-axis', colspan: '4', scope: 'colgroup', text: t('tools.code.second') }), el('td', { class: 'ct-corner' }));
    const head2 = el('tr', {}, el('th', { class: 'ct-axis ct-axis-first', scope: 'col', text: t('tools.code.first') }),
      ...ORDER.map((b) => el('th', { class: 'ct-b2', scope: 'col' }, baseLetters(b))),
      el('th', { class: 'ct-axis ct-axis-third', scope: 'col', text: t('tools.code.third') }));
    const parts = [el('thead', {}, head1, head2)];
    cells.length = 0;
    for (let b1 = 0; b1 < 4; b1++) {
      const body = el('tbody', { class: 'ct-group' });
      for (let b3 = 0; b3 < 4; b3++) {
        const r = b1 * 4 + b3;
        const row = el('tr');
        if (b3 === 0) row.append(el('th', { class: 'ct-b1', scope: 'rowgroup', rowspan: '4' }, baseLetters(ORDER[b1])));
        cells[r] = [];
        for (let c = 0; c < 4; c++) {
          const codon = codonAt(r, c);
          const info = codonInfo(codon);
          const td = el('td', {
            role: 'gridcell', tabindex: '-1', class: `ct-cell ${info.stop ? 'ct-stop' : `cls-${info.aa.class}`}${info.start ? ' ct-start' : ''}`,
            'data-codon': codon, 'aria-label': cellLabel(info),
          });
          td.append(baseLetters(codon, 'ct-codon'));
          if (info.stop) td.append(el('span', { class: 'ct-aa', text: t('tools.code.stopCell') }));
          else td.append(el('span', { class: 'ct-aa' }, threeWithSign(info.aa), ' ', el('span', { class: 'ct-one', text: info.aa.code1 })));
          td.addEventListener('pointerenter', () => { hoverCodon = codon; engaged = true; paint(); });
          td.addEventListener('pointerleave', () => { if (hoverCodon === codon) { hoverCodon = null; paint(); } });
          td.addEventListener('click', () => { engaged = true; moveFocus(r, c, true); togglePin(codon); });
          td.addEventListener('focus', () => { focusR = r; focusC = c; focusCodon = codon; roving(); paint(); });
          td.addEventListener('blur', () => { if (focusCodon === codon) { focusCodon = null; requestAnimationFrame(paint); } });
          cells[r][c] = td;
          row.append(td);
        }
        row.append(el('th', { class: 'ct-b3', scope: 'row' }, baseLetters(ORDER[b3])));
        body.append(row);
      }
      parts.push(body);
    }
    table.replaceChildren(...parts);
    table.setAttribute('aria-label', t('tools.code.tableLabel'));
    legend.replaceChildren(
      ...AA_CLASSES.map((k) => el('li', { class: `cls-${k.id}` }, el('span', { class: 'sw', 'aria-hidden': 'true' }), t(k.id === 'basic' ? 'tools.code.legendBasic' : k.key))),
      el('li', { class: 'ct-legend-start' }, el('span', { class: 'ct-flag', 'aria-hidden': 'true' }), t('tools.code.legendStart')),
      el('li', { class: 'ct-legend-stop' }, el('span', { class: 'sw' }), t('tools.code.legendStop')),
    );
    hint.textContent = t('tools.code.hint');
    roving();
    paint();
  }

  function cellLabel(info) {
    if (info.stop) return t('tools.code.cellStop', { codon: info.codon });
    return t(info.start ? 'tools.code.cellStart' : 'tools.code.cell', { codon: info.codon, name: midSentence(t(info.aa.nameKey)), three: info.aa.code3, one: info.aa.code1 });
  }

  function roving() {
    cells.forEach((row, r) => row.forEach((td, c) => { td.tabIndex = r === focusR && c === focusC ? 0 : -1; }));
  }

  function moveFocus(r, c, silent = false) {
    focusR = Math.max(0, Math.min(15, r));
    focusC = Math.max(0, Math.min(3, c));
    roving();
    if (!silent) cells[focusR][focusC].focus();
  }

  function togglePin(codon) {
    const one = GENETIC_CODE[codon];
    pinned = pinned === one ? null : one;
    paint();
  }

  table.addEventListener('keydown', (e) => {
    const k = e.key;
    let r = focusR, c = focusC;
    if (k === 'ArrowUp') r--;
    else if (k === 'ArrowDown') r++;
    else if (k === 'ArrowLeft') c--;
    else if (k === 'ArrowRight') c++;
    else if (k === 'Home') { c = 0; if (e.ctrlKey) r = 0; } else if (k === 'End') { c = 3; if (e.ctrlKey) r = 15; } else if (k === 'PageUp') r -= 4;
    else if (k === 'PageDown') r += 4;
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); engaged = true; togglePin(codonAt(focusR, focusC)); return; } else return;
    engaged = true;
    e.preventDefault();
    e.stopPropagation(); // pas de raccourci de la visite (flèches) pendant la navigation dans la table
    moveFocus(r, c);
  });

  // Ligne de détail : case survolée, sinon case focalisée, sinon acide aminé gardé
  function detailText(codon) {
    const info = codonInfo(codon);
    const others = synonymsOf(codon).filter((x) => x !== codon);
    if (info.stop) return `${t('tools.code.detailStop', { codon })} ${t('tools.code.stopSynonyms', { list: others.join(', ') })}`;
    const main = t('tools.code.detail', { codon, name: midSentence(t(info.aa.nameKey)), three: info.aa.code3, one: info.aa.code1, cls: midSentence(t(info.aa.classKey)) });
    const syn = others.length ? t('tools.code.synonyms', { list: others.join(', ') }) : t('tools.code.noSynonym');
    const more = info.start ? ` ${t('tools.code.detailStart')}` : info.aa.code1 === 'H' ? ` ${t('tools.code.detailHis')}` : '';
    return `${main} ${syn}${more}`;
  }

  function paint() {
    // case consultée : survolée, sinon celle du clavier une fois la table utilisée, sinon le codon lu (I-1) ; un
    // acide aminé gardé (clic) l'emporte sur le codon lu
    const look = hoverCodon ?? (engaged ? focusCodon : pinned === null ? cur?.codon ?? null : null);
    const lookOne = look ? GENETIC_CODE[look] : null;
    cells.forEach((row) => row.forEach((td) => {
      const codon = td.dataset.codon, one = GENETIC_CODE[codon];
      td.classList.toggle('look', codon === look);
      td.classList.toggle('syn', lookOne !== null && one === lookOne && codon !== look);
      td.classList.toggle('pin', pinned !== null && one === pinned);
      td.setAttribute('aria-selected', String(pinned !== null && one === pinned));
      const isCur = cur?.codon === codon;
      td.classList.toggle('cur', isCur);
      if (isCur) td.setAttribute('aria-current', 'true'); else td.removeAttribute('aria-current');
    }));
    if (look) detail.textContent = detailText(look);
    else if (pinned !== null) {
      const list = Object.keys(GENETIC_CODE).filter((c) => GENETIC_CODE[c] === pinned);
      detail.textContent = pinned === STOP ? t('tools.code.pinnedStop', { list: list.join(', ') })
        : t('tools.code.pinned', { name: t(aminoAcid(pinned).nameKey), n: list.length, list: list.join(', ') });
    } else detail.textContent = t('tools.code.detailNone');
    detail.classList.toggle('is-idle', !look && pinned === null);
  }

  // Codon courant : ligne d'en-tête (texte) et case encadrée. Fonction de l'état passé, sans mémoire.
  let curKey = '';
  function renderCurrent() {
    let text;
    if (!cur) text = t({ sequence: 'tools.code.noneSequence', sequenceIdle: 'tools.code.noneSequenceIdle' }[curSource] ?? 'tools.code.none');
    else {
      const info = codonInfo(cur.codon);
      const where = cur.site ? t(`tools.code.site${cur.site}`) : t('tools.code.siteSequence');
      if (info.stop) text = t('tools.code.currentStop', { where, codon: cur.codon, note: t('tools.code.stopNote') });
      else text = t('tools.code.current', { where, codon: cur.codon, name: midSentence(t(info.aa.nameKey)), three: info.aa.code3, one: info.aa.code1 });
    }
    current.textContent = text;
    current.classList.toggle('is-none', !cur);
    current.classList.toggle('is-stop', !!cur && GENETIC_CODE[cur.codon] === STOP);
  }

  function followCurrent() {
    for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) if (cells[r][c].dataset.codon === cur.codon) { focusR = r; focusC = c; }
    roving();
  }

  build();
  renderCurrent();

  return {
    el: root,
    /**
     * Codon courant ({ codon, site } ou null) ; source : 'tour' | 'sequence' | 'sequenceIdle' (texte quand il n'y en
     * a pas) ; announce : annoncé aux lecteurs d'écran (faux pendant la lecture). Renvoie vrai si le codon a changé.
     */
    setCurrent(c, source = 'tour', { announce = true } = {}) {
      if (announce !== live) { live = announce; current.setAttribute('aria-live', live ? 'polite' : 'off'); }
      const key = c ? `${c.codon}:${c.site ?? ''}:${source}` : `-:${source}`;
      if (key === curKey) return false;
      curKey = key;
      cur = c ? { codon: c.codon, site: c.site ?? null } : null;
      curSource = source;
      if (!engaged && cur) followCurrent(); // case active du clavier sur le codon lu (Tab y mène)
      renderCurrent();
      paint();
      return true;
    },
    /** Texte du codon courant (ligne d'en-tête), et sa version courte quand il n'y en a pas (barre repliée). */
    get currentText() { return current.textContent; },
    get currentShort() { return cur ? current.textContent : t('tools.code.noneShort'); },
    get hasCurrent() { return !!cur; },
    /** Case du codon courant (défilement du panneau), ou null. */
    get currentCell() { return cur ? table.querySelector(`[data-codon="${cur.codon}"]`) : null; },
    /** Plus de case survolée ni focalisée (panneau refermé). */
    resetLook() { hoverCodon = null; focusCodon = null; engaged = false; if (cur) followCurrent(); paint(); },
    /** Focus sur la case du codon courant, sinon sur la case active. */
    focusGrid() {
      if (cur) for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) if (cells[r][c].dataset.codon === cur.codon) { focusR = r; focusC = c; }
      roving();
      cells[focusR][focusC].focus();
    },
    /** Changement de langue. */
    render() { build(); renderCurrent(); },
  };
}
