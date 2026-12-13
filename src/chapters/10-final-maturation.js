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
const smooth01 = (x) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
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
const PH = [fact('immatureGranulePh').value, fact('matureGranulePh').value]; // pH du granule neuf, puis mûr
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
    // boucles du peptide C irrégulières d'une copie à l'autre (rng.js) : pas une « fleur » à six pétales (revue D5)
    const r = (k) => 2 * rand01(4409, i, k) - 1;
    const F = foldedProinsulin({ firstPrepro: FIRST, scale: 'beads', trace: m, outward: radial.clone().addScaledVector(v3(0, up, 0), 0.45 + 0.3 * r(0)),
      loopShape: { skew: r(1), tilt: 1.8 * r(2), wave: 1 + 0.5 * r(3) } });
    return { i, m, radial, up, F, dimer: Math.floor(i / 2), bChain: m.chains?.b ?? null };
  });
  // dimères (monomères 2k et 2k + 1, accolés par leurs brins B24–B26 dans 1MSO, vérifié par les tests) : une
  // direction d'arrivée commune, les deux monomères arrivent ensemble, accolés (revue C6 C10-03)
  for (const mo of mons) { const o = mons[mo.i ^ 1]; mo.dimDir = mo.radial.clone().add(o.radial).normalize(); }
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
  // avoid : point (local) à laisser de côté, la boucle du peptide C : l'enzyme se pose du côté opposé, hors de la
  // boucle (revue C6 C10-04)
  const sitePose = (kind, p, siteLocal, scale, avoid = null) => {
    const site = mons[H].F[idx(p)].clone();
    const out = screenOut(site);
    if (avoid) {
      const d = avoid.clone().sub(site);
      d.addScaledVector(V, -d.dot(V));
      if (d.lengthSq() > 1e-6) out.addScaledVector(d.normalize(), -0.9).addScaledVector(V, -out.dot(V)).normalize();
    }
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
  return out.copy(mo.dimDir).multiplyScalar(mo.approach * (1 - k));
}
const zincIn = (s) => easeOut(s, S.hexamer + 5.0, S.hexamer + 7.6);
const zincGrow = (s) => ramp(s, S.hexamer + 5.0, S.hexamer + 5.6);
// lueur des Zn²⁺ à travers l'hexamère : de leur arrivée à la fin de l'étape (taille × size, opacité de la lueur)
const ZINC_GLOW = { size: 1.9, opacity: 0.5 };
const zincGlowK = (s) => zincGrow(s) * (1 - ramp(s, S.budding - 0.8, S.budding));
const coordIn = (s) => ramp(s, S.hexamer + 7.4, S.hexamer + 8.4);

// Maturation (même chronologie pour les six molécules ; la molécule H est mise en avant)
const CUT_AT = 3.3;
const cutsAt = (s) => [...(s >= S.pc13BC + CUT_AT ? [AFTER.bc] : []), ...(s >= S.pc13CA + CUT_AT ? [AFTER.ca] : [])];
// CPE, exopeptidase : elle libère un à un les résidus basiques C-terminaux, le dernier d'abord (Arg32 puis Arg31 ;
// Arg65 puis Lys64) ; deux intervalles successifs (s depuis le début de l'étape CPE), liaison rompue au départ de
// chacun
const TRIM_STEPS = [[2.0, 2.8], [3.2, 4.0]];
const TRIM_END = TRIM_STEPS[1][1];
/** Résidus retirés par la CPE à l'instant s : { pos (préproinsuline), t0 (départ), cut (liaison rompue : pos − 1),
 *  go (écart 0..1), fade (effacement 0..1) }, dans l'ordre des départs. */
function trimDepartures(s) {
  const out = [];
  for (const [J, at] of [[BC, S.cpeBC], [CA, S.cpeCA]]) {
    [J.end, J.start].forEach((pos, k) => {
      const t0 = at + TRIM_STEPS[k][0], t1 = at + TRIM_STEPS[k][1];
      out.push({ pos, t0, cut: s >= t0, go: easeOut(s, t0, t1 + 0.2), fade: ramp(s, t1 - 0.1, t1 + 0.7) });
    });
  }
  return out;
}
const trimBC = (s) => ramp(s, S.cpeBC + TRIM_STEPS[0][0], S.cpeBC + TRIM_END);
const trimCA = (s) => ramp(s, S.cpeCA + TRIM_STEPS[0][0], S.cpeCA + TRIM_END);
// coupure (s depuis l'arrivée de PC1/3) : écart d'≈ 1 diamètre de perle au site, ouvert en 0,8 s, recul des deux bouts
const GAP = 1.0, GAP_OPEN = 0.8;
const gapK = (s, at) => easeOut(s, at, at + GAP_OPEN);
/** Éclat bref de la liaison coupée (0..1), centré sur l'instant de la coupure. */
const FLASH_MAX = 0.45;
const flashK = (s, at) => { const u = (s - at) / 0.5; return u < -1.5 || u > 3 ? 0 : Math.exp(-(u < 0 ? u * u * 2 : u)); };
const C_OUT = 1.8;
const cOut = (s) => C_OUT * easeOut(s, S.release + 0.6, S.release + 4.6) + 6 * easeIn(s, S.core, S.core + 5);
// (les six peptides C s'effacent à l'étape de l'hexamère d'insuline : ils ne passent plus sous le panneau, J-05)
const cGone = (s) => ramp(s, S.insulinHexamer - 0.6, S.insulinHexamer + 1.4);
/** Peptide C des voisines atténué pendant les coupures (la jonction coupée de la molécule suivie reste le sujet). */
const cOthers = (s) => ramp(s, S.pc13BC - 0.6, S.pc13BC + 0.6) * (1 - ramp(s, S.release, S.release + 2));
/** Plan final : les cinq voisines de la molécule suivie s'effacent avant que la caméra s'approche. */
const othersGone = (s) => ramp(s, S.mature - 3.4, S.mature - 2.0);
/** Le pont disulfure figure dans « Dans la scène » quand on le voit : vue rapprochée des coupures, puis plan final. */
let bondsShown = false;
/** Zinc atténué pendant les coupures (sa lueur ne concurrence pas la jonction). */
const zincDim = (s) => ramp(s, S.pc13BC - 0.6, S.pc13BC + 0.6) * (1 - ramp(s, S.release + 3, S.release + 5)) + 0.6 * othersGone(s);
// voisines grisées ET assombries : grisées seules, leurs chaînes B restaient pêche pâle, aussi claires que le sujet
// (revue C6 C10-02)
const NEIGHBOUR_DARK = 0.7; // (≈ × 0,6 de luminance à dimOthers 0,55 ; revue C6 R-05)
const ZINC_CUT_DARK = 0.8; // (0,65 → 0,8 : le zinc restait aussi clair que la molécule suivie en écran étroit, D4)
/** Étapes de coupure (PC1/3, CPE) : 0..1, en fondu aux bords (voisines plus sombres, plan net resserré). */
const cutK = (s) => ramp(s, S.pc13BC - 0.6, S.pc13BC + 0.6) * (1 - ramp(s, S.release, S.release + 1.2));
// pendant les coupures, les voisines (≈ 30 % de l'image, beiges, nettes) concurrençaient le sujet : assombries
// davantage (D4 ; × 0,6 → × 0,35 de luminance)
const NEIGHBOUR_CUT_DIM = 0.3;
// coupures, passe 4 : voisines encore aussi claires que le sujet net, parfois nettes elles-mêmes (blurLum, 480–486 s ;
// revue D5 passe 3) : assombries davantage (× ≈ 0,24 de luminance au lieu de × 0,4) et peptides C plus gris
const NEIGHBOUR_CUT_DARK = 0.2;
const H_LOOP_KEEP = 5; // résidus du peptide C gardés nets de part et d'autre des jonctions (coupures)
const dimOthers = (s) => 0.55 * (ramp(s, S.pc13BC, S.pc13BC + 1) * (1 - ramp(s, S.release + 3, S.release + 5))) + NEIGHBOUR_CUT_DIM * cutK(s) + 0.6 * ramp(s, S.mature, S.mature + 1.2);
/** Demi-profondeur nette pendant les coupures : la jonction et la molécule suivie nettes, les voisines devant et
 *  derrière floues (D4 ; 3 → CUT_RANGE). */
const CUT_RANGE = 0.95; // (1,4 : les cinq voisines restaient dans la bande nette ; revue D5 passe 2)

