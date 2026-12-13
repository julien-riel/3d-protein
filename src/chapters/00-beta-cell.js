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
import { easeInOut, smoothstep, slerpDir } from '../core/math.js';
import { fact } from '../data/facts.js';
import { GENE } from '../data/insulin.js';
import { createBetaCell, createChromatin, SIZES, SCENE_UNITS_PER_NM, BETA_CELL_DRAW } from '../molecules/index.js';
import { GENE_SHOT, GENE_DNA_STATE, GENE_UPSTREAM, TAG_OFF, createGeneDna, createGeneArms, geneDrift } from './gene-scene.js';

const DURATION = 38;
const D0 = GENE_SHOT.dist; // distance caméra-cible dans le monde (constante)
const S = { cell: 0, release: 7, restock: 14, nucleus: 20, chromatin: 26.5, gene: 31 };
// mouvements de caméra entre plans fixes [début, fin] (s) ; la plongée se tient à l'échelle des nucléosomes
// (vers les granules neufs : recul jusqu'à voir les deux sites, puis approche, sans traverser le RE)
// (grand écran : vue d'ensemble tenue toute l'étape 1, plongée vers l'exocytose à l'étape 2 ; revue D5 passe 2, avant
// 3,8–7 s ; écran étroit : plongée finie au début de l'étape 2, comme avant : en cours de plongée, l'exocytose passait
// sous le panneau à 63 % à 7,8 s ; revue D5 passe 3 ; fusion du granule à 8,6 s sur les deux formats : partie à 7 s,
// elle le réduisait déjà à 27 % de la hauteur au début de l'étape)
const EXO_WIDE = [S.release, S.release + 3.2], EXO_NARROW = [3.8, S.release];
const RELEASE0 = S.release + 1.6; // début de la fusion du granule de tête (s) : granule entier au début de l'étape 2
let MOVES, MOVE;
/** Mouvements selon la mise en page (enter, relayout) : l'image reste une fonction du temps à mise en page donnée. */
function setMoves(narrow) {
  const exo = narrow ? EXO_NARROW : EXO_WIDE;
  MOVES = [[exo[0], exo[1], 'cell', 'exo'], [13.3, 15.4, 'exo', 'mid'], [15.4, 16.9, 'mid', 'restock'], [19.6, 22.4, 'restock', 'nucleus']];
  MOVE = { exo: MOVES[0], restock: [MOVES[1][0], MOVES[2][1]], nucleus: MOVES[3] };
}
setMoves(false);
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const DIVE = [22.4, 33.3];   // plongée : du noyau entier au gène
const HOLD = [26.8, 30.8];   // pause de la plongée sur le collier de nucléosomes (perles lisibles)
const HOLD_DIST = 82;        // distance de la pause (repère de la bibliothèque : perle de 11 nm ≈ 35 px sur 900 px)
const DIVE_END = 1.18;       // fin de la plongée un peu en retrait du plan du gène (× D0), rejoint ensuite lentement
const CELL_DRAW = 40;        // diamètre de construction de la cellule (createBetaCell)
// échelle propre de la cellule → repère de la bibliothèque (0,18 unité par nm)
const CELL_SCALE = (SIZES.betaCell.nm * SCENE_UNITS_PER_NM) / CELL_DRAW;
// le gène, dans le noyau : à 0,55 rayon du centre, du côté de la coupe (position arbitraire, §7.1)
const LOCUS_IN_NUCLEUS = new THREE.Vector3(0.12, 0.1, 0.55);
// rayon du pore traversé (repère de la cellule ; pore agrandi et vide : simplification « crossedPore »)
const PORE_HOLE = BETA_CELL_DRAW.pathPoreHoleOfCell * CELL_DRAW;
// mouvement réduit : un plan fixe par étape (instant représentatif de l'étape), coupe franche entre deux
// formation des granules neufs [début, fin] (s) : à l'arrivée sur le Golgi ; en mouvement réduit (plan fixe dès le
// début de l'étape), dès le début de l'étape : ils ne restent pas des points de 2 px pendant la moitié de l'étape
// (revue D5) ; approche plus courte, granules formés dès 18 s (des points de 5 px à 17 s ; revue D5 passe 2)
const RESTOCK = (ctx) => (ctx.reducedMotion ? [S.restock + 0.4, S.restock + 3] : [MOVE.restock[1] - 0.5, MOVE.restock[1] + 1.3]);
const REDUCED_AT = { cell: 0, release: MOVE.exo[1], restock: MOVE.restock[1], nucleus: MOVE.nucleus[1], chromatin: (HOLD[0] + HOLD[1]) / 2, gene: DURATION };

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const nrm = (a) => v3(...a).normalize().toArray();
const lerp3 = (a, z, k) => [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k, a[2] + (z[2] - a[2]) * k];

