// Mode capture (vidéo) : activé par ?capture=1 (&format=wide|tall, &lang=fr|en). Interface de visite masquée ;
// restent la scène, les étiquettes 3D, le bandeau de séquence, la barre d'échelle et la mention de temps, placés
// dans les zones sûres du format. Pilotage image par image par window.__capture (tools/video/render.mjs) et
// incrustations de la vidéo (accroche, titres de chapitre, mots-clés, sous-titres, carton de fin) rendues ici,
// en HTML/CSS (ui.css, section « Mode capture »), comme fonction pure du temps de la vidéo.
import * as THREE from 'three';
import { t, getLang, setAliases } from '../i18n/index.js';
import { frenchTypography } from '../i18n/core.js';
import { el } from './dom.js';
import { DISULFIDES } from '../data/insulin.js';

// mise en évidence propre à la vidéo (pose.fx.hl) : résidus (préproinsuline) teintés « cystéine »
const HIGHLIGHT = { cys: [...new Set(DISULFIDES.flatMap((d) => d.prepro))] };
// estompage des voisines (pose.fx.iso) : part retirée par défaut
const ISO_AMOUNT = 0.85;
// mise en évidence : rayon relatif des résidus marqués (le site garde 1,45 pour les cystéines pontées)
const HL_SCALE = 2.1;
// mentions de temps sur une ligne courte (video.notes.*) à la place de celles du site
const NOTE_ALIASES = Object.fromEntries([
  ...['timeUnquantified', 'elongationPaused', 'ellipsis', 'acceleratedEnd', 'acceleratedSplicing', 'acceleratedTravel', 'ellipsisCodons']
    .map((k) => [`ui.chapter.${k}`, `video.notes.${k}`]),
  ...['conversion', 'maturation'].map((k) => [`chapters.finalMaturation.notes.${k}`, `video.notes.${k}`]),
]);
const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _off = new THREE.Vector3();

/** Paramètres du mode capture lus dans l'URL, ou null (mode absent : la page ne change en rien). */
export function readCaptureParams(search) {
  const q = new URLSearchParams(search);
  if (!q.has('capture') || q.get('capture') === '0') return null;
  return { format: q.get('format') === 'tall' ? 'tall' : 'wide' };
}

// Zones sûres (parts de la largeur ou de la hauteur) : marges de 5 % ; en 9:16, 15 % du haut et 25 % du bas
// réservés à l'interface des shorts ; bande des sous-titres au-dessus de la réserve du bas.
// scale : largeur réservée à l'encadré d'échelle (note de temps comprise), en haut à droite
const SAFE = {
  wide: { side: 0.05, top: 0.05, bottom: 0.05, subtitles: 0.13, scale: 0.46 },
  tall: { side: 0.05, top: 0.15, bottom: 0.25, subtitles: 0.12, scale: 0.64 },
};
const GAP = 12; // px entre deux éléments empilés
const BURN_GAP = 24;
// encadré d'échelle : hauteur réservée (px : la note et le trait, ui.css ; texte plus grand en 16:9)
const SCALE_H = { wide: 72, tall: 66 };
// bandeau de séquence : posé en bas, juste au-dessus de la bande des sous-titres (en 16:9 sans incrustation, celle des
// sous-titres de YouTube : bas du bandeau à 80 % de la hauteur ; revue M-9 : sur mobile, des sous-titres activés
// peuvent monter jusque-là, au risque de couvrir sa dernière rangée). Hauteur réservée (px) pour le plus haut
// (trois rangées et la ligne des sites E, P, A, ui.css), dans le mode de production du format : 16:9 sans sous-titres
// incrustés, 9:16 avec (bandeau compact). Le sujet est cadré au-dessus : le bandeau ne couvre pas l'action.
const SEQ_H = { wide: 142, tall: 96 };
const PROD_BURN = { wide: false, tall: true };

/**
 * Géométrie de la mise en page (px) pour un format et une taille d'image : bords sûrs, bande des sous-titres, bas
 * du bandeau de séquence, haut de l'encadré d'échelle, zone libre du sujet ; zones d'interface (NDC) pour le
 * cadrage et les étiquettes. Fonction pure du format et de la taille.
 */
