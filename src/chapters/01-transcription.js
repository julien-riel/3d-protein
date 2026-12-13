// Chapitre 1 — Transcription (noyau). L'ARN polymérase II se pose sur le promoteur du gène INS (boîte TATA,
// +1), ouvre la double hélice, lit le brin matrice de 3′ vers 5′ et construit l'ARN de 5′ vers 3′, un
// nucléotide à la fois, par complémentarité (U en face de A). Gros plan sur les premiers appariements, puis
// recul sur le transcrit qui s'allonge : exon 1, puis début de l'intron 1 (pré-ARNm, jamais l'ARNm mature).
// Séquences : src/data (GENE, transcrit primaire) ; docs/SCIENCE.md §1, §3 étape 1, §5.3.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { createRng, drift3, hash32 } from '../core/rng.js';
import { easeInOut, smoothstep } from '../core/math.js';
import { fact } from '../data/facts.js';
import { GENE } from '../data/insulin.js';
import {
  createTranscriptionComplex, transcriptionDnaSequence, BASE_ROLE, instanceColor, TRANSCRIPT_SHOWN_NT, DENSE,
  PURINE_RADIUS_NM, PYRIMIDINE_RATIO, nm, SCENE_UNITS_PER_NM,
} from '../molecules/index.js';
import { nucleotideGeometry, setInstance, smooth01, disposeObject } from '../molecules/util.js';
import { preparePolIIGeometries } from '../molecules/polymerase.js';
import { GENE_UPSTREAM, GENE_DOWNSTREAM, GENE_SHOT, GENE_RNA_TAIL, GENE_CUT, GENE_MARKS, TAG_OFF, createGeneArms, geneDrift, toGeneFrame, polBall, geneFit, transcriptEndShot } from './gene-scene.js';

const DURATION = 42;
const N_MAX = TRANSCRIPT_SHOWN_NT; // exon 1 (42 nt) puis le début de l'intron 1
const N_SLOW = 10;                 // nucléotides ajoutés au ralenti, en gros plan

// Temps forts (secondes) ; `at` des beats = fraction de la durée
const S = { promoter: 0, open: 6.5, pairing: 11, elongate: 24.5, transcript: 33 };
const POL_CONTEXT = 0.6; // atténuation de la Pol II pendant les étapes « bulle » et « une base à la fois »
const BEATS = Object.values(S);
const STEP = (S.elongate - S.pairing) / N_SLOW; // ≈ 1,35 s par nucléotide au ralenti
const NTP_NAMED = 3; // pas où le NTP en vol est nommé
const FLY = 0.55;  // part du pas : vol du NTP jusqu'au site actif
const TRANS = 0.7; // part du pas : début de la translocation (avancée d'un pb)

/** Nombre (réel) de nucléotides incorporés à l'instant s : ralenti, puis accéléré, puis arrêt à N_MAX. */
export function transcribedAt(s) {
  if (s < S.pairing) return 0;
  if (s < S.elongate) return Math.min(N_SLOW, (s - S.pairing) / STEP);
  return Math.min(N_MAX, N_SLOW + (N_MAX - N_SLOW) * easeInOut((s - S.elongate) / (S.transcript - 0.5 - S.elongate)));
}

/**
 * État du complexe à l'instant s (fonction pure) : arrivée de la Pol II, fermeture de la pince, ouverture de la
 * bulle, nucléotide k en cours d'ajout (vol du NTP, incorporation, translocation).
 */
export function transcriptionState(s) {
  const nf = transcribedAt(s);
  let k = Math.floor(nf), u = nf - k;
  if (k >= N_MAX) { k = N_MAX; u = 0; }
  const before = s < S.pairing; // rien n'est encore transcrit
  const flying = !before && k < N_MAX && u < FLY;
  return {
    polDrop: 1 - easeInOut(smoothstep(0.6, 5.2, s)),   // 1 : Pol II au-dessus ; 0 : posée sur le promoteur
    clamp: smoothstep(S.open, S.open + 2, s),
    bubbleOpen: smoothstep(S.open + 1.4, S.open + 3.8, s),
    k, u, flying,
    transcribed: before || flying || k >= N_MAX ? k : k + 1,
    translocation: before || flying || k >= N_MAX ? 1 : smooth01((u - TRANS) / (1 - TRANS)),
    fly: flying ? smooth01(u / FLY) : 1,
    rate: s < S.elongate ? 1 / STEP : (N_MAX - N_SLOW) / (S.transcript - 0.5 - S.elongate), // nt/s à l'écran (moyen)
  };
}

// valeurs insérées dans les textes des temps forts (src/data)
const BEAT_PARAMS = {
  promoter: { tata: `−${-GENE.tataBox.from}` },
  elongate: { hybrid: fact('rnaDnaHybridLength').range.join('–') },
  transcript: { exon: String(GENE.segments[0].length), donor: GENE.segments[1].donorRna.slice(0, 2) },
};