// Enzymes : PC1/3 (deux passages), CPE (deux passages) ; arrivée décélérée, départ accéléré
const ENZ = { scale: 0.75, from: 6 };
function enzymePose(s, visits, g, group) {
  const v = visits.find((x) => s < x.leave + 2.2) ?? visits[visits.length - 1];
  const P = v.pose;
  const kIn = easeOut(s, v.arrive, v.arrive + 2.4);
  const kOut = easeIn(s, v.leave, v.leave + 2.2);
  // geste de coupe : après un temps d'arrêt, l'enzyme s'appuie lentement sur la liaison, puis se relâche
  const press = v.cut == null ? 0 : smooth01((s - v.cut + 0.9) / 0.9) * (1 - smooth01((s - v.cut - 0.15) / 0.6));
  group.position.copy(P.pos).addScaledVector(P.out, ENZ.from * (1 - kIn) + 7 * kOut - 0.22 * press);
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
// plan de la vésicule : suivie de près (départ du mouvement à VES_FOLLOW[0], vers sa position à VES_FOLLOW[1]), puis
// élargissement vers la face cis (départ à VES_WIDEN, ≥ 2,2 s)
const VES_FOLLOW = [0.5, 2.4], VES_WIDEN = 3.4;
const VES_RANGE_CUT = 3; // plan serré : champ net resserré sur la vésicule (5 → 2), les citernes derrière passent au flou
const vesiclePos = (s) => OV.vesFrom.clone().lerp(OV.vesTo, easeOut(s, 0.2, 5.8));
const vesicleScale = (s) => 1 - ramp(s, 6.0, 7.6);
// bourgeonnement (secondes depuis S.budding) : calotte soudée au rebord (0,3–2,6), le col s'étrangle (2,6–4,2) et se
// rompt ; le granule s'écarte (décéléré), puis dérive pendant l'acidification
const BUD = { grow: [0.3, 2.6], pinch: [2.6, 4.2], away: [4.2, 7.2] };
const GOLGI_RECEDE = 0.6; // part de présence que perd le Golgi une fois le granule détaché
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
  const cargo = style.instanced(pGeo, 'chainB', CARGO_N, { instanceColors: true });
  const cargoC = style.instanced(pGeo, 'cPeptide', CARGO_N, { instanceColors: true });
  // proinsuline résidente désaturée de moitié : le groupe suivi garde la couleur pleine (J-09)
  for (const [m, role] of [[cargo, 'chainB'], [cargoC, 'cPeptide']]) {
    const c = style.color(role), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, r = c.clone().lerp(new THREE.Color(l, l, l), 0.5);
    for (let k = 0; k < CARGO_N; k++) m.setColorAt(k, k < CARGO_V ? c : r);
  }
  cargo.name = 'maturation:cargo';
  // pastille de légende de la proinsuline : ses trois segments (chaîne B, peptide C, chaîne A)
  cargo.userData.legendRole = cargoC.userData.legendRole = ['chainB', 'cPeptide']; // (deux tons, comme les particules)
  group.add(cargo, cargoC);
  // halo du groupe suivi (J-09 : on le distingue de la proinsuline résidente)
  const haloGeo = new THREE.IcosahedronGeometry(1, 3);
  const halo = style.mesh(haloGeo, 'chainB', { class: 'glow', opacity: 0.16 });
  halo.name = 'maturation:cargoHalo';
  group.add(halo);
  granule.group.scale.setScalar(GRANULE_K);
  group.add(granule.group);
  // col du bourgeon (membrane du TGN, étirée jusqu'au granule)
  const neckGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true).translate(0, 0.5, 0);
  const neck = style.mesh(neckGeo, 'golgiMembrane');
  neck.name = 'maturation:neck';
  group.add(neck);
  return { group, golgi, vesicle, vesGeo, cargo, cargoC, pGeo, granule, neck, neckGeo, halo, haloGeo };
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
  // lueur des deux Zn²⁺ vue à travers l'hexamère de proinsuline : au cœur, les ions restaient cachés par les perles
  // (revue D5 passe 2) ; dessinée par-dessus (sans test de profondeur), pendant l'étape de l'hexamère seulement
  const zincGlow = style.instanced(beadGeo, 'zinc', ZN, { opacity: ZINC_GLOW.opacity, tight: true });
  zincGlow.material.depthTest = false;
  zincGlow.renderOrder = 0.6;
  zincGlow.name = 'maturation:zincGlow';
  zincGlow.raycast = () => {};
  group.add(zinc, coord, zincGlow);
  const pc13 = createFactor(style, 'pc13', { seed: 2401 });
  const cpe = createFactor(style, 'cpe', { seed: 2402 });
  group.add(pc13.group, cpe.group);
  // éclat de la liaison coupée (couleur du doublet basique, classe lueur)
  const flash = style.mesh(beadGeo, 'dibasic', { class: 'glow' });
  flash.name = 'maturation:cutFlash';
  flash.visible = false;
  group.add(flash);
  // perles du cœur dense : plus sobres (des milliers d'instances, au second plan)
  const latticeGeo = new THREE.IcosahedronGeometry(1, 1);
  const lattice = buildLattice(style, g, latticeGeo);
  group.add(lattice.group);
  return { group, chains, zinc, coord, zincGlow, beadGeo, rodGeo, latticeGeo, pc13, cpe, lattice, flash };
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
  const mZ = style.instanced(beadGeo, 'zinc', ZN * sites.length, { instanceColors: true });
  mA.name = 'maturation:lattice:A'; mB.name = 'maturation:lattice:B'; mZ.name = 'maturation:lattice:zinc';
  // rôle de sujet propre aux voisins (le plan final suit une seule molécule) ; pastille de légende inchangée
  for (const [m, r] of [[mA, 'chainA'], [mB, 'chainB'], [mZ, 'zinc']]) m.userData.role = `${r}Core`;
  // pastille de légende : hexamère d'insuline (chaînes B et A), zinc
  mA.userData.legendRole = mB.userData.legendRole = ['chainB', 'chainA'];
  mZ.userData.legendRole = 'zinc';
  group.add(mA, mB, mZ);
  // couleurs de rôle (palette), pour le grisé du plan final
  const colA = style.color('chainA', { screen: true }), colB = style.color('chainB', { screen: true }), colZ = style.color('zinc');
  for (const [m, c] of [[mA, colA], [mB, colB], [mZ, colZ]]) { for (let i = 0; i < m.count; i++) m.setColorAt(i, c); }
  // décor du plan final : teinte de la foule du granule (ambre désaturée, style.places), assombrie
  const colDecor = new THREE.Color(style.places.granule.crowd).multiplyScalar(CORE_DECOR);
  for (const m of [mA, mB, mZ]) m.userData.spec0 = m.material.uniforms.uSpec.value;
  return { group, sites, ptsA, ptsB, mA, mB, mZ, colA, colB, colZ, colDecor, dim: 0 };
}
const _m4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _sc = new THREE.Vector3(), _t = new THREE.Vector3();
// plan final : le cœur dense devient le décor du granule (revue D5 : perles grises brillantes, « jouet ») : teinte de la
// foule du lieu × CORE_DECOR, mat (reflet × 0,1), voilé (opacité × CORE_VEIL)
const CORE_DECOR = 0.78; // (0,55 en D5 : ambre trop éteint au plan final, revue D5 passe 2 ; DA §4)
const CORE_VEIL = 0.6;
// cœur assombri et flou autour du sujet dès le début du mouvement vers le plan final (≈ 505,6 → 507,2 s ; J-01)
const CORE_DIM = [S.mature - 4.4, S.mature - 2.8];
const CHAIN_GAIN = [1.1, 1.0]; // gain de couleur des chaînes, vue moléculaire (compensation du lieu, J-06) : bureau, écran étroit
const GRANULE_FOCUS = Math.max(1.2, GRANULE_R * OV_K * 1.3); // demi-profondeur nette autour du granule (vue d'ensemble)
// étapes de coupure (PC1/3 et CPE) ; mouvement réduit : champ net resserré sur la jonction (plan fixe serré)
const cutBeat = (s) => s >= S.pc13BC && s < S.release;
const REDUCED_CUT_RANGE = 1.4;
// hexamère d'insuline libéré (mouvement réduit) : plan fixe plus serré (il n'occupait que 0,30 de la zone libre,
// revue C6), champ net resserré d'autant
const hexBeat = (s) => s >= S.insulinHexamer && s < S.core;
const REDUCED_HEX = { radius: 4.2, range: 2.2 };
/** Arrivée (décélérée) des hexamères voisins, du plus proche au plus lointain. */
// cœur dense : les hexamères voisins arrivent dès la fin de l'étape précédente (CORE_LEAD s avant), pendant le recul
// de la caméra : au début de l'étape « Un cœur dense », le cœur est à l'image et nommé (il commençait sur le gros plan
// de l'hexamère, D4)
const CORE_LEAD = 2.2;
const siteIn = (s, k, n) => { const u = (k * 0.618034) % 1, a = S.core - CORE_LEAD + 0.2 + 2.6 * (k / n) + 0.5 * u; return easeOut(s, a, a + 2.8); };
function poseLattice(s, g, L) {
  const on = s >= S.core - CORE_LEAD;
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
  // plan final : le cœur dense passe au second plan, en décor du granule (ambre sombre désaturée, mate et voilée :
  // contraste ≥ 3:1 avec le sujet, DA §2.1-5) ; l'insuline mise en avant reste en couleur
  const dim = Math.round(20 * ramp(s, CORE_DIM[0], CORE_DIM[1])) / 20;
  if (dim !== L.dim) {
    L.dim = dim;
    // (le zinc du cœur aussi : plus de bleu ciel saturé autour du sujet)
    for (const [mesh, hex] of [[L.mA, L.colA], [L.mB, L.colB], [L.mZ, L.colZ]]) {
      const c = hex.clone().lerp(L.colDecor, dim);
      for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, c);
      mesh.instanceColor.needsUpdate = true;
      mesh.material.uniforms.uSpec.value = mesh.userData.spec0 * (1 - 0.9 * dim);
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
  const budPts = (from, to) => [from, to].flatMap((c) => [-1, 1].flatMap((sx) => [-1, 1].map((sy) => W(c.clone().add(v3(sx * GRANULE_R * 1.1, sy * GRANULE_R * 1.1, 0))))));
  const hexPts = (all) => g.mons.flatMap((mo) => mo.F.filter((_, i) => all || (i + FIRST <= BCH.end || i + FIRST >= ACH.start)));
  const mons = g.mons;
  // peptide C libéré (déplacé de C_OUT) ; chaînes A et B d'une molécule
  const cPepPts = (mo) => mo.F.filter((_, i) => i + FIRST >= CPEP.start && i + FIRST <= CPEP.end).map((p) => p.clone().addScaledVector(mo.radial.clone().add(v3(0, 0.35 * mo.up, 0)).normalize(), C_OUT));
  const insPts = (mo) => mo.F.filter((_, i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start);
  // dimères en approche : toutes leurs perles, à l'instant donné
  const startPts = (at) => mons.flatMap((mo) => { const o = dimerOffset(at, mo, v3(0, 0, 0)); return mo.F.filter((_, i) => i % 2 === 0).map((p) => p.clone().add(o)); });
  const site = (P) => [P.site, P.pos, P.pos.clone().addScaledVector(P.out, 1.2)];
  // jonction de la molécule suivie (± 6 résidus) et les deux enzymes qui s'y posent, plus la place des résidus libérés
  const junctionPts = (J, P1, P2) => [...g.mons[g.H].F.filter((_, i) => Math.abs(i + FIRST - J.end) <= 6), ...site(P1), ...site(P2),
    P2.site.clone().addScaledVector(P2.out, 2.2 * AA_RADIUS * BEAD * 2)];
  // chaînes A et B de la molécule suivie dans le plan serré : la jonction seule les faisait sortir du cadre (écran
  // étroit) ou passer sous la colonne (bureau, D4) ; au bureau, la boucle du peptide C peut déborder (plan serré
  // gardé) ; en écran étroit, elle passait sous l'encadré d'échelle près de la jonction C/A : molécule entière
  const tightPts = (J, P1, P2) => [...junctionPts(J, P1, P2), ...(g.narrow ? g.mons[g.H].F : insPts(g.mons[g.H]))];
  // vésicule (sphère : centre ± rayon sur les trois axes, monde) à l'instant s
  const vesBall = (s) => { const c = W(vesiclePos(s)), r = OV.vesR * OV_K; return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((d) => c.clone().addScaledVector(v3(...d), r)); };
  // face cis (citerne du bas), côté où la vésicule l'aborde
  const cisPts = [[-1, 0], [0.4, 0], [-0.3, 0.75], [-0.3, -0.75]].map(([x, z]) => W(v3(x * GOLGI_DRAW_RADIUS * 1.06, G.anchors.cis.y, z * GOLGI_DRAW_RADIUS)));
  const segs = [
    // 0 : la vésicule de transport, de près (sujet de l'étape : ≈ 8 % de la hauteur dans le plan large, D4) ; la
    // caméra la suit, puis s'élargit vers la face cis où elle fusionne ; traversée du Golgi
    // (chaque plan serré cadre un tronçon du trajet : la vésicule, rapide au départ, reste dans l'image)
    [fk('golgi', S.transport, [...vesBall(0.3), ...vesBall(1.6)], OV_DIR, 5, 0.1),
      fk('golgi', S.transport + VES_FOLLOW[0], [...vesBall(VES_FOLLOW[1]), ...vesBall(VES_FOLLOW[1] + 1.4)], OV_DIR, 5, 0.1),
      // (le milieu de l'empilement aussi : la charge y monte dès l'étape suivante, point net au centre du Golgi)
      fk('golgi', S.transport + VES_WIDEN, [...cisPts, ...vesBall(5.8), W(v3(0, 1.2, 0)), W(v3(-5, 1.2, 0))], OV_DIR, 8, 0.08),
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
    // (J-05 : tout l'hexamère, boucles des peptides C comprises, dans la zone libre ; rien sous l'interface)
    // (C10-05 : pendant chaque geste, plan serré sur la jonction et les deux enzymes, puis recul)
    [fk('granule', S.pc13BC, [...hexPts(true), ...site(g.poses.pc13BC), ...site(g.poses.cpeBC)], g.V, 5, 0.06),
      fk('granule', S.pc13BC + 0.8, tightPts(BC, g.poses.pc13BC, g.poses.cpeBC), g.V, 3, 0.1),
      fk('granule', S.cpeBC + TRIM_END + 0.6, tightPts(CA, g.poses.pc13CA, g.poses.cpeCA), g.V, 3, 0.1),
      fk('granule', S.cpeCA + TRIM_END + 0.5, [...mons.flatMap(cPepPts), ...hexPts(false)], g.V, 6, 0.08),
      fk('granule', S.insulinHexamer - 0.2, hexPts(false), g.axisView, 6, g.narrow ? 0.1 : 0.14),
      fk('granule', S.core - CORE_LEAD - 0.2, [...hexPts(false), ...g.latticeExtent], g.V, 10, 0.04),
      // (monomère final à 40–50 % de la hauteur au bureau ; écran étroit : borné par la largeur ; revue D5 passe 2)
      fk('granule', S.mature - 2.6, insPts(mons[g.H]), g.matureView, 3.4, g.narrow ? 0.2 : 0.2)],
  ];
  const views = segs.flat().map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 4 }));
  return { segs, views };
}
/** Écran étroit : citernes et vésicule plus marquées (liseré et voile relevés), lisibles en petit (J-09) ; manteau
 *  de clathrine grossi et éclairci (revue C6 C10-10). */
