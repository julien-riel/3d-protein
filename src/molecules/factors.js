/**
 * Facteurs et enzymes : formes simples, distinguables par la SILHOUETTE (pas seulement la couleur).
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createFactor(style, kind, { seed, emphasis, dense, seeThrough }) → {   // dense : corps opaque (lu au travers d'une coque, ex. la 60S) ;
 *                                                               // seeThrough : coque dont le contenu reste visible (style)
 *     group, mesh, kind, update(state), anchors (repère local : { nom: Vector3 }), anchor(nom, state?, out),
 *     pickKey, pickables, dispose()
 *   }
 *   state = { time, motion, visible = 1 (apparition 0..1, échelle) }
 *   FACTOR_KINDS : liste des types ; FACTOR_INFO[kind] = { role (rôle logique), pickKey, anchors }
 *
 * Types (formes stylisées ; le dossier ne donne pas leurs tailles, SCALE_CHEATS « factorsStylized ») :
 *   capComplex         eIF4F sur la coiffe : eIF4E en « mitaine » autour d'une perle de coiffe (ancre capSite),
 *                      long bâton eIF4G, haltère eIF4A
 *   initiationFactors  eIF3 et facteurs associés, regroupés (CONCEPTION §7.1 n° 8) : main à cinq doigts (eIF3),
 *                      haltère d'eIF2 et petites perles (eIF1, eIF1A) dessous
 *   eef1a              trois domaines du côté extérieur du L ; sillon le long du bras accepteur et de la tige T
 *                      (ancre trnaGrip à l'origine ; TRNA_ARM donne l'axe du bras dans le repère de l'ARNt)
 *   erf1               domaines N, M, C disposés en L dans le gabarit d'un ARNt : N en bas (codon stop, origine),
 *                      M jusqu'au PTC (ancre ggq), C au coude (ancre erf3Site) ; protéine bosselée, pas un tube lisse
 *   srp                bâtonnet courbe, moulé sur la 60S : SRP54 (ancre mDomain = origine, domaine NG : ancre ng) —
 *                      ARN 7SL — domaine Alu (ancre alu) ; repère parallèle à celui du ribosome (pose liée : translation seule)
 *   sec61              tonneau d'hélices dans la membrane (membrane : y ∈ [−0,45 ; 0,45], cytosol +y),
 *                      canal central (ancres cytosolicMouth, lumenalMouth), porte latérale (lateralGate) ;
 *   sec61Core          le même sans les deux hélices de la porte (sec61Rod(k), k de SEC61_GATE_RODS) : la scène les
 *                      pose à part pour ouvrir la porte
 *   signalPeptidase    hélices transmembranaires + tête catalytique côté lumière (ancre activeSite)
 *   pdi                U continu à quatre domaines a-b-b′-a′ (ancres activeSiteA, activeSiteA2, cleft)
 *   pc13               allongée : domaine catalytique avec sillon, col, domaine P en tonneau dans l'axe (ancre activeSite)
 *   cpe                compacte : corps globulaire à crevasse (ancre activeSite), sandwich β dessous, hélice d'ancrage à plat
 *   eef2               eEF2 : cinq domaines, domaine IV en doigt qui entre au site A (ancre aSite = pointe)
 *   erf3               eRF3 : GTPase de la famille d'eEF1A, queue N-terminale souple (ancre erf1Site)
 *   spliceosome        splicéosome en un seul complexe lobé, cavité catalytique (ancre activeSite)
 *   nxf1               NXF1–NXT1, récepteur d'export de l'ARNm (ancres rnaGrip, fgSite)
 *   srpReceptor        récepteur de la SRP : SRβ dans la membrane (y ∈ ±0,45), SRα et son domaine NG (ancre ngDomain)
 *   synthetase         aminoacyl-ARNt synthétase générique : pince en C le long de l'ARNt (ancres
 *                      trnaAnticodon, trnaCca, atpSite ; même repère que l'ARNt, voir trna.js)
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { SIZES, nm } from './scale.js';
import { meshSdf, meshSdfSteps, ellipsoid, sphere, capsule, chain, smoothUnion, subtract, union } from './sdf.js';
import { sharedGeometry, prepareSharedGeometry, disposeObject, bodyDrift, clamp01 } from './util.js';
import { roleMesh } from './roles.js';
import { blobGeometry } from '../style/shapes.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SPAN = nm(SIZES.trnaAnticodonToAminoAcid.nm); // gabarit de l'ARNt (eRF1, synthétase)
// SRP posée sur la 60S (repère du ribosome translaté au domaine M, à 0,42 au-delà de la sortie du tunnel) : axe de
// l'ARN 7SL calculé à 0,36 de la surface de la 60S (ribosome.js), du domaine M au site des facteurs d'élongation
const SRP_RNA = [[0, 0.01, -0.01], [0.31, 0.08, 0.09], [0.61, 0.13, 0.19], [0.9, 0.16, 0.32], [1.18, 0.16, 0.45], [1.44, 0.13, 0.6],
  [1.69, 0.09, 0.76], [1.94, 0.03, 0.93], [2.17, -0.05, 1.11], [2.39, -0.16, 1.31], [2.58, -0.3, 1.53], [2.77, -0.46, 1.75],
  [2.97, -0.64, 2], [3.11, -0.86, 2.25], [3.09, -1.14, 2.47], [2.94, -1.43, 2.64], [2.75, -1.71, 2.77]];
const SRP_ALU = SRP_RNA[SRP_RNA.length - 1];
const SRP_NG = [-0.58, 0.18, 0.02];    // domaine NG de SRP54, à côté du domaine M, du côté de la membrane
const SRP_GROOVE = [0.11, 0.29, 0.31]; // sillon du domaine M, tourné vers le peptide signal
// Sec61 : anneau de 10 hélices (porte latérale : l'hélice 0 manque), hélices β et γ, boucles cytosoliques
const SEC61_ANCHORS = { cytosolicMouth: v3(0, 0.55, 0), lumenalMouth: v3(0, -0.55, 0), lateralGate: v3(0.42, 0, 0.13) };
/** Hélices de part et d'autre de la porte latérale (rangs dans l'anneau). */
export const SEC61_GATE_RODS = Object.freeze([1, 9]);
/** Hélice k de l'anneau de Sec61 (repère du facteur) : extrémités et rayon. */
export function sec61Rod(k) {
  const a = (k / 10) * Math.PI * 2 + 0.3;
  const r = 0.44, tilt = 0.12 * Math.sin(k * 1.7);
  return { a: [Math.cos(a) * r - tilt, -0.45, Math.sin(a) * r], b: [Math.cos(a) * r + tilt, 0.45, Math.sin(a) * r + tilt * 0.5], radius: 0.12 };
}
function sec61Sdf(skip) {
  const rods = [];
  for (let k = 0; k < 10; k++) {
    if (skip.includes(k)) continue;
    const h = sec61Rod(k);
    rods.push(capsule(h.a, h.b, h.radius));
  }
  rods.push(capsule([0.78, -0.4, 0.3], [0.72, 0.42, 0.38], 0.09), capsule([-0.2, -0.42, -0.78], [-0.12, 0.42, -0.72], 0.09)); // β, γ
  rods.push(ellipsoid([-0.1, 0.52, 0.05], [0.42, 0.12, 0.36])); // boucles cytosoliques
  return smoothUnion(0.12, ...rods);
}
/**
 * Bras accepteur / tige T de l'ARNt, dans le repère de l'ARNt (mêmes formules que trnaLayout, trna.js) :
 * along = du coude vers l'extrémité acceptrice ; out = côté extérieur du L ; cross = along × out.
 * Exporté pour placer eEF1A ; un test vérifie l'accord avec trnaLayout().
 */
