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
import { nucleotideGeometry, setInstance, smooth01 } from '../molecules/util.js';
import { GENE_UPSTREAM, GENE_DOWNSTREAM, GENE_SHOT, GENE_CLEAR, createGeneArms } from './gene-scene.js';

const DURATION = 42;
const N_MAX = TRANSCRIPT_SHOWN_NT; // exon 1 (42 nt) puis le début de l'intron 1
const N_SLOW = 10;                 // nucléotides ajoutés au ralenti, en gros plan

// Temps forts (secondes) ; `at` des beats = fraction de la durée
const S = { promoter: 0, open: 6.5, pairing: 11, elongate: 24.5, transcript: 33 };
const STEP = (S.elongate - S.pairing) / N_SLOW; // ≈ 1,35 s par nucléotide au ralenti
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

let b = null; // objets du chapitre (enter → exit)

// vecteurs réservés (aucune allocation par image)
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _e = new THREE.Vector3(), _f = new THREE.Vector3();
const _dr = [0, 0, 0];

function buildShots(ctx) {
  // plans : promoteur (raccord avec le chapitre 0), ouverture, gros plan sur la base appariée vue d'au-dessus du
  // sillon, recul sur l'élongation, plan d'ensemble du transcrit (exon 1 puis début de l'intron 1)
  const key = (at, target, dir, dist) => ({ at, target, dir: v3(...dir).normalize().toArray(), dist });
  const shots = [
    key(S.promoter, GENE_SHOT.target, GENE_SHOT.dir, GENE_SHOT.dist),
    key(S.promoter + 2.2, [0.2, 0.6, 0], [0.18, 0.38, 1], 12.5),
    key(S.open, [0.1, 0.1, 0], [0.25, 0.45, 1], 8.5),
    key(S.pairing - 1.2, [0.1, 0.05, 0.05], [0.06, 1, 0.32], 4.6),
    key(S.elongate + 0.4, [-0.4, 0.5, -0.4], [0.28, 0.6, 1], 9),
    key(S.transcript, [-0.9, 1.4, -0.8], [0.2, 0.42, 1], 10),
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
  cheats: ['transcriptionFactorsHidden', 'ntpStylized', 'rnaDnaHybrid', 'bubbleWidth', 'nucleotideBeads', 'rnaStretched', 'capLater', 'transcriptShort', 'chromatinStylized'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:transcription';
    root.add(group);

    // complexe : Pol II, ADN du gène (TATA … +1 … exon 1 … intron 1), ARN naissant (sans coiffe : chapitre 2) ;
    // la sortie de l'ARN remonte au-dessus de la polymérase pour rester lisible depuis l'avant
    const cx = createTranscriptionComplex(style, {
      upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM, maxTranscript: N_MAX, cap: false, seeThrough: true,
      rnaTail: [[-1.7, 1.6, -2.6], [-1.7, 2.8, -2.0], [-1.2, 3.8, -1.2], [-0.4, 4.5, -0.6], [0.6, 4.9, -0.3]],
    });
    group.add(cx.group);
    const arms = createGeneArms(style, cx.dna);
    group.add(arms.group);

    // NTP : une réserve qui dérive sous la polymérase (instances 0..POOL−1) et le nucléotide qui arrive (instance
    // POOL, couleur changeante) ; l'instance 0 garde une couleur fixe : le style y lit la teinte de l'objet (flou)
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
    group.add(ntps);
    const baseColors = Object.fromEntries(letters.map((l) => [l, instanceColor(style, BASE_ROLE[l])]));

    // objets cliquables : polymérase, brins, bases (ADN), ARN (pré-ARNm ; U nommée à part : propre à l'ARN), NTP
    const rnaObjects = new Set(cx.rna.pickables.map(([o]) => o));
    for (const [o, k] of cx.pickables) {
      if (typeof k === 'function' && rnaObjects.has(o)) {
        ctx.picking.register(o, (id) => { const key = k(id); return /rnaBase[AGC]$/.test(key) ? 'molecules.items.preMrna' : key; });
      } else ctx.picking.register(o, k);
    }
    for (const [o, k] of arms.pickables) ctx.picking.register(o, k);
    ctx.picking.register(ntps, 'molecules.items.ntp');

    const { shots, views } = buildShots(ctx);
    const decor = style.createDecor({
      seed: 1103, center: [0, 0, 0], crowd: 90, views,
      foreground: (ctx.camera.camera?.aspect ?? 1.6) < 1 ? 0 : 3,
      avoid: [{ center: [0, 0.5, -0.5], radius: 6 }, { center: [-1, 3, -1], radius: 3.5 }],
    });
    group.add(decor.group);

    // séquences pour le bandeau et les lettres : brin codant (5′→3′), transcrit (préfixe du transcrit primaire)
    const coding = transcriptionDnaSequence({ upstream: GENE_UPSTREAM, downstream: GENE_DOWNSTREAM });
    b = {
      group, cx, arms, ntps, pool, baseColors, decor, shots, views, coding, ntpPos: new THREE.Vector3(),
      rnaSeq: cx.model.sequence, R: { radius: nm(PURINE_RADIUS_NM) * 0.95 },
      armOff: [[0, 0, 0], [0, 0, 0]], end0: [cx.axis(0, new THREE.Vector3()), cx.axis(cx.dna.length - 1, new THREE.Vector3())],
    };
    // bouts de l'ADN à l'état initial (raccord des bras)
    const q0 = cx.parts({ transcribed: 0, bubbleOpen: 0 });
    cx.axis(0, b.end0[0], q0);
    cx.axis(cx.dna.length - 1, b.end0[1], q0);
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
      // départ : sous la polymérase (entonnoir / canal secondaire), arrivée : le site du nt k, en face de sa base
      cx.baseTip('template', GENE_UPSTREAM + st.k, _d, q);                 // base matrice à apparier
      _e.copy(_d).add(_f.set(0.9, -2.6, 1.3));
      const k = st.fly;
      _c.copy(_e).lerp(_d, k);
      _c.y += Math.sin(k * Math.PI) * 0.35;                                // trajectoire légèrement courbe
      b.ntps.setColorAt(INCOMING, b.baseColors[letter]);
      b.ntps.instanceColor.needsUpdate = true;
      setInstance(b.ntps, INCOMING, _c, undefined, b.R.radius * (letter === 'A' || letter === 'G' ? 1 : PYRIMIDINE_RATIO));
      b.ntpPos.copy(_c);
    } else {
      setInstance(b.ntps, INCOMING, _c.set(0, 0, 0), undefined, 0);
    }
    b.ntps.instanceMatrix.needsUpdate = true;

    b.decor.update(frame.seconds, motion);

    // caméra : piste de plans (vitesse angulaire bornée) ; mise au point sur l'acteur du temps fort
    ctx.camera.follow(b.shots, s, { instant: ctx.reducedMotion });
    if (s < S.open) ctx.camera.setFocus(A.plusOne);
    else if (s < S.elongate + 1) ctx.camera.setFocus(A.nextSite);
    else ctx.camera.setFocus(_c.copy(A.activeSite).lerp(A.hasRna ? A.rna3 : A.activeSite, 0.2));

    labels(s, st, q, A, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    b.arms.dispose();
    b.cx.dispose();
    b.ntps.removeFromParent();
    b.ntps.material.dispose();
    b.ntps.dispose();
    b.group.removeFromParent();
    b = null;
  },
};

// ── Étiquettes et bandeau de séquence ─────────────────────────────────────────────────────────
const POOL = 14, INCOMING = POOL; // réserve de NTP, puis le NTP qui arrive
const fade = (s, a, b, w = 0.6) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));

