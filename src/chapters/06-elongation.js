// Chapitre 6 — Élongation de la traduction (cytosol). Raccord sans voile avec le chapitre 5 : ARNm, ribosome 80S et
// Met-ARNtᵢ sont repris à l'identique (mêmes graines, même horloge, même plan) ; le site A, vide, fait face au codon 2.
// Premier cycle au ralenti, geste par geste : ARNt essayés et rejetés au site A, arrivée de l'Ala-ARNt (anticodon
// réel 3′-CGI-5′) avec eEF1A·GTP, appariement, hydrolyse du GTP et accommodation, liaison peptidique catalysée par
// l'ARNr de la 60S (centre peptidyl-transférase), translocation d'un codon par eEF2·GTP, sortie de l'ARNt désacylé
// par le site E. Puis deux cycles plus rapides, une accélération, une ellipse déclarée et le dernier cycle : le
// peptide signal sort du tunnel (codon 59 : 24 aa + capacité du tunnel). docs/SCIENCE.md §3 étapes 5b et 6, §7.1.
import * as THREE from 'three';
import { manifestEntry } from './manifest.js';
import { smoothstep, trackPose, CAMERA_MIN_MOVE } from '../core/math.js';
import { fact } from '../data/facts.js';
import { MRNA, SEQUENCES, CODONS, REGIONS } from '../data/insulin.js';
import { HUMAN_TRNA, START_CODON, complementRna, pairing } from '../data/genetic-code.js';
import { aminoAcid, aminoAcidClass } from '../data/amino-acids.js';
import {
  createRna, createRibosome, createTrna, createEef2, createPolypeptide, prepareFactorGeometry, prepareRibosomeGeometry,
  ribosomeLayout, aSiteDelivery, elongationCycle, trnaPose, trnaElbowAt, straightPath, emergedResidues, TUNNEL_CAPACITY,
  NT_SPACING, AA_SPACING, SCENE_UNITS_PER_NM, DENSE, ELONGATION_ELLIPSIS, REGION_ROLE, AA_SHAPE, aminoAcidOptions,
} from '../molecules/index.js';
import { nucleotideGeometry, disposeObject } from '../molecules/util.js';
import { fogSafeDist } from './mrna-scene.js';
import { fitBeatShots, shotAt, cutsOf } from './reduced-shot.js';
import { initiationState, ribosomePosition, initiationClosingShot, NEAR_RIB } from './05-initiation.js';
import { CHARGING_DURATION, INITIATION_DURATION, AUG_CENTER, ntX, TRNAI_SEED, TRNA_LOOK, RIBO_VIEW } from './translation-scene.js';

const DURATION = manifestEntry('elongation').duration; // 54 s
const S = { ready: 0, trial: 4.6, decode: 12.2, accommodate: 15.0, bond: 19.2, translocate: 23.0, release: 26.8, faster: 29.4, accelerate: 39.8, emerge: 46.6 };
const BEATS = Object.values(S);
/** Ellipse déclarée (secondes du chapitre) : coupe sous voile, des codons ELLIPSIS_FROM à ELLIPSIS_TO. */
const ELLIPSIS = S.emerge;

// faits (src/data)
const RATE = fact('translationElongationRate').value;            // ≈ 5,6 aa/s (cellules de mammifère)
const SIGNAL = REGIONS.find((r) => r.id === 'signal').prepro;     // peptide signal : aa 1–24
/** Codon dont l'ajout fait sortir tout le peptide signal du tunnel (24 aa + capacité retenue du tunnel). */
export const SIGNAL_OUT_CODON = SIGNAL.end + TUNNEL_CAPACITY.value;
const { from: ELLIPSIS_FROM, to: ELLIPSIS_TO } = ELONGATION_ELLIPSIS; // codons décodés hors champ pendant l'ellipse
const codon = (n) => CODONS[n - 1];                               // codon n (1-based) de la CDS
const pCenter = (n) => codon(n).mrnaStart;                        // indice 0-based du nucléotide central du codon n
const trnaKey = (n) => `${codon(n).aa3}${codon(n).rnaCodon}`;      // ARNt humain qui lit le codon n (HUMAN_TRNA)
const aligned = (mature) => mature.split('').reverse().join('');  // anticodon 3′→5′, aligné sous le codon 5′→3′
/** Anticodon mûr (5′→3′) de l'ARNt qui porte le codon n au site P : Met-ARNtᵢ (complément de l'AUG), puis HUMAN_TRNA. */
const INIT_MATURE = aligned(complementRna(START_CODON));
export const matureAt = (n) => (n === 1 ? INIT_MATURE : HUMAN_TRNA[trnaKey(n)].mature);

// ── Cycles (secondes du chapitre) ─────────────────────────────────────────────────────────────────────────────
// Ordre de elongationCycle (phases.js) : arrivée, vérification du codon, hydrolyse du GTP, accommodation,
// transfert peptidyle, translocation, sortie par E. Un cycle de 3,4 s suit le rythme de la direction artistique.
const STEP_W = [0.22, 0.13, 0.08, 0.12, 0.15, 0.2, 0.1];
function evenSteps(t0, d) { let a = t0; return STEP_W.map((w) => { const r = [a, a + w * d]; a += w * d; return r; }); }
const wrongAt = (t0) => [t0, t0 + 0.8, t0 + 1.2, t0 + 1.8];  // arrivée, vérification, rejet (ARNt mal apparié)
/**
 * k : codon au site P au début du cycle (le cycle décode le codon k + 1) ; wrongs : ARNt essayés et rejetés avant
 * le bon (clé HUMAN_TRNA, [début arrivée, fin arrivée, fin vérification, fin rejet]) ; steps : 7 intervalles.
 */
const CYCLES = [
  {
    from: 0, k: 1,
    wrongs: [{ key: 'LysAAG', at: [4.6, 5.3, 8.0, 8.4] }, { key: 'GlyGGC', at: [8.4, 9.1, 11.8, 12.2] }],
    steps: [[12.2, 13.6], [13.6, 15.0], [15.0, 16.0], [16.0, 19.0], [19.6, 21.6], [23.0, 26.8], [27.0, 28.8]],
  },
  { from: S.faster, k: 2, wrongs: [{ key: 'GlnCAG', at: wrongAt(S.faster) }], steps: evenSteps(S.faster + 1.8, 3.4) },
  { from: S.faster + 5.2, k: 3, wrongs: [{ key: 'CysUGC', at: wrongAt(S.faster + 5.2) }], steps: evenSteps(S.faster + 7.0, 3.4) },
  { from: S.accelerate, k: 4, wrongs: [], steps: evenSteps(S.accelerate, 2.0) },
  { from: S.accelerate + 2.0, k: 5, wrongs: [], steps: evenSteps(S.accelerate + 2.0, 1.6) },
  { from: S.accelerate + 3.6, k: 6, wrongs: [], steps: evenSteps(S.accelerate + 3.6, 1.3) },
  { from: S.accelerate + 4.9, k: 7, wrongs: [], steps: evenSteps(S.accelerate + 4.9, 1.1) },
  { from: ELLIPSIS, k: ELLIPSIS_TO, wrongs: [], steps: evenSteps(ELLIPSIS + 1.0, 3.0) },
].map((c) => ({ ...c, start: c.wrongs[0]?.at[0] ?? c.steps[0][0], end: c.steps[6][1] }));
const SLOW_END = CYCLES[0].end;
/** Cycles de l'étape « le rythme s'accélère » (avant l'ellipse). */
const FAST = CYCLES.filter((c) => c.from >= S.accelerate && c.from < ELLIPSIS);
const ELLIPSIS_NOTE = 3.4; // durée (s) de la mention de l'ellipse, à partir de la coupe
/** Durée d'un cycle à l'écran (rejets compris) → facteur de ralenti par rapport au fait translationElongationRate. */
const slowOf = (c) => { const x = (c.end - c.start) * RATE; return x >= 20 ? Math.round(x / 10) * 10 : Math.round(x); };

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const sm = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

/** Cycle en cours à l'instant s (le dernier commencé ; avant le premier : le premier, au repos). */
const cycleIndex = (s) => { let i = 0; while (i + 1 < CYCLES.length && s >= CYCLES[i + 1].from) i++; return i; };

/**
 * État du chapitre à l'instant s (fonction pure) : cycle, codon au site P (k), sorties d'elongationCycle (arrive,
 * accommodate, transfer, translocate 0..3 nt, eExit, eef1a), eEF2 (présence, descente), ARNt mal apparié en cours,
 * longueur de la chaîne et glissement de l'ARNm (nt).
 */