export const TRNA_ARM = (() => {
  const elbow = new THREE.Vector3(0, SPAN / 2, SPAN / 2);
  const acc = new THREE.Vector3(0, SPAN - 0.32, 0.03);
  const along = acc.clone().sub(elbow).normalize();
  const mid = elbow.clone().add(acc).multiplyScalar(0.5);
  const inside = new THREE.Vector3(0, SPAN / 2, 0).sub(mid);   // vers l'intérieur du L
  const out = inside.addScaledVector(along, -inside.dot(along)).normalize().negate();
  const cross = new THREE.Vector3().crossVectors(along, out);
  return Object.freeze({ along: along.toArray(), out: out.toArray(), cross: cross.toArray(), grip: mid.toArray() });
})();
const PROTEIN_BUMPS = [{ freq: 3.2, amp: 0.035 }, { freq: 7.5, amp: 0.012, billow: true }];

// Chaque forme : rôle logique, clé d'information, SDF, boîte englobante, ancres locales.
const SHAPES = {
  capComplex: {
    role: 'eif', pickKey: 'molecules.items.capComplex',
    sdf: () => {
      // eIF4E : mitaine qui enserre la coiffe (perle dorée à part, ancre capSite)
      const e4e = subtract(ellipsoid([0, 0, 0], [0.32, 0.27, 0.3]), sphere([-0.3, 0.02, 0], 0.17), 0.05);
      // eIF4G : long bâton à trois renflements HEAT
      const e4g = chain([[0.14, 0.16, 0], [0.75, 0.4, 0.1], [1.45, 0.38, 0.05], [2.2, 0.12, 0]], [0.12, 0.11, 0.11, 0.09], 0.1);
      const heat1 = ellipsoid([1.1, 0.4, 0.06], [0.3, 0.2, 0.2]);
      const heat2 = ellipsoid([1.85, 0.28, 0.02], [0.27, 0.21, 0.2]);
      // eIF4A : haltère (hélicase à deux lobes)
      const e4a = union(sphere([1.2, -0.18, 0.24], 0.21), sphere([1.58, -0.28, 0.3], 0.2), capsule([1.2, -0.18, 0.24], [1.58, -0.28, 0.3], 0.09));
      return smoothUnion(0.08, e4e, e4g, heat1, heat2, e4a);
    },
    bounds: [[-0.45, -0.55, -0.4], [2.4, 0.7, 0.6]],
    anchors: { capSite: v3(-0.3, 0.02, 0), eif4g: v3(1.45, 0.38, 0.05), eif4a: v3(1.4, -0.24, 0.27) },
    parts: [{ role: 'cap', at: [-0.3, 0.02, 0], radius: 0.13, key: 'molecules.items.cap' }],
  },

  initiationFactors: {
    role: 'eif', pickKey: 'molecules.items.initiationFactors',
    sdf: () => {
      // eIF3 : main à cinq doigts posée sur la 40S (silhouette en étoile, distincte du bâton d'eIF4F)
      const parts = [ellipsoid([0, 0, 0], [0.5, 0.22, 0.45])];
      // doigts écartés sur ~220° : la main reste lisible de dessus comme de biais
      for (let k = 0; k < 5; k++) {
        const a = -1.55 + k * 0.95;
        const tip = [Math.cos(a) * 1.25, 0.12 + 0.1 * Math.sin(k * 2.1), Math.sin(a) * 1.15];
        parts.push(capsule([Math.cos(a) * 0.35, 0.02, Math.sin(a) * 0.3], tip, 0.16, 0.11));
        parts.push(sphere(tip, 0.16));
      }
      // eIF2 (complexe ternaire, haltère) et eIF1 / eIF1A (petites perles), sous la paume
      parts.push(capsule([-0.25, -0.42, -0.5], [0.25, -0.5, -0.55], 0.16), sphere([-0.25, -0.42, -0.5], 0.2), sphere([0.25, -0.5, -0.55], 0.18));
      parts.push(sphere([-0.15, -0.4, 0.45], 0.15), sphere([0.2, -0.42, 0.5], 0.13));
      return smoothUnion(0.07, ...parts);
    },
    bounds: [[-1.45, -0.8, -1.45], [1.45, 0.45, 1.45]],
    anchors: { ribosomeFace: v3(0, -0.5, 0), eif2: v3(0, -0.5, -0.55) },
  },

  eef1a: {
    role: 'eef1a', pickKey: 'molecules.items.eef1a',
    // repère : ancre trnaGrip à l'origine, sur l'axe du bras accepteur / tige T de l'ARNt (TRNA_ARM) ;
    // les trois domaines sont du côté EXTÉRIEUR du L et coiffent l'extrémité aminoacyl (PMC3239215)
    sdf: () => {
      const { along, out, cross } = TRNA_ARM;
      const at = (u, o, x) => [along[0] * u + out[0] * o + cross[0] * x, along[1] * u + out[1] * o + cross[1] * x, along[2] * u + out[2] * o + cross[2] * x];
      const d1 = ellipsoid(at(0.05, 0.36, 0.05), [0.36, 0.3, 0.33]);       // domaine G (GTPase)
      const d2 = ellipsoid(at(0.42, 0.24, -0.22), [0.25, 0.23, 0.24]);     // domaine 2 : poche de l'acide aminé
      const d3 = ellipsoid(at(-0.38, 0.26, 0.2), [0.25, 0.22, 0.24]);      // domaine 3 : tige T
      const lip = ellipsoid(at(0.48, 0.02, 0.22), [0.16, 0.14, 0.16]);     // lèvre qui borde le sillon
      const groove = capsule(at(-0.9, 0, 0), at(0.9, 0, 0), 0.2);            // sillon : le bras de l'ARNt y loge
      return subtract(smoothUnion(0.08, d1, d2, d3, lip), groove, 0.05);
    },
    bounds: [[-0.75, -0.75, -0.75], [0.75, 0.75, 0.75]],
    anchors: { trnaGrip: v3(0, 0, 0) },
  },

  erf1: {
    role: 'erf1', pickKey: 'molecules.items.erf1',
    // même gabarit que l'ARNt (origine = codon, GGQ au PTC, coude vers +z) mais en domaines globulaires bosselés
    sdf: () => {
      const nDom = ellipsoid([0, 0.2, 0.05], [0.24, 0.3, 0.22]);                                   // N : lit le codon stop
      const nKnob = sphere([0.12, 0.02, 0.02], 0.12);                                               // motifs NIKS / YxCxxxF
      const mDom = chain([[0, SPAN / 2 + 0.1, SPAN / 2 - 0.1], [0, SPAN * 0.72, 0.32], [0, SPAN - 0.12, 0.05]], [0.22, 0.17, 0.12], 0.07); // M : bras vers le PTC
      const ggq = sphere([0, SPAN - 0.05, 0], 0.1);
      const corner = ellipsoid([0.04, SPAN / 2, SPAN / 2], [0.27, 0.25, 0.27]);                     // coude du L
      const arm = chain([[0, 0.38, 0.12], [0.02, SPAN / 4 + 0.15, SPAN / 4 + 0.05], [0.04, SPAN / 2 - 0.1, SPAN / 2 - 0.12]], [0.17, 0.15, 0.17], 0.06);
      const cDom = ellipsoid([0.3, SPAN / 2 - 0.05, SPAN / 2 + 0.32], [0.24, 0.22, 0.2]);           // C : lie eRF3
      return smoothUnion(0.07, nDom, nKnob, mDom, ggq, corner, arm, cDom);
    },
    bounds: [[-0.4, -0.15, -0.35], [0.65, SPAN + 0.15, SPAN / 2 + 0.65]],
    anchors: { codon: v3(0, 0, 0), ggq: v3(0, SPAN, 0), erf3Site: v3(0.4, SPAN / 2, SPAN / 2 + 0.45) },
  },

  srp: {
    role: 'srp', pickKey: 'molecules.items.srp',
    // Bâtonnet allongé et courbe, posé tel quel sur la 60S (repère parallèle à celui du ribosome, origine au
    // domaine M de SRP54) : domaine M sur la sortie du tunnel, ARN 7SL le long de la surface de la 60S, domaine
    // Alu au site de fixation des facteurs d'élongation (Halic et al. 2004, docs/SCIENCE.md §3 étape 6).
    // Épaissie : l'ARN 7SL et les protéines restent lisibles de loin.
    sdf: () => {
      const rna = chain(SRP_RNA, 0.17, 0.08);
      const last = SRP_RNA[SRP_RNA.length - 1];
      const alu = ellipsoid(last, [0.45, 0.4, 0.4]);                                      // SRP9/14 et ARN Alu
      const s6872 = ellipsoid(SRP_RNA[4], [0.42, 0.38, 0.4]);                            // SRP68/72
      const s19 = sphere(SRP_RNA[2].map((v, i) => v + [0.05, 0.28, 0.05][i]), 0.22);      // SRP19
      const ng = ellipsoid(SRP_NG, [0.34, 0.3, 0.3]);                                     // SRP54 NG (GTPase)
      // SRP54 M : sillon tourné vers le peptide signal (côté −SRP_GROOVE)
      const m = subtract(ellipsoid([0, 0, 0], [0.36, 0.32, 0.34]), sphere(SRP_GROOVE, 0.24), 0.05);
      const link = capsule([0, 0, 0], SRP_NG, 0.13);
      return smoothUnion(0.1, rna, alu, s6872, s19, ng, m, link);
    },
    bounds: [[-1.15, -2.2, -0.55], [3.65, 0.75, 3.25]],
    anchors: { alu: v3(...SRP_ALU), mDomain: v3(0, 0, 0), ng: v3(...SRP_NG) },
  },
  sec61: {
    role: 'sec61', pickKey: 'molecules.items.sec61',
    sdf: () => sec61Sdf([0]),
    bounds: [[-0.85, -0.65, -0.95], [0.95, 0.7, 0.75]],
    anchors: SEC61_ANCHORS,
  },
  // Sec61 sans les deux hélices de la porte latérale (dessinées à part pour l'ouvrir : SEC61_GATE_RODS)
  sec61Core: {
    role: 'sec61', pickKey: 'molecules.items.sec61',
    sdf: () => sec61Sdf([0, ...SEC61_GATE_RODS]),
    bounds: [[-0.85, -0.65, -0.95], [0.95, 0.7, 0.75]],
    anchors: SEC61_ANCHORS,
  },
  signalPeptidase: {
    role: 'signalPeptidase', pickKey: 'molecules.items.signalPeptidase',
    sdf: () => {
      // complexe SPC : faisceau d'hélices serrées dans la membrane (un seul bloc, pas d'« antennes »),
      // domaine catalytique Sec11 en champignon côté lumière
      const tm = ellipsoid([0.02, 0.05, 0], [0.32, 0.42, 0.3]);
      const ridges = [capsule([-0.2, 0.38, 0.12], [-0.18, -0.3, 0.16], 0.12), capsule([0.22, 0.38, -0.1], [0.2, -0.3, -0.12], 0.12)];
      const head = ellipsoid([0.15, -0.6, 0], [0.58, 0.3, 0.5]);
      const lobe = ellipsoid([0.55, -0.48, 0.28], [0.24, 0.2, 0.22]);
      return smoothUnion(0.14, tm, ...ridges, head, lobe);
    },
    bounds: [[-0.55, -1.0, -0.6], [0.9, 0.6, 0.6]],
    anchors: { activeSite: v3(0.45, -0.42, 0.32) },
  },
  pdi: {
    role: 'pdi', pickKey: 'molecules.items.pdi',
    // U continu de quatre domaines thiorédoxine a — b — b′ — a′ ; sites actifs CGHC au bout des bras
    sdf: () => {
      const path = [[-0.58, 0.62, 0], [-0.55, 0.15, 0], [-0.3, -0.22, 0], [0.3, -0.22, 0.04], [0.56, 0.15, 0.06], [0.6, 0.62, 0.08]];
      const spine = chain(path, [0.2, 0.22, 0.23, 0.23, 0.22, 0.2], 0.08);
      const a = ellipsoid([-0.6, 0.52, 0], [0.25, 0.27, 0.26]);
      const b = ellipsoid([-0.38, -0.08, 0], [0.28, 0.26, 0.27]);
      const b2 = ellipsoid([0.38, -0.1, 0.04], [0.28, 0.26, 0.27]);
      const a2 = ellipsoid([0.62, 0.5, 0.08], [0.25, 0.27, 0.26]);
      const tail = capsule([0.7, 0.75, 0.1], [0.8, 1.02, 0.16], 0.05);
      return smoothUnion(0.07, spine, a, b, b2, a2, tail);
    },
    bounds: [[-0.95, -0.55, -0.4], [1.0, 1.12, 0.5]],
    anchors: { activeSiteA: v3(-0.45, 0.75, 0), activeSiteA2: v3(0.48, 0.75, 0.08), cleft: v3(0, 0.35, 0.02) },
  },

  pc13: {
    role: 'pc13', pickKey: 'molecules.items.pc13',
    sdf: () => {
      // silhouette allongée en haltère couchée : domaine catalytique (type subtilisine) allongé, sillon du site
      // actif sur la face supérieure ; col étroit ; domaine P en tonneau β distinct dans l'axe ; queue C-terminale
      const cat = ellipsoid([-0.5, 0, 0], [0.62, 0.36, 0.4]);
      const groove = capsule([-1.0, 0.3, 0.18], [0.0, 0.32, 0.2], 0.11);
      const neck = capsule([0.05, -0.02, 0], [0.35, -0.02, 0], 0.15);
      const pDom = capsule([0.5, 0, 0], [0.95, 0, 0], 0.28);
      const tail = capsule([1.2, -0.05, 0], [1.5, -0.3, 0.05], 0.07);
      return smoothUnion(0.05, subtract(cat, groove, 0.05), neck, pDom, tail);
    },
    bounds: [[-1.2, -0.5, -0.5], [1.65, 0.5, 0.5]],
    anchors: { activeSite: v3(-0.5, 0.33, 0.2) },
  },
  cpe: {
    role: 'cpe', pickKey: 'molecules.items.cpe',
    // compacte et ancrée : domaine carboxypeptidase globulaire (crevasse du site actif à zinc), domaine en
    // sandwich β (transthyrétine) aplati dessous, hélice C-terminale amphipathique couchée à plat : le « pied »
    // qui l'ancre à la membrane du granule
    sdf: () => {
      const body = smoothUnion(0.15, ellipsoid([-0.1, 0.32, 0], [0.34, 0.36, 0.36]), ellipsoid([0.14, 0.34, 0.04], [0.3, 0.32, 0.32]));
      const crevice = capsule([0.02, 0.85, 0.3], [0.02, 0.38, 0.1], 0.14, 0.06);
      const stalk = capsule([0.02, 0.0, 0], [0.02, -0.3, 0], 0.13);
      const ttr = ellipsoid([0.02, -0.36, 0], [0.5, 0.1, 0.3]);
      // (hélice plus courte et plus épaisse, fondue au domaine du dessous : plus d'appendice filandreux ; revue C6)
      const helix = capsule([-0.72, -0.47, 0.04], [0.72, -0.47, -0.04], 0.12);
      return smoothUnion(0.1, subtract(body, crevice, 0.05), stalk, ttr, helix);
    },
    bounds: [[-1.15, -0.7, -0.55], [1.15, 0.8, 0.55]],
    anchors: { activeSite: v3(0.02, 0.62, 0.2) },
  },

  eef2: {
    role: 'eef2', pickKey: 'molecules.items.eef2',
    // eEF2 : cinq domaines ; le domaine IV, long doigt qui imite l'anticodon d'un ARNt, entre dans le site A
    // pendant la translocation (origine = pointe du domaine IV, au site A ; corps vers +y / +z)
    sdf: () => {
      // domaine IV : long doigt (≥ 40 % de la longueur totale), corps (G, II, III, V) ramassé au-dessus
      const g = ellipsoid([0.05, SPAN * 1.02, 0.3], [0.42, 0.3, 0.36]);             // domaine G
      const d2 = ellipsoid([0.4, SPAN * 1.13, -0.05], [0.24, 0.2, 0.22]);
      const d3 = ellipsoid([-0.28, SPAN * 0.8, 0.55], [0.22, 0.22, 0.22]);
      const d5 = ellipsoid([0.28, SPAN * 0.8, 0.6], [0.2, 0.2, 0.2]);
      const d4 = chain([[0, 0.05, 0], [0.02, SPAN * 0.3, 0.12], [0.03, SPAN * 0.55, 0.3], [0.04, SPAN * 0.72, 0.45]], [0.12, 0.14, 0.16, 0.19], 0.06);
      return smoothUnion(0.08, g, d2, d3, d5, d4);
    },
    bounds: [[-0.55, -0.15, -0.45], [0.7, SPAN * 1.13 + 0.3, 0.9]],
    anchors: { aSite: v3(0, 0, 0), gDomain: v3(0.05, SPAN * 1.02, 0.3) },
  },
  erf3: {
    role: 'erf3', pickKey: 'molecules.items.erf3',
    // eRF3 : GTPase de la même famille qu'eEF1A (trois domaines) avec une queue N-terminale souple
    sdf: () => {
      const d1 = ellipsoid([0, 0, 0], [0.36, 0.3, 0.32]);
      const d2 = ellipsoid([0.42, -0.28, 0.06], [0.24, 0.22, 0.22]);
      const d3 = ellipsoid([-0.08, -0.48, -0.12], [0.24, 0.21, 0.23]);
      const tail = chain([[-0.3, 0.18, 0.1], [-0.65, 0.35, 0.05], [-0.95, 0.3, 0.2], [-1.2, 0.45, 0.1]], [0.08, 0.06, 0.06, 0.05], 0.04);
      return smoothUnion(0.07, d1, d2, d3, tail);
    },
    bounds: [[-1.35, -0.8, -0.45], [0.75, 0.65, 0.45]],
    anchors: { erf1Site: v3(0.42, -0.28, 0.3) },
  },
  spliceosome: {
    role: 'spliceosome', pickKey: 'molecules.items.spliceosome',
    // splicéosome représenté par UN complexe (CONCEPTION §7.1 n° 6) : masse lobée de snRNP et protéines,
    // creusée d'une cavité où se rejoignent site 5′, point de branchement et site 3′ (ancre activeSite)
    sdf: () => {
      const core = ellipsoid([0, 0, 0], [1.25, 0.95, 1.05]);
      const u2 = ellipsoid([-1.0, 0.45, 0.35], [0.55, 0.5, 0.5]);
      const u5 = ellipsoid([0.95, 0.55, -0.3], [0.6, 0.45, 0.5]);
      const prp8 = ellipsoid([0.2, -0.85, -0.2], [0.75, 0.42, 0.6]);
      const arm = chain([[0.8, -0.3, 0.7], [1.4, -0.1, 1.05], [1.75, 0.3, 1.0]], [0.28, 0.24, 0.22], 0.1);
      const cavity = ellipsoid([0, 0.1, 0.75], [0.55, 0.45, 0.6]);
      return subtract(smoothUnion(0.25, core, u2, u5, prp8, arm), cavity, 0.15);
    },
    bounds: [[-1.75, -1.45, -1.3], [2.15, 1.15, 1.45]],
    anchors: { activeSite: v3(0, 0.1, 0.9) },
  },
  nxf1: {
    role: 'nxf1', pickKey: 'molecules.items.nxf1',
    // NXF1–NXT1 : récepteur d'export de l'ARNm ; domaines RRM–LRR qui tiennent l'ARN (ancre rnaGrip),
    // domaine NTF2 associé à NXT1, domaine UBA qui s'accroche aux nucléoporines FG (ancre fgSite)
    // silhouette d'haltère (revue C2 passe 5) : deux masses lisses (RRM–LRR ; NTF2–NXT1) reliées par un col
    // étroit, l'UBA en petit bouton ; pas de chapelet de lobes de même taille
    sdf: () => {
      const rrmLrr = smoothUnion(0.14, ellipsoid([0.05, 0.02, 0], [0.3, 0.24, 0.24]), capsule([0.12, 0.08, 0], [0.42, 0.32, 0.03], 0.19));
      const ntf2Nxt1 = smoothUnion(0.14, ellipsoid([0.86, 0.82, 0.08], [0.27, 0.23, 0.23]), ellipsoid([1.04, 0.7, 0.24], [0.2, 0.18, 0.18]));
      const neck = capsule([0.5, 0.42, 0.03], [0.72, 0.7, 0.06], 0.07);
      const uba = sphere([0.88, 1.2, -0.05], 0.11);
      const link = capsule([0.86, 1.0, 0.03], [0.88, 1.12, -0.04], 0.05);
      return smoothUnion(0.05, rrmLrr, ntf2Nxt1, neck, uba, link);
    },
    bounds: [[-0.35, -0.3, -0.35], [1.35, 1.45, 0.55]],
    anchors: { rnaGrip: v3(0, -0.15, 0), fgSite: v3(0.88, 1.3, -0.05) },
  },
  srpReceptor: {
    role: 'srpReceptor', pickKey: 'molecules.items.srpReceptor',
    // récepteur de la SRP : SRβ ancré dans la membrane du RE (y ∈ [−0,45 ; 0,45]) et SRα périphérique
    // dont le domaine NG s'apparie au domaine NG de SRP54 (ancre ngDomain)
    sdf: () => {
      const srb = capsule([0, -0.42, 0], [0.05, 0.42, 0.05], 0.11);
      const srbHead = ellipsoid([0.1, 0.62, 0.05], [0.26, 0.2, 0.24]);
      const srx = ellipsoid([-0.35, 0.82, -0.15], [0.24, 0.2, 0.22]);
      const linker = chain([[-0.2, 0.95, -0.1], [0.15, 1.15, 0.0], [0.45, 1.2, 0.15]], 0.06, 0.04);
      const ng = ellipsoid([0.72, 1.18, 0.2], [0.3, 0.25, 0.26]);
      return smoothUnion(0.07, srb, srbHead, srx, linker, ng);
    },
    bounds: [[-0.7, -0.6, -0.5], [1.1, 1.5, 0.6]],
    anchors: { ngDomain: v3(0.95, 1.2, 0.25), membrane: v3(0, 0, 0) },
  },
  synthetase: {
    role: 'aars', pickKey: 'molecules.items.synthetase',
    sdf: () => {
      const cat = subtract(ellipsoid([0.28, SPAN - 0.12, -0.3], [0.52, 0.42, 0.42]), sphere([0, SPAN, 0], 0.2), 0.06);
      const acb = ellipsoid([0.22, 0.06, -0.28], [0.4, 0.3, 0.33]);
      const spine = capsule([0.52, 0.28, -0.42], [0.5, SPAN - 0.38, -0.5], 0.22, 0.24);
      const knob = sphere([0.72, SPAN - 0.02, -0.55], 0.16);
      return smoothUnion(0.12, cat, acb, spine, knob);
    },
    bounds: [[-0.35, -0.3, -0.85], [0.95, SPAN + 0.35, 0.25]],
    anchors: { trnaAnticodon: v3(0, 0, 0), trnaCca: v3(0, SPAN, 0), atpSite: v3(0.72, SPAN - 0.02, -0.4) },
  },
};

