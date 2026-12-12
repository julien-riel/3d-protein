// Chapitre 10 — Maturation finale : Golgi, puis granule de sécrétion. docs/SCIENCE.md §3 étape 8, §7.1 n° 40.
// Deux échelles reliées par des ellipses déclarées (voile) :
//   vue d'ensemble (Golgi et granule à leur échelle relative) : vésicule de transport → face cis → TGN ;
//     bourgeonnement d'un granule immature (clathrine), acidification ;
//   vue moléculaire (perles) : 3 dimères de proinsuline + 2 Zn²⁺ → hexamère (disposition de 1MSO) ; dans le
//     granule, PC1/3 coupe après Arg32 (B/C) puis après Arg65 (C/A) (numérotation de la proinsuline), la CPE
//     retire les doublets basiques, le peptide C se libère ; hexamère d'insuline (12 chaînes, 2 Zn, 3 His B10
//     par Zn) ; empilement en cœur dense ; plan final sur l'insuline mature.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { trackPose } from '../core/math.js';
import { rand01 } from '../core/rng.js';
import { DISULFIDES, REGIONS, SEQUENCES, CLEAVAGES, STRUCTURE } from '../data/insulin.js';
import { fact } from '../data/facts.js';
import {
  createFactor, prepareFactorGeometry, createPolypeptide, foldedProinsulin, hexamerTrace, createGolgi, prepareGolgiGeometry, createGranule,
  REGION_ROLE, SCENE_UNITS_PER_NM, AA_SPACING, AA_RADIUS, DENSE, A_CHAIN_BEAD,
} from '../molecules/index.js';
import { GOLGI_DRAW_RADIUS, GOLGI_CISTERNA_NM, ZINC_RADIUS_NM, SIZES, MATURATION_CARGO_ENLARGE, MATURATION_BEAD } from '../molecules/scale.js';
import { FACTOR_INFO } from '../molecules/factors.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';

// ── Récit ──────────────────────────────────────────────────────────────────────────────────────────────────────
const S = {
  transport: 0, golgi: 8, hexamer: 16, budding: 27, acidify: 35,
  pc13BC: 43, cpeBC: 50, pc13CA: 56, cpeCA: 63, release: 69, insulinHexamer: 75, core: 82, mature: 89,
};
const DURATION = 97;
const BEATS = Object.values(S);
const IDS = Object.keys(S);
// changements d'échelle (ellipses déclarées : voile) et échelle de chaque segment
const SEGMENTS = [[S.transport, 'ov'], [S.hexamer, 'mol'], [S.budding, 'ov'], [S.pc13BC, 'mol']];
const ELLIPSES = SEGMENTS.slice(1).map(([at]) => at);
const segmentOf = (s) => SEGMENTS.filter(([at]) => s >= at).length - 1;
const modeAt = (s) => SEGMENTS[segmentOf(s)][1];

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ramp = (s, a, b) => sm((s - a) / (b - a));
const easeOut = (s, a, b) => { const x = clamp01((s - a) / (b - a)); return 1 - (1 - x) ** 3; }; // arrivée : décélère
const easeIn = (s, a, b) => { const x = clamp01((s - a) / (b - a)); return x * x * x; };          // départ : accélère
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;

// ── Données (src/data) ─────────────────────────────────────────────────────────────────────────────────────────
const region = (id) => REGIONS.find((r) => r.id === id).prepro;
const SIG = region('signal'), BCH = region('bChain'), ACH = region('aChain'), CPEP = region('cPeptide');
const BC = region('bcJunction'), CA = region('caJunction');
const FIRST = SIG.end + 1; // premier résidu de la proinsuline (numérotation préproinsuline)
const pro = (p) => p - SIG.end; // numérotation de la proinsuline (vérifiée contre CLEAVAGES par les tests)
const CUT = {
  bc: CLEAVAGES.find((c) => c.id === 'pc13BC'), ca: CLEAVAGES.find((c) => c.id === 'pc13CA'),
  trimBC: CLEAVAGES.find((c) => c.id === 'cpeBC'), trimCA: CLEAVAGES.find((c) => c.id === 'cpeCA'),
};
const lenOf = (r) => r.end - r.start + 1;
const HIS_B10 = STRUCTURE.hexamer.zincLigand.prepro;
const ZN = STRUCTURE.hexamer.zincIons;
const CHAINS = STRUCTURE.hexamer.chains;
const AFTER = { bc: CUT.bc.after.prepro, ca: CUT.ca.after.prepro };
// sites actifs des enzymes (repère local, factors.js)
const SITE = { pc13: FACTOR_INFO.pc13.anchors.activeSite, cpe: FACTOR_INFO.cpe.anchors.activeSite };
const PH = fact('granulePh').range; // pH du granule mûr
const BONDS = { inter: DISULFIDES.filter((x) => x.type === 'interchain').length, n: DISULFIDES.length };

// ── Échelles ───────────────────────────────────────────────────────────────────────────────────────────────────
// Vue d'ensemble : 1 unité locale = GOLGI_CISTERNA_NM / (diamètre dessiné d'une citerne) nm ; groupe réduit de
// OV_K pour que tout tienne sous le brouillard ; le granule (créé à l'échelle réelle de la scène) y est réduit
// dans le même rapport : Golgi et granule gardent leur taille relative.
const OV_K = 0.4;
const OV_NM_PER_LOCAL = GOLGI_CISTERNA_NM / (2 * GOLGI_DRAW_RADIUS * 1.06);
const OV_NM_PER_UNIT = OV_NM_PER_LOCAL / OV_K;
const GRANULE_K = 1 / (SCENE_UNITS_PER_NM * OV_NM_PER_LOCAL);
const GRANULE_R = (SIZES.granule.nm / 2) / OV_NM_PER_LOCAL; // rayon local
const GOLGI_BEND = 0.034; // courbure des citernes (membranes.js, rayon 9)
// Vue moléculaire : perles (pas des Cα = AA_SPACING)
const HEX = hexamerTrace();
const CA_NM = (() => { let s = 0, n = 0; for (const ch of [HEX.monomers[0].A, HEX.monomers[0].B]) for (let i = 1; i < ch.length; i++) { s += ch[i].distanceTo(ch[i - 1]); n++; } return s / n; })();
const KB = AA_SPACING / CA_NM; // unités par nm, à l'échelle des perles
const MOL_NM_PER_UNIT = 1 / KB;
const ZN_R = ZINC_RADIUS_NM * KB; // zinc dessiné au diamètre du panneau (SCALE_CHEATS zincSphere)
const BEAD = MATURATION_BEAD; // perles un peu réduites : l'hexamère se lit

// ── Mise en page de la vue moléculaire (fonction pure) ────────────────────────────────────────────────────────
const MOL_VIEW = v3(0.32, 0.42, 1).normalize();
const MOL_VIEW_NARROW = v3(0.25, 0.55, 1).normalize();
function molLayout(narrow) {
  const V = (narrow ? MOL_VIEW_NARROW : MOL_VIEW).clone();
  const mons = HEX.monomers.map((m, i) => {
    const radial = v3(m.center.x, 0, m.center.z).normalize();
    const up = Math.sign(m.center.y) || 1;
    const F = foldedProinsulin({ firstPrepro: FIRST, scale: 'beads', trace: m, outward: radial.clone().addScaledVector(v3(0, up, 0), 0.45) });
    return { i, m, radial, up, F, dimer: Math.floor(i / 2), bChain: m.chains?.b ?? null };
  });
  // molécule mise en avant : jonction B/C la plus tournée vers la caméra
  const idx = (p) => p - FIRST;
  let H = 0, best = -Infinity;
  for (const mo of mons) {
    const sc = mo.F[idx(BC.end)].clone().normalize().dot(V) + 0.6 * mo.F[idx(CA.end)].clone().normalize().dot(V);
    if (sc > best) { best = sc; H = mo.i; }
  }
  const zinc = HEX.zinc.map((z) => z.clone().multiplyScalar(KB));
  // coordination : chaque Zn et les trois His B10 qui le lient (zincHis du fichier ; à défaut, même étage)
  const byB = new Map(INSULIN_B_IDS().map((b, k) => [b, k]));
  const coord = [];
  HEX.zincHis.forEach((list, z) => list.forEach((e) => { const k = byB.get(e.chain); if (k != null) coord.push([z, k]); }));
  if (!coord.length) mons.forEach((mo) => coord.push([mo.up > 0 ? 0 : 1, mo.i]));
  // étendue de l'hexamère d'insuline (chaînes A et B)
  let rh = 0, hh = 0;
  for (const mo of mons) for (let p = BCH.start; p <= ACH.end; p++) {
    if (p > BCH.end && p < ACH.start) continue;
    const q = mo.F[idx(p)];
    rh = Math.max(rh, Math.hypot(q.x, q.z)); hh = Math.max(hh, Math.abs(q.y));
  }
  const right = v3(0, 1, 0).cross(V.clone().negate()).normalize();
  const screenOut = (p) => { const o = p.clone(); o.y *= 0.3; o.addScaledVector(V, -o.dot(V)); if (o.lengthSq() < 1e-6) o.copy(right); return o.normalize(); };
  // poses des enzymes : site actif au contact du résidu, du côté extérieur, dans le plan de l'image
  const sitePose = (kind, p, siteLocal, scale) => {
    const site = mons[H].F[idx(p)].clone();
    const out = screenOut(site);
    const q = new THREE.Quaternion().setFromUnitVectors(siteLocal.clone().normalize(), out.clone().negate());
    const pos = site.clone().addScaledVector(out, AA_RADIUS * 1.6).sub(siteLocal.clone().multiplyScalar(scale).applyQuaternion(q));
    return { pos, q, out, site };
  };
  return { V, right, mons, H, zinc, coord, rh, hh, sitePose, idx };
}
// identifiants des chaînes B des monomères, dans l'ordre de hexamerTrace (fichier 1MSO)
function INSULIN_B_IDS() { return HEX.monomers.map((m) => m.chains?.b ?? null); }