const RNA_LETTER = { A: true, U: true, G: true, C: true }; // N (intérieur inconnu d'un intron) : pas de lettre
const COMPLEMENT_DNA = { A: 'T', T: 'A', G: 'C', C: 'G', N: 'N' };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

let b = null;   // objets du chapitre (enter → exit)
let pre = null; // objets construits à l'avance par prepare() (repris par enter)

// complexe : Pol II, ADN du gène (TATA … +1 … exon 1 … intron 1), ARN naissant (sans coiffe : chapitre 2) ;
// la sortie de l'ARN remonte au-dessus de la polymérase pour rester lisible depuis l'avant ; elle prolonge le canal
// de sortie (≈ z −4,7 au bout du chemin de transcriptPath) sans revenir vers la caméra (pas d'épingle au bout 5′).
// Puis elle passe à l'horizontale au-dessus de la Pol II : les bases (côté +y du chemin) restent tournées vers la
// caméra, placée au-dessus ; sur un tronçon vertical, elles seraient cachées derrière le squelette
function buildComplex(style) {
  return createTranscriptionComplex(style, {
    upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM, maxTranscript: N_MAX, cap: false, cutaway: CUT, finish: 'broad', // coque vue de près
    rnaTail: GENE_RNA_TAIL,
  });
}

function buildDecor(ctx, views) {
  return ctx.style.createDecor({
    seed: 1103, center: [0, 0, 0], crowd: 90, views,
    foreground: (ctx.camera.camera?.aspect ?? 1.6) < 1 ? 0 : 3,
    avoid: [{ center: toGeneFrame([0, 0.5, -0.5]), radius: 6 }, { center: toGeneFrame([-1, 3, -1]), radius: 3.5 }],
  });
}

// vecteurs réservés (aucune allocation par image)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _g = new THREE.Vector3();
const _e = new THREE.Vector3(), _f = new THREE.Vector3();
const _dr = [0, 0, 0];

const CUT = GENE_CUT; // coupe de la Pol II, ouverte vers les caméras des plans rapprochés

function buildShots(ctx) {
  // plans : promoteur (raccord avec le chapitre 0), ouverture, gros plan sur la base appariée vue d'au-dessus du
  // sillon, recul sur l'élongation, plan d'ensemble du transcrit (exon 1 puis début de l'intron 1). Cibles et
  // directions données dans le repère du gène, puis tournées dans celui de la scène (GENE_FRAME).
  const key = (at, target, dir, dist) => ({ at, target: toGeneFrame(target), dir: v3(...toGeneFrame(dir)).normalize().toArray(), dist });
  const shots = [
    { at: S.promoter, target: GENE_SHOT.target, dir: GENE_SHOT.dir, dist: GENE_SHOT.dist },
    key(S.promoter + 0.8, [0.3, 0.6, 0], [0.18, 0.38, 1], 9.5), // départ tôt : pas d’image figée au raccord
    key(S.open, [0.1, 0.1, 0], [0.25, 0.45, 1], 7.5),
    key(S.pairing - 1.2, [0.1, 0.05, 0.05], [0.06, 1, 0.32], 4.6),
    // élongation puis transcrit entier : plans cadrés (fitShot) sur la Pol II, l'hybride et le transcrit jusqu'à son
    // bout 5′, dans la zone libre de l'image (avant : cibles fixes, Pol II et hybride dans le coin bas droit, sous le
    // panneau sur écran étroit ; revue D5)
    // (le chemin entier dès l'élongation : l'ARN qui sort par le canal reste dans l'image jusqu'à son bout 5′)
    // (écran étroit : départ 1,6 s avant l'étape : l'hybride, hors du gros plan, est cadré au changement de texte)
    { at: S.elongate + ((ctx.camera.camera?.aspect ?? 1.6) < 1 ? -1.6 : 0.4), ...geneFit(ctx, [...polBall(0.8), GENE_MARKS.hybrid, GENE_MARKS.rnaMid, GENE_MARKS.rna5], [0.28, 0.55, 1], 10, 14) },
    { at: S.transcript, ...geneFit(ctx, [...polBall(0.8), GENE_MARKS.hybrid, GENE_MARKS.rnaMid, GENE_MARKS.rna5], [0.3, 0.45, 1], 10, 14) },
    // lente avancée (direction voisine) : pas d'image figée en fin de chapitre ; = premier plan du chapitre 2
    { at: S.transcript + 4.5, ...transcriptEndShot(ctx) },
  ];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { shots, views };
}