export const FACTOR_KINDS = Object.freeze(Object.keys(SHAPES));
export const FACTOR_INFO = Object.freeze(Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, { role: s.role, pickKey: s.pickKey, anchors: s.anchors }])));

/** Géométrie partagée d'un type de facteur. */
export function factorGeometry(kind) {
  const s = SHAPES[kind];
  if (!s) throw new Error(`createFactor : type inconnu « ${kind} »`);
  return sharedGeometry(`factor:${kind}:v3`, () => meshSdf(s.sdf(), { bounds: s.bounds, res: 72, bumps: PROTEIN_BUMPS, seed: kind.length * 7 + 3 }));
}

/** Construit à l'avance la géométrie d'un type de facteur, par tranches de `budgetMs` ms ; vrai si prête. */
export function prepareFactorGeometry(kind, budgetMs = 3) {
  const s = SHAPES[kind];
  return prepareSharedGeometry(`factor:${kind}:v3`, () => meshSdfSteps(s.sdf(), { bounds: s.bounds, res: 72, bumps: PROTEIN_BUMPS, seed: kind.length * 7 + 3 }), budgetMs);
}

export function createFactor(style, kind, { seed = 41, emphasis = 'actor', dense = false, seeThrough = false } = {}) {
  const s = SHAPES[kind];
  if (!s) throw new Error(`createFactor : type inconnu « ${kind} »`);
  const group = new THREE.Group();
  group.name = `factor:${kind}`;
  const body = new THREE.Group();
  group.add(body);
  const mesh = roleMesh(style, factorGeometry(kind), s.role, { emphasis, ...(dense && { dense: true }), ...(seeThrough && { seeThrough: true }) });
  mesh.name = kind;
  body.add(mesh);
  const extra = (s.parts ?? []).map((pt) => {
    const geo = sharedGeometry(`factor:part:${pt.role}`, () => blobGeometry({ detail: 4, seed: 17, radii: [1, 0.92, 0.96], bumps: [{ freq: 2.5, amp: 0.08 }] }));
    const m = roleMesh(style, geo, pt.role, { emphasis });
    m.position.set(...pt.at);
    m.scale.setScalar(pt.radius);
    m.name = `${kind}:${pt.role}`;
    body.add(m);
    return [m, pt.key ?? s.pickKey];
  });
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    const k = clamp01(state.visible ?? 1);
    body.scale.setScalar(Math.max(k, 1e-4));
    mesh.visible = k > 0;
  }
  update({});
  return {
    group, mesh, kind,
    anchors: s.anchors,
    update,
    anchor(name, state = cur, out = new THREE.Vector3()) {
      const p = s.anchors[name];
      if (!p) throw new Error(`${kind} : ancre inconnue « ${name} »`);
      bodyDrift(state, seed, drift);
      return out.copy(p).multiplyScalar(clamp01(state.visible ?? 1)).applyQuaternion(drift.q).add(drift.p);
    },
    pickKey: s.pickKey,
    pickables: [[mesh, s.pickKey], ...extra],
    dispose() { disposeObject(group); },
  };
}

