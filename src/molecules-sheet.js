// Planche des molécules (molecules.html) : page de contrôle hors parcours pour les réviseurs.
// Montre chaque constructeur de src/molecules/ dans le style 09, une par une (← / →) ou toutes à
// l'échelle, avec son nom, sa taille réelle (src/data/facts.js), la taille du modèle à l'écran et des
// curseurs pour ses paramètres d'animation. L'état affiché est une fonction pure (paramètres, temps).
// Lien direct vers une molécule : molecules.html#ribosome ; vue à l'échelle : #scale.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { t, getLang, setLang, onLangChange, applyDom, formatNumber } from './i18n/index.js';
import { Engine } from './core/engine.js';
import { Picking } from './core/picking.js';
import { style } from './style/index.js';
import { SEQUENCES, CODONS, MRNA, PRO_OFFSET, PREPRO_LENGTH, REGIONS } from './data/insulin.js';
import * as M from './molecules/index.js';

const $ = (id) => document.getElementById(id);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ── Chemins utiles ────────────────────────────────────────────────────────────────────────────
/** Ressort lâche (ARN compacté pour tenir à l'écran) : longueur, rayon, pas par tour. */
function coilPath(length, radius = 3.2, rise = 1.6) {
  const pts = [];
  const turns = length / (2 * Math.PI * radius);
  const n = Math.ceil(turns * 24) + 2;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * turns * Math.PI * 2;
    const r = radius * (1 + 0.08 * Math.sin(a * 2.3));
    pts.push(v3(Math.cos(a) * r, (i / n) * turns * rise - (turns * rise) / 2, Math.sin(a) * r));
  }
  return new M.Path(pts);
}

// ── Entrées de la planche ─────────────────────────────────────────────────────────────────────
// build(style, p) → objet { group, update, pickables, dispose, labels?(state) } ; state(p, time) → état.
// rebuild : paramètres qui reconstruisent l'entrée (fin du glissement) ; place : lieu (ou fonction de p).
const P = (id, min, max, step, value) => ({ id, min, max, step, value });
const cdsCodon = (k) => CODONS[k - 1];
const RNA_MATURE = M.matureMrnaModel();
const MRNA_DNA = SEQUENCES.mrna.seq.replace(/U/g, 'T'); // brin codant du transcrit (+1 = 1er nt de l'ARNm)
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

// Pol II : chemin de l'ADN recadré en amont (le promoteur n'est pas dans les données) et pb sous le site actif
const POL_LAYOUT = M.polIILayout();
const POL_PATH = (() => {
  const pts = [...POL_LAYOUT.dnaPath].reverse(); // amont → aval : le 5′ du brin codant est en amont
  pts.splice(0, 2, pts[1].clone().lerp(pts[2], 0.45));
  return new M.Path(pts);
})();
const POL_CENTER = (() => {
  let best = 0, bestD = Infinity;
  for (let sArc = 0; sArc < 8; sArc += 0.005) {
    const d = POL_PATH.point(sArc).distanceTo(POL_LAYOUT.activeSite);
    if (d < bestD) { bestD = d; best = sArc; }
  }
  return Math.round(best / M.DNA.rise);
})();

