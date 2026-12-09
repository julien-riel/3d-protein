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
import { SEQUENCES, CODONS, MRNA, PRO_OFFSET } from './data/insulin.js';
import { codingDnaToRna } from './data/genetic-code.js';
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
// build(style) → objet { group, update, pickables, dispose, labels?(state) } ; state(p, time) → état.
const P = (id, min, max, step, value) => ({ id, min, max, step, value });
const cdsCodon = (k) => CODONS[k - 1];
const RNA_MATURE = M.matureMrnaModel();

const ENTRIES = [
  {
    id: 'dna', item: 'dna', size: 'dnaDiameter', place: 'nucleus',
    params: [P('bubbleOpen', 0, 1, 0.01, 0.8), P('bubbleCenter', 0, 47, 0.1, 24), P('bubbleWidth', 6, 30, 1, 14)],
    build: (s) => {
      const seq = SEQUENCES.cdsCodingDna.seq.slice(0, 48);
      const dna = M.createDna(s, { sequence: seq });
      dna.labels = (st) => {
        const a = dna.anchors(st);
        return [[a.coding5, '5′'], [a.coding3, '3′'], [a.template3, '3′'], [a.template5, '5′']];
      };
      return dna;
    },
    state: (p, time) => ({ time, bubble: { center: p.bubbleCenter, width: p.bubbleWidth, open: p.bubbleOpen } }),
  },
  {
    id: 'mrna', item: 'mrna', size: null, place: 'nucleus',
    params: [P('visible', 0, RNA_MATURE.sequence.length, 1, RNA_MATURE.sequence.length), P('codon', 1, CODONS.length, 1, 1),
      P('polyA', 0, 40, 1, 40), P('cap', 0, 1, 0.01, 1), P('dimUtr', 0, 1, 1, 1)],
    build: (s) => {
      const rna = M.createRna(s, { ...RNA_MATURE, cap: true, polyA: 40, path: coilPath((RNA_MATURE.sequence.length + 40) * M.NT_SPACING, 4.2, 2.2) });
      rna.labels = (st) => {
        const a = rna.anchors(st);
        const out = [[a.fivePrime, '5′'], [a.threePrime, '3′']];
        out.push([rna.nucleotidePosition(MRNA.startCodon.start, st), MRNA.startCodon.codon]);
        out.push([rna.nucleotidePosition(MRNA.stopCodon.start, st), MRNA.stopCodon.codon]);
        return out;
      };
      return rna;
    },
    state: (p, time) => ({
      time, visible: p.visible, polyA: p.polyA, cap: p.cap, dim: p.dimUtr ? ['utr5', 'utr3'] : [],
      highlight: { start: cdsCodon(p.codon).mrnaStart - 1, length: 3, amount: 1 },
    }),
  },
  {
    id: 'preMrna', item: 'preMrna', size: null, place: 'nucleus',
    params: [P('loop', 0, 1, 0.01, 0.6), P('excise', 0, 1, 0.01, 0), P('gone', 0, 1, 0.01, 0)],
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
        return out;
      };
      return rna;
    },
    state: (p, time) => ({ time, splice: ['intron1', 'intron2'].map((segment) => ({ segment, loop: p.loop, excise: p.excise, gone: p.gone })) }),
  },
  {
    id: 'polII', item: 'rnaPolII', size: 'polII', place: 'nucleus',
    params: [P('clamp', 0, 1, 0.01, 1), P('bubbleOpen', 0, 1, 0.01, 1)],
    build: (s) => {
      const pol = M.createPolII(s);
      const L = pol.layout;
      const path = new M.Path([...L.dnaPath].reverse()); // amont → aval : le 1er pb (5′ du brin codant) est en amont
      // pb sous le site actif : abscisse du point du chemin le plus proche
      let best = 0, bestD = Infinity;
      for (let sArc = 0; sArc < 12; sArc += 0.01) {
        const d = path.point(sArc).distanceTo(L.activeSite);
        if (d < bestD) { bestD = d; best = sArc; }
      }
      const center = Math.round(best / M.DNA.rise);
      const nbp = Math.ceil(10 / M.DNA.rise);
      const seq = SEQUENCES.cdsCodingDna.seq.slice(0, nbp);
      const dna = M.createDna(s, { sequence: seq, path });
      // ARN naissant : même séquence que le brin codant jusqu'au site actif (T → U), 3′ au site actif
      const rnaSeq = codingDnaToRna(seq.slice(0, center + 1));
      const rna = M.createRna(s, { sequence: rnaSeq, path: [...L.rnaChannel, v3(-1.2, 0.8, -2.6), v3(-1.0, 1.6, -3.6), v3(-0.2, 2.2, -4.2)], pickKey: 'molecules.items.preMrna' });
      const group = new THREE.Group();
      group.add(pol.group, dna.group, rna.group);
      return {
        group, center,
        update: (st) => { pol.update(st); dna.update({ ...st, bubble: { center, width: 14, open: st.bubbleOpen } }); rna.update({ ...st, anchor: 'threePrime', wiggle: 0.02 }); },
        pickables: [...pol.pickables, ...dna.pickables, ...rna.pickables],
        dispose: () => { pol.dispose(); dna.dispose(); rna.dispose(); },
        labels: () => [[rna.anchors({ anchor: 'threePrime' }).fivePrime, '5′'], [dna.anchors().coding3, '3′ ' + t('molecules.items.codingStrand.name')]],
        measureOf: pol.group,
      };
    },
    state: (p, time) => ({ time, clamp: p.clamp, bubbleOpen: p.bubbleOpen }),
  },
  {
    id: 'ribosome', item: 'ribosome', size: 'ribosome80S', place: 'cytoplasm',
    params: [P('assembly', 0, 1, 0.01, 1), P('ratchet', -0.15, 0.15, 0.005, 0), P('translocate', 0, 3, 0.01, 0), P('aTrna', 0, 1, 0.01, 1)],
    build: (s) => {
      const ribo = M.createRibosome(s);
      const L = ribo.layout;
      const k = 31; // codon au site P (préproinsuline : Cys31 = B7)
      const pCodon = cdsCodon(k), aCodon = cdsCodon(k + 1);
      const mid = pCodon.mrnaStart; // nt du milieu du codon P (index 0-based = mrnaStart)
      const window = 60;
      const from = mid - window / 2;
      const seq = SEQUENCES.mrna.seq.slice(from, from + window);
      const rna = M.createRna(s, { sequence: seq, path: M.straightPath([-(mid - from) * M.NT_SPACING, 0, 0], [1, 0, 0], window * M.NT_SPACING) });
      const tP = M.createTrna(s, { codon: pCodon.rnaCodon, seed: 3 });
      const tA = M.createTrna(s, { codon: aCodon.rnaCodon, withEef1a: true, seed: 4 });
      const chainLen = k - 1; // la chaîne naissante (résidus 1 … k−1) est portée par l'ARNt du site P (fixé au résidu k)
      const tunnel = [...L.tunnel, L.tunnelExit.clone().addScaledVector(L.tunnelExitNormal, 1.2), L.tunnelExit.clone().add(v3(-1.2, 1.2, -1.4)), L.tunnelExit.clone().add(v3(-2.2, 0.6, -2.2))];
      const chain = M.createPolypeptide(s, { sequence: SEQUENCES.preproinsulin.seq.slice(0, k), path: tunnel });
      const group = new THREE.Group();
      group.add(ribo.group, rna.group, tP.group, tA.group, chain.group);
      const q = new THREE.Quaternion();
      const tmp = v3(0, 0, 0), tmp2 = v3(0, 0, 0);
      return {
        group,
        update: (st) => {
          ribo.update(st);
          const sh = st.translocate; // translocation : ARNm et ARNt avancent ensemble vers −x
          rna.update({ ...st, shift: sh, still: [from, from + window], wiggle: 0.0 });
          const dx = -sh * M.NT_SPACING;
          // ARNt du site P → E
          const u = sh / 3;
          const acP = tmp.copy(L.anticodon.P).add(v3(dx, 0, 0));
          const ccaP = tmp2.copy(L.cca.P).lerp(L.cca.E, u);
          tP.group.position.copy(ribo.anchor('sites.P', st).add(v3(dx, M.ANTICODON_LIFT, 0)));
          tP.group.quaternion.copy(M.trnaPose(acP, ccaP, L.elbowDir, q));
          tP.update({ time: st.time, charged: 0 });
          // ARNt du site A : arrive avec eEF1A, s'accommode, puis passe en P
          const arr = st.aTrna;
          const acA = v3(L.anticodon.A.x + dx, L.anticodon.A.y, 0);
          const ccaA = L.cca.A.clone().lerp(L.cca.P, u);
          const away = v3(2.2, 1.8, 3.2).multiplyScalar(1 - arr);
          tA.group.position.copy(acA).add(away);
          tA.group.quaternion.copy(M.trnaPose(acA, ccaA, L.elbowDir, q)).slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.6, -0.8, 0.4)), 1 - arr);
          tA.update({ time: st.time, charged: 1, eef1a: 1 - Math.max(0, (arr - 0.7) / 0.3) }); // eEF1A part une fois l'ARNt accommodé
          // chaîne naissante : extrémité C au PTC, le long du tunnel
          chain.group.position.copy(ribo.anchor('ptc', st)).sub(L.ptc);
          chain.update({ time: st.time, anchor: 'cTerminus', wiggle: 0.01 });
        },
        pickables: [...ribo.pickables, ...rna.pickables, ...tP.pickables, ...tA.pickables, ...chain.pickables],
        dispose: () => { ribo.dispose(); rna.dispose(); tP.dispose(); tA.dispose(); chain.dispose(); },
        labels: (st) => [[ribo.anchor('sites.E', st).add(v3(0, -0.55, 0.6)), 'E'], [ribo.anchor('sites.P', st).add(v3(0, -0.55, 0.6)), 'P'], [ribo.anchor('sites.A', st).add(v3(0, -0.55, 0.6)), 'A'],
          [ribo.anchor('tunnelExit', st), t('molecules.param.chain')], [rna.anchors(st).fivePrime, '5′'], [rna.anchors(st).threePrime, '3′']],
        measureOf: ribo.group,
        chainLen,
      };
    },
    state: (p, time) => ({ time, assembly: p.assembly, ratchet: p.ratchet, translocate: p.translocate, aTrna: p.aTrna }),
  },
  {
    id: 'trna', item: 'trna', size: 'trna', place: 'cytoplasm',
    params: [P('charged', 0, 1, 0.01, 1), P('eef1a', 0, 1, 0.01, 0)], view: [1, 0.25, 0.2],
    build: (s) => {
      const c = cdsCodon(2);
      const tr = M.createTrna(s, { codon: c.rnaCodon, withEef1a: true });
      tr.labels = () => [[tr.anchors.anticodon.clone().add(v3(0, -0.35, 0)), `${t('molecules.items.anticodon.name')} ${tr.anticodon} (3′→5′)`], [tr.anchors.aminoAcid.clone().add(v3(0, 0.3, 0)), c.aa3]];
      return tr;
    },
    state: (p, time) => ({ time, charged: p.charged, eef1a: p.eef1a }),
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
    id: 'polypeptide', item: 'polypeptide', size: null, place: 'cytoplasm',
    params: [P('visible', 1, 110, 1, 110), P('fold', 0, 1, 0.01, 0), P('bridges', 0, 1, 0.01, 0), P('lens', 0, 1, 1, 0), P('signalCut', 0, 1, 0.01, 0), P('cMove', 0, 1, 0.01, 0)],
    build: (s) => {
      const pp = M.createPolypeptide(s, { folded: M.foldedProinsulin({ firstPrepro: 1 }), path: M.wavyPath({ length: 110 * M.AA_SPACING, amplitude: 1.4, wavelength: 7, seed: 3 }) });
      pp.labels = (st) => { const a = pp.anchors(st); return [[a.nTerminus, 'N'], [a.cTerminus, 'C']]; };
      return pp;
    },
    state: (p, time) => ({
      time, visible: p.visible, fold: p.fold, bridges: p.bridges, colorBy: p.lens ? 'class' : 'region',
      hide: [{ from: 1, to: PRO_OFFSET, amount: p.signalCut }],
      move: [{ from: 55, to: 89, offset: [0, 3, 2.5], amount: p.cMove }],
    }),
  },
  ...['capComplex', 'initiationFactors', 'eef1a', 'erf1', 'srp', 'sec61', 'signalPeptidase', 'pdi', 'pc13', 'cpe'].map((kind) => ({
    id: kind, item: kind, size: M.MOLECULE_SIZE_FACT[kind] === 'trna' ? 'trna' : null,
    place: { sec61: 'erLumen', signalPeptidase: 'erLumen', pdi: 'erLumen', pc13: 'granule', cpe: 'granule' }[kind] ?? 'cytoplasm',
    params: [],
    build: (s) => M.createFactor(s, kind),
    state: (p, time) => ({ time }),
  })),
  { id: 'nuclearPore', item: 'nuclearPore', size: 'nuclearPore', place: 'pore', params: [], build: (s) => M.createNuclearPore(s), state: (p, time) => ({ time }), view: [0.55, 0.65, 1] },
  { id: 'nuclearEnvelope', item: 'nuclearEnvelope', size: null, place: 'pore', params: [], build: (s) => M.createNuclearEnvelope(s), state: (p, time) => ({ time }), view: [0.4, 0.55, 1] },
  { id: 'erMembrane', item: 'erMembrane', size: null, place: 'erLumen', params: [], build: (s) => M.createErMembrane(s), state: (p, time) => ({ time }), view: [0.3, 0.45, 1] },
  { id: 'golgi', item: 'golgi', size: null, place: 'golgi', params: [], build: (s) => M.createGolgi(s), state: (p, time) => ({ time }), view: [0.2, 0.55, 1] },
  { id: 'granule', item: 'granule', size: 'granule', place: 'granule', params: [P('maturity', 0, 1, 0.01, 1)], build: (s) => M.createGranule(s), state: (p, time) => ({ time, maturity: p.maturity }) },
  { id: 'betaCell', item: 'betaCell', size: 'betaCell', place: 'cytoplasm', params: [], build: (s) => M.createBetaCell(s), state: (p, time) => ({ time }), ownScale: true },
  { id: 'insulinMonomer', item: 'insulinMonomer', size: 'insulinMonomer', place: 'cytoplasm', params: [P('bridges', 0, 1, 0.01, 1)], build: (s) => M.createInsulin(s, { form: 'monomer' }), state: (p, time) => ({ time, bridges: p.bridges }) },
  { id: 'insulinHexamer', item: 'insulinHexamer', size: 'insulinHexamer', place: 'granule', params: [P('dissociate', 0, 1, 0.01, 0)], build: (s) => M.createInsulin(s, { form: 'hexamer' }), state: (p, time) => ({ time, dissociate: p.dissociate }), view: [0.35, 0.5, 1] },
];

