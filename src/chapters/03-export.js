// Chapitre 3 — Export par le pore nucléaire. Raccord sans voile avec la fin du chapitre 2 : l'ARNm mature (coiffe,
// exons liés, queue poly(A)) est encore étendu près du gène. Il se compacte en mRNP avec le récepteur d'export
// NXF1–NXT1, gagne l'enveloppe nucléaire, s'accroche au panier d'un pore et le traverse, coiffe 5′ en tête ; il
// arrive dans le cytoplasme, où NXF1–NXT1 se détache. L'ADN reste dans le noyau. docs/SCIENCE.md §3 étape 3.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { easeInOut, smoothstep } from '../core/math.js';
import { fact } from '../data/facts.js';
import { MRNA } from '../data/insulin.js';
import {
  createRna, createNxf1, createNuclearEnvelope, matureMrnaModel, Path, SCENE_UNITS_PER_NM,
} from '../molecules/index.js';
import { frameAt, newFrame } from '../molecules/util.js';
import { geneDrift, toGeneFrame, GENE_FRAME } from './gene-scene.js';
import { createGeneEnd, DOWNSTREAM_NT, POLYA_SHOWN, RNA_SEED, PROCESSING_DURATION, END_SHOT } from './mrna-scene.js';

const DURATION = 30;
const S = { mrnp: 0, travel: 7, dock: 13, cross: 17, cytoplasm: 24 };
const BEATS = Object.values(S);
const COIL = Object.freeze({ radius: 1.3, slope: 0.12 }); // mRNP : enroulement (rayon, pente le long de l'axe)
const NXF_AT = [2.5, 7.5]; // NXF1–NXT1 : positions le long de la mRNP (unités depuis l'extrémité 5′)

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const INV_G = GENE_FRAME.clone().invert();
const toW = (v) => v.applyQuaternion(GENE_FRAME);
const toH = (v) => v.applyQuaternion(INV_G);
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const UP = new THREE.Vector3(0, 1, 0); // axe du pore : vers le haut de l'image (cytoplasme en haut)
const SHEET_CUT = 14; // distance (unités) de l'axe du pore à la coupe des membranes, côté caméra
const CUT_DIR = new THREE.Vector3(0.15, 0, 1).normalize(); // côté du pore ouvert en coupe (vers la caméra)

/**
 * État du chapitre à l'instant s (fonction pure) : compaction (0..1), avancée de la tête de la mRNP le long de son
 * trajet (unités), présence de NXF1–NXT1 et son départ dans le cytoplasme.
 */
export function exportState(s, L) {
  const coil = easeInOut(smoothstep(1, 6, s));
  // trajet : immobile pendant la compaction, vers le panier, accrochage lent, traversée, puis lente dérive
  let head = 0;
  if (s > S.travel) head = L.basket * easeInOut(smoothstep(S.travel, S.dock + 0.5, s));
  if (s > S.dock + 0.5) head = L.basket + (L.entry - L.basket) * smoothstep(S.dock + 0.5, S.cross + 0.5, s);
  if (s > S.cross + 0.5) head = L.entry + (L.out - L.entry) * easeInOut(smoothstep(S.cross + 0.5, S.cytoplasm + 1, s));
  if (s > S.cytoplasm + 1) head = L.out + 1.2 * smoothstep(S.cytoplasm + 1, DURATION, s);
  return {
    coil, head,
    nxf: smoothstep(3, 5, s),
    release: smoothstep(S.cytoplasm + 0.5, S.cytoplasm + 4, s),
  };
}

const BEAT_PARAMS = {
  dock: { min: String(fact('nuclearPoreDiameter').range[0]), max: String(fact('nuclearPoreDiameter').range[1]), order: String(fact('nuclearPoreSymmetry').value) },
  cross: { total: String(fact('mrnaExportTotalTime').value) },
};

let b = null;
let pre = null;