const ENTRIES = [
  {
    id: 'dna', item: 'dna', size: 'dnaDiameter', place: 'nucleus',
    params: [P('bubbleOpen', 0, 1, 0.01, 0.8), P('bubbleCenter', 0, 47, 0.1, 24), P('bubbleWidth', 6, 30, 1, 14)],
    build: (s) => {
      const seq = SEQUENCES.cdsCodingDna.seq.slice(0, 48);
      const dna = M.createDna(s, { sequence: seq });
      dna.labels = (st) => {
        const a = dna.anchors(st);
        const up = v3(0, 0.42, 0), down = v3(0, -0.42, 0);
        return [[a.coding5.clone().add(up), `5′ · ${t('molecules.items.codingStrand.name')}`], [a.coding3.clone().add(up), '3′'],
          [a.template3.clone().add(down), `3′ · ${t('molecules.items.templateStrand.name')}`], [a.template5.clone().add(down), '5′']];
      };
      return dna;
    },
    state: (p, time) => ({ time, bubble: { center: p.bubbleCenter, width: p.bubbleWidth, open: p.bubbleOpen } }),
  },
  {
    id: 'mrna', item: 'mrna', size: null, place: 'nucleus',
    params: [P('visible', 1, RNA_MATURE.sequence.length, 1, RNA_MATURE.sequence.length), P('codon', 1, CODONS.length, 1, 1),
      P('polyA', 0, 40, 1, 40), P('cap', 0, 1, 0.01, 1), P('dimUtr', 0, 1, 1, 1)],
    build: (s) => {
      const rna = M.createRna(s, { ...RNA_MATURE, cap: true, polyA: 40, path: coilPath((RNA_MATURE.sequence.length + 40) * M.NT_SPACING, 4.2, 2.2) });
      rna.labels = (st) => {
        const a = rna.anchors(st);
        const vis = st.visible ?? rna.length;
        const out = [[a.fivePrime, '5′'], [a.threePrime, '3′']];
        // pas d'étiquette sur un nucléotide pas encore synthétisé
        if (vis >= MRNA.startCodon.end) out.push([rna.nucleotidePosition(MRNA.startCodon.start, st), MRNA.startCodon.codon]);
        if (vis >= MRNA.stopCodon.end) out.push([rna.nucleotidePosition(MRNA.stopCodon.start, st), MRNA.stopCodon.codon]);
        return out;
      };
      return rna;
    },
    state: (p, time) => ({
      time, visible: p.visible, polyA: p.polyA, cap: p.cap, dim: p.dimUtr ? ['utr5', 'utr3'] : [],
      highlight: { start: cdsCodon(p.codon).mrnaStart - 1, length: 3, amount: p.visible >= cdsCodon(p.codon).mrnaStart + 2 ? 1 : 0 },
    }),
  },
  {
    id: 'preMrna', item: 'preMrna', size: null, place: 'nucleus',
    params: [P('branch', 0, 1, 0.01, 0.6), P('ligate', 0, 1, 0.01, 0), P('gone', 0, 1, 0.01, 0)],
    build: (s) => {
      const m = M.preMrnaModel({ intronScale: 0.12 });
      const rna = M.createRna(s, { sequence: m.sequence, segments: m.segments, cap: true, pickKey: 'molecules.items.preMrna', path: coilPath(m.sequence.length * M.NT_SPACING, 4.6, 2.4) });
      rna.labels = (st) => {
        const out = [];
        for (const id of ['exon1', 'exon2', 'exon3']) {
          const r = rna.segmentRange(id, st);
          out.push([r.start.clone().lerp(r.end, 0.5), t(`data.gene.${id}`)]);
        }
        const a = rna.anchors(st);
        out.push([a.fivePrime, '5′'], [a.threePrime, '3′']);
        if ((st.splice?.[0]?.branch ?? 0) > 0.05 && (st.splice?.[0]?.gone ?? 0) < 0.5) {
          out.push([rna.nucleotidePosition(rna.branchPoint('intron1'), st).clone().add(v3(0, 0.35, 0)), t('molecules.items.branchPoint.name')]);
        }
        return out;
      };
      return rna;
    },
    state: (p, time) => ({ time, splice: ['intron1', 'intron2'].map((segment) => ({ segment, branch: p.branch, ligate: p.ligate, gone: p.gone })) }),
  },
  {
    id: 'polII', item: 'rnaPolII', size: 'polII', place: 'nucleus', view: [0.25, 0.45, 1],
    params: [P('clamp', 0, 1, 0.01, 1), P('transcribed', POL_CENTER + 1, 60, 1, 40)],
    build: (s) => {
      const pol = M.createPolII(s);
      const L = pol.layout;
      const dna = M.createDna(s, { sequence: MRNA_DNA.slice(0, 110), path: POL_PATH });
      // ARN naissant : commence au +1 (début de la 5′UTR) ; coiffe posée vers 20–30 nt
      const rna = M.createRna(s, { sequence: SEQUENCES.mrna.seq.slice(0, 60), cap: true, segments: [{ id: 'utr5', type: 'utr5', from: MRNA.utr5.start, to: MRNA.utr5.end }, { id: 'cds', type: 'cds', from: MRNA.cds.start, to: 60 }], pickKey: 'molecules.items.preMrna' });
      const group = new THREE.Group();
      group.add(pol.group, dna.group, rna.group);
      const [c0, c1] = M.CAP_AT_NT.range;
      const parts = (st) => {
        const n = st.transcribed;
        const active = n - 1; // pb du dernier nucléotide transcrit, sous le site actif
        const dnaState = { time: st.time, motion: 0, shift: POL_CENTER - active, bubble: { center: active - 2, width: 14, open: 1 } };
        const path = M.transcriptPath({ dna, active, dnaState, layout: L });
        return { n, active, dnaState, rnaState: { time: st.time, motion: 0, visible: n, anchor: 'threePrime', path, wiggle: 0, cap: smooth((n - c0) / (c1 - c0)) } };
      };
      return {
        group,
        update: (st) => {
          const q = parts(st);
          pol.update({ ...st, motion: 0 });
          dna.update(q.dnaState);
          rna.update(q.rnaState);
        },
        pickables: [...pol.pickables, ...dna.pickables, ...rna.pickables],
        dispose: () => { pol.dispose(); dna.dispose(); rna.dispose(); },
        labels: (st) => {
          const q = parts(st);
          const a = rna.anchors(q.rnaState);
          const mid = dna.templateBaseTip(q.active - 4, q.dnaState, new THREE.Vector3());
          const d = dna.anchors(q.dnaState);
          return [[a.fivePrime, q.rnaState.cap > 0.5 ? `5′ · ${t('molecules.items.cap.name')}` : '5′ (+1)'], [mid.clone().add(v3(0, -0.5, 0.2)), t('molecules.items.hybrid.name')],
            [d.template5.clone().add(v3(0, -0.4, 0)), t('molecules.items.templateStrand.name')], [d.coding3.clone().add(v3(0, 0.4, 0)), t('molecules.items.codingStrand.name')]];
        },
        measureOf: pol.group,
      };
    },
    state: (p, time) => ({ time, clamp: p.clamp, transcribed: p.transcribed }),
  },
  {
    id: 'ribosome', item: 'ribosome', size: 'ribosome80S', place: 'cytoplasm', view: [-0.65, 0.35, 0.75], rebuild: ['pCodon'],
    params: [P('pCodon', 2, PREPRO_LENGTH - 1, 1, 70), P('assembly', 0, 1, 0.01, 1), P('ratchet', -0.15, 0.15, 0.005, 0),
      P('arrive', 0, 1, 0.01, 1), P('accommodate', 0, 1, 0.01, 1), P('reject', 0, 1, 0.01, 0), P('transfer', 0, 1, 0.01, 0), P('translocate', 0, 3, 0.01, 0)],
    build: (s, p) => buildRibosomeEntry(s, p.pCodon),
    state: (p, time) => ({ time, assembly: p.assembly, ratchet: p.ratchet, arrive: p.arrive, accommodate: p.accommodate, reject: p.reject, transfer: p.transfer, translocate: p.translocate }),
  },
  {
    id: 'trna', item: 'trna', size: 'trna', place: 'cytoplasm',
    params: [P('charged', 0, 1, 0.01, 1), P('eef1a', 0, 1, 0.01, 0), P('peptidyl', 0, 1, 1, 0)], view: [1, 0.25, 0.2],
    build: (s) => {
      const c = cdsCodon(2);
      const tr = M.createTrna(s, { codon: c.rnaCodon, withEef1a: true });
      tr.labels = (st) => {
        const out = [[tr.anchors.anticodon.clone().add(v3(0, -0.4, 0)), `${t('molecules.items.anticodon.name')} ${tr.anticodon} (3′→5′)`]];
        if ((st.charged ?? 1) > 0.5 && !(st.peptidyl > 0)) out.push([tr.anchors.aminoAcid.clone().add(v3(0, 0.3, 0)), c.aa3]);
        return out;
      };
      return tr;
    },
    state: (p, time) => ({ time, charged: p.charged, eef1a: p.eef1a, peptidyl: p.peptidyl }),
  },
  {
    id: 'synthetase', item: 'synthetase', size: null, place: 'cytoplasm',
    params: [P('charged', 0, 1, 0.01, 0.5)],
    build: (s) => {
      const c = cdsCodon(2);
      const rs = M.createSynthetase(s);
      const tr = M.createTrna(s, { codon: c.rnaCodon });
      const group = new THREE.Group();
      group.add(rs.group, tr.group);
      return { group, update: (st) => { rs.update(st); tr.update(st); }, pickables: [...rs.pickables, ...tr.pickables], dispose: () => { rs.dispose(); tr.dispose(); } };
    },
    state: (p, time) => ({ time, charged: p.charged }),
  },
  {
    id: 'polypeptide', item: 'polypeptide', size: null, place: (p) => (p.fold > 0 ? 'erLumen' : 'cytoplasm'), reframe: true,
    params: [P('visible', 1, 110, 1, 110), P('fold', 0, 1, 0.01, 0), P('bridges', 0, 1, 0.01, 0), P('lens', 0, 1, 1, 0),
      P('signalCut', 0, 1, 0.01, 0), P('cMove', 0, 1, 0.01, 0), P('trim', 0, 1, 0.01, 0)],
    build: (s) => {
      const pp = M.createPolypeptide(s, { folded: M.foldedProinsulin({ firstPrepro: 1 }), path: M.wavyPath({ length: 110 * M.AA_SPACING, amplitude: 1.4, wavelength: 7, seed: 3 }) });
      pp.labels = (st) => { const a = pp.anchors(st); return [[a.nTerminus, 'N'], [a.cTerminus, 'C']]; };
      return pp;
    },
    state: (p, time) => {
      const bc = REGIONS.find((r) => r.id === 'bcJunction').prepro, ca = REGIONS.find((r) => r.id === 'caJunction').prepro;
      return {
        time, visible: p.visible, fold: p.fold, bridges: p.bridges, colorBy: p.lens ? 'class' : 'region',
        // le repliement se fait dans la lumière du RE, après la coupure du peptide signal
        hide: [{ from: 1, to: PRO_OFFSET, amount: Math.max(p.signalCut, Math.min(1, p.fold * 3)) },
          // CPE : les doublets basiques ne partent qu'une fois le peptide C libéré par PC1/3
          { from: bc.start, to: bc.end, amount: Math.min(p.trim, p.cMove) }, { from: ca.start, to: ca.end, amount: Math.min(p.trim, p.cMove) }],
        // PC1/3 coupe après chaque doublet : RR reste au bout de la chaîne B, KR au bout du peptide C qui s'en va
        move: [{ from: bc.end + 1, to: ca.end, offset: [0, 3, 2.5], amount: p.cMove }],
      };
    },
  },
  ...['capComplex', 'initiationFactors', 'eef1a', 'eef2', 'erf1', 'erf3', 'spliceosome', 'nxf1', 'srp', 'srpReceptor', 'sec61', 'signalPeptidase', 'pdi', 'pc13', 'cpe'].map((kind) => ({
    id: kind, item: kind, size: M.MOLECULE_SIZE_FACT[kind] === 'trna' ? 'trna' : null, likeTrna: kind === 'erf1',
    place: { sec61: 'erLumen', signalPeptidase: 'erLumen', pdi: 'erLumen', pc13: 'granule', cpe: 'granule', spliceosome: 'nucleus', nxf1: 'nucleus' }[kind] ?? 'cytoplasm',
    params: [],
    build: (s) => M.createFactor(s, kind),
    state: (p, time) => ({ time }),
  })),
  { id: 'nuclearPore', item: 'nuclearPore', size: 'nuclearPore', place: 'pore', params: [], build: (s) => M.createNuclearPore(s), state: (p, time) => ({ time }), view: [0.55, 0.65, 1] },
  { id: 'nuclearEnvelope', item: 'nuclearEnvelope', size: null, place: 'pore', params: [], build: (s) => M.createNuclearEnvelope(s), state: (p, time) => ({ time }), view: [0.4, 0.45, 1] },
  { id: 'erMembrane', item: 'erMembrane', size: null, place: 'erLumen', params: [], build: (s) => M.createErMembrane(s, { stack: 1 }), state: (p, time) => ({ time }), view: [0.3, 0.4, 1] },
  { id: 'golgi', item: 'golgi', size: null, place: 'golgi', params: [], build: (s) => M.createGolgi(s), state: (p, time) => ({ time }), view: [0.15, 0.3, 1] },
  { id: 'granule', item: 'granule', size: 'granule', place: 'granule', params: [P('maturity', 0, 1, 0.01, 1)], build: (s) => M.createGranule(s), state: (p, time) => ({ time, maturity: p.maturity }) },
  { id: 'betaCell', item: 'betaCell', size: 'betaCell', place: 'cytoplasm', params: [], build: (s) => M.createBetaCell(s), state: (p, time) => ({ time }), ownScale: true, view: [0.25, 0.15, 1] },
  { id: 'insulinMonomer', item: 'insulinMonomer', size: 'insulinMonomer', place: 'cytoplasm', params: [P('bridges', 0, 1, 0.01, 1), P('beads', 0, 1, 0.01, 0)], build: (s) => M.createInsulin(s, { form: 'monomer' }), state: (p, time) => ({ time, bridges: p.bridges, beads: p.beads }) },
  // vue le long de l'axe d'ordre 3 (+y) : symétrie lisible
  { id: 'insulinHexamer', item: 'insulinHexamer', size: 'insulinHexamer', place: 'granule', reframe: true, params: [P('dissociate', 0, 1, 0.01, 0), P('beads', 0, 1, 0.01, 0)], build: (s) => M.createInsulin(s, { form: 'hexamer' }), state: (p, time) => ({ time, dissociate: p.dissociate, beads: p.beads }), view: [0.12, 1, 0.3] },
];