const COAT_NARROW = 1.7;
const COAT_NARROW_LIT = { gain: 3, cap: 0.9 };
function narrowLook(ov, narrow) {
  ov.narrow = narrow;
  const coat = ov.granule.group.getObjectByName('granule:clathrin');
  const cu = coat?.material?.uniforms;
  if (cu) {
    // (plafond de clarté du décor relevé : sinon les plaques restaient sombres sur un petit granule)
    coat.userData.capBase ??= cu.uCap.value;
    cu.uGain.value = narrow ? COAT_NARROW_LIT.gain : 1;
    cu.uCap.value = narrow ? COAT_NARROW_LIT.cap : coat.userData.capBase;
  }
  const meshes = [ov.vesicle, ...ov.golgi.group.children.filter((o) => /^golgi:cisterna/.test(o.name))];
  for (const m of meshes) {
    const u = m.material?.uniforms;
    if (!u) continue;
    m.userData.base ??= { rim: u.uRimAlpha.value, op: u.uOpacity.value };
    u.uRimAlpha.value = m.userData.base.rim * (narrow ? 1.9 : 1);
    u.uOpacity.value = m.userData.base.op * (narrow ? 1.5 : 1);
  }
}
/** Rôle de sujet propre aux cinq voisines (perles et liaisons) : le cadrage et les contrôles distinguent la molécule
 *  suivie (chainB) de ses voisines (chainBOther), comme le cœur dense (chainBCore). Légende inchangée (clé). */
function tagNeighbours(mol, g) {
  mol.chains.forEach((c, i) => c.group.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.baseRole ??= o.userData.role;
    o.userData.role = i !== g.H && o.userData.baseRole === 'chainB' ? 'chainBOther' : o.userData.baseRole;
  }));
}
const keyAt = (segs, s) => trackPose(segs[segmentOf(s)], s);
/** Volumes laissés libres par la foule de la vue d'ensemble : le Golgi, le granule sur tout son trajet et le cône
 *  qui le relie à la caméra (bourgeonnement, acidification) : aucune molécule ne passe devant lui. */
