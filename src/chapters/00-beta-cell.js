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
import { createBetaCell, createChromatin, SIZES, SCENE_UNITS_PER_NM, BETA_CELL_DRAW } from '../molecules/index.js';
import { GENE_SHOT, GENE_DNA_STATE, GENE_UPSTREAM, createGeneDna, createGeneArms, geneDrift } from './gene-scene.js';

const DURATION = 38;
const D0 = GENE_SHOT.dist; // distance caméra-cible dans le monde (constante)
const S = { cell: 0, release: 6, restock: 13, nucleus: 19, chromatin: 25.5, gene: 31 };
const DIVE = [19.5, 31.5]; // plongée : du noyau entier au gène
const DIVE_SLOW = 0.9;     // ralenti de la plongée (0 : aucun)…
const DIVE_SLOW_AT = 0.5;  // …centré sur la traversée de l'enveloppe (part de la plongée)
const DIVE_END = 1.18;     // fin de la plongée un peu en retrait du plan du gène (× D0), rejoint ensuite lentement
const CELL_DRAW = 40;      // diamètre de construction de la cellule (createBetaCell)
// échelle propre de la cellule → repère de la bibliothèque (0,18 unité par nm)
const CELL_SCALE = (SIZES.betaCell.nm * SCENE_UNITS_PER_NM) / CELL_DRAW;
// le gène, dans le noyau : à 0,55 rayon du centre, du côté de la coupe (position arbitraire, §7.1)
const LOCUS_IN_NUCLEUS = new THREE.Vector3(0.12, 0.1, 0.55);
// rayon du pore traversé (repère de la cellule ; pore agrandi et vide : simplification « crossedPore »)
const PORE_HOLE = BETA_CELL_DRAW.pathPoreHoleOfCell * CELL_DRAW;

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
  // départ : pose suivie à cet instant (le dernier mouvement vers le noyau peut être en cours : pas de saut)
  const end = trackPose(P.keys, s);
  // après la plongée, lente approche jusqu'au plan du chapitre 1 (pas d'image figée sur le gène)
  if (s >= DIVE[1]) {
    const k = easeInOut(Math.min(1, (s - DIVE[1]) / (DURATION - DIVE[1])));
    return { target: GENE_SHOT.target.slice(), dir: GENE_SHOT.dir.slice(), dist: D0 * (DIVE_END + (1 - DIVE_END) * k) };
  }
  const Dend = D0 * DIVE_END;
  // ralenti à la traversée de l'enveloppe et des premières fibres (x = DIVE_SLOW_AT) : v' = 1 + k·cos(2π(x − xc)),
  // minimum 1 − k en xc + 0,5 ; v(0) = 0, v(1) = 1, monotone
  const x = Math.min(1, (s - DIVE[0]) / (DIVE[1] - DIVE[0]));
  const xc = DIVE_SLOW_AT - 0.5, TAU = 2 * Math.PI;
  const u = easeInOut(x + (DIVE_SLOW * (Math.sin(TAU * (x - xc)) + Math.sin(TAU * xc))) / TAU);
  const dist = Math.exp(Math.log(end.dist) + (Math.log(Dend) - Math.log(end.dist)) * u);
  // la cible glisse vers le gène en proportion de la distance : le gène reste au même endroit de l'image
  const w = (dist - Dend) / (end.dist - Dend);
  return {
    target: [end.target[0] * w + GENE_SHOT.target[0] * (1 - w), end.target[1] * w + GENE_SHOT.target[1] * (1 - w), end.target[2] * w + GENE_SHOT.target[2] * (1 - w)],
    dir: slerpDir(end.dir, GENE_SHOT.dir, smoothstep(0, 1, u)),
    dist,
  };
}

/**
 * Traversée de l'enveloppe nucléaire par un pore : la caméra réelle est décalée par le cadrage (colonne de
 * texte) sur une droite qui passe par la cible ; premier instant où elle entre dans le noyau (ellipsoïde
 * approché), puis trou percé là où ce trajet coupe vraiment l'enveloppe (pas de mur plein à l'écran).
 */
function placePore(ctx) {
  const rig = ctx.camera;
  const { keys, locusCell, nc, Rn } = b;
  // position réelle de la caméra (cadreur compris), ramenée au repère de la cellule
  const camCell = (s) => {
    const pose = molPose(s, { keys });
    const G = D0 / pose.dist;
    const tgt = v3(...pose.target).multiplyScalar(G);
    const pos = v3(...pose.dir).multiplyScalar(D0).add(tgt);
    return rig.guidedPosition(pos, tgt, s).multiplyScalar(1 / (G * CELL_SCALE)).add(locusCell);
  };
  const inside = (p) => ((p.x - nc.x) / Rn) ** 2 + ((p.y - nc.y) / (0.9 * Rn)) ** 2 + ((p.z - nc.z) / (0.95 * Rn)) ** 2 < 1;
  let sIn = DIVE[0];
  while (sIn < DIVE[1] && !inside(camCell(sIn))) sIn += 0.01;
  b.cell.openPore(camCell(Math.max(DIVE[0], sIn - 0.5)), camCell(Math.min(DIVE[1], sIn + 0.5)), PORE_HOLE);
}