function buildScene(style) {
  const end = createGeneEnd(style, { pol: false });
  end.update({ bubbleOpen: 0 });
  const model = matureMrnaModel();
  const rna = createRna(style, { ...model, cap: true, polyA: POLYA_SHOWN, path: end.path, pickKey: 'molecules.items.mrna', seed: RNA_SEED });
  end.body.add(rna.group);
  const nxf = [createNxf1(style, { seed: 1311 }), createNxf1(style, { seed: 1312 })];
  for (const f of nxf) end.body.add(f.group);
  const env = createNuclearEnvelope(style, { radius: 34, pores: 1, seed: 1301 });
  return { end, model, rna, nxf, env };
}

/**
 * Géométrie du chapitre (repère du monde sauf mention) : départ de la mRNP (extrémité 5′ de l'ARNm à la fin du
 * chapitre 2), pore, trajet de la tête (Path) et ses longueurs remarquables.
 */
function layoutOf(sc) {
  const { rna, end, env } = sc;
  const s0 = matureState(0, 0, 0);
  const start = toW(rna.nucleotidePosition(0, s0, new THREE.Vector3()));
  // pore : au-dessus et un peu en arrière du départ ; enveloppe tournée pour que l'axe du pore soit vertical
  const pore = start.clone().add(v3(3, 17, -3));
  const p0 = env.pores[0];
  const q = new THREE.Quaternion().setFromUnitVectors(p0.normal, UP);
  env.group.quaternion.copy(q);
  env.group.position.copy(pore).sub(p0.center.clone().applyQuaternion(q));
  // vue en coupe : moitié de l'anneau du pore côté caméra retirée (la caméra regarde de face, selon +z)
  const { gap, ringR } = env.dims; // espace entre les deux membranes, rayon de l'anneau du pore
  // membranes gardées jusqu'à SHEET_CUT devant le pore : la caméra (≥ 20 unités) monte au-delà de la coupe
  env.cutaway(0, CUT_DIR.clone().applyQuaternion(q.clone().invert()), SHEET_CUT);
  const entry = pore.clone().addScaledVector(UP, -gap / 2 - 1.5);
  const basket = pore.clone().addScaledVector(UP, -gap / 2 - 6);
  const exit = pore.clone().addScaledVector(UP, gap / 2 + 1.5);
  const away = pore.clone().addScaledVector(UP, gap / 2 + 15).add(v3(2.5, 0, 1));
  const pts = [start, start.clone().add(v3(0.6, 4, 0)), basket.clone().add(v3(0.3, -3, 0)), basket, entry, exit, away];
  const traj = new Path(pts);
  // abscisses (unités) le long du trajet
  const at = (p) => { let best = 0, d = Infinity; for (let u = 0; u <= traj.length; u += 0.05) { const e = traj.point(u).distanceToSquared(p); if (e < d) { d = e; best = u; } } return best; };
  const rodLength = (rna.length + POLYA_SHOWN) * rna.spacing * COIL.slope;
  // points candidats des étiquettes (monde) : membrane interne autour du pore, anneau nucléaire, filaments FG
  const ring = (r, h, n = 16) => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    return pore.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)).addScaledVector(UP, h);
  });
  const marks = {
    // membrane interne : sommets de la feuille juste au-delà de l'anneau du pore (points exactement sur la
    // surface), côté caméra et en deçà de la coupe : devant le pore, jamais caché par lui
    envelope: sheetPoints(env, q, pore, ringR + gap + 1, ringR + gap + 9).filter((p) => {
      const h = _p.subVectors(p, pore).setY(0);
      return h.dot(CUT_DIR) < SHEET_CUT - 1 && h.normalize().dot(CUT_DIR) > 0.5;
    }),
    // écran étroit : la bande avant sort du cadre ; membrane derrière le pore, plus loin
    envelopeFar: sheetPoints(env, q, pore, ringR + gap + 1, ringR + gap + 20).filter((p) => _p.subVectors(p, pore).setY(0).normalize().dot(CUT_DIR) < -0.2),
    pore: ring(ringR + 0.6, -gap / 2 - 1.0, 24),
    // filaments FG de la moitié avant du canal (devant la mRNP, jamais cachés par elle)
    fg: env.fgMarks(0).map((p) => p.applyQuaternion(q).add(env.group.position))
      .filter((p) => _p.subVectors(p, pore).setY(0).dot(CUT_DIR) > 0.8),
  };
  return { marks, start, pore, entry, exit, basket, away, traj, L: { basket: at(basket), entry: at(entry), out: at(exit) + rodLength + 2 }, rodLength };
}

