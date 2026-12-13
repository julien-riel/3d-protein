// Mode capture (vidéo) : activé par ?capture=1 (&format=wide|tall, &lang=fr|en). Interface de visite masquée ;
// restent la scène, les étiquettes 3D, le bandeau de séquence, la barre d'échelle et la mention de temps, placés
// dans les zones sûres du format. Pilotage image par image par window.__capture (tools/video/render.mjs) et
// incrustations de la vidéo (accroche, titres de chapitre, mots-clés, sous-titres, carton de fin) rendues ici,
// en HTML/CSS (ui.css, section « Mode capture »), comme fonction pure du temps de la vidéo.
import { t, getLang } from '../i18n/index.js';
import { frenchTypography } from '../i18n/core.js';
import { el } from './dom.js';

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
// encadré d'échelle : hauteur réservée (px, note sur deux lignes au plus)
const SCALE_H = 58;

/**
 * Géométrie de la mise en page (px) pour un format et une taille d'image : bords sûrs, bande des sous-titres, bas
 * du bandeau de séquence, haut de l'encadré d'échelle, zone libre du sujet ; zones d'interface (NDC) pour le
 * cadrage et les étiquettes. Fonction pure du format et de la taille.
 */
export function captureGeometry(format, W, H) {
  const s = SAFE[format] ?? SAFE.wide;
  const left = Math.round(W * s.side), right = W - left;
  const top = Math.round(H * s.top), bottom = Math.round(H * (1 - s.bottom));
  const subTop = Math.round(bottom - H * s.subtitles);
  const seqBottom = subTop - GAP;
  const scale = { left: Math.round(right - W * s.scale), right, top, bottom: top + SCALE_H };
  // zone libre du sujet : tout le cadre sûr au-dessus de la bande des sous-titres (le bandeau de séquence, quand il
  // est affiché, passe devant la scène ; les étiquettes l'évitent : zone du panneau, overlay.js)
  const free = { left, right, top, bottom: subTop - GAP };
  const toNdc = (r) => [(r.left / W) * 2 - 1, 1 - (r.bottom / H) * 2, (r.right / W) * 2 - 1, 1 - (r.top / H) * 2];
  const zones = [
    { left: 0, right: W, top: 0, bottom: top },          // haut (marge, ou réserve des shorts)
    { left: 0, right: W, top: subTop, bottom: H },       // sous-titres et bas
    { left: 0, right: left, top: 0, bottom: H },         // bords
    { left: right, right: W, top: 0, bottom: H },
    scale,                                               // encadré d'échelle
  ].map(toNdc);
  return {
    W, H, left, right, top, bottom, subTop, subBottom: bottom, seqBottom, scale, free, zones,
    framing: {
      x: ((free.left + free.right) / 2 / W) * 2 - 1,
      y: 1 - ((free.top + free.bottom) / 2 / H) * 2,
      rect: toNdc(free),
    },
  };
}

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/**
 * Incrustations de la vidéo, posées sur la scène. Liste : [{ type, start, end, … }] (temps de la vidéo, s) :
 *   hook     carton d'accroche : text | key (titre), sub | subKey (ligne sous le titre)
 *   chapter  titre de chapitre, tiers inférieur : chapter (identifiant) ou text | key
 *   keyword  mot-clé animé : text | key ; x, y (parts de l'image, centre) ; sinon en haut à gauche
 *   subtitle sous-titre : text
 *   end      carton de fin : repo (adresse du dépôt), url (visite interactive, facultatif)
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
      const title = i >= 0 ? t(`chapters.${o.chapter}.title`) : txt(o);
      return el('div', { class: 'vo-chapter' },
        i >= 0 ? el('p', { class: 'vo-chapter-num', text: t('video.chapterNumber', { n: i + 1, total: chapters.length }) }) : null,
        el('h2', { class: 'vo-chapter-title', text: title }),
        i >= 0 ? el('p', { class: 'vo-chapter-where', text: t(`chapters.${o.chapter}.where`) }) : null);
    }
    if (o.type === 'keyword') return el('div', { class: 'vo-keyword' }, el('span', { text: txt(o) }), el('i'));
    if (o.type === 'subtitle') return el('div', { class: 'vo-sub' }, el('span', { text: txt(o) }));
    if (o.type === 'end') {
      return el('div', { class: 'vo-card vo-end' },
        el('div', { class: 'vo-veil' }),
        el('div', { class: 'vo-card-inner' },
          el('h1', { class: 'vo-end-title', text: t('video.end.title') }),
          el('p', { class: 'vo-end-made', text: t('video.end.madeWith') }),
          o.url ? el('p', { class: 'vo-end-link' }, el('span', { text: t('video.end.tour') }), el('b', { text: o.url })) : null,
          o.repo ? el('p', { class: 'vo-end-link' }, el('span', { text: t('video.end.source') }), el('b', { text: o.repo })) : null));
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
    /** État des incrustations au temps `tv` de la vidéo (fonction pure de tv et de la mise en page). */
    render(tv) {
      const g = geometry();
      // bas libre du tiers inférieur : au-dessus des sous-titres, et du bandeau de séquence s'il est affiché
      const seq = document.getElementById('chapter-sequence');
      const sr = seq && !seq.hidden ? seq.getBoundingClientRect() : null;
      const lowBottom = Math.min(g.subTop, sr && sr.height > 0 ? sr.top : Infinity) - GAP;
      for (const { o, node } of items) {
        const fi = o.fadeIn ?? 0.4, fo = o.fadeOut ?? 0.4;
        const on = tv >= o.start && tv < o.end;
        const a = on ? Math.min(fi > 0 ? smooth((tv - o.start) / fi) : 1, fo > 0 ? smooth((o.end - tv) / fo) : 1) : 0;
        node.hidden = !(a > 0.001);
        if (node.hidden) continue;
        node.style.opacity = a.toFixed(3);
        const k = on ? smooth((tv - o.start) / Math.max(0.01, fi * 1.6)) : 1; // entrée, un peu plus longue que le fondu
        if (o.type === 'chapter') {
          node.style.left = `${g.left}px`;
          node.style.bottom = `${g.H - lowBottom}px`;
          node.style.transform = `translateX(${((1 - k) * -18).toFixed(2)}px)`;
          node.style.setProperty('--wipe', k.toFixed(3));
        } else if (o.type === 'keyword') {
          if (o.x != null && o.y != null) {
            node.style.left = `${(o.x * g.W).toFixed(1)}px`; node.style.top = `${(o.y * g.H).toFixed(1)}px`;
            node.style.transform = `translate(-50%, -50%) translateY(${((1 - k) * 10).toFixed(2)}px)`;
          } else {
            node.style.left = `${g.left}px`; node.style.top = `${g.top}px`;
            node.style.transform = `translateY(${((1 - k) * 10).toFixed(2)}px)`;
          }
          node.style.setProperty('--wipe', k.toFixed(3));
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

/**
 * window.__capture : pilotage image par image (tools/video/render.mjs).
 *   ready              promesse : page prête (polices chargées, première image rendue)
 *   frame(t, { video }) rend l'état exact de la piste à t secondes (scène, étiquettes, bandeau, échelle) et les
 *                      incrustations au temps `video` de la vidéo (t par défaut) ; se résout quand l'image est à l'écran
 *   setOverlays(list)  incrustations de la vidéo (voir createVideoOverlays)
 *   overlayOnly(on)    fond transparent, scène et calques de la visite masqués : seules les incrustations (sous-titres
 *                      incrustés par tools/video/compose.mjs)
 *   info()             chapitres et étapes (début, fin, identifiant, titre dans la langue), taille, renderer WebGL
 */
export function installCaptureApi({ format, timeline, chapters, engine, renderAt, relabel, beatTitle }) {
  const geometry = () => captureGeometry(format, innerWidth, innerHeight);
  const overlays = createVideoOverlays({ chapters, geometry });
  let lastVideo = 0;
  const api = {
    format,
    ready: (async () => {
      await document.fonts.ready;
      renderAt(0);
      overlays.render(0);
      await nextPaint();
      return true;
    })(),
    async frame(time, { video = time } = {}) {
      renderAt(time);
      lastVideo = video;
      overlays.render(video);
      relabel();
      await nextPaint();
      return { time: timeline.time, chapter: timeline.index };
    },
    setOverlays(list) { overlays.set(list); overlays.render(lastVideo); },
    /** Zones (NDC) des incrustations affichées (titre de chapitre, mot-clé, sous-titre) : les étiquettes 3D les évitent. */
    overlayZones: () => overlays.zones(),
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