// valeurs insérées dans les textes des temps forts (src/data)
const BEAT_PARAMS = {
  chromatin: { d: String(fact('nucleosomeDiameter').value), bp: String(fact('nucleosomeBp').value) },
  gene: { chr: GENE.chromosome, band: GENE.band },
};

let b = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

/**
 * Mouvement d'un plan à l'autre (k de 0 à 1, déjà adouci) : distance interpolée en logarithme (le changement
 * d'échelle garde le même rythme du début à la fin), cible qui glisse en proportion de la distance parcourue (le
 * sujet d'arrivée reste en place dans l'image pendant l'approche), direction sur la sphère.
 */
function zoomPose(A, Z, k) {
  const dist = Math.exp(Math.log(A.dist) + (Math.log(Z.dist) - Math.log(A.dist)) * k);
  const w = Math.abs(A.dist - Z.dist) > 1e-6 ? (dist - Z.dist) / (A.dist - Z.dist) : 1 - k;
  return { target: lerp3(Z.target, A.target, w), dir: slerpDir(A.dir, Z.dir, k), dist };
}

/** Pose de la caméra dans le repère de la bibliothèque (unités à 0,18/nm) à l'instant s : fonction pure. */
function molPose(s, P) {
  if (s < DIVE[0]) {
    let i = 0;
    while (i + 1 < MOVES.length && s >= MOVES[i + 1][0]) i++;
    const [t0, t1, a, z] = MOVES[i];
    return zoomPose(P[a], P[z], smoothstep(t0, t1, s));
  }
  // plongée : distance par paliers (approche, pause sur le collier, fin), cible et direction suivent la distance
  const N = P.nucleus, Dend = D0 * DIVE_END;
  let dist;
  if (s >= DIVE[1]) return { target: GENE_SHOT.target.slice(), dir: GENE_SHOT.dir.slice(), dist: D0 * (DIVE_END + (1 - DIVE_END) * easeInOut(Math.min(1, (s - DIVE[1]) / (DURATION - DIVE[1])))) };
  const logLerp = (d0, d1, k) => Math.exp(Math.log(d0) + (Math.log(d1) - Math.log(d0)) * k);
  if (s < HOLD[0]) dist = logLerp(N.dist, HOLD_DIST * 1.2, smoothstep(DIVE[0], HOLD[0], s));
  else if (s < HOLD[1]) dist = logLerp(HOLD_DIST * 1.2, HOLD_DIST, smoothstep(HOLD[0], HOLD[1], s));
  else dist = logLerp(HOLD_DIST, Dend, smoothstep(HOLD[1], DIVE[1], s));
  const w = (dist - Dend) / (N.dist - Dend);
  const u = Math.log(N.dist / dist) / Math.log(N.dist / Dend);
  return { target: lerp3(GENE_SHOT.target, N.target, w), dir: slerpDir(N.dir, GENE_SHOT.dir, smoothstep(0, 1, u)), dist };
}

/** Pose effective : en mouvement réduit, le plan fixe de l'étape en cours (coupe franche d'une étape à l'autre). */
function poseAt(s, P, reduced) {
  if (!reduced) return molPose(s, P);
  let id = 'cell';
  for (const [k, at] of Object.entries(S)) if (s >= at) id = k;
  return molPose(REDUCED_AT[id], P);
}

/**
 * Plan de l'exocytose : la caméra réelle est décalée par le cadrage (colonne de texte), donc le rayon qui va au point
 * de fusion n'est pas l'axe du plan. On corrige la direction pour que ce rayon fasse 10° avec le plan de la membrane,
 * côté extérieur (membrane presque par la tranche, l'Ω de profil, et le col du pore ouvert vers la caméra).
 */
const EXO_TILT = Math.sin(THREE.MathUtils.degToRad(10)); // vue 10° côté extérieur : le col du pore se lit en ellipse
function aimExo(ctx) {
  const P = b.P.exo, n = b.fusionN, G = D0 / P.dist;
  const tgt = v3(...P.target).multiplyScalar(G), F = b.fusionMol.clone().multiplyScalar(G);
  const at = (MOVE.exo[1] + S.restock) / 2;
  let dir = v3(0, 0.15, 1).projectOnPlane(n).normalize();
  for (let k = 0; k < 4; k++) {
    const pos = ctx.camera.guidedPosition(dir.clone().multiplyScalar(D0).add(tgt), tgt, at);
    const ray = F.clone().sub(pos).normalize();
    dir.addScaledVector(n, ray.dot(n) + EXO_TILT).normalize();
  }
  P.dir = dir.toArray();
}