// Arrivée des dimères et du zinc (étape hexamer), fonction pure
function dimerOffset(s, mo, out) {
  const k = easeOut(s, S.hexamer + 0.2 + 1.1 * mo.dimer, S.hexamer + 3.4 + 1.1 * mo.dimer);
  const dir = v3(0, 0, 0);
  dir.copy(mo.radial);
  return out.copy(dir).multiplyScalar(mo.approach * (1 - k)).add(v3(0, 1.2 * mo.up * (1 - k), 0));
}
const zincIn = (s) => easeOut(s, S.hexamer + 5.0, S.hexamer + 7.6);
const coordIn = (s) => ramp(s, S.hexamer + 7.4, S.hexamer + 8.4);

// Maturation (même chronologie pour les six molécules ; la molécule H est mise en avant)
const CUT_AT = 3.3, TRIM = [2.6, 3.8];
const cutsAt = (s) => [...(s >= S.pc13BC + CUT_AT ? [AFTER.bc] : []), ...(s >= S.pc13CA + CUT_AT ? [AFTER.ca] : [])];
const trimBC = (s) => ramp(s, S.cpeBC + TRIM[0], S.cpeBC + TRIM[1]);
const trimCA = (s) => ramp(s, S.cpeCA + TRIM[0], S.cpeCA + TRIM[1]);
const C_OUT = 1.8;
const cOut = (s) => C_OUT * easeOut(s, S.release + 0.6, S.release + 4.6) + 6 * easeIn(s, S.core, S.core + 5);
const cGone = (s) => ramp(s, S.core + 1.5, S.core + 5);
/** Peptide C des voisines atténué pendant les coupures (la jonction coupée de la molécule suivie reste le sujet). */
const cOthers = (s) => ramp(s, S.pc13BC - 0.6, S.pc13BC + 0.6) * (1 - ramp(s, S.release, S.release + 2));
/** Plan final : les cinq voisines de la molécule suivie s'effacent avant que la caméra s'approche. */
const othersGone = (s) => ramp(s, S.mature - 3.4, S.mature - 2.0);
/** Zinc atténué pendant les coupures (sa lueur ne concurrence pas la jonction). */
const zincDim = (s) => ramp(s, S.pc13BC - 0.6, S.pc13BC + 0.6) * (1 - ramp(s, S.release + 3, S.release + 5)) + 0.6 * othersGone(s);
const dimOthers = (s) => 0.55 * (ramp(s, S.pc13BC, S.pc13BC + 1) * (1 - ramp(s, S.release + 3, S.release + 5))) + 0.6 * ramp(s, S.mature, S.mature + 1.2);

// Enzymes : PC1/3 (deux passages), CPE (deux passages) ; arrivée décélérée, départ accéléré
const ENZ = { scale: 0.75, from: 6 };
function enzymePose(s, visits, g, group) {
  const v = visits.find((x) => s < x.leave + 2.2) ?? visits[visits.length - 1];
  const P = v.pose;
  const kIn = easeOut(s, v.arrive, v.arrive + 2.4);
  const kOut = easeIn(s, v.leave, v.leave + 2.2);
  group.position.copy(P.pos).addScaledVector(P.out, ENZ.from * (1 - kIn) + 7 * kOut);
  group.quaternion.copy(P.q);
  group.scale.setScalar(ENZ.scale);
  const a = Math.min(ramp(s, v.arrive, v.arrive + 0.5), 1 - ramp(s, v.leave + 1.6, v.leave + 2.2));
  return s < visits[0].arrive ? 0 : a;
}

// ── Vue d'ensemble (repère local du groupe, avant OV_K) ───────────────────────────────────────────────────────
// rebord de la citerne trans (membranes.js : citerne k décalée de k·0,04·R en x, à (k − 2)·0,27·R en y, rebord
// torique à 0,92 r, courbure GOLGI_BEND) : le granule y bourgeonne
const TRANS_K = 4, TRANS_R = GOLGI_DRAW_RADIUS * (1.06 - 0.09 * TRANS_K) * 0.92;
const RIM = v3(TRANS_K * GOLGI_DRAW_RADIUS * 0.04 + TRANS_R, (TRANS_K - 2) * GOLGI_DRAW_RADIUS * 0.27 - GOLGI_BEND * TRANS_R * TRANS_R, 0.4);
const BUD_N = v3(0.72, 0.68, 0.12).normalize(); // sortie du bourgeon : vers l'extérieur et le haut
const OV = {
  vesFrom: v3(-14, -11, 3), vesTo: v3(-3.2, -7.4, 0.8), vesR: 1.7,
};
const CARGO_V = 24;          // proinsuline de la vésicule qui arrive
const CARGO_N = CARGO_V + 84; // + proinsuline déjà présente dans les citernes (de cis à trans)
const CARGO_K = MATURATION_CARGO_ENLARGE; // proinsuline grossie dans la vue d'ensemble (SCALE_CHEATS maturationStylized)
const OV_DIR = v3(0.18, 0.22, 1).normalize();

function cargoPoint(s, k, golgi, out) {
  // tirages fixes par particule (hachage : déterministes, indépendants entre eux)
  const seed = rand01(2203, k, 0), a = 2 * Math.PI * rand01(2203, k, 1);
  const yCis = golgi.anchors.cis.y, yTrans = golgi.anchors.trans.y;
  if (k >= CARGO_V) {
    // déjà dans les citernes : monte lentement de la face cis vers la face trans, puis vers le rebord trans (TGN)
    const u = rand01(2203, k, 2);
    const lvl = Math.min(1.05, u + 0.14 * clamp01(s / S.budding));
    const r = GOLGI_DRAW_RADIUS * (1.0 - 0.3 * lvl) * (0.25 + 0.6 * Math.sqrt(seed));
    return out.set(Math.cos(a) * r + 2.5 * Math.max(0, lvl - 0.8), THREE.MathUtils.lerp(yCis, yTrans, lvl) + 0.25 - GOLGI_BEND * r * r, Math.sin(a) * r * 0.75);
  }
  // dans la vésicule (arrivée), puis dans la citerne cis après la fusion
  const ves = vesiclePos(s);
  const inV = v3(Math.cos(a) * 0.95 * Math.sqrt(seed), (rand01(2203, k, 3) - 0.5) * 1.4, Math.sin(a) * 0.95 * Math.sqrt(seed));
  // dans les citernes : groupe resserré qui monte d'une citerne à l'autre, de cis à trans, en glissant vers le rebord
  const lvl = cargoLevel(s), rK = GOLGI_DRAW_RADIUS * (1.06 - 0.36 * lvl);
  const spread = 1.1 + 1.1 * seed; // groupe resserré : on le suit d'une citerne à l'autre
  const cx = -3.2 + 6.4 * lvl;
  const inG = v3(cx + Math.cos(a) * spread * 0.6, THREE.MathUtils.lerp(yCis, yTrans, lvl) + 0.25 - GOLGI_BEND * (cx * cx) * (rK > 0 ? 1 : 0), Math.sin(a) * spread * 0.4);
  const f = ramp(s, 6.0, 7.6); // fusion : la charge passe dans la citerne cis
  return out.copy(ves).add(inV).lerp(inG, f);
}
const vesiclePos = (s) => OV.vesFrom.clone().lerp(OV.vesTo, easeOut(s, 0.2, 5.8));
const vesicleScale = (s) => 1 - ramp(s, 6.0, 7.6);
// bourgeonnement (secondes depuis S.budding) : calotte soudée au rebord (0,3–2,6), le col s'étrangle (2,6–4,2) et se
// rompt ; le granule s'écarte (décéléré), puis dérive pendant l'acidification
const BUD = { grow: [0.3, 2.6], pinch: [2.6, 4.2], away: [4.2, 7.2] };
const budScale = (s) => 0.25 + 0.75 * ramp(s, S.budding + BUD.grow[0], S.budding + BUD.grow[1]);
const budOut = (s) => -0.5 + 0.6 * ramp(s, S.budding + BUD.grow[0], S.budding + BUD.grow[1]) + 0.25 * ramp(s, S.budding + BUD.pinch[0], S.budding + BUD.pinch[1])
  + 0.95 * easeOut(s, S.budding + BUD.away[0], S.budding + BUD.away[1]);