/**
 * Ribosome en élongation au codon k (site P) : ARNm, ARNt du site P (peptidyl-ARNt), aminoacyl-ARNt qui arrive
 * au site A avec eEF1A, chaîne naissante (résidus 1…k, puis k + 1 après le transfert) dans le tunnel, eEF2.
 * ARNm et ARNt suivent la petite sous-unité ; la chaîne suit le CCA de l'ARNt qui la porte puis le tunnel (60S).
 */
function buildRibosomeEntry(s, k) {
  const ribo = M.createRibosome(s, { largeOpacity: 0.16 });
  const L = ribo.layout;
  const pCodon = cdsCodon(k), aCodon = cdsCodon(k + 1);
  const mid = pCodon.mrnaStart; // nt du milieu du codon P (index 0-based = mrnaStart)
  const window = 60;
  const from = mid - window / 2;
  const rna = M.createRna(s, { sequence: SEQUENCES.mrna.seq.slice(from, from + window), path: M.straightPath([-(mid - from) * M.NT_SPACING, 0, 0], [1, 0, 0], window * M.NT_SPACING) });
  const tP = M.createTrna(s, { codon: pCodon.rnaCodon, seed: 3 });
  const tA = M.createTrna(s, { codon: aCodon.rnaCodon, withEef1a: true, seed: 4 });
  const ef2 = M.createEef2(s);
  const chain = M.createPolypeptide(s, { sequence: SEQUENCES.preproinsulin.seq.slice(0, k + 1), path: [L.ptc, ...L.tunnel] });
  const small = new THREE.Group(); // repère de la 40S (suit l'assemblage et la rotation)
  small.add(rna.group, tP.group, tA.group, ef2.group);
  const group = new THREE.Group();
  group.add(ribo.group, small, chain.group);
  const q = new THREE.Quaternion();
  const toEntry = (v) => v.clone().applyQuaternion(small.quaternion).add(small.position);

  function pose(st) {
    ribo.update(st);
    const body = ribo.small.parent;
    small.quaternion.copy(body.quaternion).multiply(ribo.small.quaternion);
    small.position.copy(ribo.small.position).applyQuaternion(body.quaternion).add(body.position);
    const assembled = (st.assembly ?? 1) > 0.98;
    const sh = assembled ? st.translocate : 0;
    const u = sh / 3;
    const transferred = assembled && st.transfer >= 0.5;
    // ARNt du site P (porte la chaîne jusqu'au transfert) → site E
    const acP = L.anticodon.P.clone().lerp(L.anticodon.E, u);
    const ccaP = L.cca.P.clone().lerp(L.cca.E, u);
    // aminoacyl-ARNt : arrivée, accommodation ou rejet, puis A → P à la translocation
    const d = M.aSiteDelivery({ arrive: st.arrive, accommodate: st.accommodate, reject: st.reject }, L);
    const acA = d.anticodon.lerp(L.anticodon.P, u);
    const ccaA = d.cca.lerp(L.cca.P, u);
    return { assembled, sh, u, transferred, acP, ccaP, acA, ccaA, d };
  }

  function update(st) {
    const o = pose(st);
    rna.update({ ...st, shift: o.sh, still: [0, window], wiggle: 0 });
    tP.group.position.copy(o.acP);
    tP.group.quaternion.copy(M.trnaPose(o.acP, o.ccaP, L.elbowDir, q));
    tP.update({ time: st.time, charged: o.transferred ? 0 : 1, peptidyl: o.transferred ? 0 : 1 });
    tA.group.visible = o.assembled && o.d.visible > 0;
    tA.group.position.copy(o.acA);
    tA.group.quaternion.copy(M.trnaPose(o.acA, o.ccaA, o.d.elbowHint, q));
    tA.update({ time: st.time, charged: 1, peptidyl: o.transferred ? 1 : 0, eef1a: o.d.eef1a });
    // eEF2 : entre au site A pendant la translocation (après le transfert), puis repart
    const e2 = o.transferred ? smooth(o.sh / 0.5) * (1 - smooth((o.sh - 2.4) / 0.6)) : 0;
    ef2.group.visible = e2 > 0.01;
    ef2.group.position.copy(L.anticodon.A).add(v3(0.15, 0.1, 0.35)).addScaledVector(v3(1.6, 0.9, 2.4), 1 - e2);
    ef2.update({ time: st.time });
    // chaîne : extrémité C sur le CCA de l'ARNt porteur, puis PTC et tunnel (60S), sortie courbe
    const k1 = o.transferred ? 1 : 0;
    const attach = toEntry(o.ccaP.clone().lerp(o.ccaA, smooth(st.transfer)));
    const tun = L.tunnel.map((_, i) => ribo.anchor(`tunnel.${i}`, st));
    const exit = tun[tun.length - 1];
    const nrm = exit.clone().sub(tun[tun.length - 2]).normalize();
    const side = v3(-1, 0, 0).addScaledVector(nrm, nrm.x).normalize();
    const bin = new THREE.Vector3().crossVectors(nrm, side);
    // chaîne sortie : pelote lâche (hélice de rayon 0,55) près de la sortie, qui reste dans le cadre
    const outside = [exit.clone().addScaledVector(nrm, 0.5)];
    for (let j = 1; j <= 40; j++) {
      const a = j * 0.45;
      const axis = exit.clone().addScaledVector(nrm, 0.5 + a * 0.12).addScaledVector(side, a * 0.08);
      outside.push(axis.addScaledVector(side, Math.sin(a) * 0.55).addScaledVector(bin, (Math.cos(a) - 1) * 0.55));
    }
    const path = [attach, ...tun, ...outside];
    let tunnelLen = 0;
    for (let i = 1; i <= tun.length; i++) tunnelLen += path[i].distanceTo(path[i - 1]);
    chain.group.visible = o.assembled;
    chainState = { time: st.time, motion: st.motion, anchor: 'cTerminus', visible: k + k1, path, tunnel: { length: tunnelLen, capacity: M.TUNNEL_CAPACITY.value }, wiggle: 0.01 };
    chain.update(chainState);
  }
  let chainState = {};

  return {
    group, update,
    pickables: [...ribo.pickables, ...rna.pickables, ...tP.pickables, ...tA.pickables, ...ef2.pickables, ...chain.pickables],
    dispose: () => { ribo.dispose(); rna.dispose(); tP.dispose(); tA.dispose(); ef2.dispose(); chain.dispose(); },
    labels: (st) => {
      const o = pose(st);
      const above = (site) => toEntry(v3(L.sites[site].x, L.ptc.y + 0.75, 0.45));
      const out = [[above('E'), 'E'], [above('P'), 'P'], [above('A'), 'A']];
      const r = rna.anchors({ ...st, shift: o.sh, still: [0, window], wiggle: 0 });
      out.push([toEntry(r.fivePrime), '5′'], [toEntry(r.threePrime), '3′']);
      if (o.assembled) {
        const e = M.emergedResidues(k + (o.transferred ? 1 : 0));
        out.push([ribo.anchor('tunnelExit', st).add(v3(0.3, 0.4, 0)), e.value > 0 ? t('molecules.sheet.emerged', { n: e.value }) : t('molecules.sheet.inTunnel')]);
        if (e.value > 0) out.push([chain.anchors(chainState).nTerminus, 'N']);
      }
      return out;
    },
    measureOf: group, // ribosome et pelote de la chaîne sortie dans le cadre
  };
}