function ovAvoid(segs) {
  const out = [{ center: [0, 0, 0], radius: 6 }];
  for (let s = S.budding - 0.5; s <= S.pc13BC + 0.5; s += 0.5) {
    const gp = budPos(s).multiplyScalar(OV_K), r = GRANULE_R * OV_K * budScale(s) * 1.5 + 0.6;
    out.push({ center: gp.toArray(), radius: r });
    const cam = v3(...keyAt(segs, s).position);
    for (let u = 0.12; u < 0.95; u += 0.1) out.push({ center: gp.clone().lerp(cam, u).toArray(), radius: r * (1 - u) + 0.9 });
  }
  return out;
}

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
    // granule détaché : le Golgi passe au second plan (voilé) ; il ne rivalise plus avec le granule qui s'acidifie
    // (de même profondeur que lui, le flou ne suffit pas ; revue C6 C10-06)
    ov.golgi.group.userData.fade = ov.cargo.userData.fade = ov.cargoC.userData.fade = 1 - GOLGI_RECEDE * ramp(s, S.budding + BUD.pinch[1], S.budding + BUD.away[1]);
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
    // halo du groupe suivi, de la fusion avec la face cis jusqu'à l'hexamère
    const hk = ramp(s, 6.4, 7.6) * (1 - ramp(s, S.hexamer - 0.8, S.hexamer - 0.2));
    ov.halo.visible = hk > 0.01;
    if (ov.halo.visible) {
      _o.set(0, 0, 0);
      for (let k = 0; k < CARGO_V; k++) _o.add(cargoPoint(s, k, ov.golgi, _t));
      _o.multiplyScalar(1 / CARGO_V);
      let rr = 0;
      for (let k = 0; k < CARGO_V; k++) rr = Math.max(rr, cargoPoint(s, k, ov.golgi, _t).distanceTo(_o));
      ov.halo.position.copy(_o);
      ov.halo.scale.set(rr + pr * 3, (rr + pr * 3) * 0.6, rr + pr * 3);
      ov.halo.userData.fade = hk;
    }
    const gOn = s >= S.budding;
    ov.granule.group.visible = gOn;
    if (gOn) {
      ov.granule.group.position.copy(budPos(s));
      ov.granule.group.scale.setScalar(GRANULE_K * budScale(s));
      ov.granule.update({ time, motion, maturity: maturity(s), coatScale: ov.narrow ? COAT_NARROW : 1 });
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
  // liens rompus : coupures de PC1/3, puis départ un à un des résidus retirés par la CPE (acides aminés libres,
  // qui s'écartent puis ne sont plus dessinés)
  const trims = trimDepartures(s);
  const cuts = [...cutsAt(s), ...trims.filter((x) => x.cut).map((x) => x.pos - 1)];
  const hide = [
    ...trims.filter((x) => x.fade > 0).map((x) => ({ from: x.pos, to: x.pos, amount: x.fade })),
    { from: CPEP.start, to: CA.end, amount: cGone(s) },
  ];
  bondsShown = s >= S.pc13BC;
  const dimO = dimOthers(s), cDim = cOthers(s), gone = othersGone(s), kCut = cutK(s);
  const inkOff = s >= S.pc13BC - 0.6 && s < S.release + 1.2;
  // molécule suivie : milieu de sa boucle de peptide C estompé pendant les coupures (il passait net au premier
  // plan, en haut à droite ; revue D5 passe 2) ; les jonctions coupées restent nettes
  const hDim = cutK(s) > 0 ? [{ from: BC.end + H_LOOP_KEEP, to: CA.start - H_LOOP_KEEP, amount: cutK(s), desat: 0.6, dark: 0.45 }] : [];
  g.mons.forEach((mo, i) => {
    const c = mol.chains[i];
    c.group.position.copy(s < S.budding ? dimerOffset(s, mo, _o) : _o.set(0, 0, 0));
    const move = [{ from: BC.end + 1, to: CA.end, offset: mo.radial.clone().add(v3(0, 0.35 * mo.up, 0)).normalize().multiplyScalar(cOut(s)).toArray(), amount: 1 },
      ...gapMoves(s, mo), ...trimMoves(trims, i)];
    const st = {
      time: 50 + s, motion: motion * 0.6, fold: 1, wiggle: 0.008, colorBy: 'region', beadScale: BEAD,
      bridges: [1, 1, 1], cut: s < S.budding ? [] : cuts, hide: s < S.budding ? [] : hide, move: s < S.budding ? [] : move,
      // voisines : chaînes grisées ; peptides C à moitié désaturés ET assombris (× 0,6) : jamais plus clairs que le
      // sujet ni confondus avec le blanc des ponts (revue C6 C10-02)
      // (ponts des voisines atténués avec elles : barres blanches au premier plan flou ; revue D5 passe 2)
      bridgeGlow: i === g.H ? 1 : 1 - 0.8 * Math.min(1, dimO / 0.55),
      dim: i === g.H ? hDim : (dimO <= 0 && cDim <= 0) ? [] : [{ from: FIRST, to: ACH.end, amount: dimO, dark: NEIGHBOUR_DARK + NEIGHBOUR_CUT_DARK * kCut }, { from: BC.start, to: CA.end, amount: Math.max(dimO, cDim), desat: 0.5 + 0.3 * kCut, dark: 0.4 + 0.4 * kCut }],
    };
    // gros plans des coupures : liseré d'encre réservé à la molécule suivie (voisines nettes cerclées d'encre sur la
    // moitié de l'image ; revue D5 passe 2)
    const noInk = i !== g.H && inkOff;
    c.group.traverse((o) => { if (o.isMesh) o.userData.noInk = noInk; });
    // molécule suivie, plan final : cystéines pontées teintées (soufre), ponts épaissis
    if (i === g.H) { const k = ramp(s, S.mature - 2.6, S.mature - 1.6); if (k > 0) { st.bridgeWidth = 1 + 0.7 * k; st.accent = k > 0.5 ? DISULFIDES.flatMap((x) => x.prepro) : []; } }
    c.update(st);
    c.group.userData.fade = i === g.H ? 1 : 1 - gone;
    if (i === g.H) b.cs = st;
  });
  // zinc et coordination
  const zk = s < S.budding ? zincIn(s) : 1, ck = s < S.budding ? coordIn(s) : 1;
  // plan final : la molécule suivie reste seule (zinc et His B10 des voisines effacés avec elles)
  g.zinc.forEach((z, k) => {
    _o.copy(z).addScaledVector(v3(0, Math.sign(z.y) || 1, 0), 4 * (1 - zk));
    // (les ions grandissent sur 0,6 s en arrivant : pas d'apparition d'une image à l'autre, revue C6 R-04)
    const kk = (1 - gone) * (s < S.budding ? zincGrow(s) : 1);
    mol.zinc.setMatrixAt(k, _m4.compose(_o, _q0, _sc.setScalar(zk > 0 && kk > 0.01 ? ZN_R * kk : 0)));
    const gk = zincGlowK(s);
    mol.zincGlow.setMatrixAt(k, _m4.compose(_o, _q0, _sc.setScalar(gk > 0.01 ? ZN_R * ZINC_GLOW.size * gk : 0)));
  });
  mol.zinc.instanceMatrix.needsUpdate = true;
  mol.zincGlow.instanceMatrix.needsUpdate = true;
  const hisP = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion();
  g.coord.forEach(([z, m], k) => {
    mol.chains[m].residuePosition(HIS_B10 - FIRST, undefined, hisP);
    const zp = g.zinc[z];
    d.subVectors(hisP, zp);
    const len = d.length();
    q.setFromUnitVectors(v3(0, 1, 0), d.normalize());
    const kk = 1 - gone;
    const r = ck > 0 && kk > 0.01 ? 0.035 * ck * kk : 0;
    mol.coord.setMatrixAt(k, _m4.compose(zp, q, r > 0 ? _sc.set(r, len, r) : _sc.set(0, 0, 0)));
  });
  mol.coord.instanceMatrix.needsUpdate = true;
  // éclat de la liaison coupée (molécule suivie)
  const fl = Math.max(flashK(s, S.pc13BC + CUT_AT), flashK(s, S.pc13CA + CUT_AT));
  mol.flash.visible = fl > 0.02;
  if (mol.flash.visible) {
    const at = s < S.pc13CA ? AFTER.bc : AFTER.ca, Hc = mol.chains[g.H];
    Hc.residuePosition(at - FIRST, b.cs, _o).add(Hc.residuePosition(at + 1 - FIRST, b.cs, _t)).multiplyScalar(0.5);
    mol.flash.position.copy(_o).add(Hc.group.position);
    mol.flash.scale.setScalar(AA_RADIUS * BEAD * (0.6 + 1.6 * fl));
    // (éclat plafonné : à pleine intensité il brûlait en tache blanche sur la perle de la jonction, revue C6 R-14)
    mol.flash.userData.fade = Math.min(FLASH_MAX, fl * 0.8);
  }
  // enzymes
  b.pcK = enzymePose(s, [{ arrive: S.pc13BC - 0.6, leave: S.pc13BC + CUT_AT + 0.9, pose: g.poses.pc13BC, cut: S.pc13BC + CUT_AT }, { arrive: S.pc13CA - 1.4, leave: S.pc13CA + CUT_AT + 0.9, pose: g.poses.pc13CA, cut: S.pc13CA + CUT_AT }], g, mol.pc13.group);
  b.cpeK = enzymePose(s, [{ arrive: S.cpeBC - 1.0, leave: S.cpeBC + TRIM_END + 0.4, pose: g.poses.cpeBC }, { arrive: S.cpeCA - 1.0, leave: S.cpeCA + TRIM_END + 0.4, pose: g.poses.cpeCA }], g, mol.cpe.group);
  if (s < S.pc13BC - 0.7) b.pcK = b.cpeK = 0;
  mol.pc13.group.visible = b.pcK > 0.01;
  mol.cpe.group.visible = b.cpeK > 0.01;
  mol.pc13.update({ time, motion: motion * 0.5 });
  mol.cpe.update({ time, motion: motion * 0.5 });
  poseLattice(s, g, mol.lattice);
}

