// Point d'entrée : assemble le moteur, la ligne de temps, les chapitres et l'interface.
import * as THREE from 'three';
import './ui/ui.css';
import { t, getLang, setLang, onLangChange, applyDom, formatNumber } from './i18n/index.js';
import { CHAPTERS } from './chapters/index.js';
import { buildStops, stopAfter } from './core/reduced-stops.js';
import { Timeline } from './core/timeline.js';
import { Engine } from './core/engine.js';
import { CameraRig } from './core/camera-rig.js';
import { Picking } from './core/picking.js';
import { style } from './style/index.js';
import { $ } from './ui/dom.js';
import { createTransport } from './ui/transport.js';
import { createChapterPanel, createInfoPanel, beatIndex } from './ui/panels.js';
import { createOverlay } from './ui/overlay.js';
import { createKeyboard } from './ui/keyboard.js';
import { createCodePanel } from './ui/code-panel.js';
import { createYourSequence } from './ui/your-sequence.js';
import { createSimplificationsPanel, createGlossaryPanel } from './ui/reference-panels.js';
import { createEndScreen } from './ui/end-screen.js';
import { AA_CLASSES } from './data/amino-acids.js';
import { hasWebGL2, renderFallback, hideFallback } from './ui/fallback.js';
import { createTourTextPanel } from './ui/tour-text.js';
import { readCaptureParams, captureGeometry, installCaptureApi } from './ui/capture.js';

const NARROW = 760;
// mode capture (vidéo, ?capture=1 ; src/ui/capture.js) : null sans le paramètre, la page ne change alors en rien
const capture = readCaptureParams(location.search);

function setupLangToggle() {
  const buttons = [...document.querySelectorAll('[data-lang]')];
  const render = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  buttons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  render();
  onLangChange(render);
}

// Couleurs des bases et des classes d'acides aminés pour l'interface 2D (table du code génétique, « Ta séquence ») :
// variables CSS tirées de src/style (DIRECTION-ARTISTIQUE §2.2, §2.5), jamais écrites en dur dans la feuille de style
function setUiColorVars() {
  const root = document.documentElement.style, pal = style.palette;
  for (const b of ['A', 'C', 'G', 'T', 'U', 'I']) root.setProperty(`--base-${b}`, pal[`base${b}`]);
  const cls = { hydrophobic: 'aaHydrophobic', polar: 'aaPolar', basic: 'aaBasic', acidic: 'aaAcidic', cysteine: 'aaCysteine' };
  for (const c of AA_CLASSES) root.setProperty(`--cls-${c.id}`, pal[cls[c.id]]);
  root.setProperty('--seq-band', style.ui.sequenceBand);
  root.setProperty('--error', style.ui.error);
}

// Repli sans WebGL ou contexte perdu : visite en texte et outils 2D (fenêtres créées une fois, sans lien vers la
// visite 3D). Rendu à nouveau au changement de langue tant qu'il est affiché.
let fallbackState = null;
let liveTools = null; // outils déjà créés par la visite (contexte perdu en cours de route) : pas de doublon
function showFallback({ lost = false } = {}) {
  if (!fallbackState && liveTools) {
    fallbackState = { lost, tools: liveTools, on: true };
    onLangChange(() => { if (fallbackState.on) renderFallback(CHAPTERS, fallbackState); });
  }
  if (!fallbackState) {
    const sequence = createYourSequence();
    const simplifications = createSimplificationsPanel({ chapters: CHAPTERS, onJump: null, onOpenSequence: () => sequence.show() });
    const glossary = createGlossaryPanel({ chapters: CHAPTERS, onJump: null });
    const tools = { sequence: () => sequence.show(), glossary: () => glossary.show(), simplifications: () => simplifications.show() };
    fallbackState = { lost, tools, on: true };
    onLangChange(() => {
      sequence.render(); simplifications.render(); glossary.render();
      if (fallbackState.on) renderFallback(CHAPTERS, fallbackState);
    });
  }
  fallbackState.lost = lost;
  fallbackState.on = true;
  renderFallback(CHAPTERS, fallbackState);
}