// Vue « toutes à l'échelle » : molécules de taille moléculaire en rang, pore et granule en fond.
const SCALE_SET = ['dna', 'insulinMonomer', 'insulinHexamer', 'trna', 'eef1a', 'erf1', 'synthetase', 'capComplex', 'initiationFactors', 'srp', 'sec61', 'signalPeptidase', 'pdi', 'pc13', 'cpe', 'polII', 'ribosome'];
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

// ── Application ───────────────────────────────────────────────────────────────────────────────
const canvas = $('stage');
const engine = new Engine(canvas, { adaptive: false });
engine.camera.far = 600;
const controls = new OrbitControls(engine.camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
const picking = new Picking(engine.camera, canvas);
const labelsEl = $('labels');
const params = {};
let current = null; // { entry, mol, target, dist }
let index = 0;
let scaleMode = false;
let time = 0;

function setPlace(place, dist) {
  engine.ambience.apply({ [place]: 1 });
  // Même aspect de brouillard quelle que soit la taille de l'objet : densité ∝ 1 / distance de vue
  engine.ambience.fog.density *= Math.min(1, 14 / dist);
}

function measure(object) {
  object.updateMatrixWorld(true);
  object.traverse((o) => { if (o.isInstancedMesh) o.boundingBox = null; });
  return new THREE.Box3().setFromObject(object, true);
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
  for (const c of [...engine.root.children]) engine.root.remove(c);
  current = null;
}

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

function show(i) {
  clearScene();
  scaleMode = false;
  $('scale').setAttribute('aria-pressed', 'false');
  index = (i + ENTRIES.length) % ENTRIES.length;
  const entry = ENTRIES[index];
  const mol = entry.build(style);
  engine.root.add(mol.group);
  for (const [o, k] of mol.pickables) picking.register(o, k);
  const p = (params[entry.id] ??= Object.fromEntries(entry.params.map((x) => [x.id, x.value])));
  mol.update(entry.state(p, 0));
  const box = measure(mol.measureOf ?? mol.group);
  // centrer la molécule sur l'origine
  const c = box.getCenter(new THREE.Vector3());
  mol.group.position.sub(c);
  box.translate(c.clone().negate());
  const f = frame(box, entry.view);
  setPlace(entry.place, f.dist);
  current = { entry, mol, ...f, box };
  location.hash = entry.id;
  renderPanel();
  buildParams();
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
    const box = measure(mol.group);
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
  const target = v3(-viewW * (panel / 2), 1.8, 0); // centre de la zone libre
  controls.target.copy(target);
  engine.camera.position.copy(target).addScaledVector(v3(0, 0.2, 1).normalize(), dist);
  engine.camera.near = Math.max(0.02, dist / 300);
  engine.camera.updateProjectionMatrix();
  controls.update();
  const f = { target, dist };
  setPlace('cytoplasm', dist * 2); // brouillard très allégé : la rangée doit rester lisible de loin
  current = { entry: null, mols, items, row, ...f };
  location.hash = 'scale';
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
    const real = sizeText(e.size);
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
    input.addEventListener('input', () => { values[def.id] = Number(input.value); fmt(); });
    fmt();
    wrap.append(label, out, input);
    box.append(wrap);
  }
}

// Étiquettes 3D en DOM (jamais floutées ni dans le bloom, §7.5)
const _p = new THREE.Vector3();
function renderLabels(list) {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  while (labelsEl.children.length < list.length) labelsEl.append(document.createElement('span'));
  while (labelsEl.children.length > list.length) labelsEl.lastChild.remove();
  list.forEach(([pos, text, cls], i) => {
    const el = labelsEl.children[i];
    _p.copy(pos).project(engine.camera);
    el.hidden = _p.z > 1;
    el.style.left = `${((_p.x + 1) / 2) * W}px`;
    el.style.top = `${((1 - _p.y) / 2) * H}px`;
    el.className = cls ?? '';
    if (el.textContent !== text) el.textContent = text;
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
    // étiquettes sur trois rangs (sous, plus bas, au-dessus) pour ne pas se chevaucher
    renderLabels(current.items.map((it, k) => {
      const y = [-0.5, -1.3, it.top + 0.5][k % 3];
      return [v3(it.cx + current.row.position.x, y, 0), t(`molecules.items.${SCALE_ITEM[it.id] ?? it.id}.name`), 'scale'];
    }));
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
window.__sheet = { engine, controls, ENTRIES, show, showScale, params, get current() { return current; } };