// Vue « toutes à l'échelle » : molécules de taille moléculaire en rang, pore et granule en fond.
const SCALE_SET = ['dna', 'insulinMonomer', 'insulinHexamer', 'trna', 'eef1a', 'eef2', 'erf1', 'synthetase', 'capComplex', 'initiationFactors', 'srp', 'sec61', 'signalPeptidase', 'pdi', 'pc13', 'cpe', 'polII', 'ribosome'];
const SCALE_ITEM = { polII: 'rnaPolII', capComplex: 'capComplex' }; // id de la vue → clé molecules.items
const SCALE_BUILD = {
  dna: (s) => M.createDna(s, { sequence: SEQUENCES.cdsCodingDna.seq.slice(0, 30), path: M.straightPath([0, -0.9, 0], [0, 1, 0], 30 * M.DNA.rise) }),
  ribosome: (s) => M.createRibosome(s),
  polII: (s) => M.createPolII(s),
  trna: (s) => M.createTrna(s, { codon: cdsCodon(2).rnaCodon }),
  synthetase: (s) => M.createSynthetase(s),
  insulinMonomer: (s) => M.createInsulin(s, { form: 'monomer' }),
  insulinHexamer: (s) => M.createInsulin(s, { form: 'hexamer' }),
};
const MAGNIFY = 4; // loupe sur l'hexamère d'insuline