export default {
  ...manifestEntry('transcription'),
  duration: DURATION,
  // temps forts : texte du panneau (chapters.transcription.beats.<id>.title | text)
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id] })),
  // simplifications assumées (molecules.cheat.<id>)
  cheats: ['transcriptionFactorsHidden', 'polIIStylized', 'ntpStylized', 'rnaDnaHybrid', 'bubbleWidth', 'nucleotideBeads', 'rnaStretched', 'capLater', 'transcriptShort', 'chromatinStylized', 'nucleoplasmSparse'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:transcription';
    root.add(group);
    // support du gène (repère tourné + agitation commune avec le chapitre 0) : complexe, bras, NTP
    const holder = new THREE.Group();
    holder.name = 'gene';
    group.add(holder);

    const cx = pre?.cx ?? buildComplex(style);
    holder.add(cx.group);
    const arms = createGeneArms(style, cx.dna);
    holder.add(arms.group);

    // NTP : une réserve qui dérive sous la polymérase (instances 0..POOL−1) et le nucléotide qui arrive (instance
    // POOL, couleur changeante)
    const R = createRng(hash32(1101, 7));
    const ntps = style.instanced(nucleotideGeometry(), 'baseA', POOL + 1, { instanceColors: true, ...DENSE });
    ntps.name = 'ntps';
    const pool = [];
    const letters = ['A', 'U', 'G', 'C'];
    for (let i = 0; i < POOL; i++) {
      const letter = letters[i % 4];
      pool.push({ letter, p: v3(R.range(-2.6, 2.8), R.range(-3.4, -1.9), R.range(-0.4, 2.6)), seed: hash32(1102, i) });
      ntps.setColorAt(i, instanceColor(style, BASE_ROLE[letter]));
    }
    ntps.instanceColor.needsUpdate = true;
    holder.add(ntps);
    const baseColors = Object.fromEntries(letters.map((l) => [l, instanceColor(style, BASE_ROLE[l])]));

    // objets cliquables : polymérase, brins, bases (ADN), ARN (pré-ARNm ; U nommée à part : propre à l'ARN), NTP
    const rnaObjects = new Set(cx.rna.pickables.map(([o]) => o));
    for (const [o, k] of cx.pickables) {
      if (typeof k === 'function' && rnaObjects.has(o)) {
        ctx.picking.register(o, (id) => { const key = k(id); return /rnaBase[AGC]$/.test(key) ? 'molecules.items.preMrna' : key; }, { roleKey: k });
      } else ctx.picking.register(o, k);
    }
    for (const a of arms.arms) {
      if (a.linker) ctx.picking.register(a.linker, 'molecules.items.chromatin');
      if (a.beads) ctx.picking.register(a.beads, 'molecules.items.nucleosome');
    }
    // NTP : couleur de chaque instance (réserve, puis le nucléotide qui arrive)
    ctx.picking.register(ntps, 'molecules.items.ntp', { roleKey: (id) => `base${id < POOL ? pool[id].letter : b?.incoming ?? 'A'}` });

    const { shots, views } = buildShots(ctx);
    const decor = pre?.decor ?? buildDecor(ctx, views);
    pre = null;
    group.add(decor.group);

    // séquences pour le bandeau et les lettres : brin codant (5′→3′), transcrit (préfixe du transcrit primaire)
    const coding = transcriptionDnaSequence({ upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM });
    // (coque de la Pol II : son groupe, pour l'atténuation de contexte)
    let pol = null;
    cx.group.traverse((o) => { if (!pol && o.isMesh && o.userData.role === 'rnaPolII') pol = o.parent; });
    b = {
      pol, group, holder, cx, arms, ntps, pool, baseColors, decor, shots, views, coding, ntpPos: new THREE.Vector3(),
      rnaSeq: cx.model.sequence, R: { radius: nm(PURINE_RADIUS_NM) * 0.95 },
      armOff: [[0, 0, 0], [0, 0, 0]], end0: [cx.axis(0, new THREE.Vector3()), cx.axis(cx.dna.length - 1, new THREE.Vector3())],
    };
    // bouts de l'ADN à l'état initial (raccord des bras)
    const q0 = cx.parts({ transcribed: 0, bubbleOpen: 0 });
    cx.axis(0, b.end0[0], q0);
    cx.axis(cx.dna.length - 1, b.end0[1], q0);
  },

  /**
   * Construit à l'avance, une étape par image : géométries de la Pol II (coupe comprise, par tranches), puis le
   * complexe, puis le décor (hors scène : aucun effet visible) ; enter() les reprend. Pas d'à-coup à l'entrée.
   */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!preparePolIIGeometries(CUT.view, budget)) return false;
    pre ??= {};
    if (!pre.cx) { pre.cx = buildComplex(ctx.style); return false; }
    if (!pre.decor) { pre.decor = buildDecor(ctx, buildShots(ctx).views); return false; }
    return true;
  },

  relayout(ctx) {
    if (!b) return;
    const { shots, views } = buildShots(ctx);
    b.shots = shots;
    b.views = views;
  },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const motion = ctx.motion;
    const st = transcriptionState(s);
    const { cx } = b;
    const upY = 7 * st.polDrop;
    geneDrift(b.holder, frame.time, motion);
    cx.update({
      time: frame.seconds, motion, transcribed: st.transcribed, translocation: st.translocation,
      bubbleOpen: st.bubbleOpen, clamp: st.clamp, polOffset: [0.6 * st.polDrop, upY, 0.8 * st.polDrop],
    });
    const q = cx.parts({ transcribed: st.transcribed, translocation: st.translocation, bubbleOpen: st.bubbleOpen });
    const A = cx.anchors(q);

    // bras de chromatine : ils suivent les bouts de l'ADN qui glisse dans la polymérase
    cx.axis(0, _a, q).sub(b.end0[0]);
    cx.axis(cx.dna.length - 1, _b, q).sub(b.end0[1]);
    b.armOff[0][0] = _a.x; b.armOff[0][1] = _a.y; b.armOff[0][2] = _a.z;
    b.armOff[1][0] = _b.x; b.armOff[1][1] = _b.y; b.armOff[1][2] = _b.z;
    b.arms.update({ armOffsets: b.armOff });

    // NTP : réserve qui dérive (visible pendant l'élongation) ; le NTP complémentaire vole jusqu'au site actif
    const poolK = smoothstep(S.open, S.pairing, s) * (1 - smoothstep(S.transcript, S.transcript + 3, s));
    b.pool.forEach((p, i) => {
      drift3(frame.seconds, p.seed, 0.35 * motion, 0.12, _dr);
      _c.set(p.p.x + _dr[0], p.p.y + _dr[1], p.p.z + _dr[2]);
      setInstance(b.ntps, i, _c, undefined, b.R.radius * (p.letter === 'A' || p.letter === 'G' ? 1 : PYRIMIDINE_RATIO) * poolK);
    });
    const letter = st.k < N_MAX ? b.rnaSeq[st.k] : null;
    if (st.flying && letter && RNA_LETTER[letter]) {
      // départ : de côté, sous le plan de la bulle (côté entonnoir), dans la partie haute de l'image ; arrivée :
      // le site du nt k, en face de sa base
      cx.baseTip('template', GENE_UPSTREAM + st.k, _d, q);                 // base matrice à apparier
      _e.copy(_d).add(_f.set(0.77, -1.0, 0.26));
      const k = st.fly;
      _c.copy(_e).lerp(_d, k);
      _c.y += Math.sin(k * Math.PI) * 0.35;                                // trajectoire légèrement courbe
      b.ntps.setColorAt(INCOMING, b.baseColors[letter]);
      b.incoming = letter;
      b.ntps.instanceColor.needsUpdate = true;
      setInstance(b.ntps, INCOMING, _c, undefined, b.R.radius * (letter === 'A' || letter === 'G' ? 1 : PYRIMIDINE_RATIO));
      b.ntpPos.copy(_c);
    } else {
      // (couleur fixe hors vol : sinon celle du dernier NTP envoyé, qui dépendait du chemin suivi ; seekCheck)
      b.ntps.setColorAt(INCOMING, b.baseColors.A);
      b.incoming = null;
      b.ntps.instanceColor.needsUpdate = true;
      setInstance(b.ntps, INCOMING, _c.set(0, 0, 0), undefined, 0);
    }
    b.ntps.instanceMatrix.needsUpdate = true;

    b.decor.update(frame.seconds, motion);
    // Pol II atténuée quand l'étape nomme la bulle puis les bases (sujet : l'ADN ouvert, le NTP ; revue D5)
    ctx.style.setContext(b.pol, POL_CONTEXT * smoothstep(S.open, S.open + 0.8, s) * (1 - smoothstep(S.elongate - 0.4, S.elongate + 0.4, s)));
    // entrée de Pol II par le haut de l'image : en fondu sur 1,6 s pendant qu'elle entre dans le champ (revue D5
    // passe 3 : elle apparaissait d'un coup vers 40 s) ; fondu du chapitre compris
    // (fondu propre en userData.fade : le fondu de présence d'un raccord le multiplie au lieu de l'écraser)
    b.pol.userData.fade = POL_IN(s);
    ctx.style.setPresence(b.pol, frame.presence);

    // caméra : piste de plans (vitesse angulaire bornée) ; en mouvement réduit, le plan fixe de l'étape (coupe franche)
    if (ctx.reducedMotion) {
      const k = b.shots[Math.min(b.shots.length - 1, 1 + BEATS.filter((x) => s >= x).length - 1)];
      ctx.camera.setShot(v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), k.target);
    } else ctx.camera.follow(b.shots, s);
    // mise au point (repère de la scène), en fondu de 1 s d'une cible à la suivante : +1, site suivant, site actif,
    // puis l'exon 1 dont parle le texte
    W(_c.copy(A.plusOne));
    _c.lerp(W(_d.copy(A.nextSite)), smoothstep(S.open - 0.5, S.open + 0.5, s));
    _c.lerp(W(_d.copy(A.activeSite).lerp(A.hasRna ? A.rna3 : A.activeSite, 0.2)), smoothstep(S.elongate + 0.5, S.elongate + 1.5, s));
    // transcrit : point net au milieu de l'exon 1 (entre la jonction exon | intron et le bout 5′, plus loin) : la
    // plus grande part du fil reste nette
    if (A.hasRna) _c.lerp(W(cx.rnaBase(Math.round(GENE.segments[0].length * 0.6), _d, q)), smoothstep(S.transcript - 0.5, S.transcript + 0.5, s));
    ctx.camera.setFocus(_c);

    labels(s, st, q, A, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    b.arms.dispose();
    b.cx.dispose();
    // (géométrie partagée relâchée : sinon sa référence restait prise et elle n'était jamais libérée ; revue D4)
    disposeObject(b.ntps);
    b.group.removeFromParent();
    b = null;
  },
};

