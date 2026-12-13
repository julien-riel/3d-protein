// Scène partagée des chapitres 7 (adressage au RE) et 8 (terminaison) : ribosome 80S, ARNm, ARNt et chaîne naissante
// repris à l'identique de la fin du chapitre 6, SRP, récepteur de la SRP, membrane du RE, translocon Sec61,
// eRF1·eRF3 et complexe signal peptidase. Une seule horloge (`g`, secondes depuis le début du chapitre 7) donne l'état
// des deux chapitres : erState(g) est une fonction pure, et le raccord 7 → 8 est exact par construction.
// docs/SCIENCE.md §3 étapes 5c et 6, §7.1 n° 35 à 38.
//
// Repère : celui du chapitre 6 (ribosome fixe, codon AUG à l'origine). La membrane est perpendiculaire à l'axe de
// sortie du tunnel (N, vers la lumière) ; c'est elle qui s'approche pendant l'adressage (mouvement relatif : la caméra
// suit le complexe). Repère du canal : CENTER (centre de Sec61, milieu de la membrane une fois le ribosome arrimé),
// G (porte latérale), WD (dans le plan de la membrane), N (vers la lumière).
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { fact } from '../data/facts.js';
import { MRNA, SEQUENCES, CODONS, REGIONS, PREPRO_LENGTH } from '../data/insulin.js';
import { HUMAN_TRNA } from '../data/genetic-code.js';
import { SIGNAL_REGIONS } from '../data/signal-peptide.js';
import {
  createRna, createRibosome, createTrna, createEef2, createPolypeptide, createFactor, createErMembrane,
  ribosomeLayout, aSiteDelivery, elongationCycle, trnaPose, trnaElbowAt, straightPath, Path, TUNNEL_CAPACITY, FACTOR_INFO,
  NT_SPACING, AA_SPACING, REGION_ROLE, AA_SHAPE, aminoAcidOptions, SEC61_GATE_RODS, sec61Rod,
} from '../molecules/index.js';
import { TERMINATION_ELLIPSIS, TRANSLOCATION_CODONS_SHOWN, TERMINATION_LEAD_CODONS } from '../molecules/scale.js';
import { disposeObject } from '../molecules/util.js';
import { aminoAcidClass } from '../data/amino-acids.js';
import { initiationState, ribosomePosition } from './05-initiation.js';
import { CHARGING_DURATION, INITIATION_DURATION, AUG_CENTER, ntX, TRNA_LOOK, RIBO_VIEW } from './translation-scene.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ramp = (g, a, b) => sm((g - a) / (b - a));

// ── Durées et étapes (secondes de chaque chapitre) ─────────────────────────────────────────────────────────────
export const DUR7 = 44;
export const DUR8 = 58;
export const S7 = { signal: 0, srp: 4.5, pause: 10.5, target: 15.5, transfer: 22.5, open: 28.5, resume: 38 };
/** Début du chapitre 8 : la chaîne continue d'entrer (codons lus à l'écran) jusqu'après le raccord sans voile (5,5 s). */
const SH8 = 4.6;
export const S8 = { last: 0, stop: 10 + SH8, release: 14.5 + SH8, hydrolysis: 21 + SH8, recycle: 26.4 + SH8, lumen: 30.4 + SH8, cleave: 37.4 + SH8, proinsulin: 43.8 + SH8 };
const T8 = (x) => DUR7 + x; // horloge commune
const T8s = (x) => T8(SH8 + x); // repères d'après l'ellipse
/** Horloge d'agitation : celle des chapitres 4 à 6, prolongée (ch. 6 : 54 s). */
export const CLOCK0 = CHARGING_DURATION + INITIATION_DURATION + manifestEntry('elongation').duration;
/** Ellipse du chapitre 8 (secondes du chapitre) : codons lus hors champ. */
export const ELLIPSIS8 = 1.2 + SH8;

// faits (src/data)
export const RATE = fact('translationElongationRate').value;
export const SIGNAL = REGIONS.find((r) => r.id === 'signal').prepro;
// chaîne du tunnel hors sujet (chapitre 7) : part du gris, baisse de luminance
const TUNNEL_DIM = { desat: 0.75, dark: 0.3 };
export const CAP = TUNNEL_CAPACITY.value;
export const SIGNAL_OUT_CODON = SIGNAL.end + CAP;              // 59 : fin du chapitre 6
export const codon = (n) => CODONS[n - 1];
export const pCenter = (n) => codon(n).mrnaStart;
export const STOP_N = CODONS.findIndex((c) => c.region === 'stop') + 1; // 111 : UAG
export const LAST_N = STOP_N - 1;                                         // 110 : Asn, dernier acide aminé
const trnaKey = (n) => `${codon(n).aa3}${codon(n).rnaCodon}`;
export const trnaFor = (n) => HUMAN_TRNA[trnaKey(n)];
export const aligned = (mature) => mature.split('').reverse().join('');

// ── Cycles d'élongation (horloge commune) ──────────────────────────────────────────────────────────────────────
const STEP_W = [0.22, 0.13, 0.08, 0.12, 0.15, 0.2, 0.1];
const evenSteps = (t0, d) => { let a = t0; return STEP_W.map((w) => { const r = [a, a + w * d]; a += w * d; return r; }); };
const cyc = (k, t0, d) => ({ k, from: t0, d, steps: evenSteps(t0, d) });
/** Ellipse : à la coupe, le codon ELL_TO est au site P (codons SIGNAL… lus hors champ, de ELL_FROM à ELL_TO). */
const HALF_SHOWN = TRANSLOCATION_CODONS_SHOWN / 2;
export const OPEN_CODONS = [SIGNAL_OUT_CODON, SIGNAL_OUT_CODON + HALF_SHOWN];      // k = 59…64 : codons 60 à 65 décodés (étape « ouvre »)
export const RESUME_CODONS = [SIGNAL_OUT_CODON + HALF_SHOWN, SIGNAL_OUT_CODON + 2 * HALF_SHOWN]; // k = 65…70 : codons 66 à 71
export const CH7_LAST = RESUME_CODONS[1];                                   // 71 : au site P à la fin du chapitre 7
export const LEAD_CODONS = [CH7_LAST, CH7_LAST + TERMINATION_LEAD_CODONS];  // k = 71…75 : codons 72 à 76, début du chapitre 8
export const ELL_FROM = TERMINATION_ELLIPSIS.from, ELL_TO = TERMINATION_ELLIPSIS.to; // 77 à 108 lus hors champ
if (ELL_FROM !== LEAD_CODONS[1] + 1 || ELL_TO !== LAST_N - 2) throw new Error('er-scene : ellipse du chapitre 8 incohérente');
export const CYCLES = [
  ...Array.from({ length: OPEN_CODONS[1] - OPEN_CODONS[0] }, (_, i) => cyc(OPEN_CODONS[0] + i, S7.open + 1.5 * i, 1.5)),
  ...Array.from({ length: RESUME_CODONS[1] - RESUME_CODONS[0] }, (_, i) => cyc(RESUME_CODONS[0] + i, S7.resume + 1.0 * i, 1.0)),
  ...Array.from({ length: LEAD_CODONS[1] - LEAD_CODONS[0] }, (_, i) => cyc(LEAD_CODONS[0] + i, T8(0.3 + 1.0 * i), 1.0)),
  // coupe de l'ellipse : le cycle qui a lu ELL_TO est achevé d'un coup
  { k: ELL_TO - 1, from: T8(ELLIPSIS8), d: 0, steps: STEP_W.map(() => [T8(ELLIPSIS8) - 1e-3, T8(ELLIPSIS8)]) },
  cyc(ELL_TO, T8s(2.4), 3.4),      // décode 109 (Cys)
  cyc(ELL_TO + 1, T8s(6.0), 3.4),  // décode 110 (Asn)
].map((c) => ({ ...c, start: c.steps[0][0], end: c.steps[6][1] }));
export const STOP_AT = T8s(6.0 + 3.4); // le codon stop fait face au site A