// ── Application ───────────────────────────────────────────────────────────────────────────────
const canvas = $('stage');
const engine = new Engine(canvas, { adaptive: false });
engine.camera.far = 600;
const controls = new OrbitControls(engine.camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
const picking = new Picking(engine.camera, canvas);
const labelsEl = $('labels');
const leadersEl = $('leaders');
const SVG = 'http://www.w3.org/2000/svg';
const params = {};
let current = null; // { entry, mol, target, dist }
let index = 0;
let scaleMode = false;
let time = 0;

const placeOf = (entry, p) => (typeof entry.place === 'function' ? entry.place(p) : entry.place);

function setPlace(place, dist) {
  engine.ambience.apply({ [place]: 1 });
  // Même aspect de brouillard quelle que soit la taille de l'objet : densité ∝ 1 / distance de vue
  engine.ambience.fog.density *= Math.min(1, 14 / dist);
}

/** Boîte de la géométrie VISIBLE : objets masqués et instances d'échelle nulle exclus. */
const _m = new THREE.Matrix4(), _bs = new THREE.Vector3(), _bb = new THREE.Box3();
function visibleBox(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const g = o.geometry;
    if (!o.isInstancedMesh || !g.boundingBox) g.computeBoundingBox(); // géométries dynamiques (tubes) : recalcul
    if (g.boundingBox.isEmpty()) return;
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _m);
        if (_bs.setFromMatrixScale(_m).lengthSq() < 1e-12) continue; // instance masquée (échelle nulle)
        box.union(_bb.copy(g.boundingBox).applyMatrix4(_m).applyMatrix4(o.matrixWorld));
      }
    } else box.union(_bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
  });
  return box;
}