/** Pb proche de i0 (± span) où les deux squelettes sont le plus écartés vus depuis `view` (direction de la caméra). */
function apartBp(i0, span, q, view) {
  let best = i0, bs = -1;
  for (let i = i0 - span; i <= i0 + span; i++) {
    W(b.cx.strand('coding', i, _s1, q)).sub(W(b.cx.strand('template', i, _s2, q)));
    const sep = _s1.addScaledVector(view, -_s1.dot(view)).length();
    if (sep > bs) { bs = sep; best = i; }
  }
  return best;
}
const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _vd = new THREE.Vector3();
// base matrice au pb i : ancre sur son squelette ; la lettre se place à l'opposé du bout de la base (côté où
// arrive le nucléotide d'ARN), son trait ne croise jamais la paire
const baseOn = (i, q) => b.cx.strand('template', i, _a, q);
const baseTipOf = (i, q) => W(b.cx.baseTip('template', i, _g, q));
// point du repère du gène → scène (support tourné et agité)
const W = (v) => b.holder.localToWorld(v);

// ── Étiquettes et bandeau de séquence ─────────────────────────────────────────────────────────
const POOL = 14, INCOMING = POOL; // réserve de NTP, puis le NTP qui arrive
const NTP_W = []; // positions (monde) de la réserve de NTP : ancres de leur étiquette
const _m4 = new THREE.Matrix4();
const fade = (s, a, b, w = 0.6) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const POL_IN = (s) => smoothstep(1.9, 3.5, s);