/** Écart au site de coupure (molécule suivie seulement) : les deux bouts reculent, chacun de la moitié de l'écart. */
function gapMoves(s, mo) {
  if (mo.i !== b.g.H) return [];
  const out = [];
  for (const [at, cut] of [[AFTER.bc, S.pc13BC + CUT_AT], [AFTER.ca, S.pc13CA + CUT_AT]]) {
    const k = gapK(s, cut);
    if (k <= 0) continue;
    const F = mo.F, a = F[at - FIRST], c = F[at + 1 - FIRST];
    const dir = c.clone().sub(a).normalize().multiplyScalar(GAP * AA_RADIUS * BEAD * k);
    // recul amorti sur quatre résidus de chaque côté
    for (let j = 0; j < 4; j++) {
      const w = 1 - j / 4;
      out.push({ from: at - j, to: at - j, offset: dir.clone().multiplyScalar(-w).toArray(), amount: 1 });
      out.push({ from: at + 1 + j, to: at + 1 + j, offset: dir.clone().multiplyScalar(w).toArray(), amount: 1 });
    }
  }
  return out;
}
/** Chaque résidu libéré par la CPE s'écarte seul (à travers l'enzyme, puis au-delà), le C-terminal d'abord. */
function trimMoves(trims, i) {
  const out = [];
  trims.forEach((x, n) => {
    if (x.go <= 0) return;
    const P = n < 2 ? b.g.poses.cpeBC : b.g.poses.cpeCA;
    const side = P.out.clone().cross(v3(0, 1, 0)).normalize();
    const w = n % 2 === 0 ? 1 : -1;
    out.push({ from: x.pos, to: x.pos, offset: P.out.clone().multiplyScalar(2.2 * AA_RADIUS * BEAD * 2 * x.go).addScaledVector(side, 0.6 * w * AA_RADIUS * x.go).toArray(), amount: 1 });
  });
  // (les cinq autres molécules : mêmes résidus retirés en même temps, sans geste)
  return i === b.g.H ? out : [];
}