function sizeText(sizeKey) {
  const f = M.SIZES[sizeKey];
  if (!f) return null;
  const unit = f.unit === 'um' ? 'µm' : 'nm';
  const fmt = (x) => formatNumber(x, { maximumFractionDigits: 1 });
  let v;
  if (f.range) v = `${fmt(f.range[0])}–${fmt(f.range[1])}`;
  else if (f.dims) v = f.dims.map(fmt).join(' × ');
  else v = fmt(f.nm);
  return `≈ ${v} ${unit}${f.verified ? '' : ` (${t('molecules.sheet.unverified')})`}`;
}

function clearScene() {
  if (current) {
    if (Array.isArray(current.mols)) current.mols.forEach((m) => m.dispose());
    else current.mol.dispose();
  }
  picking.clear();
  labelsEl.replaceChildren();
  leadersEl.replaceChildren();
  for (const c of [...engine.root.children]) engine.root.remove(c);
  current = null;
}

/** Cadre la boîte : cible au centre de la géométrie visible, distance d'après sa taille. */
function frame(box, view = [0.35, 0.35, 1], pad = 1.0) {
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const r = Math.max(size.x, size.y, size.z) * 0.5;
  const dist = (r / Math.tan((engine.camera.fov * Math.PI) / 360)) * 1.35 * pad + r * 0.5;
  const dir = v3(...view).normalize();
  engine.camera.position.copy(c).addScaledVector(dir, dist);
  engine.camera.near = Math.max(0.02, dist / 300);
  engine.camera.updateProjectionMatrix();
  controls.target.copy(c);
  controls.update();
  return { target: c, dist };
}

/** Recadre sur la géométrie visible en gardant la direction de vue (après un changement de paramètre). */
function reframe() {
  if (!current?.entry) return;
  const box = visibleBox(current.mol.measureOf ?? current.mol.group);
  if (box.isEmpty()) return;
  const dir = engine.camera.position.clone().sub(controls.target).normalize();
  Object.assign(current, frame(box, dir.toArray()), { box });
  setPlace(placeOf(current.entry, params[current.entry.id]), current.dist);
  renderPanel();
}

function mount(entry, p) {
  const mol = entry.build(style, p);
  engine.root.add(mol.group);
  for (const [o, k] of mol.pickables) picking.register(o, k);
  mol.update(entry.state(p, time));
  return mol;
}

function show(i) {
  clearScene();
  scaleMode = false;
  $('scale').setAttribute('aria-pressed', 'false');
  index = (i + ENTRIES.length) % ENTRIES.length;
  const entry = ENTRIES[index];
  const p = (params[entry.id] ??= Object.fromEntries(entry.params.map((x) => [x.id, x.value])));
  const mol = mount(entry, p);
  const box = visibleBox(mol.measureOf ?? mol.group);
  // centrer la molécule sur l'origine
  const c = box.getCenter(new THREE.Vector3());
  mol.group.position.sub(c);
  box.translate(c.clone().negate());
  const f = frame(box, entry.view);
  setPlace(placeOf(entry, p), f.dist);
  current = { entry, mol, ...f, box };
  if (location.hash.slice(1) !== entry.id) location.hash = entry.id;
  renderPanel();
  buildParams();
}

/** Reconstruit l'entrée courante (paramètre structurel : codon du ribosome), caméra conservée. */
function rebuild() {
  const { entry, mol } = current;
  const offset = mol.group.position.clone();
  mol.dispose();
  picking.clear();
  for (const c of [...engine.root.children]) engine.root.remove(c);
  current.mol = mount(entry, params[entry.id]);
  current.mol.group.position.copy(offset);
}

function showScale() {
  clearScene();
  scaleMode = true;
  $('scale').setAttribute('aria-pressed', 'true');
  const mols = [];
  let x = 0;
  const row = new THREE.Group();
  engine.root.add(row);
  const items = [];
  for (const id of SCALE_SET) {
    const build = SCALE_BUILD[id] ?? ((s) => M.createFactor(s, id));
    const mol = build(style);
    mol.update({ time: 0 });
    const box = visibleBox(mol.group);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    mol.group.position.set(x + size.x / 2 - c.x, -box.min.y, -c.z);
    x += size.x + 0.8;
    row.add(mol.group);
    mols.push(mol);
    items.push({ mol, id, top: size.y, cx: x - size.x / 2 - 0.8 });
    for (const [o, k] of mol.pickables) picking.register(o, k);
  }
  row.position.x = -x / 2;
  // loupe : hexamère d'insuline agrandi au-dessus de l'original
  const hex = items.find((it) => it.id === 'insulinHexamer');
  const lens = M.createInsulin(style, { form: 'hexamer' });
  lens.update({ time: 0 });
  lens.group.scale.setScalar(MAGNIFY);
  const lensBox = visibleBox(lens.group);
  const lensR = lensBox.getSize(new THREE.Vector3()).length() / 2;
  const lensCenter = v3(hex.cx + row.position.x + 1.5, 4.2 + lensR, 0);
  lens.group.position.copy(lensCenter).sub(lensBox.getCenter(new THREE.Vector3()));
  engine.root.add(lens.group);
  mols.push(lens);
  for (const [o, k] of lens.pickables) picking.register(o, k);
  // fond : pore nucléaire et granule, à la même échelle
  const pore = M.createNuclearPore(style);
  pore.group.position.set(-x / 2 - 6, 9, -40);
  pore.group.rotation.x = Math.PI / 2;
  const granule = M.createGranule(style);
  granule.group.position.set(x / 2 + 20, 22, -80);
  engine.root.add(pore.group, granule.group);
  mols.push(pore, granule);
  // cadrage sur la largeur : la rangée occupe ~85 % de la zone libre à droite du panneau
  const aspect = engine.camera.aspect;
  const panel = Math.min(0.45, ($('side').getBoundingClientRect().right + 16) / canvas.clientWidth);
  const viewW = x / (0.85 * (1 - panel));
  const dist = viewW / 2 / (Math.tan((engine.camera.fov * Math.PI) / 360) * aspect);
  const target = v3(-viewW * (panel / 2), 2.6, 0); // centre de la zone libre
  controls.target.copy(target);
  engine.camera.position.copy(target).addScaledVector(v3(0, 0.12, 1).normalize(), dist);
  engine.camera.near = Math.max(0.02, dist / 300);
  engine.camera.updateProjectionMatrix();
  controls.update();
  const f = { target, dist };
  setPlace('cytoplasm', dist * 2); // brouillard très allégé : la rangée doit rester lisible de loin
  current = { entry: null, mols, items, row, lens: { center: lensCenter, r: lensR, hex }, ...f };
  if (location.hash.slice(1) !== 'scale') location.hash = 'scale';
  renderPanel();
  $('params').replaceChildren();
}