function start() {
  applyDom();
  setUiColorVars();
  // métadonnées dans la langue choisie (titre, description)
  const meta = () => { document.title = t('ui.page.title'); document.querySelector('meta[name="description"]')?.setAttribute('content', t('ui.page.description')); };
  meta();
  onLangChange(meta);
  setupLangToggle();

  if (!hasWebGL2()) { showFallback(); return; }

  const canvas = $('stage');
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  // capture : mouvement non réduit, qualité maximale fixe (pixel ratio de la page, aucune adaptation)
  if (capture) document.documentElement.classList.add('capture', `capture-${capture.format}`);
  let reduced = capture ? false : motionQuery.matches;
  const mobile = !capture && window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

  let engine;
  try {
    // capture : rendu WebGL au pixel ratio de la page (1,5 en 1080p, 3 en 2160p), sans agrandissement par le navigateur
    // au-delà de 1080p (?res=2160) : liseré d'encre élargi d'autant, même dessin qu'en 1080p
    const capRes = capture ? Number(new URLSearchParams(location.search).get('res')) || 1080 : 1080;
    engine = new Engine(canvas, capture ? { mobile: false, adaptive: false, maxDpr: window.devicePixelRatio || 1, outlineScale: capRes / 1080 } : { mobile });
  } catch {
    showFallback();
    return;
  }
  // contexte WebGL perdu : jamais de page blanche (visite en texte) ; rétabli : la visite 3D reprend au même instant
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); engine.stop(); try { timeline.pause(); } catch { /* perdu avant la ligne de temps */ } showFallback({ lost: true }); });
  canvas.addEventListener('webglcontextrestored', () => {
    if (fallbackState) fallbackState.on = false;
    hideFallback();
    needsSync = true;
    engine.start();
    engine.invalidate();
  });

  style._warm();
  const rig = new CameraRig(engine.camera, canvas, { reducedMotion: reduced });
  // Acteurs présents (classes acteur, enveloppe, lueur ; pas la foule ni les membranes) : la caméra libre n'y
  // entre pas ; le hors-foyer par acteur les lit (focusState).
  const _sphere = new THREE.Sphere();
  // (bornes recalculées dès que les instances ou les sommets ont changé : calculées une fois, elles dépendaient
  // de l'instant de la première mesure, et la lecture différait d'un saut ; seekCheck, revue D4)
  function subjectSphere(o) {
    if (o.isInstancedMesh) {
      if (!o.boundingSphere || o.userData._bsv !== o.instanceMatrix.version) { o.computeBoundingSphere(); o.userData._bsv = o.instanceMatrix.version; }
      return _sphere.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);
    }
    // (bornes désactivées, rayon ≥ 1e4 : laissées telles quelles)
    const g = o.geometry, gv = g.attributes.position?.version;
    if (!g.boundingSphere || (g.boundingSphere.radius < 1e4 && g.userData._bsv !== gv)) { g.computeBoundingSphere(); g.userData._bsv = gv; }
    if (g.boundingSphere.radius < 1e4) return _sphere.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    // géométrie déformable (bornes désactivées) : sphère des sommets, échantillonnés
    const pos = g.attributes.position, step = Math.max(1, Math.floor(pos.count / 96));
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += step) box.expandByPoint(v.fromBufferAttribute(pos, i));
    box.getBoundingSphere(_sphere);
    return _sphere.applyMatrix4(o.matrixWorld);
  }
  // sommets échantillonnés (monde) : boîte écran serrée de la forme réelle (hors-foyer, outils de contrôle)
  function subjectPoints(o) {
    if (o.isInstancedMesh) return null;
    const pos = o.geometry.attributes.position;
    if (!pos) return null;
    const step = Math.max(1, Math.floor(pos.count / 160)), pts = [];
    for (let i = 0; i < pos.count; i += step) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
    return pts;
  }
  function subjects() {
    const out = [];
    const visit = (o) => {
      if (!o.visible) return;
      const u = o.material?.userData;
      // (userData.subject : maillage sans liseré d'encre compté comme acteur pour le cadrage et les contrôles, ex. la
      // membrane d'un granule vu de près ; jamais pour le hors-foyer par acteur, voir focusState)
      if (o.isMesh && u && (u.mask >= 1 || o.userData.subject) && (o.material.uniforms?.uFade?.value ?? 1) >= 0.5) {
        const sp = subjectSphere(o);
        if (sp.radius > 0 && sp.radius <= 1e3) out.push({ center: sp.center.clone(), radius: sp.radius, role: o.userData.role ?? u.role, object: o, points: subjectPoints(o) });
      }
      for (const c of o.children) visit(c);
    };
    visit(engine.root);
    return out;
  }
  rig.setSubjects(subjects);
  // Hors foyer, par acteur : écart médian de ses sommets au plan net -> cercle de flou (formule du flou de
  // profondeur, post.js) -> flou 0..1. L'acteur net est celui au plus petit écart ; style.setFocus règle
  // la désaturation et la luminance des acteurs flous d'après lui. Fonction pure de l'état courant.
  const _fwd = new THREE.Vector3(), _q = new THREE.Vector3(), _p = new THREE.Vector3(), _im = new THREE.Matrix4();
  // gros plan (rôles closeFade) : au-delà de ~45 % de la hauteur de l'image, micro-relief, reflet et bords fondus
  // (sinon la matière se lit comme un film plastique froissé). Fonction pure de la pose courante.
  function closeState(list) {
    // hors liste (fondu sous 0,5, caché) : remis à 0, sinon la valeur dépendrait des images précédentes
    engine.root.traverse((o) => { const u = o.material?.uniforms?.uClose; if (u) u.value = 0; });
    for (const s of list) {
      const u = s.object.material.uniforms?.uClose;
      if (!u || !s.object.material.userData.closeFade) continue;
      const b = rig._box(engine.camera, s.center, s.radius, s.points);
      const h = b ? (Math.min(b.y1, 1) - Math.max(b.y0, -1)) / 2 : 0;
      u.value = THREE.MathUtils.smoothstep(h, 0.35, 0.55);
    }
  }
  function focusState() {
    const cam = engine.camera, sh = engine.post.shared;
    cam.updateMatrixWorld(); // pose posée par rig.update à l'instant même
    cam.getWorldDirection(_fwd);
    const fz = _q.copy(rig.focusPoint).sub(cam.position).dot(_fwd);
    const range = rig.focusRange ?? engine.post.settings.dof.range, cocK = sh.uAperture.value * sh.uHalfH.value * sh.uCocScale.value;
    const cocOf = (p) => {
      const z = Math.max(0.1, _q.copy(p).sub(cam.position).dot(_fwd));
      return cocK * Math.max(0, Math.abs(z - fz) - range) / z;
    };
    const entries = [];
    let sharp = null;
    const list = subjects().filter((s) => s.object.material.userData.mask >= 1);
    for (const s of list) {
      if (s.object.isInstancedMesh) {
        // InstancedMesh : centres des instances dans le champ ; le flou de chaque instance est décidé dans le
        // shader (style.setFocus, plan transmis) ; ici, l'écart de l'objet (instance la plus nette) pour le
        // choix de l'acteur net, et cette instance pour sa luminance de référence
        const o = s.object;
        let best = Infinity, bi = -1;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, _im);
          if (_im.determinant() === 0) continue; // instance cachée (échelle nulle)
          _p.setFromMatrixPosition(_im).applyMatrix4(o.matrixWorld);
          _q.copy(_p).project(cam);
          if (Math.abs(_q.x) > 1 || Math.abs(_q.y) > 1 || _q.z >= 1) continue;
          const c = cocOf(_p);
          if (c < best) { best = c; bi = i; }
        }
        if (bi < 0) { best = cocOf(s.center); bi = 0; }
        // + 0,01 : à égalité, l'acteur net reste un maillage simple (sa teinte sert de référence)
        const e = { object: o, gap: best + 0.01, oof: THREE.MathUtils.smoothstep(best, 0.5, 1.6), instance: bi };
        entries.push(e);
        if (!sharp || e.gap < sharp.gap) sharp = e;
        continue;
      }
      // sommets dans le champ seulement : c'est la partie visible qui est nette ou floue. Flou de l'acteur :
      // 1er quartile du cercle de flou de ses sommets (un acteur dont un quart est net reste net)
      const vis = (s.points ?? []).filter((p) => { _q.copy(p).project(cam); return Math.abs(_q.x) <= 1 && Math.abs(_q.y) <= 1 && _q.z < 1; });
      const cocs = (vis.length >= 4 ? vis : [s.center]).map(cocOf).sort((x, y) => x - y);
      const c25 = cocs[Math.floor(cocs.length / 4)], c50 = cocs[cocs.length >> 1];
      const e = { object: s.object, gap: c25 + c50 * 1e-3, oof: THREE.MathUtils.smoothstep(c25, 0.5, 1.6) };
      entries.push(e);
      if (!sharp || e.gap < sharp.gap) sharp = e;
    }
    if (sharp) sharp.oof = 0; // l'acteur net n'est jamais traité comme flou
    return { entries, sharp: sharp?.object ?? null, plane: { distance: fz, range, cocK }, list };
  }
  const picking = new Picking(engine.camera, canvas);
  // Mouvement normal : raccord sans voile de 5,5 s entre deux chapitres du même lieu (fondu des acteurs et
  // mouvement de caméra) ; mouvement réduit : voile court à chaque frontière, aucun mouvement.
  const VEIL_PEAK = 0.88;
  // pic propre à une frontière : le chapitre entrant peut demander un voile plus couvrant (veilPeak), quand la coupe
  // relie deux lieux et deux plans très différents (fondu par la couleur du fond plutôt que coupe devinée)
  const veilPeakAt = (time) => {
    let best = VEIL_PEAK, bd = Infinity;
    for (let i = 1; i < timeline.starts.length; i++) {
      const d = Math.abs(time - timeline.starts[i]);
      if (d < bd) { bd = d; best = CHAPTERS[i].veilPeak ?? VEIL_PEAK; }
    }
    return best;
  };
  const veilOptions = (r) => (r ? { veilIn: 0.1, veilOut: 0.1, placeBlend: 0.2, overlap: 0 } : { veilIn: 1.0, veilOut: 0.8, placeBlend: 1.8, overlap: 5.5 });
  const timeline = new Timeline(CHAPTERS, veilOptions(reduced));

  // Calque des étiquettes 3D, de la barre d'échelle et de la mention de temps (src/ui/overlay.js)
  const overlay = createOverlay(document.body, { sequenceEl: $('chapter-sequence'), panelEl: $('column') });
  // Contexte donné aux chapitres (voir src/chapters/index.js).
  const ctx = {
    root: engine.root, style, camera: rig, picking, overlay: overlay.api, t, formatNumber,
    motion: reduced ? 0 : 1, reducedMotion: reduced,
    // shaders d'un objet préparé compilés en parallèle (KHR_parallel_shader_compile) : pas d'arrêt d'une seconde à
    // la première image du chapitre suivant ; ready() devient vrai quand ils sont prêts
    precompile(obj) {
      let done = false;
      const r = engine.renderer, prev = r.getRenderTarget();
      r.setRenderTarget(engine.post.sceneRT); // même variante de shader qu'au rendu (cible linéaire du post-traitement)
      r.compileAsync(obj, engine.camera, engine.scene).then(() => { done = true; }, () => { done = true; });
      r.setRenderTarget(prev);
      return () => done;
    },
  };
  // chapitre sortant d'un raccord sans voile : ses poses de caméra ne sont qu'enregistrées (départ du raccord),
  // ses étiquettes ne s'affichent pas
  ctx.outgoing = Object.create(ctx, { camera: { value: rig.outgoing }, overlay: { value: overlay.outgoing } });

  // Interface
  const transport = createTransport({ timeline, chapters: CHAPTERS });
  // Repère 3D (§7.2, #FFD166) : survol léger, sélection franche ; la mise au point suit la sélection.
  let hovered = [], selected = [];
  const highlight = (objs, v) => objs.forEach((o) => style.setHighlight(o, v));
  function setHovered(key) {
    highlight(hovered.filter((o) => !selected.includes(o)), 0);
    hovered = key ? picking.objectsFor(key) : [];
    highlight(hovered.filter((o) => !selected.includes(o)), 0.5);
    engine.invalidate();
  }
  let selectedKey = null;
  function setSelected(key) {
    selectedKey = key;
    highlight(selected, 0);
    selected = key ? picking.objectsFor(key) : [];
    highlight(hovered, 0.5);
    highlight(selected, 1);
    rig.setFocusObject(selected[0] ?? null);
    engine.invalidate();
  }
  const info = createInfoPanel({ chapters: CHAPTERS, timeline, onClose: () => { setSelected(null); refreshColumn(); } });
  // fiche ouverte : la table du code génétique (bureau) se replie en une ligne, pour laisser la place
  const openInfo = (key, role) => { codePanel.collapse(); info.open(key, role); setSelected(key); refreshColumn(); };
  const chapterPanel = createChapterPanel({ timeline, chapters: CHAPTERS, onSelectItem: openInfo });
  const fpsEl = $('fps');
  const motionNote = $('motion-note');
  const resume = $('resume');

  // Outils (phase D) : table du code génétique (colonne, ou plein écran sur écran étroit), « Ta séquence » (mode à
  // part : la visite se met en pause et reprend au même instant), simplifications assumées, glossaire, écran de fin
  const codePanel = createCodePanel({
    column: $('column'),
    onLayout: () => refreshColumn(),
    onOpen: () => { if (info.isOpen) info.close(); },
  });
  let resumeAfterSequence = false;
  const yourSequence = createYourSequence({
    onOpen() { resumeAfterSequence = timeline.playing; timeline.pause(); },
    onClose() { if (resumeAfterSequence) timeline.play(); resumeAfterSequence = false; },
  });
  // saut demandé par un panneau (« aller à ce moment », « voir dans la visite ») : la lecture s'arrête sur l'instant
  const jumpTo = ({ chapter, seconds = null }) => {
    timeline.pause();
    timeline.seek(seconds === null ? timeline.entryTime(chapter) : timeline.starts[chapter] + seconds);
    $('scrub').focus({ preventScroll: true });
  };
  const simplifications = createSimplificationsPanel({ chapters: CHAPTERS, onJump: jumpTo, onOpenSequence: () => yourSequence.show() });
  const glossary = createGlossaryPanel({ chapters: CHAPTERS, onJump: jumpTo });
  // opener : élément qui reprend le focus à la fermeture (« ? » quand on passe par la fenêtre d'aide)
  liveTools = { sequence: () => yourSequence.show(), glossary: () => glossary.show(), simplifications: () => simplifications.show() };
  const tourText = createTourTextPanel({ chapters: CHAPTERS, onJump: jumpTo });
  const openTool = (name, opener) => {
    if (name === 'code') { if (codePanel.isOpen) codePanel.hide(); else codePanel.show(); } else if (name === 'sequence') yourSequence.show(opener);
    else if (name === 'glossary') glossary.show(opener);
    else if (name === 'simplifications') simplifications.show(opener);
    else if (name === 'tourText') tourText.show(opener);
  };
  const endScreen = createEndScreen({
    column: $('column'), timeline,
    actions: {
      replay: () => { timeline.seek(0); timeline.play(); $('play').focus({ preventScroll: true }); }, // le bouton « Revoir » disparaît : focus sur la lecture
      code: () => codePanel.show(),
      sequence: () => yourSequence.show(),
      glossary: () => glossary.show(),
      simplifications: () => simplifications.show(),
    },
  });

  createKeyboard({
    timeline,
    onEscape() {
      if (codePanel.isDockedOpen) codePanel.hide();
      else if (info.isOpen) info.close();
      else if (rig.mode !== 'guided') rig.resume();
    },
    toggleFps() { fpsEl.hidden = !fpsEl.hidden; },
    open: openTool,
  });
  $('resume-btn').addEventListener('click', () => rig.resume());
  rig.onMode((m) => { resume.hidden = m !== 'free'; });

  // l'info-bulle ne propose pas d'ouvrir la fiche déjà ouverte
  picking.on('hover', (h) => { info.hover(h && info.isOpen && selectedKey === h.key ? null : h); setHovered(h?.key ?? null); });
  // l'infobulle suit le pointeur, pas la scène : on la masque dès que la caméra bouge (molette, glisser)
  canvas.addEventListener('wheel', () => info.hover(null), { passive: true });
  rig.controls.addEventListener('change', () => { if (rig.mode !== 'guided') info.hover(null); });
  // un clic ouvre la fiche : l'info-bulle « Cliquez pour en savoir plus » disparaît aussitôt
  picking.on('select', (s) => { info.hover(null); if (s) openInfo(s.key, picking.roleOf(s.key)); else info.close(); });

  // La colonne : quand une fiche est ouverte, le chapitre se replie (« Aller plus loin », « Dans la scène »)
  // et un fondu en bas signale le texte qui dépasse.
  const column = $('column'), chapterEl = $('chapter');
  // mise en page de la colonne, décidée une fois par chapitre (PLAN, revue C5) : 0 normal, 1 introduction repliée,
  // 2 compacte, 3 resserrée (écran étroit) ; à l'entrée du chapitre, le niveau le plus serré dont a besoin son étape
  // la plus longue (texte de chaque étape mesuré, avec une réserve d'une rangée de pastilles) : titre et
  // introduction ne bougent plus d'une étape à l'autre. Resserrée encore seulement si la place manque malgré tout,
  // jamais relâchée avant l'étape suivante.
  let colStep = null, colLevel = 0, colChapterKey = null, chapterLevel = 0, scrollBeat = false;
  const COL_RESERVE = 34;
  const MAX_LEVEL = () => (matchMedia('(max-width: 760px)').matches ? 3 : 2);
  function refreshColumn() {
    column.classList.toggle('has-info', info.isOpen);
    if (info.isOpen) $('chapter-more').open = false;
    requestAnimationFrame(() => {
      // quand la place manque (texte d'étape, liste « Dans la scène » et bandeau), l'introduction du chapitre se
      // replie, puis le panneau se resserre ; mesurée dépliée à chaque fois, dans la même image (pas de clignement ;
      // revue C5) ; écran étroit compris (revue C6 : texte d'étape rogné sous l'introduction)
      const wide = !info.isOpen;
      chapterEl.classList.remove('bare'); // (mesures sans le niveau « titre masqué », décidé plus bas)
      // 3 (écran étroit seulement, CSS) : sous-titre du chapitre masqué, titre plus petit : le texte de l'étape
      // reste entier (revue C6 J-13)
      const setLevel = (k) => { chapterEl.classList.toggle('tight', k >= 1); chapterEl.classList.toggle('compact', k >= 2); chapterEl.classList.toggle('squeezed', k >= 3); };
      // la réserve est mesurée pour de bon (marge basse provisoire) : un panneau qui tient n'a pas d'écart à lire
      const over = (reserve) => {
        chapterEl.style.paddingBottom = reserve ? `calc(${getComputedStyle(chapterEl).paddingBottom} + ${reserve}px)` : '';
        const o = chapterEl.scrollHeight - chapterEl.clientHeight > 4;
        chapterEl.style.paddingBottom = '';
        return o;
      };
      const step = `${timeline.index}:${chapterPanel.beat ?? ''}`;
      // niveau du chapitre : recalculé à l'entrée du chapitre, au changement de langue ou de taille d'écran
      const chapterKey = `${timeline.index}:${getLang()}:${innerWidth}x${innerHeight}`;
      if (wide && chapterKey !== colChapterKey) {
        colChapterKey = chapterKey;
        const keep = chapterPanel.beat, n = CHAPTERS[timeline.index]?.beats?.length ?? 0;
        chapterLevel = 0;
        for (let i = n ? 0 : -1; i < Math.max(n, 0); i++) {
          chapterPanel.setBeat(i);
          let k = 0;
          setLevel(0);
          while (k < MAX_LEVEL() && over(COL_RESERVE)) setLevel(++k);
          chapterLevel = Math.max(chapterLevel, k);
        }
        chapterPanel.setBeat(keep);
        colStep = null;
      }
      if (!wide) colLevel = 0;
      else if (step !== colStep) {
        colStep = step;
        colLevel = chapterLevel;
        setLevel(colLevel);
        while (colLevel < MAX_LEVEL() && over(0)) setLevel(++colLevel);
        // nouvelle étape : son texte revient dans le panneau (panneau défilé vers « Aller plus loin » ou les
        // simplifications, il restait hors de vue ; revue D5 passe 2)
        scrollBeat = true;
      } else {
        setLevel(colLevel);
        while (colLevel < MAX_LEVEL() && over(0)) setLevel(++colLevel);
      }
      setLevel(colLevel);
      // écran étroit, niveau 3, texte de l'étape encore coupé par le bas du panneau : titre du chapitre masqué à
      // l'œil (gardé pour les lecteurs d'écran ; le chapitre reste lisible sur la piste et dans la ligne d'étape).
      // Mesuré panneau défilé en haut : fonction de l'étape, de la langue et de la taille d'écran (D4)
      if (wide && colLevel >= 3 && !$('chapter-beat').hidden) {
        const bt = $('beat-text'), top = chapterEl.getBoundingClientRect().top - chapterEl.scrollTop;
        if (bt.getBoundingClientRect().bottom - top > chapterEl.clientHeight - 4) chapterEl.classList.add('bare');
      }
      if (scrollBeat && wide && !$('chapter-beat').hidden) {
        scrollBeat = false;
        const box = chapterEl.getBoundingClientRect(), bb = $('chapter-beat').getBoundingClientRect();
        const bt = $('beat-text').getBoundingClientRect();
        // haut de l'étape caché, ou bas de son texte sous le fondu : l'étape remonte en haut du panneau
        if (bb.top < box.top + 4 || bt.bottom > box.bottom - 24) chapterEl.scrollTop += bb.top - box.top - 8;
      }
      for (const elx of [chapterEl, $('info')]) {
        const over = elx.scrollHeight - elx.clientHeight - elx.scrollTop > 4;
        elx.classList.toggle('overflowing', over);
      }
      // rangée « Dans la scène » / « Simplifications » dont la ligne de titre passe sous le bas du panneau : masquée
      // entière plutôt que fantôme dans le fondu (revue C6 R-15) ; elle revient quand on fait défiler le panneau
      // (« Aller plus loin » aussi : coupé à mi-hauteur en écran étroit, revue D5 passe 3)
      const bottom = chapterEl.getBoundingClientRect().bottom - 6;
      for (const d of [$('chapter-more'), $('scene-items'), $('chapter-cheats')]) {
        d.classList.remove('clipped');
        const sum = d.querySelector('summary');
        if (!d.hidden && sum && sum.getBoundingClientRect().bottom > bottom) d.classList.add('clipped');
      }
    });
  }
  chapterEl.addEventListener('scroll', refreshColumn, { passive: true });
  $('info').addEventListener('scroll', refreshColumn, { passive: true });
  for (const d of [$('chapter-more'), $('scene-items'), $('info-more')]) {
    d.addEventListener('toggle', () => {
      refreshColumn();
      // texte déplié : on remonte son titre en haut du panneau, pour que le plus de texte possible sorte du
      // fondu du bas (le fondu ne reste que s'il y a encore à lire, et disparaît en fin de défilement)
      if (d.open) requestAnimationFrame(() => {
        const box = d.closest('.chapter, .info');
        if (!box) return;
        const top = d.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8;
        box.scrollTo({ top: Math.min(top, box.scrollHeight - box.clientHeight), behavior: reduced ? 'auto' : 'smooth' });
      });
    });
  }

  // liste « Dans la scène » : toujours celle du chapitre courant (timeline.index), jamais celle d'un chapitre qui
  // entre ou sort pendant un raccord (en arrière, le chapitre précédent rentre en scène comme sortant)
  let itemsSig = '';
  const refreshItems = () => {
    const list = itemsOf(timeline.index), sig = list.map((it) => it.key).join('|');
    if (sig !== itemsSig) { itemsSig = sig; chapterPanel.setItems(list); }
    // (relu à chaque relecture de la liste, chaque seconde : le bandeau de séquence peut apparaître ou disparaître)
    refreshColumn();
  };
  // changement de chapitre : « Simplifications assumées » se referme (liste propre à chaque chapitre ; « Aller plus
  // loin » reste comme le lecteur l'a laissé ; revue D5 passe 2)
  timeline.on('chapter', () => { $('chapter-cheats').open = false; chapterPanel.render(); refreshItems(); refreshColumn(); });
  // Chaque objet posé dans la scène par un chapitre porte sa portée (rang du chapitre) : pendant un raccord
  // sans voile, deux chapitres sont en scène et chacun ne retire que ce qui lui appartient.
  let rootBefore = null;
  // objets de la liste « Dans la scène » : ceux du chapitre courant seulement (pas ceux du sortant d'un raccord),
  // et seulement s'ils sont montrés (objet et parents visibles ; instance d'échelle non nulle)
  // et dans le champ de la caméra (cône de vision, à moins de ITEMS_DEPTH : au-delà, le brouillard l'efface)
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const _itemM = new THREE.Matrix4(), _frustum = new THREE.Frustum(), _itemS = new THREE.Sphere();
  const ITEMS_DEPTH = 48; // plans les plus larges : sujet à ≈ 40 unités (brouillard compensé sur les sujets)
  // sphère englobante d'un objet (non instancié) ou d'une instance : dans le cône de vision et assez près
  // (petit objet : son centre dans l'image ; une sphère qui ne fait qu'effleurer le bord ne compte pas)
  const _itemC = new THREE.Vector3();
  const sphereIn = () => {
    if (!_frustum.intersectsSphere(_itemS) || _itemS.center.distanceTo(engine.camera.position) - _itemS.radius >= ITEMS_DEPTH) return false;
    if (_itemS.radius >= 8) return true;
    _itemC.copy(_itemS.center).project(engine.camera);
    return Math.abs(_itemC.x) <= 0.97 && Math.abs(_itemC.y) <= 0.97 && _itemC.z < 1;
  };
  // objet moyen dont le centre sort de l'image : compté s'il en reste au moins 40 % (sommets relus, ≤ 64) dans
  // l'image (molécule qui s'en va, encore bien visible ; revue C5 passe 3)
  const partlyIn = (o) => {
    const pos = o.geometry.attributes.position;
    if (!pos || !_frustum.intersectsSphere(_itemS) || _itemS.center.distanceTo(engine.camera.position) - _itemS.radius >= ITEMS_DEPTH) return false;
    const step = Math.max(1, Math.floor(pos.count / 64));
    let n = 0, k = 0;
    for (let v = 0; v < pos.count; v += step, n++) {
      _itemC.fromBufferAttribute(pos, v).applyMatrix4(o.matrixWorld).project(engine.camera);
      if (Math.abs(_itemC.x) <= 0.97 && Math.abs(_itemC.y) <= 0.97 && _itemC.z < 1) k++;
    }
    return n > 0 && k >= 0.4 * n;
  };
  const inView = (o) => {
    const g = o.geometry;
    if (!g) return true;
    // sphère de la géométrie seule (jamais celle de l'objet instancié, que garde le rendu) : même image qu'on lise
    // ou qu'on saute
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (o.isInstancedMesh) return true; // instance par instance, plus bas
    _itemS.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    if (!sphereIn()) return partlyIn(o);
    // grand objet (fibre, membrane) : au moins un de ses sommets (≤ 256 relus) dans le champ et assez près
    const pos = g.attributes.position;
    if (_itemS.radius < 8 || !pos) return true;
    const step = Math.max(1, Math.floor(pos.count / 256));
    for (let v = 0; v < pos.count; v += step) {
      _itemP.fromBufferAttribute(pos, v).applyMatrix4(o.matrixWorld);
      if (_frustum.containsPoint(_itemP) && _itemP.distanceTo(engine.camera.position) < ITEMS_DEPTH) return true;
    }
    return false;
  };
  const _itemP = new THREE.Vector3();
  const _itemW = new THREE.Matrix4();
  const instanceIn = (o) => { _itemS.copy(o.geometry.boundingSphere).applyMatrix4(_itemW.multiplyMatrices(o.matrixWorld, _itemM)); return sphereIn(); };
  const itemsOf = (i) => {
    const keys = new Set();
    const cam = engine.camera;
    cam.updateMatrixWorld();
    _frustum.setFromProjectionMatrix(_itemM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const [o, k] of picking.entries) {
      if (picking.scopeOf(o) !== i || !shown(o) || !inView(o)) continue;
      // instance d'échelle non nulle et dans le champ
      const on = (j) => { o.getMatrixAt(j, _itemM); return Math.abs(_itemM.determinant()) > 1e-12 && instanceIn(o); };
      if (!o.isInstancedMesh) { keys.add(typeof k === 'string' ? k : k(-1)); continue; }
      for (let j = 0; j < o.count; j++) {
        if (!on(j)) continue;
        if (typeof k === 'string') { keys.add(k); break; }
        keys.add(k(j));
      }
    }
    return picking.items().filter((it) => keys.has(it.key));
  };
  timeline.on('beforeenter', (i) => { rootBefore = new Set(engine.root.children); picking.scope = i; });
  timeline.on('enter', (i) => {
    for (const o of engine.root.children) if (!rootBefore?.has(o)) o.userData.chapterScope = i;
    rootBefore = null;
    // ordre des chapitres dans la scène = ordre du récit, quel que soit l'ordre d'entrée (en arrière, le sortant
    // entre après l'entrant) : même ordre de dessin des objets translucides, donc même image (tri stable)
    engine.root.children.sort((p, q) => (p.userData.chapterScope ?? -1) - (q.userData.chapterScope ?? -1));
    picking.scope = null;
    refreshItems();
    refreshColumn();
  });
  timeline.on('exit', (i) => {
    const mine = (o) => picking.scopeOf(o) === i;
    if (hovered.some(mine)) setHovered(null);
    if (selected.some(mine) || !timeline.live.length) { setSelected(null); info.close(); }
    info.hover(null);
    picking.clear(i);
    // sécurité : rien de ce chapitre ne doit lui survivre (ni rien du tout si plus aucun n'est en scène)
    for (const child of [...engine.root.children]) {
      if (!timeline.live.length || child.userData.chapterScope === i) engine.root.remove(child);
    }
    refreshItems();
  });
  timeline.on('play', (p) => { if (p) motionNote.hidden = true; });

  onLangChange(() => {
    needsSync = true; // étiquettes 3D écrites par les chapitres dans la nouvelle langue
    chapterPanel.render();
    info.render();
    info.hover(null);
    transport.refresh();
    codePanel.render();
    yourSequence.render();
    simplifications.render();
    glossary.render();
    tourText.render();
    endScreen.render();
  });

  // Cadrage : l'acteur net se place du côté opposé au panneau de texte (§5.3).
  // Zones de l'écran couvertes par l'interface (NDC) : la recherche de plans évite d'y mettre un acteur.
  let wasNarrow = null;
  // bas de l'encadré d'échelle sur écran étroit, facteur de temps compris (deux lignes : facteur, puis trait)
  const NARROW_SCALE_BOTTOM = 106;
  // largeur réservée à l'encadré d'échelle sur grand écran (px ; la plus longue note mesurée : ≈ 545 px)
  const SCALE_RESERVE = 560;
  // bords de la barre d'échelle (repli si elle est cachée)
  const scaleRect = () => { const e = document.querySelector('.scalebar'); const r = e?.getBoundingClientRect(); return r && r.height > 0 ? r : null; };
  const scaleTop = (fallback) => (scaleRect() ? scaleRect().top - 8 : fallback);
  const scaleBottom = (fallback) => (scaleRect() ? Math.max(56, scaleRect().bottom + 8) : fallback);
  let scaleZone = null, labelZones = [];
  function updateLayout() {
    const W = window.innerWidth, H = window.innerHeight;
    engine.setSize(W, H);
    if (capture) {
      // capture : zone libre = le cadre sûr au-dessus du bandeau de séquence, lui-même posé sur la bande des sous-titres
      const g = captureGeometry(capture.format, W, H), root = document.documentElement.style;
      root.setProperty('--cap-side', `${g.left}px`);
      root.setProperty('--cap-top', `${g.top}px`);
      root.setProperty('--cap-seq-bottom', `${H - g.seqBottom}px`);
      rig.setFraming(g.framing);
      rig.setUiZones(g.cameraZones);
      labelZones = g.zones;
      engine.invalidate();
      return;
    }
    const narrow = W <= NARROW;
    const toNdc = (r) => [(r.left / W) * 2 - 1, 1 - (r.bottom / H) * 2, (r.right / W) * 2 - 1, 1 - (r.top / H) * 2];
    const tr = $('transport').getBoundingClientRect();
    const zones = [toNdc(tr), toNdc(document.querySelector('.top-actions').getBoundingClientRect()),
      toNdc(document.querySelector('.top-left').getBoundingClientRect())];
    if (!narrow) {
      const col = column.getBoundingClientRect();
      // toute la bande de la colonne : sa hauteur varie avec le texte et la fiche
      zones.push(toNdc({ left: col.left, right: col.right, top: col.top, bottom: tr.top }));
      // encadré d'échelle (en bas à droite) : zone de l'interface comme l'en-tête (revue D5) ; largeur réservée pour
      // la plus longue note de temps (le texte change d'un chapitre à l'autre ; cadrage déterministe)
      // (zone de la caméra seulement : les étiquettes s'écartent de l'encadré réel, mesuré à chaque image, overlay.js)
      const sr = scaleRect();
      scaleZone = toNdc({ left: Math.min(sr ? sr.left - 8 : W, W - 24 - SCALE_RESERVE), right: W - 16, top: scaleTop(tr.top - 48), bottom: tr.top });
      zones.push(scaleZone);
      const left = col.right + 24, right = W - 24, top = 64, bottom = tr.top - 16;
      // zone libre des plans fixes (mouvement réduit) : au-dessus de la barre d'échelle (en bas à droite)
      rig.setFraming({ x: ((left + right) / 2 / W) * 2 - 1, y: 1 - ((top + bottom) / 2 / H) * 2, rect: toNdc({ left, right, top, bottom: Math.min(bottom, scaleTop(tr.top - 48)) }) });
    } else {
      const col = column.getBoundingClientRect();
      // haut du panneau à sa hauteur maximale (CSS max-height) : le cadrage ne dépend pas de la longueur du
      // texte de l'étape affichée au moment du calcul (plans fixes, mouvement réduit)
      const mh = getComputedStyle(column).maxHeight; // « 36% » : de la hauteur de la fenêtre (panneau fixe)
      const maxH = mh.endsWith('%') ? (parseFloat(mh) / 100) * H : parseFloat(mh);
      const colTop = Number.isFinite(maxH) ? Math.min(col.top, col.bottom - maxH) : col.top;
      zones.push(toNdc({ left: 0, right: W, top: colTop, bottom: tr.top }));
      // encadré d'échelle (en haut, sous les boutons) à sa hauteur maximale : facteur de temps sur sa ligne, au-dessus
      // du trait (ui.css) ; zone réservée qu'il soit affiché ou non au moment du calcul (cadrage déterministe)
      const scaleBand = { left: 0, right: W, top: 56, bottom: NARROW_SCALE_BOTTOM };
      zones.push(toNdc(scaleBand));
      // zone libre des plans cadrés (fitShot, plans fixes) : sous l'encadré d'échelle, au-dessus du panneau, à 32 px
      // des bords gauche et droit : un point cadré n'est jamais dans la bande où son étiquette s'efface (24 à 32 px du
      // bord, overlay.js). Cible guidée : milieu de la bande entre l'en-tête et le panneau (la viser au centre de la
      // zone libre, plus bas, fait passer la Pol II de la transcription sous le panneau, 66–71 s : mesuré, revue C2 passe 5)
      const top = Math.max(scaleBand.bottom + 8, scaleBottom(0)), bottom = colTop - 8;
      rig.setFraming({ x: 0, y: 1 - ((56 + colTop) / 2 / H) * 2, rect: toNdc({ left: 32, right: W - 32, top, bottom }) });
    }
    rig.setUiZones(zones);
    labelZones = zones.filter((z) => z !== scaleZone);
    // « Dans la scène » ouvert par défaut sur grand écran, replié sur écran étroit
    if (narrow !== wasNarrow) { $('scene-items').open = !narrow; wasNarrow = narrow; }
    refreshColumn();
    engine.invalidate();
  }
  // Après un redimensionnement (stable 250 ms), les chapitres recalculent plans et décor pour l'image réelle.
  let relayoutTimer = 0;
  window.addEventListener('resize', () => {
    updateLayout();
    clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(() => {
      for (const i of timeline.live) CHAPTERS[i].relayout?.(i === timeline.index ? ctx : ctx.outgoing);
      needsSync = true;
      engine.invalidate();
    }, 250);
  });

  function applyMotion(r) {
    reduced = r;
    ctx.motion = r ? 0 : 1;
    ctx.reducedMotion = r;
    rig.reducedMotion = r;
    Object.assign(timeline.options, veilOptions(r));
    stops = makeStops(); // instants d'entrée des chapitres : voiles du mode choisi
    needsSync = true;
  }
  if (!capture) motionQuery.addEventListener('change', (e) => applyMotion(e.matches));

  // Raccord sans voile : fondu des objets de chaque chapitre selon sa présence, et mouvement de caméra.
  function applyPresence(present) {
    const by = new Map(present.map((p) => [p.index, p.presence]));
    for (const o of engine.root.children) {
      const i = o.userData.chapterScope;
      // noPresence : objets qu'un chapitre entrant reprend à l'identique du sortant (raccord exact ; le sortant
      // cache sa copie) : pleinement présents, sans fondu croisé de deux copies superposées
      if (i === undefined || o.userData.noPresence) continue;
      const k = by.get(i) ?? 1;
      if (o.userData.presence !== k) { style.setPresence(o, k); o.userData.presence = k; }
    }
    const cur = present[present.length - 1];
    rig.setBridge(present.length > 1 ? { elapsed: cur.elapsed, window: timeline.options.overlap } : null);
  }

  // Mouvement réduit (§5.4) : chaque étape se lance au clic. La lecture s'arrête CUT s avant chaque frontière
  // d'étape ou de chapitre ; à une frontière d'étape, le chapitre change de plan d'un coup, sous un voile de 2 × CUT
  // (fonction pure du temps). Les frontières de chapitre ont déjà leur voile (veilOut = CUT).
  const CUT = 0.1;
  // demi-durée du voile d'une ellipse interne à un chapitre (chapter.ellipses)
  // ellipse déclarée : voile plein (1) à l'instant de la coupe, 1,4 s en tout (revue C6 : coupe devinée sous 0,88)
  const ELLIPSIS_HALF = 0.7;
  const chapterStarts = new Set(timeline.starts.slice(1));
  const beatTimes = [...new Set(CHAPTERS.flatMap((c, i) => (c.beats ?? []).map((b) => timeline.starts[i] + b.at * c.duration)))]
    .filter((g) => g > 0 && !chapterStarts.has(g));
  // arrêts (src/core/reduced-stops.js) : avant chaque frontière ; partie du voile d'une frontière, la lecture
  // s'arrête à l'entrée de l'étape suivante (voile levé) au lieu de la franchir jusqu'à l'arrêt d'après
  const makeStops = () => buildStops(beatTimes, [...chapterStarts], (g) => timeline.entryTime(timeline.starts.indexOf(g)), CUT);
  let stops = makeStops();
  const cutVeil = (time) => {
    let v = 0;
    for (const g of beatTimes) v = Math.max(v, 1 - THREE.MathUtils.smoothstep(Math.abs(time - g), 0, CUT));
    return v;
  };
  function tick(dt) {
    const before = timeline.time;
    timeline.tick(dt);
    if (!reduced || !timeline.playing) return;
    const stop = stopAfter(stops, before);
    if (stop !== undefined && timeline.time >= stop) { timeline.seek(stop); timeline.pause(); }
  }

  // Boucle : l'image est une fonction du temps de la ligne de temps (sauf caméra libre).
  let needsSync = true;
  let lastSynced = -1;
  let labelExtra = null; // capture : zones des incrustations de la vidéo, évitées par les étiquettes
  let capturePose = null;
  let lastItemsAt = '', itemsDue = false, lastBeat = '';
  let liveMode = '';
  let firstFrame = true;
  function step(dt) {
    // repère de mesure : première image de la visite (performance.getEntriesByName('first-frame'))
    if (firstFrame) { firstFrame = false; performance.mark('first-frame'); }
    if (!transport.scrubbing) tick(dt);
    if (needsSync || timeline.time !== lastSynced) {
      overlay.begin();
      // raccord sans voile : étiquettes et bandeau du chapitre sortant effacés en 0,4 s
      const outP = timeline.presenceAt(timeline.time).find((p) => p.outgoing);
      overlay.setOutgoingFade(outP ? 1 - THREE.MathUtils.smoothstep(outP.elapsed, 0, 0.4) : 0);
      const loc = timeline.sync(ctx);
      const bi = beatIndex(loc.chapter, loc.local);
      // « Dans la scène » relu à chaque étape et chaque seconde : ce qui est montré change (objets qui entrent ou
      // sortent, pré-ARNm → ARNm) ; la liste n'est reconstruite que si elle change
      const sig = `${loc.chapter.id}:${bi}:${Math.floor(timeline.time)}`;
      if (sig !== lastItemsAt) { lastItemsAt = sig; itemsDue = true; }
      // texte de l'étape annoncé aux lecteurs d'écran en pause et au pas à pas, pas en continu pendant la lecture
      const live = timeline.playing ? 'off' : 'polite';
      if (live !== liveMode) { liveMode = live; $('chapter-beat').setAttribute('aria-live', live); $('chapter-title').setAttribute('aria-live', live); }
      chapterPanel.setBeat(bi);
      if (`${loc.chapter.id}:${bi}` !== lastBeat) { lastBeat = `${loc.chapter.id}:${bi}`; refreshColumn(); }
      applyPresence(timeline.presenceAt(timeline.time));
      engine.ambience.apply(timeline.placeWeights(timeline.time));
      // pic du voile à 0,88 : la coupe se devine sous le voile au lieu d'un aplat opaque
      // mouvement réduit : coupes internes d'une étape (plans fixes successifs), fondues comme les autres
      let sub = 0, ell = 0;
      if (reduced) for (const c of loc.chapter.reducedCuts?.() ?? []) sub = Math.max(sub, 1 - THREE.MathUtils.smoothstep(Math.abs(loc.seconds - c), 0, CUT));
      // ellipses d'un chapitre (secondes) : coupe sous voile plein, dans les deux modes (saut de temps déclaré)
      for (const c of loc.chapter.ellipses ?? []) ell = Math.max(ell, 1 - THREE.MathUtils.smoothstep(Math.abs(loc.seconds - c), 0, ELLIPSIS_HALF));
      engine.veil = Math.max(ell, veilPeakAt(timeline.time) * Math.max(timeline.veilAt(timeline.time), reduced ? Math.max(cutVeil(timeline.time), sub) : sub));
      engine.grainTime = reduced || capture ? 0 : timeline.time; // capture : grain figé (un grain neuf par image est incompressible en vidéo)
      lastSynced = timeline.time;
      needsSync = false;
      engine.invalidate();
    }
    // le chapitre suivant construit ses géométries à l'avance, par tranches de 3 ms (pas d'à-coup à l'entrée)
    const nx = timeline.index + 1;
    if (nx < CHAPTERS.length && timeline.time > timeline.starts[nx] - 8) CHAPTERS[nx].prepare?.(ctx, 3);
    engine.scene.updateMatrixWorld(); // sujets à jour avant le cadrage : une seule passe après un saut
    capturePose?.poseBefore(engine.camera); // capture : cadrage de la vidéo (zoom, recentrage), src/ui/capture.js
    if (rig.update(timeline.time, dt)) engine.invalidate();
    capturePose?.poseAfter(engine.camera);
    engine.focusPoint.copy(rig.focusPoint);
    engine.focusRange = rig.focusRange;
    if (itemsDue) { itemsDue = false; refreshItems(); } // après le cadrage : ce que montre la caméra à cet instant
    overlay.api.veil = engine.veil;
    overlay.render(engine.camera, rig.focusPoint, labelExtra ? labelZones.concat(labelExtra()) : labelZones);
    // codon lu à cet instant (bandeau du chapitre courant) : table du code génétique ; écran de fin au bout de la piste
    codePanel.setCurrent(overlay.codon, timeline.playing);
    if (endScreen.update({ toolOpen: codePanel.isDockedOpen })) refreshColumn();
    { const f = focusState(); style.setFocus(f.entries, f.sharp, f.plane); closeState(f.list); }
    picking.update();
    transport.update();
  }
  engine.onFrame(step);
  // qualité adaptative : seulement en lecture (en pause, l'image à l'instant t ne change pas)
  engine.canAdapt = () => timeline.playing && !transport.scrubbing;

  setInterval(() => {
    if (fpsEl.hidden) return;
    fpsEl.textContent = t('ui.fps', { fps: engine.fps, tier: engine.tier, dpr: engine.dpr.toFixed(2) });
  }, 500);

  if (!capture) document.addEventListener('visibilitychange', () => (document.hidden ? engine.stop() : engine.start()));

  chapterPanel.render();
  updateLayout();
  // lien vers les directions artistiques : outil de travail, seulement avec ?debug (pas sur la page servie au public,
  // même en développement ; revue D5 passe 2)
  if (new URLSearchParams(location.search).has('debug')) $('art-link').hidden = false;
  if (capture) {
    // capture : pas de boucle d'animation ni de lecture ; chaque image est demandée par __capture.frame(t)
    const beatTitle = (c, b) => t(`chapters.${c.id}.beats.${b.id}.title`, b.params && Object.fromEntries(Object.entries(b.params).map(([n, v]) => [n, typeof v === 'number' ? formatNumber(v) : v])));
    window.__capture = installCaptureApi({
      format: capture.format, timeline, chapters: CHAPTERS, engine, style, rig, beatTitle,
      renderAt(time) { timeline.pause(); timeline.seek(time); step(0); engine.render(); },
      // étiquettes replacées (même instant) une fois les incrustations posées
      relabel() { step(0); },
    });
    labelExtra = () => window.__capture.overlayZones();
    capturePose = window.__capture;
    return;
  }
  engine.start();
  // mouvement réduit : la consigne s'affiche 6 s (puis elle masquerait la barre d'échelle), ou jusqu'à la lecture
  if (reduced) { motionNote.hidden = false; setTimeout(() => { motionNote.hidden = true; }, 6000); }
  else requestAnimationFrame(() => timeline.play());

  // Outils de vérification (développement, ou ?debug) : même instant => même image.
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
    window.__app = {
      timeline, engine, rig, picking, style, overlay, focusState,
      seek: (time, render = true) => { timeline.pause(); timeline.seek(time); step(0); if (render) engine.render(); },
      /** Une image de lecture : avance de dt secondes (horloge de la ligne de temps) puis rend. */
      advance: (dt) => { step(dt); engine.render(); },
      /** Empreinte FNV-1a des pixels de l'image rendue maintenant. */
      hash() {
        step(0);
        engine.render();
        const gl = engine.renderer.getContext();
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let x = 0x811c9dc5;
        for (let i = 0; i < px.length; i++) { x ^= px[i]; x = Math.imul(x, 0x01000193); }
        return (x >>> 0).toString(16);
      },
    };
    import('./core/debug.js').then((m) => m.installDebug(window.__app));
  }
}

start();