// lettres des bases : décalées à l'écran (avec un trait), matrice d'un côté, ARN de l'autre (traits parallèles)
const TPL_OFF = Object.freeze({ dx: -40, dy: 30 });
const RNA_OFF = Object.freeze({ dx: 40, dy: -30 });
// noms et extrémités des brins : posés sur le squelette, reliés par un trait
// (longueur du trait ; sens : à l'opposé de l'autre brin dans l'image)
const NAME_OFF = Object.freeze({ dx: 0, dy: 56 });
const POL_BODY = Object.freeze([1.0, -1.2, -0.3]); // point du corps de la Pol II (repère du gène, depuis le site actif)
const END_OFF = Object.freeze({ dx: 0, dy: 30 });
const TEMPLATE_READ_OFF = Object.freeze({ dx: 0, dy: 125 }); // assez loin pour dégager la lettre de la base lue
const RNA3_OFF = Object.freeze({ dx: 26, dy: 22 });
const RNA5_OFF = Object.freeze({ dx: -24, dy: -22 });
// transcrit : exon 1 au-dessus, intron 1 et son GU en dessous (hors des perles)
const EXON_OFF = Object.freeze({ dx: 46, dy: -44 });
const INTRON_OFF = Object.freeze({ dx: 54, dy: 40 });

