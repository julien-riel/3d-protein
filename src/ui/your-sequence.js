// Mode « Ta séquence » : un ADN saisi, transcrit puis traduit, pas à pas, en 2D (style du bandeau de séquence).
// Logique pure : src/core/your-sequence.js. L'affichage est une fonction de l'étape k ; la lecture automatique ne
// fait qu'avancer k (jamais en mouvement réduit : pas à pas seulement). La saisie n'est jamais interprétée comme du
// HTML (textContent seulement) et rien n'est envoyé. Une fois l'analyse lancée, le formulaire se replie en une ligne
// « Modifier la séquence » ; contrôles et message de l'étape restent collés en haut du mode, et le mode (un seul
// niveau de défilement) amène le bloc qui contient le cadre de lecture juste sous cette partie collante.
import { el } from './dom.js';
import { t, tn, formatNumber, getLang } from '../i18n/index.js';
import { parseDna, analyze, buildSteps, stateAt, MAX_NT } from '../core/your-sequence.js';
import { stepMessage } from '../core/sequence-text.js';
import { SEQUENCE_EXAMPLES } from '../data/sequence-examples.js';
import { aminoAcid } from '../data/amino-acids.js';
import { createCodeTable, threeWithSign } from './code-table.js';
import { openModal, closeModal } from './modal.js';

const NARROW = '(max-width: 760px)';
const PLAY_MS = 1100;
const SVG_CLOSE = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>';
const ICONS = {
  first: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.2v14H6zM19 5.5v13L9.5 12z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h-2.6L7 12l6.4 7H16l-6.4-7z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" class="i-play"><path d="M8 5.2v13.6L19 12z"/></svg><svg viewBox="0 0 24 24" aria-hidden="true" class="i-pause" hidden><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h2.6l6.4 7-6.4 7H8l6.4-7z"/></svg>',
  last: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.8 5H18v14h-2.2zM5 5.5l9.5 6.5L5 18.5z"/></svg>',
};
const iconBtn = (cls, svg) => { const b = el('button', { type: 'button', class: `tbtn ${cls}` }); b.innerHTML = svg; return b; };

/** Texte d'un message (tools.seq.step.*) : nom d'acide aminé en milieu de phrase, nombres accordés et mis en forme. */
export const messageText = (m) => stepMessage(m, { t, tn, fmt: (x) => formatNumber(x), lang: getLang() });

const fmtParams = (params) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, typeof v === 'number' ? formatNumber(v) : v]));