export function captureGeometry(format, W, H, { burn = false } = {}) {
  const s = SAFE[format] ?? SAFE.wide;
  const left = Math.round(W * s.side), right = W - left;
  const top = Math.round(H * s.top), bottom = Math.round(H * (1 - s.bottom));
  const subTop = Math.round(bottom - H * s.subtitles);
  // bas du bandeau de séquence : au-dessus des sous-titres (incrustés : bandeau compact, jamais à moins de 24 px)
  const seqGap = (b) => (b ? BURN_GAP : GAP);
  const seqBottom = subTop - seqGap(burn);
  const scale = { left: Math.round(right - W * s.scale), right, top, bottom: top + (SCALE_H[format] ?? SCALE_H.wide) };
  // haut de la pile des incrustations du haut (mot-clé, titre posé en haut) : sous l'encadré d'échelle en 9:16
  const stackTop = format === 'tall' ? scale.bottom + GAP : top;
  // bande réservée au bandeau de séquence (mode de production du format), qu'il soit affiché ou non : le cadrage ne
  // dépend que du format (fonction pure de la mise en page, plans calculés une fois)
  const seqBand = { left, right, bottom: subTop - seqGap(PROD_BURN[format] ?? false) };
  seqBand.top = seqBand.bottom - (SEQ_H[format] ?? SEQ_H.wide);
  // zone libre du sujet : le cadre sûr au-dessus du bandeau de séquence (les étiquettes évitent le bandeau affiché :
  // zone du panneau, overlay.js)
  const free = { left, right, top, bottom: seqBand.top - GAP };
  const toNdc = (r) => [(r.left / W) * 2 - 1, 1 - (r.bottom / H) * 2, (r.right / W) * 2 - 1, 1 - (r.top / H) * 2];
  const zones = [
    { left: 0, right: W, top: 0, bottom: top },          // haut (marge, ou réserve des shorts)
    { left: 0, right: W, top: subTop, bottom: H },       // sous-titres et bas
    { left: 0, right: left, top: 0, bottom: H },         // bords
    { left: right, right: W, top: 0, bottom: H },
    scale,                                               // encadré d'échelle
  ].map(toNdc);
  return {
    format, W, H, left, right, top, bottom, subTop, subBottom: bottom, seqBottom, seqBand, scale, stackTop, free, zones,
    // zones de la caméra : celles de l'interface, plus la bande du bandeau (les plans n'y mettent pas d'acteur)
    cameraZones: [...zones, toNdc(seqBand)],
    framing: {
      x: ((free.left + free.right) / 2 / W) * 2 - 1,
      y: 1 - ((free.top + free.bottom) / 2 / H) * 2,
      rect: toNdc(free),
    },
  };
}

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

// bas libre des incrustations du bas : au-dessus des sous-titres, et du bandeau de séquence s'il est affiché
function lowBottom(g) {
  const seq = document.getElementById('chapter-sequence');
  const sr = seq && !seq.hidden ? seq.getBoundingClientRect() : null;
  return Math.min(g.subTop, sr && sr.height > 0 ? sr.top : Infinity) - GAP;
}

function placeTitle(node, pos, g, low) {
  const st = node.style;
  st.left = st.right = st.top = st.bottom = '';
  if (pos === 'top-left') { st.left = `${g.left}px`; st.top = `${g.stackTop}px`; }
  else if (pos === 'bottom-right') { st.right = `${g.W - g.right}px`; st.bottom = `${g.H - low}px`; }
  else { st.left = `${g.left}px`; st.bottom = `${g.H - low}px`; }
}

/**
 * Incrustations de la vidéo, posées sur la scène. Liste : [{ type, start, end, … }] (temps de la vidéo, s) :
 *   hook     carton d'accroche : text | key (titre), sub | subKey (ligne sous le titre)
 *   chapter  titre de chapitre : chapter (identifiant : numéro et lieu), text (titre ; sinon celui du chapitre) ;
 *            pos : 'bottom-left' (tiers inférieur, par défaut), 'top-left', 'bottom-right' (choisi par
 *            placeTitle : là où aucune étiquette 3D n'est dessous)
 *   keyword  mot-clé animé : text | key ; big (accroche, en très gros) ; pos 'low' (centré au-dessus des sous-titres,
 *            remonté de lift, part de l'image) ; x, y (parts de l'image, centre) ; small (repère discret) ; sinon en haut
 *            à gauche (16:9) ou centré
 *            sous l'encadré d'échelle (9:16), sous un titre posé en haut
 *   subtitle sous-titre : text
 *   end      carton de fin : repo (adresse du dépôt, facultative), url (visite interactive) ou invite (invitation
 *            à la visite interactive, sans adresse)
 *   thumb    texte d'une miniature : lines (2 ou 3 lignes), variant 'a' (dernière ligne en accent) | 'b' (jaune,
 *            première ligne en blanc) | 'w' (blanc) | 'y' (jaune) ; pos 'low' (9:16 : en bas, au-dessus de la réserve)
 *            (chapter : epilogue → « Épilogue » sans numéro ; end : side 'left' → colonne à gauche, le reste libre
 *            pour les éléments de fin de YouTube)
 *   black    passage au noir (fondu enchaîné par le noir autour d'une coupe)
 * fadeIn, fadeOut (s, 0,4 par défaut). Les textes passent par t() (clés) ; un texte libre (narration, montage)
 * reçoit la typographie de la langue.
 */