/**
 * Traversée de l'enveloppe nucléaire par un pore : la caméra réelle est décalée par le cadrage (colonne de
 * texte) sur une droite qui passe par la cible ; premier instant où elle entre dans le noyau (ellipsoïde
 * approché), puis trou percé là où ce trajet coupe vraiment l'enveloppe (pas de mur plein à l'écran).
 */
function placePore(ctx) {
  const rig = ctx.camera;
  const { P, locusCell, nc, Rn } = b;
  // position réelle de la caméra (cadreur compris), ramenée au repère de la cellule
  const camCell = (s) => {
    const pose = molPose(s, P);
    const G = D0 / pose.dist;
    const tgt = v3(...pose.target).multiplyScalar(G);
    const pos = v3(...pose.dir).multiplyScalar(D0).add(tgt);
    return rig.guidedPosition(pos, tgt, s).multiplyScalar(1 / (G * CELL_SCALE)).add(locusCell);
  };
  const inside = (p) => ((p.x - nc.x) / Rn) ** 2 + ((p.y - nc.y) / (0.9 * Rn)) ** 2 + ((p.z - nc.z) / (0.95 * Rn)) ** 2 < 1;
  let sIn = DIVE[0];
  while (sIn < DIVE[1] && !inside(camCell(sIn))) sIn += 0.01;
  b.poreAt = sIn;
  b.cell.openPore(camCell(Math.max(DIVE[0], sIn - 0.5)), camCell(Math.min(DIVE[1], sIn + 0.5)), PORE_HOLE);
}