/** Sommets de la membrane interne (monde) à une distance de l'axe du pore comprise entre r0 et r1. */
function sheetPoints(env, q, pore, r0, r1) {
  const inner = env.group.getObjectByName('envelope:inner');
  const pos = inner.geometry.attributes.position, out = [];
  for (let i = 0; i < pos.count; i += 7) {
    const p = new THREE.Vector3().fromBufferAttribute(pos, i).add(inner.position).applyQuaternion(q).add(env.group.position);
    const d = _p.subVectors(p, pore);
    const r = Math.hypot(d.x, d.z);
    if (r > r0 && r < r1) out.push(p);
  }
  return out;
}

/** État de l'ARNm (le chemin est donné à part) : extrémité 3′ (bout de la queue) au même point qu'au chapitre 2. */
function matureState(time, motion, polyA = POLYA_SHOWN) {
  return { time, motion, anchor: 'threePrime', cap: 1, polyA, shift: DOWNSTREAM_NT, wiggle: 0.03 };
}

// chemin de l'ARN (repère du support du gène) : du chemin du chapitre 2 vers l'enroulement de la mRNP, dont l'axe
// suit le trajet de la tête (extrémité 5′ devant)
const _f = newFrame(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _zW = new THREE.Vector3(0, 0, 1);
function rnaPath(lay, end, st, s5) {
  const { traj } = lay;
  const c = COIL.slope, k = Math.sqrt(1 - c * c) / COIL.radius;
  return new Path((s, out) => {
    end.path.point(s, out);
    if (st.coil <= 0) return out;
    const u = (s5 - s) * c; // distance à la tête, le long de l'axe
    frameAt(traj, st.head - u, _zW, _f);
    const phi = k * s;
    _p.copy(_f.p).addScaledVector(_f.n, COIL.radius * Math.cos(phi)).addScaledVector(_f.b, COIL.radius * Math.sin(phi));
    toH(_p);
    return out.lerp(_p, st.coil);
  });
}

function buildShots(ctx, sc, lay) {
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  const { rna } = sc;
  const s0 = matureState(0, 0);
  // = dernier plan du chapitre 2
  const P = (i) => toW(rna.nucleotidePosition(i, s0, new THREE.Vector3()));
  const endView = P(0).lerp(P(MRNA.exonJunctions[0][1] - 1 + END_SHOT.exonOffset), 0.45);
  const gk = (at, target, dir, dist) => ({ at, target: target.toArray(), dir: v3(...toGeneFrame(dir)).normalize().toArray(), dist });
  const wk = (at, target, dir, dist) => ({ at, target: target.toArray(), dir: v3(...dir).normalize().toArray(), dist });
  // écran étroit : le guide recule déjà de 0,75/aspect (≈ ×1,6) ; au-delà, le brouillard du pore efface la scène
  const F = narrow ? 0.8 : 1;
  // écran étroit : le panneau couvre le bas de l'image ; visée abaissée de `k` unités pour remonter le sujet
  // (k < 0 : visée relevée, pour que la tête de la mRNP ne passe pas sous la barre du haut)
  const low = (v, k) => (narrow ? v.addScaledVector(UP, -k) : v);
  // centre de la mRNP (milieu de l'enroulement) à l'instant x : les plans de son trajet la suivent
  const rod = (x) => frameAt(lay.traj, exportState(x, lay.L).head - lay.rodLength * 0.5, _zW, newFrame()).p.clone();
  // une clé marque le DÉBUT d'un mouvement (≥ 2,2 s) : chaque plan vise où sera la mRNP à la fin du mouvement
  const shots = [
    gk(S.mrnp, endView, END_SHOT.dir, narrow ? END_SHOT.distNarrow : END_SHOT.dist),
    gk(S.mrnp + 2.5, low(rod(S.travel), -2), END_SHOT.dir, 16.5 * F),
    wk(S.travel, low(rod(S.travel + 2.4), -2.5), [0.12, -0.2, 1], 17 * F),
    // vue de profil, légèrement d'en dessous, pore en coupe : l'enveloppe (double membrane), le pore, la mRNP
    wk(S.travel + 2.4, rod(S.dock - 1).lerp(lay.pore, 0.4), [0.15, -0.14, 1], 23 * F),
    wk(S.dock - 1, low(lay.basket.clone().addScaledVector(UP, 4.5), 3.5), [0.15, -0.1, 1], 22 * F),
    wk(S.cross + 0.5, low(lay.pore.clone().addScaledVector(UP, 1), 3.5), [0.15, 0.08, 1], 22 * F),
    wk(S.cross + 3.6, low(lay.exit.clone().addScaledVector(UP, lay.rodLength * 0.5), 5.5), [0.15, 0.12, 1], narrow ? 20 : 30),
    wk(S.cytoplasm + 0.5, lay.exit.clone().addScaledVector(UP, lay.rodLength * 0.62 + 3.5), [0.12, 0.25, 1], 21 * F),
  ];
  // mouvement réduit : un plan fixe par étape
  const reduced = [1, 3, 4, 5, 7];
  const views = shots.map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { shots, views, reduced };
}

function buildDecor(ctx, views, lay) {
  return ctx.style.createDecor({
    seed: 1303, center: [0, 0, 0], crowd: 90, views,
    foreground: (ctx.camera.camera?.aspect ?? 1.6) < 1 ? 0 : 2,
    avoid: [{ center: lay.start.toArray(), radius: 7 }, { center: lay.pore.toArray(), radius: 14 }, { center: lay.away.toArray(), radius: 8 }],
  });
}

export default {
  ...manifestEntry('export'),
  duration: DURATION,
  // raccord sans voile avec le chapitre 2 (noyau), puis l'ambiance du pore
  place: [[0, 'nucleus'], [S.dock / DURATION, 'pore']],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id] })),
  cheats: ['mrnpCoil', 'exportPath', 'factorsStylized', 'membranesStylized', 'capBead', 'polyAShortened', 'nucleotideBeads', 'chromatinStylized', 'nucleoplasmSparse'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:export';
    root.add(group);
    const holder = new THREE.Group();
    holder.name = 'gene';
    group.add(holder);
    const sc = pre?.sc ?? buildScene(style);
    holder.add(sc.end.group);
    group.add(sc.env.group);
    const lay = pre?.lay ?? layoutOf(sc);
    for (const [o, k] of sc.end.pickables) ctx.picking.register(o, k);
    for (const a of sc.end.arms.arms) {
      if (a.linker) ctx.picking.register(a.linker, 'molecules.items.chromatin');
      if (a.beads) ctx.picking.register(a.beads, 'molecules.items.nucleosome');
    }
    for (const [o, k] of sc.rna.pickables) ctx.picking.register(o, k, typeof k === 'function' ? { roleKey: k } : undefined);
    for (const f of sc.nxf) for (const [o, k] of f.pickables) ctx.picking.register(o, k);
    for (const [o, k] of sc.env.pickables) ctx.picking.register(o, k);
    const { shots, views, reduced } = buildShots(ctx, sc, lay);
    const decor = pre?.decor ?? buildDecor(ctx, views, lay);
    pre = null;
    group.add(decor.group);
    b = { group, holder, sc, lay, decor, shots, views, reduced };
  },

  prepare(ctx) {
    if (b) return true;
    pre ??= {};
    if (!pre.sc) { pre.sc = buildScene(ctx.style); return false; }
    if (!pre.lay) { pre.lay = layoutOf(pre.sc); return false; }
    if (!pre.decor) { pre.decor = buildDecor(ctx, buildShots(ctx, pre.sc, pre.lay).views, pre.lay); return false; }
    return true;
  },

  relayout(ctx) {
    if (!b) return;
    Object.assign(b, buildShots(ctx, b.sc, b.lay));
  },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const motion = ctx.motion;
    const { sc, lay } = b;
    const st = exportState(s, lay.L);
    // horloge de l'agitation : celle du chapitre 2, prolongée (même image au raccord)
    const time = PROCESSING_DURATION + frame.seconds;
    geneDrift(b.holder, frame.time, motion);
    sc.end.update({ time, motion, bubbleOpen: 0 });
    sc.env.update({ time, motion });
    const ms = matureState(time, motion);
    const s5 = (sc.rna.length - 1 + POLYA_SHOWN + DOWNSTREAM_NT) * sc.rna.spacing; // abscisse de l'extrémité 5′
    ms.path = rnaPath(lay, sc.end, st, s5);
    ms.wiggle = 0.03 * (1 - st.coil);
    sc.rna.update(ms);
    b.ms = ms;

    // NXF1–NXT1 : fixés sur la mRNP (côté extérieur de l'enroulement), puis détachés dans le cytoplasme
    sc.nxf.forEach((f, i) => {
      const k = st.nxf * (1 - st.release);
      f.group.visible = k > 0;
      const mv = f.mesh.visible; // drapeau du maillage : réservé aux fondus de raccord de l'application
      f.update({ time, motion, visible: Math.max(k, 1e-3) });
      f.mesh.visible = mv;
      frameAt(lay.traj, st.head - NXF_AT[i], _zW, _f);
      _p.copy(_f.p).addScaledVector(_f.n, (COIL.radius + 0.7 + 3 * st.release) * (i ? -1 : 1));
      f.group.position.copy(toH(_p));
      f.group.quaternion.copy(INV_G);
    });

    b.decor.update(frame.seconds, motion);
    b.holder.updateMatrixWorld(true);

    if (ctx.reducedMotion) {
      const kb = b.shots[b.reduced[Math.max(0, BEATS.filter((x) => s >= x).length - 1)]];
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target);
    } else ctx.camera.follow(b.shots, s);

    // mise au point : sur la mRNP (sa tête, puis son milieu)
    frameAt(lay.traj, st.head - lay.rodLength * 0.35 * st.coil, _zW, _f);
    ctx.camera.setFocus(_q.copy(W0(sc.rna.nucleotidePosition(0, ms, _q))).lerp(_f.p, st.coil));
    labels(s, st, ms, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    const { sc } = b;
    sc.rna.dispose();
    for (const f of sc.nxf) f.dispose();
    sc.env.dispose();
    sc.end.dispose();
    b.group.removeFromParent();
    b = null;
  },
};

