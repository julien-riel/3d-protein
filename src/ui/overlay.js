// Calque 2D au-dessus de la scène : étiquettes ancrées en 3D, barre d'échelle et mention de temps
// (DIRECTION-ARTISTIQUE §7.5 ; SCIENCE.md §5.2 et §5.3). Rendu en DOM : jamais flouté ni dans le bloom.
//
// API côté chapitre (ctx.overlay), à appeler dans update(t) à chaque image où l'on veut l'élément :
//   label(position, text, { kind, color, alpha, dx, dy, expect })
//       position : point monde (Vector3 ou [x, y, z]) ; text : texte déjà traduit (t()).
//       kind : 'name' (nom d'un acteur, pastille ; au plus 3 à la fois, §7.5), 'end' (5′ / 3′ d'un brin,
//       petite marque bordée de la couleur du brin), 'base' (lettre d'une base, colorée), 'tag' (repère court :
//       boîte TATA, +1) ; color : hex (bordure ou lettre) ; alpha : 0..1 (fondu) ;
//       dx, dy : décalage écran en px (une ligne de rappel relie alors l'étiquette à son point).
//       expect : rôle (palette) de l'objet désigné, contrôlé par debug.labelRays() (outil de vérification).
//       away : point (Vector3) ; l'étiquette se place à |dx, dy| px de son ancre, à l'opposé de ce point dans l'image.
//       clear : points monde (Vector3[]) du sujet ; la pastille est sortie de leur boîte écran (+ 10 px), du côté
//         `side` : jamais posée sur le sujet, et jamais de bascule d'un côté à l'autre.
//       side : 'left' | 'right' | 'top' | 'bottom', côté de la boîte `clear` (par défaut : celui de dx, dy) ; fixe.
//   labelAmong(points, text, { scale, offset, prefer, maxDepth, weights, blend, order, near, … })
//       étiquette ancrée sur celui des points candidats (× scale + offset → monde) qui tombe le plus près de `prefer` (NDC) dans l'image réelle, hors
//       interface : pour nommer une fibre, une perle… quel que soit le cadrage (écran étroit, caméra libre) ;
//       weights : poids (0..1) par point, fonction continue du temps (un point qui cesse de convenir s'efface au
//       lieu de sortir d'un coup de la liste ; pas de saut d'ancre) ; blend : l'ancre glisse d'un candidat à l'autre
//       (barycentre) au lieu de s'effacer entre deux, pour des points voisins sur une molécule (ARN) ou un objet
//       plein ; order (avec blend) : le premier point de la liste qui convient (prefer ignoré), points voisins
//       consécutifs le long d'une molécule ; near : distances (px) en deçà desquelles les candidats se fondent
//       (par défaut 30–90, en fondu 40–90)
//   scale(nmPerUnit)   barre d'échelle à la profondeur du point net (nm par unité de scène)
//   note(text)         mention courte à côté de la barre (facteur de temps, « ralenti ×N »)
//   sequence({ rows, cursor, mark, split })  bandeau de séquence dans le panneau du chapitre (§7.4, version compacte) :
//       rows = [{ label, five, three, color, letters: ['A', 'T', …], plain, colors }] (lettres alignées colonne à colonne ;
//       plain : lettres d'acides aminés, sans couleur de base ; colors : teinte hex par lettre (contraste AA gardé) ;
//       unpaired : colonnes (booléens) d'une base non appariée (anticodon d'un ARNt rejeté) : lettre atténuée, soulignée
//       de la couleur d'erreur de l'interface ;
//       couleurs des bases, ' ' : case vide, 'N' : base inconnue), cursor : colonne encadrée (cursorSpan colonnes,
//       1 par défaut : un codon = 3), mark : colonne du +1,
//       split : { col, left, right } limite entre deux segments (trait avant la colonne col, noms de part et d'autre)
//       scroll : défilement fractionnaire (0..1 colonne, vers la gauche) des lettres et du +1 ; la première colonne
//         s'efface et la dernière (colonne de réserve) apparaît à mesure ; cadre et repères `sites` restent fixes
//       sites : [{ col, span, text }] repères fixes sur la ligne du haut (sites E, P, A du ribosome)
//       fills : [{ row, col, span, text, alert }] mention dans une rangée, sur span colonnes (protéine au site A : « eRF1 ») ;
//         alert : couleur d'erreur de l'interface, texte calé à gauche (« ✗ non apparié »)
//       codon : { codon: 'GCC', site: 'A' | 'P' } codon lu à cet instant (encadré), repris par la table du code
//         génétique ; absent quand aucun codon n'est lu (balayage, hors traduction)
// L'application appelle begin() avant la mise à jour des chapitres, puis render() à chaque image (les
// étiquettes suivent la caméra, guidée ou libre). Le chapitre sortant d'un raccord n'écrit que des étiquettes,
// en fondu (outgoing, setOutgoingFade : 0,4 s), sans bandeau de séquence (il est dans le panneau, déjà celui de
// l'entrant), ni note ni barre d'échelle.
import * as THREE from 'three';
import { formatNumber } from '../i18n/index.js';
import { style } from '../style/index.js';