export function createVideoOverlays({ chapters, geometry }) {
  const layer = el('div', { class: 'vo-layer', 'aria-hidden': 'true' });
  document.body.append(layer);
  let items = [];
  const txt = (o, k = 'key', x = 'text') => (o[k] ? t(o[k], o.params) : o[x] ? (getLang() === 'fr' ? frenchTypography(String(o[x])) : String(o[x])) : '');

  function build(o) {
    if (o.type === 'hook') {
      return el('div', { class: 'vo-card vo-hook' },
        el('div', { class: 'vo-veil' }),
        el('div', { class: 'vo-card-inner' },
          el('h1', { class: 'vo-hook-title', text: txt(o) || t('ui.site.title') }),
          el('p', { class: 'vo-hook-sub', text: txt(o, 'subKey', 'sub') || (o.key || o.text ? '' : t('ui.site.tagline')) })));
    }
    if (o.type === 'chapter') {
      const i = chapters.findIndex((c) => c.id === o.chapter);
      const title = txt(o) || (i >= 0 ? t(`chapters.${o.chapter}.title`) : '');
      // épilogue : reprise d'images d'un chapitre, sans numéro (« Épilogue », puis son propre lieu)
      if (o.epilogue) {
        return el('div', { class: 'vo-chapter' },
          el('p', { class: 'vo-chapter-num', text: t('video.epilogue') }),
          el('h2', { class: 'vo-chapter-title', text: title }),
          el('p', { class: 'vo-chapter-where', text: t('video.epilogueWhere') }));
      }
      return el('div', { class: 'vo-chapter' },
        i >= 0 ? el('p', { class: 'vo-chapter-num', text: t('video.chapterNumber', { n: i + 1, total: chapters.length }) }) : null,
        el('h2', { class: 'vo-chapter-title', text: title }),
        i >= 0 ? el('p', { class: 'vo-chapter-where', text: t(`chapters.${o.chapter}.where`) }) : null);
    }
    if (o.type === 'keyword') return el('div', { class: `vo-keyword${o.big ? ' vo-keyword-big' : ''}${o.small ? ' vo-keyword-small' : ''}` }, el('span', { text: txt(o) }), el('i'));
    if (o.type === 'subtitle') return el('div', { class: 'vo-sub' }, el('span', { text: txt(o) }));
    if (o.type === 'black') return el('div', { class: 'vo-card vo-black' });
    if (o.type === 'thumb') {
      const fix = (x) => (getLang() === 'fr' ? frenchTypography(String(x)) : String(x));
      // apostrophe ’ dans une police à empattements : courbe bien visible (celle du texte très gras paraît droite)
      const line = (l) => el('span', {}, fix(l).replace(/'/g, '’').split(/(’)/).filter(Boolean).map((p) => (p === '’' ? el('b', { class: 'vo-apos', text: p }) : p)));
      return el('div', { class: `vo-thumb vo-thumb-${['a', 'b', 'w', 'y'].includes(o.variant) ? o.variant : 'a'}` }, (o.lines ?? []).map(line));
    }
    if (o.type === 'end') {
      return el('div', { class: `vo-card vo-end${o.side === 'left' ? ' vo-end-left' : ''}` },
        el('div', { class: 'vo-veil' }),
        el('div', { class: 'vo-card-inner' },
          el('h1', { class: 'vo-end-title', text: t('video.end.title') }),
          el('p', { class: 'vo-end-made', text: t('video.end.madeWith') }),
          o.url ? el('p', { class: 'vo-end-link' }, el('span', { text: t('video.end.tour') }), el('b', { text: String(o.url).replace(/^https?:\/\//, '').replace(/\/$/, '') }))
            : o.invite ? el('p', { class: 'vo-end-invite', text: t('video.end.invite') }) : null,
          o.repo ? el('p', { class: 'vo-end-link' }, el('span', { text: t('video.end.source') }), el('b', { text: String(o.repo).replace(/^https?:\/\//, '') })) : null));
    }
    return null;
  }

  return {
    layer,
    zones() {
      const W = innerWidth, H = innerHeight, P = 8, out = [];
      for (const { node } of items) {
        if (node.hidden || node.classList.contains('vo-card')) continue;
        const r = (node.classList.contains('vo-sub') ? node.firstElementChild : node).getBoundingClientRect();
        if (r.width > 0) out.push([((r.left - P) / W) * 2 - 1, 1 - ((r.bottom + P) / H) * 2, ((r.right + P) / W) * 2 - 1, 1 - ((r.top - P) / H) * 2]);
      }
      return out;
    },
    /** Remplace la liste des incrustations (éléments construits une fois, dans la langue courante). */
    set(list = []) {
      layer.replaceChildren();
      items = (list ?? []).map((o) => ({ o, node: build(o) })).filter((x) => x.node);
      for (const x of items) { x.node.hidden = true; layer.append(x.node); }
    },
    /** Rectangle (px) qu'occuperait le titre de chapitre n° i posé en `pos` (mise en page de l'instant courant). */
    titleRect(i, pos) {
      const x = items[i];
      if (!x || x.o.type !== 'chapter') return null;
      const was = x.node.hidden;
      x.node.hidden = false;
      placeTitle(x.node, pos, geometry(), lowBottom(geometry()));
      const r = x.node.getBoundingClientRect();
      x.node.hidden = was;
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    },
    get list() { return items.map((x) => x.o); },
    /** État des incrustations au temps `tv` de la vidéo (fonction pure de tv et de la mise en page). */
    render(tv) {
      const g = geometry();
      const low = lowBottom(g);
      // pile du haut : un titre posé en haut, puis le mot-clé dessous
      let stack = g.stackTop;
      const ordered = [...items].sort((p, q) => (p.o.type === 'chapter' ? 0 : 1) - (q.o.type === 'chapter' ? 0 : 1));
      for (const { o, node } of ordered) {
        const fi = o.fadeIn ?? 0.4, fo = o.fadeOut ?? 0.4;
        const on = tv >= o.start && tv < o.end;
        const a = on ? Math.min(fi > 0 ? smooth((tv - o.start) / fi) : 1, fo > 0 ? smooth((o.end - tv) / fo) : 1) : 0;
        node.hidden = !(a > 0.001);
        if (node.hidden) continue;
        node.style.opacity = a.toFixed(3);
        const k = on ? smooth((tv - o.start) / Math.max(0.01, fi * 1.6)) : 1; // entrée, un peu plus longue que le fondu
        if (o.type === 'chapter') {
          placeTitle(node, o.pos, g, low);
          node.style.transform = `translateX(${((1 - k) * (o.pos === 'bottom-right' ? 18 : -18)).toFixed(2)}px)`;
          node.style.setProperty('--wipe', k.toFixed(3));
          if (o.pos === 'top-left') stack = Math.max(stack, node.getBoundingClientRect().bottom + GAP);
        } else if (o.type === 'keyword') {
          node.style.left = node.style.top = '';
          const rise = `translateY(${((1 - k) * 10).toFixed(2)}px)`;
          node.style.bottom = '';
          if (o.pos === 'low') {
            // accroche : centrée, posée juste au-dessus des sous-titres (et du bandeau de séquence s'il est affiché)
            node.style.left = `${g.W / 2}px`; node.style.bottom = `${g.H - low + (o.lift ?? 0) * g.H}px`;
            node.style.transform = `translateX(-50%) ${rise}`;
          } else if (o.x != null && o.y != null) {
            node.style.left = `${(o.x * g.W).toFixed(1)}px`; node.style.top = `${(o.y * g.H).toFixed(1)}px`;
            node.style.transform = `translate(-50%, -50%) ${rise}`;
          } else if (g.format === 'tall') {
            node.style.left = `${g.W / 2}px`; node.style.top = `${stack}px`;
            node.style.transform = `translateX(-50%) ${rise}`;
          } else {
            node.style.left = `${g.left}px`; node.style.top = `${stack}px`;
            node.style.transform = rise;
          }
          node.style.setProperty('--wipe', k.toFixed(3));
        } else if (o.type === 'thumb') {
          // texte ramené à la largeur permise (une ligne par élément, jamais coupée) ; en 9:16, en haut ou en bas
          node.style.fontSize = '';
          const maxW = (g.right - g.left) * (g.format === 'tall' ? 1 : 0.62);
          const widest = Math.max(...[...node.children].map((c) => c.scrollWidth));
          if (widest > maxW) node.style.fontSize = `${(parseFloat(getComputedStyle(node).fontSize) * maxW / widest).toFixed(1)}px`;
          node.style.left = `${g.left}px`; node.style.top = node.style.bottom = '';
          if (g.format !== 'tall') node.style.top = `${g.H / 2}px`;
          else if (o.pos === 'low') node.style.bottom = `${g.H - g.subTop}px`;
          else node.style.top = `${g.top}px`;
        } else if (o.type === 'subtitle') {
          node.style.left = `${g.left}px`; node.style.right = `${g.W - g.right}px`;
          node.style.top = `${g.subTop}px`; node.style.height = `${g.subBottom - g.subTop}px`;
        } else {
          // cartons : dans la zone sûre, le titre monte de quelques px à l'entrée
          node.style.setProperty('--rise', `${((1 - k) * 12).toFixed(2)}px`);
          node.style.setProperty('--safe-top', `${g.top}px`);
          node.style.setProperty('--safe-bottom', `${g.H - g.subTop}px`);
        }
      }
    },
  };
}

const nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const _c = new THREE.Vector3(), _v = new THREE.Vector3(), _s = new THREE.Sphere();
/** Centre (monde) des objets visibles d'un rôle (ou de plusieurs), pondéré par leur rayon ; null si aucun. */
function roleCenter(root, roles) {
  const want = new Set([roles].flat());
  let w = 0;
  _c.set(0, 0, 0);
  const visit = (o) => {
    if (!o.visible) return;
    // (sous-arbre estompé par la capture, fx.iso : hors du cadrage)
    if (o.userData?.capIso) return;
    const role = o.userData?.role ?? o.material?.userData?.role;
    if (o.isMesh && want.has(role)) {
      if (o.isInstancedMesh) { o.computeBoundingSphere(); _s.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); }
      else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); _s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); }
      if (_s.radius > 0 && _s.radius < 1e3) { _c.addScaledVector(_s.center, _s.radius); w += _s.radius; }
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
  return w > 0 ? _c.multiplyScalar(1 / w) : null;
}

/**
 * window.__capture : pilotage image par image (tools/video/render.mjs).
 *   ready              promesse : page prête (polices chargées, première image rendue)
 *   frame(t, { video, zoom, focus, dx, dy, rot }) rend l'état exact de la piste à t secondes (scène, étiquettes,
 *                      bandeau, échelle) et les incrustations au temps `video` de la vidéo (t par défaut) ; se résout
 *                      quand l'image est à l'écran. Cadrage de capture : zoom (facteur de focale), focus (rôle ou point
 *                      [x, y, z] amené au centre de la zone libre), dx, dy (décalage, parts de l'image) ; fx (effets
 *                      propres à la vidéo : notime, mention de temps masquée ; nolabels, étiquettes 3D masquées ; iso { roles, amount }, objets de ces
 *                      rôles estompés et hors du cadrage ; hl 'cys', cystéines teintées) ; rot : rotation (degrés) autour du focus
 *   setOverlays(list)  incrustations de la vidéo (voir createVideoOverlays)
 *   setMode({ burn, thumb }) burn : sous-titres incrustés (bandeau compact, à 24 px) ; thumb : miniature (ni
 *                      étiquettes, ni bandeau, ni échelle)
 *   placeTitle(i, times) position du titre n° i sans étiquette 3D dessous aux instants `times` de la piste
 *   overlayOnly(on)    fond transparent, scène et calques de la visite masqués : seules les incrustations (sous-titres
 *                      incrustés par tools/video/compose.mjs)
 *   info()             chapitres et étapes (début, fin, identifiant, titre dans la langue), taille, renderer WebGL
 */
export function installCaptureApi({ format, timeline, chapters, engine, style, rig, renderAt, relabel, beatTitle }) {
  setAliases(NOTE_ALIASES);
  let mode = { burn: false, thumb: false };
  const geometry = () => captureGeometry(format, innerWidth, innerHeight, mode);
  const overlays = createVideoOverlays({ chapters, geometry });
  let lastVideo = 0, probing = false;
  let pose = { zoom: 1, focus: null, dx: 0, dy: 0, rot: 0, fx: null };
  let isolated = [];
  // effets propres à la vidéo, après la mise à jour du chapitre (fonction pure de l'instant et de fx) :
  //   notime : mention de temps masquée ; iso { roles, amount } : objets de ces rôles estompés (leur groupe à fondu
  //   propre) ; hl 'cys' : cystéines des chaînes visibles teintées
  const applyFx = (fx) => {
    document.documentElement.classList.toggle('capture-notime', !!fx?.notime);
    document.documentElement.classList.toggle('capture-noseq', !!fx?.noseq);
    document.documentElement.classList.toggle('capture-nolabels', !!fx?.nolabels);
    for (const p of isolated) p.userData.capIso = false;
    isolated = [];
    if (fx?.iso && style) {
      const want = new Set([fx.iso.roles].flat()), groups = new Set();
      engine.root.traverse((o) => {
        if (!o.isMesh || !want.has(o.userData?.role ?? o.material?.userData?.role)) return;
        let p = o;
        while (p && !('fade' in p.userData)) p = p.parent;
        if (p) groups.add(p);
      });
      const amount = fx.iso.amount ?? ISO_AMOUNT;
      for (const p of groups) {
        // fondu posé par le chapitre à cette image, ou celui que la capture avait relevé (même instant rendu deux fois)
        const base = p.userData.fade === p.userData.capSet ? p.userData.capBase : p.userData.fade;
        p.userData.capBase = base;
        p.userData.fade = p.userData.capSet = base * (1 - amount);
        let top = p;
        while (top.parent && top.parent !== engine.root) top = top.parent;
        style.setPresence(p, top.userData.presence ?? 1);
        p.userData.capIso = true;
        isolated.push(p);
      }
    }
    const acc = fx?.hl ? HIGHLIGHT[fx.hl] : null;
    if (acc) engine.root.traverse((o) => {
      const pp = o.userData?.polypeptide;
      if (pp && o.visible) pp.update({ ...pp.state, accent: [...new Set([...(pp.state.accent ?? []), ...acc])], accentScale: HL_SCALE });
    });
  };
  const labelRects = () => {
    const out = [];
    for (const e of document.querySelectorAll('.ov-label')) {
      if (e.hidden || !(+e.style.opacity > 0.05)) continue;
      const r = e.getBoundingClientRect();
      out.push(r, { left: +e.dataset.ax - 4, right: +e.dataset.ax + 4, top: +e.dataset.ay - 4, bottom: +e.dataset.ay + 4 });
    }
    for (const l of document.querySelectorAll('.overlay-lines line')) if (l.style.display !== 'none' && +l.style.opacity > 0.05) out.push(l.getBoundingClientRect());
    return out;
  };
  const hit = (a, b, p = 8) => a.left - p < b.right && b.left < a.right + p && a.top - p < b.bottom && b.top < a.bottom + p;
  const api = {
    format,
    ready: (async () => {
      await document.fonts.ready;
      renderAt(0);
      overlays.render(0);
      await nextPaint();
      return true;
    })(),
    async frame(time, { video = time, zoom = 1, focus = null, dx = 0, dy = 0, rot = 0, fx = null } = {}) {
      pose = { zoom: zoom > 0 ? zoom : 1, focus, dx, dy, rot, fx };
      renderAt(time);
      lastVideo = video;
      overlays.render(video);
      relabel();
      await nextPaint();
      return { time: timeline.time, chapter: timeline.index };
    },
    // cadrage de capture, appliqué par main.js autour de rig.update (fonction pure de l'instant et de `pose`)
    poseBefore(cam) { if (cam.view?.enabled) cam.clearViewOffset(); },
    poseAfter(cam) {
      const { zoom, focus, dx, dy, rot, fx } = pose;
      applyFx(fx);
      if (zoom === 1 && !focus && !dx && !dy && !rot) return;
      const c = !focus ? null : Array.isArray(focus) && typeof focus[0] === 'number' ? _v.fromArray(focus) : roleCenter(engine.root, focus);
      // rotation de capture (rot, degrés) : la caméra tourne autour du sujet (focus, sinon point de mise au point du
      // plan), axe vertical du monde
      const pivot = c ?? rig?.focusPoint;
      if (rot && pivot) {
        _q.setFromAxisAngle(_ax.set(0, 1, 0), THREE.MathUtils.degToRad(rot));
        _off.copy(cam.position).sub(pivot).applyQuaternion(_q);
        cam.position.copy(pivot).add(_off);
        cam.quaternion.premultiply(_q);
        cam.updateMatrixWorld();
      }
      if (zoom !== 1) {
        cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / zoom));
        cam.updateProjectionMatrix();
      }
      const W = innerWidth, H = innerHeight;
      let ox = dx * W, oy = dy * H;
      if (c) {
        cam.updateMatrixWorld();
        const n = c.clone().project(cam), f = geometry().framing;
        if (n.z < 1) { ox += ((n.x - f.x) / 2) * W; oy -= ((n.y - f.y) / 2) * H; }
      }
      if (ox || oy) cam.setViewOffset(W, H, ox, oy, W, H);
      cam.updateMatrixWorld();
    },
    setOverlays(list) { overlays.set(list); overlays.render(lastVideo); },
    get overlays() { return overlays.list; },
    setMode(m = {}) {
      mode = { ...mode, ...m };
      const root = document.documentElement;
      root.classList.toggle('capture-burn', !!mode.burn);
      root.classList.toggle('capture-thumb', !!mode.thumb);
      root.style.setProperty('--cap-seq-bottom', `${innerHeight - geometry().seqBottom}px`);
    },
    /** Zones (NDC) des incrustations affichées (titre de chapitre, mot-clé, sous-titre) : les étiquettes 3D les évitent. */
    overlayZones: () => (probing ? [] : overlays.zones()),
    /**
     * Position du titre de chapitre n° i (liste de setOverlays) sous laquelle aucune étiquette 3D ne passe aux instants
     * `times` de la piste (étiquettes posées sans les incrustations) : bas à gauche, en haut si le bandeau de séquence
     * est affiché, ou bas à droite ; null si une étiquette passe dessous partout (le titre est alors retiré).
     */
    placeTitle(i, times) {
      probing = true;
      const samples = [];
      for (const tt of times) {
        renderAt(tt);
        const seq = document.getElementById('chapter-sequence');
        samples.push({ labels: labelRects(), seq: !!seq && !seq.hidden });
      }
      probing = false;
      const order = samples.some((x) => x.seq) ? ['top-left', 'bottom-left', 'bottom-right'] : ['bottom-left', 'top-left', 'bottom-right'];
      for (const pos of order) {
        let free = true;
        for (const [k, tt] of times.entries()) {
          renderAt(tt);
          const r = overlays.titleRect(i, pos);
          if (r && samples[k].labels.some((l) => hit(r, l))) { free = false; break; }
        }
        if (free) return pos;
      }
      return null;
    },
    /** Empreinte FNV-1a de l'image 3D seule (sans le DOM) à l'instant `time` : contrôle du déterminisme. */
    hash(time) {
      renderAt(time);
      const gl = engine.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let x = 0x811c9dc5;
      for (let i = 0; i < px.length; i++) { x ^= px[i]; x = Math.imul(x, 0x01000193); }
      return (x >>> 0).toString(16);
    },
    async overlayOnly(on = true) {
      document.documentElement.classList.toggle('capture-alpha', !!on);
      await nextPaint();
    },
    info() {
      const gl = engine.renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        format, lang: document.documentElement.lang,
        size: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio, renderDpr: engine.dpr },
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        duration: timeline.duration,
        chapters: chapters.map((c, i) => ({
          index: i, id: c.id, title: t(`chapters.${c.id}.title`),
          start: timeline.starts[i], end: timeline.starts[i] + c.duration, entry: timeline.entryTime(i),
        })),
        beats: chapters.flatMap((c, i) => (c.beats ?? []).map((b, j) => ({
          chapter: c.id, chapterIndex: i, index: j, id: b.id, title: beatTitle(c, b),
          start: timeline.starts[i] + b.at * c.duration,
          end: timeline.starts[i] + (j + 1 < c.beats.length ? c.beats[j + 1].at : 1) * c.duration,
        }))),
        geometry: geometry(),
      };
    },
  };
  return api;
}