/** Cycle d'élongation en cours (fonction pure de g) : comme le chapitre 6 (elongationState). */
function elongAt(g) {
  let i = -1;
  while (i + 1 < CYCLES.length && g >= CYCLES[i + 1].from) i++;
  if (i < 0) {
    // repos : la fin du chapitre 6 (cycle k = 58 achevé : codon 59 au site P, site A vide)
    const el = elongationCycle(7);
    return { cycle: -1, k: SIGNAL_OUT_CODON - 1, phase: 7, ...pick(el), translocate: 3, eef2: 0, eef1a: 0, transferred: true, chain: SIGNAL_OUT_CODON, shift: pCenter(SIGNAL_OUT_CODON - 1) - AUG_CENTER + 3, glow: 0 };
  }
  const c = CYCLES[i];
  let phase = 0;
  c.steps.forEach(([a, b]) => { phase += clamp01((g - a) / (b - a)); });
  const el = elongationCycle(phase);
  const tl = clamp01(phase - 5);
  const translocate = 3 * sm((tl - 0.25) / 0.6);
  const eef2 = sm(tl / 0.25) * (1 - sm((tl - 0.85) / 0.15));
  const transferred = phase >= 5;
  return {
    cycle: i, k: c.k, phase, ...pick(el), translocate, eef2, eef1a: 1 - clamp01((phase - 2) / 2), transferred,
    chain: c.k + (transferred ? 1 : 0), shift: pCenter(c.k) - AUG_CENTER + translocate, glow: 0,
  };
}
const pick = (el) => ({ step: el.step, arrive: el.arrive, accommodate: el.accommodate, transfer: el.transfer, eExit: el.eExit });

// ── Géométrie ──────────────────────────────────────────────────────────────────────────────────────────────────
export const L = ribosomeLayout();
export const RIB = ribosomePosition(initiationState(INITIATION_DURATION));
export const W = (p) => p.clone().add(RIB);
export const N = L.tunnelExitNormal.clone().normalize();
export const EXIT = W(L.tunnelExit);
const MOUTH_GAP = 0.15, HALF_SEC = FACTOR_INFO.sec61.anchors.cytosolicMouth.y;
export const CENTER = EXIT.clone().addScaledVector(N, MOUTH_GAP + HALF_SEC);
/** Vue de référence : direction de la caméra (depuis la cible) dans le plan (y, N), un peu côté cytosol : la membrane
 *  paraît horizontale, la lumière en haut de l'image, le cytosol et le ribosome en bas. */
export const MEMBRANE_VIEW = (() => {
  const d0 = v3(0, 1, 0).addScaledVector(N, -N.y).normalize();
  const a = THREE.MathUtils.degToRad(10);
  return d0.multiplyScalar(Math.cos(a)).addScaledVector(N, -Math.sin(a)).normalize();
})();
export const G = N.clone().cross(MEMBRANE_VIEW).normalize();
export const WD = N.clone().cross(G).normalize();
/** Membrane (repère local de la citerne : x → G, y → −N (cytosol), z → WD). */
export const QM = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(G, N.clone().negate(), WD));
const MEMBRANE_HALF = 0.45;
/** Point du repère du canal : u le long de G, v le long de WD, z le long de N (0 : milieu de la membrane). */
export const chP = (u, v, z, off = 0, out = new THREE.Vector3()) => out.copy(CENTER).addScaledVector(G, u).addScaledVector(WD, v).addScaledVector(N, z + off);
/** Profondeur d'un point (repère du canal, membrane arrimée en `off`) et distance à l'axe. */
export const channelCoords = (p, off = 0) => {
  const d = p.clone().sub(CENTER);
  const z = d.dot(N) - off;
  const u = d.dot(G), v = d.dot(WD);
  return { u, v, z, r: Math.hypot(u, v) };
};
export const SEC61_R = 0.62;     // rayon de l'anneau d'hélices (axe → bord extérieur des hélices de la porte)
export const APPROACH = 4.5;     // distance d'approche de la membrane (unités, le long de N) : la membrane reste dans le plan
export const HOVER_TRANSFER = 0;        // ribosome posé sur Sec61 (sans jour : revue C5), avant l'engagement du peptide signal
const SPAN = 0.27;               // pas d'un acide aminé (AA_SPACING)

// SRP : posée sur la 60S (repère parallèle au ribosome, origine au domaine M)
const SRP_M = EXIT.clone().addScaledVector(N, 0.42).addScaledVector(WD, 0.55);
const SRP_ANCH = FACTOR_INFO.srp.anchors;
const SRP_NG = SRP_M.clone().add(SRP_ANCH.ng);
/** Hauteur du ribosome au-dessus de Sec61 quand SRP54 et SRα s'apparient (domaines NG au contact). */
const SR_ANCH = FACTOR_INFO.srpReceptor.anchors;
export const HOVER_SR = SR_ANCH.ngDomain.y - SRP_NG.clone().sub(CENTER).dot(N.clone().negate());
// pivot de la SRP autour du domaine M : le domaine Alu, d'abord écarté de la 60S, rejoint le site des facteurs
const SRP_PIVOT_AXIS = (() => {
  const alu = SRP_ANCH.alu.clone().normalize();
  const out = SRP_M.clone().add(SRP_ANCH.alu.clone().multiplyScalar(0.5)).sub(W(v3(0.3, 1.6, -0.2))).normalize();
  return alu.clone().cross(out).normalize();
})();
const SRP_LIFT = 0.6; // rad (signe : le domaine Alu s'écarte de la surface)
const SRP_FROM = MEMBRANE_VIEW.clone().multiplyScalar(3).addScaledVector(G, 3.6).addScaledVector(N, -1.2); // arrivée
// départ (côté opposé au panneau) : trajectoire courbe d'≈ 2,5 unités (reste dans le cadre, nommée), le long de la membrane (+G, à l'écart de Sec61
// dans l'image) en s'en éloignant de plus en plus (−N, côté cytosol), un peu en profondeur (elle passe au flou et
// ne devient pas l'objet le plus lumineux de l'image) ; elle s'estompe en partant (revue C5 : elle restait immobile
// devant Sec61 puis s'effaçait sur place ; D4)
const srpAway = (u, out) => out.copy(G).multiplyScalar(2.0 * u).addScaledVector(N, -(0.2 * u + 0.5 * u * u)).addScaledVector(MEMBRANE_VIEW, -0.6 * u);
// récepteur de la SRP : rotation propre autour de −N (corps hors de l'empreinte du ribosome)
const SR_YAW = 2.2;
const QSR = QM.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), SR_YAW));
/** Point d'ancrage du récepteur dans la membrane (membrane arrimée), calculé pour que son domaine NG touche celui de SRP54. */
const SR_BASE = SRP_NG.clone().addScaledVector(N, -HOVER_SR).sub(SR_ANCH.ngDomain.clone().applyQuaternion(QSR));
const SR_OUT = (() => { const d = SR_BASE.clone().sub(CENTER); d.addScaledVector(N, -d.dot(N)); return d.normalize(); })();
// Sec61 : la porte latérale (angle 0,3 rad du repère du facteur) tournée vers +G
export const Q61 = QM.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), 0.3));

