// Chapitre 0 — La cellule β. Vue en coupe (noyau, RE, Golgi, granules), la glycémie s'élève : les granules
// stockés sont libérés d'abord (exocytose), puis les stocks sont reconstitués. Ensuite, plongée continue
// jusqu'au gène INS : enveloppe nucléaire, chromatine, nucléosomes, puis le début du gène (chromosome 11),
// exactement tel que le chapitre 1 le reprend.
//
// Plongée : tout est construit dans un seul repère, à l'échelle de la bibliothèque (0,18 unité par nm), le gène
// à l'origine. Un groupe « monde » mis à l'échelle G = D0 / distance garde la caméra à D0 unités de sa cible
// (brouillard et profondeur de champ inchangés) pendant que la distance réelle passe de quelques µm à
// quelques nm : l'échelle change sans rupture, la barre d'échelle suit (SCIENCE.md §5.2, §7.1).
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { trackPose, easeInOut, smoothstep, slerpDir } from '../core/math.js';
import { fact } from '../data/facts.js';
import { GENE } from '../data/insulin.js';
import { createBetaCell, createChromatin, SIZES, SCENE_UNITS_PER_NM } from '../molecules/index.js';
import { GENE_SHOT, GENE_DNA_STATE, GENE_UPSTREAM, createGeneDna, createGeneArms } from './gene-scene.js';

const DURATION = 38;
const D0 = GENE_SHOT.dist; // distance caméra-cible dans le monde (constante)
const S = { cell: 0, release: 6, restock: 13, nucleus: 19, chromatin: 25.5, gene: 31 };
const DIVE = [19.5, 31.5]; // plongée : du noyau entier au gène
const CELL_DRAW = 40;      // diamètre de construction de la cellule (createBetaCell)
// échelle propre de la cellule → repère de la bibliothèque (0,18 unité par nm)
const CELL_SCALE = (SIZES.betaCell.nm * SCENE_UNITS_PER_NM) / CELL_DRAW;
// le gène, dans le noyau : à 0,55 rayon du centre, du côté de la coupe (position arbitraire, §7.1)
const LOCUS_IN_NUCLEUS = new THREE.Vector3(0.12, 0.1, 0.55);

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const nrm = (a) => v3(...a).normalize().toArray();

// valeurs insérées dans les textes des temps forts (src/data)
const BEAT_PARAMS = {
  chromatin: { d: String(fact('nucleosomeDiameter').value), bp: String(fact('nucleosomeBp').value) },
  gene: { chr: GENE.chromosome, band: GENE.band },
};

let b = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _off = new THREE.Vector3();

/** Pose de la caméra dans le repère de la bibliothèque (unités à 0,18/nm) à l'instant s : fonction pure. */
function molPose(s, P) {
  if (s <= DIVE[0]) {
    const pose = trackPose(P.keys, s);
    return { target: pose.target, dir: pose.dir, dist: pose.dist };
  }
  const end = P.keys[P.keys.length - 1];
  const u = easeInOut(Math.min(1, (s - DIVE[0]) / (DIVE[1] - DIVE[0])));
  const dist = Math.exp(Math.log(end.dist) + (Math.log(D0) - Math.log(end.dist)) * u);
  // la cible glisse vers le gène en proportion de la distance : le gène reste au même endroit de l'image
  const w = (dist - D0) / (end.dist - D0);
  return {
    target: [end.target[0] * w + GENE_SHOT.target[0] * (1 - w), end.target[1] * w + GENE_SHOT.target[1] * (1 - w), end.target[2] * w + GENE_SHOT.target[2] * (1 - w)],
    dir: slerpDir(end.dir, GENE_SHOT.dir, smoothstep(0, 1, u)),
    dist,
  };
}