export function elongationState(s) {
  const ci = cycleIndex(s);
  const c = CYCLES[ci];
  let phase = 0;
  c.steps.forEach(([a, b]) => { phase += clamp01((s - a) / (b - a)); });
  const el = elongationCycle(phase);
  // translocation : eEF2·GTP se lie d'abord (25 % de l'étape), puis ARNm et ARNt avancent d'un codon, puis il part
  const tl = clamp01(phase - 5);
  const translocate = 3 * sm((tl - 0.25) / 0.6);
  const eef2 = sm(tl / 0.25) * (1 - sm((tl - 0.85) / 0.15));
  let wrong = null;
  for (const w of c.wrongs) {
    const [a, b, d, e] = w.at;
    if (s < a || s >= e + 0.05) continue;
    const ar = (s - a) / (b - a), ck = (s - b) / (d - b), rj = (s - d) / (e - d);
    // mêmes formules que elongationCycle(…, { reject: true }) : arrive, s'arrête sans s'apparier, repart avec eEF1A
    wrong = { key: w.key, arrive: 0.9 * sm(ar) + 0.06 * sm(ck), check: clamp01(ck), reject: sm(rj), index: c.wrongs.indexOf(w) };
  }
  const transferred = phase >= 5;
  // eEF1A·GDP s'écarte pendant l'hydrolyse et l'accommodation (lisible au ralenti)
  const eef1a = 1 - clamp01((phase - 2) / 2);
  // centre peptidyl-transférase : s'allume autour du transfert peptidyle
  // (premier cycle, au ralenti : allumé avant le transfert et éteint après, le temps de le nommer)
  const [ts, te] = c.steps[4];
  // (cycles suivants : éteint, la liaison n'y est plus commentée ; plan du tunnel dégagé)
  const glow = ci === 0 ? sm((s - (ts - 1.0)) / 0.8) * (1 - sm((s - (te + 0.4)) / 0.6)) : 0;
  return {
    cycle: ci, k: c.k, step: el.step, phase,
    arrive: el.arrive, accommodate: el.accommodate, transfer: el.transfer, translocate, eExit: el.eExit, eef1a,
    eef2, wrong, transferred, glow,
    chain: c.k + (transferred ? 1 : 0),
    shift: pCenter(c.k) - AUG_CENTER + translocate,   // glissement de l'ARNm (nt) : le site P lit le codon k (+ 1)
  };
}

/** Repères de temps, pour les tests. */
export const ELONGATION_TIMES = Object.freeze({ S, ELLIPSIS, CYCLES, ELLIPSIS_FROM, ELLIPSIS_TO });
/** ARNt (HUMAN_TRNA) apporté au site A pour le codon n ; ARNt du site P quand le cycle k commence. */
export const incomingTrna = (n) => HUMAN_TRNA[trnaKey(n)];

// ── Scène ─────────────────────────────────────────────────────────────────────────────────────────────────────
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;
const L = ribosomeLayout();
// ribosome au même endroit qu'à la fin du chapitre 5 (codon AUG à l'origine)
const RIB = ribosomePosition(initiationState(INITIATION_DURATION));
const W = (p) => p.clone().add(RIB);
const E_EXIT = v3(-0.3, 1.7, 2.7);       // l'ARNt désacylé quitte le site E vers le cytosol (par l'avant, en montant)
const EEF1A_OFF = v3(0.45, 0.2, 0.35);  // eEF1A par rapport à l'extrémité CCA en état A/T (plans, mise au point)
const AT_FRONT = v3(0.12, 0, 0.35);     // état A/T (avant l'accommodation) : CCA un peu vers l'avant, hors de la silhouette de l'ARNt P
const EEF2_AWAY = v3(1.6, 0.9, 2.4);     // eEF2 arrive de l'avant, côté A
const REJECT_GAP = v3(0.15, 0.24, 0.22);  // essai rejeté : anticodon juste au-dessus du codon (non apparié), un peu vers l'avant (corps détaché de l'ARNt du site P)
const N_INIT = 90;                        // nucléotides dessinés au chapitre 5 (raccord) ; le reste paraît hors champ
const N_RNA = 300;
const CLOCK0 = CHARGING_DURATION + INITIATION_DURATION; // horloge d'agitation : celle des chapitres 4 et 5, prolongée
const GROW = [4.4, 6.0];                  // l'ARNm s'étend côté 3′ hors champ (plan serré sur les sites)

let b = null;
let pre = null;

function buildScene(style) {
  const sequence = SEQUENCES.mrna.seq.slice(0, N_RNA);
  const segments = [
    { id: 'utr5', type: 'utr5', from: MRNA.utr5.start, to: MRNA.utr5.end },
    { id: 'cds', type: 'cds', from: MRNA.cds.start, to: Math.min(N_RNA, MRNA.cds.end) },
  ];
  if (N_RNA > MRNA.cds.end) segments.push({ id: 'utr3', type: 'utr3', from: MRNA.utr3.start, to: N_RNA });
  // même graine et même chemin qu'au chapitre 5 : les 90 premiers nucléotides sont posés à l'identique
  const rna = createRna(style, { sequence, segments, cap: true, path: straightPath([ntX(0), 0, 0], [1, 0, 0], (N_RNA - 1) * NT_SPACING), pickKey: 'molecules.items.mrna', seed: 1501 });
  const rib = createRibosome(style, { seed: 1502, cutaway: { view: [...RIBO_VIEW] } });
  rib.group.position.copy(RIB);
  const look = { ...TRNA_LOOK };
  const trnas = new Map();
  const add = (id, opts) => {
    const t = createTrna(style, { ...look, ...opts });
    t.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; }); // lus au travers de la 60S
    trnas.set(id, t);
    return t;
  };
  // Met-ARNtᵢ : même graine qu'aux chapitres 4 et 5
  add('init', { codon: 'AUG', seed: TRNAI_SEED });
  // ARNt apportés au site A (anticodons réels, HUMAN_TRNA) ; ARNt du site P après l'ellipse
  for (const c of CYCLES) {
    const n = c.k + 1, t = incomingTrna(n);
    add(`c${n}`, { codon: t.codon, anticodon: t.mature, withEef1a: true, seed: 1600 + n });
  }
  { const t = incomingTrna(ELLIPSIS_TO); add(`c${ELLIPSIS_TO}`, { codon: t.codon, anticodon: t.mature, seed: 1600 + ELLIPSIS_TO }); }
  CYCLES.forEach((c, ci) => c.wrongs.forEach((w, wi) => {
    const t = HUMAN_TRNA[w.key];
    add(`w${ci}.${wi}`, { codon: t.codon, anticodon: t.mature, withEef1a: true, seed: 1700 + 10 * ci + wi });
  }));
  // (corps opaque comme les ARNt : lu au travers de la 60S sans être délavé)
  const ef2 = createEef2(style, { seed: 1801, dense: true });
  ef2.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; });
  const chain = createPolypeptide(style, { sequence: SEQUENCES.preproinsulin.seq.slice(0, SIGNAL_OUT_CODON), firstPrepro: 1, seed: 1802 });
  // centre peptidyl-transférase : lueur de l'ARNr de la 60S pendant la liaison peptidique
  const ptc = style.mesh(new THREE.IcosahedronGeometry(1, 3), 'rrna');
  ptc.name = 'elongation:ptc';
  ptc.renderOrder = 1.6;
  ptc.position.copy(W(L.ptc)).add(PTC_BACK); // un peu en retrait : les extrémités CCA et la chaîne restent devant
  // appariement codon–anticodon : copies des trois bases du codon du site A et des trois de l'anticodon (voir ch. 5)
  const pairHl = style.instanced(nucleotideGeometry(), 'baseA', 6, { instanceColors: true, ...DENSE });
  pairHl.name = 'elongation:pairHighlight';
  pairHl.frustumCulled = false;
  pairHl.material.depthTest = false;
  pairHl.renderOrder = 3;
  const pairG = new THREE.Group();
  pairG.add(pairHl);
  const frame = style.highlightFrame();
  frame.material.userData.mask = 0;
  const mol = new THREE.Group();
  mol.add(rna.group, rib.group, ef2.group, chain.group, ptc, pairG, frame);
  for (const t of trnas.values()) mol.add(t.group);
  // une seule lentille, celle des segments (DA §2.4) : tout acide aminé porté par un ARNt prend la teinte du
  // segment de l'insuline lu au site A (ARNt essayés compris : gris neutre du peptide signal) ; seule la Met de
  // l'ARNtᵢ, reprise du chapitre 5 en lentille « chimie », bascule, au début du chapitre (bascule annoncée par
  // le texte de l'étape « Le ribosome prêt »)
  const lens = new Map();
  const lensOf = (id, n) => {
    const t = trnas.get(id), mesh = t.group.getObjectByName('trna:aminoAcid');
    const toRole = REGION_ROLE[codon(n).region];
    const mat = style.material(toRole, { ...aminoAcidOptions(AA_SHAPE[aminoAcidClass(t.aminoAcid)]), finish: TRNA_LOOK.aminoAcidFinish });
    lens.set(id, { mesh, n, from: mesh.material.uniforms.uColor.value.clone(), to: mat.uniforms.uColor.value.clone(), fromRole: mesh.userData.role, toRole });
    mat.dispose();
  };
  // ARNt désacylé (après le transfert) : teinte « molécule déjà vue » du style (désaturée, §2.1) ; il ne se fond
  // plus avec l'ARNt du site A, côte à côte pendant la translocation
  const shade = new Map();
  for (const [id, t] of trnas) {
    const m = t.group.getObjectByName('trna:body');
    shade.set(id, { mesh: m, actor: m.material.uniforms.uColor.value.clone(), known: style.color('trna', { emphasis: 'known' }) });
  }
  lensOf('init', 1);
  for (const c of CYCLES) lensOf(`c${c.k + 1}`, c.k + 1);
  CYCLES.forEach((c, ci) => c.wrongs.forEach((w, wi) => lensOf(`w${ci}.${wi}`, c.k + 1)));
  return { rna, rib, trnas, ef2, chain, ptc, pairHl, pairG, frame, mol, lens, shade };
}

/** Passage à la lentille des segments (0..1) de l'acide aminé de l'ARNt `id` à l'instant s. */
const LENS_INIT = [1.2, 2.2]; // Met-ARNtᵢ : après le raccord (même teinte qu'à la fin du chapitre 5), avant les essais
function lensAt(id, s) {
  return id === 'init' ? sm((s - LENS_INIT[0]) / (LENS_INIT[1] - LENS_INIT[0])) : 1;
}