// Peptide signal dans le canal (repère du canal, membrane arrimée) : région h en hélice dans la porte latérale,
// région n côté cytosol, région c en arc sous le canal, côté lumière, jusqu'au site de coupure (aa 24 | 25)
const HELIX = { u: 0.45, v: 0.05, r: 0.15, turn: (100 * Math.PI) / 180 };
// (arc par l'avant, −WD, en s'écartant de l'anneau : le site de coupure est hors de Sec61, du côté de la caméra)
const C_ARC = { r0: 0.62, r1: 1.05, z: 0.62, a0: Math.atan2(0.05, 0.45), end: -2.85 };
C_ARC.da = (C_ARC.end - C_ARC.a0) / 7;
const N_DIR = new THREE.Vector2(0.85, -0.53).normalize();
const POREBOTTOM_Z = 0.62;
/** Position (repère du canal) du résidu p du peptide signal inséré (p ≤ 24) ou du 1er résidu mûr (p = 25). */
function signalSlot(p) {
  const { n, h, c } = SIGNAL_REGIONS;
  if (p >= h.from && p <= h.to) {
    const i = p - h.from, z = -MEMBRANE_HALF + (2 * MEMBRANE_HALF * i) / (h.to - h.from);
    return [HELIX.u + HELIX.r * Math.cos(i * HELIX.turn), HELIX.v + HELIX.r * Math.sin(i * HELIX.turn), z];
  }
  if (p < h.from) {
    const j = h.from - p; // 1 … 6
    const r0 = [HELIX.u + HELIX.r, HELIX.v];
    // (vers le cytosol, en s'écartant de la membrane : la région n n'est pas dans la bicouche)
    return [r0[0] + 0.22 * j * N_DIR.x, r0[1] + 0.22 * j * N_DIR.y, -0.72 - 0.1 * j];
  }
  // région c (18–24) puis 25 : arc côté lumière, de la porte (côté +G) par l'avant (−WD) vers −G
  const i = p - c.from + 1;
  const a = C_ARC.a0 + i * C_ARC.da, r = C_ARC.r0 + ((C_ARC.r1 - C_ARC.r0) * i) / 7;
  return [r * Math.cos(a), r * Math.sin(a), C_ARC.z];
}
export const CUT_SITE = (off = 0) => {
  const a = signalSlot(SIGNAL.end), b = signalSlot(SIGNAL.end + 1);
  return chP((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, off);
};
// complexe signal peptidase : site actif au site de coupure, corps côté −G (hors de l'anneau de Sec61)
const SPC_ANCH = FACTOR_INFO.signalPeptidase.anchors;
const QSPC = (() => {
  const a = SPC_ANCH.activeSite, ang = Math.atan2(a.z, a.x);
  // le corps (origine) en arrière du site (+WD), un peu vers −G pour rester hors de l'anneau : vu de la coupe
  // (−WD, tournée de 15° vers −G), la chaîne passe devant le complexe et le site de coupure reste visible
  const dir = (105 * Math.PI) / 180;
  return QM.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), ang - (dir + Math.PI) + 0));
})();
// (site actif au contact du site de coupure, juste derrière et sous la chaîne vue de la coupe : la chaîne passe
// devant, la coupure et l'écart qui s'ouvre restent visibles au-dessus du complexe)
const SPC_POS = CUT_SITE(0).addScaledVector(WD, 0.3).addScaledVector(N, -0.32).sub(SPC_ANCH.activeSite.clone().applyQuaternion(QSPC));
const SPC_FROM = (() => { const d = SPC_POS.clone().sub(CENTER); d.addScaledVector(N, -d.dot(N)); return d.normalize().multiplyScalar(2.5); })();

// ── État (fonction pure de l'horloge commune g) ────────────────────────────────────────────────────────────────
/**
 * État de la scène à l'instant g (secondes depuis le début du chapitre 7).
 * hold : peptide signal tenu par SRP54 (pelote de sortie → pelote serrée) ; srp : arrivée, pivot du domaine Alu
 * (dock), départ ; off : distance de la membrane à sa place d'arrimage (approche + hauteur du ribosome au-dessus
 * de Sec61, hover) ; engage : peptide signal cédé par SRP54, engagé dans l'entrée du canal ; insert : insertion
 * du peptide signal en boucle ; gate : porte latérale qui s'ouvre ; plug : bouchon de Sec61 écarté ;
 * erf : arrivée d'eRF1·eRF3·GTP, accommodation d'eRF1, départ d'eRF3 ; release : hydrolyse de la liaison
 * chaîne–ARNt ; push : glissement de la chaîne libérée (résidus) ; split : séparation des sous-unités ; gone :
 * départ du ribosome ; spc : arrivée de la signal peptidase ; cut : coupure ; signalAway : peptide signal coupé
 * qui s'éloigne dans la membrane ; free : proinsuline qui s'écarte de la membrane.
 */
export function erState(g) {
  const el = elongAt(g);
  // transfert (Connolly 1991) : le ribosome se pose sur Sec61 et le peptide signal s'engage dans le canal, PUIS les
  // deux GTP sont hydrolysés, la SRP et son récepteur se séparent et la SRP repart
  const hover = HOVER_SR - (HOVER_SR - HOVER_TRANSFER) * ramp(g, 22.8, 25.0);
  const approach = APPROACH * (1 - ramp(g, 15.8, 21.0));
  const hydro = ramp(g, T8(S8.hydrolysis), T8(S8.hydrolysis + 1.4));
  const st = {
    g, el,
    hold: ramp(g, 5.6, 9.2),
    srp: { arrive: ramp(g, 2.0, 5.6), dock: ramp(g, 11.0, 13.6), leave: ramp(g, 25.6, 29.8), aside: ramp(g, 23.0, 25.0) }, // (départ dès l'engagement fini, ≈ 299,6 s ; aside : estompée une fois le ribosome posé sur Sec61, D4)
    sr: { bound: ramp(g, 19.6, 21.0), away: ramp(g, 26.2, 28.8) },
    engage: ramp(g, 24.6, 25.6), // (engagement plus vif : la SRP part dès qu'il est fini, à ≈ 299,6 s ; D4)
    hover, off: approach + hover,
    // membrane du RE lisible pendant l'approche (revue D5 passe 4 : voile ≈ 0,22 et deux liserés, 290–297 s), puis
    // rendue à son voile léger une fois le ribosome posé (gros plans de la coupe)
    erVeil: ramp(g, 13.0, 15.0) * (1 - ramp(g, 23.5, 26.0)),
    insert: ramp(g, 29.0, 38.0),
    gate: ramp(g, 28.8, 31.2),
    plug: ramp(g, 29.4, 32.4),
    mrnaBend: ramp(g, 11.0, 15.0),
    // chaîne du tunnel (après le peptide signal) désaturée tant que le sujet est la SRP, son récepteur et le peptide
    // signal ; elle redevient le sujet quand le canal s'ouvre (revue D5 passe 2)
    tunnelDim: ramp(g, 3.6, 5.0) * (1 - ramp(g, 27.0, 28.6)),
    erf: { arrive: Math.min(1, Math.max(0, (g - T8(S8.release)) / 1.5)), gtp: ramp(g, T8s(17.0), T8s(18.0)), off3: ramp(g, T8s(17.4), T8s(19.6)), accommodate: ramp(g, T8s(18.0), T8s(20.2)), leave: ramp(g, T8s(26.0), T8s(28.5)) },
    release: hydro,
    glow: ramp(g, T8(S8.hydrolysis - 0.4), T8(S8.hydrolysis + 0.4)) * (1 - ramp(g, T8(S8.hydrolysis + 2.6), T8(S8.hydrolysis + 3.4))),
    // la chaîne libérée coulisse dans le tunnel, puis dans Sec61 (plan élargi après l'hydrolyse)
    push: (CAP + 8) * ramp(g, T8s(23.2), T8s(26.2)),
    split: ramp(g, T8s(26.4), T8s(29.0)),
    gone: ramp(g, T8s(26.8), T8s(31.6)),
    spc: ramp(g, T8s(32.4), T8s(35.9)),
    // coupure : la signal peptidase au contact du site, un temps de calme, puis la brèche d'une perle s'ouvre
    // (brèche ouverte tôt dans l'étape, au moment où le site de coupure est nommé ; revue C5)
    cut: g >= T8s(38.0) ? 1 : 0,
    cutFlash: ramp(g, T8s(37.4), T8s(38.0)) * (1 - ramp(g, T8s(38.8), T8s(39.8))),
    signalAway: ramp(g, T8s(38.0), T8s(39.6)),
    spcLeave: ramp(g, T8s(42.6), T8s(45.4)),
    // peptide signal coupé : il reste dans la membrane, grisé et estompé (jamais effacé à l'écran)
    signalFade: ramp(g, T8s(41.6), T8s(44.0)),
    free: ramp(g, T8s(44.0), T8s(47.4)),
  };
  // chaîne : longueur (résidus synthétisés), glissement fractionnaire (transfert peptidyle, puis libération)
  st.chainLen = el.chain;
  st.stopAtA = g >= STOP_AT;
  return st;
}

// ── Chaîne : position de chaque résidu hors du tunnel ──────────────────────────────────────────────────────────
/**
 * Positions (monde) des résidus sortis du tunnel, pour la longueur fractionnaire vf (résidus synthétisés + glissement) :
 * pelote de sortie (fin du chapitre 6 : `spiralAt(o)`, chemin du chapitre 6 à o pas de la sortie), pelote tenue par
 * SRP54, puis boucle insérée dans Sec61 (signalSlot) et boucle de la partie mûre dans la lumière. Le résidu p (1-based,
 * préproinsuline) est à o = vf − CAP − p pas de la sortie. Renvoie positionAt(p, out), p réel (interpolation).
 */