const W0 = (v) => b.sc.end.body.localToWorld(v);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const MRNP_PTS = Array.from({ length: 12 }, () => new THREE.Vector3());
const ON_RNA = 'key:molecules.items.mrna|key:molecules.items.rnaBaseU|key:molecules.items.rnaBaseA|key:molecules.items.rnaBaseG|key:molecules.items.rnaBaseC|key:molecules.items.polyA';

// Au plus 3 étiquettes à la fois ; chaque terme du texte de l'étape reste ≥ 2,5 s.
function labels(s, st, ms, ctx) {
  const ov = ctx.overlay;
  const tr = ctx.t;
  const { rna, nxf } = b.sc;
  const lay = b.lay;
  const L = (p, text, o) => ov.label(p, text, o);
  // coiffe 5′ (en tête de la mRNP), du début à la traversée
  // (masquée tant qu'elle est derrière le pore : du trajet jusqu'à sa sortie côté cytoplasme)
  const kCap = fade(s, -1, S.travel + 1.5) + fade(s, S.cross + 3.5, S.cytoplasm - 0.4);
  // sortie du pore : la coiffe est en haut de l'image, étiquette au-dessous
  if (kCap > 0) L(rna.group.localToWorld(_a.copy(rna.anchors(ms).cap)), tr('data.molecule.cap'), { alpha: kCap, dx: -50, dy: s > S.cross ? 44 : -44, expect: 'cap' });
  // mRNP
  const kM = fade(s, 2.5, S.dock - 0.5);
  if (kM > 0) {
    // plusieurs points de l'enroulement : le premier hors de l'interface (écran étroit : bas de l'image sous le panneau)
    for (let k = 0; k < MRNP_PTS.length; k++) W0(rna.nucleotidePosition(Math.round(rna.length * (0.35 + 0.05 * k)), ms, MRNP_PTS[k]));
    ov.labelAmong(MRNP_PTS, tr('chapters.export.labels.mrnp'), { alpha: kM, dx: 50, dy: 46, prefer: [0.5, 0.1], expect: ON_RNA });
  }
  // NXF1–NXT1 : fixé (mRNP, traversée), puis qui se détache
  const kN = st.nxf * (fade(s, 4, S.travel + 3) + fade(s, S.cytoplasm, S.cytoplasm + 3.6));
  if (kN > 0.02) L(nxf[0].group.getWorldPosition(_c), tr('molecules.items.nxf1.name'), { alpha: Math.min(1, kN), dx: 46, dy: -44, expect: 'nxf1' });
  // enveloppe, pore, barrière FG
  const kE = fade(s, S.dock - 0.3, S.cross + 0.6);
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  if (kE > 0) ov.labelAmong(narrow ? lay.marks.envelopeFar : lay.marks.envelope, tr('molecules.items.nuclearEnvelope.name'),
    { alpha: kE, dx: 40, dy: 40, prefer: narrow ? [-0.3, 0.6] : [0.1, 0.55], maxDepth: narrow ? 52 : 40, expect: 'nuclearEnvelope' });
  const kP = fade(s, S.dock, S.cross + 0.8);
  if (kP > 0) ov.labelAmong(lay.marks.pore, tr('molecules.items.nuclearPore.name'), { alpha: kP, dx: 50, dy: -40, prefer: [0.6, 0.3], maxDepth: 40, expect: 'nuclearPore' });
  // barrière FG : dans le canal, vue de profil (pore en coupe)
  const kF = fade(s, S.cross + 2.1, S.cross + 4.9);
  if (kF > 0) ov.labelAmong(lay.marks.fg, tr('molecules.items.fgBarrier.name'), { alpha: kF, dx: 60, dy: 40, prefer: [0.75, 0.25], maxDepth: 40, expect: 'key:molecules.items.fgBarrier' });
  // côtés de l'enveloppe pendant la traversée
  const kS = fade(s, S.cross + 1, S.cross + 3.6), kC = fade(s, S.cross + 1, S.cytoplasm + 1);
  if (kS > 0 || kC > 0) {
    // à droite du pore (côté opposé au panneau), de part et d'autre de l'enveloppe
    L(_a.copy(lay.pore).add(_b.set(6, 0, 0)).addScaledVector(UP, -3.4), tr('chapters.export.labels.nucleusSide'), { kind: 'tag', alpha: kS, dx: 0, dy: 0 });
    L(_c.copy(lay.pore).add(_b.set(6, 0, 0)).addScaledVector(UP, 3.4), tr('chapters.export.labels.cytoplasmSide'), { kind: 'tag', alpha: kC, dx: 0, dy: 0 });
  }
  // fin : l'ARNm dans le cytoplasme
  const kR = fade(s, S.cytoplasm + 1, DURATION + 1);
  if (kR > 0) L(W0(rna.nucleotidePosition(Math.round(rna.length * 0.4), ms, _b)), tr('data.molecule.mrna'), { alpha: kR, dx: 50, dy: 46, expect: ON_RNA });

  // facteur de temps : la traversée (ancrage, passage, libération ≈ 180 ms) est ralentie
  if (s >= S.dock && s < S.cytoplasm + 3) {
    const real = fact('mrnaExportTotalTime').value / 1000;
    ov.note(tr('ui.chapter.slowedBy', { x: ctx.formatNumber(Math.round((S.cytoplasm + 3 - S.dock) / real / 10) * 10) }));
  } else if (s >= S.travel && s < S.dock) ov.note(tr('ui.chapter.accelerated'));
  ov.scale(1 / SCENE_UNITS_PER_NM);
}