export default {
  ...manifestEntry('betaCell'),
  duration: DURATION,
  // cytoplasme, puis noyau quand la caméra traverse l'enveloppe nucléaire (raccord sans voile avec le chapitre 1)
  place: [[0, 'cytoplasm'], [24 / DURATION, 'nucleus']],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id] })),
  cheats: ['betaCellOwnScale', 'betaCellDetails', 'membranesStylized', 'exocytosisStylized', 'diveScale', 'chromatinStylized'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:betaCell';
    root.add(group);
    const world = new THREE.Group(); // repère de la bibliothèque, mis à l'échelle G
    world.name = 'world';
    group.add(world);

    // cellule en coupe, placée pour que le gène soit à l'origine
    const cell = createBetaCell(style, { diameter: CELL_DRAW, exocytosis: 7 });
    const nc = cell.anchors.nucleus, Rn = cell.anchors.nucleusRadius;
    const locusCell = nc.clone().addScaledVector(LOCUS_IN_NUCLEUS, Rn);
    cell.group.scale.setScalar(CELL_SCALE);
    cell.group.position.copy(locusCell).multiplyScalar(-CELL_SCALE);
    world.add(cell.group);
    const toMol = (p) => p.clone().sub(locusCell).multiplyScalar(CELL_SCALE);

    // gène nu à l'origine (même ADN que le chapitre 1) et ses bras de chromatine ; fibres du noyau autour
    const dna = createGeneDna(style);
    const arms = createGeneArms(style, dna);
    const nucFront = toMol(nc.clone().add(v3(0.12, 0.1, 1).normalize().multiplyScalar(Rn))); // point de l'enveloppe face à la caméra
    // fibres du noyau : centrées sur le noyau et contenues dans l'enveloppe (l'ADN ne quitte jamais le noyau)
    const ncMol = toMol(nc);
    const territory = createChromatin(style, {
      fibers: 30, territoryRadius: Rn * CELL_SCALE * 0.8, fiberRadius: 6,
      clear: { dir: [0.1, 0.25, 1], angle: 0.35, radius: 40, center: ncMol.clone().negate().toArray() }, seed: 151,
    });
    territory.group.position.copy(ncMol);
    world.add(dna.group, arms.group, territory.group);

    for (const m of [cell, arms, territory]) for (const [o, k] of m.pickables) ctx.picking.register(o, k);
    // ADN du gène : brins seulement (ses bases ne se lisent qu'au chapitre 1)
    for (const [o, k] of dna.pickables) if (typeof k === 'string') ctx.picking.register(o, k);

    // plans (repère de la bibliothèque) : cellule entière, pôle de sécrétion, Golgi, noyau entier
    const A = cell.anchors;
    const cellC = toMol(new THREE.Vector3());
    const D = CELL_SCALE * CELL_DRAW; // diamètre de la cellule (unités)
    const keys = [
      { at: S.cell, target: cellC.toArray(), dir: nrm([0.2, 0.55, 1]), dist: D * 1.9 },
      // exocytose vue de biais depuis l'extérieur de la membrane : les granules stockés sont derrière le point de fusion
      { at: S.release - 0.5, target: toMol(A.release).toArray(), dir: A.release.clone().normalize().multiplyScalar(0.35).add(v3(0, 0.25, 1)).normalize().toArray(), dist: D * 0.62 },
      { at: S.restock, target: toMol(A.restock).toArray(), dir: nrm([0.5, 0.3, 1]), dist: D * 0.85 },
      { at: S.nucleus - 2, target: toMol(nc).lerp(nucFront, 0.3).toArray(), dir: nrm([0.1, 0.22, 1]), dist: Rn * CELL_SCALE * 4.2 },
    ];
    // repères d'étiquettes (repère de la bibliothèque)
    const marks = {
      nucleus: toMol(nc.clone().add(v3(-0.45, 0.75, 0.5).normalize().multiplyScalar(Rn))),
      golgi: toMol(A.golgi), granules: toMol(A.release), restock: toMol(A.restock), exo: toMol(A.releaseOut),
      er: toMol(A.er),
      gene: dna.axisPoint(GENE_UPSTREAM + 24, new THREE.Vector3(), GENE_DNA_STATE),
      // repères du promoteur, aux mêmes places qu'au début du chapitre 1 (raccord)
      tata: dna.codingBaseTip(GENE_UPSTREAM + Math.round((GENE.tataBox.from + GENE.tataBox.to) / 2), GENE_DNA_STATE, new THREE.Vector3()).add(v3(0, 0.55, 0)),
      plusOne: dna.codingBaseTip(GENE_UPSTREAM, GENE_DNA_STATE, new THREE.Vector3()).add(v3(0, 0.55, 0)),
    };
    b = { group, world, cell, dna, arms, territory, P: { keys }, marks, nucFront, ncMol,
      beads: arms.arms.flatMap((a) => a.centers),
      // chromosome : nommé sur l'ADN en amont du gène ou sur le collier qui le prolonge
      chrPts: [...Array.from({ length: 12 }, (_, i) => dna.axisPoint(i * 2, new THREE.Vector3(), GENE_DNA_STATE)), ...arms.arms[0].centers.slice(0, 6)] };
  },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const motion = ctx.motion;
    // cellule : exocytose (granules stockés libérés d'abord), puis granules neufs près du Golgi
    b.cell.update({
      time: frame.seconds, motion,
      release: smoothstep(S.release + 1, S.restock - 0.5, s),
      restock: smoothstep(S.restock + 1, S.nucleus - 0.5, s),
    });
    b.dna.update({ ...GENE_DNA_STATE, time: frame.seconds, motion: 0 });
    b.arms.update({});
    b.territory.update({});

    // plongée : pose de la caméra dans le repère de la bibliothèque, puis monde mis à l'échelle G = D0 / distance
    const pose = molPose(s, b.P);
    const G = D0 / pose.dist;
    b.world.scale.setScalar(G);
    _a.set(...pose.target).multiplyScalar(G);
    _b.set(...pose.dir).multiplyScalar(D0).add(_a);
    ctx.camera.setShot(_b, _a);
    ctx.camera.setFocus(s < DIVE[0] + 2 ? _a : _c.set(0, 0, 0).lerp(_a, 0.5));

    labels(s, G, ctx);
  },

  exit() {
    if (!b) return;
    b.territory.dispose();
    b.arms.dispose();
    b.dna.dispose();
    b.cell.dispose();
    b.group.removeFromParent();
    b = null;
  },
};