export function outsideSlots(st, vf, spiralAt) {
  const off = st.off;
  const pE = vf - CAP;                       // rang (fractionnaire) du résidu à la sortie du tunnel
  const A = chP(0, 0, POREBOTTOM_Z, off);
  const lPore = A.distanceTo(EXIT);
  const sB = signalSlot(SIGNAL.end + 1);
  const B = chP(sB[0], sB[1], sB[2], off);
  // boucle de la partie mûre : de B (résidu 25) à A (bas du pore), longueur lam
  const lam = (pE - (SIGNAL.end + 1)) * SPAN - lPore;
  const loop = st.insert > 0 ? loopShape(B, A, lam, st.free, st.g) : null;
  const at = (p, P) => {
    const o = Math.max(0, pE - p);
    P.copy(spiralAt(o, _sp)).lerp(heldSlot(o, _h, st.engage), st.hold);
    if (st.insert > 0) {
      if (p <= SIGNAL.end) {
        const s = signalSlot(Math.max(1, Math.round(p)));
        chP(s[0], s[1], s[2], off, _s);
        // peptide signal coupé : il quitte la porte latérale vers la bicouche (au-delà de la porte, +G)
        // (brèche franche : une perle entière de vide entre Ala24 et Phe25)
        if (st.signalAway > 0) _s.addScaledVector(G, 0.42 * st.signalAway).addScaledVector(N, -0.12 * st.signalAway);
      } else if (o * SPAN <= lPore && st.push < CAP + 1) _s.copy(EXIT).addScaledVector(N, o * SPAN);
      else loop(1 - Math.max(0, o * SPAN - lPore) / Math.max(lam, 1e-6), _s);
      // cible côté lumière hors de l'anneau : passage par le canal (à la hauteur de la cible, rayon ≤ 0,4), puis
      // glissement latéral côté lumière ; jamais à travers la bicouche hors de Sec61. Mélange progressif selon le
      // rayon et la hauteur de la cible (continu quand la boucle change de forme)
      const c = channelCoords(_s, off);
      const w = clamp01((c.r - 0.4) / 0.15) * clamp01((c.z - MEMBRANE_HALF) / 0.1);
      _pa.copy(P).lerp(_s, st.insert);
      if (w > 0) {
        const k = Math.min(1, 0.4 / c.r);
        chP(c.u * k, c.v * k, c.z, off, _via);
        if (st.insert < 0.6) P.lerp(_via, st.insert / 0.6);
        else P.copy(_via).lerp(_s, (st.insert - 0.6) / 0.4);
        P.lerp(_pa, 1 - w);
      } else P.copy(_pa);
      // peptide signal en chemin vers sa place : à la hauteur de la bicouche, il reste dans l'anneau de Sec61
      // (ribosome posé sans jour : la pelote tenue est déjà au ras de la membrane). Ramené vers l'axe, en fondu
      // sur 0,05 au-delà de la bicouche (continu)
      if (p <= SIGNAL.end) {
        // (rayon permis : celui de sa place si elle est dans la bicouche : la place elle-même n'est jamais déplacée)
        const q = channelCoords(P, off), qs = channelCoords(_s, off);
        const rMax = Math.abs(qs.z) < MEMBRANE_HALF + 0.05 ? Math.max(0.58, qs.r) : 0.58;
        const kz = clamp01((MEMBRANE_HALF + 0.05 - Math.abs(q.z)) / 0.05);
        if (kz > 0 && q.r > rMax) { const k = 1 - kz * (1 - rMax / q.r); chP(q.u * k, q.v * k, q.z, off, P); }
      }
    }
    return P;
  };
  const pts = new Map();
  for (let p = 1; p <= Math.floor(pE); p++) pts.set(p, at(p, new THREE.Vector3()));
  // liaisons bornées (revue C5, D4) : pendant l'insertion, le résidu 25 en chemin vers sa place, puis une boucle plus
  // courte que la corde B–A, étiraient une liaison en bâtonnet droit d'≈ 5 perles à travers Sec61 (305–314 s). La
  // région c du peptide signal et la boucle de la lumière (libres) cèdent ; l'hélice, le canal et le tunnel (fixés)
  // ne bougent pas. Sans liaison trop longue, rien ne change. Liaison coupée par la signal peptidase : non bornée.
  if (st.insert > 0) {
    const free = (p) => p >= SIGNAL_REGIONS.c.from && (p <= SIGNAL.end || (Math.max(0, pE - p) * SPAN > lPore || st.push >= CAP + 1));
    boundLinks(pts, Math.floor(pE), free, st.cut ? SIGNAL.end : -1);
  }
  const edge = at(pE, new THREE.Vector3());
  return (p, out) => {
    if (p >= pE) return out.copy(edge);
    const q = Math.max(1, p), p0 = Math.floor(q), f = q - p0;
    const a = pts.get(p0) ?? edge;
    const b = p0 + 1 <= Math.floor(pE) ? pts.get(p0 + 1) : edge;
    // (dernier intervalle : du dernier résidu entier au bord, à la sortie du tunnel)
    const span = p0 + 1 <= Math.floor(pE) ? 1 : Math.max(1e-6, pE - p0);
    return out.copy(a).lerp(b, Math.min(1, f / span));
  };
}
const _sp = new THREE.Vector3(), _srpAway = new THREE.Vector3();
/** Distance maximale entre deux résidus voisins (centres), en pas d'acide aminé. */
const LINK_MAX = 1.5 * SPAN;
const _bl = new THREE.Vector3();
/**
 * Bornage des liaisons : projection itérée (passes alternées, nombre fixe : fonction pure des positions) ; une paire
 * (p, p + 1) plus longue que LINK_MAX est raccourcie en déplaçant le ou les résidus libres. skip : paire non bornée.
 */
function boundLinks(pts, n, free, skip) {
  for (let pass = 0; pass < 16; pass++) {
    for (let k = 1; k < n; k++) {
      const p = pass % 2 === 0 ? k : n - k;
      if (p === skip) continue;
      const a = pts.get(p), c = pts.get(p + 1);
      if (!a || !c) continue;
      const d = a.distanceTo(c);
      if (d <= LINK_MAX) continue;
      const fa = free(p), fc = free(p + 1);
      if (!fa && !fc) continue;
      const wa = fa && fc ? 0.5 : fa ? 1 : 0, ex = d - LINK_MAX;
      _bl.subVectors(c, a).multiplyScalar(1 / d);
      a.addScaledVector(_bl, ex * wa);
      c.addScaledVector(_bl, -ex * (1 - wa));
    }
  }
}
const _h = new THREE.Vector3(), _s = new THREE.Vector3(), _via = new THREE.Vector3(), _pa = new THREE.Vector3();
/**
 * Pelote serrée tenue par le domaine M de SRP54 : axe le long de G, juste au-delà de la sortie du tunnel.
 * engage (0..1) : SRP54 la cède, elle s'engage dans l'entrée côté cytosol de Sec61 (resserrée, sur l'axe du canal).
 */
function heldSlot(o, out, engage = 0) {
  const phi = o * 0.95;
  const w = engage * sm(Math.min(1, o / 5)), k = 1 - 0.4 * w;
  return out.copy(EXIT).addScaledVector(N, 0.36 - 0.24 * Math.cos(phi) + 0.4 * w).addScaledVector(WD, k * 0.24 * Math.sin(phi)).addScaledVector(G, k * (-0.28 + 0.56 * Math.min(1, o / 23)));
}
/**
 * Boucle de la partie mûre dans la lumière, de B (t = 0) à A (t = 1), de longueur lam : épingle qui descend dans la
 * lumière (le long de N), s'élargit à mesure qu'elle s'allonge (échelle κ réglée par dichotomie sur la longueur).
 * Ovale plus haut que large (il tient aussi sur un écran étroit), tracé irrégulier, légère agitation (fonction de g).
 */