const BASE_HEX = { A: 'baseA', T: 'baseT', G: 'baseG', C: 'baseC', U: 'baseU', I: 'baseI' };

const SVG = 'http://www.w3.org/2000/svg';
// rapport de contraste WCAG entre deux couleurs hex
const relLum = (hex) => {
  const v = parseInt(hex.slice(1), 16), c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrastRatio = (a, b) => { const x = relLum(a), y = relLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const _v = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _w = new THREE.Vector3();
const _zero = new THREE.Vector3();

export function createOverlay(root, { sequenceEl = null, panelEl = null } = {}) {
  const layer = document.createElement('div');
  layer.className = 'overlay';
  layer.setAttribute('aria-hidden', 'true');
  const lines = document.createElementNS(SVG, 'svg');
  lines.setAttribute('class', 'overlay-lines');
  layer.append(lines);
  const scaleEl = document.createElement('div');
  scaleEl.className = 'scalebar panel';
  scaleEl.hidden = true;
  const bar = document.createElement('i');
  const scaleText = document.createElement('span');
  const noteEl = document.createElement('span');
  noteEl.className = 'scalebar-note';
  scaleEl.append(noteEl, bar, scaleText);
  root.append(layer, scaleEl);

  const items = []; // { p: Vector3, text, kind, color, alpha, dx, dy }
  let count = 0;
  let nmPerUnit = null;
  let note = null;
  let seq = null, seqKey = '', seqAlpha = 1, outK = 0;
  const spans = [];
  const leaders = [];
  const placed = []; // étiquettes posées à cette image (doublons de raccord)

  const api = {
    label(position, text, { kind = 'name', color = null, alpha = 1, dx = 0, dy = 0, expect = null, away = null, clear = null, side = null } = {}) {
      if (!(alpha > 0.01) || !text) return;
      const it = items[count] ??= { p: new THREE.Vector3(), q: new THREE.Vector3() };
      if (Array.isArray(position)) it.p.set(position[0], position[1], position[2]); else it.p.copy(position);
      if (away) it.q.copy(away);
      Object.assign(it, { text, kind, color, alpha: Math.min(1, alpha), dx, dy, among: null, expect, away: !!away, clear, side });
      count++;
    },
    /** Étiquette posée sur celui des `points` (Vector3, × scale + offset) qui tombe le plus près de `prefer` (NDC)
     *  dans l'image réelle, hors interface et à moins de `maxDepth` de la caméra ; rien si aucun ne convient. */
    labelAmong(points, text, { scale = 1, offset = null, prefer = [0.3, 0.2], maxDepth = 30, weights = null, blend = false, order = false, near = null, ...o } = {}) {
      if (!points?.length) return;
      const before = count;
      api.label(_zero, text, o);
      if (count > before) Object.assign(items[count - 1], { among: points, amScale: scale, amOffset: offset, prefer, maxDepth, amWeights: weights, amBlend: blend, amOrder: order, amNear: near });
    },
    /** Voile courant (0..1) : l'opacité des étiquettes est multipliée par 1 − voile. */
    veil: 0,
    scale(v) { nmPerUnit = v > 0 ? v : null; },
    note(text) { note = text || null; },
    sequence(o) { seq = o ?? null; seqAlpha = 1; },
  };

  /** Vue du chapitre sortant d'un raccord : ses étiquettes s'effacent (opacité × outK). */
  const fadeOpts = (o) => ({ ...o, alpha: (o?.alpha ?? 1) * outK });
  const outgoing = {
    label(p, text, o) { if (outK > 0) api.label(p, text, fadeOpts(o)); },
    labelAmong(pts, text, o) { if (outK > 0) api.labelAmong(pts, text, fadeOpts(o)); },
    scale() {}, note() {},
    // (pas de bandeau : il est dans le panneau du chapitre, qui est déjà celui de l'entrant)
    sequence() {},
  };
  function setOutgoingFade(k) { outK = Math.max(0, Math.min(1, k)); }

  /** Vue inerte (chapitre sortant d'un raccord) : n'écrit rien. */
  const inert = { label() {}, labelAmong() {}, scale() {}, note() {}, sequence() {} };

  function begin() { count = 0; nmPerUnit = null; note = null; seq = null; seqAlpha = 1; }

  // Bandeau de séquence : reconstruit seulement quand son contenu change
  function renderSequence() {
    if (!sequenceEl) return;
    const op = seq && seqAlpha < 1 ? seqAlpha.toFixed(3) : '';
    if (sequenceEl.style.opacity !== op) sequenceEl.style.opacity = op;
    // défilement fractionnaire : variable CSS seule, sans reconstruire le bandeau
    const off = seq?.scroll ? String(+seq.scroll.toFixed(3)) : '';
    if (sequenceEl.style.getPropertyValue('--off') !== off) { if (off) sequenceEl.style.setProperty('--off', off); else sequenceEl.style.removeProperty('--off'); }
    const key = seq ? JSON.stringify({ ...seq, scroll: seq.scroll != null }) : '';
    if (key === seqKey) return;
    seqKey = key;
    sequenceEl.hidden = !seq;
    if (!seq) { sequenceEl.replaceChildren(); return; }
    const pal = style.palette;
    const n = Math.max(...seq.rows.map((r) => r.letters.length));
    sequenceEl.style.setProperty('--cols', String(n));
    const out = [];
    const scroll = seq.scroll != null;
    const edge = (c) => (!scroll ? '' : c === 0 ? ' seq-scroll seq-first' : c === n - 1 ? ' seq-scroll seq-last' : ' seq-scroll');
    for (const st of seq.sites ?? []) {
      const e = document.createElement('span');
      e.className = 'seq-site';
      e.style.gridColumn = `${st.col + 3} / span ${st.span ?? 1}`;
      e.textContent = st.text;
      out.push(e);
    }
    for (const f of seq.fills ?? []) {
      const e = document.createElement('span');
      e.className = `seq-fill${f.alert ? ' seq-alert' : ''}`;
      e.style.gridRow = String(f.row + 2);
      e.style.gridColumn = `${f.col + 3} / span ${f.span ?? 1}`;
      e.textContent = f.text;
      out.push(e);
    }
    if (seq.mark >= 0) {
      const m = document.createElement('span');
      m.className = `seq-mark${edge(seq.mark)}`;
      m.style.gridColumn = String(seq.mark + 3);
      m.textContent = '+1';
      out.push(m);
    }
    // limite entre deux segments (exon | intron) : trait vertical avant la colonne `col`, noms de part et d'autre
    if (seq.split && seq.split.col > 0 && seq.split.col < n) {
      const c = seq.split.col + 3;
      const bar = document.createElement('span');
      bar.className = 'seq-split';
      bar.style.gridColumn = String(c);
      bar.style.gridRow = `2 / ${seq.rows.length + 2}`;
      // noms des segments sur la ligne du haut ; à gauche, ils peuvent déborder sur les colonnes des noms et des
      // extrémités (vides sur cette ligne) : jamais tronqués sur écran étroit
      const left = document.createElement('span');
      left.className = 'seq-split-label left';
      left.style.gridColumn = `${Math.max(1, c - 8)} / ${c}`;
      left.textContent = seq.split.left;
      const right = document.createElement('span');
      right.className = 'seq-split-label right';
      right.style.gridColumn = `${c} / ${Math.min(n + 4, c + 8)}`;
      right.textContent = seq.split.right;
      out.push(bar, left, right);
    }
    seq.rows.forEach((r, ri) => {
      const row = ri + 2;
      const lab = document.createElement('span');
      lab.className = 'seq-label';
      lab.style.gridRow = String(row);
      lab.style.borderColor = r.color ?? '';
      lab.textContent = r.label;
      const five = document.createElement('span');
      five.className = 'seq-end';
      five.style.gridRow = String(row);
      five.textContent = r.five ?? '';
      out.push(lab, five);
      r.letters.forEach((ch, c) => {
        const e = document.createElement('span');
        e.className = `seq-base${c >= seq.cursor && c < seq.cursor + (seq.cursorSpan ?? 1) ? ' cur' : ''}${edge(c)}`;
        e.style.gridRow = String(row);
        e.style.gridColumn = String(c + 3);
        // plain : lettres d'acides aminés (code à une lettre), jamais colorées comme des bases (A, C, G, U…)
        const role = r.plain ? null : BASE_HEX[ch];
        e.textContent = ch === 'N' && !r.plain ? '·' : ch;
        if (role) e.style.color = pal[role];
        // colors : teinte par lettre (lentille des segments) ; sous le contraste AA (4,5:1) sur le fond du bandeau,
        // lettre en couleur de texte soulignée de la teinte
        const tint = r.colors?.[c];
        if (tint && ch !== ' ') {
          if (contrastRatio(tint, style.ui.sequenceBand) >= 4.5) e.style.color = tint;
          else e.style.boxShadow = `inset 0 -3px 0 ${tint}`;
        }
        if (ch === 'I' && !r.plain) e.classList.add('seq-base-large'); // teinte sombre : grand texte gras (contraste AA ≥ 3:1)
        if (r.unpaired?.[c] && ch !== ' ') e.classList.add('seq-unpaired');
        out.push(e);
      });
      const three = document.createElement('span');
      three.className = 'seq-end';
      three.style.gridRow = String(row);
      three.style.gridColumn = String(n + 3);
      three.textContent = r.three ?? '';
      out.push(three);
    });
    if (seq.cursor >= 0) {
      const f = document.createElement('span');
      f.className = 'seq-cursor';
      f.style.gridColumn = `${seq.cursor + 3} / span ${seq.cursorSpan ?? 1}`;
      f.style.gridRow = `2 / ${seq.rows.length + 2}`;
      out.push(f);
    }
    sequenceEl.replaceChildren(...out);
    fitSequence();
  }
  // bandeau plus large que sa place (nom de ligne long, écran étroit) : colonnes resserrées jusqu'à tenir, lettres
  // un peu plus petites si besoin ; jamais de défilement horizontal qui rogne lettres et noms (revue C6 J-13)
  function fitSequence() {
    if (!sequenceEl || sequenceEl.hidden) return;
    sequenceEl.style.removeProperty('--colw');
    sequenceEl.style.removeProperty('font-size');
    const over = sequenceEl.scrollWidth - sequenceEl.clientWidth;
    if (over <= 0) return;
    const n = +sequenceEl.style.getPropertyValue('--cols') || 1;
    const cs = getComputedStyle(sequenceEl);
    const colw = parseFloat(cs.getPropertyValue('--colw')) || 17.6;
    const w = Math.max(11, Math.floor((colw - over / n) * 10) / 10);
    sequenceEl.style.setProperty('--colw', `${w}px`);
    if (w < 14) sequenceEl.style.fontSize = '14px';
  }
  if (sequenceEl) addEventListener('resize', fitSequence);

  // choisit le point d'ancrage d'une étiquette « parmi » (écrit it.p) ; renvoie l'opacité de l'étiquette (0 : aucun
  // point ne convient). Fonction continue de la pose de caméra, donc du temps (revue D4 : sauts d'étiquettes) :
  //   - score d'un candidat : sa distance (px) à `prefer` ; au-delà des limites (bords, interface, profondeur), sur
  //     une bande de AMONG_GHOST px, le point, qui ne convient plus (poids nul, en fondu sur les AMONG_EDGE px qui
  //     précèdent la limite), garde sa place dans le classement, majorée progressivement : le suivant n'entre
  //     qu'une fois l'étiquette effacée ;
  //   - ancre : moyenne des voisins du meilleur à l'écran, pondérée par leur score (poids 1 au meilleur, 0 à
  //     AMONG_TIE de plus) : d'un point au voisin, l'ancre glisse le long de la molécule ;
  //   - opacité : nulle quand un candidat éloigné à l'écran est en balance avec le meilleur (passage d'un bout de la
  //     molécule à l'autre : fondu sortant puis entrant, au lieu d'un saut), et à la limite où le meilleur cesse de
  //     convenir (un point qui sort cède sa place en fondu, le suivant entre en fondu).
  const AMONG_TIE = 30, AMONG_EDGE = 24, AMONG_PENALTY = 400, AMONG_GHOST = 60, AMONG_NEAR = [30, 90], AMONG_FAR_TIE = 40, AMONG_CHAIN_TIE = 60, AMONG_SPREAD = [40, 90];
  const amW = [], amS = [], amE = [], amX = [], amY = [], amJ = [], amR = [];
  function pickAmong(it, camera, zones, W, H) {
    // candidats hors de la bande de fondu des bords (32 px) : un autre point de la molécule plutôt qu'une étiquette
    // qui s'efface
    const mx = Math.min(0.85, 1 - (2 * (EDGE_PX + EDGE_FADE)) / W), my = Math.min(0.8, 1 - (2 * (EDGE_PX + EDGE_FADE)) / H);
    const dPx = AMONG_EDGE / (0.05 * it.maxDepth); // profondeur → px équivalents (fondu sur 5 % de maxDepth)
    let n = 0, s1 = Infinity;
    for (let j = 0; j < it.among.length; j++) {
      const q = it.among[j], wj = it.amWeights ? Math.max(0, Math.min(1, it.amWeights[j] ?? 1)) : 1;
      _w.copy(q).multiplyScalar(it.amScale);
      if (it.amOffset) _w.add(it.amOffset);
      const depth = _v.copy(_w).sub(camera.position).dot(_fwd);
      if (depth <= 0.3) continue;
      _v.copy(_w).project(camera);
      // marge (px) jusqu'à la limite où le point cesse de convenir (négative au-delà) : bords, zones, profondeur
      let m = Math.min((mx - Math.abs(_v.x)) * W / 2, (my - Math.abs(_v.y)) * H / 2, (Math.min(depth - 0.3, it.maxDepth - depth)) * dPx);
      for (const z of zones) {
        const ex = Math.max(z[0] - _v.x, 0, _v.x - z[2]) * W / 2, ey = Math.max(z[1] - _v.y, 0, _v.y - z[3]) * H / 2;
        // (dedans : distance au bord le plus proche, négative)
        m = Math.min(m, ex > 0 || ey > 0 ? Math.hypot(ex, ey) : -Math.min((_v.x - z[0]) * W / 2, (z[2] - _v.x) * W / 2, (_v.y - z[1]) * H / 2, (z[3] - _v.y) * H / 2));
      }
      if (m <= -AMONG_GHOST) continue;
      const e = THREE.MathUtils.smoothstep(m, 0, AMONG_EDGE) * wj;
      const s = Math.hypot(_v.x - it.prefer[0], _v.y - it.prefer[1]) * H / 2 + AMONG_PENALTY * THREE.MathUtils.smoothstep(-m, 0, AMONG_GHOST) + AMONG_PENALTY * (1 - wj);
      (amW[n] ??= new THREE.Vector3()).copy(_w);
      amS[n] = s; amE[n] = e; amX[n] = (_v.x + 1) / 2 * W; amY[n] = (1 - _v.y) / 2 * H; amJ[n] = j;
      if (s < s1) s1 = s;
      n++;
    }
    if (!n) return 0;
    if (api.debugAmong) it.amDbg = Array.from({ length: n }, (_, i) => [amJ[i], Math.round(amX[i]), Math.round(amY[i]), Math.round(amS[i] - s1), +amE[i].toFixed(2)]);
    if (it.amBlend) return pickBlend(it, n, s1, camera, W, H);
    let ib = 0;
    for (let i = 1; i < n; i++) if (amS[i] < amS[ib]) ib = i;
    // voisins du meilleur à l'écran (moins de AMONG_NEAR[0] px) : l'ancre glisse de l'un à l'autre ; candidats
    // éloignés (au-delà de AMONG_NEAR[1] px) en balance avec lui : l'étiquette s'efface (opacité nulle à égalité)
    let sw = 0, kEdge = 0, kFar = 1;
    it.p.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const tie = 1 - THREE.MathUtils.smoothstep(amS[i] - s1, 0, AMONG_TIE);
      const near = it.amNear ?? AMONG_NEAR, far = THREE.MathUtils.smoothstep(Math.hypot(amX[i] - amX[ib], amY[i] - amY[ib]), near[0], near[1]);
      // (fondu plus large que le glissement : la bascule reste invisible quand la molécule bouge vite)
      kFar = Math.min(kFar, 1 - (1 - THREE.MathUtils.smoothstep(amS[i] - s1, 0, AMONG_FAR_TIE)) * far);
      const r = amE[i] * tie * (1 - far);
      if (!(r > 0)) continue;
      sw += r; kEdge = Math.max(kEdge, r);
      it.p.addScaledVector(amW[i], r);
    }
    if (!(sw > 0)) return 0;
    it.p.multiplyScalar(1 / sw);
    return kEdge * kFar;
  }
  // fondu (blend) : ancre = barycentre des candidats en balance (sur la corde de deux voisins d'un ARN, dans le
  // volume d'un objet plein ; continue) ; s'ils sont loin de l'ancre à l'écran (dispersion pondérée, px, au-delà de
  // `near`), l'étiquette s'efface pendant que l'ancre glisse de l'un à l'autre (déplacement visible borné)
  function pickBlend(it, n, s1, camera, W, H) {
    let sw = 0, kEdge = 0, rest = 1;
    it.p.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      // (order : le premier point de la liste qui convient, en fondu sur le suivant quand il cesse de convenir)
      const w = (amR[i] = it.amOrder ? amE[i] * rest : amE[i] * (1 - THREE.MathUtils.smoothstep(amS[i] - s1, 0, AMONG_CHAIN_TIE)));
      rest *= 1 - amE[i];
      if (!(w > 0)) continue;
      sw += w; kEdge = Math.max(kEdge, w);
      it.p.addScaledVector(amW[i], w);
    }
    if (!(sw > 0)) return 0;
    if (it.amOrder) kEdge = sw;
    it.p.multiplyScalar(1 / sw);
    _v.copy(it.p).project(camera);
    const ax = (_v.x + 1) / 2 * W, ay = (1 - _v.y) / 2 * H;
    let spread = 0;
    for (let i = 0; i < n; i++) if (amR[i] > 0) spread += (amR[i] * Math.hypot(amX[i] - ax, amY[i] - ay)) / sw;
    const lim = it.amNear ?? AMONG_SPREAD;
    return kEdge * (1 - THREE.MathUtils.smoothstep(spread, lim[0], lim[1]));
  }
  const EDGE_PX = 24; // distance minimale (px) d'une ancre au bord de l'image
  const EDGE_FADE = 8; // largeur (px) du fondu, au-delà de EDGE_PX
  const PILL_GAP = 12; // + 4 px de marge des demi-tailles : pastille à ≥ 16 px des bords de l'image
  const inZones = (x, y, zones) => zones.some((z) => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]);
  // pastille (centre x, y ; demi-tailles hw, hh, marge de 4 px comprise) : 8 px au moins d'une zone (NDC → px)
  const ZONE_GAP = 4;
  // profondeur (px) d'entrée d'une pastille dans les zones (marge comprise) ou dans les pastilles déjà posées : la
  // plus petite des deux pénétrations (horizontale, verticale), 0 si elle n'y entre pas
  function zoneDepth(x, y, hw, hh, zones, W, H) {
    let d = 0;
    for (const z of zones) {
      const zl = (z[0] + 1) / 2 * W, zr = (z[2] + 1) / 2 * W, zt = (1 - z[3]) / 2 * H, zb = (1 - z[1]) / 2 * H;
      const ox = Math.min(x + hw + ZONE_GAP - zl, zr - (x - hw - ZONE_GAP)), oy = Math.min(y + hh + ZONE_GAP - zt, zb - (y - hh - ZONE_GAP));
      d = Math.max(d, Math.min(ox, oy, 2 * (hw + ZONE_GAP), 2 * (hh + ZONE_GAP)));
    }
    return d;
  }
  const placedDepth = (x, y, hw, hh) => placed.reduce((d, q) => Math.max(d, Math.min(hw + q.hw - Math.abs(x - q.x), hh + q.hh - Math.abs(y - q.y))), 0);
  const OVERLAP_FADE = 24;
  // part (0..1) d'une poussée selon l'entrée de la pastille dans l'autre sens (px) : continue, pleine à 20 px
  const soft = (o) => THREE.MathUtils.smoothstep(o, 0, 20);

  /**
   * Place les éléments pour la caméra courante.
   * @param {THREE.PerspectiveCamera} camera
   * @param {THREE.Vector3} focus     point net (profondeur de la barre d'échelle)
   * @param {number[][]} zones        zones d'interface en NDC (étiquettes masquées dessous)
   */
  function render(camera, focus, uiZones = []) {
    const W = layer.clientWidth || window.innerWidth, H = layer.clientHeight || window.innerHeight;
    camera.updateMatrixWorld();
    camera.getWorldDirection(_fwd);
    // barre d'échelle : longueur ronde (1, 2, 5 × 10ⁿ) de 60 à 150 px à la profondeur du point net
    scaleEl.hidden = !nmPerUnit && !note;
    bar.hidden = scaleText.hidden = !nmPerUnit;
    if (nmPerUnit) {
      const d = Math.max(1e-3, _v.copy(focus).sub(camera.position).dot(_fwd));
      const pxPerUnit = H / (2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
      const pxPerNm = pxPerUnit / nmPerUnit;
      let v = 10 ** Math.floor(Math.log10(90 / pxPerNm));
      for (const k of [1, 2, 5, 10]) if (k * v * pxPerNm >= 60) { v *= k; break; }
      const um = v >= 1000;
      bar.style.width = `${Math.round(v * pxPerNm)}px`;
      const txt = `${formatNumber(um ? v / 1000 : v)} ${um ? 'µm' : 'nm'}`;
      if (scaleText.textContent !== txt) scaleText.textContent = txt;
    }
    noteEl.hidden = !note;
    if (note && noteEl.textContent !== note) noteEl.textContent = note;
    // le panneau de texte, mesuré à chaque image (sa hauteur suit le texte de l'étape), s'ajoute aux zones ;
    // l'encadré de la barre d'échelle, aux zones dont les étiquettes sont écartées (jamais dessous)
    const lr = layer.getBoundingClientRect();
    const toNdc = (r) => [((r.left - lr.left) / W) * 2 - 1, 1 - ((r.bottom - lr.top) / H) * 2, ((r.right - lr.left) / W) * 2 - 1, 1 - ((r.top - lr.top) / H) * 2];
    const zones = panelEl && !panelEl.hidden ? [...uiZones, toNdc(panelEl.getBoundingClientRect())] : uiZones;
    const pushZones = scaleEl.hidden ? zones : [...zones, toNdc(scaleEl.getBoundingClientRect())];
    let used = 0, usedLines = 0;
    placed.length = 0;
    for (let i = 0; i < count; i++) {
      const it = items[i];
      let amK = 1;
      if (it.among) { amK = pickAmong(it, camera, zones, W, H); if (!(amK > 0.01)) continue; }
      if (_v.copy(it.p).sub(camera.position).dot(_fwd) <= 0.05) continue; // derrière la caméra
      _v.copy(it.p).project(camera);
      if (Math.abs(_v.x) > 1.02 || Math.abs(_v.y) > 1.02) continue;
      const ax = (_v.x + 1) / 2 * W, ay = (1 - _v.y) / 2 * H;
      // ancre au bord de l'image : retirée à moins de 24 px d'un bord, en fondu de 32 à 24 px (l'objet sort du champ)
      const edge = Math.min(ax, W - ax, ay, H - ay);
      if (edge < EDGE_PX) continue;
      // (sous le voile d'une coupe, les étiquettes s'effacent avec l'image : × (1 − voile))
      let alpha = it.alpha * amK * Math.min(1, (edge - EDGE_PX) / EDGE_FADE) * (1 - api.veil);
      // même étiquette au même point (raccord sans voile : sortant qui s'efface, entrant) : une seule, la plus opaque
      const twin = placed.find((q) => q.text === it.text && Math.abs(q.ax - ax) < 6 && Math.abs(q.ay - ay) < 6);
      if (twin) {
        if (alpha > twin.alpha) { twin.alpha = alpha; twin.el.style.opacity = alpha.toFixed(3); if (twin.ln) twin.ln.style.opacity = alpha.toFixed(3); }
        continue;
      }
      let x = ax + it.dx, y = ay + it.dy;
      if (it.away) {
        // décalage de longueur |dx, dy| à l'opposé du point `away` dans l'image (deux brins voisins : chacun son côté)
        _w.copy(it.q).project(camera);
        const ux = ax - (_w.x + 1) / 2 * W, uy = ay - (1 - _w.y) / 2 * H, ul = Math.hypot(ux, uy), L = Math.hypot(it.dx, it.dy);
        if (ul > 1e-3) { x = ax + (ux / ul) * L; y = ay + (uy / ul) * L; }
      }
      // boîte écran du sujet (clear) : la pastille en sort, toujours du même côté (`side`, sinon celui du décalage
      // dx, dy) : position continue, sans bascule d'un côté à l'autre d'une image à la suivante (revue C6 passe 4)
      if (it.clear?.length) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const q of it.clear) {
          _w.copy(q).project(camera);
          const qx = (_w.x + 1) / 2 * W, qy = (1 - _w.y) / 2 * H;
          x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y0 = Math.min(y0, qy); y1 = Math.max(y1, qy);
        }
        const tw = it.text.length * 7.2 / 2 + 28, th = 32; // demi-taille estimée de la pastille (+ ≈ 1 diamètre de perle)
        const side = it.side ?? (Math.abs(it.dx) >= Math.abs(it.dy) ? (it.dx >= 0 ? 'right' : 'left') : (it.dy >= 0 ? 'bottom' : 'top'));
        if (side === 'right') x = Math.max(x, x1 + tw);
        else if (side === 'left') x = Math.min(x, x0 - tw);
        else if (side === 'bottom') y = Math.max(y, y1 + th);
        else y = Math.min(y, y0 - th);
      }
      // ancre sous l'interface (colonne de texte, barre de lecture) : pas d'étiquette ; une pastille qui y tomberait
      // est poussée ou retournée plus bas (sinon retirée)
      if (inZones(_v.x, _v.y, zones)) continue;
      const el = spans[used] ??= layer.appendChild(document.createElement('span'));
      used++;
      el.hidden = false;
      const cls = `ov-label ov-${it.kind}`;
      if (el.className !== cls) el.className = cls;
      // largeur relue seulement quand le texte change : l'étiquette reste entière dans l'image (écran étroit)
      if (el.textContent !== it.text || el._cls !== cls) { el.textContent = it.text; el._cls = cls; el._w = el.offsetWidth; el._h = el.offsetHeight; }
      const hw = el._w / 2 + 4, hh0 = el._h / 2 + 4;
      // pastille entière à ≥ 16 px des bords de l'image (4 px de marge comprise dans hw, hh)
      if (hw * 2 + 2 * PILL_GAP < W) x = Math.min(W - hw - PILL_GAP, Math.max(hw + PILL_GAP, x));
      // jamais à cheval sur l'interface : poussée hors de la zone, d'un côté fixe par zone (zone haute et étroite,
      // la colonne : vers le centre de l'image en x ; zone large, barres et bandeaux : vers le centre en y), d'autant
      // plus que la pastille y entre de l'autre sens (sur 20 px) : position continue, sans saut (revue C6 passe 4)
      for (const z of pushZones) {
        const zl = (z[0] + 1) / 2 * W, zr = (z[2] + 1) / 2 * W, zt = (1 - z[3]) / 2 * H, zb = (1 - z[1]) / 2 * H;
        const ox = Math.min(x + hw + ZONE_GAP - zl, zr - (x - hw - ZONE_GAP)), oy = Math.min(y + hh0 + ZONE_GAP - zt, zb - (y - hh0 - ZONE_GAP));
        if (ox <= 0 || oy <= 0) continue;
        if (zr - zl > zb - zt) {
          const up = (zt + zb) / 2 > H / 2, k = soft(ox);
          y = up ? Math.min(y, y + (zt - hh0 - ZONE_GAP - y) * k) : Math.max(y, y + (zb + hh0 + ZONE_GAP - y) * k);
        } else {
          const right = (zl + zr) / 2 < W / 2, k = soft(oy);
          x = right ? Math.max(x, x + (zr + hw + ZONE_GAP - x) * k) : Math.min(x, x + (zl - hw - ZONE_GAP - x) * k);
        }
      }
      // jamais sur une autre étiquette : écartée verticalement (≥ 8 px entre pastilles), d'autant plus qu'elle la
      // chevauche en x (sur 20 px) : pas de saut quand deux pastilles se rejoignent
      const hh = el._h / 2 + 4, yNat = y;
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        for (const q of placed) {
          if (Math.abs(x - q.x) >= hw + q.hw || Math.abs(y - q.y) >= hh + q.hh) continue;
          // côté : celui de sa place avant écartement, en fondu sur ± 24 px autour de l'autre (positions qui se croisent :
          // passage continu, les deux pastilles se chevauchent un instant et s'estompent)
          const w = THREE.MathUtils.smoothstep(yNat - q.y, -24, 24), k = soft(hw + q.hw - Math.abs(x - q.x));
          const yt = Math.min(y, q.y - q.hh - hh) * (1 - w) + Math.max(y, q.y + q.hh + hh) * w;
          y += (yt - y) * k;
          moved = true;
        }
        if (!moved) break;
      }
      y = Math.min(H - hh - PILL_GAP, Math.max(hh + PILL_GAP, y));
      // jamais sous l'interface (en-tête, boutons, panneau, barre de lecture, barre d'échelle) ni sur une autre
      // pastille : celle qui y entre s'efface à mesure qu'elle y entre (fondu sur 24 px), sans changer de place
      // (l'ancien retournement de l'autre côté de l'ancre faisait sauter la pastille ; revue C6 passe 4)
      const depth = Math.max(zoneDepth(x, y, hw, hh, pushZones, W, H), placedDepth(x, y, hw, hh));
      if (depth > 0) alpha *= 1 - THREE.MathUtils.smoothstep(depth, 0, OVERLAP_FADE);
      if (alpha < 0.02) { el.hidden = true; used--; continue; }
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      el.style.opacity = alpha.toFixed(3);
      // point d'ancrage (px) et rôle attendu sous ce point : lus par l'outil de vérification des étiquettes
      el.dataset.ax = ax.toFixed(1); el.dataset.ay = ay.toFixed(1);
      el.dataset.leader = it.dx || it.dy ? '1' : '';
      if (it.expect) el.dataset.expect = it.expect; else delete el.dataset.expect;
      if (it.kind === 'base') { el.style.color = it.color ?? ''; el.style.borderColor = ''; } else { el.style.color = ''; el.style.borderColor = it.color ?? ''; }
      const rec = { text: it.text, ax, ay, alpha, el, ln: null, x, y, hw, hh, dy: it.dy };
      placed.push(rec);
      if (it.dx || it.dy) {
        const ln = rec.ln = leaders[usedLines] ??= lines.appendChild(document.createElementNS(SVG, 'line'));
        usedLines++;
        ln.setAttribute('x1', ax.toFixed(1)); ln.setAttribute('y1', ay.toFixed(1));
        ln.setAttribute('x2', x.toFixed(1)); ln.setAttribute('y2', y.toFixed(1));
        ln.style.opacity = alpha.toFixed(3);
        ln.style.display = '';
      }
    }
    for (let i = used; i < spans.length; i++) spans[i].hidden = true;
    for (let i = usedLines; i < leaders.length; i++) leaders[i].style.display = 'none';

    renderSequence();
  }

  return {
    api, inert, outgoing, setOutgoingFade, begin, render, get count() { return count; }, get items() { return items.slice(0, count); },
    /** Codon lu à cet instant (bandeau du chapitre courant), ou null. */
    get codon() { return seq?.codon ?? null; },
  };
}