const fade = (s, a, z, w = 0.8) => smoothstep(a, a + w, s) * (1 - smoothstep(z - w, z, s));

function labels(s, G, ctx) {
  const ov = ctx.overlay, tr = ctx.t, m = b.marks;
  const at = (p) => _c.copy(p).multiplyScalar(G);
  ov.label(at(m.nucleus), tr('molecules.items.nucleus.name'), { alpha: fade(s, 1, S.release) + fade(s, S.nucleus, S.nucleus + 4.5) });
  ov.label(at(m.golgi), tr('molecules.items.golgi.name'), { alpha: fade(s, 1.6, S.release) + fade(s, S.restock + 0.5, S.nucleus), dx: 30, dy: -30 });
  ov.label(at(m.er), tr('molecules.items.erMembrane.name'), { alpha: fade(s, 2.2, S.release), dx: 36, dy: 30 });
  ov.label(at(m.granules), tr('molecules.items.granule.name'), { alpha: fade(s, S.release + 0.5, S.release + 3.5), dx: -40, dy: -40 });
  ov.label(at(m.exo), tr('data.glossary.exocytosis.term'), { alpha: fade(s, S.release + 3, S.restock + 0.5), dx: 40, dy: 30 });
  // ellipse : la reconstitution des stocks prend des heures (SCIENCE.md §3 étape 0)
  if (s >= S.restock + 0.5 && s < S.nucleus) ov.note(tr('ui.chapter.timeSkip'));
  // chromatine, nucléosome, chromosome : ancrés sur la fibre ou la perle la mieux placée dans l'image réelle
  ov.labelAmong(b.territory.fiberPoints, tr('molecules.items.chromatin.name'), { scale: G, offset: _off.copy(b.ncMol).multiplyScalar(G), prefer: [0.45, 0.35], alpha: fade(s, S.chromatin - 1.5, S.gene), dx: -40, dy: -30 });
  ov.labelAmong(b.beads, tr('data.glossary.nucleosome.term'), { scale: G, prefer: [0.35, -0.3], alpha: fade(s, S.chromatin + 2, S.gene + 3), dx: 40, dy: 34 });
  const kG = fade(s, S.gene + 0.8, DURATION); // s'efface avant le raccord (le chapitre 1 ne le reprend pas)
  ov.labelAmong(b.chrPts, tr('chapters.betaCell.labels.chromosome', { chr: GENE.chromosome, band: GENE.band }), { scale: G, prefer: [0.1, 0.5], alpha: fade(s, S.gene + 0.8, S.gene + 3.2), dx: -20, dy: -46 });
  ov.label(at(m.gene).add(_b.set(0, 0.9 * G, 0)), tr('chapters.betaCell.labels.gene'), { alpha: kG });
  const kT = fade(s, S.gene + 3, 1e9); // relayés par le chapitre 1 (mêmes ancres)
  const box = GENE.tataBox, sg = (x) => (x < 0 ? `−${ctx.formatNumber(-x)}` : ctx.formatNumber(x));
  ov.label(at(m.tata), tr('molecules.sheet.tata', { from: sg(box.from), to: sg(box.to) }), { kind: 'tag', alpha: kT });
  ov.label(at(m.plusOne), '+1', { kind: 'tag', alpha: kT });
  // barre d'échelle : nm par unité du monde
  ov.scale(1 / SCENE_UNITS_PER_NM / G);
}