export default {
  ...manifestEntry('betaCell'),
  duration: DURATION,
  // cytoplasme, puis noyau quand la caméra traverse l'enveloppe nucléaire (raccord sans voile avec le chapitre 1)
  place: [[0, 'cytoplasm'], [24 / DURATION, 'nucleus']],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id] })),
  cheats: ['betaCellOwnScale', 'betaCellDetails', 'membranesStylized', 'exocytosisStylized', 'diveScale', 'crossedPore', 'chromatinStylized', 'nucleoplasmSparse'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:betaCell';
    root.add(group);
    const world = new THREE.Group(); // repère de la bibliothèque, mis à l'échelle G
    world.name = 'world';
    group.add(world);

    // cellule en coupe, placée pour que le gène soit à l'origine
    const cell = createBetaCell(style, { diameter: CELL_DRAW, exocytosis: 14 });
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
      // fibres de fond : teinte de la foule du lieu (sombres, floues), pour que le collier net du gène domine
      fibers: 28, territoryRadius: Rn * CELL_SCALE * 0.8, fiberRadius: 5, look: { fiberRole: 'crowd' },
      clear: { dir: [0.1, 0.25, 1], angle: 0.2, radius: 40, center: ncMol.clone().negate().toArray() }, seed: 151,
    });
    territory.group.position.copy(ncMol);
    // support du gène (repère tourné + agitation commune avec le chapitre 1)
    const holder = new THREE.Group();
    holder.name = 'gene';
    holder.add(dna.group, arms.group);
    world.add(holder, territory.group);

    for (const m of [cell, territory]) for (const [o, k] of m.pickables) ctx.picking.register(o, k);
    // perles des bras : nucléosomes ; fil de liaison : chromatine
    for (const a of arms.arms) {
      if (a.linker) ctx.picking.register(a.linker, 'molecules.items.chromatin');
      if (a.beads) ctx.picking.register(a.beads, 'molecules.items.nucleosome');
    }
    // ADN du gène : le gène INS (ses brins et ses bases ne se lisent qu'au chapitre 1)
    for (const [o] of dna.pickables) ctx.picking.register(o, 'molecules.items.insGene');

    // plans (repère de la bibliothèque) : cellule entière, pôle de sécrétion, Golgi, noyau entier
    const A = cell.anchors;
    const cellC = toMol(new THREE.Vector3());
    const D = CELL_SCALE * CELL_DRAW; // diamètre de la cellule (unités)
    // exocytose vue de profil (membrane par la tranche), un peu du dehors : le nuage s'écarte vers la caméra
    const relDir = A.fusionNormal.clone().multiplyScalar(0.45).add(v3(0, 0.15, 1)).normalize().toArray();
    const keys = [
      { at: S.cell, target: cellC.toArray(), dir: nrm([0.2, 0.55, 1]), dist: D * 1.9 },
      // exocytose vue de profil (membrane par la tranche) : le granule nommé s'arrime, fusionne et libère son contenu
      // arrimage : cadré sur le granule de tête ; fusion : sur son pore
      { at: S.release - 0.5, target: toMol(A.leadGranule).lerp(toMol(A.fusion), 0.4).toArray(), dir: relDir, dist: D * 0.17 },
      { at: S.release + 3, target: toMol(A.fusion).toArray(), dir: relDir, dist: D * 0.12 }, // le geste de tête : un tiers de la hauteur
      // reconstitution : Golgi et granules neufs vus d'au-dessus du RE (aucun feuillet ni granule stocké entre eux
      // et la caméra), tenus jusqu'au départ vers le noyau
      { at: S.restock - 0.7, target: toMol(A.restock).lerp(toMol(A.golgi), 0.5).toArray(), dir: nrm([0.3, 0.6, 0.75]), dist: D * 0.32 },
      { at: S.nucleus - 1.2, target: toMol(A.restock).lerp(toMol(A.golgi), 0.5).toArray(), dir: nrm([0.25, 0.55, 0.8]), dist: D * 0.34 },
      { at: S.nucleus + 0.4, target: toMol(nc).lerp(nucFront, 0.3).toArray(), dir: nrm([0.1, 0.22, 1]), dist: Rn * CELL_SCALE * 4.2 },
    ];
    // traversée de l'enveloppe nucléaire par un pore : premier instant où la caméra entre dans le noyau
    // (ellipsoïde approché), puis trou percé là où le trajet coupe vraiment l'enveloppe (pas de mur plein)
    b = { cell, keys, locusCell, nc, Rn };
    placePore(ctx);

    // repères d'étiquettes (repère de la bibliothèque)
    const marks = {
      nucleus: toMol(nc.clone().add(v3(-0.45, 0.75, 0.5).normalize().multiplyScalar(Rn))),
      golgi: toMol(A.golgi), granules: toMol(A.leadGranule), restock: toMol(A.freshGranule),
      er: toMol(A.er),
      gene: dna.axisPoint(GENE_UPSTREAM + 24, new THREE.Vector3(), GENE_DNA_STATE),
      geneOn: dna.codingBaseTip(GENE_UPSTREAM + 24, GENE_DNA_STATE, new THREE.Vector3()), // sur une paire de bases du gène
      // repères du promoteur, aux mêmes places qu'au début du chapitre 1 (raccord)
      tata: dna.codingBaseTip(GENE_UPSTREAM + Math.round((GENE.tataBox.from + GENE.tataBox.to) / 2), GENE_DNA_STATE, new THREE.Vector3()).add(v3(0, 0.55, 0)),
      plusOne: dna.codingBaseTip(GENE_UPSTREAM, GENE_DNA_STATE, new THREE.Vector3()).add(v3(0, 0.55, 0)),
    };
    b = { ...b, group, world, holder, cell, dna, arms, territory, P: { keys }, marks, nucFront, ncMol, toMol, fusion: new THREE.Vector3(), leadP: new THREE.Vector3(),
      beads: arms.arms.flatMap((a) => a.centers),
      // milieux entre perles voisines : sur l'ADN de liaison du collier (ancres de « Chromatine »)
      links: arms.arms.flatMap((a) => a.centers.slice(0, -1).map((c, i) => c.clone().lerp(a.centers[i + 1], 0.5))), linksW: [],
      // chromosome : nommé sur l'ADN en amont du gène ou sur le collier qui le prolonge
      beadsW: [], chrW: [],
      chrPts: [...Array.from({ length: 12 }, (_, i) => dna.strandPoint('coding', i * 2, GENE_DNA_STATE)), /* squelette : l'axe passe dans le sillon */ ...arms.arms[0].centers.slice(0, 6)] };
  },

  /** Mise en page changée : le cadrage de la caméra aussi, donc le point où elle traverse l'enveloppe. */
  relayout(ctx) {
    if (b) placePore(ctx);
  },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const motion = ctx.motion;
    // cellule : exocytose (granules stockés libérés d'abord), puis granules neufs près du Golgi
    const release = smoothstep(S.release - 0.2, S.restock + 2, s);
    b.cell.update({ time: frame.seconds, motion, release, restock: smoothstep(S.restock + 0.3, S.restock + 3, s) });
    b.release = release;
    b.dna.update({ ...GENE_DNA_STATE, time: frame.seconds, motion: 0 });
    b.arms.update({});
    b.territory.update({});

    // plongée : pose de la caméra dans le repère de la bibliothèque, puis monde mis à l'échelle G = D0 / distance
    const pose = molPose(s, b.P);
    // pendant la plongée, le cadreur ne décale ni ne recule la caméra pour l'interface (trajet continu, pore)
    b.group.userData.noFraming = s > DIVE[0] - 1 && s < DIVE[1] - 1;
    const G = D0 / pose.dist;
    b.world.scale.setScalar(G);
    b.world.updateMatrixWorld();
    geneDrift(b.holder, frame.time, motion);
    _a.set(...pose.target).multiplyScalar(G);
    _b.set(...pose.dir).multiplyScalar(D0).add(_a);
    ctx.camera.setShot(_b, _a);
    // mise au point : la cible, puis à mi-chemin du gène (glissement continu : barre d'échelle sans saut)
    ctx.camera.setFocus(_c.copy(_a).multiplyScalar(1 - 0.5 * smoothstep(DIVE[0] + 1, DIVE[0] + 3, s)));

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
// points du support du gène (repère local) → scène, dans des tableaux réservés (lus au rendu des étiquettes)
function geneWorld(src, dst) {
  const m = b.holder.matrixWorld;
  for (let i = 0; i < src.length; i++) (dst[i] ??= new THREE.Vector3()).copy(src[i]).applyMatrix4(m);
  dst.length = src.length;
  return dst;
}