// Au plus 3 étiquettes à la fois (DIRECTION-ARTISTIQUE §7.5) :
//   promoteur : TATA, +1, Pol II · ouverture : brins codant et matrice, puis trois polarités ·
//   appariement : base matrice, NTP en vol (nommé aux trois premiers pas, puis « brin matrice, lu 3′ → 5′ »),
//   dernier nucléotide incorporé avec l'extrémité 3′ (« U · 3′ ») · élongation : hybride, 5′ et 3′ de l'ARN ·
//   transcrit : exon 1, intron 1, 5′ de l'ARN (le GU reste au bandeau)
function labels(s, st, q, A, ctx) {
  const ov = ctx.overlay;
  const tr = ctx.t, formatNumber = ctx.formatNumber;
  const signed = (x) => (x < 0 ? `−${formatNumber(-x)}` : formatNumber(x));
  const { cx } = b;
  const P = ctx.style.palette;
  const strandColor = { coding: P.dnaCoding, template: P.dnaTemplate, rna: P.mrna };
  const box = GENE.tataBox;
  const up = GENE_UPSTREAM;
  const L = (p, text, o) => ov.label(W(p), text, o);

  // promoteur : boîte TATA et +1 (présents dès le raccord avec le chapitre 0) ; la polymérase nommée à son arrivée
  const kProm = fade(s, -1, S.open + 0.8);
  if (kProm > 0) {
    L(_a.copy(A.tata), tr('molecules.sheet.tata', { from: signed(box.from), to: signed(box.to) }), { kind: 'tag', alpha: kProm, ...TAG_OFF });
    L(_b.copy(A.plusOne), '+1', { kind: 'tag', alpha: kProm, ...TAG_OFF });
  }
  // Pol II : nommée sur son corps (elle descend sur le promoteur), ≥ 3 s
  const kPol = fade(s, 2.6, S.open + 0.4); // (Pol II en fondu d'entrée jusqu'à 3,5 s)
  if (kPol > 0) L(_c.copy(A.activeSite).add(_f.set(POL_BODY[0] + 0.6 * st.polDrop, POL_BODY[1] + 7 * st.polDrop, POL_BODY[2] + 0.8 * st.polDrop)), tr('molecules.items.rnaPolII.name'), { alpha: kPol, dx: 40, dy: -40, expect: 'rnaPolII' });

  // ouverture : les deux brins nommés sur leur squelette, puis leurs polarités (au plus 4 à la fois)
  // noms des brins ≥ 2,5 s (termes de l'étape), puis polarités jusqu'au premier NTP visible
  const kOpen = fade(s, S.open + 0.8, S.pairing + 0.3);
  const kNames = kOpen * (1 - smoothstep(S.open + 3.4, S.open + 3.8, s));
  const kEnds = kOpen * smoothstep(S.open + 3.6, S.open + 4.0, s);
  // pb où les deux brins sont bien séparés dans l'image (vue du plan de l'ouverture : choix stable)
  const view = _vd.fromArray(b.shots.find((k) => k.at === S.open).dir);
  const downBp = apartBp(q.active + 12, 4, q, view);
  if (kNames > 0) {
    // chaque nom du côté de son brin, à l'opposé de l'autre brin dans l'image
    W(cx.strand('coding', downBp, _a, q)); W(cx.strand('template', downBp, _b, q));
    ov.label(_a, tr('molecules.items.codingStrand.name'), { color: strandColor.coding, alpha: kNames, ...NAME_OFF, away: _b, expect: 'dnaCoding' });
    ov.label(_b, tr('molecules.items.templateStrand.name'), { color: strandColor.template, alpha: kNames, ...NAME_OFF, away: _a, expect: 'dnaTemplate' });
  }
  if (kEnds > 0) {
    // brin codant 5′→3′ (pb croissants), brin matrice 3′→5′ : antiparallèles. Trois marques au plus : 5′ du brin
    // codant et 3′ du brin matrice en amont (face à face), 5′ du brin matrice en aval (sens de lecture)
    const lo = apartBp(q.active - 20, 4, q, view), hi = apartBp(q.active + 20, 4, q, view);
    W(cx.strand('coding', lo, _a, q)); W(cx.strand('template', lo, _b, q));
    ov.label(_a, '5′', { kind: 'end', color: strandColor.coding, alpha: kEnds, ...END_OFF, away: _b, expect: 'dnaCoding' });
    ov.label(_b, '3′', { kind: 'end', color: strandColor.template, alpha: kEnds, ...END_OFF, away: _a, expect: 'dnaTemplate' });
    W(cx.strand('coding', hi, _a, q)); W(cx.strand('template', hi, _b, q));
    ov.label(_b, '5′', { kind: 'end', color: strandColor.template, alpha: kEnds, ...END_OFF, away: _a, expect: 'dnaTemplate' });
  }

  // appariement : base matrice et nucléotide qui s'y apparie (couleurs des bases) ; brin matrice nommé avec son
  // sens de lecture, sur son squelette du côté de l'appariement ; 3′ de l'ARN (l'extrémité qui s'allonge)
  const kPair = fade(s, S.pairing + NTP_NAMED * STEP, S.elongate + 0.9);
  if (kPair > 0) {
    // un peu en amont de la base lue (la lettre de la base matrice occupe ses abords)
    W(cx.strand('template', q.active - 4, _a, q)); W(cx.strand('coding', q.active - 4, _b, q));
    ov.label(_a, tr('chapters.transcription.labels.templateRead'), { color: strandColor.template, alpha: kPair, ...TEMPLATE_READ_OFF, away: _b, expect: 'dnaTemplate' });
  }
  if (s >= S.pairing - 0.3 && s < S.elongate + 0.6 && st.k < N_MAX) {
    const k = st.k;
    const dnaLetter = COMPLEMENT_DNA[b.coding?.[up + k]] ?? null; // brin matrice = complément du brin codant
    const rnaLetter = b.rnaSeq[k];
    const kL = 1 - smoothstep(S.elongate, S.elongate + 0.6, s);
    // pendant le vol : le nucléotide précédent s'efface, puis la nouvelle base matrice apparaît (jamais deux à la fois)
    const fl = st.flying ? st.fly : 1;
    // le NTP part de derrière la coque de la Pol II (canal d'entrée) : visible à partir de ≈ 40 % du vol (mesuré)
    const kSeen = st.flying ? smooth01((st.fly - 0.45) / 0.15) : 1;
    // base matrice : nommée pendant le vol du NTP qui vient s'y apparier, effacée à son arrivée (le nucléotide
    // incorporé couvre alors son squelette : le trait tomberait sur l'ARN)
    const kTpl = st.flying ? smooth01((st.fly - 0.25) / 0.15) * (1 - smooth01((st.fly - 0.8) / 0.15)) : 0;
    const kOld = st.flying && k > 0 ? 1 - smooth01(fl / 0.35) : 0;
    const kNew = st.flying && k > 0 ? smooth01((fl - 0.35) / 0.3) : 1;
    if (kOld > 0) {
      const pl = b.rnaSeq[k - 1];
      if (A.hasRna && RNA_LETTER[pl]) L(_b.copy(A.rna3), `${pl} · 3′`, { kind: 'base', color: P[`base${pl}`], alpha: kL * kOld, ...RNA_OFF, away: W(cx.strand('template', up + k - 1, _e, q)), expect: BASE_ROLE[pl] });
    } else {
      if (dnaLetter) L(baseOn(up + k, q), dnaLetter, { kind: 'base', color: P[`base${dnaLetter}`], alpha: kL * kNew * kTpl, ...TPL_OFF, away: baseTipOf(up + k, q), expect: `${BASE_ROLE[dnaLetter]}|dnaTemplate` });
      // le NTP en vol (nommé seulement une fois sorti de derrière la coque de la Pol II), puis le nucléotide
      // incorporé, qui porte l'extrémité 3′ de l'ARN (polarité visible dès le premier nucléotide)
      const pos = st.flying ? _b.copy(b.ntpPos) : A.hasRna ? _b.copy(A.rna3) : null;
      if (pos && RNA_LETTER[rnaLetter]) L(pos, st.flying ? rnaLetter : `${rnaLetter} · 3′`, { kind: 'base', color: P[`base${rnaLetter}`], alpha: kL * kNew * kSeen, ...RNA_OFF, away: W(cx.strand('template', up + k, _e, q)), expect: st.flying ? 'key:molecules.items.ntp' : BASE_ROLE[rnaLetter] });
    }
  }
  // NTP nommés aux premiers pas (le brin matrice ne l'est qu'ensuite : trois étiquettes au plus), sur la réserve qui
  // dérive sous la Pol II, en continu (nommé sur chaque NTP en vol, il durait 0,4 s par pas ; revue D5 passe 2)
  const kNtp = fade(s, S.pairing + 0.5, S.pairing + NTP_NAMED * STEP + 0.4);
  if (kNtp > 0) {
    b.ntps.updateWorldMatrix(true, false);
    for (let i = 0; i < POOL; i++) { b.ntps.getMatrixAt(i, _m4); (NTP_W[i] ??= new THREE.Vector3()).setFromMatrixPosition(_m4).applyMatrix4(b.ntps.matrixWorld); }
    ov.labelAmong(NTP_W, tr('molecules.items.ntp.name'), { blend: true, near: [110, 280], alpha: kNtp, dx: 56, dy: -60, prefer: [0.35, -0.2], maxDepth: 60, expect: 'key:molecules.items.ntp' });
  }

  // extrémités de l'ARN : 3′ avec la lettre à l'appariement (plus haut), seul à l'élongation ; 5′ de l'élongation
  // à la fin du chapitre
  if (A.hasRna) {
    // (après les premiers pas accélérés : l'ARN y avance d'un nucléotide d'un coup, plus de 40 px par image ; revue D4)
    const k5 = fade(s, S.elongate + 1.9, DURATION + 1);
    // ancre poussée vers le bout de la chaîne : le 2e nucléotide, plus proche de la caméra, couvre le bord intérieur
    // du premier
    if (k5 > 0 && q.n >= 3) L(_a.copy(A.rna5), '5′', { kind: 'end', color: strandColor.rna, alpha: k5, ...RNA5_OFF, away: W(cx.rnaBase(2, _e, q)), expect: `${BASE_ROLE[b.rnaSeq[0]]}|mrna` });
    if (q.n >= 2) L(_b.copy(A.rna3), '3′', { kind: 'end', color: strandColor.rna, alpha: fade(s, S.elongate + 0.1, S.transcript + 0.4), ...RNA3_OFF, expect: BASE_ROLE[b.rnaSeq[q.n - 1]] });
  }

  // élongation : l'hybride ARN-ADN ; ensemble : exon 1 et début de l'intron 1 sur le transcrit
  const kHyb = fade(s, S.elongate + 1, S.transcript + 0.4);
  // (écran étroit : plan plus large, l'ancre voisine du « 3′ » : pastille à gauche, sinon les deux se chassent ; revue D5)
  const hybOff = (ctx.camera.camera?.aspect ?? 1.6) < 1 ? { dx: -70, dy: 46 } : {};
  if (kHyb > 0) L(cx.baseTip('template', q.active - 4, _a, q).add(_f.set(0, -0.55, 0.3)), tr('molecules.items.hybrid.name'), { alpha: kHyb, ...hybOff });
  const kSeg = fade(s, S.transcript + 0.6, DURATION + 1);
  if (kSeg > 0 && A.hasRna) {
    const e1 = GENE.segments[0], i1 = GENE.segments[1];
    const iE = Math.round(e1.length * 0.7), iI = Math.min(q.n - 1, e1.length + 3);
    const onRna = 'key:molecules.items.preMrna|key:molecules.items.rnaBaseU|key:molecules.items.intron';
    L(cx.rnaBase(iE, _a, q), tr(e1.key), { alpha: kSeg, ...EXON_OFF, expect: onRna });
    L(cx.rnaBase(iI, _b, q), tr(i1.key), { alpha: kSeg, ...INTRON_OFF, expect: onRna });
  }

  // facteur de temps (SCIENCE.md §5.3) : vitesse réelle 8–40 nt/s
  if (s >= S.pairing - 0.5 && s < S.transcript) {
    const [lo, hi] = fact('polIIElongationRateRangeNtPerS').range;
    ov.note(tr('ui.chapter.slowed', { min: formatNumber(Math.max(1, Math.round(lo / st.rate))), max: formatNumber(Math.round(hi / st.rate)) }));
  }
  ov.scale(1 / SCENE_UNITS_PER_NM);

  // bandeau de séquence (hors du panneau qui défile) : brin codant, brin matrice, ARN, alignés sur le site actif
  if (s >= S.open + 1) sequenceBand(ov, tr, q, st, strandColor, (ctx.camera.camera?.aspect ?? 1.6) < 1 ? 11 : 15);
}