/** Pose des ARNt du cycle (repère du ribosome, comme la planche des molécules). */
export function cyclePose(st) {
  const u = st.translocate / 3;
  const exit = E_EXIT.clone().multiplyScalar(st.eExit);
  const pAc = L.anticodon.P.clone().lerp(L.anticodon.E, u).add(exit);
  const pCca = L.cca.P.clone().lerp(L.cca.E, u).add(exit);
  const d = aSiteDelivery({ arrive: st.arrive, accommodate: st.accommodate }, L);
  const aAc = d.anticodon.clone().lerp(L.anticodon.P, u);
  const aCca = d.cca.clone().lerp(L.cca.P, u).addScaledVector(AT_FRONT, sm(st.arrive) * (1 - sm(st.accommodate)));
  const w = st.wrong ? aSiteDelivery({ arrive: st.wrong.arrive, accommodate: 0, reject: st.wrong.reject }, L) : null;
  // ARNt rejeté : tenu à distance du codon (pas d'appariement) et écarté de l'ARNt du site P
  if (w) { const g = sm(st.wrong.arrive / 0.9); w.anticodon.addScaledVector(REJECT_GAP, g); w.cca.addScaledVector(REJECT_GAP, g); }
  return { u, pAc, pCca, aAc, aCca, d, w };
}

const _q = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e2 = new THREE.Vector3();
const X = v3(1, 0, 0), DOWN = v3(0, -1, 0), UP = v3(0, 1, 0);