/** Vue (± 45° autour de V) où aucune perle ne cache les ponts d'une molécule (positions F, depuis FIRST). */
function bondsView(F, V) {
  const right = v3(0, 1, 0).cross(V.clone().negate()).normalize(), up = v3().crossVectors(V.clone().negate(), right).negate();
  const pairs = DISULFIDES.map((x) => [x.prepro[0] - FIRST, x.prepro[1] - FIRST]);
  const core = F.map((_, i) => i).filter((i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start);
  const pt = v3(), dd = v3();
  // perles devant un pont, et pont vu en bout (pénalité forte : il se lisait comme un moignon ; revue D5 passe 2)
  // (taille réelle des perles : chaîne A réduite, cystéines des ponts grossies ; le bâtonnet est dessiné un
  // rayon de cystéine plus près (protein.js) : seule une perle plus en avant le cache)
  const cys = new Set(pairs.flat());
  const rOf = (r) => AA_RADIUS * BEAD * (r + FIRST >= ACH.start ? A_CHAIN_BEAD : 1) * (cys.has(r) ? 1.45 : 1);
  const occOf = (dv, [i, j]) => {
    let occ = 0;
    const lead = 1.2 * Math.min(rOf(i), rOf(j));
    // (points du bâtonnet entre les deux perles : aux extrémités, les voisines de chaîne des cystéines comptaient
    // dans presque toutes les vues et masquaient le reste du score)
    for (const u of [0.3, 0.5, 0.7]) {
      pt.copy(F[i]).lerp(F[j], u);
      for (const r of core) {
        if (r === i || r === j) continue;
        dd.subVectors(F[r], pt);
        const z = dd.dot(dv);
        if (z > lead - rOf(r) && dd.addScaledVector(dv, -z).length() < rOf(r) + 0.3 * rOf(i)) occ += 1;
      }
    }
    return occ + 12 * Math.abs(F[j].clone().sub(F[i]).normalize().dot(dv)) ** 2;
  };
  let best = V.clone(), bs = Infinity;
  // (recherche élargie : à ± 45°, A6–A11 restait derrière les perles de la chaîne B ; revue D5 passe 2)
  for (let ya = -75; ya <= 75; ya += 5) for (let pa = -50; pa <= 50; pa += 5) {
    const dv = V.clone().applyAxisAngle(up, THREE.MathUtils.degToRad(ya)).applyAxisAngle(right, THREE.MathUtils.degToRad(pa));
    // (le pont le plus caché compte triple : aucun ne reste derrière les perles)
    const each = pairs.map((pr) => occOf(dv, pr));
    const occ = 0.02 * (Math.abs(ya) + Math.abs(pa)) / 10 + each.reduce((a, b) => a + b, 0) + 2 * Math.max(...each);
    if (occ < bs) { bs = occ; best = dv; }
  }
  // pont le moins caché : ancre de l'étiquette « 3 ponts disulfure »
  const shown = DISULFIDES[pairs.map((pr, k) => [occOf(best, pr), k]).sort((a, b) => a[0] - b[0])[0][1]];
  return { view: best, shown };
}

function molGeometry(narrow) {
  const g = molLayout(narrow);
  g.narrow = narrow;
  // distance d'approche des dimères : plus courte en portrait (le brouillard borne le recul de la caméra)
  for (const mo of g.mons) mo.approach = narrow ? 2.4 : 5;
  // milieu de la boucle C de la molécule suivie (repère local)
  const loopPts = g.mons[g.H].F.filter((_, i) => i + FIRST >= CPEP.start && i + FIRST <= CPEP.end);
  const loopMid = loopPts.reduce((a, p) => a.add(p), v3(0, 0, 0)).multiplyScalar(1 / loopPts.length);
  g.poses = {
    pc13BC: g.sitePose('pc13', AFTER.bc, SITE.pc13, ENZ.scale, loopMid),
    pc13CA: g.sitePose('pc13', AFTER.ca, SITE.pc13, ENZ.scale, loopMid),
    cpeBC: g.sitePose('cpe', CUT.trimBC.removes.to, SITE.cpe, ENZ.scale),
    cpeCA: g.sitePose('cpe', CUT.trimCA.removes.to, SITE.cpe, ENZ.scale),
  };
  const hp = g.mons[g.H].F.filter((_, i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start);
  g.hCenter = hp.reduce((a, p) => a.add(p), v3(0, 0, 0)).multiplyScalar(1 / hp.length);
  // plan final : la vue la plus proche de V où aucune perle de la molécule suivie ne cache ses trois ponts
  ({ view: g.matureView, shown: g.matureBond } = bondsView(g.mons[g.H].F, g.V));
  // hexamère d'insuline : vue le long de l'axe d'ordre 3 (un Zn²⁺ et ses trois His B10 au centre)
  const top = g.zinc[0].y > g.zinc[1].y ? 0 : 1;
  g.topZinc = top;
  g.axisView = v3(0.12, Math.sign(g.zinc[top].y) || 1, 0.32).normalize();
  // His B10 liée au Zn²⁺ du haut, la plus tournée vers la caméra (étiquette)
  g.hisMon = g.coord.filter(([z]) => z === top).map(([, m]) => m)
    .sort((a, c) => g.mons[c].F[g.idx(HIS_B10)].dot(g.axisView) - g.mons[a].F[g.idx(HIS_B10)].dot(g.axisView))[0] ?? g.H;
  // perle du cœur (chaînes A et B) la plus basse de l'hexamère : ancre de l'étiquette « Hexamère de proinsuline »
  g.lowBead = g.mons.flatMap((mo) => mo.F.map((p, i) => [mo.i, i, p.y]).filter(([, i]) => i + FIRST <= BCH.end || i + FIRST >= ACH.start)).sort((a, c) => a[2] - c[2])[0];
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
  vesicle: [0.0, 6.4], golgi: [S.transport + VES_WIDEN + 2.0, S.golgi + 0.9], cis: [S.transport + VES_WIDEN + 1.4, S.golgi + 0.6],
  proinsulin: [S.golgi - 0.2, S.hexamer - 0.3], tgn: [S.golgi + 3.0, S.hexamer - 0.2],
  dimer: [S.hexamer + 0.4, S.hexamer + 3.8], zinc: [S.hexamer + 6.0, S.hexamer + 9.6], proHexamer: [S.hexamer + 7.2, S.budding - 0.3],
  tgnB: [S.budding + 0.3, S.budding + 4.0], immatureGranule: [S.budding + 1.0, S.pc13BC - 0.3], clathrin: [S.budding + 0.3, S.acidify + 4.5],
  ph: [S.acidify + 1.6, S.pc13BC - 0.3],
  // (coupures : mention tenue ≥ 4 s, jusqu'au début du passage de la CPE ; avant 2,9 s, revue D5 passe 3 ; elle
  // cède la place au doublet retiré, même ancre)
  pc13a: [S.pc13BC + 0.2, S.pc13BC + CUT_AT + 2.6], cutBC: [S.pc13BC + CUT_AT, S.cpeBC + 0.9],
  cpea: [S.cpeBC - 0.2, S.cpeBC + TRIM_END + 1.6], rr: [S.cpeBC + 0.6, S.cpeBC + TRIM_END + 0.3],
  pc13b: [S.pc13CA - 0.2, S.pc13CA + CUT_AT + 2.6], cutCA: [S.pc13CA + CUT_AT, S.cpeCA + 0.9],
  cpeb: [S.cpeCA - 0.2, S.cpeCA + TRIM_END + 1.6], kr: [S.cpeCA + 0.6, S.cpeCA + TRIM_END + 0.3],
  cPeptide: [S.release + 1.2, S.insulinHexamer - 0.3], insulin: [S.release + 2.0, S.insulinHexamer - 0.3],
  insHexamer: [S.insulinHexamer + 0.3, S.core - 0.1], zincN: [S.insulinHexamer + 1.0, S.core - 0.3], his: [S.insulinHexamer + 1.6, S.core - 0.3],
  core: [S.core - 0.3, S.mature - 2.0], // (fermée avant que le cœur passe au gris du plan final)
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
  // points (monde) du sujet, pour sortir les pastilles de sa boîte écran : la molécule suivie (A et B),
  // l'hexamère (une perle sur trois, chaînes A et B)
  const Hm = g.mons[g.H];
  const toW = (mo, list) => list.map((i) => mol.chains[mo.i].group.localToWorld(mo.F[i].clone()));
  const insClear = () => toW(Hm, Hm.F.map((_, i) => i).filter((i) => i + FIRST <= BCH.end || i + FIRST >= ACH.start));
  // jonction de la molécule suivie (± 6 résidus, positions courantes) et l'enzyme qui s'y pose (centre et bords)
  // (points de l'enzyme glissés depuis le centre de la jonction selon sa présence : boîte continue, pas de saut)
  const jClear = (J, f) => {
    const pts = Array.from({ length: 13 }, (_, k) => J.end - 6 + k).map((p) => res(p, new THREE.Vector3()));
    const k = f.group.visible ? clamp01(f === mol.pc13 ? b.pcK : b.cpeK) : 0;
    if (k > 0) {
      const c = pts.reduce((m, p) => m.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
      for (const q of [[0, 0, 0], [1.2, 0.6, 0], [-1.2, 0.6, 0], [0, -0.6, 0]]) pts.push(c.clone().lerp(f.group.localToWorld(v3(...q)), k));
    }
    return pts;
  };
  // molécule suivie entière (positions courantes, boucle du peptide C comprise ; jonction et enzyme posée y sont) :
  // les repères des coupures sortent de cette boîte (D4 : « Arg31–Arg32 », « Lys64–Arg65 » étaient posés sur les
  // perles) ; l'enzyme qui s'en va n'y entre pas (la boîte la suivait : saut de pastille de 40 px)
  const cutClear = () => Hm.F.map((_, i) => res(i + FIRST, new THREE.Vector3()));
  const cutSide = 'bottom';
  // les six molécules entières (une perle sur deux, boucles des peptides C comprises)
  const allClear = () => g.mons.flatMap((mo) => toW(mo, mo.F.map((_, i) => i).filter((i) => i % 2 === 0)));
  const hexClear = () => g.mons.flatMap((mo) => toW(mo, mo.F.map((_, i) => i).filter((i) => i % 3 === 0 && (i + FIRST <= BCH.end || i + FIRST >= ACH.start))));
  // perle de la chaîne B la plus éloignée de l'axe (bord de l'hexamère), côté caméra
  const edgeRes = (out) => {
    let best = null, bd = -Infinity;
    for (let p = BCH.start; p <= BCH.end; p++) { const q = Hm.F[p - FIRST]; const d = Math.hypot(q.x, q.z) + 0.3 * q.dot(g.axisView); if (d > bd) { bd = d; best = p; } }
    return res(best, out);
  };
  const spec = {
    // (pastille hors de la vésicule : sous elle, D4)
    vesicle: () => ov.vesicle.visible && { p: W(vesiclePos(s).add(v3(-0.45, -0.55, 0.4).multiplyScalar(ov.vesicle.scale.x)), _a), text: L_('vesicle'), o: { dx: dx(-90), dy: 50, expect: 'golgiMembrane', clear: [-1, 1].flatMap((k) => [W(vesiclePos(s).add(v3(k * ov.vesicle.scale.x, 0, 0)), new THREE.Vector3()), W(vesiclePos(s).add(v3(0, k * ov.vesicle.scale.x, 0)), new THREE.Vector3())]), side: 'bottom' } },
    // (deuxième citerne et face cis, côté vésicule : dans l'image du plan élargi sur la face cis comme du plan du Golgi, D4)
    golgi: () => ({ p: W(v3(-4.5, ov.golgi.anchors.cis.y + 0.27 * GOLGI_DRAW_RADIUS - GOLGI_BEND * (4.5 * 4.5 + 9), 3), _a), text: L_('golgi'), o: { dx: dx(-60), dy: -60, expect: 'golgiMembrane' } }),
    cis: () => ({ p: W(v3(-3, ov.golgi.anchors.cis.y, 3), _a), text: L_('cis'), o: { kind: 'tag', dx: dx(90), dy: 40, expect: 'golgiMembrane' } }),
    proinsulin: () => ({ p: ov.halo.visible ? ov.halo.getWorldPosition(_a) : W(cargoPoint(s, 3, ov.golgi, _b), _a), text: L_('proinsulin'), o: { dx: dx(-100), dy: -50, expect: 'chainB|cPeptide|golgiMembrane' } }),
    tgn: () => ({ p: W(v3(5.5, ov.golgi.anchors.trans.y, 1), _a), text: L_('tgn'), o: { dx: dx(100), dy: narrow ? 50 : -50, expect: 'golgiMembrane|chainB' } }),
    tgnB: () => ({ p: W(v3(-2.5, ov.golgi.anchors.trans.y - 0.2, 1.5), _a), text: L_('tgn'), o: { dx: dx(-100), dy: -50, expect: 'golgiMembrane' } }),
    // dimère qui arrive le dernier (encore à l'écart) : point de contact de ses deux monomères (brins B24–B26)
    // (pastille bien au-dessus du dimère, boucles comprises : elle touchait la boucle de son peptide C, D4)
    dimer: () => ({ p: mol.chains[4].group.localToWorld(_a.copy(g.mons[4].F[g.idx(BCH.start + 23)])).add(mol.chains[5].group.localToWorld(_b.copy(g.mons[5].F[g.idx(BCH.start + 23)]))).multiplyScalar(0.5), text: L_('dimer'), o: { dx: dx(60), dy: -140, expect: 'chainB|chainA|cPeptide', clear: [4, 5].flatMap((i) => toW(g.mons[i], g.mons[i].F.map((_, k) => k).filter((k) => k % 2 === 0))), side: 'top' } }),
    // (« 2 Zn²⁺ » : les deux lueurs sur l'axe ; revue D5 passe 2)
    zinc: () => ({ p: _a.copy(g.zinc[g.topZinc]).addScaledVector(v3(0, 1, 0), 4 * (1 - zincIn(s))), text: L_('zincN', { n: String(ZN) }), o: { dx: dx(90), dy: -60, expect: 'zinc' } }),
    // (ancre sur la perle la plus basse du cœur ; pastille sous l'hexamère entier, boucles des peptides C comprises :
    // posée sur une boucle, son trait traversait tout l'hexamère, D4)
    proHexamer: () => ({ p: mol.chains[g.lowBead[0]].group.localToWorld(_a.copy(g.mons[g.lowBead[0]].F[g.lowBead[1]])), text: L_('proHexamer'), o: { dx: dx(-60), dy: 60, expect: 'chainB|chainA', clear: allClear(), side: 'bottom' } }),
    // (en bas à droite du granule : hors des citernes, revue C6 C10-06)
    immatureGranule: () => ({ p: W(budPos(s).add(v3(GRANULE_R * budScale(s) * 0.7, -GRANULE_R * budScale(s) * 0.5, GRANULE_R * 0.5)), _a), text: L_('immatureGranule'), o: { dx: dx(100), dy: 60, expect: 'granuleMembrane|chainB|cPeptide' } }),
    clathrin: () => ({ p: W(budPos(s).add(v3(0, GRANULE_R * budScale(s), 0)), _a), text: L_('clathrin'), o: { dx: dx(90), dy: -50, expect: 'clathrin|granuleMembrane' } }),
    ph: () => ({ p: W(budPos(s).add(v3(GRANULE_R * 0.6, -GRANULE_R * 0.3, GRANULE_R * 0.5)), _a), text: L_('ph', { a: ctx.formatNumber(PH[0]), b: ctx.formatNumber(PH[1]) }), o: { kind: 'tag', dx: dx(90), dy: 40, expect: 'granuleMembrane|chainB|cPeptide|granuleCore' } }),
    pc13a: () => mol.pc13.group.visible && { p: mol.pc13.group.localToWorld(_a.set(0, 0, 0)), text: L_('pc13'), o: { dx: dx(100), dy: -40, expect: 'pc13', clear: jClear(BC, mol.pc13) } },
    pc13b: () => mol.pc13.group.visible && { p: mol.pc13.group.localToWorld(_a.set(0, 0, 0)), text: L_('pc13'), o: { dx: dx(100), dy: -40, expect: 'pc13', clear: jClear(CA, mol.pc13) } },
    cpea: () => mol.cpe.group.visible && { p: mol.cpe.group.localToWorld(_a.set(0, 0, 0)), text: L_('cpe'), o: { dx: dx(100), dy: -40, expect: 'cpe', clear: jClear(BC, mol.cpe) } },
    cpeb: () => mol.cpe.group.visible && { p: mol.cpe.group.localToWorld(_a.set(0, 0, 0)), text: L_('cpe'), o: { dx: dx(100), dy: -40, expect: 'cpe', clear: jClear(CA, mol.cpe) } },
    cutBC: () => ({ p: res(AFTER.bc, _a), text: L_('cut', { n: String(CUT.bc.after.pro) }), o: { kind: 'tag', dx: dx(-90), dy: 50, expect: 'chainB|dibasic|cPeptide', clear: cutClear(), side: cutSide } }),
    cutCA: () => ({ p: res(AFTER.ca, _a), text: L_('cut', { n: String(CUT.ca.after.pro) }), o: { kind: 'tag', dx: dx(-90), dy: 50, expect: 'chainA|dibasic|cPeptide', clear: cutClear(), side: cutSide } }),
    rr: () => ({ p: res(BC.start, _a), text: L_('rr', { a: String(pro(BC.start)), b: String(pro(BC.end)) }), o: { kind: 'tag', dx: dx(-90), dy: 50, color: pal.dibasic, expect: 'dibasic|chainB', clear: cutClear(), side: cutSide } }),
    kr: () => ({ p: res(CA.start, _a), text: L_('kr', { a: String(pro(CA.start)), b: String(pro(CA.end)) }), o: { kind: 'tag', dx: dx(-90), dy: 50, color: pal.dibasic, expect: 'dibasic|cPeptide', clear: cutClear(), side: cutSide } }),
    // (écran étroit : le milieu de la boucle sort à gauche du cadre ; ancre au bout C du peptide, resté dans l'image)
    cPeptide: () => ({ p: res(narrow ? CPEP.end : CPEP.start + 15, _a), text: L_('cPeptide'), o: { dx: dx(100), dy: -50, expect: 'cPeptide' } }),
    insulin: () => ({ p: res(BCH.start + 15, _a), text: L_('insulin'), o: { dx: dx(-100), dy: 50, expect: 'chainB|chainA', clear: hexClear() } }),
    insHexamer: () => ({ p: edgeRes(_a), text: L_('insHexamer', { n: String(CHAINS) }), o: { dx: dx(-100), dy: -50, expect: 'chainB|chainA', clear: hexClear(), side: 'bottom' } }),
    zincN: () => ({ p: _a.copy(g.zinc[g.topZinc]), text: L_('zincN', { n: String(ZN) }), o: { dx: dx(-110), dy: -70, expect: 'zinc', clear: hexClear(), side: narrow ? 'bottom' : 'top' } }),
    // (écran étroit : deux étiquettes au plus sur l'hexamère ; His B10 reste dans « Dans la scène » et le texte)
    his: () => !narrow && ({ p: mol.chains[g.hisMon].residuePosition(HIS_B10 - FIRST, undefined, _a), text: L_('his'), o: { kind: 'tag', dx: dx(110), dy: 60, expect: 'chainB|zinc', clear: hexClear(), side: 'right' } }),
    core: () => mol.lattice.sites.length && { p: _a.copy(mol.lattice.sites[2]).add(g.mons[0].F[g.idx(BCH.start + 10)]), text: L_('core'), o: { dx: dx(100), dy: -50, expect: 'chainA|chainB|zinc' } },
    chainA: () => ({ p: res(ACH.start + 12, _a), text: L_('chainA', { n: String(lenOf(ACH)) }), o: { dx: dx(140), dy: narrow ? 110 : 100, expect: 'chainA', clear: insClear(), side: narrow ? 'bottom' : 'right' } }),
    chainB: () => ({ p: res(BCH.start + 25, _a), text: L_('chainB', { n: String(lenOf(BCH)) }), o: { dx: narrow ? 60 : dx(-140), dy: narrow ? -110 : -70, expect: 'chainB', clear: insClear(), side: narrow ? 'top' : 'left' } }),
    bonds: () => { const bd = g.matureBond; return { p: _a.copy(res(bd.prepro[0], _a)).add(res(bd.prepro[1], _b)).multiplyScalar(0.5), text: L_('bonds', { n: String(DISULFIDES.length) }), o: { dx: narrow ? -60 : dx(140), dy: narrow ? -150 : -140, expect: 'disulfide|disulfideHalo|chainA|chainB|aaCysteine', clear: insClear(), ...(!narrow && { side: 'bottom' }) } }; },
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
  // un résidu retiré à la fois (dès qu'il s'est écarté de moitié) ; la ligne devient l'intermédiaire des-31,32 dès
  // que la CPE a retiré Arg31-Arg32, puis « insuline + peptide C-Lys-Arg » dès la coupure C/A, « insuline +
  // peptide C » quand la CPE a retiré Lys64-Arg65
  const gone = new Set(trimDepartures(s).filter((x) => x.go >= 0.5).map((x) => x.pos));
  const desBC = gone.has(BC.start) && gone.has(BC.end), desCA = gone.has(CA.start) && gone.has(CA.end);
  const cutDone = cutsAt(s).includes(J.end);
  const roleOf = (p) => REGION_ROLE[REGIONS.find((r) => p >= r.prepro.start && p <= r.prepro.end).id];
  const letters = cols.map((p) => (gone.has(p) ? ' ' : seq[p - 1]));
  const colors = cols.map((p) => pal[roleOf(p)]);
  const name = (k) => tr(`chapters.finalMaturation.seq.${k}`);
  ctx.overlay.sequence({
    rows: [{ label: name(which === 'bc' ? (desBC ? 'intermediate' : 'row') : cutDone ? (desCA ? 'split' : 'splitKR') : 'intermediate'), five: 'N', three: 'C', color: pal.chainB, plain: true, letters, colors }],
    cursor: H, cursorSpan: 2, mark: -1,
    ...(cutDone && { split: { col: H + 2, left: name(which === 'bc' ? 'chainB' : 'cPeptide'), right: name(which === 'bc' ? 'cPeptide' : 'chainA') } }),
  });
}

// ── Chapitre ──────────────────────────────────────────────────────────────────────────────────────────────────
// (premier rôle : rôle principal, présent dès la première image de l'étape ; les perles de la proinsuline ont le
// rôle chainB, couleur par instance ; vue d'ensemble : la proinsuline des vésicules et du granule, rôle chainB)
const SUBJECT = {
  // (vue moléculaire : chainB = la molécule suivie, chainBOther = ses cinq voisines, tagNeighbours)
  transport: ['chainB'], golgi: ['chainB'], hexamer: ['chainB', 'chainBOther', 'zinc'], budding: ['chainB'], acidify: ['chainB'],
  pc13BC: ['chainB', 'pc13'], cpeBC: ['chainB', 'cpe'], pc13CA: ['chainB', 'pc13'], cpeCA: ['chainB', 'cpe'],
  release: ['chainB', 'chainBOther'], insulinHexamer: ['chainB', 'chainBOther', 'zinc'], core: ['chainB', 'chainBOther', 'chainBCore'], mature: ['chainB', 'disulfide'],
};
const BEAT_PARAMS = {
  hexamer: { zn: String(ZN) },
  acidify: { min: fact('granuleAcidificationTime').value, ph0: PH[0], ph1: PH[1] },
  pc13BC: { arg: String(CUT.bc.after.pro), argPre: String(CUT.bc.after.prepro) },
  cpeBC: { a: String(pro(BC.start)), b: String(pro(BC.end)), aPre: String(BC.start), bPre: String(BC.end) },
  pc13CA: { arg: String(CUT.ca.after.pro), argPre: String(CUT.ca.after.prepro) },
  cpeCA: { a: String(pro(CA.start)), b: String(pro(CA.end)), aPre: String(CA.start), bPre: String(CA.end) },
  release: { c: String(lenOf(CPEP)), a: String(lenOf(ACH)), b: String(lenOf(BCH)), inter: String(BONDS.inter), n: String(BONDS.n) },
  insulinHexamer: { chains: String(CHAINS), zn: String(ZN), his: String(STRUCTURE.hexamer.hisB10PerZinc) },
  mature: { a: String(lenOf(ACH)), b: String(lenOf(BCH)), inter: String(BONDS.inter), n: String(BONDS.n), days: fact('storedInsulinHalfLife').value },
};

export const MATURATION_STEPS_C10 = S;
export { cutsAt, trimBC, trimCA, trimDepartures, modeAt, AFTER as CUT_AFTER, ELLIPSES as MATURATION_ELLIPSES };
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
    const decorOv = pre?.decorOv ?? style.createDecor({ seed: 2001, center: [0, 0, 0], crowd: 40, views: L.views.slice(0, L.segs[0].length), foreground: 0, avoid: ovAvoid(L.segs) });
    const decorMol = pre?.decorMol ?? style.createDecor({ seed: 2002, center: [0, 0, 0], crowd: 50, views: L.views.slice(L.segs[0].length), foreground: 0, avoid: [{ center: [0, 0, 0], radius: 9 }] });
    pre = null;
    group.add(ov.group, mol.group, decorOv.group, decorMol.group);
    for (const [o, k] of ov.golgi.pickables) ctx.picking.register(o, k);
    for (const [o, k] of ov.granule.pickables) {
      if (k === 'molecules.items.proinsulin') o.userData.legendRole = ['chainB', 'cPeptide'];
      ctx.picking.register(o, k);
    }
    ctx.picking.register(ov.vesicle, 'molecules.items.golgi');
    ctx.picking.register(ov.cargo, 'molecules.items.proinsulin');
    ctx.picking.register(ov.cargoC, 'molecules.items.proinsulin');
    for (const c of mol.chains) for (const [o, k] of c.pickables) ctx.picking.register(o, k === 'molecules.items.disulfide' ? () => (bondsShown ? k : null) : k);
    // (plan final : le zinc visible est celui du cœur, gris ; celui de l'hexamère suivi est effacé : plus de
    // pastille bleue « Ion zinc » dans « Dans la scène »)
    const zincKey = () => (mol.lattice.dim > 0.5 ? null : 'molecules.items.zinc');
    ctx.picking.register(mol.zinc, zincKey);
    ctx.picking.register(mol.coord, 'molecules.items.hisB10');
    for (const [o, k] of mol.pc13.pickables) ctx.picking.register(o, k);
    for (const [o, k] of mol.cpe.pickables) ctx.picking.register(o, k);
    // (plan final : les hexamères du cœur, gris sombre, ne figurent plus dans « Dans la scène » avec la pastille
    // orange et verte)
    const hexKey = () => (mol.lattice.dim > 0.5 ? null : 'molecules.items.insulinHexamer');
    ctx.picking.register(mol.lattice.mA, hexKey);
    ctx.picking.register(mol.lattice.mB, hexKey);
    ctx.picking.register(mol.lattice.mZ, zincKey);
    b = { group, ov, mol, decorOv, decorMol, g: L.g, segs: L.segs, fixed: [], cs: null, pcK: 0, cpeK: 0 };
    narrowLook(ov, narrowOf(ctx));
    tagNeighbours(mol, L.g);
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
      pre.decorOv = ctx.style.createDecor({ seed: 2001, center: [0, 0, 0], crowd: 40, views: L.views.slice(0, L.segs[0].length), foreground: 0, avoid: ovAvoid(L.segs) });
      pre.decorMol = ctx.style.createDecor({ seed: 2002, center: [0, 0, 0], crowd: 50, views: L.views.slice(L.segs[0].length), foreground: 0, avoid: [{ center: [0, 0, 0], radius: 9 }] });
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
    narrowLook(b.ov, narrowOf(ctx));
    tagNeighbours(b.mol, L.g);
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
      // (hexamère libéré : direction et distance de son propre plan, pas du recul vers le cœur dense qui le suit)
      const key = keyAt(b.segs, hexBeat(s0) ? s0 + 3 : Math.min(DURATION, s1 - 0.2));
      const fit = (a0, a1) => fitBeatShots(ctx, {
        owners, s0: a0, s1: a1, key: { dir: key.dir, dist: key.dist },
        maxDist: fogSafeDist(ctx, mode === 'ov' ? 'golgi' : 'granule', 60), depth: 3,
        // plan final : la seule molécule suivie (ses voisines, grisées, débordent)
        // coupures : plans fixes serrés sur la jonction (champ net réduit d'autant, plus bas)
        radius: mode === 'ov' ? 9 : s0 >= S.mature ? 2.2 : cutBeat(s0) ? (narrowOf(ctx) ? 5 : 3.8) : hexBeat(s0) ? REDUCED_HEX.radius : 5,
        pose: (x) => { pose(x, ctx); return focusPoint(x, new THREE.Vector3()); },
        // enzymes : tout leur trajet (arrivée, départ) reste dans le plan fixe
        // granule qui bourgeonne : tout le granule reste dans le plan fixe
        extra: mode === 'ov' ? (x) => (x < S.budding ? [] : [-1, 1].flatMap((sx) => [-1, 1].map((sy) => budPos(x).add(v3(sx * GRANULE_R * 1.1, sy * GRANULE_R * 1.1, 0)).multiplyScalar(OV_K))))
          : () => [[b.mol.pc13, b.pcK], [b.mol.cpe, b.cpeK]].filter(([, k]) => k > 0.05).map(([f]) => f)
          .flatMap((f) => [-1, 1].map((k) => f.group.localToWorld(v3(k * 1.2, k * 0.8, 0)))),
      });
      // hexamère libéré : coupe interne une fois les peptides C partis (cGone) ; second plan fixe serré sur
      // l'hexamère seul (il n'occupait que 0,30 de la zone libre, revue C6)
      const split = S.insulinHexamer + 1.5;
      b.fixed[bi] ??= hexBeat(s0) ? [...fit(s0 + 0.1, split), ...fit(split, s1 - 0.1).map((p, k) => (k ? p : { ...p, from: split }))]
        : fit(s0 + 0.1, s1 - 0.1);
    }
    pose(s, ctx);
    // fondu propre des enzymes (arrivée, départ) : survit au fondu de présence que le raccord réapplique à l'entrée
    // du chapitre (sinon, après un saut depuis un autre chapitre, l'enzyme qui part était pleine : seekCheck
    // 477,5 et 490,5 s, D4)
    b.mol.pc13.group.userData.fade = b.pcK;
    b.mol.cpe.group.userData.fade = b.cpeK;
    ctx.style.setPresence(b.mol.pc13.group, frame.presence);
    ctx.style.setPresence(b.mol.cpe.group, frame.presence);
    for (const c of b.mol.chains) ctx.style.setPresence(c.group, frame.presence);
    // Golgi et cargaison voilés au détachement du granule : fondu propre appliqué à chaque image (le raccord ne
    // le réapplique que quand la présence change : en lecture, le Golgi ne s'effaçait pas ; seekCheck 455–462 s)
    for (const o of [b.ov.golgi.group, b.ov.cargo, b.ov.cargoC]) ctx.style.setPresence(o, frame.presence);
    // lumière ambrée et brouillard du granule : les perles sortaient plus sombres que leur hex (clarté −0,02 à
    // −0,04 ; revue C6 J-06) ; gain de couleur des chaînes, mesuré à la pipette par instance (debug.swatchLit)
    const gain = CHAIN_GAIN[narrowOf(ctx) ? 1 : 0];
    if (b.gainSet !== gain) {
      b.gainSet = gain;
      // (ponts disulfure exclus : leur éclat est réglé par la molécule, bridgeGlow)
      for (const c of b.mol.chains) c.group.traverse((o) => { if (o.isInstancedMesh && o.material?.uniforms?.uGain && !o.material.userData.role?.startsWith('disulfide')) o.material.uniforms.uGain.value = gain; });
    }
    // zinc atténué pendant les coupures et au plan final : fondu propre (survit au fondu de présence du raccord)
    b.mol.zinc.userData.fade = b.mol.coord.userData.fade = 1 - 0.45 * clamp01(zincDim(s));
    // pendant les coupures, le zinc (bleu clair, le plus lumineux de l'image) passe sous la clarté des acteurs
    // (revue C6 R-05) : couleur assombrie, en fondu avec zincDim
    const zg = 1 - ZINC_CUT_DARK * clamp01(zincDim(s)) * (1 - othersGone(s));
    for (const m of [b.mol.zinc, b.mol.coord]) if (m.material.uniforms?.uGain) m.material.uniforms.uGain.value = zg;
    ctx.style.setPresence(b.mol.zinc, frame.presence);
    ctx.style.setPresence(b.mol.zincGlow, frame.presence);
    ctx.style.setPresence(b.mol.coord, frame.presence);
    ctx.style.setPresence(b.mol.flash, frame.presence);
    ctx.style.setPresence(b.ov.halo, frame.presence);
    b.mol.lattice.mZ.userData.fade = 1 - 0.75 * ramp(s, CORE_DIM[0], CORE_DIM[1]);
    // (voile du décor : chaînes du cœur dense en partie transparentes au plan final)
    b.mol.lattice.mA.userData.fade = b.mol.lattice.mB.userData.fade = 1 - (1 - CORE_VEIL) * ramp(s, CORE_DIM[0], CORE_DIM[1]);
    // cœur passé au décor : sans liseré d'encre (perles floues cerclées d'encre, revue D5 passe 2)
    for (const m of [b.mol.lattice.mA, b.mol.lattice.mB, b.mol.lattice.mZ]) m.userData.noInk = ramp(s, CORE_DIM[0], CORE_DIM[1]) > 0.5;
    for (const m of [b.mol.lattice.mA, b.mol.lattice.mB, b.mol.lattice.mZ]) ctx.style.setPresence(m, frame.presence);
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
    // vue d'ensemble : une fois le granule formé, champ net resserré sur lui ; le Golgi, derrière, passe au flou
    // (revue C6 C10-06)
    const range = modeAt(s) === 'ov' ? 5 - (5 - GRANULE_FOCUS) * ramp(s, S.budding + 1.5, S.budding + 3.5) - VES_RANGE_CUT * (1 - ramp(s, VES_WIDEN, VES_WIDEN + 2.2)) : ctx.reducedMotion && cutBeat(s) ? REDUCED_CUT_RANGE : ctx.reducedMotion && hexBeat(s) ? REDUCED_HEX.range : 3 - (3 - CUT_RANGE) * cutK(s) - 2.0 * ramp(s, CORE_DIM[0], CORE_DIM[1] + 0.2);
    ctx.camera.setFocus(focusPoint(s, _fp), { range });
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
    b.mol.beadGeo.dispose(); b.mol.rodGeo.dispose(); b.mol.latticeGeo.dispose(); b.mol.flash.material.dispose();
    for (const m of [b.mol.zinc, b.mol.coord, b.mol.zincGlow]) m.material.dispose();
    b.ov.halo.material.dispose(); b.ov.haloGeo.dispose();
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