// Profil de la boucle (amplitudes le long de N, G et WD) : sur écran étroit, plus haute que large et plus profonde
// (WD, le long de la visée, vers la caméra : la partie profonde ne passe pas dans le brouillard) : même longueur de chaîne, boucle plus compacte à l'écran, cadrée sans reculer dans le
// brouillard (revue C5). Réglé par la mise en page (setLoopProfile, avant le calcul des plans) ; l'état reste une
// fonction pure du temps pour une mise en page donnée.
const LOOP_WIDE = Object.freeze({ n: 4.0, g: 2.0, wd: 1.6 }), LOOP_NARROW = Object.freeze({ n: 2.8, g: 1.2, wd: -2.6 });
// irrégularité fixe (déterministe) du tracé : boucle penchée d'un côté, un flanc plus bombé ; avant, un cercle presque
// parfait, « collier » (revue D5 passe 4 suite). Aux deux bouts, le terme en N reste positif (pas de traversée de la
// membrane) : |0,45 sin 2θ sin θ/2| < n (1 − cos θ)/2 près de θ = 0 et 2π
const LOOP_IRREG = Object.freeze({ n: 0.45, g: 0.4 });
let loopProfile = LOOP_WIDE;
export function setLoopProfile(narrow) { loopProfile = narrow ? LOOP_NARROW : LOOP_WIDE; }
function loopShape(B, A, lam, free, g = 0) {
  const LP = loopProfile;
  const chord = B.distanceTo(A);
  const pt = (t, k, out) => {
    const th = 2 * Math.PI * t;
    const env = Math.sin(th / 2), a = 0.07 * Math.min(1, k * 2);
    out.copy(B).lerp(A, t)
      .addScaledVector(N, LP.n * k * (1 - Math.cos(th)) / 2 + 0.25 * k * Math.sin(3 * th) * env + LOOP_IRREG.n * k * Math.sin(2 * th) * env + a * Math.sin(4 * th + 0.9 * g) * env)
      .addScaledVector(G, -LP.g * k * Math.sin(th) + 0.3 * k * Math.sin(2 * th) * (1 - Math.cos(th)) / 2 + LOOP_IRREG.g * k * Math.sin(3 * th + 0.6) * env + a * Math.sin(3 * th + 0.7 * g + 1) * env)
      .addScaledVector(WD, LP.wd * k * Math.sin(1.5 * th) * env + 0.2 * k * Math.sin(2.5 * th) + a * Math.sin(5 * th + 1.1 * g + 2) * env);
    // proinsuline libre : elle s'écarte de la membrane, en se resserrant
    if (free > 0) out.addScaledVector(N, 0.45 * free * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 0.15 * free);
    return out;
  };
  const len = (k) => { let s = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(); pt(0, k, a); for (let i = 1; i <= 48; i++) { pt(i / 48, k, b); s += a.distanceTo(b); a.copy(b); } return s; };
  let k = 0;
  if (lam > chord) {
    let lo = 0, hi = 1.6;
    for (let it = 0; it < 18; it++) { const m = (lo + hi) / 2; if (len(m) < lam) lo = m; else hi = m; }
    k = lo;
  }
  // abscisse curviligne : t ↦ point à la fraction t de la longueur
  const M = 48, cum = [0], P = [pt(0, k, new THREE.Vector3())];
  for (let i = 1; i <= M; i++) { P.push(pt(i / M, k, new THREE.Vector3())); cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1])); }
  const total = cum[M] || 1;
  return (t, out) => {
    const target = clamp01(t) * total;
    let i = 1;
    while (i < M && cum[i] < target) i++;
    const f = (target - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
    return out.copy(P[i - 1]).lerp(P[i], clamp01(f));
  };
}

// ── ARNm : la partie 5′, hors du ribosome, s'écarte de la membrane ─────────────────────────────────────────────
const RNA_DIR = v3(1, 0, 0);
const RNA_AWAY = N.clone().negate().addScaledVector(RNA_DIR, -N.clone().negate().dot(RNA_DIR)).normalize();
/** Chemin de l'ARNm : droit (chapitre 6), puis, à `bend`, la partie 5′ au-delà de xb se courbe vers le cytosol. */
function rnaPath(bend) {
  const x0 = ntX(0), xb = RIB.x - 4.2, R = 4.5;
  return new Path((s, out) => {
    const x = x0 + s;
    out.set(x, 0, 0);
    if (bend > 0 && x < xb) {
      const d = xb - x, a = Math.min(d / R, Math.PI / 2);
      const along = R * Math.sin(a) + Math.max(0, d - R * Math.PI / 2) * 0;
      const across = R * (1 - Math.cos(a)) + Math.max(0, d - (R * Math.PI) / 2);
      const bent = _rb.set(xb - along, 0, 0).addScaledVector(RNA_AWAY, across);
      out.lerp(bent, bend);
    }
    return out;
  });
}
const _rb = new THREE.Vector3();

// ── Construction ───────────────────────────────────────────────────────────────────────────────────────────────
export const N_RNA = MRNA.length;
const RNA6 = 300; // ARNm dessiné au chapitre 6 (06-elongation.js)
/** ARNt utilisés : le porteur du chapitre 6 (codon 59), ceux des cycles, ceux de la fin. */
const TRNA_CODONS = [SIGNAL_OUT_CODON, ...CYCLES.filter((c) => c.d > 0).map((c) => c.k + 1), ELL_TO];

/**
 * Scène du RE. lumenOnly : chaîne et environnement seulement (chapitre 9 : le ribosome est parti) ; chainFolded :
 * positions repliées de la chaîne (tableau de Vector3 lu à chaque image, voir createPolypeptide).
 */
export function buildErScene(style, opts = {}) {
  const it = buildErSceneSteps(style, opts);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

/**
 * Même construction, par étapes (générateur : une molécule par pas) : le chapitre 7 la mène dans prepare(), par
 * tranches de quelques millisecondes pendant la fin du chapitre 6 (gel de 145 ms à 267,9 s quand elle était faite
 * d'un bloc ; revue D4). Le résultat est identique à buildErScene (mêmes graines, même ordre).
 */
export function* buildErSceneSteps(style, { srp = true, release = true, membrane = true, lumenOnly = false, chainFolded } = {}) {
  if (lumenOnly) return buildLumenScene(style, { membrane, chainFolded });
  const sequence = SEQUENCES.mrna.seq.slice(0, N_RNA);
  const segments = [
    { id: 'utr5', type: 'utr5', from: MRNA.utr5.start, to: MRNA.utr5.end },
    { id: 'cds', type: 'cds', from: MRNA.cds.start, to: MRNA.cds.end },
    { id: 'utr3', type: 'utr3', from: MRNA.utr3.start, to: N_RNA },
  ];
  // mêmes graines et même chemin qu'aux chapitres 5 et 6 : les nucléotides communs sont posés à l'identique
  const rna = createRna(style, { sequence, segments, cap: true, path: straightPath([ntX(0), 0, 0], [1, 0, 0], (N_RNA - 1) * NT_SPACING), pickKey: 'molecules.items.mrna', seed: 1501 });
  yield;
  const rib = createRibosome(style, { seed: 1502, cutaway: { view: [...RIBO_VIEW] } });
  rib.group.position.copy(RIB);
  yield;
  const trnas = new Map();
  for (const n of new Set(TRNA_CODONS)) {
    const t = trnaFor(n);
    const tr = createTrna(style, { ...TRNA_LOOK, codon: t.codon, anticodon: t.mature, withEef1a: true, seed: 1600 + n });
    tr.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; });
    trnas.set(n, tr);
    yield;
  }
  const ef2 = createEef2(style, { seed: 1801, dense: true });
  ef2.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; });
  yield;
  const chain = createErChain(style, chainFolded);
  yield;
  // centre peptidyl-transférase (lueur de l'ARNr, pendant l'hydrolyse par eRF1)
  const ptc = style.mesh(new THREE.IcosahedronGeometry(1, 3), 'rrna');
  ptc.name = 'er:ptc';
  ptc.renderOrder = 1.6;
  ptc.position.copy(W(L.ptc)).add(v3(0, 0.04, -0.2));
  const mol = new THREE.Group();
  mol.add(rna.group, rib.group, ef2.group, chain.group, ptc);
  for (const t of trnas.values()) mol.add(t.group);
  // lentille des segments (chapitre 6) : l'acide aminé porté prend la teinte du segment lu
  for (const [n, t] of trnas) {
    const mesh = t.group.getObjectByName('trna:aminoAcid');
    const role = REGION_ROLE[codon(n).region];
    const mat = style.material(role, { ...aminoAcidOptions(AA_SHAPE[aminoAcidClass(t.aminoAcid)]), finish: TRNA_LOOK.aminoAcidFinish });
    mesh.material.uniforms.uColor.value.copy(mat.uniforms.uColor.value);
    mesh.userData.role = role;
    mat.dispose();
  }
  const shade = new Map();
  for (const [n, t] of trnas) {
    const m = t.group.getObjectByName('trna:body');
    shade.set(n, { mesh: m, actor: m.material.uniforms.uColor.value.clone(), known: style.color('trna', { emphasis: 'known' }) });
  }
  const sc = { rna, rib, trnas, ef2, chain, ptc, mol, shade };
  yield;
  if (srp) {
    sc.srp = createFactor(style, 'srp', { seed: 1901 });
    mol.add(sc.srp.group);
    yield;
  }
  if (release) {
    sc.erf1 = createFactor(style, 'erf1', { seed: 1911, dense: true });
    sc.erf3 = createFactor(style, 'erf3', { seed: 1912, dense: true });
    for (const f of [sc.erf1, sc.erf3]) f.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; });
    mol.add(sc.erf1.group, sc.erf3.group);
    yield;
  }
  yield* buildEnvSteps(style, sc, membrane);
  return sc;
}