export default {
  ...manifestEntry('betaCell'),
  duration: DURATION,
  // cytoplasme, puis noyau quand la caméra traverse l'enveloppe nucléaire (raccord sans voile avec le chapitre 1)
  place: [[0, 'cytoplasm'], [25.3 / DURATION, 'nucleus']],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id] })),
  cheats: ['betaCellOwnScale', 'betaCellDetails', 'membranesStylized', 'exocytosisStylized', 'diveScale', 'crossedPore', 'chromatinStylized', 'nucleoplasmSparse'],

  enter(ctx) {
    const { style, root } = ctx;
    setMoves(narrowOf(ctx));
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
      // cône libre assez large pour le plan du collier sur écran étroit (caméra plus loin, × 1,6)
      clear: { dir: [0.1, 0.25, 1], angle: 0.32, radius: 40, center: ncMol.clone().negate().toArray() }, seed: 151,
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

    // plans fixes (repère de la bibliothèque) : cellule entière, exocytose, granules neufs, noyau entier
    const A = cell.anchors;
    const cellC = toMol(new THREE.Vector3());
    const D = CELL_SCALE * CELL_DRAW; // diamètre de la cellule (unités)
    const rg = A.granuleRadius * CELL_SCALE;
    // exocytose : vue de face, membrane plasmique exactement par la tranche ; cible entre le granule et la membrane, le
    // granule (2 rg) à ≈ 34 % de la hauteur de l'image
    const n = A.fusionNormal;
    const P = {
      cell: { target: cellC.toArray(), dir: nrm([0.2, 0.55, 1]), dist: D * 1.9 },
      // direction réglée par aimExo (la membrane vue exactement par la tranche depuis la caméra réelle)
      exo: { target: toMol(A.fusion.clone().addScaledVector(n, -A.granuleRadius * 0.6)).toArray(), dir: v3(0, 0.15, 1).projectOnPlane(n).normalize().toArray(), dist: (2 * rg) / (0.34 * 2 * Math.tan(THREE.MathUtils.degToRad(17))) },
      // granules neufs et Golgi vus de face, par la coupe (aucun feuillet du RE entre eux et la caméra)
      restock: { target: toMol(A.restock).lerp(toMol(A.golgi), 0.2).toArray(), dir: nrm([0.12, 0.2, 1]), dist: D * 0.28 },
      // plan de passage : le pôle de sécrétion et le Golgi ensemble, de face
      mid: { target: toMol(A.fusion).lerp(toMol(A.restock), 0.5).toArray(), dir: nrm([0.1, 0.2, 1]), dist: D * 0.9 },
      nucleus: { target: toMol(nc).lerp(nucFront, 0.3).toArray(), dir: nrm([0.1, 0.22, 1]), dist: Rn * CELL_SCALE * 4.2 },
    };
    b = { cell, P, locusCell, nc, Rn, fusionMol: toMol(A.fusion), fusionN: n.clone() };
    aimExo(ctx);
    placePore(ctx);

    // repères d'étiquettes (repère de la bibliothèque)
    const marks = {
      nucleus: toMol(nc.clone().add(v3(-0.45, 0.75, 0.5).normalize().multiplyScalar(Rn))),
      golgi: toMol(A.golgi), restock: toMol(A.freshGranule),
      plasmaAll: A.plasmaMembraneAll.map(toMol), outsideAll: A.extracellularAll.map(toMol),
      geneOn: dna.codingBaseTip(GENE_UPSTREAM + 24, GENE_DNA_STATE, new THREE.Vector3()), // sur une paire de bases du gène
      // repères du promoteur, aux mêmes places qu'au début du chapitre 1 (raccord)
      tata: dna.codingBaseTip(GENE_UPSTREAM + Math.round((GENE.tataBox.from + GENE.tataBox.to) / 2), GENE_DNA_STATE, new THREE.Vector3()),
      plusOne: dna.codingBaseTip(GENE_UPSTREAM, GENE_DNA_STATE, new THREE.Vector3()),
    };
    b = { ...b, group, world, holder, dna, arms, territory, marks, toMol, fusion: new THREE.Vector3(), leadP: new THREE.Vector3(),
      beads: arms.arms.flatMap((a) => a.centers),
      // milieux entre perles voisines : sur l'ADN de liaison du collier (ancres de « Chromatine »)
      links: arms.arms.flatMap((a) => a.centers.slice(0, -1).map((c, i) => c.clone().lerp(a.centers[i + 1], 0.5))), linksW: [], beadsW: [], outsideW: [], plasmaW: [] };
  },

  /** Mise en page changée : le cadrage de la caméra aussi, donc le point où elle traverse l'enveloppe. */
  relayout(ctx) {
    setMoves(narrowOf(ctx));
    if (b) { aimExo(ctx); placePore(ctx); }
  },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const motion = ctx.motion;
    // cellule : exocytose du granule de tête (avancement linéaire sur l'étape), puis granules neufs près du Golgi
    // (la fusion commence pendant l'approche de la caméra, pour être vue dès son début)
    const release = Math.min(1, Math.max(0, (s - RELEASE0) / (S.restock - 0.5 - RELEASE0)));
    b.cell.update({ time: frame.seconds, motion, release, restock: smoothstep(RESTOCK(ctx)[0], RESTOCK(ctx)[1], s) });
    b.release = release;
    b.dna.update({ ...GENE_DNA_STATE, time: frame.seconds, motion: 0 });
    b.arms.update({});
    b.territory.update({});

    // pose de la caméra dans le repère de la bibliothèque, puis monde mis à l'échelle G = D0 / distance
    const pose = poseAt(s, b.P, ctx.reducedMotion);
    const G = D0 / pose.dist;
    b.world.scale.setScalar(G);
    b.world.updateMatrixWorld();
    geneDrift(b.holder, frame.time, motion);
    _a.set(...pose.target).multiplyScalar(G);
    _b.set(...pose.dir).multiplyScalar(D0).add(_a);
    ctx.camera.setShot(_b, _a);
    // mise au point : la cible, puis, dans la plongée, à mi-chemin du gène (glissement continu)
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