function renderPanel() {
  const n = ENTRIES.length;
  $('count').textContent = scaleMode ? '' : t('molecules.sheet.counter', { i: index + 1, n });
  const dl = $('sizes');
  dl.replaceChildren();
  const note = $('note');
  note.hidden = true;
  const add = (k, v) => { const dt = document.createElement('dt'); dt.textContent = k; const dd = document.createElement('dd'); dd.textContent = v; dl.append(dt, dd); };
  if (scaleMode) {
    $('name').textContent = t('molecules.sheet.allScale');
    $('summary').textContent = t('molecules.sheet.scaleNote', { units: formatNumber(M.SCENE_UNITS_PER_NM) });
    $('params-box').hidden = true;
  } else {
    const e = current.entry;
    $('name').textContent = t(`molecules.entry.${e.id}`);
    $('summary').textContent = t(`molecules.items.${e.item}.summary`);
    let real = sizeText(e.size);
    if (real && e.likeTrna) real = `${real} : ${t('molecules.sheet.sizeLikeTrna')}`;
    add(t('molecules.sheet.sizeReal'), real ?? '—');
    if (!real) { note.textContent = t('molecules.sheet.sizeUndocumented'); note.hidden = false; }
    const s = current.box.getSize(new THREE.Vector3());
    if (e.ownScale) {
      const sc = current.mol.scale;
      add(t('molecules.sheet.sizeModel'), `${formatNumber(Math.max(s.x, s.y, s.z) / sc.unitsPerUm, { maximumFractionDigits: 1 })} µm`);
      note.textContent = t('molecules.sheet.cellScale', { nm: formatNumber(Math.round(sc.nmPerUnit)) });
      note.hidden = false;
    } else {
      const d = [s.x, s.y, s.z].map((u) => formatNumber(M.toNm(u), { maximumFractionDigits: 1 }));
      add(t('molecules.sheet.sizeModel'), `${d.join(' × ')} nm`);
    }
    $('params-box').hidden = false;
  }
  const ul = $('cheats');
  ul.replaceChildren(...M.SCALE_CHEATS.map((c) => {
    const li = document.createElement('li');
    const p = Object.fromEntries(Object.entries(c.params).map(([k, v]) => [k, formatNumber(v)]));
    li.textContent = t(c.key, p);
    return li;
  }));
}

function buildParams() {
  const box = $('params');
  box.replaceChildren();
  const e = current.entry;
  if (!e.params.length) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = t('molecules.sheet.noParams');
    box.append(p);
    return;
  }
  const values = params[e.id];
  for (const def of e.params) {
    const id = `param-${def.id}`;
    const wrap = document.createElement('div');
    wrap.className = 'param';
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = t(`molecules.param.${def.id}`);
    const out = document.createElement('output');
    out.htmlFor = id;
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', id, min: def.min, max: def.max, step: def.step, value: values[def.id] });
    const fmt = () => { out.textContent = formatNumber(values[def.id], { maximumFractionDigits: 2 }); };
    input.addEventListener('input', () => {
      values[def.id] = Number(input.value);
      fmt();
      // lieu dépendant d'un paramètre (repliement → lumière du RE)
      if (typeof e.place === 'function') setPlace(placeOf(e, values), current.dist);
    });
    // fin du glissement : reconstruction (paramètre structurel) ou recadrage sur la géométrie visible
    input.addEventListener('change', () => {
      if (e.rebuild?.includes(def.id)) rebuild();
      if (e.reframe) {
        current.mol.update({ ...e.state(values, time), motion: 0 });
        reframe();
      }
    });
    fmt();
    wrap.append(label, out, input);
    box.append(wrap);
  }
}

// Étiquettes 3D en DOM (jamais floutées ni dans le bloom, §7.5)
const _p = new THREE.Vector3();
const toScreen = (pos) => {
  _p.copy(pos).project(engine.camera);
  return { x: ((_p.x + 1) / 2) * canvas.clientWidth, y: ((1 - _p.y) / 2) * canvas.clientHeight, behind: _p.z > 1 };
};
function renderLabels(list) {
  while (labelsEl.children.length < list.length) labelsEl.append(document.createElement('span'));
  while (labelsEl.children.length > list.length) labelsEl.lastChild.remove();
  list.forEach(([pos, text, cls], i) => {
    const el = labelsEl.children[i];
    const s = toScreen(pos);
    el.hidden = s.behind;
    el.style.left = `${s.x}px`;
    el.style.top = `${s.y}px`;
    el.className = cls ?? '';
    if (el.textContent !== text) el.textContent = text;
  });
}