export function createYourSequence({ onOpen = () => {}, onClose = () => {} } = {}) {
  const mq = matchMedia(NARROW);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // ── Structure ───────────────────────────────────────────────────────────────────────────────
  const title = el('h2', { id: 'sm-title' });
  const lede = el('p', { class: 'sm-lede' });
  const closeBtn = el('button', { type: 'button', class: 'close' });
  closeBtn.innerHTML = SVG_CLOSE;
  const label = el('label', { for: 'sm-input' });
  const input = el('textarea', { id: 'sm-input', rows: '3', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'characters', maxlength: '2000', 'aria-describedby': 'sm-help sm-errors' });
  const help = el('p', { class: 'sm-help', id: 'sm-help' });
  const count = el('span', { class: 'sm-count' });
  const examplesLabel = el('p', { class: 'sm-examples-label', id: 'sm-examples-label' });
  const examples = el('div', { class: 'sm-examples', role: 'group', 'aria-labelledby': 'sm-examples-label' });
  const errors = el('div', { class: 'sm-errors', id: 'sm-errors', role: 'alert' });
  const go = el('button', { type: 'submit', class: 'sm-go' });
  const form = el('form', { class: 'sm-form', id: 'sm-form', novalidate: true }, label, input, el('div', { class: 'sm-help-line' }, help, count), examplesLabel, examples, errors, go);
  // formulaire replié (analyse en cours) : une ligne pour le rouvrir
  const editBtn = el('button', { type: 'button', class: 'chip sm-edit', 'aria-controls': 'sm-form', 'aria-expanded': 'true' });
  const editInfo = el('span', { class: 'sm-edit-info' });
  const editLine = el('div', { class: 'sm-edit-line', hidden: true }, editBtn, editInfo);

  const bFirst = iconBtn('sm-first', ICONS.first), bPrev = iconBtn('sm-prev', ICONS.prev), bPlay = iconBtn('sm-play play', ICONS.play);
  const bNext = iconBtn('sm-next', ICONS.next), bLast = iconBtn('sm-last', ICONS.last);
  const range = el('input', { type: 'range', class: 'sm-range', min: '0', max: '0', step: '1', value: '0' });
  const stepNum = el('span', { class: 'sm-stepnum', 'aria-hidden': 'true' });
  const controls = el('div', { class: 'sm-controls', role: 'group' }, bFirst, bPrev, bPlay, bNext, bLast, range, stepNum);
  const message = el('p', { class: 'sm-message', 'aria-live': 'polite' });
  const sticky = el('div', { class: 'sm-sticky' }, controls, message);
  const legend = el('ul', { class: 'sm-legend' });
  const strands = el('div', { class: 'sm-strands', 'aria-hidden': 'true' });
  const srStrands = el('div', { class: 'sr-only' });
  const chainLabel = el('p', { class: 'sm-chain-label' });
  const chain = el('p', { class: 'sm-chain' });
  const player = el('div', { class: 'sm-player', hidden: true }, sticky, strands, srStrands, chainLabel, chain, legend);

  const noteTitle = el('h3');
  const noteList = el('ul');
  const note = el('aside', { class: 'sm-note' }, noteTitle, noteList);

  const table = createCodeTable({ id: 'code-seq' });
  const codeSummary = el('summary');
  const code = el('details', { class: 'sm-code' }, codeSummary, table.el);

  const main = el('div', { class: 'sm-main' }, editLine, form, player, note);
  const panel = el('section', { class: 'seq-mode', id: 'seq-mode', role: 'dialog', 'aria-labelledby': 'sm-title', hidden: true },
    el('header', { class: 'sm-head' }, el('div', {}, title, lede), closeBtn),
    el('div', { class: 'sm-grid' }, main, el('div', { class: 'sm-side' }, code)));
  document.body.append(panel);
  // hauteur de l'en-tête collant : les contrôles et la table du code se collent dessous (ui.css)
  const head = panel.querySelector('.sm-head');
  new ResizeObserver(() => panel.style.setProperty('--sm-head-h', `${head.offsetHeight}px`)).observe(head);

  // ── État ────────────────────────────────────────────────────────────────────────────────────
  let analysis = null, steps = [], k = 0, timer = 0, open = false;
  let example = null; // exemple chargé tel quel (phrases propres à l'exemple), null dès que la saisie change
  let layoutW = 0;

  function texts() {
    title.textContent = t('tools.seq.title');
    lede.textContent = t('tools.seq.lede');
    closeBtn.setAttribute('aria-label', t('tools.close')); closeBtn.title = t('tools.close');
    label.textContent = t('tools.seq.inputLabel');
    help.textContent = t('tools.seq.inputHelp', { max: formatNumber(MAX_NT) });
    examplesLabel.textContent = t('tools.seq.examplesLabel');
    examples.replaceChildren(...SEQUENCE_EXAMPLES.map((x) => el('button', { type: 'button', class: 'chip', onclick: () => useExample(x) },
      t(x.key, Object.fromEntries(Object.entries(x.params).map(([n, v]) => [n, formatNumber(v)]))))));
    go.textContent = t('tools.seq.go');
    editBtn.textContent = t('tools.seq.edit');
    editInfo.textContent = analysis ? tn('tools.seq.unit.nt', analysis.mrna.length) : '';
    controls.setAttribute('aria-label', t('tools.seq.controls'));
    for (const [b, key] of [[bFirst, 'first'], [bPrev, 'prev'], [bNext, 'next'], [bLast, 'last']]) { b.setAttribute('aria-label', t(`tools.seq.${key}`)); b.title = t(`tools.seq.${key}`); }
    range.setAttribute('aria-label', t('tools.seq.stepSlider'));
    chainLabel.textContent = t('tools.seq.chainLabel');
    legend.replaceChildren(...['coding', 'template', 'mrna', 'chain'].map((r) => el('li', { class: `sm-leg-${r}` }, el('span', { class: 'sm-leg-name', text: t(`tools.seq.row.${r}`) }), ' ', t(`tools.seq.rowLong.${r}`))));
    noteTitle.textContent = t('tools.seq.noteTitle');
    renderNote();
    codeSummary.textContent = t('tools.code.title');
    updateCount();
    renderPlay();
    if (analysis) render(); else if (errors.childElementCount) validate(false);
  }

  function renderNote() {
    const items = ['noIntrons', 'noRegulation', 'noCompartments', 'wholeTranscribed', 'firstAug', 'noKozak', 'noRibosome', 'pairing', 'standardCode', 'stopRead']
      .map((id) => el('li', { text: t(`tools.seq.note.${id}`) }));
    if (example?.note) items.push(el('li', { class: 'sm-note-example', text: t(example.note.box, fmtParams(example.note.params)) }));
    noteList.replaceChildren(...items);
  }

  function updateCount() {
    const n = [...input.value].filter((ch) => !/\s/u.test(ch)).length;
    count.textContent = t('tools.seq.count', { n: formatNumber(n), max: formatNumber(MAX_NT) });
    count.classList.toggle('over', n > MAX_NT);
  }

  // Messages d'erreur : textContent seulement (la saisie n'est jamais du HTML)
  function validate(run = true) {
    const r = parseDna(input.value);
    errors.replaceChildren(...r.errors.map((e) => {
      const p = { ...e.params };
      if (e.code === 'invalid') {
        p.chars = p.chars.map((c) => t('tools.seq.quote', { c })).join(t('tools.listSep')) + (p.more ? t('tools.seq.error.more') : '');
        p.count = formatNumber(p.count); p.pos = formatNumber(p.pos);
      }
      if (e.code === 'tooLong') { p.n = formatNumber(p.n); p.max = formatNumber(p.max); }
      return el('p', { text: t(`tools.seq.error.${e.code}${e.code === 'invalid' && e.params.count === 1 ? 'One' : ''}`, p) });
    }));
    input.setAttribute('aria-invalid', String(!r.ok));
    if (!run) return r;
    stop();
    if (!r.ok) { analysis = null; player.hidden = true; table.setCurrent(null, 'sequenceIdle'); return r; }
    analysis = analyze(r.seq);
    steps = buildSteps(analysis);
    range.max = String(steps.length - 1);
    player.hidden = false;
    layoutW = 0;
    setFormOpen(false);
    setStep(0);
    panel.scrollTop = 0; // nouvelle analyse : le lecteur en haut du mode
    return r;
  }

  // formulaire déplié ou replié en une ligne (seulement quand une analyse est affichée)
  function setFormOpen(o) {
    const show = o || !analysis;
    form.hidden = !show;
    editLine.hidden = show;
    editBtn.setAttribute('aria-expanded', String(show));
    editInfo.textContent = analysis ? tn('tools.seq.unit.nt', analysis.mrna.length) : '';
  }

  function useExample(x) {
    input.value = x.dna;
    example = x;
    renderNote();
    updateCount();
    validate();
    requestAnimationFrame(() => bNext.focus());
  }

  // ── Lecture : k seulement ───────────────────────────────────────────────────────────────────
  function setStep(n) {
    if (!analysis) return;
    k = Math.max(0, Math.min(steps.length - 1, n));
    render();
    if (k >= steps.length - 1) stop();
  }
  function play() {
    if (!analysis || reduced.matches) return;
    if (k >= steps.length - 1) setStep(0);
    clearInterval(timer);
    timer = setInterval(() => setStep(k + 1), PLAY_MS);
    message.setAttribute('aria-live', 'off'); // pas d'annonce toutes les secondes pendant la lecture
    renderPlay(true);
    render();
  }
  function stop() {
    const was = !!timer;
    clearInterval(timer); timer = 0; renderPlay(false);
    message.setAttribute('aria-live', 'polite');
    if (was && analysis) render();
  }
  function renderPlay(p = !!timer) {
    bPlay.hidden = reduced.matches; // mouvement réduit : pas à pas seulement
    bPlay.querySelector('.i-play').toggleAttribute('hidden', p);
    bPlay.querySelector('.i-pause').toggleAttribute('hidden', !p);
    const l = t(p ? 'tools.seq.pause' : 'tools.seq.play');
    bPlay.setAttribute('aria-label', l); bPlay.title = l;
  }

  bFirst.addEventListener('click', () => { stop(); setStep(0); });
  bPrev.addEventListener('click', () => { stop(); setStep(k - 1); });
  bNext.addEventListener('click', () => { stop(); setStep(k + 1); });
  bLast.addEventListener('click', () => { stop(); setStep(steps.length - 1); });
  bPlay.addEventListener('click', () => (timer ? stop() : play()));
  range.addEventListener('input', () => { stop(); setStep(Number(range.value)); });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (validate().ok) bNext.focus(); });
  input.addEventListener('input', () => { updateCount(); if (example && input.value !== example.dna) { example = null; renderNote(); } });
  reduced.addEventListener('change', () => { stop(); renderPlay(); });
  closeBtn.addEventListener('click', () => close());
  editBtn.addEventListener('click', () => { setFormOpen(true); input.focus(); });

  // ── Rendu de l'étape k ──────────────────────────────────────────────────────────────────────
  function columnsPerLine() {
    const w = strands.clientWidth || 600;
    const colw = mq.matches ? 16 : 17.6;
    const labelW = mq.matches ? 64 : 84, endW = mq.matches ? 20 : 26;
    return Math.max(6, Math.floor((w - labelW - 2 * endW - 12) / (colw + 1) / 3) * 3);
  }

  function render() {
    const a = analysis, s = stateAt(a, steps, k);
    range.value = String(k);
    range.setAttribute('aria-valuetext', t('tools.seq.stepOf', { k: formatNumber(k + 1), n: formatNumber(steps.length) }));
    stepNum.textContent = t('tools.seq.stepOf', { k: formatNumber(k + 1), n: formatNumber(steps.length) });
    bFirst.disabled = bPrev.disabled = k === 0;
    bNext.disabled = bLast.disabled = k >= steps.length - 1;
    let text = messageText(s.message);
    // phrases propres à l'exemple de l'insuline (ADNc, ARNm réel tronqué)
    if (example?.note && s.step.kind === 'coding') text += ` ${t(example.note.coding, fmtParams(example.note.params))}`;
    if (example?.note && s.step.kind === 'end' && !a.stopped && a.start >= 0) text += ` ${t(example.note.end, fmtParams(example.note.params))}`;
    message.textContent = text;
    message.dataset.kind = s.step.kind;
    renderStrands(a, s);
    renderChain(a, s);
    const c = s.codon >= 0 ? a.codons[s.codon] : null;
    table.setCurrent(c ? { codon: c.codon } : null, 'sequence', { announce: !timer });
  }

  function renderStrands(a, s) {
    const n = a.mrna.length;
    const W = columnsPerLine();
    layoutW = W;
    // coupures de ligne alignées sur le cadre de lecture (un codon n'est jamais coupé en deux lignes)
    const off = a.start >= 0 ? a.start % 3 : 0;
    const breaks = [0];
    for (let p = off > 0 ? off + W - 3 : W; p < n; p += W) breaks.push(p);
    const lines = breaks.map((b, i) => [b, breaks[i + 1] ?? n]);
    // codons lus jusqu'à l'étape k : acide aminé sous le codon (le stop : « stop », aucun acide aminé)
    const shownCodons = a.codons.slice(0, s.codon >= 0 ? s.codon + 1 : (s.released || s.step.kind === 'noStop' || s.step.kind === 'end' ? a.codons.length : 0));
    const frameAt = new Map();
    if (s.start) for (const c of a.codons) for (let i = 0; i < 3; i++) frameAt.set(c.pos + i, i);
    const blocks = lines.map(([from, to], li) => {
      const cols = to - from;
      const g = el('div', { class: 'sm-line' });
      g.style.setProperty('--cols', String(cols));
      const first = li === 0, last = li === lines.length - 1;
      const row = (r, name, five, three, letter, extra) => {
        g.append(el('span', { class: 'seq-label sm-label', style: { gridRow: String(r) }, text: name }));
        g.append(el('span', { class: 'seq-end', style: { gridRow: String(r) }, text: first ? five : '' }));
        for (let i = from; i < to; i++) {
          const ch = letter(i);
          const e = el('span', { class: `seq-base${ch ? ` b-${ch}` : ''}${extra ? extra(i) : ''}`, style: { gridRow: String(r), gridColumn: String(i - from + 3) }, text: ch || '' });
          g.append(e);
        }
        g.append(el('span', { class: 'seq-end', style: { gridRow: String(r), gridColumn: String(cols + 3) }, text: last ? three : '' }));
      };
      // ligne des positions (1, puis tous les 10)
      for (let i = from; i < to; i++) if (i === from || ((i + 1) % 10 === 0 && i - from >= 4 && to - i >= 2)) g.append(el('span', { class: 'sm-pos', style: { gridRow: '1', gridColumn: `${i - from + 3} / span 4` }, text: formatNumber(i + 1) }));
      row(2, t('tools.seq.row.coding'), '5′', '3′', (i) => a.coding[i]);
      row(3, t('tools.seq.row.template'), '3′', '5′', (i) => (s.template ? a.template[i] : ''));
      row(4, t('tools.seq.row.mrna'), '5′', '3′', (i) => (i < s.rna ? a.mrna[i] : ''),
        (i) => (frameAt.has(i) && i < s.rna ? ` sm-frame f${frameAt.get(i)}` : ''));
      // acides aminés : code à trois lettres sur les trois colonnes du codon
      g.append(el('span', { class: 'seq-label sm-label', style: { gridRow: '5' }, text: t('tools.seq.row.chain') }));
      g.append(el('span', { class: 'seq-end', style: { gridRow: '5' } }));
      g.append(el('span', { class: 'seq-end', style: { gridRow: '5', gridColumn: String(cols + 3) } }));
      // extrémités de la chaîne : N juste avant le 1er acide aminé, C juste après le dernier (marques posées au bord
      // de ces cases, pas aux bouts des brins ni sur la case « stop »)
      const aas = shownCodons.filter((c) => !c.stop);
      const firstAa = aas[0], lastAa = aas[aas.length - 1];
      for (const c of shownCodons) {
        if (c.pos < from || c.pos >= to) continue;
        const a3 = c.stop ? null : aminoAcid(c.aa);
        const ends = `${c === firstAa ? ' end-n' : ''}${c === lastAa ? ' end-c' : ''}`;
        g.append(c.stop
          ? el('span', { class: 'sm-aa sm-aa-stop', style: { gridRow: '5', gridColumn: `${c.pos - from + 3} / span 3` }, title: t('tools.code.stopNote'), text: t('tools.seq.stopShort') })
          : el('span', { class: `sm-aa cls-${a3.class}${ends}`, style: { gridRow: '5', gridColumn: `${c.pos - from + 3} / span 3` }, title: t(a3.nameKey) }, threeWithSign(a3, 'sm-three')));
      }
      // cadre : nucléotides lus à cette étape (brin matrice et ARN pendant la transcription ; ARN et chaîne ensuite)
      if (s.reading) {
        const r0 = Math.max(from, s.reading.from), r1 = Math.min(to, s.reading.to);
        if (r1 > r0) {
          const rows = s.step.kind === 'transcribe' ? '3 / 5' : s.step.kind === 'scan' ? '4 / 5' : '4 / 6';
          g.append(el('span', { class: 'seq-cursor sm-cursor', style: { gridColumn: `${r0 - from + 3} / span ${r1 - r0}`, gridRow: rows } }));
        }
      }
      return g;
    });
    strands.replaceChildren(...blocks);
    // équivalent textuel (lecteurs d'écran)
    srStrands.replaceChildren(
      el('p', { text: `${t('tools.seq.rowLong.coding')} : ${a.coding}` }),
      ...(s.template ? [el('p', { text: `${t('tools.seq.rowLong.template')} : ${a.template}` })] : []),
      ...(s.rna ? [el('p', { text: `${t('tools.seq.rowLong.mrna')} : ${a.mrna.slice(0, s.rna)}` })] : []),
    );
    requestAnimationFrame(follow);
  }

  // Un seul niveau de défilement (le mode) : le bloc qui contient le cadre de lecture, entier, juste sous la partie
  // collante (contrôles et message) ; étapes sans cadre : le haut des brins. Rien ne bouge s'il est déjà visible.
  function follow() {
    if (!open || player.hidden) return;
    const cur = strands.querySelector('.sm-cursor');
    const target = cur ? cur.parentElement : strands;
    // haut du bloc qui contient le cadre (sinon haut de la zone des brins) juste sous la partie collante (I-2) ; le
    // défilement ne change donc qu'au passage d'un bloc au suivant
    // (la partie collante ne colle qu'une fois le panneau défilé : sa position change avec le défilement, d'où
    // quelques passes)
    for (let i = 0; i < 3; i++) {
      const d = target.getBoundingClientRect().top - (sticky.getBoundingClientRect().bottom + 6);
      if (Math.abs(d) <= 1) break;
      const before = panel.scrollTop;
      panel.scrollTop += d;
      if (panel.scrollTop === before) break; // bout du panneau atteint
    }
  }

  function renderChain(a, s) {
    const aas = a.codons.slice(0, s.chain).map((c) => aminoAcid(c.aa));
    if (!s.start || !aas.length) {
      chain.replaceChildren(el('span', { class: 'sm-chain-empty', text: t(a.start < 0 && s.step.kind !== 'coding' && s.step.kind !== 'template' && s.step.kind !== 'transcribe' ? 'tools.seq.chainNone' : 'tools.seq.chainEmpty') }));
      return;
    }
    const items = [el('span', { class: 'sm-term', text: 'N' })];
    aas.forEach((x) => items.push(el('span', { class: `sm-res cls-${x.class}`, title: t(x.nameKey) }, threeWithSign(x, 'sm-three'))));
    items.push(el('span', { class: 'sm-term', text: 'C' }));
    if (s.released) items.push(el('span', { class: 'sm-released', text: t('tools.seq.released', { n: formatNumber(aas.length) }) }));
    chain.replaceChildren(...items);
  }

  new ResizeObserver(() => { if (analysis && open && columnsPerLine() !== layoutW) render(); }).observe(strands);
  mq.addEventListener('change', () => { code.open = !mq.matches; });
  code.open = !mq.matches;

  // ── Ouverture et fermeture ──────────────────────────────────────────────────────────────────
  function show(opener = document.activeElement) {
    if (open) return;
    open = true;
    onOpen();
    code.open = !mq.matches;
    openModal(panel, { initial: !analysis ? input : bNext.disabled ? bFirst : bNext, opener, onClose: () => { stop(); open = false; onClose(); } });
    if (analysis) requestAnimationFrame(render);
  }
  function close() { if (open) closeModal(panel); }

  texts();
  table.setCurrent(null, 'sequenceIdle');
  return { show, close, get isOpen() { return open; }, render: texts, _state: () => (analysis ? stateAt(analysis, steps, k) : null) };
}