function labels(s, G, ctx) {
  const ov = ctx.overlay, tr = ctx.t, m = b.marks;
  const at = (p) => _c.copy(p).multiplyScalar(G);
  const gw = (p) => _c.copy(p).applyMatrix4(b.holder.matrixWorld);
  // cellule : noyau, Golgi, RE au plan d'ensemble ; granule stocké nommé une fois le plan de l'exocytose posé
  ov.label(at(m.nucleus), tr('molecules.items.nucleus.name'), { alpha: fade(s, 1, S.release) + fade(s, S.nucleus + 0.6, S.nucleus + 2.4) });
  ov.label(at(m.golgi), tr('molecules.items.golgi.name'), { alpha: fade(s, 1.6, S.release) + fade(s, S.restock + 0.8, S.nucleus - 0.2), dx: 30, dy: -30, expect: 'golgiMembrane' });
  ov.label(at(m.er), tr('molecules.items.erMembrane.name'), { alpha: fade(s, 2.2, S.release), dx: 36, dy: 30, expect: 'erMembrane' });
  // granule de sécrétion : nommé sur le granule de tête qui s'arrime (suivi pendant son déplacement)
  ov.label(at(b.toMol(b.cell.leadGranule(b.release, b.leadP))), tr('molecules.items.granule.name'), { alpha: fade(s, S.release + 0.6, S.release + 3.4), dx: -40, dy: -40, expect: 'granuleMembrane|granuleCore' });
  // exocytose : nommée sur le pore du granule de tête, seulement pendant son geste (fusion, nuage)
  const kExo = b.cell.fusion(b.release, b.fusion);
  if (kExo > 0) ov.label(at(b.toMol(b.fusion)), tr('data.glossary.exocytosis.term'), { alpha: kExo, dx: 40, dy: 30, expect: 'granuleMembrane|granuleCore' });
  // granules neufs (reconstitution), nommés quand ils sont formés
  ov.label(at(m.restock), tr('chapters.betaCell.labels.newGranules'), { alpha: fade(s, S.restock + 1.2, S.nucleus - 0.2), dx: 40, dy: 34, expect: 'granuleMembrane|granuleCore' });
  // ellipse : la reconstitution des stocks prend des heures (SCIENCE.md §3 étape 0)
  if (s >= S.restock + 0.5 && s < S.nucleus) ov.note(tr('ui.chapter.timeSkip'));
  // chromatine, nucléosome, chromosome : ancrés sur la fibre ou la perle la mieux placée dans l'image réelle
  // chromatine : sur le collier net du gène (pas sur une fibre floue du fond) ; nucléosome : sur une perle
  // (écran étroit : le collier est en haut à gauche, la caméra reculée voit des fibres proches à droite)
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  ov.labelAmong(geneWorld(b.links, b.linksW), tr('molecules.items.chromatin.name'), { prefer: narrow ? [-0.05, 0.3] : [0.5, 0.3], alpha: fade(s, S.chromatin - 0.4, S.gene), dx: -40, dy: -36, expect: 'dnaCoding' });
  ov.labelAmong(geneWorld(b.beads, b.beadsW), tr('data.glossary.nucleosome.term'), { prefer: narrow ? [-0.4, 0.3] : [0.3, -0.3], alpha: fade(s, S.chromatin + 1.2, S.gene + 3), dx: 40, dy: 34, expect: 'key:molecules.items.nucleosome' });
  const kG = fade(s, S.gene + 0.8, DURATION); // s'efface avant le raccord (le chapitre 1 ne le reprend pas)
  ov.labelAmong(geneWorld(b.chrPts, b.chrW), tr('chapters.betaCell.labels.chromosome', { chr: GENE.chromosome, band: GENE.band }), { prefer: [0.1, 0.5], alpha: fade(s, S.gene + 0.8, S.gene + 3.2), dx: -20, dy: -46, expect: 'dnaCoding|baseA|baseC|baseG|baseT' });
  ov.label(gw(_b.copy(m.geneOn)), tr('chapters.betaCell.labels.gene'), { alpha: kG, dx: 30, dy: -52, expect: 'key:molecules.items.insGene' });
  const kT = fade(s, S.gene + 3, 1e9); // relayés par le chapitre 1 (mêmes ancres)
  const box = GENE.tataBox, sg = (x) => (x < 0 ? `−${ctx.formatNumber(-x)}` : ctx.formatNumber(x));
  ov.label(gw(m.tata), tr('molecules.sheet.tata', { from: sg(box.from), to: sg(box.to) }), { kind: 'tag', alpha: kT });
  ov.label(gw(m.plusOne), '+1', { kind: 'tag', alpha: kT });
  // barre d'échelle : nm par unité du monde
  ov.scale(1 / SCENE_UNITS_PER_NM / G);
}