/** Pose la scène à l'instant s (fonction pure de s). */
function pose(s, ctx) {
  const { sc } = b;
  const motion = ctx.motion;
  const time = CLOCK0 + s;
  const st = elongationState(s);
  b.st = st;
  sc.rib.update({ time, motion, assembly: 1 });
  // accélération : la 60S s'estompe (vue fantôme) ; le tunnel de sortie et la chaîne qui y entre se lisent au travers
  // (plan serré de la liaison : la paroi de la 60S, derrière le PTC, s'estompe un peu ; le PTC et les acides
  // aminés restent le plan le plus contrasté)
  ctx.style.setPresence(sc.rib.large, 1 - Math.max(GHOST * sm((s - S.accelerate - 0.4) / 1.4) * (s < ELLIPSIS ? 1 : 0), GHOST_BOND * bondShot(s)));
  // ARNm : glisse de 3 nt par translocation (vers 5′, −x) ; tronçon immobile dans le ribosome
  const pc = AUG_CENTER + st.shift;
  const aFirst = pCenter(st.k + 1 + (st.translocate >= 3 ? 1 : 0)) - 1; // 1er nucléotide du codon décodé (site A)
  const ms = {
    time, motion, cap: 1, wiggle: 0.02, still: [pc - 15, pc + 15], shift: st.shift, dim: ['utr5'],
    visible: N_INIT + (N_RNA - N_INIT) * smoothstep(GROW[0], GROW[1], s),
    highlight: { start: aFirst, length: 3, amount: 1 },
  };
  sc.rna.update(ms);
  b.ms = ms;

  // ARNt : le porteur du site P, l'arrivant du site A, l'essai rejeté ; les autres sont cachés
  const o = cyclePose(st);
  for (const t of sc.trnas.values()) t.group.visible = false;
  const carrier = st.k === 1 ? sc.trnas.get('init') : sc.trnas.get(`c${st.k}`);
  const incoming = sc.trnas.get(`c${st.k + 1}`);
  // ARNt du site P : peptidyl-ARNt jusqu'au transfert (Met-ARNtᵢ : sa méthionine propre, puis la chaîne), puis
  // désacylé, du site P au site E, puis il part
  const tP = carrier;
  tP.group.position.copy(W(o.pAc));
  // (coudes des ARNt des sites P et A écartés : plans à ≈ 45°, trnaElbowAt ; le L se lit de face)
  tP.group.quaternion.copy(trnaPose(o.pAc, o.pCca, trnaElbowAt(o.pAc, L, _e2), _q));
  const firstChain = st.k > 1 || st.transfer > 0;
  tP.update({
    time, motion, charged: st.transferred ? 0 : 1, peptidyl: st.transferred ? 0 : firstChain ? 1 : 0, eef1a: 0,
    // (il s'efface tôt dans sa sortie : il ne traverse pas la coque de la 60S ni, après l'ellipse, l'encadré d'échelle)
    visible: 1 - sm((st.eExit - 0.2) / 0.35), ...(st.eExit > 0 ? {} : { anticodonAxis: X, anticodonDown: DOWN }),
  });
  tP.group.visible = st.eExit < 1;
  // aminoacyl-ARNt : arrivée avec eEF1A, état A/T, accommodation, puis du site A au site P
  if (st.arrive > 0.001) {
    incoming.group.position.copy(W(o.aAc));
    incoming.group.quaternion.copy(trnaPose(o.aAc, o.aCca, trnaElbowAt(o.aAc, L, _e2), _q));
    incoming.update({ time, motion, charged: 1, peptidyl: st.transferred ? 1 : 0, eef1a: st.eef1a, visible: sm(st.arrive / 0.15), anticodonAxis: X, anticodonDown: DOWN });
    incoming.group.visible = true;
  }
  const kShade = st.transferred ? sm((s - CYCLES[st.cycle].steps[4][1]) / 0.6) : 0; // dès la fin du transfert
  // (ARNt du site P, dès le début du cycle : un peu désaturé, il se distingue de l'ARNt essayé ou apporté au site A ;
  // revue D5 : deux ARNt du même framboise lus comme une seule masse)
  const kP = Math.max(P_SHADE * sm((s - CYCLES[st.cycle].start) / 0.6), kShade);
  for (const [id, h] of sc.shade) h.mesh.material.uniforms.uColor.value.copy(h.actor).lerp(h.known, sc.trnas.get(id) === carrier ? kP : 0);
  for (const [id, l] of sc.lens) {
    const k = lensAt(id, s);
    l.mesh.material.uniforms.uColor.value.copy(l.from).lerp(l.to, k);
    l.mesh.userData.role = k >= 0.5 ? l.toRole : l.fromRole;
  }
  const wt = st.wrong ? sc.trnas.get(`w${st.cycle}.${st.wrong.index}`) : null;
  if (wt) {
    wt.group.position.copy(W(o.w.anticodon));
    wt.group.quaternion.copy(trnaPose(o.w.anticodon, o.w.cca, o.w.elbowHint, _q));
    wt.update({ time, motion, charged: 1, eef1a: 1, visible: Math.min(sm(st.wrong.arrive / 0.15), 1 - sm((st.wrong.reject - 0.6) / 0.4)), anticodonAxis: X, anticodonDown: DOWN });
    wt.group.visible = st.wrong.reject < 1;
  }
  // eEF2 : son domaine IV descend dans le site A à mesure que l'ARNt en part (translocation), puis il repart
  sc.ef2.group.visible = st.eef2 > 0.01;
  if (sc.ef2.group.visible) {
    sc.ef2.group.position.copy(W(L.anticodon.A)).add(_a.set(0.15, 0.1 + 0.6 * (1 - o.u), 0.35)).addScaledVector(EEF2_AWAY, 1 - st.eef2);
    sc.ef2.update({ time, motion, visible: st.eef2 });
  }
  b.mol.updateMatrixWorld(true);

  // chaîne naissante : extrémité C sur l'acide aminé de l'ARNt porteur (P avant le transfert, A après), puis PTC,
  // tunnel de la 60S, pelote hors du ribosome. Pendant le transfert, elle passe du site P vers l'acide aminé du site A.
  const tipOf = (t, out) => t.group.localToWorld(t.anchor('aminoAcid', undefined, out));
  let attach, shift = 0;
  if (st.transferred) attach = tipOf(incoming, _a);
  else if (st.transfer > 0 && st.arrive > 0.001) {
    shift = sm(st.transfer);
    // l'extrémité C passe DEVANT l'acide aminé du site A (côté caméra du plan de la liaison), puis s'y lie
    attach = tipOf(tP, _a).lerp(tipOf(incoming, _b), shift).addScaledVector(TOWARD_BOND, BULGE * Math.sin(Math.PI * shift));
  } else attach = tipOf(tP, _a);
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
  // point intermédiaire (PTC → entrée du tunnel), bombé vers la caméra pendant le transfert
  const mid = attach.clone().lerp(tun[0], 0.5).addScaledVector(TOWARD_BOND, 0.5 * BULGE * Math.sin(Math.PI * shift));
  const path = [attach.clone(), mid, ...tun, ...outside];
  let tunnelLen = 0;
  for (let i = 1; i <= tun.length + 1; i++) tunnelLen += path[i].distanceTo(path[i - 1]);
  const chainLen = firstChain ? st.chain : 0;
  // head : les deux derniers résidus à leur taille, écartés (bâtonnet de la liaison peptidique visible au PTC)
  const cs = { time, motion, anchor: 'cTerminus', visible: chainLen, shift, path, tunnel: { length: tunnelLen, capacity: TUNNEL_CAPACITY.value, head: 2, headSpacing: AA_SPACING * 1.5 }, wiggle: 0.01, colorBy: 'region' };
  sc.chain.update(cs);
  sc.chain.group.visible = chainLen > 0;
  b.cs = cs;

  // centre peptidyl-transférase : s'allume pendant la liaison peptidique
  const glow = st.glow;
  sc.ptc.visible = glow > 0.01;
  sc.ptc.scale.setScalar(0.12 * Math.max(glow, 1e-3));
  b.decor.update(s, motion);
  b.mol.updateMatrixWorld(true);

  // mise en évidence : codon du site A (vide ou essayé) ; codon + anticodon appariés de l'ARNt accepté
  const bases = sc.rna.group.getObjectByName('rna:bases');
  _lo.set(Infinity, Infinity, Infinity); _hi.set(-Infinity, -Infinity, -Infinity);
  const testing = st.wrong && st.wrong.arrive > 0.85 && st.wrong.reject < 0.3 ? wt : null;
  const paired = !testing && st.arrive >= 0.999 && st.phase < 4 + 0.05 ? incoming : null;
  const stacked = testing ?? paired;
  sc.pairG.visible = !!stacked;
  const a0 = pCenter(st.k + 1) - 1;
  if (stacked) {
    const ac = stacked.group.getObjectByName('trna:anticodon+cca');
    for (let k = 0; k < 3; k++) {
      bases.getMatrixAt(a0 + k, _m4).premultiply(bases.matrixWorld);
      _m4.decompose(_a, _q, _c);
      _m4.multiply(HL_GROW);
      sc.pairHl.setMatrixAt(k, _m4);
      bases.getColorAt(a0 + k, _col);
      sc.pairHl.setColorAt(k, _col);
      const rAc = _c.x * 0.75;
      if (testing) {
        // essai : copies posées sur les bases réelles de l'anticodon (tenu au-dessus du codon, non apparié)
        ac.getMatrixAt(k, _m4).premultiply(ac.matrixWorld).multiply(HL_GROW);
        sc.pairHl.setMatrixAt(k + 3, _m4);
      } else {
        _b.copy(_a).addScaledVector(UP, _c.y * 1.45 + rAc * 1.45 + 0.012);
        sc.pairHl.setMatrixAt(k + 3, _m4.compose(_b, _q, _c.setScalar(rAc)));
      }
      ac.getColorAt(k, _col);
      sc.pairHl.setColorAt(k + 3, _col);
    }
    sc.pairHl.instanceMatrix.needsUpdate = true;
    sc.pairHl.instanceColor.needsUpdate = true;
    // cadre : les six bases appariées ; essai rejeté : le codon seul (pas d'appariement)
    for (let k = 0; k < (paired ? 6 : 3); k++) { sc.pairHl.getMatrixAt(k, _m4); growBox(_m4); }
  } else if (st.phase < 4 || st.translocate >= 3) {
    const first = st.translocate >= 3 ? pCenter(st.k + 2) - 1 : a0;
    if (st.k + 2 <= CODONS.length || st.translocate < 3) for (let k = 0; k < 3; k++) { bases.getMatrixAt(first + k, _m4).premultiply(bases.matrixWorld); growBox(_m4); }
  }
  // (pas de cadre pendant le plan serré de la liaison, au premier cycle, ni après l'ellipse : plan large vu d'en haut)
  const on = _lo.x < Infinity && s < ELLIPSIS && !(st.cycle === 0 && s > BOND_AT + 0.6 && s < BACK_AT + 0.6);
  if (on) FRAME_TR.set(_hi.x, _hi.y, (_lo.z + _hi.z) / 2); // coin haut droit du cadre (étiquette de l'appariement)
  sc.frame.visible = on;
  ctx.style.setHighlight(sc.frame, on ? 1 : 0);
  if (on) {
    sc.frame.position.addVectors(_lo, _hi).multiplyScalar(0.5);
    sc.frame.scale.subVectors(_hi, _lo).addScalar(0.06);
    sc.frame.scale.z = 0.002;
    sc.frame.parent.worldToLocal(sc.frame.position);
    sc.frame.updateMatrixWorld();
  }
}
const _lo = new THREE.Vector3(), _hi = new THREE.Vector3(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(), _bq = new THREE.Quaternion();
function growBox(m) {
  m.decompose(_bp, _bq, _bs);
  _d1.set(_bs.x, _bs.y * 1.45, 0);
  _lo.min(_d2.copy(_bp).sub(_d1)); _hi.max(_d2.copy(_bp).add(_d1));
}
const _d1 = new THREE.Vector3(), _d2 = new THREE.Vector3();
const PTC_BACK = v3(0, 0.04, -0.2);
const P_SHADE = 0.55; // part de la teinte « déjà vue » de l'ARNt du site P pendant le cycle
const FRAME_TR = new THREE.Vector3();
const _m4 = new THREE.Matrix4(), _col = new THREE.Color(), HL_GROW = new THREE.Matrix4().makeScale(1.04, 1.04, 1.04);

// ── Plans ─────────────────────────────────────────────────────────────────────────────────────────────────────
// sites E, P, A : anticodons, extrémités CCA, centre peptidyl-transférase, codons lus (l'ARNt arrivant entre dans le champ)
const SITE_PTS = () => [
  L.anticodon.E, L.anticodon.A, L.cca.P, L.cca.A, L.ptc.clone().add(v3(0, 0.3, 0)),
  v3(L.sites.E.x - 0.2, -0.25, 0), v3(L.sites.A.x + 0.35, -0.25, 0),
  // ARNt en état A/T et eEF1A qui le tient
  L.ccaAT, L.ccaAT.clone().add(EEF1A_OFF),
].map(W);
// décodage : vu de l'avant et de la gauche (ligne de vue dégagée de la coupe de la 60S ; eEF1A à côté de l'ARNt
// qu'il tient, pas devant) ; liaison et translocation : de face, les deux ARNt côte à côte sous le PTC
const DECODE_VIEW = [-0.4, 0.4, 0.82];
// de face : en plus, l'ARNt du site E et le début de sa sortie, eEF2 au site A
const FRONT_PTS = () => [
  ...SITE_PTS(), W(L.cca.E), W(L.anticodon.E.clone().addScaledVector(E_EXIT, 0.55)), W(L.cca.E.clone().addScaledVector(E_EXIT, 0.55)),
  W(L.anticodon.A.clone().add(v3(0.3, 1.5, 0.5))),
];
// (tourné de 15° autour de la verticale, revue D5 : les silhouettes des ARNt des sites P et A se séparent)
const FRONT_VIEW = [0.355, 0.35, 0.94];
const FRONT_AT = 15.0;
// liaison peptidique : plan serré sur le PTC, les deux extrémités CCA et leurs acides aminés (de face)
const BOND_VIEW = [0.31, 0.3, 0.95];
const BOND_AT = 17.4;      // arrivé (≥ 2,2 s plus tard) avant le transfert (19,6 s)
// (les deux ARNt entiers, jusqu'aux sites P et A sur l'ARNm : ils restent à mi-hauteur, hors de la barre et de l'encadré
// d'échelle ; revue D5)
const BOND_PTS = () => [L.cca.P, L.cca.A, L.ptc.clone().add(v3(0, 0.3, 0)), L.cca.P.clone().add(v3(-0.1, -0.7, 0)), L.cca.A.clone().add(v3(0.1, -0.7, 0)), L.anticodon.P.clone().add(v3(-0.3, -0.3, 0)), L.anticodon.A.clone().add(v3(0.3, -0.3, 0))].map(W);
const BOND_DIST = 3.4;     // distance minimale du plan
const BOND_PULL = 1.0;     // (les deux ARNt entiers sont cadrés, revue D5 : plus de recul)
const BACK_AT = 21.8;      // retour au plan de face pour la translocation (eEF2 : 23,0 s)
// accélération : le tunnel de la 60S (estompée), la chaîne qui y progresse, les sites P et A ; vu de l'avant et de la
// gauche : le tunnel, qui monte vers l'arrière, se lit à gauche d'eEF2 (devant le site A), qui ne le masque plus
const TUNNEL_VIEW = [-0.5, 0.3, 0.8];
const GHOST_BOND = 0.35;   // estompage de la 60S pendant le plan serré de la liaison
/** Part du plan serré de la liaison à l'instant s (0..1 ; caméra en route comprise). */
const bondShot = (s) => sm((s - BOND_AT) / CAMERA_MIN_MOVE) * (1 - sm((s - BACK_AT) / CAMERA_MIN_MOVE));
const GHOST = 0.5;         // estompage de la 60S pendant l'accélération (présence ≥ 0,5 : elle reste un sujet du cadrage et
                           // de la mise au point ; en dessous, son état de proximité ne serait plus recalculé)
// (point sous l'ARNm : l'ARNm et le cadre du site A remontent dans l'image, loin de la barre de lecture)
const TUNNEL_PTS = () => [...L.tunnel, L.tunnelExit.clone().add(v3(0, 0.6, 0)), L.cca.P, L.cca.A, L.anticodon.P, L.anticodon.A, L.anticodon.P.clone().add(v3(0, -1.1, 0))].map(W);
// pendant le transfert, l'extrémité C passe devant et au-dessus de l'acide aminé du site A (les deux restent visibles)
const TOWARD_BOND = v3(...BOND_VIEW).normalize().multiplyScalar(0.6).add(v3(0, 0.8, 0)).normalize();
const BULGE = 0.35;        // écart maximal (unités)
const PULL = 1.15;         // recul des plans des sites : le ribosome n'emplit plus l'image, le fond se lit
const REDUCED_SITES_R = 2.0;      // mouvement réduit, accommodation et translocation à accélération : rayon du sujet autour du point net
const REDUCED_AT_A = [13.7, 14.9]; // mouvement réduit : instants cadrés pour les essais et le décodage (ARNt au site A)
// après l'ellipse : le 80S et la sortie du tunnel, où pend le peptide signal (vu de l'avant et d'en haut)
const EMERGE_VIEW = [-0.35, 0.8, 0.55];

const emergePts = () => {
  const tun = L.tunnel.map(W), ex = tun[tun.length - 1];
  return [...tun, ex.clone().add(v3(-0.4, 2.2, -1.6)), ex.clone().add(v3(0.6, 1.4, -2.0)), W(L.anticodon.E), W(L.anticodon.A), W(L.ptc)];
};
/** Plan de fin du chapitre (après l'ellipse : le 80S et la sortie du tunnel), pour le raccord du chapitre 7. */
export function elongationClosingShot(ctx) {
  const F = narrowOf(ctx) ? 0.85 : 1;
  const k = ctx.camera.fitShot(emergePts(), v3(...EMERGE_VIEW).normalize(), { minDist: fogSafeDist(ctx, 'cytoplasm', 6 * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin: 0.08 });
  return { target: k.target, dir: k.dir, dist: k.dist, fits: k.fits };
}

function buildShots(ctx) {
  const narrow = narrowOf(ctx);
  const F = narrow ? 0.85 : 1;
  const fk = (at, pts, dir, minDist, margin = 0.06, pull = 1) => {
    const k = ctx.camera.fitShot(pts, v3(...dir).normalize(), { minDist: fogSafeDist(ctx, 'cytoplasm', minDist * F), maxDist: fogSafeDist(ctx, 'cytoplasm', 60), margin });
    return { at, target: k.target, dir: k.dir, dist: k.dist * pull, fits: k.fits };
  };
  const closing = { at: 0, ...initiationClosingShot(ctx, { world: true }) };
  const decode = fk(0, SITE_PTS(), DECODE_VIEW, 4.4, 0.08, PULL);
  const front = fk(FRONT_AT, FRONT_PTS(), FRONT_VIEW, 3.6, 0.05, PULL);
  // raccord : d'abord un travelling avant vers les sites, dans la direction du plan du chapitre 5, homothétique
  // autour du point net (cible et distance réduites dans le même rapport : les sites restent au même endroit de
  // l'image), jusqu'à la distance du plan des sites ; puis le pivot vers ce plan
  const fp = focusPoint(0, new THREE.Vector3()), r = decode.dist / closing.dist;
  const dolly = { at: 0.3, dir: closing.dir, dist: decode.dist, target: v3(...closing.target).sub(fp).multiplyScalar(r).add(fp).toArray() };
  const shots = [
    closing,
    dolly,
    // les sites E, P, A et l'arrivée des ARNt : le décodage
    { ...decode, at: 0.3 + CAMERA_MIN_MOVE },
    // accommodation (eEF1A·GDP s'écarte), puis la liaison au plus près, puis la translocation de face
    front,
    fk(BOND_AT, BOND_PTS(), BOND_VIEW, BOND_DIST, 0.05, BOND_PULL),
    { ...front, at: BACK_AT },
    // accélération : le tunnel en coupe
    fk(S.accelerate, TUNNEL_PTS(), TUNNEL_VIEW, 4.4, 0.06),
  ];
  // après l'ellipse (coupe sous voile) : piste séparée
  const after = [fk(ELLIPSIS, emergePts(), EMERGE_VIEW, 6, 0.08)];
  // mouvement réduit : un plan par étape (dans l'ordre de S), cadré ensuite sur le sujet (fitBeatShots)
  // (essais et décodage : distance minimale plus courte, plan serré sur le site A)
  const tight = { ...decode, dist: fogSafeDist(ctx, 'cytoplasm', 3.4 * F) };
  // (accommodation, translocation, sortie, cycles suivants : vue oblique du décodage, l'ARNm fuit en profondeur et
  // le plan serre les ARNt et les facteurs)
  // (distance minimale courte : le plan se règle sur le sujet)
  const reducedShots = [closing, tight, tight, tight, shots[4], tight, tight, tight, { ...shots[6], dist: tight.dist }, after[0]];
  const views = [...shots, ...after].map((k) => ({ ...ctx.camera.viewOf({ position: v3(...k.dir).multiplyScalar(k.dist).add(v3(...k.target)), target: k.target }), radius: 3 }));
  return { shots, after, views, reducedShots };
}

function buildDecor(ctx, r) {
  const asp = ctx.camera.camera?.aspect ?? 1.6, rec = asp < 1 ? 0.75 / asp : 1;
  const sight = [...r.shots, ...r.after].flatMap((k) => [0.2, 0.4, 0.6, 0.8].map((u) => ({ center: v3(...k.dir).multiplyScalar(k.dist * rec * u).add(v3(...k.target)).toArray(), radius: 3.5 })));
  return ctx.style.createDecor({
    seed: 1605, center: [0, 1, 0], crowd: 90, views: r.views, foreground: asp < 1 ? 0 : 1,
    avoid: [{ center: [0, 1.5, 0], radius: 6 }, { center: W(L.tunnelExit).toArray(), radius: 4 }, { center: [ntX(30), 0, 0], radius: 5 }, ...sight],
  });
}

// textes : faits affichés (src/data)
const CODON2 = codon(2);
const trnaText = (key) => { const t = HUMAN_TRNA[key]; return { aa: aminoAcid(t.aa).code3, anticodon: aligned(t.mature) }; };
const BEAT_PARAMS = {
  ready: { codon: CODON2.rnaCodon, aa: CODON2.aa3 },
  // (les deux ARNt essayés au premier cycle ; ce que dit le texte de leurs paires est vérifié par tests/elongation.test.js)
  trial: { aa1: trnaText(CYCLES[0].wrongs[0].key).aa, ac1: trnaText(CYCLES[0].wrongs[0].key).anticodon, aa2: trnaText(CYCLES[0].wrongs[1].key).aa, ac2: trnaText(CYCLES[0].wrongs[1].key).anticodon, codon: CODON2.rnaCodon },
  decode: { aa: CODON2.aa3, anticodon: aligned(incomingTrna(2).mature), codon: CODON2.rnaCodon },
  bond: {},
  translocate: { codon: codon(3).rnaCodon },
  release: {},
  faster: { c3: codon(3).rnaCodon, a3: codon(3).aa3, c4: codon(4).rnaCodon, a4: codon(4).aa3 },
  accelerate: { from: String(CYCLES[3].k + 1), to: String(CYCLES[6].k + 1), rate: RATE },
  emerge: {
    from: String(ELLIPSIS_FROM), to: String(ELLIPSIS_TO), signal: String(SIGNAL.end), n: String(SIGNAL_OUT_CODON), capacity: String(TUNNEL_CAPACITY.value),
    min: String(fact('signalEmergesAfterCodons').range[0]), max: String(fact('signalEmergesAfterCodons').range[1]),
  },
};
const SUBJECT = {
  ready: ['trna', 'ribosome60S', 'mrna'], trial: ['trna', 'eef1a', 'mrna'], decode: ['trna', 'eef1a', 'mrna'],
  accommodate: ['trna', 'eef1a'], bond: ['rrna', 'trna'], translocate: ['trna', 'eef2', 'mrna'], release: ['trna', 'mrna'],
  faster: ['trna', 'eef1a', 'mrna'], accelerate: ['trna', 'mrna'], emerge: ['ribosome60S', 'trna'],
};

export default {
  ...manifestEntry('elongation'),
  duration: DURATION,
  place: 'cytoplasm',
  ellipses: [ELLIPSIS],
  beats: Object.entries(S).map(([id, at]) => ({ id, at: at / DURATION, params: BEAT_PARAMS[id], subject: SUBJECT[id] })),
  cheats: ['elongationStylized', 'elongationPace', 'tunnelShortened', 'factorsStylized', 'abcSitesOneCodon', 'nucleotideBeads', 'aminoAcidBeads', 'rnaStretched', 'noPolysome', 'smallSubunitStylized'],

  enter(ctx) {
    const { style, root } = ctx;
    const group = new THREE.Group();
    group.name = 'chapter:elongation';
    root.add(group);
    // molécules reprises à l'identique du chapitre 5 (qui cache ses copies pendant le raccord) : pleinement
    // présentes dès la première image, sans fondu croisé
    const holder = new THREE.Group();
    holder.name = 'elongation-molecules';
    holder.userData.noPresence = true;
    root.add(holder);
    const sc = pre?.sc ?? buildScene(style);
    holder.add(sc.mol);
    for (const [o, k] of sc.rna.pickables) {
      if (k === 'molecules.items.intron') continue;
      if (typeof k === 'function') ctx.picking.register(o, () => 'molecules.items.mrna', { roleKey: k });
      else ctx.picking.register(o, k);
    }
    for (const [o, k] of sc.rib.pickables) ctx.picking.register(o, k);
    for (const [id, t] of sc.trnas) {
      const KEY = id === 'init' ? { 'molecules.items.trna': 'molecules.items.initiatorTrna', 'molecules.items.aminoAcid': 'molecules.items.methionine' } : {};
      for (const [o, k] of t.pickables) ctx.picking.register(o, KEY[k] ? KEY[k] : typeof k === 'function' && id === 'init' ? (i) => (k(i) === 'molecules.items.trna' ? 'molecules.items.initiatorTrna' : k(i)) : k);
    }
    for (const [o, k] of sc.ef2.pickables) ctx.picking.register(o, k);
    // résidus encore dans le tunnel (tassés, indiscernables) hors peptide signal : une seule entrée « chaîne
    // polypeptidique » dans « Dans la scène », plutôt que chaîne B, jonction et peptide C
    for (const [o, k] of sc.chain.pickables) {
      if (typeof k !== 'function' || !o.userData.residues) { ctx.picking.register(o, k); continue; }
      const base = o.userData.legendRoleOf;
      // (pastille neutre : la chaîne dans le tunnel mêle plusieurs segments ; false, et non null, pour ne pas
      // retomber sur le rôle du maillage)
      o.userData.legendRoleOf = (key) => (key === 'molecules.items.polypeptide' ? false : base?.(key) ?? null);
      ctx.picking.register(o, (id) => {
        const key = k(id), i = o.userData.residues[id];
        const j = Math.floor(b?.cs?.visible ?? 0) - 1 - i;
        return key !== 'molecules.items.region.signal' && j >= 0 && j <= TUNNEL_CAPACITY.value ? 'molecules.items.polypeptide' : key;
      });
    }
    ctx.picking.register(sc.ptc, 'molecules.items.ptc');
    const r = buildShots(ctx);
    const decor = pre?.decor ?? buildDecor(ctx, r);
    pre = null;
    group.add(decor.group);
    b = { group, holder, sc, mol: sc.mol, decor, ...r, fixed: [], st: null };
  },

  /** Construit à l'avance : géométries (par tranches), scène, décor, puis compile les shaders. */
  prepare(ctx, budget = 3) {
    if (b) return true;
    if (!prepareFactorGeometry('eef1a', budget)) return false;
    if (!prepareFactorGeometry('eef2', budget)) return false;
    if (!prepareRibosomeGeometry({ cutaway: { view: [...RIBO_VIEW] } }, budget)) return false;
    pre ??= {};
    if (!pre.sc) { pre.sc = buildScene(ctx.style); return false; }
    if (!pre.decor) { pre.decor = buildDecor(ctx, buildShots(ctx)); return false; }
    if (!pre.compiled && ctx.precompile) {
      const g = new THREE.Group();
      g.children.push(pre.sc.mol, pre.decor.group);
      pre.compiled = ctx.precompile(g);
      g.children.length = 0;
      return false;
    }
    return pre.compiled ? pre.compiled() : true;
  },

  relayout(ctx) {
    if (!b) return;
    const r = buildShots(ctx);
    Object.assign(b, { shots: r.shots, after: r.after, views: r.views, reducedShots: r.reducedShots, fixed: [] });
  },

  reducedCuts() { return b ? cutsOf(b.fixed) : []; },
  shotFits() { return b ? [...b.shots, ...b.after].map((k) => [k.at, k.fits ?? null, +(+k.dist).toFixed(1)]) : []; },

  update(t, frame, ctx) {
    if (!b) return;
    const s = t * DURATION;
    const bi = Math.max(0, BEATS.filter((x) => s >= x).length - 1);
    if (ctx.reducedMotion) {
      // essais et décodage : plan serré cadré sur l'ARNt déjà au site A (avec eEF1A) ; l'ARNt y entre par le bord
      const atA = bi === 1 || bi === 2, bond = bi === 4, sites = bi === 3 || (bi >= 5 && bi <= 8);
      const two = [b.sc.trnas.get('init').group, b.sc.trnas.get('c2').group];
      const actors = [...[...b.sc.trnas.values()].map((t) => t.group), b.sc.ef2.group, b.sc.rna.group];
      b.fixed[bi] ??= fitBeatShots(ctx, {
        // (sujet : les deux ARNt, eEF1A et l'ARNm lu, sans les sous-unités qui les entourent ; liaison : les
        // extrémités CCA, les deux acides aminés et le PTC ; accommodation, translocation à accélération : ARNt,
        // facteurs et ARNm)
        owners: atA ? [...two, b.sc.rna.group] : bond ? [...two, b.sc.ptc] : sites ? actors : [b.mol],
        s0: atA ? REDUCED_AT_A[0] : BEATS[bi] + 0.1, s1: atA ? REDUCED_AT_A[1] : (BEATS[bi + 1] ?? DURATION) - 0.1, key: b.reducedShots[bi],
        maxDist: fogSafeDist(ctx, 'cytoplasm', 60), radius: atA || bi === 8 ? 1.8 : bi === 3 ? 1.5 : bond ? 1.2 : sites ? REDUCED_SITES_R : 4, depth: atA || sites ? 2 : bond ? 1.2 : 2.5,
        ...(atA && { n: 4, split: 0 }), ...(bond && { split: 0 }),
        pose: (x) => { pose(x, ctx); return focusPoint(x, new THREE.Vector3()); },
      });
      // (marge : l'ARNt essayé, tenu à l'écart du site P, et eEF1A restent entiers dans le plan)
      if (atA && !b.fixed[bi].padded) { b.fixed[bi] = b.fixed[bi].map((p) => ({ ...p, shot: { ...p.shot, dist: p.shot.dist * 1.3 } })); b.fixed[bi].padded = true; }
    }
    pose(s, ctx);
    // raccord sans voile vers le chapitre 7 : il reprend ARNm, ribosome, ARNt et chaîne à l'identique ; ce chapitre
    // cache ses copies (son décor seul s'efface)
    b.holder.visible = !frame.outgoing;
    if (frame.presence < 1) ctx.style.setPresence(b.group, frame.presence);
    if (ctx.reducedMotion) {
      const kb = shotAt(b.fixed[bi], s);
      ctx.camera.setShot(v3(...kb.dir).multiplyScalar(kb.dist).add(v3(...kb.target)), kb.target, kb.fov);
    } else {
      const p = s < ELLIPSIS ? trackPose(b.shots, s) : trackPose(b.after, s);
      ctx.camera.setShot(v3(...p.position), p.target);
    }
    ctx.camera.setFocus(focusPoint(s, _fp), { range: focusRange(s) });
    // raccord vers le chapitre 7 : il reprend ces étiquettes au même endroit (pas de doublon)
    if (!frame.outgoing) labels(s, ctx);
  },

  exit() {
    if (!b) return;
    b.decor.dispose();
    const { sc } = b;
    sc.rna.dispose(); sc.rib.dispose(); sc.ef2.dispose(); sc.chain.dispose();
    for (const t of sc.trnas.values()) t.dispose();
    disposeObject(sc.ptc); disposeObject(sc.pairG); disposeObject(sc.frame);
    b.holder.removeFromParent();
    b.group.removeFromParent();
    b = null;
  },
};

const _fp = new THREE.Vector3();
/** Point net : les sites P et A (anticodons et extrémités CCA) ; à l'accélération, vers le tunnel ; après
 *  l'ellipse, la sortie du tunnel. */
function focusPoint(s, out) {
  out.copy(W(v3(L.sites.A.x * 0.5, 0.75, 0.15)));
  if (s >= ELLIPSIS) out.lerp(W(L.tunnelExit), 0.5);
  else {
    // liaison : le PTC et les deux acides aminés (plan serré), le temps du plan
    // accommodation : vers eEF1A·GDP qui se détache (nommé), sans quitter l'ARNt
    const kA = sm((s - S.accommodate + 0.4) / 0.8) * (1 - sm((s - BOND_AT) / 1.2));
    if (kA > 0) out.lerp(W(L.ccaAT.clone().add(EEF1A_OFF)), 0.35 * kA);
    const kB = bondShot(s);
    if (kB > 0) out.lerp(W(L.ptc.clone().lerp(L.cca.P.clone().lerp(L.cca.A, 0.5), 0.5)), kB);
    out.lerp(W(L.tunnel[Math.floor(L.tunnel.length / 2)]), 0.5 * sm((s - S.accelerate) / CAMERA_MIN_MOVE));
  }
  return out;
}
/** Demi-profondeur de la zone nette : resserrée sur les sites (les bords des sous-unités se fondent), en
 *  partant de la valeur par défaut au raccord (même image qu'à la fin du chapitre 5). */
const FOCUS_RANGE = [1.0, 0.5];
// accommodation : ARNt et eEF1A·GDP qui s'écarte, nets ensemble ; liaison : resserrée sur le PTC et les acides aminés
const RANGE_ACC = 0.9, RANGE_BOND = 0.25;
function focusRange(s) {
  if (s >= ELLIPSIS) return FOCUS_RANGE[0];
  let r = FOCUS_RANGE[0] + (FOCUS_RANGE[1] - FOCUS_RANGE[0]) * sm((s - 0.3) / CAMERA_MIN_MOVE);
  r += (RANGE_ACC - r) * sm((s - S.accommodate + 0.4) / 0.8) * (1 - sm((s - BOND_AT) / 1.2));
  // translocation (premier cycle) : eEF2, devant le site A, net avec les ARNt (sinon délavé par le flou)
  r += (RANGE_ACC - r) * sm((s - S.translocate + 0.2) / 0.8) * (1 - sm((s - S.release) / 0.8));
  return r + (RANGE_BOND - r) * bondShot(s);
}

// ── Étiquettes, bandeau, temps ────────────────────────────────────────────────────────────────────────────────
const ON_TRNA = 'trna|baseA|baseU|baseC|baseG|baseI|aaHydrophobic|aaPolar|aaBasic|aaAcidic|aaCysteine';
const ON_RNA = 'mrna|baseA|baseU|baseC|baseG';
const ON_AA = 'aaHydrophobic|aaPolar|aaBasic|aaAcidic|aaCysteine';
// perles de la chaîne naissante : matériau commun de rôle 'chainB' (couleur par instance, lentille des régions)
const ON_CHAIN = 'chainB';
const PTC_TOP = v3(-0.85, 0.35, 0.4); // repère local de la sphère (rayon 1) : côté gauche, hors des perles qui passent au-dessus
const LARGE_MARKS = [v3(-1.6, 2.4, 0.9), v3(-2.0, 1.9, 0.6), v3(0.2, 2.95, 0.4), v3(1.9, 2.3, 0.8), v3(-0.6, 2.8, 0.7)];
const W_LARGE = LARGE_MARKS.map(() => new THREE.Vector3());
const C1 = CYCLES[0];
// Au plus 3 étiquettes à la fois ; chaque terme reste ≥ 2,8 s (fenêtres en secondes du chapitre).
const WIN = {
  // étiquettes du chapitre 5 reprises au raccord : le 80S s'efface quand la caméra part vers les sites ; les
  // sites P et A restent nommés pendant l'étape (le texte nomme A, P et E), le site E les rejoint
  ready: [-1, 1.4],
  sites: [-1, 3.9],
  siteE: [1.4, 4.9],
  // (éteint avant le départ rapide de l'ARNt rejeté : la pastille ne le suit pas à plus de 40 px par image ; revue D4)
  trial: (w) => [w.at[0] + 0.3, w.at[3] - 0.2],
  mismatch: [C1.wrongs[0].at[1], C1.wrongs[C1.wrongs.length - 1].at[3] + 0.4],
  pair: [C1.steps[1][0], C1.steps[1][0] + 3.4],
  eef1aOff: [C1.steps[2][0], C1.steps[3][1] - 0.4],
  ptc: [C1.steps[4][0] - 0.6, C1.steps[4][1] + 1.0],
  // Met et Ala, nommées pendant la liaison (avec le PTC : 3 étiquettes)
  residues: [S.bond, C1.steps[4][1] + 1.0],
  eef2: [C1.steps[5][0] + 0.5, C1.steps[5][1]],
  shift: [C1.steps[5][0] + 0.4, C1.steps[5][0] + 4.0],
  eSite: [C1.steps[5][1] - 2.4, C1.steps[6][1] - 0.3],
  nextA: [S.release, S.faster + 0.8],
  tunnel: [S.accelerate + 0.4, ELLIPSIS - 0.5],
  emerge: [ELLIPSIS + 0.6, DURATION + 1],
};
const _box = new THREE.Box3();
const centerOf = (o, out) => _box.setFromObject(o).getCenter(out);

function labels(s, ctx) {
  const ov = ctx.overlay, tr = ctx.t;
  const { sc } = b;
  const st = b.st, ms = b.ms;
  const narrow = narrowOf(ctx);
  const pal = ctx.style.palette;
  const nt = (i, out) => sc.rna.group.localToWorld(sc.rna.nucleotidePosition(i, ms, out));
  const elbow = (t, out = _a) => t.group.localToWorld(t.anchor('elbow', undefined, out));
  const carrier = st.k === 1 ? sc.trnas.get('init') : sc.trnas.get(`c${st.k}`);
  const incoming = sc.trnas.get(`c${st.k + 1}`);
  const cyc = CYCLES[st.cycle];
  // le 80S prêt (mêmes termes et mêmes ancres qu'à la fin du chapitre 5 : étiquettes jumelles au raccord)
  const kR = fade(s, WIN.ready[0], WIN.ready[1]), kSi = fade(s, WIN.sites[0], WIN.sites[1]), kSe = fade(s, WIN.siteE[0], WIN.siteE[1]);
  if (kSi > 0) {
    ov.label(elbow(carrier), tr('chapters.initiation.labels.siteP'), { alpha: kSi, dx: -60, dy: -36, expect: ON_TRNA });
    ov.label(nt(AUG_CENTER + 3, _c), tr('chapters.initiation.labels.siteA', { codon: CODON2.rnaCodon }), { kind: 'tag', alpha: kSi, dx: 50, dy: 46, expect: ON_RNA });
  }
  if (kSe > 0) ov.label(nt(AUG_CENTER - 3, _c), tr('chapters.elongation.labels.siteEEmpty'), { kind: 'tag', alpha: kSe, dx: -60, dy: 46, expect: ON_RNA });
  if (kR > 0) {
    LARGE_MARKS.forEach((p, i) => W_LARGE[i].copy(p).applyMatrix4(sc.rib.large.matrixWorld));
    ov.labelAmong(W_LARGE, tr('chapters.initiation.labels.ribosome80S'), { blend: true, near: NEAR_RIB, alpha: kR, dx: 52, dy: -42, prefer: narrow ? [-0.2, 0.35] : [-0.3, 0.5], maxDepth: 60, expect: 'ribosome60S|ribosome40S' });
  }
  // premier cycle : chaque ARNt essayé est nommé avec son anticodon réel, puis « non apparié » au codon du site A
  // (cycles rapides : l'essai dure moins de 2,8 s, il n'est montré que dans le bandeau)
  if (st.cycle === 0 && st.wrong) {
    const w = C1.wrongs[st.wrong.index], wt = sc.trnas.get(`w0.${st.wrong.index}`);
    const kN = fade(s, ...WIN.trial(w));
    if (kN > 0 && wt.group.visible) ov.label(elbow(wt), tr('chapters.elongation.labels.trialTrna', trnaText(w.key)), { alpha: kN, dx: narrow ? 10 : 110, dy: narrow ? -120 : -40, expect: ON_TRNA });
    const kE = fade(s, ...WIN.trial(w));
    if (kE > 0 && st.wrong.index === 0) ov.label(centerOf(wt.group.getObjectByName('factor:eef1a'), _b), tr('chapters.elongation.labels.eef1aGtp'), { alpha: kE, dx: narrow ? 20 : 110, dy: narrow ? 70 : 34, expect: 'eef1a' });
  }
  {
    const kT = fade(s, WIN.mismatch[0], WIN.mismatch[1]);
    if (kT > 0) ov.label(nt(pCenter(2), _c), tr('chapters.elongation.labels.mismatch', { codon: CODON2.rnaCodon }), { kind: 'tag', alpha: kT, dx: 46, dy: 50, expect: ON_RNA });
  }
  // l'ARNt accepté de chacun des trois premiers cycles, avec son anticodon réel
  if (st.cycle <= 2 && incoming.group.visible) {
    const t0 = cyc.steps[0][0];
    // (cycles 2 et 3 : nommé une fois l'arrivée rapide amortie ; revue D4)
    const kA = st.cycle === 0 ? fade(s, t0 + 0.6, S.bond) : fade(s, t0 + 0.45, t0 + 3.85);
    // (premier cycle : le site A nommé à l'arrivée, dans la même étiquette ; le site P l'est depuis 218 s)
    if (kA > 0) ov.label(elbow(incoming), tr(st.cycle === 0 ? 'chapters.elongation.labels.trnaSiteA' : 'chapters.elongation.labels.trna', { aa: codon(st.k + 1).aa3, anticodon: aligned(matureAt(st.k + 1)) }), { alpha: kA, dx: narrow ? 40 : 110, dy: narrow ? 74 : -38, expect: ON_TRNA });
  }
  // appariement (premier cycle) : G–C, C–G, puis C•I (appariement bancal)
  const kP = fade(s, WIN.pair[0], WIN.pair[1]);
  // (ancre : coin du cadre ; la pastille s'en écarte vers la droite, hors du cadre)
  if (kP > 0 && st.cycle === 0 && sc.pairG.visible) ov.label(FRAME_TR, tr('chapters.elongation.labels.paired', { codon: CODON2.rnaCodon, anticodon: aligned(matureAt(2)) }), { kind: 'tag', alpha: kP, dx: narrow ? 0 : 70, dy: narrow ? -114 : -44, expect: `${ON_TRNA}|ribosome40S|ribosome60S|mrna` });
  // GTP hydrolysé : eEF1A·GDP se détache
  const kO = fade(s, WIN.eef1aOff[0], WIN.eef1aOff[1]);
  const ef1 = incoming.group.getObjectByName('factor:eef1a');
  if (kO > 0 && st.cycle === 0 && ef1?.visible && st.eef1a > 0.12) ov.label(centerOf(ef1, _b), tr('chapters.elongation.labels.eef1aGdp'), { alpha: kO, dx: narrow ? 62 : 110, dy: 34, expect: 'eef1a' });
  // liaison peptidique : centre peptidyl-transférase (ARNr), la chaîne passe de l'ARNt du site P à celui du site A
  const kC = fade(s, WIN.ptc[0], WIN.ptc[1]);
  if (kC > 0 && st.cycle === 0 && sc.ptc.visible) ov.label(sc.ptc.localToWorld(_b.copy(PTC_TOP)), tr('chapters.elongation.labels.ptc'), { alpha: kC, dx: -96, dy: -56, expect: 'rrna' });
  // (pastilles de part et d'autre, à hauteur des acides aminés : jamais sur le geste, qui passe au-dessus)
  const kX = fade(s, WIN.residues[0], WIN.residues[1]);
  if (kX > 0 && st.cycle === 0) {
    const met = b.cs.visible > 0 ? sc.chain.anchors(b.cs).nTerminus : carrier.group.localToWorld(carrier.anchor('aminoAcid', undefined, _b));
    ov.label(met, tr('chapters.elongation.labels.residue', { aa: codon(1).aa3 }), { alpha: kX, dx: narrow ? -60 : -150, dy: narrow ? 12 : 44, expect: `${ON_CHAIN}|${ON_AA}` });
    ov.label(incoming.group.localToWorld(incoming.anchor('aminoAcid', undefined, _c)), tr('chapters.elongation.labels.residue', { aa: codon(2).aa3 }), { alpha: kX, dx: narrow ? 60 : 110, dy: 12, expect: `${ON_CHAIN}|${ON_AA}` });
  }
  // translocation : eEF2·GTP ; l'ARNm avance d'un codon (3 nt)
  const kF = fade(s, WIN.eef2[0], WIN.eef2[1]);
  if (kF > 0 && st.cycle === 0 && sc.ef2.group.visible) ov.label(centerOf(sc.ef2.group, _b), tr('chapters.elongation.labels.eef2'), { alpha: kF, dx: narrow ? 60 : 110, dy: -30, expect: 'eef2' });
  const kS = fade(s, WIN.shift[0], WIN.shift[1]);
  if (kS > 0 && st.cycle === 0) ov.label(nt(pCenter(4) - 1, _c), tr('chapters.elongation.labels.shift'), { kind: 'tag', alpha: kS, dx: 40, dy: 56, expect: ON_RNA });
  // l'ARNt désacylé passe au site E, puis s'en va ; le site A, vide, fait face au codon 3
  const kRe = fade(s, WIN.eSite[0], WIN.eSite[1]);
  // (s'efface avec l'ARNt qui sort : pas d'étiquette sur un ARNt déjà parti)
  const vRe = 1 - sm((st.eExit - 0.15) / 0.3);
  if (kRe * vRe > 0 && st.cycle === 0 && carrier.group.visible) ov.label(elbow(carrier), tr('chapters.elongation.labels.eSite'), { alpha: kRe * vRe, dx: narrow ? -30 : -60, dy: narrow ? -96 : -120, expect: ON_TRNA });
  const kN = fade(s, WIN.nextA[0], WIN.nextA[1]);
  if (kN > 0) ov.label(nt(pCenter(3), _c), tr('chapters.initiation.labels.siteA', { codon: codon(3).rnaCodon }), { kind: 'tag', alpha: kN, dx: 50, dy: 46, expect: ON_RNA });
  // accélération : la chaîne s'allonge dans le tunnel de la 60S
  const kU = fade(s, WIN.tunnel[0], WIN.tunnel[1]);
  // (ancre sur l'axe du tunnel, au-delà de la chaîne ; pastille sur le côté : jamais sur la chaîne qui monte)
  if (kU > 0) ov.label(W(L.tunnel[3]), tr('chapters.elongation.labels.tunnel'), { alpha: kU, dx: narrow ? 70 : 100, dy: -6, expect: `ribosome60S|${ON_CHAIN}` });
  // après l'ellipse : le peptide signal sort du tunnel, extrémité N en tête
  const kM = fade(s, WIN.emerge[0], WIN.emerge[1]);
  if (kM > 0 && b.cs.visible > 0) {
    const e = emergedResidues(Math.floor(b.cs.visible)).value;
    if (e > 0) {
      const a = sc.chain.anchors(b.cs);
      ov.label(a.nTerminus, tr('chapters.elongation.labels.nTerminus'), { kind: 'end', alpha: kM, dx: -30, dy: -30, color: pal.signalPeptide, expect: ON_CHAIN });
    }
    // le peptide signal, nommé une fois sorti en entier (aa 1 à 24)
    if (e >= SIGNAL.end) {
      const mid = sc.chain.residuePosition(Math.round(SIGNAL.end / 2), b.cs, _b);
      ov.label(mid, tr('chapters.elongation.labels.signal', { from: String(SIGNAL.start), to: String(SIGNAL.end) }), { alpha: kM, dx: 64, dy: -36, expect: ON_CHAIN });
    }
    // (la chaîne sort par ce point : elle le recouvre)
    ov.label(W(L.tunnelExit), tr('chapters.elongation.labels.tunnelExit'), { kind: 'tag', alpha: kM, dx: -60, dy: 40, expect: `ribosome60S|${ON_CHAIN}` });
  }

  // bandeau : ARNm, anticodons des ARNt présents (3′→5′, alignés), chaîne (N → C, teintes des segments). Le cadre
  // et les repères des sites E, P, A sont fixes (ribosome) ; les lettres défilent avec l'ARNm pendant la
  // translocation (fraction de colonne, comme la scène). Cadre : le codon du site A, dès le raccord.
  const H = narrow ? 4 : 8;
  const pos = pCenter(st.k) + st.translocate;          // nucléotide au centre du site P (fractionnaire)
  const c = Math.floor(pos + 1e-6);
  const cols = Array.from({ length: 2 * H + 2 }, (_, i) => c - H + i); // + 1 colonne de réserve (défilement)
  const seq = SEQUENCES.mrna.seq;
  const acRow = cols.map(() => ' '), acUnpaired = cols.map(() => false);
  // (unpaired : bases de l'anticodon sans paire avec le codon d'en face, calculées par pairing : ARNt rejeté)
  const put = (n, mature, unpaired = false) => {
    const a = aligned(mature), p = unpaired ? pairing(codon(n).rnaCodon, mature) : null;
    for (let i = 0; i < 3; i++) { const col = pCenter(n) - 1 + i - (c - H); if (col >= 0 && col < cols.length) { acRow[col] = a[i]; acUnpaired[col] = !!p && !p[i]; } }
  };
  if (st.eExit < 0.5) put(st.k, matureAt(st.k));                       // site P, puis E
  // (à l'arrivée seulement, comme le cadre de la scène : ARNt accepté arrivé au site A ; essai : à l'arrêt, pendant la vérification)
  if (st.arrive >= 0.999) put(st.k + 1, matureAt(st.k + 1));          // au site A, puis P
  const trial = !(st.arrive >= 0.999) && st.wrong && st.wrong.check > 0 && st.wrong.reject < 0.5;
  if (trial) put(st.k + 1, HUMAN_TRNA[cyc.wrongs[st.wrong.index].key].mature, true);
  const chainRow = cols.map(() => ' '), chainCol = cols.map(() => null);
  for (let n = 1; n <= st.chain; n++) {
    const col = pCenter(n) - (c - H);
    if (col >= 0 && col < cols.length) { chainRow[col] = codon(n).aa1; chainCol[col] = pal[REGION_ROLE[codon(n).region]]; }
  }
  // début de la chaîne (Met 1) sorti de la fenêtre : « N… », pour ne pas lire la chaîne comme commençant à l'écran
  const chainCut = st.chain >= 1 && pCenter(1) - (c - H) < 0;
  const mark = cols.indexOf(MRNA.startCodon.start - 1);
  ov.sequence({
    rows: [
      { label: tr('chapters.elongation.seq.mrna'), five: '5′', three: '3′', color: pal.mrna, letters: cols.map((i) => (i >= 0 && i < seq.length ? seq[i] : ' ')) },
      { label: tr('chapters.elongation.seq.anticodons'), five: '3′', three: '5′', color: pal.trna, letters: acRow, unpaired: acUnpaired },
      { label: tr('chapters.elongation.seq.chain'), five: chainCut ? 'N…' : 'N', three: 'C', color: pal[REGION_ROLE[codon(st.chain || 1).region]], letters: chainRow, plain: true, colors: chainCol },
    ],
    cursor: H + 2, cursorSpan: 3, scroll: pos - c,
    // essai : mention sous l'anticodon rejeté, dans la rangée de la chaîne, centrée dans le cadre du site A (vide)
    fills: trial && acUnpaired.some(Boolean) ? [{ row: 2, col: H + 2, span: 3, text: tr('chapters.elongation.seq.unpaired'), alert: true }] : [],
    // codon au site A (table du code génétique) : le suivant dès que ses lettres occupent le cadre de la bande
    // (mi-translocation, 1,5 nucléotide de défilement)
    codon: { codon: codon(st.k + 1 + (st.translocate >= 1.5 ? 1 : 0)).rnaCodon, site: 'A' },
    // +1 : seulement hors des repères des sites (même ligne)
    mark: mark >= 0 && (mark < H - 4 || mark > H + 4) ? mark : -1,
    sites: [['siteE', H - 4], ['siteP', H - 1], ['siteA', H + 2]].map(([k, col]) => ({ col, span: 3, text: tr(`chapters.elongation.seq.${k}`) })),
  });

  // temps : ralenti du cycle en cours (rejets compris), ellipse déclarée, ou durée non chiffrée (attente)
  // (accélération : une seule mention pour toute l'étape, de ×6 à ×11 ; ellipse : ≥ 3 s à partir de la coupe)
  let note;
  if (s >= ELLIPSIS && s < ELLIPSIS + ELLIPSIS_NOTE) note = tr('ui.chapter.ellipsisCodons', { from: String(ELLIPSIS_FROM), to: String(ELLIPSIS_TO), s: ctx.formatNumber(Math.round((ELLIPSIS_TO - ELLIPSIS_FROM + 1) / RATE)) });
  else if (s >= S.accelerate && s < ELLIPSIS) note = tr('ui.chapter.slowed', { min: ctx.formatNumber(Math.min(...FAST.map(slowOf))), max: ctx.formatNumber(Math.max(...FAST.map(slowOf))) });
  else if (s >= cyc.start - 0.4 && s < cyc.end + 0.4) note = tr('ui.chapter.slowedBy', { x: ctx.formatNumber(slowOf(cyc)) });
  else note = tr('ui.chapter.timeUnquantified');
  ov.note(note);
  ov.scale(1 / SCENE_UNITS_PER_NM);
}