const budPos = (s) => RIM.clone().addScaledVector(BUD_N, GRANULE_R * budScale(s) * (1 + budOut(s)))
  .add(v3(0.6, 1.4, 0.3).multiplyScalar(easeOut(s, S.acidify + 0.3, S.acidify + 4.5)));
/** Col du bourgeon (rayon local, 0 une fois rompu). */
const neckR = (s) => (s < S.budding + BUD.grow[0] || s > S.budding + BUD.pinch[1] ? 0 : GRANULE_R * budScale(s) * 0.45 * (1 - sm((s - S.budding - BUD.pinch[0]) / (BUD.pinch[1] - BUD.pinch[0]))));
// charge suivie (vésicule arrivée) : monte de citerne en citerne pendant l'étape « golgi » (4 sauts)
const HOPS = 4, HOP0 = S.golgi + 0.5, HOP_EVERY = 1.7, HOP_DUR = 0.95;
const cargoLevel = (s) => { let l = 0; for (let h = 0; h < HOPS; h++) l += sm((s - HOP0 - h * HOP_EVERY) / HOP_DUR); return l / HOPS; };
const maturity = (s) => 0.34 * ramp(s, S.acidify + 1.2, S.acidify + 6.5);

let b = null;
let pre = null;

// ── Construction ──────────────────────────────────────────────────────────────────────────────────────────────
const GOLGI_OPTS = { seed: 2201 };
function buildOverview(style, granule = createGranule(style, { seed: 2202 })) {
  const group = new THREE.Group();
  group.name = 'maturation:overview';
  group.scale.setScalar(OV_K);
  const golgi = createGolgi(style, GOLGI_OPTS);
  group.add(golgi.group);
  const blob = style.shapes.blobGeometry;
  const vesGeo = blob({ detail: 8, seed: 9, radii: [1, 0.96, 0.98], bumps: [{ freq: 1.6, amp: 0.03 }] });
  const vesicle = style.mesh(vesGeo, 'golgiMembrane');
  vesicle.name = 'maturation:vesicle';
  group.add(vesicle);
  const pGeo = blob({ detail: 2, seed: 4, radii: [1, 0.85, 0.9], bumps: [{ freq: 2.4, amp: 0.12 }] });
  const cargo = style.instanced(pGeo, 'chainB', CARGO_N);
  const cargoC = style.instanced(pGeo, 'cPeptide', CARGO_N);
  cargo.name = 'maturation:cargo';
  group.add(cargo, cargoC);
  granule.group.scale.setScalar(GRANULE_K);
  group.add(granule.group);
  // col du bourgeon (membrane du TGN, étirée jusqu'au granule)
  const neckGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, 0.5, 0);
  const neck = style.mesh(neckGeo, 'golgiMembrane');
  neck.name = 'maturation:neck';
  group.add(neck);
  return { group, golgi, vesicle, vesGeo, cargo, cargoC, pGeo, granule, neck, neckGeo };
}

function buildMolecular(style, g) {
  const group = new THREE.Group();
  group.name = 'maturation:molecular';
  const chains = g.mons.map((mo) => {
    const c = createPolypeptide(style, { sequence: SEQUENCES.proinsulin.seq, firstPrepro: FIRST, folded: mo.F, seed: 2300 + mo.i, opaque: true });
    group.add(c.group);
    return c;
  });
  const beadGeo = new THREE.IcosahedronGeometry(1, 2);
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0);
  const zinc = style.instanced(beadGeo, 'zinc', ZN);
  zinc.name = 'maturation:zinc';
  const coord = style.instanced(rodGeo, 'zinc', g.coord.length);
  coord.name = 'maturation:coordination';
  group.add(zinc, coord);
  const pc13 = createFactor(style, 'pc13', { seed: 2401 });
  const cpe = createFactor(style, 'cpe', { seed: 2402 });
  group.add(pc13.group, cpe.group);
  // perles du cœur dense : plus sobres (des milliers d'instances, au second plan)
  const latticeGeo = new THREE.IcosahedronGeometry(1, 1);
  const lattice = buildLattice(style, g, latticeGeo);
  group.add(lattice.group);
  return { group, chains, zinc, coord, beadGeo, rodGeo, latticeGeo, pc13, cpe, lattice };
}