/** Traits de rappel (vue à l'échelle) : [de, vers] en coordonnées monde ; cercles : [centre, rayon monde]. */
function renderLeaders(lines, circles = []) {
  const need = lines.length + circles.length;
  if (leadersEl.children.length !== need) {
    leadersEl.replaceChildren(...lines.map(() => document.createElementNS(SVG, 'line')), ...circles.map(() => document.createElementNS(SVG, 'circle')));
  }
  lines.forEach(([a, b], i) => {
    const sa = toScreen(a), sb = toScreen(b);
    const el = leadersEl.children[i];
    el.setAttribute('x1', sa.x); el.setAttribute('y1', sa.y); el.setAttribute('x2', sb.x); el.setAttribute('y2', sb.y);
  });
  circles.forEach(([c, r], i) => {
    const sc = toScreen(c);
    const se = toScreen(c.clone().add(v3(r, 0, 0)));
    const el = leadersEl.children[lines.length + i];
    el.setAttribute('cx', sc.x); el.setAttribute('cy', sc.y); el.setAttribute('r', Math.abs(se.x - sc.x));
  });
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fpsEl = $('fps');
engine.onFrame((dt) => {
  time += dt;
  const motion = reduced ? 0 : 1;
  if (current?.entry) {
    const st = { ...current.entry.state(params[current.entry.id], time), motion };
    current.mol.update(st);
    if (current.mol.labels) {
      const list = current.mol.labels(st).map(([p, txt]) => [p.clone().applyMatrix4(current.mol.group.matrixWorld), txt]);
      renderLabels(list);
    } else renderLabels([]);
  } else if (current?.mols) {
    for (const m of current.mols) m.update({ time, motion });
    // étiquettes en quinconce (au-dessus / au-dessous, deux hauteurs), reliées à leur molécule par un trait
    const rows = [-1.0, 1.0, -2.1, 2.1];
    const labels = [], lines = [];
    current.items.forEach((it, k) => {
      const above = rows[k % 4] > 0;
      const x = it.cx + current.row.position.x;
      const anchor = v3(x, above ? it.top : 0, 0);
      const at = v3(x, above ? it.top + rows[k % 4] : rows[k % 4], 0);
      labels.push([at, t(`molecules.items.${SCALE_ITEM[it.id] ?? it.id}.name`), 'scale']);
      lines.push([anchor, at]);
    });
    const L = current.lens;
    const hx = L.hex.cx + current.row.position.x;
    labels.push([L.center.clone().add(v3(0, L.r * 1.15, 0)), t('molecules.sheet.magnifier', { k: MAGNIFY }), 'scale']);
    lines.push([v3(hx, L.hex.top, 0), L.center.clone().add(v3(0, -L.r, 0))]);
    renderLabels(labels);
    renderLeaders(lines, [[L.center, L.r]]);
  }
  controls.update();
  engine.focusPoint.copy(controls.target);
  engine.grainTime = reduced ? 0 : time;
  engine.invalidate();
  fpsEl.textContent = t('molecules.sheet.fps', { fps: engine.fps });
  picking.update();
});

// Survol : nom de l'objet
const tip = $('tip');
picking.on('hover', (h) => {
  if (!h) { tip.hidden = true; return; }
  tip.hidden = false;
  tip.textContent = t(`${h.key}.name`);
  tip.style.left = `${h.x + 14}px`;
  tip.style.top = `${h.y + 14}px`;
});
// Clic : résumé de l'objet dans le panneau
picking.on('select', (h) => {
  if (!h) return;
  $('summary').textContent = `${t(`${h.key}.name`)} — ${t(`${h.key}.summary`)}`;
});

function resize() { engine.setSize(window.innerWidth, window.innerHeight); }
window.addEventListener('resize', resize);

$('prev').addEventListener('click', () => show(scaleMode ? index : index - 1));
$('next').addEventListener('click', () => show(scaleMode ? index : index + 1));
$('scale').addEventListener('click', () => (scaleMode ? show(index) : showScale()));
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.type === 'range') return;
  if (e.key === 'ArrowLeft') show(scaleMode ? index : index - 1);
  else if (e.key === 'ArrowRight') show(scaleMode ? index : index + 1);
  else if (e.key === 'a' || e.key === 'A') (scaleMode ? show(index) : showScale());
});
// Lien direct ou navigation dans l'historique : molecules.html#ribosome, #scale
window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (h === 'scale') { if (!scaleMode) showScale(); return; }
  const i = ENTRIES.findIndex((e) => e.id === h);
  if (i >= 0 && (scaleMode || i !== index)) show(i);
});

function setupLang() {
  const buttons = [...document.querySelectorAll('[data-lang]')];
  const render = () => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  buttons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  render();
  onLangChange(() => { render(); document.title = t('molecules.sheet.title'); renderPanel(); if (!scaleMode) buildParams(); });
}

applyDom();
document.title = t('molecules.sheet.title');
setupLang();
resize();
const start = location.hash.slice(1);
if (start === 'scale') showScale();
else show(Math.max(0, ENTRIES.findIndex((e) => e.id === start)));
engine.start();

// Accès pour les vérifications automatiques (console)
window.__sheet = { engine, controls, ENTRIES, show, showScale, reframe, visibleBox, params, get current() { return current; } };