function sequenceBand(ov, tr, q, st, strandColor, WINDOW) {
  const up = GENE_UPSTREAM;
  const cur = Math.min(q.n, N_MAX - 1);           // position (0-based) du prochain nt ou du dernier
  const from = Math.max(-6, cur - WINDOW + 4);
  const cols = [];
  for (let i = from; i < from + WINDOW; i++) cols.push(i);
  const dnaAt = (i) => b.coding?.[up + i] ?? 'N';
  ov.sequence({
    rows: [
      { label: tr('molecules.items.codingStrand.name'), five: '5′', three: '3′', color: strandColor.coding, letters: cols.map((i) => dnaAt(i)) },
      { label: tr('molecules.items.templateStrand.name'), five: '3′', three: '5′', color: strandColor.template, letters: cols.map((i) => COMPLEMENT_DNA[dnaAt(i)] ?? 'N') },
      { label: tr('chapters.transcription.seq.rna'), five: '5′', three: '3′', color: strandColor.rna, letters: cols.map((i) => (i >= 0 && i < q.n ? b.rnaSeq[i] : ' ')) },
    ],
    // cadre : la position en cours d'appariement (ou le dernier nt) ; il avance quand la nouvelle base matrice
    // s'affiche en 3D (lettre de la base matrice, à 32 % du vol du NTP), pas au départ du vol
    cursor: cols.indexOf(st.k >= N_MAX ? N_MAX - 1 : st.flying && st.k > 0 && st.fly < 0.32 ? st.k - 1 : st.k),
    // repère du +1 : première colonne du transcrit
    mark: cols.indexOf(0),
    // limite exon 1 | intron 1 (entre +42 et +43)
    split: { col: cols.indexOf(GENE.segments[0].length), left: tr(GENE.segments[0].key), right: tr(GENE.segments[1].key) },
  });
}