// Cœur dense : hexamères d'insuline voisins (perles des chaînes A et B, 2 Zn chacun), empilement régulier stylisé,
// en coupe : les hexamères du premier plan (côté caméra) sont omis.
function latticeSites(g) {
  const a = 2 * g.rh + 0.25, c = 2 * g.hh + 0.35;
  const out = [];
  for (let L = -2; L <= 2; L++) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const sh = ((L % 3) + 3) % 3;
    const x = (i + j / 2 + sh / 2) * a, z = (j * Math.sqrt(3) / 2 + sh / (2 * Math.sqrt(3))) * a, y = L * c;
    const p = v3(x, y, z);
    if (!L && !i && !j) continue;
    if (Math.hypot(x / a, y / c, z / a) > 2.05) continue;
    if (p.dot(MOL_VIEW) > 0.3 * a) continue; // coupe (côté caméra, quelle que soit la mise en page)
    if (g.hCenter && p.clone().sub(g.hCenter).dot(MOL_VIEW) > -0.35 * a) continue; // … et devant la molécule suivie
    out.push(p);
  }
  out.sort((p, q) => p.length() - q.length());
  return out;
}
function buildLattice(style, g, beadGeo) {
  const sites = latticeSites(g);
  const ptsA = [], ptsB = [];
  for (const mo of g.mons) {
    for (let p = ACH.start; p <= ACH.end; p++) ptsA.push(mo.F[g.idx(p)]);
    for (let p = BCH.start; p <= BCH.end; p++) ptsB.push(mo.F[g.idx(p)]);
  }
  const group = new THREE.Group();
  group.name = 'maturation:lattice';
  const mA = style.instanced(beadGeo, 'chainA', ptsA.length * sites.length, { instanceColors: true, ...DENSE });
  const mB = style.instanced(beadGeo, 'chainB', ptsB.length * sites.length, { instanceColors: true, ...DENSE });
  const mZ = style.instanced(beadGeo, 'zinc', ZN * sites.length);
  mA.name = 'maturation:lattice:A'; mB.name = 'maturation:lattice:B'; mZ.name = 'maturation:lattice:zinc';
  // rôle de sujet propre aux voisins (le plan final suit une seule molécule) ; pastille de légende inchangée
  for (const [m, r] of [[mA, 'chainA'], [mB, 'chainB'], [mZ, 'zinc']]) { m.userData.legendRole = r; m.userData.role = `${r}Core`; }
  group.add(mA, mB, mZ);
  // couleurs de rôle (palette), pour le grisé du plan final
  const colA = style.color('chainA'), colB = style.color('chainB');
  for (const [m, c] of [[mA, colA], [mB, colB]]) { for (let i = 0; i < m.count; i++) m.setColorAt(i, c); }
  return { group, sites, ptsA, ptsB, mA, mB, mZ, colA, colB, dim: 0 };
}
const _m4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _sc = new THREE.Vector3(), _t = new THREE.Vector3();
/** Arrivée (décélérée) des hexamères voisins, du plus proche au plus lointain. */
const siteIn = (s, k, n) => { const u = (k * 0.618034) % 1, a = S.core + 0.4 + 2.6 * (k / n) + 0.5 * u; return easeOut(s, a, a + 2.8); };
function poseLattice(s, g, L) {
  const on = s >= S.core;
  L.group.visible = on;
  if (!on) return;
  const n = L.sites.length;
  const fill = (mesh, pts, size) => {
    let i = 0;
    L.sites.forEach((site, k) => {
      const e = siteIn(s, k, n);
      const r = e > 0 ? size : 1e-5;
      _p.copy(site).multiplyScalar(1 + 1.6 * (1 - e));
      _sc.set(r, r, r);
      for (const q of pts) mesh.setMatrixAt(i++, _m4.compose(_t.copy(q).add(_p), _q0, _sc));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  fill(L.mA, L.ptsA, AA_RADIUS * BEAD * 0.95 * A_CHAIN_BEAD);
  fill(L.mB, L.ptsB, AA_RADIUS * BEAD * 0.95);
  fill(L.mZ, g.zinc, ZN_R);
  // plan final : le cœur dense passe au second plan (grisé), l'insuline mise en avant reste en couleur
  const dim = Math.round(20 * 0.85 * ramp(s, S.mature - 2.6, S.mature - 1.2)) / 20;
  if (dim !== L.dim) {
    L.dim = dim;
    for (const [mesh, hex] of [[L.mA, L.colA], [L.mB, L.colB]]) {
      const c = hex.clone(), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; // gris de même luminance (linéaire)
      c.lerp(new THREE.Color(l, l, l), dim);
      for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, c);
      mesh.instanceColor.needsUpdate = true;
    }
  }
}

// ── Plans ─────────────────────────────────────────────────────────────────────────────────────────────────────
function buildShots(ctx, g, ov) {
  const fk = (place, at, pts, dir, minDist, margin = 0.08) => {
    const k = ctx.camera.fitShot(pts, dir, { minDist: fogSafeDist(ctx, place, minDist), maxDist: fogSafeDist(ctx, place, 60), margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
  };
  const W = (p) => p.clone().multiplyScalar(OV_K); // local → monde (vue d'ensemble)
  const G = ov.golgi;
  // boîte englobante du Golgi (monde) : ses huit coins
  ov.group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(G.group, true);
  const golgiPts = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => v3(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z));
  const vesPts = [OV.vesFrom, OV.vesTo].map((p) => W(p));
  const budPts = (from, to) => [from, to].flatMap((c) => [-1, 1].flatMap((sx) => [-1, 1].map((sy) => W(c.clone().add(v3(sx * GRANULE_R * 1.1, sy * GRANULE_R * 1.1, 0))))));
  const hexPts = (all) => g.mons.flatMap((mo) => mo.F.filter((_, i) => all || (i + FIRST <= BCH.end || i + FIRST >= ACH.start)));
  const mons = g.mons;
  // peptide C libéré (déplacé de C_OUT) ; chaînes A et B d'une molécule
  const cPepPts = (mo) => mo.F.filter((_, i) => i + FIRST >= CPEP.start && i + FIRST <= CPEP.end).map((p) => p.clone().addScaledVector(mo.radial.clone().add(v3(0, 0.35 * mo.up, 0)).normalize(), C_OUT));
  const insPts = (mo) => mo.F.filter((_, i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start);
  // dimères en approche : toutes leurs perles, à l'instant donné
  const startPts = (at) => mons.flatMap((mo) => { const o = dimerOffset(at, mo, v3(0, 0, 0)); return mo.F.filter((_, i) => i % 2 === 0).map((p) => p.clone().add(o)); });
  const site = (P) => [P.site, P.pos, P.pos.clone().addScaledVector(P.out, 1.2)];
  const segs = [
    // 0 : vésicule → face cis ; traversée du Golgi
    [fk('golgi', S.transport, [...golgiPts, ...vesPts], OV_DIR, 12, 0.06),
      fk('golgi', S.golgi, golgiPts, OV_DIR, 12, 0.08)],
    // 1 : hexamère de proinsuline
    [fk('golgi', S.hexamer, [...hexPts(true), ...startPts(S.hexamer)], g.V, 8, 0.05),
      fk('golgi', S.hexamer + 2.4, [...hexPts(true), ...startPts(S.hexamer + 2.4)], g.V, 8, 0.05),
      fk('golgi', S.hexamer + 6.5, hexPts(true), g.V, 7, 0.08)],
    // 2 : bourgeonnement au TGN, puis le granule s'acidifie
    [fk('golgi', S.budding - 0.4, [...budPts(budPos(S.budding + BUD.grow[1]), budPos(S.budding + BUD.away[1])), W(RIM), W(v3(-2, G.anchors.trans.y, 0))], OV_DIR, 8, 0.08),
      fk('granule', S.acidify + 0.3, budPts(budPos(S.acidify + 4.5), budPos(S.acidify + 4.5)), OV_DIR, 6, 0.12)],
    // 3 : dans le granule
    // (coupures : la molécule suivie, ses deux jonctions et l'enzyme ; les voisines peuvent déborder)
    [fk('granule', S.pc13BC, [...mons[g.H].F, ...['pc13BC', 'pc13CA', 'cpeBC', 'cpeCA'].flatMap((k) => site(g.poses[k]))], g.V, 5, 0.1),
      fk('granule', S.release - 2.0, [...cPepPts(mons[g.H]), ...hexPts(false)], g.V, 6, 0.06),
      fk('granule', S.insulinHexamer - 0.2, hexPts(false), g.axisView, 6, g.narrow ? 0.1 : 0.14),
      fk('granule', S.core + 0.6, [...hexPts(false), ...g.latticeExtent], g.V, 10, 0.04),
      fk('granule', S.mature - 2.6, insPts(mons[g.H]), g.matureView, 4, g.narrow ? 0.3 : 0.24)],
  ];
  const views = segs.flat().map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 4 }));
  return { segs, views };
}
const keyAt = (segs, s) => trackPose(segs[segmentOf(s)], s);

// ── État (fonction pure du temps) ─────────────────────────────────────────────────────────────────────────────
const _o = new THREE.Vector3();
function pose(s, ctx) {
  const mode = modeAt(s), time = s, motion = ctx.motion;
  const { ov, mol, g } = b;
  ov.group.visible = mode === 'ov';
  mol.group.visible = mode === 'mol';
  b.decorOv.group.visible = mode === 'ov';
  b.decorMol.group.visible = mode === 'mol';
  if (mode === 'ov') {
    ov.golgi.update({ time, motion });
    const vs = vesicleScale(s);
    ov.vesicle.visible = vs > 0.02;
    ov.vesicle.position.copy(vesiclePos(s));
    ov.vesicle.scale.setScalar(OV.vesR * Math.max(vs, 1e-3));
    const pr = (SIZES.proinsulin.nm / 2 / OV_NM_PER_LOCAL) * CARGO_K;
    for (let k = 0; k < CARGO_N; k++) {
      cargoPoint(s, k, ov.golgi, _o);
      // (charge suivie un peu plus grosse que la charge résidente : on la distingue)
      const sz = k >= CARGO_V ? pr : s < S.hexamer ? pr * 1.3 : 1e-5;
      ov.cargo.setMatrixAt(k, _m4.compose(_o, _q0, _sc.set(sz, sz, sz)));
      _o.x += pr * 1.1;
      ov.cargoC.setMatrixAt(k, _m4.compose(_o, _q0, _sc.set(sz * 0.7, sz * 0.7, sz * 0.7)));
    }
    ov.cargo.instanceMatrix.needsUpdate = ov.cargoC.instanceMatrix.needsUpdate = true;
    const gOn = s >= S.budding;
    ov.granule.group.visible = gOn;
    if (gOn) {
      ov.granule.group.position.copy(budPos(s));
      ov.granule.group.scale.setScalar(GRANULE_K * budScale(s));
      ov.granule.update({ time, motion, maturity: maturity(s) });
    }
    // col : du rebord trans jusqu'au granule, il s'étrangle puis se rompt
    const nr = gOn ? neckR(s) : 0;
    const tip = budPos(s).addScaledVector(BUD_N, -GRANULE_R * budScale(s) * 0.8);
    _o.copy(tip).sub(RIM);
    const nl = _o.dot(BUD_N);
    ov.neck.visible = nr > 0.02 && nl > 0.05;
    if (ov.neck.visible) {
      ov.neck.position.copy(RIM).addScaledVector(BUD_N, -0.2);
      ov.neck.quaternion.setFromUnitVectors(v3(0, 1, 0), BUD_N);
      ov.neck.scale.set(nr, nl + 0.2, nr);
    }
    return;
  }
  // vue moléculaire
  const cuts = cutsAt(s);
  const hide = [
    { from: BC.start, to: BC.end, amount: trimBC(s) },
    { from: CA.start, to: CA.end, amount: trimCA(s) },
    { from: CPEP.start, to: CA.end, amount: cGone(s) },
  ];
  const dimO = dimOthers(s), cDim = cOthers(s), gone = othersGone(s);
  g.mons.forEach((mo, i) => {
    const c = mol.chains[i];
    c.group.position.copy(s < S.budding ? dimerOffset(s, mo, _o) : _o.set(0, 0, 0));
    const move = [{ from: BC.end + 1, to: CA.end, offset: mo.radial.clone().add(v3(0, 0.35 * mo.up, 0)).normalize().multiplyScalar(cOut(s)).toArray(), amount: 1 }];
    const st = {
      time: 50 + s, motion: motion * 0.6, fold: 1, wiggle: 0.008, colorBy: 'region', beadScale: BEAD,
      bridges: [1, 1, 1], cut: s < S.budding ? [] : cuts, hide: s < S.budding ? [] : hide, move: s < S.budding ? [] : move,
      dim: i === g.H || dimO <= 0 ? [] : [{ from: FIRST, to: ACH.end, amount: dimO }, { from: BC.start, to: CA.end, amount: Math.max(dimO, 0.85 * cDim) }],
    };
    if (i !== g.H && cDim > 0 && s >= S.budding) st.hide = [...st.hide, { from: BC.end + 1, to: CA.start - 1, amount: 0.45 * cDim }];
    // molécule suivie, plan final : cystéines pontées teintées (soufre), ponts épaissis
    if (i === g.H) { const k = ramp(s, S.mature - 2.6, S.mature - 1.6); if (k > 0) { st.bridgeWidth = 1 + 0.7 * k; st.accent = k > 0.5 ? DISULFIDES.flatMap((x) => x.prepro) : []; } }
    c.update(st);
    c.group.userData.fade = i === g.H ? 1 : 1 - gone;
    if (i === g.H) b.cs = st;
  });
  // zinc et coordination
  const zk = s < S.budding ? zincIn(s) : 1, ck = s < S.budding ? coordIn(s) : 1;
  // plan final : seul reste le Zn²⁺ lié à la molécule suivie (les voisines sont parties)
  const hZn = g.coord.find(([, m]) => m === g.H)?.[0];
  g.zinc.forEach((z, k) => {
    _o.copy(z).addScaledVector(v3(0, Math.sign(z.y) || 1, 0), 4 * (1 - zk));
    const kk = k === hZn ? 1 : 1 - gone;
    mol.zinc.setMatrixAt(k, _m4.compose(_o, _q0, _sc.setScalar(zk > 0 && kk > 0.01 ? ZN_R * kk : 1e-5)));
  });
  mol.zinc.instanceMatrix.needsUpdate = true;
  const hisP = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion();
  g.coord.forEach(([z, m], k) => {
    mol.chains[m].residuePosition(HIS_B10 - FIRST, undefined, hisP);
    const zp = g.zinc[z];
    d.subVectors(hisP, zp);
    const len = d.length();
    q.setFromUnitVectors(v3(0, 1, 0), d.normalize());
    const kk = m === g.H ? 1 : 1 - gone;
    const r = ck > 0 && kk > 0.01 ? 0.035 * ck * kk : 1e-5;
    mol.coord.setMatrixAt(k, _m4.compose(zp, q, _sc.set(r, len, r)));
  });
  mol.coord.instanceMatrix.needsUpdate = true;
  // enzymes
  b.pcK = enzymePose(s, [{ arrive: S.pc13BC - 0.6, leave: S.pc13BC + CUT_AT + 0.9, pose: g.poses.pc13BC }, { arrive: S.pc13CA - 1.4, leave: S.pc13CA + CUT_AT + 0.9, pose: g.poses.pc13CA }], g, mol.pc13.group);
  b.cpeK = enzymePose(s, [{ arrive: S.cpeBC - 1.0, leave: S.cpeBC + TRIM[1] + 0.4, pose: g.poses.cpeBC }, { arrive: S.cpeCA - 1.0, leave: S.cpeCA + TRIM[1] + 0.4, pose: g.poses.cpeCA }], g, mol.cpe.group);
  if (s < S.pc13BC - 0.7) b.pcK = b.cpeK = 0;
  mol.pc13.group.visible = b.pcK > 0.01;
  mol.cpe.group.visible = b.cpeK > 0.01;
  mol.pc13.update({ time, motion: motion * 0.5 });
  mol.cpe.update({ time, motion: motion * 0.5 });
  poseLattice(s, g, mol.lattice);
}

/** Vue (± 45° autour de V) où aucune perle ne cache les ponts d'une molécule (positions F, depuis FIRST). */
function bondsView(F, V) {
  const right = v3(0, 1, 0).cross(V.clone().negate()).normalize(), up = v3().crossVectors(V.clone().negate(), right).negate();
  const pairs = DISULFIDES.map((x) => [x.prepro[0] - FIRST, x.prepro[1] - FIRST]);
  const core = F.map((_, i) => i).filter((i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start);
  const pt = v3(), dd = v3();
  let best = V.clone(), bs = Infinity;
  for (let ya = -45; ya <= 45; ya += 5) for (let pa = -35; pa <= 35; pa += 5) {
    const dv = V.clone().applyAxisAngle(up, THREE.MathUtils.degToRad(ya)).applyAxisAngle(right, THREE.MathUtils.degToRad(pa));
    let occ = 0.02 * (Math.abs(ya) + Math.abs(pa)) / 10;
    for (const [i, j] of pairs) {
      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        pt.copy(F[i]).lerp(F[j], u);
        for (const r of core) {
          if (r === i || r === j) continue;
          dd.subVectors(F[r], pt);
          const z = dd.dot(dv);
          if (z > 0.02 && dd.addScaledVector(dv, -z).length() < AA_RADIUS * BEAD * 1.3) occ += 1;
        }
      }
      occ += 3 * Math.abs(F[j].clone().sub(F[i]).normalize().dot(dv)) ** 4;
    }
    if (occ < bs) { bs = occ; best = dv; }
  }
  return best;
}

function molGeometry(narrow) {
  const g = molLayout(narrow);
  g.narrow = narrow;
  // distance d'approche des dimères : plus courte en portrait (le brouillard borne le recul de la caméra)
  for (const mo of g.mons) mo.approach = narrow ? 2.4 : 5;
  g.poses = {
    pc13BC: g.sitePose('pc13', AFTER.bc, SITE.pc13, ENZ.scale),
    pc13CA: g.sitePose('pc13', AFTER.ca, SITE.pc13, ENZ.scale),
    cpeBC: g.sitePose('cpe', CUT.trimBC.removes.to, SITE.cpe, ENZ.scale),
    cpeCA: g.sitePose('cpe', CUT.trimCA.removes.to, SITE.cpe, ENZ.scale),
  };
  const hp = g.mons[g.H].F.filter((_, i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start);
  g.hCenter = hp.reduce((a, p) => a.add(p), v3(0, 0, 0)).multiplyScalar(1 / hp.length);
  // plan final : la vue la plus proche de V où aucune perle de la molécule suivie ne cache ses trois ponts
  g.matureView = bondsView(g.mons[g.H].F, g.V);
  // hexamère d'insuline : vue le long de l'axe d'ordre 3 (un Zn²⁺ et ses trois His B10 au centre)
  const top = g.zinc[0].y > g.zinc[1].y ? 0 : 1;
  g.topZinc = top;
  g.axisView = v3(0.12, Math.sign(g.zinc[top].y) || 1, 0.32).normalize();
  // His B10 liée au Zn²⁺ du haut, la plus tournée vers la caméra (étiquette)
  g.hisMon = g.coord.filter(([z]) => z === top).map(([, m]) => m)
    .sort((a, c) => g.mons[c].F[g.idx(HIS_B10)].dot(g.axisView) - g.mons[a].F[g.idx(HIS_B10)].dot(g.axisView))[0] ?? g.H;
  g.latticeExtent = latticeSites(g).filter((p) => p.length() < 2.2 * (2 * g.rh)).map((p) => p.clone());
  return g;
}
function layout(ctx, ov) {
  const g = molGeometry(narrowOf(ctx));
  return { g, ...buildShots(ctx, g, ov) };
}

// ── Étiquettes, bandeau, temps ────────────────────────────────────────────────────────────────────────────────
const fade = (s, a, z, w = 0.5) => sm((s - a) / w) * (1 - sm((s - (z - w)) / w));
const WIN = {
  vesicle: [0.4, 6.4], golgi: [0.8, S.golgi + 3.2], cis: [S.golgi - 4.2, S.golgi + 0.6],
  proinsulin: [S.golgi + 0.4, S.hexamer - 0.3], tgn: [S.golgi + 3.0, S.hexamer - 0.2],
  dimer: [S.hexamer + 0.4, S.hexamer + 5.0], zinc: [S.hexamer + 4.6, S.hexamer + 8.4], proHexamer: [S.hexamer + 7.2, S.budding - 0.3],
  tgnB: [S.budding + 0.3, S.budding + 4.0], immatureGranule: [S.budding + 1.0, S.pc13BC - 0.3], clathrin: [S.budding + 2.2, S.acidify + 4.5],
  ph: [S.acidify + 1.6, S.pc13BC - 0.3],
  pc13a: [S.pc13BC + 0.2, S.pc13BC + CUT_AT + 2.6], cutBC: [S.pc13BC + CUT_AT, S.cpeBC - 0.3],
  cpea: [S.cpeBC - 0.2, S.cpeBC + TRIM[1] + 1.8], rr: [S.cpeBC + 0.3, S.cpeBC + TRIM[1] + 0.3],
  pc13b: [S.pc13CA - 0.2, S.pc13CA + CUT_AT + 2.6], cutCA: [S.pc13CA + CUT_AT, S.cpeCA - 0.3],
  cpeb: [S.cpeCA - 0.2, S.cpeCA + TRIM[1] + 1.8], kr: [S.cpeCA + 0.3, S.cpeCA + TRIM[1] + 0.3],
  cPeptide: [S.release + 1.2, S.insulinHexamer - 0.3], insulin: [S.release + 2.0, S.insulinHexamer - 0.3],
  insHexamer: [S.insulinHexamer + 0.3, S.core + 2.0], zincN: [S.insulinHexamer + 1.0, S.core - 0.3], his: [S.insulinHexamer + 1.6, S.core - 0.3],
  core: [S.core + 2.0, S.mature - 1.3],
  chainA: [S.mature + 0.6, DURATION + 1], chainB: [S.mature + 1.0, DURATION + 1], bonds: [S.mature + 1.4, DURATION + 1],
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function labels(s, ctx) {
  const tr = ctx.t, pal = ctx.style.palette, narrow = narrowOf(ctx);
  const L_ = (k, p) => tr(`chapters.finalMaturation.labels.${k}`, p);
  const { ov, mol, g } = b;
  const mode = modeAt(s);
  const W = (p, out) => ov.group.localToWorld(out.copy(p));
  const Hc = mol.chains[g.H];
  const res = (p, out) => Hc.residuePosition(p - FIRST, b.cs, out);
  const dx = (x) => (narrow ? Math.sign(x) * Math.min(Math.abs(x), 60) : x);
  const spec = {
    vesicle: () => ov.vesicle.visible && { p: W(vesiclePos(s), _a), text: L_('vesicle'), o: { dx: dx(-90), dy: 50, expect: 'golgiMembrane' } },
    golgi: () => ({ p: W(v3(-6, ov.golgi.anchors.trans.y - 2.4, 3), _a), text: L_('golgi'), o: { dx: dx(-100), dy: -60, expect: 'golgiMembrane' } }),
    cis: () => ({ p: W(v3(6, ov.golgi.anchors.cis.y, 4), _a), text: L_('cis'), o: { kind: 'tag', dx: dx(90), dy: 40, expect: 'golgiMembrane' } }),
    proinsulin: () => ({ p: W(cargoPoint(s, 3, ov.golgi, _b), _a), text: L_('proinsulin'), o: { dx: dx(-100), dy: -40, expect: 'chainB|cPeptide|golgiMembrane' } }),
    tgn: () => ({ p: W(v3(5.5, ov.golgi.anchors.trans.y, 1), _a), text: L_('tgn'), o: { dx: dx(100), dy: -50, expect: 'golgiMembrane|chainB' } }),
    tgnB: () => ({ p: W(v3(-2.5, ov.golgi.anchors.trans.y - 0.2, 1.5), _a), text: L_('tgn'), o: { dx: dx(-100), dy: -50, expect: 'golgiMembrane' } }),
    dimer: () => ({ p: mol.chains[g.H].group.localToWorld(_a.copy(g.mons[g.H].F[g.idx(BCH.start + 12)])), text: L_('dimer'), o: { dx: dx(100), dy: -50, expect: 'chainB|chainA|cPeptide' } }),
    zinc: () => ({ p: _a.copy(g.zinc[g.topZinc]).addScaledVector(v3(0, 1, 0), 4 * (1 - zincIn(s))), text: L_('zinc'), o: { dx: dx(90), dy: -60, expect: 'zinc' } }),
    proHexamer: () => ({ p: res(CPEP.start + 15, _a), text: L_('proHexamer'), o: { dx: dx(-100), dy: -50, expect: 'cPeptide|chainB|chainA' } }),
    immatureGranule: () => ({ p: W(budPos(s).add(v3(-GRANULE_R * budScale(s) * 0.7, -GRANULE_R * budScale(s) * 0.5, GRANULE_R * 0.5)), _a), text: L_('immatureGranule'), o: { dx: dx(-100), dy: 50, expect: 'granuleMembrane|chainB|cPeptide' } }),
    clathrin: () => ({ p: W(budPos(s).add(v3(0, GRANULE_R * budScale(s), 0)), _a), text: L_('clathrin'), o: { dx: dx(90), dy: -50, expect: 'clathrin|granuleMembrane' } }),
    ph: () => ({ p: W(budPos(s).add(v3(GRANULE_R * 0.6, -GRANULE_R * 0.3, GRANULE_R * 0.5)), _a), text: L_('ph', { min: ctx.formatNumber(PH[0]), max: ctx.formatNumber(PH[1]) }), o: { kind: 'tag', dx: dx(90), dy: 40, expect: 'granuleMembrane|chainB|cPeptide|granuleCore' } }),
    pc13a: () => mol.pc13.group.visible && { p: mol.pc13.group.localToWorld(_a.set(0, 0, 0)), text: L_('pc13'), o: { dx: dx(100), dy: -40, expect: 'pc13' } },
    pc13b: () => mol.pc13.group.visible && { p: mol.pc13.group.localToWorld(_a.set(0, 0, 0)), text: L_('pc13'), o: { dx: dx(100), dy: -40, expect: 'pc13' } },
    cpea: () => mol.cpe.group.visible && { p: mol.cpe.group.localToWorld(_a.set(0, 0, 0)), text: L_('cpe'), o: { dx: dx(100), dy: -40, expect: 'cpe' } },
    cpeb: () => mol.cpe.group.visible && { p: mol.cpe.group.localToWorld(_a.set(0, 0, 0)), text: L_('cpe'), o: { dx: dx(100), dy: -40, expect: 'cpe' } },
    cutBC: () => ({ p: res(AFTER.bc, _a), text: L_('cut', { n: String(CUT.bc.after.pro) }), o: { kind: 'tag', dx: dx(-90), dy: 50, expect: 'chainB|dibasic|cPeptide' } }),
    cutCA: () => ({ p: res(AFTER.ca, _a), text: L_('cut', { n: String(CUT.ca.after.pro) }), o: { kind: 'tag', dx: dx(-90), dy: 50, expect: 'chainA|dibasic|cPeptide' } }),
    rr: () => ({ p: res(BC.start, _a), text: L_('rr', { a: String(pro(BC.start)), b: String(pro(BC.end)) }), o: { kind: 'tag', dx: dx(-90), dy: 50, color: pal.dibasic, expect: 'dibasic|chainB' } }),
    kr: () => ({ p: res(CA.start, _a), text: L_('kr', { a: String(pro(CA.start)), b: String(pro(CA.end)) }), o: { kind: 'tag', dx: dx(-90), dy: 50, color: pal.dibasic, expect: 'dibasic|cPeptide' } }),
    cPeptide: () => ({ p: res(CPEP.start + 15, _a), text: L_('cPeptide'), o: { dx: dx(100), dy: -50, expect: 'cPeptide' } }),
    insulin: () => ({ p: res(BCH.start + 15, _a), text: L_('insulin'), o: { dx: dx(-100), dy: 50, expect: 'chainB|chainA' } }),
    insHexamer: () => ({ p: res(BCH.start + 20, _a), text: L_('insHexamer', { n: String(CHAINS) }), o: { dx: dx(-100), dy: -50, expect: 'chainB|chainA' } }),
    zincN: () => ({ p: _a.copy(g.zinc[g.topZinc]), text: L_('zincN', { n: String(ZN) }), o: { dx: dx(-110), dy: -70, expect: 'zinc' } }),
    his: () => ({ p: mol.chains[g.hisMon].residuePosition(HIS_B10 - FIRST, undefined, _a), text: L_('his'), o: { kind: 'tag', dx: dx(110), dy: 60, expect: 'chainB|zinc' } }),
    core: () => mol.lattice.sites.length && { p: _a.copy(mol.lattice.sites[2]).add(g.mons[0].F[g.idx(BCH.start + 10)]), text: L_('core'), o: { dx: dx(100), dy: -50, expect: 'chainA|chainB|zinc' } },
    chainA: () => ({ p: res(ACH.start + 10, _a), text: L_('chainA', { n: String(lenOf(ACH)) }), o: { dx: dx(140), dy: narrow ? 110 : 70, expect: 'chainA' } }),
    chainB: () => ({ p: res(BCH.start + 12, _a), text: L_('chainB', { n: String(lenOf(BCH)) }), o: { dx: dx(-140), dy: narrow ? -110 : -70, expect: 'chainB' } }),
    bonds: () => { const bd = DISULFIDES[1]; return { p: _a.copy(res(bd.prepro[0], _a)).add(res(bd.prepro[1], _b)).multiplyScalar(0.5), text: L_('bonds', { n: String(DISULFIDES.length) }), o: { dx: narrow ? -120 : dx(140), dy: narrow ? 150 : -70, expect: 'disulfide|disulfideHalo|chainA|chainB|aaCysteine' } }; },
  };
  const OV_LABELS = new Set(['vesicle', 'golgi', 'cis', 'proinsulin', 'tgn', 'tgnB', 'immatureGranule', 'clathrin', 'ph']);
  for (const [k, w] of Object.entries(WIN)) {
    if ((mode === 'ov') !== OV_LABELS.has(k)) continue;
    const a = fade(s, w[0], w[1]);
    if (a <= 0) continue;
    const r = spec[k]?.();
    if (r && r.p) ctx.overlay.label(r.p, r.text, { ...r.o, alpha: a });
  }
  band(s, ctx);
  const N = (k, f) => tr(`chapters.finalMaturation.notes.${k}`, { n: ctx.formatNumber(fact(f).value) });
  if (s < S.acidify) ctx.overlay.note(tr('ui.chapter.timeUnquantified'));
  else if (s < S.pc13BC) ctx.overlay.note(N('acidify', 'granuleAcidificationTime'));
  else if (s < S.insulinHexamer) ctx.overlay.note(N('conversion', 'proinsulinHalfConversionTime'));
  else ctx.overlay.note(N('maturation', 'granuleMaturationTime'));
  ctx.overlay.scale(mode === 'ov' ? OV_NM_PER_UNIT : MOL_NM_PER_UNIT);
}

/** Bandeau : la jonction coupée (B/C, puis C/A) : doublet basique encadré, coupure (trait), doublet retiré par la CPE. */
function band(s, ctx) {
  const which = s >= S.pc13BC && s < S.pc13CA ? 'bc' : s >= S.pc13CA && s < S.release ? 'ca' : null;
  if (!which) return;
  const tr = ctx.t, pal = ctx.style.palette, H = narrowOf(ctx) ? 5 : 7;
  const J = which === 'bc' ? BC : CA;
  const seq = SEQUENCES.preproinsulin.seq;
  const c0 = J.start - H;
  const cols = Array.from({ length: 2 * H + 2 }, (_, c) => c0 + c);
  const trimmed = (which === 'bc' ? trimBC(s) : trimCA(s)) >= 0.5;
  const cutDone = cutsAt(s).includes(J.end);
  const roleOf = (p) => REGION_ROLE[REGIONS.find((r) => p >= r.prepro.start && p <= r.prepro.end).id];
  const letters = cols.map((p) => (trimmed && p >= J.start && p <= J.end ? ' ' : seq[p - 1]));
  const colors = cols.map((p) => pal[roleOf(p)]);
  const name = (k) => tr(`chapters.finalMaturation.seq.${k}`);
  ctx.overlay.sequence({
    rows: [{ label: name(which === 'bc' ? 'row' : 'intermediate'), five: 'N', three: 'C', color: pal.chainB, plain: true, letters, colors }],
    cursor: H, cursorSpan: 2, mark: -1,
    ...(cutDone && { split: { col: H + 2, left: name(which === 'bc' ? 'chainB' : 'cPeptide'), right: name(which === 'bc' ? 'cPeptide' : 'chainA') } }),
  });
}

// ── Chapitre ──────────────────────────────────────────────────────────────────────────────────────────────────
// (premier rôle : rôle principal, présent dès la première image de l'étape ; les perles de la proinsuline ont le
// rôle chainB, couleur par instance ; vue d'ensemble : la proinsuline des vésicules et du granule, rôle chainB)
const SUBJECT = {
  transport: ['chainB'], golgi: ['chainB'], hexamer: ['chainB', 'zinc'], budding: ['chainB'], acidify: ['chainB'],
  pc13BC: ['chainB', 'pc13'], cpeBC: ['chainB', 'cpe'], pc13CA: ['chainB', 'pc13'], cpeCA: ['chainB', 'cpe'],
  release: ['chainB'], insulinHexamer: ['chainB', 'zinc'], core: ['chainB', 'chainBCore'], mature: ['chainB', 'disulfide'],
};
const BEAT_PARAMS = {
  hexamer: { zn: String(ZN) },
  acidify: { min: fact('granuleAcidificationTime').value, phMin: PH[0], phMax: PH[1] },
  pc13BC: { arg: String(CUT.bc.after.pro), argPre: String(CUT.bc.after.prepro) },
  cpeBC: { a: String(pro(BC.start)), b: String(pro(BC.end)) },
  pc13CA: { arg: String(CUT.ca.after.pro), argPre: String(CUT.ca.after.prepro) },
  cpeCA: { a: String(pro(CA.start)), b: String(pro(CA.end)) },
  release: { c: String(lenOf(CPEP)), a: String(lenOf(ACH)), b: String(lenOf(BCH)), inter: String(BONDS.inter), n: String(BONDS.n) },
  insulinHexamer: { chains: String(CHAINS), zn: String(ZN), his: String(STRUCTURE.hexamer.hisB10PerZinc) },
  mature: { a: String(lenOf(ACH)), b: String(lenOf(BCH)), inter: String(BONDS.inter), n: String(BONDS.n), days: fact('storedInsulinHalfLife').value },
};

export const MATURATION_STEPS_C10 = S;
export { cutsAt, trimBC, trimCA, modeAt, AFTER as CUT_AFTER, ELLIPSES as MATURATION_ELLIPSES };
export default {
  ...manifestEntry('finalMaturation'),
  duration: DURATION,
  place: [[0, 'golgi'], [S.acidify / DURATION, 'granule']],
  beats: IDS.map((id) => ({ id, at: S[id] / DURATION, params: BEAT_PARAMS[id] ?? {}, subject: SUBJECT[id] })),
  ellipses: ELLIPSES,
  cheats: ['maturationStylized', 'factorsStylized', 'membranesStylized', 'immatureGranule', 'granuleCore', 'zincSphere', 'insulinTrace'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:finalMaturation';
    root.add(group);
    const ov = pre?.ov ?? buildOverview(style, pre?.granule);
    const L = layout(ctx, ov);
    const mol = pre?.mol ?? buildMolecular(style, L.g);
    const decorOv = pre?.decorOv ?? style.createDecor({ seed: 2001, center: [0, 0, 0], crowd: 40, views: L.views.slice(0, 2), foreground: 0, avoid: [{ center: [0, 0, 0], radius: 6 }] });
    const decorMol = pre?.decorMol ?? style.createDecor({ seed: 2002, center: [0, 0, 0], crowd: 50, views: L.views.slice(2), foreground: 0, avoid: [{ center: [0, 0, 0], radius: 9 }] });
    pre = null;
    group.add(ov.group, mol.group, decorOv.group, decorMol.group);
    for (const [o, k] of ov.golgi.pickables) ctx.picking.register(o, k);
    for (const [o, k] of ov.granule.pickables) ctx.picking.register(o, k);
    ctx.picking.register(ov.vesicle, 'molecules.items.golgi');
    ctx.picking.register(ov.cargo, 'molecules.items.proinsulin');
    ctx.picking.register(ov.cargoC, 'molecules.items.proinsulin');
    for (const c of mol.chains) for (const [o, k] of c.pickables) ctx.picking.register(o, k);
    ctx.picking.register(mol.zinc, 'molecules.items.zinc');
    ctx.picking.register(mol.coord, 'molecules.items.hisB10');
    for (const [o, k] of mol.pc13.pickables) ctx.picking.register(o, k);
    for (const [o, k] of mol.cpe.pickables) ctx.picking.register(o, k);
    ctx.picking.register(mol.lattice.mA, 'molecules.items.insulinHexamer');
    ctx.picking.register(mol.lattice.mB, 'molecules.items.insulinHexamer');
    ctx.picking.register(mol.lattice.mZ, 'molecules.items.zinc');
    b = { group, ov, mol, decorOv, decorMol, g: L.g, segs: L.segs, fixed: [], cs: null, pcK: 0, cpeK: 0 };
  },

  prepare(ctx, budget = 3) {
    if (b) return true;
    for (const k of ['pc13', 'cpe']) if (!prepareFactorGeometry(k, budget)) return false;
    pre ??= {};
    if (!prepareGolgiGeometry(GOLGI_OPTS, budget)) return false;
    if (!pre.granule) { pre.granule = createGranule(ctx.style, { seed: 2202 }); return false; }
    if (!pre.ov) { pre.ov = buildOverview(ctx.style, pre.granule); return false; }
    if (!pre.mol) { pre.mol = buildMolecular(ctx.style, molGeometry(narrowOf(ctx))); return false; }
    if (!pre.decorOv) {
      const L = layout(ctx, pre.ov);
      pre.decorOv = ctx.style.createDecor({ seed: 2001, center: [0, 0, 0], crowd: 40, views: L.views.slice(0, 2), foreground: 0, avoid: [{ center: [0, 0, 0], radius: 6 }] });
      pre.decorMol = ctx.style.createDecor({ seed: 2002, center: [0, 0, 0], crowd: 50, views: L.views.slice(2), foreground: 0, avoid: [{ center: [0, 0, 0], radius: 9 }] });
      return false;
    }
    if (!pre.compiled && ctx.precompile) {
      const grp = new THREE.Group();
      grp.children.push(pre.ov.group, pre.mol.group, pre.decorOv.group, pre.decorMol.group);
      pre.compiled = ctx.precompile(grp);
      grp.children.length = 0;
      return false;
    }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    const L = layout(ctx, b.ov);
    Object.assign(b, { g: L.g, segs: L.segs, fixed: [] });
  },

  reducedCuts() { return b ? [...cutsOf(b.fixed)] : []; },
  shotFits() { return b ? b.segs.flat().map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    if (ctx.reducedMotion) {
      const s0 = BEATS[bi], s1 = BEATS[bi + 1] ?? DURATION;
      const mode = modeAt(s0 + 0.05);
      const owners = mode === 'ov' ? [b.ov.group] : [b.mol.group];
      const key = keyAt(b.segs, Math.min(DURATION, s1 - 0.2));
      b.fixed[bi] ??= fitBeatShots(ctx, {
        owners, s0: s0 + 0.1, s1: s1 - 0.1, key: { dir: key.dir, dist: key.dist },
        maxDist: fogSafeDist(ctx, mode === 'ov' ? 'golgi' : 'granule', 60), depth: 3,
        // plan final : la seule molécule suivie (ses voisines, grisées, débordent)
        radius: mode === 'ov' ? 9 : s0 >= S.mature ? 2.2 : 5,
        pose: (x) => { pose(x, ctx); return focusPoint(x, new THREE.Vector3()); },
        // enzymes : tout leur trajet (arrivée, départ) reste dans le plan fixe
        // granule qui bourgeonne : tout le granule reste dans le plan fixe
        extra: mode === 'ov' ? (x) => (x < S.budding ? [] : [-1, 1].flatMap((sx) => [-1, 1].map((sy) => budPos(x).add(v3(sx * GRANULE_R * 1.1, sy * GRANULE_R * 1.1, 0)).multiplyScalar(OV_K))))
          : () => [[b.mol.pc13, b.pcK], [b.mol.cpe, b.cpeK]].filter(([, k]) => k > 0.05).map(([f]) => f)
          .flatMap((f) => [-1, 1].map((k) => f.group.localToWorld(v3(k * 1.2, k * 0.8, 0)))),
      });
    }
    pose(s, ctx);
    ctx.style.setPresence(b.mol.pc13.group, b.pcK * frame.presence);
    ctx.style.setPresence(b.mol.cpe.group, b.cpeK * frame.presence);
    for (const c of b.mol.chains) ctx.style.setPresence(c.group, frame.presence);
    // zinc atténué pendant les coupures et au plan final : fondu propre (survit au fondu de présence du raccord)
    b.mol.zinc.userData.fade = b.mol.coord.userData.fade = 1 - 0.45 * clamp01(zincDim(s));
    ctx.style.setPresence(b.mol.zinc, frame.presence);
    ctx.style.setPresence(b.mol.coord, frame.presence);
    if (frame.presence < 1) { ctx.style.setPresence(b.decorOv.group, frame.presence); ctx.style.setPresence(b.decorMol.group, frame.presence); }
    b.decorOv.update(s, ctx.motion);
    b.decorMol.update(s, ctx.motion);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      const p = keyAt(b.segs, s);
      ctx.camera.setShot(v3(...p.position), p.target);
    }
    ctx.camera.setFocus(focusPoint(s, _fp), { range: modeAt(s) === 'ov' ? 5 : 3 - 1.2 * ramp(s, S.mature, S.mature + 1.5) });
    if (!frame.outgoing) labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decorOv.dispose();
    b.decorMol.dispose();
    b.ov.golgi.dispose();
    b.ov.granule.dispose();
    b.ov.vesGeo.dispose(); b.ov.pGeo.dispose(); b.ov.neckGeo.dispose(); b.ov.neck.material?.dispose?.();
    b.ov.vesicle.material?.dispose?.();
    for (const c of b.mol.chains) c.dispose();
    b.mol.pc13.dispose();
    b.mol.cpe.dispose();
    b.mol.beadGeo.dispose(); b.mol.rodGeo.dispose(); b.mol.latticeGeo.dispose();
    b.group.removeFromParent();
    b = null;
  },
};

// point net : sujet de l'étape (fonction pure du temps)
const _fp = new THREE.Vector3();
function focusPoint(s, out) {
  const { g } = b;
  const mode = modeAt(s);
  if (mode === 'ov') {
    if (s < S.golgi) return out.copy(vesiclePos(s)).lerp(v3(0, 0, 0), ramp(s, 4, 7)).multiplyScalar(OV_K);
    if (s < S.hexamer) return out.set(0, 0, 0);
    return out.copy(budPos(s)).multiplyScalar(OV_K);
  }
  if (s < S.budding) return out.set(0, 0, 0);
  // dans le granule : d'un site à l'autre en fondu (pas de saut du plan net ni de la barre d'échelle)
  const P = g.poses, O = v3(0, 0, 0);
  out.copy(P.pc13BC.site);
  for (const [at, p] of [[S.cpeBC, P.cpeBC.site], [S.pc13CA, P.pc13CA.site], [S.cpeCA, P.cpeCA.site], [S.release, O], [S.mature, g.hCenter]]) out.lerp(p, ramp(s, at - 0.6, at + 0.6));
  return out;
}