/** Raccourcis nommés. */
export const createCapComplex = (style, o) => createFactor(style, 'capComplex', o);
export const createInitiationFactors = (style, o) => createFactor(style, 'initiationFactors', o);
export const createEef1a = (style, o) => createFactor(style, 'eef1a', o);
export const createErf1 = (style, o) => createFactor(style, 'erf1', o);
export const createSrp = (style, o) => createFactor(style, 'srp', o);
export const createSec61 = (style, o) => createFactor(style, 'sec61', o);
export const createSignalPeptidase = (style, o) => createFactor(style, 'signalPeptidase', o);
export const createPdi = (style, o) => createFactor(style, 'pdi', o);
export const createPc13 = (style, o) => createFactor(style, 'pc13', o);
export const createCpe = (style, o) => createFactor(style, 'cpe', o);
export const createSynthetase = (style, o) => createFactor(style, 'synthetase', o);
export const createEef2 = (style, o) => createFactor(style, 'eef2', o);
export const createErf3 = (style, o) => createFactor(style, 'erf3', o);
export const createSpliceosome = (style, o) => createFactor(style, 'spliceosome', o);
export const createNxf1 = (style, o) => createFactor(style, 'nxf1', o);
export const createSrpReceptor = (style, o) => createFactor(style, 'srpReceptor', o);