// lettres des bases : décalées à l'écran (avec un trait), matrice d'un côté, ARN de l'autre
const TPL_OFF = Object.freeze({ dx: -34, dy: 26 });
const RNA_OFF = Object.freeze({ dx: 34, dy: -26 });

function labels(s, st, q, A, ctx) {
  const ov = ctx.overlay;
  const tr = ctx.t, formatNumber = ctx.formatNumber;
  const signed = (x) => (x < 0 ? `−${formatNumber(-x)}` : formatNumber(x));
  const { cx } = b;
  const P = ctx.style.palette;
  const strandColor = { coding: P.dnaCoding, template: P.dnaTemplate, rna: P.mrna };
  const box = GENE.tataBox;
  const up = GENE_UPSTREAM;

  // promoteur : boîte TATA et +1 ; la polymérase nommée à son arrivée
  const kProm = fade(s, -1, S.pairing + 0.5); // présents dès le raccord avec le chapitre 0
  if (kProm > 0) {
    ov.label(_a.copy(A.tata).add(_f.set(0, 0.55, 0)), tr('molecules.sheet.tata', { from: signed(box.from), to: signed(box.to) }), { kind: 'tag', alpha: kProm });
    ov.label(_b.copy(A.plusOne).add(_f.set(0, 0.55, 0)), '+1', { kind: 'tag', alpha: kProm });
  }
  ov.label(_c.copy(A.activeSite).add(_f.set(0.9, 1.6 + 7 * st.polDrop, 0.5)), tr('molecules.items.rnaPolII.name'), { alpha: fade(s, 2, S.open + 2) });

  // ouverture : les deux brins nommés et orientés ; polarités montrées jusqu'à la fin
  const kOpen = fade(s, S.open + 0.8, S.pairing);
  const downBp = q.active + 16;
  if (kOpen > 0) {
    ov.label(cx.baseTip('coding', downBp, _a, q).add(_f.set(0, 0.7, 0)), tr('molecules.items.codingStrand.name'), { color: strandColor.coding, alpha: kOpen });
    ov.label(cx.baseTip('template', downBp, _b, q).add(_f.set(0, -0.7, 0)), tr('molecules.items.templateStrand.name'), { color: strandColor.template, alpha: kOpen });
  }
  // polarités des brins aux bords de la zone vue : plus serrées en gros plan
  const kEnds = smoothstep(S.open + 0.8, S.open + 1.6, s);
  const close = smoothstep(S.pairing - 1, S.pairing, s) * (1 - smoothstep(S.elongate, S.elongate + 1.5, s));
  const span = Math.round(22 - 13 * close);
  if (kEnds > 0) {
    const lo = q.active - span, hi = q.active + span;
    ov.label(cx.baseTip('coding', lo, _a, q).add(_f.set(-0.15, 0.4, 0)), '5′', { kind: 'end', color: strandColor.coding, alpha: kEnds * (1 - close) });
    ov.label(cx.baseTip('coding', hi, _a, q).add(_f.set(0.15, 0.4, 0)), '3′', { kind: 'end', color: strandColor.coding, alpha: kEnds * (1 - close) });
    ov.label(cx.baseTip('template', lo, _a, q).add(_f.set(-0.15, -0.4, 0)), '3′', { kind: 'end', color: strandColor.template, alpha: kEnds });
    ov.label(cx.baseTip('template', hi, _a, q).add(_f.set(0.15, -0.4, 0)), '5′', { kind: 'end', color: strandColor.template, alpha: kEnds });
  }
  if (A.hasRna) {
    const kR = smoothstep(S.pairing + 2, S.pairing + 3, s);
    ov.label(_a.copy(A.rna5).add(_f.set(0, 0.3, 0)), '5′', { kind: 'end', color: strandColor.rna, alpha: kR });
    ov.label(_b.copy(A.rna3).add(_f.set(0.1, 0.32, 0.25)), '3′', { kind: 'end', color: strandColor.rna, alpha: kR * (1 - close) });
  }

  // appariement : lettres de la base matrice et du nucléotide qui s'y apparie (couleurs des bases)
  if (s >= S.pairing - 0.3 && s < S.elongate + 0.6 && st.k < N_MAX) {
    const k = st.k;
    const dnaLetter = COMPLEMENT_DNA[b.coding?.[up + k]] ?? null; // brin matrice = complément du brin codant
    const rnaLetter = b.rnaSeq[k];
    const kL = 1 - smoothstep(S.elongate, S.elongate + 0.6, s);
    if (dnaLetter) ov.label(cx.baseTip('template', up + k, _a, q), dnaLetter, { kind: 'base', color: P[`base${dnaLetter}`], alpha: kL, ...TPL_OFF });
    // le NTP en vol, puis le nucléotide incorporé (3′ de l'ARN)
    const pos = st.flying ? _b.copy(b.ntpPos) : A.hasRna ? _b.copy(A.rna3) : null;
    if (pos && RNA_LETTER[rnaLetter]) ov.label(pos, rnaLetter, { kind: 'base', color: P[`base${rnaLetter}`], alpha: kL, ...RNA_OFF });
    // la base précédente reste lisible tant que le nouveau NTP vole
    if (st.flying && k > 0) {
      const pl = b.rnaSeq[k - 1], dl = COMPLEMENT_DNA[b.coding?.[up + k - 1]];
      const kP = kL * (1 - smooth01(st.fly * 1.4));
      if (dl) ov.label(cx.baseTip('template', up + k - 1, _a, q), dl, { kind: 'base', color: P[`base${dl}`], alpha: kP, ...TPL_OFF });
      if (A.hasRna) ov.label(_b.copy(A.rna3), pl, { kind: 'base', color: P[`base${pl}`], alpha: kP, ...RNA_OFF });
    }
    if (k < 2 && st.flying) ov.label(_c.copy(b.ntpPos), tr('molecules.items.ntp.name'), { alpha: kL, dx: 46, dy: 34 });
  }

  // élongation : l'hybride ARN-ADN ; ensemble : exon 1 et début de l'intron 1 sur le transcrit
  ov.label(cx.baseTip('template', q.active - 4, _a, q).add(_f.set(0, -0.55, 0.3)), tr('molecules.items.hybrid.name'), { alpha: fade(s, S.elongate + 1.5, S.transcript + 1) });
  const kSeg = fade(s, S.transcript + 0.8, DURATION + 1);
  if (kSeg > 0 && A.hasRna) {
    const e1 = GENE.segments[0], i1 = GENE.segments[1];
    ov.label(cx.rnaBase(Math.round(e1.length * 0.45), _a, q), tr(e1.key), { alpha: kSeg, dx: -30, dy: -34 });
    ov.label(cx.rnaBase(Math.min(q.n - 2, e1.length + 2), _b, q), tr(i1.key), { alpha: kSeg, dx: 34, dy: -30 });
  }

  // facteur de temps (SCIENCE.md §5.3) : vitesse réelle 8–40 nt/s
  if (s >= S.pairing - 0.5 && s < S.transcript) {
    const [lo, hi] = fact('polIIElongationRateRangeNtPerS').range;
    ov.note(tr('ui.chapter.slowed', { min: formatNumber(Math.max(1, Math.round(lo / st.rate))), max: formatNumber(Math.round(hi / st.rate)) }));
  }
  ov.scale(1 / SCENE_UNITS_PER_NM);

  // bandeau de séquence (dans le panneau) : brin codant, brin matrice, ARN, alignés sur le site actif
  if (s >= S.open + 1) sequenceBand(ov, tr, q, st, strandColor);
}

const WINDOW = 15;

function sequenceBand(ov, tr, q, st, strandColor) {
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
    // cadre : la position en cours d'appariement (ou le dernier nt)
    cursor: cols.indexOf(st.k < N_MAX ? st.k : N_MAX - 1),
    // repère du +1 : première colonne du transcrit
    mark: cols.indexOf(0),
  });
}