// (membrane courbe : pas de fondu d'ancre entre deux points voisins, il tomberait hors de la membrane ; nucléosome :
// la première perle de la liste qui convient, l'ancre reste sur une perle)
const BEAD_NEAR = [10, 30];
function labels(s, G, ctx) {
  const ov = ctx.overlay, tr = ctx.t, m = b.marks;
  const at = (p) => _c.copy(p).multiplyScalar(G);
  const gw = (p) => _c.copy(p).applyMatrix4(b.holder.matrixWorld);
  const E = S.restock - 0.5; // fin du geste d'exocytose
  // cellule : noyau, Golgi et le granule de tête au plan d'ensemble 
  ov.label(at(m.nucleus), tr('molecules.items.nucleus.name'), { alpha: fade(s, 0.5, MOVE.exo[0] + 0.6), dx: -30, dy: -30 }); // (écran étroit : plongée dès 3,8 s, ≥ 2,8 s lisibles)
  // (plus de seconde étiquette « Noyau » à l'arrivée sur le noyau : 1,6 s lisible, pendant le zoom, l'ancre filant à
  // 20 px par image ; le noyau est nommé au plan d'ensemble ; revue D5 passe 2, étiquettes de moins de 2,8 s)
  ov.label(at(m.golgi), tr('molecules.items.golgi.name'), { alpha: fade(s, 0.9, MOVE.exo[0] + 0.6) + fade(s, MOVE.restock[1] - 0.6, MOVE.nucleus[0] + 0.3), dx: 30, dy: -30, expect: 'golgiMembrane' });
  // (RE rugueux : plus nommé au passage vers le Golgi, l'ancre ne restait que ≈ 1 s dans le champ pendant un
  // mouvement rapide ; il est nommé au chapitre 8 ; revue D5 passe 2, étiquettes de moins de 2,8 s)
  // granule de tête : nommé au plan d'ensemble et pendant son arrimage (≥ 2,5 s), puis le geste ; membrane plasmique
  // et dehors
  ov.label(at(b.toMol(b.cell.leadGranule(b.release, b.leadP))), tr('molecules.items.granule.name'), { alpha: fade(s, 2.2, S.release + 2.8, 0.5), dx: -46, dy: -40, expect: 'granuleMembrane|granuleCore' });
  b.cell.fusion(b.release, b.fusion);
  ov.label(at(b.toMol(b.fusion)), tr('data.glossary.exocytosis.term'), { alpha: fade(s, S.release + 2.8, E + 0.2, 0.5), dx: -50, dy: -46 });
  ov.labelAmong(m.plasmaAll.map((p, i) => (b.plasmaW[i] ??= new THREE.Vector3()).copy(p).multiplyScalar(G)), tr('data.place.plasmaMembrane'), { near: BEAD_NEAR, prefer: narrowOf(ctx) ? [-0.1, 0.3] : [0.5, 0.3], alpha: fade(s, MOVE.exo[1] - 0.6, E + 0.2), dx: narrowOf(ctx) ? -30 : 40, dy: 40, expect: 'plasmaMembrane' }); // (une fois la caméra arrivée ; écran étroit : vers le milieu, au bord droit elle restait à moitié effacée)
  // dehors : la première des places candidates qui est dans l'image (écran étroit : le panneau couvre le bas)
  ov.labelAmong(m.outsideAll.map((p, i) => (b.outsideW[i] ??= new THREE.Vector3()).copy(p).multiplyScalar(G)), tr('data.place.extracellular'), { kind: 'tag', prefer: [0.6, -0.5], alpha: fade(s, MOVE.exo[1] - 0.3, E + 0.2) });
  // granules neufs (reconstitution), nommés dès qu'ils se forment
  ov.label(at(m.restock), tr('chapters.betaCell.labels.newGranules'), { alpha: fade(s, RESTOCK(ctx)[0], MOVE.nucleus[0] + 0.4), dx: 40, dy: 34, expect: 'granuleMembrane|granuleCore' });
  // ellipse : la reconstitution des stocks prend des heures (SCIENCE.md §3 étape 0)
  if (s >= S.restock + 0.5 && s < S.nucleus) ov.note(tr('ui.chapter.timeSkip'));
  // chromatine (sur l'ADN de liaison du collier) et nucléosome (sur une perle), pendant la pause de la plongée
  const narrow = (ctx.camera.camera?.aspect ?? 1.6) < 1;
  ov.labelAmong(geneWorld(b.links, b.linksW), tr('molecules.items.chromatin.name'), { prefer: narrow ? [-0.05, 0.3] : [0.5, 0.3], alpha: fade(s, S.chromatin, S.gene), dx: -40, dy: -36, expect: 'dnaCoding' });
  ov.labelAmong(geneWorld(b.beads, b.beadsW), tr('data.glossary.nucleosome.term'), { blend: true, order: true, prefer: narrow ? [-0.4, 0.3] : [0.3, -0.3], alpha: fade(s, S.chromatin + 0.8, S.gene), dx: 40, dy: 34, expect: 'key:molecules.items.nucleosome' });
  // gène : nommé sur l'ADN (le chromosome et la bande sont dans le texte de l'étape) ; TATA et +1 relayés par le
  // chapitre 1 (mêmes ancres)
  ov.label(gw(_b.copy(m.geneOn)), tr('chapters.betaCell.labels.gene'), { alpha: fade(s, S.gene + 0.8, DURATION), dx: 30, dy: -52, expect: 'key:molecules.items.insGene' });
  const kT = fade(s, S.gene + 3, 1e9);
  const box = GENE.tataBox, sg = (x) => (x < 0 ? `−${ctx.formatNumber(-x)}` : ctx.formatNumber(x));
  ov.label(gw(m.tata), tr('molecules.sheet.tata', { from: sg(box.from), to: sg(box.to) }), { kind: 'tag', alpha: kT, ...TAG_OFF });
  ov.label(gw(m.plusOne), '+1', { kind: 'tag', alpha: kT, ...TAG_OFF });
  // barre d'échelle : nm par unité du monde
  ov.scale(1 / SCENE_UNITS_PER_NM / G);
}