/** Chaîne de la préproinsuline (même graine aux chapitres 7, 8 et 9 : mêmes perles, même agitation). */
const createErChain = (style, folded) => createPolypeptide(style, { sequence: SEQUENCES.preproinsulin.seq.slice(0, PREPRO_LENGTH), firstPrepro: 1, seed: 1802, opaque: true, ...(folded && { folded }) });

/** Chaîne et environnement seuls (raccord exact avec la fin du chapitre 8). */
function buildLumenScene(style, { membrane, chainFolded }) {
  const chain = createErChain(style, chainFolded);
  const mol = new THREE.Group();
  mol.add(chain.group);
  const sc = { chain, mol, lumenOnly: true };
  buildEnv(style, sc, membrane);
  return sc;
}

function buildEnv(style, sc, membrane) {
  const it = buildEnvSteps(style, sc, membrane);
  while (!it.next().done);
}
function* buildEnvSteps(style, sc, membrane) {
  // environnement : membrane du RE, Sec61 (avec son bouchon), récepteur de la SRP, signal peptidase
  const env = new THREE.Group();
  env.name = 'er:environment';
  if (membrane) {
    // citerne : centre local (0, surfaceY(0), 0) sur le centre de Sec61 ; zone d'arrimage laissée libre
    sc.er = createErMembrane(style, { size: 26, ribosomes: 6, seed: 707, avoid: [{ center: [0, 0], radius: 7.5 }], section: { z: 0, gap: 0.8 } });
    sc.er.group.quaternion.copy(QM);
    sc.er.group.position.copy(CENTER).sub(v3(0, sc.er.surfaceY(0), 0).applyQuaternion(QM));
    env.add(sc.er.group);
    yield;
    // Sec61 : coque translucide dessinée AVANT la chaîne (les résidus dans le canal gardent leur teinte), sa
    // profondeur écrite après ; les deux hélices de la porte latérale à part (elles s'écartent)
    sc.sec61 = createFactor(style, 'sec61Core', { seed: 1921, seeThrough: true });
    sc.sec61.group.quaternion.copy(Q61);
    sc.sec61.group.position.copy(CENTER);
    sc.gateRods = SEC61_GATE_RODS.map((k) => {
      const h = sec61Rod(k), a = v3(...h.a), b = v3(...h.b);
      const m = style.mesh(new THREE.CapsuleGeometry(h.radius, a.distanceTo(b), 4, 10), 'sec61', { seeThrough: true });
      m.name = `sec61:gate${k}`;
      m.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
      const ang = (k / 10) * Math.PI * 2 + 0.3, side = k < 5 ? 1 : -1;
      // ouverture : vers l'extérieur de l'anneau et en s'écartant de la porte
      m.userData.rest = a.clone().add(b).multiplyScalar(0.5);
      m.userData.open = v3(Math.cos(ang), 0, Math.sin(ang)).multiplyScalar(0.12).add(v3(-Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(0.11 * side));
      sc.sec61.mesh.parent.add(m);
      return m;
    });
    for (const m of [sc.sec61.mesh, ...sc.gateRods]) {
      m.renderOrder = -0.5;
      for (const c of m.children) if (c.userData.depthProxy) c.renderOrder = 1.2;
    }
    env.add(sc.sec61.group);
    yield;
    // bouchon : courte hélice (opaque, plus sombre que la coque) qui ferme le canal côté lumière ; le peptide signal
    // l'écarte, hors de l'anneau, côté lumière
    sc.plug = style.mesh(new THREE.CapsuleGeometry(0.1, 0.24, 4, 10), 'sec61', { dense: true });
    sc.plug.name = 'sec61:plug';
    sc.plug.quaternion.setFromUnitVectors(v3(0, 1, 0), G);
    env.add(sc.plug);
    sc.sr = createFactor(style, 'srpReceptor', { seed: 1931 });
    sc.sr.group.quaternion.copy(QSR);
    env.add(sc.sr.group);
    yield;
    sc.spc = createFactor(style, 'signalPeptidase', { seed: 1941 });
    sc.spc.group.quaternion.copy(QSPC);
    env.add(sc.spc.group);
  }
  sc.env = env;
}

export function disposeErScene(sc) {
  for (const k of ['rna', 'rib', 'ef2', 'chain', 'srp', 'erf1', 'erf3', 'er', 'sec61', 'sr', 'spc']) sc[k]?.dispose();
  for (const t of sc.trnas?.values() ?? []) t.dispose();
  if (sc.ptc) disposeObject(sc.ptc);
  if (sc.plug) disposeObject(sc.plug);
}

// ── Pose (fonction pure de l'état) ─────────────────────────────────────────────────────────────────────────────
const E_EXIT = v3(-0.3, 1.7, 2.7);
const AT_FRONT = v3(0.12, 0, 0.35);
const EEF2_AWAY = v3(1.6, 0.9, 2.4);
const ERF3_AWAY = v3(1.8, 1.2, 2.2);
const ERF3_VEIL = 0.6; // opacité relative d'eRF3 (fondu propre, setPresence) : eRF1 visible au travers
const RIB_AWAY = N.clone().negate().multiplyScalar(5).addScaledVector(MEMBRANE_VIEW, -1.5);
/** Déplacement de la 40S (avec l'ARNm et l'ARNt) qui quitte la membrane (recyclage), à l'instant g ; la 60S reste. */
export const ribAway = (g, out = new THREE.Vector3()) => out.copy(RIB_AWAY).multiplyScalar(sm(erState(g).gone));
const X = v3(1, 0, 0), DOWN = v3(0, -1, 0);
const _away = new THREE.Vector3();
const _q = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e2 = new THREE.Vector3();

function cyclePose(el) {
  const u = el.translocate / 3;
  const exit = E_EXIT.clone().multiplyScalar(el.eExit);
  const pAc = L.anticodon.P.clone().lerp(L.anticodon.E, u).add(exit);
  const pCca = L.cca.P.clone().lerp(L.cca.E, u).add(exit);
  const d = aSiteDelivery({ arrive: el.arrive, accommodate: el.accommodate }, L);
  const aAc = d.anticodon.clone().lerp(L.anticodon.P, u);
  const aCca = d.cca.clone().lerp(L.cca.P, u).addScaledVector(AT_FRONT, sm(el.arrive) * (1 - sm(el.accommodate)));
  return { u, pAc, pCca, aAc, aCca, d };
}

/** Pose la scène dans l'état st (fonction pure de st). Renvoie les états utiles aux étiquettes (ms, cs, …). */
export function poseEr(sc, st, ctx) {
  const motion = ctx.motion;
  const time = CLOCK0 + st.g;
  const el = st.el;
  const out = { st };
  // ribosome : arrimé, puis ses sous-unités se séparent (recyclage) : la 40S quitte la membrane avec l'ARNm et
  // l'ARNt ; la 60S reste liée au translocon (Seiser et Nicchitta 2000), puis s'estompe (§7.1 n° 37)
  const away = sm(st.gone);
  sc.rib.group.position.copy(RIB);
  sc.rib.update({ time, motion, assembly: 1 - 0.75 * st.split });
  sc.rib.large.position.set(0, 0, 0);
  sc.rib.large.quaternion.identity();
  sc.rib.small.position.addScaledVector(RIB_AWAY, away);
  _away.copy(RIB_AWAY).multiplyScalar(away);
  const riboGone = st.gone >= 1;
  // (effacée avant le plan de la lumière : elle ne finit pas sous la barre de lecture)
  const kRib = 1 - sm((st.gone - 0.45) / 0.3);
  out.kSmall = kRib;
  // (la 60S reste un sujet jusqu'à la fin de l'étape du recyclage, puis s'efface ; revue C5)
  out.kLarge = 1 - sm((st.gone - 0.72) / 0.28);
  for (const o of [sc.rib.small, sc.rna.group]) ctx.style.setPresence(o, kRib);
  ctx.style.setPresence(sc.rib.large, out.kLarge);
  sc.rib.group.visible = !riboGone;
  // ARNm
  const pc = AUG_CENTER + el.shift;
  const ms = {
    // les 300 premiers nucléotides du chapitre 6, puis la suite jusqu'à l'extrémité 3′ (hors champ)
    visible: RNA6 + (N_RNA - RNA6) * ramp(st.g, 5, 9),
    time, motion, cap: 1, wiggle: 0.02, still: [pc - 15, pc + 15], shift: el.shift, dim: ['utr5', 'utr3'],
    path: rnaPath(st.mrnaBend), highlight: { start: pCenter(Math.min(STOP_N, el.k + 1 + (el.translocate >= 3 ? 1 : 0))) - 1, length: 3, amount: 1 },
  };
  sc.rna.update(ms);
  sc.rna.group.position.copy(_away);
  sc.rna.group.visible = !riboGone;
  out.ms = ms;

  // ARNt : porteur du site P, arrivant au site A
  const o = cyclePose(el);
  for (const t of sc.trnas.values()) t.group.visible = false;
  const carrierN = el.k, incomingN = el.k + 1;
  const carrier = sc.trnas.get(carrierN) ?? null;
  const incoming = sc.trnas.get(incomingN) ?? null;
  // (repos, cycle achevé : l'arrivant est au site P, le porteur est parti)
  if (carrier && el.eExit < 1) {
    carrier.group.position.copy(W(o.pAc));
    carrier.group.quaternion.copy(trnaPose(o.pAc, o.pCca, trnaElbowAt(o.pAc, L, _e2), _q));
    carrier.update({ time, motion, charged: el.transferred ? 0 : 1, peptidyl: el.transferred ? 0 : 1, eef1a: 0, visible: 1 - sm((el.eExit - 0.2) / 0.35), ...(el.eExit > 0 ? {} : { anticodonAxis: X, anticodonDown: DOWN }) });
    carrier.group.visible = true;
  }
  // l'ARNt du site P à la terminaison reste en place (désacylé après l'hydrolyse)
  if (incoming && el.arrive > 0.001) {
    incoming.group.position.copy(W(o.aAc)).add(_away);
    incoming.group.quaternion.copy(trnaPose(o.aAc, o.aCca, trnaElbowAt(o.aAc, L, _e2), _q));
    const peptidyl = el.transferred && st.release < 0.5 ? 1 : 0;
    incoming.update({ time, motion, charged: el.transferred ? (st.release >= 0.5 ? 0 : 1) : 1, peptidyl, eef1a: el.eef1a, visible: sm(el.arrive / 0.15) * kRib, anticodonAxis: X, anticodonDown: DOWN });
    incoming.group.visible = !riboGone;
  }
  for (const [n, h] of sc.shade) {
    const k = n === carrierN && el.transferred ? sm((st.g - (CYCLES[el.cycle]?.steps[4][1] ?? -10)) / 0.6) : n === incomingN && st.release >= 0.5 ? sm((st.release - 0.5) / 0.5) : 0;
    h.mesh.material.uniforms.uColor.value.copy(h.actor).lerp(h.known, k);
  }
  // eEF2
  sc.ef2.group.visible = el.eef2 > 0.01;
  if (sc.ef2.group.visible) {
    sc.ef2.group.position.copy(W(L.anticodon.A)).add(_a.set(0.15, 0.1 + 0.6 * (1 - o.u), 0.35)).addScaledVector(EEF2_AWAY, 1 - el.eef2);
    sc.ef2.update({ time, motion, visible: el.eef2 });
  }
  // eRF1·eRF3·GTP : arrive au site A (gabarit d'un ARNt), eRF3 part après l'hydrolyse du GTP, eRF1 s'accommode
  // (motif GGQ au centre peptidyl-transférase) ; eRF1 part avec le recyclage
  if (sc.erf1) {
    const e = st.erf;
    const on = e.arrive > 0.001 && !riboGone;
    sc.erf1.group.visible = sc.erf3.group.visible = on;
    if (on) {
      // arrivée : dès le début de l'étape, depuis un point proche du champ (60 % du trajet), en décélérant (≈ 1,5 s,
      // comme la SRP) ; aSiteDelivery lisse l'avancée (smoothstep) : on lui passe l'inverse de l'avancée voulue
      const goal = e.arrive > 0 ? 0.6 + 0.4 * (1 - (1 - e.arrive) ** 3) : 0;
      const aEff = goal > 0 ? 0.5 - Math.sin(Math.asin(1 - 2 * goal) / 3) : 0;
      const d = aSiteDelivery({ arrive: aEff, accommodate: e.accommodate }, L);
      const ac = d.anticodon.clone(), top = d.cca.clone().addScaledVector(AT_FRONT, sm(e.arrive) * (1 - sm(e.accommodate)));
      sc.erf1.group.position.copy(W(ac)).add(_away);
      sc.erf1.group.quaternion.copy(trnaPose(ac, top, d.elbowHint, _q));
      sc.erf1.update({ time, motion, visible: sm(e.arrive / 0.2) });
      ctx.style.setPresence(sc.erf1.group, (1 - sm(e.leave)) * kRib);
      sc.erf1.group.updateMatrixWorld(true);
      const site = sc.erf1.group.localToWorld(sc.erf1.anchor('erf3Site', undefined, _b));
      sc.erf3.group.position.copy(site).sub(_c.copy(FACTOR_INFO.erf3.anchors.erf1Site).applyQuaternion(sc.erf1.group.quaternion)).addScaledVector(ERF3_AWAY, sm(e.off3));
      sc.erf3.group.quaternion.copy(sc.erf1.group.quaternion);
      sc.erf3.update({ time, motion, visible: 1 });
      // (eRF3, posé devant eRF1 vu de la caméra, le cachait : voilé, eRF1 se lit au travers ; revue D5, 337–343 s)
      sc.erf3.group.userData.fade = ERF3_VEIL;
      // (mouvement réduit : plan fixe, eRF3 qui part passe flou devant eRF1 : il s'efface plus tôt ; revue C5)
      ctx.style.setPresence(sc.erf3.group, ctx.reducedMotion ? 1 - sm(e.off3 / 0.35) : 1 - sm((e.off3 - 0.3) / 0.7));
      sc.erf3.group.visible = e.off3 < 1;
    }
  }
  sc.ptc.visible = st.glow > 0.01;
  sc.ptc.scale.setScalar(0.12 * Math.max(st.glow, 1e-3));
  sc.mol.updateMatrixWorld(true);

  // SRP : arrive, serre le peptide signal (domaine M), pivote (domaine Alu au site des facteurs), puis repart
  if (sc.srp) {
    const s = st.srp;
    const on = s.arrive > 0.001 && s.leave < 1;
    sc.srp.group.visible = on;
    if (on) {
      const lift = SRP_LIFT * (1 - sm(s.dock)) * (1 - 0) + SRP_LIFT * 0.6 * sm(s.leave);
      const qFrom = _q.setFromAxisAngle(SRP_PIVOT_AXIS, lift);
      const tilt = new THREE.Quaternion().setFromAxisAngle(G, 0.9 * (1 - sm(s.arrive)));
      sc.srp.group.quaternion.copy(tilt).multiply(qFrom);
      sc.srp.group.position.copy(SRP_M).addScaledVector(SRP_FROM, 1 - sm(s.arrive)).add(srpAway(s.leave, _srpAway));
      sc.srp.update({ time, motion, visible: 1 });
      // (ribosome posé sur Sec61 : la SRP, devant le canal et la plus claire de l'image, passe au second plan)
      ctx.style.setPresence(sc.srp.group, Math.min(sm(s.arrive / 0.4), (1 - 0.45 * s.aside) * (1 - sm((s.leave - 0.7) / 0.3))));
    }
  }

  poseErEnv(sc, st, ctx);

  // chaîne naissante : extrémité C au PTC (ARNt porteur), tunnel, puis dehors (pelotes, boucle dans Sec61)
  const tipOf = (t, outV) => t.group.localToWorld(t.anchor('aminoAcid', undefined, outV));
  let attach, shift = 0;
  const pTrna = el.transferred ? incoming : carrier;
  if (!pTrna || !pTrna.group.visible) attach = W(L.cca.P);
  else if (!el.transferred && el.transfer > 0 && incoming && el.arrive > 0.001) {
    shift = sm(el.transfer);
    attach = tipOf(carrier, _a).lerp(tipOf(incoming, _b), shift);
  } else attach = tipOf(pTrna, _a);
  const cs = chainState(st, attach, shift, motion);
  out.posAt = cs.posAt;
  delete cs.posAt;
  sc.chain.update(cs);
  sc.chain.group.visible = cs.visible > 0;
  out.cs = cs;
  out.attach = attach;
  sc.mol.updateMatrixWorld(true);
  return out;
}

/**
 * État de la chaîne (createPolypeptide) pour l'état st : extrémité C en `attach`. Fonction pure. Une fois le
 * ribosome parti, attach = W(L.cca.P) et shift = 0 (fin du chapitre 8, début du chapitre 9).
 */
export function chainState(st, attach = W(L.cca.P), shift = 0, motion = 1) {
  const { path, tunnelLen, posAt } = chainPath(st, attach, shift);
  const signalFade = st.signalFade;
  return {
    time: CLOCK0 + st.g, motion, anchor: 'cTerminus', visible: st.chainLen, shift: shift + st.push, path,
    tunnel: { length: tunnelLen, capacity: CAP, head: 2, headSpacing: AA_SPACING * 1.5 }, wiggle: 0.01, colorBy: 'region',
    cut: st.cut ? [SIGNAL.end] : [],
    // (peptide signal coupé : grisé, perles un peu réduites ; il reste à l'écran, dans la membrane)
    hide: signalFade > 0 ? [{ from: SIGNAL.start, to: SIGNAL.end, amount: 0.3 * signalFade }] : [],
    dim: [
      ...(signalFade > 0 ? [{ from: SIGNAL.start, to: SIGNAL.end, amount: 0.75 * signalFade }] : []),
      ...(st.tunnelDim > 0 ? [{ from: SIGNAL.end + 1, to: PREPRO_LENGTH, amount: st.tunnelDim, desat: TUNNEL_DIM.desat, dark: TUNNEL_DIM.dark }] : []),
    ],
    posAt,
  };
}

/** Environnement (membrane, Sec61, récepteur, signal peptidase) dans l'état st. */
export function poseErEnv(sc, st, ctx) {
  const motion = ctx.motion, time = CLOCK0 + st.g;
  // environnement : la membrane s'approche (mouvement relatif), puis reste en place
  if (sc.er) {
    sc.env.position.copy(N).multiplyScalar(st.off);
    sc.er.update({ time, motion, veil: st.erVeil ?? 0, dim: st.erDim ?? 0 });
    sc.sec61.update({ time, motion: motion * 0.5 });
    // bouchon : au centre du canal, poussé côté lumière et de côté quand le peptide signal s'insère
    chP(0, 0, 0.12, 0, sc.plug.position).addScaledVector(N, 0.62 * st.plug).addScaledVector(WD, 0.42 * st.plug).addScaledVector(G, -0.35 * st.plug);
    for (const m of sc.gateRods) m.position.copy(m.userData.rest).addScaledVector(m.userData.open, sm(st.gate));
    // récepteur : apparié à SRP54 (domaines NG), puis, le GTP hydrolysé, il s'écarte dans la membrane
    sc.sr.group.position.copy(SR_BASE).addScaledVector(SR_OUT, 2.6 * sm(st.sr.away));
    sc.sr.update({ time, motion: motion * 0.6 });
    ctx.style.setPresence(sc.sr.group, 1 - sm((st.sr.away - 0.5) / 0.5));
    sc.sr.group.visible = st.sr.away < 1;
    // signal peptidase : arrive dans la membrane (de côté), au contact du site de coupure
    // (la coupure faite, elle s'écarte dans la membrane et laisse voir l'extrémité N de la proinsuline)
    // (montrée, donc nommée dans « Dans la scène », quand elle se devine : fondu depuis 0 à partir de là ; revue C5)
    sc.spc.group.visible = st.spc > 0.3 && st.spcLeave < 1;
    sc.spc.group.position.copy(SPC_POS).addScaledVector(SPC_FROM, 1 - sm(st.spc) + 1.2 * sm(st.spcLeave));
    sc.spc.update({ time, motion: motion * 0.5 });
    ctx.style.setPresence(sc.spc.group, Math.min(sm((st.spc - 0.3) / 0.4), 1 - sm((st.spcLeave - 0.3) / 0.7)));
    sc.env.updateMatrixWorld(true);
  }
}

/**
 * Chemin de la chaîne naissante pour l'état st (fonction pure) : extrémité C en `attach` (extrémité CCA de l'ARNt
 * porteur), point intermédiaire, tunnel de la 60S, puis, hors du ribosome, la pelote du chapitre 6 (chemin identique
 * tant que rien ne change), les pelotes et la boucle d'outsideSlots. shift : glissement du transfert peptidyle.
 * @returns {{ path, tunnelLen, vf, posAt }}
 */
export function chainPath(st, attach, shift = 0) {
  const tun = L.tunnel.map(W);
  const exitPt = tun[tun.length - 1];
  const nrm = exitPt.clone().sub(tun[tun.length - 2]).normalize();
  const side = v3(-1, 0, 0).addScaledVector(nrm, nrm.x).normalize();
  const bin = new THREE.Vector3().crossVectors(nrm, side);
  const outside = [exitPt.clone().addScaledVector(nrm, 0.5)];
  for (let j = 1; j <= 40; j++) {
    const a = j * 0.45;
    const axis = exitPt.clone().addScaledVector(nrm, 0.5 + a * 0.12).addScaledVector(side, a * 0.08);
    outside.push(axis.addScaledVector(side, Math.sin(a) * 0.55).addScaledVector(bin, (Math.cos(a) - 1) * 0.55));
  }
  const mid = attach.clone().lerp(tun[0], 0.5);
  const path6 = [attach.clone(), mid, ...tun, ...outside];
  let tunnelLen = 0;
  for (let i = 1; i <= tun.length + 1; i++) tunnelLen += path6[i].distanceTo(path6[i - 1]);
  const vf = st.chainLen + shift + st.push;
  // fin du chapitre 6, à l'identique (même tableau de points)
  if (st.hold <= 0 && st.insert <= 0 && st.push <= 0) return { path: path6, tunnelLen, vf, posAt: null };
  const p6 = new Path(path6);
  const posAt = outsideSlots(st, vf, (o, outV) => p6.point(tunnelLen + o * SPAN, outV));
  const tp = new Path([attach.clone(), mid, ...tun]);
  const kT = tp.length / tunnelLen;
  const path = new Path((s, outP) => (s <= tunnelLen ? tp.point(s * kT, outP) : posAt(vf - CAP - (s - tunnelLen) / SPAN, outP)));
  return { path, tunnelLen, vf, posAt };
}

/** Points utiles (monde) : repères des étiquettes et des plans. */
export const POINTS = Object.freeze({
  srpM: SRP_M, srpNg: SRP_NG, alu: SRP_M.clone().add(SRP_ANCH.alu),
  // domaine Alu et milieu de l'ARN 7SL avant l'arrimage (SRP soulevée de SRP_LIFT)
  aluLifted: SRP_M.clone().add(SRP_ANCH.alu.clone().applyAxisAngle(SRP_PIVOT_AXIS, SRP_LIFT)),
  srpMidLifted: SRP_M.clone().add(SRP_ANCH.alu.clone().multiplyScalar(0.55).applyAxisAngle(SRP_PIVOT_AXIS, SRP_LIFT)), factorSite: W(L.gtpaseCenter), srBase: SR_BASE,
  spc: SPC_POS, cutSite: CUT_SITE(0), center: CENTER, exit: EXIT,
});
export { SIGNAL_REGIONS };
export const PLUG_Z = POREBOTTOM_Z;
