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
import { SEQUENCES, CODONS, MRNA, PREPRO_LENGTH, REGIONS, GENE } from './data/insulin.js';
import * as M from './molecules/index.js';

const $ = (id) => document.getElementById(id);
// panneau latéral gardé au chargement : jamais null, même pendant un rechargement à chaud de la page
const sideEl = $('side');
const sideRight = () => (sideEl?.isConnected ? sideEl.getBoundingClientRect().right : 0);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ── Entrées de la planche ─────────────────────────────────────────────────────────────────────
// build(style, p) → objet { group, update, pickables, dispose, labels?(state) } ; state(p, time) → état.
// rebuild : paramètres qui reconstruisent l'entrée (fin du glissement) ; place : lieu (ou fonction de p).
// P(id, min, max, pas, valeur, { active(p) : le curseur agit-il dans l'état courant ?, stepName(p) : sous-étape affichée })
const P = (id, min, max, step, value, o = {}) => ({ id, min, max, step, value, ...o });
const cdsCodon = (k) => CODONS[k - 1];
const RNA_MATURE = M.matureMrnaModel();
// Pol II : le gène est transcrit, pas l'ARNm mature (après +42 vient le donneur GU de l'intron 1, l'AUG est à
// +239) ; transcrit primaire depuis GENE.segments, intérieur inconnu des introns en N
const geneCodingDna = (n) => M.nascentTranscript(n).sequence.replace(/U/g, 'T'); // brin codant (+1 = 1er nt)
const signed = (x) => (x < 0 ? `−${formatNumber(-x)}` : formatNumber(x)); // vrai signe moins (U+2212)
const STRAND_COLOR = { coding: style.palette.dnaCoding, template: style.palette.dnaTemplate };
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

// Pol II : ADN depuis l'amont du +1 (boîte TATA lue dans GENE.tataBox ; séquence du promoteur hors TATA
// absente des données : paires N, barreaux neutres), puis le transcrit (brin codant = ARNm).
const UPSTREAM = 34;
// ARNt dans la coupe du ribosome : corps opaque, liseré clair réduit (fini mat) : sombre et net devant la 60S
// sans liseré clair (rim 0, rimAlpha 0,1) : contraste local ≥ 3:1 entre l'ARNt du site P et ce qui l'entoure
// (médiane de luminance, anneau de 12 px CSS, vue par défaut ; 2,8:1 avec le liseré de la finition mate)
const TRNA_IN_RIBO = { dense: true, finish: 'matte', rim: 0, rimAlpha: 0.1 };
// vue par défaut de l'entrée ribosome (la 60S y est creusée pour dégager la ligne de vue vers le site P)
const RIBO_VIEW = [-0.65, 0.35, 0.75];
const NASCENT_MAX = 60; // longueur maximale du transcrit naissant montré (nt)
const PROMOTER = Array.from({ length: UPSTREAM }, (_, j) => {
  const pos = j - UPSTREAM; // −34 … −1
  const box = GENE.tataBox;
  return pos >= box.from && pos <= box.to ? box.motif[pos - box.from] : 'N';
}).join('');

// Sous-étape courante d'un cycle (texte sous le curseur de phase)
const stepText = (cycle, r) => t(`molecules.step.${cycle}.${r.step}`);
const elongationOf = (p) => M.elongationCycle(p.cycle * (p.reject ? M.REJECTION_STEPS.length + M.ELONGATION_STEPS.length : M.ELONGATION_STEPS.length), { reject: !!p.reject });

// Vue par défaut des facteurs : du côté de leur trait distinctif (domaine IV d'eEF2, doigts d'eIF3, sillon de la CPE…)
const FACTOR_VIEW = {
  eef2: [0.2, 0.3, 1], erf1: [1, 0.25, 0.2], initiationFactors: [0.3, 0.9, 0.6], pc13: [0.6, 0.35, 1], cpe: [0.25, 0.5, 1],
  signalPeptidase: [0.4, 0.3, 1], srp: [0.2, 0.5, 1],
};

const ENTRIES = [
  {
    id: 'dna', item: 'dna', size: 'dnaDiameter', place: 'nucleus', cheats: ['nucleotideBeads', 'grooves', 'bubbleWidth'],
    params: [P('bubbleOpen', 0, 1, 0.01, 0.8), P('bubbleCenter', 0, 47, 0.1, 24), P('bubbleWidth', 6, 30, 1, 14)],
    build: (s) => {
      const seq = SEQUENCES.cdsCodingDna.seq.slice(0, 48);
      const dna = M.createDna(s, { sequence: seq });
      dna.labels = (st) => {
        const a = dna.anchors(st);
        // 5′ et 3′ en bout de brin (dans l'axe), noms des brins au-dessus et au-dessous, décalés vers l'intérieur
        const out = (pnt, k) => pnt.clone().add(v3(k * 0.2, 0, 0));
        // chaque 5′ / 3′ à la couleur de son brin : l'antiparallélisme se lit
        const C = STRAND_COLOR.coding, T = STRAND_COLOR.template;
        return [[out(a.coding5, -1), '5′', '', C], [out(a.coding3, 1), '3′', '', C], [out(a.template3, -1), '3′', '', T], [out(a.template5, 1), '5′', '', T],
          [a.coding5.clone().lerp(a.coding3, 0.18).add(v3(0, 0.5, 0)), t('molecules.items.codingStrand.name'), '', C],
          [a.template3.clone().lerp(a.template5, 0.18).add(v3(0, -0.5, 0)), t('molecules.items.templateStrand.name'), '', T]];
      };
      return dna;
    },
    state: (p, time) => ({ time, bubble: { center: p.bubbleCenter, width: p.bubbleWidth, open: p.bubbleOpen } }),
  },
  {
    // ARNm mature, posé en lacets : entier par défaut ; ensuite, la caméra suit la zone que le dernier curseur
    // modifie (coiffe, codon, UTR, queue). Vue presque frontale : toute la molécule reste dans le plan net (en oblique, l'extrémité 3′ s'assombrissait)
    id: 'mrna', item: 'mrna', size: null, place: 'cytoplasm', view: [0.05, 0.22, 1], cheats: ['rnaStretched', 'nucleotideBeads', 'polyAShortened', 'capBead', 'rnaFolded'],
    params: [P('codon', 1, CODONS.length, 1, 1), P('polyA', 0, 40, 1, 40), P('cap', 0, 1, 0.01, 1), P('dimUtr', 0, 1, 1, 1)],
    build: (s) => {
      const len = (RNA_MATURE.sequence.length + 40) * M.NT_SPACING;
      const rna = M.createRna(s, { ...RNA_MATURE, cap: true, polyA: 40, path: M.serpentinePath({ length: len, rows: 5, gap: 16 * M.NT_SPACING, depth: 0.3, seed: 5 }) });
      rna.labels = (st) => {
        const a = rna.anchors(st);
        const out = [[a.fivePrime.clone().add(v3(-0.5, 0.5, 0)), st.cap > 0.5 ? t('molecules.items.cap.name') : '5′'], [a.threePrime.clone().add(v3(0.4, 0, 0)), '3′']];
        if (st.codonK !== 1) out.push([rna.nucleotidePosition(MRNA.startCodon.start, st).add(v3(0, 0.45, 0)), MRNA.startCodon.codon]);
        out.push([rna.nucleotidePosition(MRNA.stopCodon.start, st).add(v3(0, 0.45, 0)), MRNA.stopCodon.codon]);
        const c = cdsCodon(st.codonK);
        out.push([rna.nucleotidePosition(c.mrnaStart, st).add(v3(0, -0.5, 0)), `${c.rnaCodon} · ${c.aa3}`]);
        return out;
      };
      return rna;
    },
    focus: (p, last, mol, st) => {
      const n = RNA_MATURE.sequence.length;
      const at = (i) => mol.nucleotidePosition(i, st);
      // demi-largeur ≈ 15–20 nt : 60 à 90 nt dans la zone libre de l'écran
      if (last === 'polyA') return [at(n + Math.round(p.polyA / 2) - 10), 18 * M.NT_SPACING];
      if (last === 'codon') return [at(cdsCodon(p.codon).mrnaStart), 15 * M.NT_SPACING];
      if (last === 'dimUtr') return [at(MRNA.utr5.end - 6), 11 * M.NT_SPACING]; // 5′UTR atténuée à gauche, AUG à droite
      if (last === 'cap') return [at(1), 4 * M.NT_SPACING]; // gros plan sur la coiffe
      return null; // par défaut : l'ARNm entier, de la coiffe au poly(A)
    },
    state: (p, time) => ({
      time, polyA: p.polyA, cap: p.cap, dim: p.dimUtr ? ['utr5', 'utr3'] : [], codonK: p.codon,
      highlight: { start: cdsCodon(p.codon).mrnaStart - 1, length: 3, amount: 1 },
    }),
  },
  {
    // Épissage : une seule phase ordonnée (approche → branchement → ligature → départ du lasso)
    id: 'preMrna', item: 'preMrna', size: null, place: 'nucleus', cheats: ['intronsShortened', 'splicingTogether', 'lariatBranchPoint', 'rnaStretched', 'rnaFolded'],
    params: [P('splicing', 0, M.SPLICING_STEPS.length, 0.01, 1.5, { stepName: (p) => stepText('splicing', M.splicingPhase(p.splicing)) }), P('intron', 1, 2, 1, 1)],
    build: (s) => {
      const m = M.preMrnaModel({ intronScale: 0.12 });
      const rna = M.createRna(s, { sequence: m.sequence, segments: m.segments, cap: true, pickKey: 'molecules.items.preMrna', path: M.wavyPath({ length: m.sequence.length * M.NT_SPACING, amplitude: 1.1, wavelength: 9, seed: 6 }) });
      rna.model = m;
      rna.labels = (st) => {
        const out = [];
        for (const id of ['exon1', 'exon2', 'exon3']) {
          const r = rna.segmentRange(id, st);
          out.push([r.start.clone().lerp(r.end, 0.5).add(v3(0, 0.6, 0)), t(`data.gene.${id}`)]);
        }
        const a = rna.anchors(st);
        out.push([a.fivePrime, '5′'], [a.threePrime, '3′']);
        const sp = st.splice[0];
        if (sp.branch > 0.05 && sp.gone < 0.5) {
          for (const id of ['intron1', 'intron2']) out.push([rna.nucleotidePosition(rna.branchPoint(id), st).clone().add(v3(0, 0.45, 0)), t('molecules.items.branchPoint.name')]);
        }
        return out;
      };
      return rna;
    },
    focus: (p, last, mol, st) => {
      const seg = mol.model.segments.find((x) => x.id === `intron${p.intron}`);
      // centre : entre les bords d'exons et le milieu de l'intron (arc ou lasso) ; rayon selon la longueur affichée
      const at = (i) => mol.nucleotidePosition(i, st);
      const c = at(seg.from - 2).add(at(seg.to)).multiplyScalar(0.5).lerp(at(Math.round((seg.from + seg.to) / 2)), 0.5);
      return [c, Math.max(19, 0.42 * (seg.to - seg.from + 1)) * M.NT_SPACING];
    },
    state: (p, time) => {
      const r = M.splicingPhase(p.splicing);
      return { time, splice: ['intron1', 'intron2'].map((segment) => ({ segment, branch: r.branch, ligate: r.ligate, gone: r.gone })) };
    },
  },
  {
    id: 'polII', item: 'rnaPolII', size: 'polII', place: 'nucleus', view: [0.25, 0.45, 1], cheats: ['rnaDnaHybrid', 'bubbleWidth', 'nucleotideBeads', 'capBead'],
    params: [P('clamp', 0, 1, 0.01, 1), P('transcribed', 0, NASCENT_MAX, 1, 30)],
    build: (s) => {
      const pol = M.createPolII(s);
      const L = pol.layout;
      const dna = M.createDna(s, { sequence: PROMOTER + geneCodingDna(80), path: POL_PATH });
      // ARN naissant : préfixe du transcrit primaire (exon 1, puis donneur GU et intérieur de l'intron 1) ;
      // coiffe posée vers 20–30 nt
      const rna = M.createRna(s, { ...M.nascentTranscript(NASCENT_MAX), cap: true, pickKey: 'molecules.items.preMrna' });
      const group = new THREE.Group();
      group.add(pol.group, dna.group, rna.group);
      const [c0, c1] = M.CAP_AT_NT.range;
      const parts = (st) => {
        const n = st.transcribed;
        const active = UPSTREAM + n - 1; // pb du dernier nucléotide transcrit (ou juste avant le +1), sous le site actif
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
          const box = GENE.tataBox;
          const tip = (strand, i) => dna[`${strand}BaseTip`](Math.max(0, Math.min(dna.length - 1, i)), q.dnaState, new THREE.Vector3());
          // brins nommés et orientés sur la partie visible (≈ ±25 pb autour du site actif), à la couleur de leur brin
          const up = q.active - 24, down = dna.length - 2; // aval : bout réel du duplex
          const out = [[tip('coding', UPSTREAM + Math.round((box.from + box.to) / 2)).add(v3(0, 0.5, 0)), t('molecules.sheet.tata', { from: signed(box.from), to: signed(box.to) })],
            [tip('coding', UPSTREAM).add(v3(0, 0.5, 0)), '+1'],
            [tip('coding', up).add(v3(-0.3, 0.35, 0)), '5′', '', STRAND_COLOR.coding], [tip('coding', down).add(v3(0.3, 0.35, 0)), '3′', '', STRAND_COLOR.coding],
            [tip('template', up).add(v3(-0.3, -0.35, 0)), '3′', '', STRAND_COLOR.template], [tip('template', down).add(v3(0.3, -0.35, 0)), '5′', '', STRAND_COLOR.template],
            // noms des brins sur le duplex aval, hors de la polymérase, de part et d'autre de la double hélice
            [tip('coding', down - 9).add(v3(0, 0.85, 0)), t('molecules.items.codingStrand.name'), '', STRAND_COLOR.coding],
            [tip('template', down - 9).add(v3(0, -0.85, 0)), t('molecules.items.templateStrand.name'), '', STRAND_COLOR.template]];
          if (q.n > 0) {
            const a = rna.anchors(q.rnaState);
            const mid = dna.templateBaseTip(q.active - 4, q.dnaState, new THREE.Vector3());
            out.push([a.fivePrime, q.rnaState.cap > 0.5 ? `5′ · ${t('molecules.items.cap.name')}` : '5′'], [mid.clone().add(v3(0, -0.5, 0.2)), t('molecules.items.hybrid.name')]);
          }
          return out;
        },
        measureOf: pol.group,
        // cadre : la polymérase et l'extrémité 5′ du transcrit (on voit la coiffe se poser vers 20–30 nt)
        frameBox: (st) => {
          const inv = group.matrixWorld.clone().invert();
          const box = new THREE.Box3().setFromObject(pol.group, true).applyMatrix4(inv);
          const q = parts(st);
          if (q.n > 0) box.expandByPoint(rna.anchors(q.rnaState).fivePrime.clone().addScalar(0)).expandByScalar(0.3);
          return box;
        },
      };
    },
    reframe: true,
    state: (p, time) => ({ time, clamp: p.clamp, transcribed: p.transcribed }),
  },
  {
    // Élongation : un curseur de phase ordonné (elongationCycle) ; option de rejet d'un ARNt non apparié avant le bon
    id: 'ribosome', item: 'ribosome', size: 'ribosome80S', place: 'cytoplasm', view: RIBO_VIEW, rebuild: ['pCodon'],
    cheats: ['abcSitesOneCodon', 'ribosomeRatchet', 'hybridStates', 'smallSubunitStylized', 'tunnelShortened', 'aminoAcidBeads', 'trnaEqualArms', 'wobble', 'noPolysome', 'factorsStylized'],
    params: [P('pCodon', 2, PREPRO_LENGTH - 1, 1, 70), P('assembly', 0, 1, 0.01, 1),
      P('reject', 0, 1, 1, 0, { active: (p) => p.assembly >= 0.98 }),
      P('cycle', 0, 1, 0.002, 0.2, { active: (p) => p.assembly >= 0.98, stepName: (p) => stepText('elongation', elongationOf(p)) })],
    build: (s, p) => buildRibosomeEntry(s, p.pCodon),
    state: (p, time) => ({ time, assembly: p.assembly, el: elongationOf(p) }),
  },
  {
    id: 'trna', item: 'trna', size: 'trna', place: 'cytoplasm', cheats: ['trnaEqualArms', 'nucleotideBeads', 'wobble'],
    params: [P('charged', 0, 1, 0.01, 1), P('eef1a', 0, 1, 0.01, 0), P('peptidyl', 0, 1, 1, 0)], view: [1, 0.25, 0.2],
    build: (s) => {
      const c = cdsCodon(2);
      const tr = M.createTrna(s, { codon: c.rnaCodon, withEef1a: true });
      tr.labels = (st) => {
        const out = [[tr.anchors.anticodon.clone().add(v3(0, -0.4, 0)), `${t('molecules.items.anticodon.name')} 3′-${tr.anticodon}-5′`]];
        if ((st.charged ?? 1) > 0.5 && !(st.peptidyl > 0)) out.push([tr.anchors.aminoAcid.clone().add(v3(0, 0.3, 0)), c.aa3]);
        return out;
      };
      return tr;
    },
    state: (p, time) => ({ time, charged: p.charged, eef1a: p.eef1a, peptidyl: p.peptidyl }),
  },
  {
    id: 'synthetase', item: 'synthetase', size: null, place: 'cytoplasm', cheats: ['factorsStylized'], view: [0.9, 0.35, 0.6],
    params: [P('charged', 0, 1, 0.01, 0.5)],
    build: (s) => {
      const c = cdsCodon(2);
      const rs = M.createSynthetase(s);
      const tr = M.createTrna(s, { codon: c.rnaCodon });
      const group = new THREE.Group();
      group.add(rs.group, tr.group);
      return {
        group, update: (st) => { rs.update(st); tr.update(st); }, pickables: [...rs.pickables, ...tr.pickables], dispose: () => { rs.dispose(); tr.dispose(); },
        labels: (st) => ((st.charged ?? 0) > 0.5 ? [[tr.anchors.aminoAcid.clone().add(v3(0, 0.35, 0)), `${c.aa3} · ${t('molecules.sheet.charged')}`]] : [[tr.anchors.cca.clone().add(v3(0, 0.35, 0)), `CCA · ${t('molecules.sheet.uncharged')}`]]),
      };
    },
    state: (p, time) => ({ time, charged: p.charged }),
  },
  {
    // Maturation : une seule phase ordonnée (maturationPhase) ; le lieu suit la sous-étape
    // taille réelle connue pour la proinsuline repliée seulement (facts.proinsulinSize, d'après l'analogue 2KQP)
    id: 'polypeptide', item: 'polypeptide', size: (p) => (M.maturationPhase(p.maturation).fold >= 1 && M.maturationPhase(p.maturation).cuts.length < 2 ? 'proinsulin' : null), place: (p) => (p.maturation > 0 ? M.maturationPhase(p.maturation).place : 'cytoplasm'), reframe: true,
    cheats: ['aminoAcidBeads', 'chainLaidOut', 'proinsulinFold'], credit: true,
    params: [P('visible', 1, 110, 1, 110, { active: (p) => p.maturation === 0 }),
      P('maturation', 0, M.MATURATION_STEPS.length, 0.01, 0, { active: (p) => p.visible === PREPRO_LENGTH, stepName: (p) => stepText('maturation', M.maturationPhase(p.maturation)) }),
      P('lens', 0, 1, 1, 0)],
    build: (s) => {
      // chaîne dépliée en lacets (trois rangées) : cadre compact, perles lisibles dès la vue par défaut
      const pp = M.createPolypeptide(s, { folded: M.foldedProinsulin({ firstPrepro: 1 }), path: M.serpentinePath({ length: PREPRO_LENGTH * M.AA_SPACING, rows: 3, gap: 7 * M.AA_SPACING, seed: 3 }) });
      pp.labels = (st) => {
        const a = pp.anchors(st);
        const split = (st.cut ?? []).length >= 3; // signal, B–C et C–A coupés : trois chaînes
        // un N et un C par chaîne après les coupures (B1 / B30, A1 / A21), sinon ceux de la chaîne entière
        // étiquette collée à son résidu : décalage de 0,08 unité vers l'extérieur, depuis le centre des chaînes B et A
        const center = new THREE.Vector3();
        if (split) {
          let n = 0;
          for (const id of ['bChain', 'aChain']) {
            const r = REGIONS.find((x) => x.id === id).prepro;
            for (let i = r.start; i <= r.end; i++, n++) center.add(pp.residuePosition(i - 1, st));
          }
          center.divideScalar(n);
        }
        const at = (i) => { const p = pp.residuePosition(i, st); return p.addScaledVector(p.clone().sub(center).normalize(), 0.08); };
        const ends = (id) => {
          const r = REGIONS.find((x) => x.id === id).prepro;
          const lab = (pos) => `${CODONS[pos - 1].aa3} ${CODONS[pos - 1].chainLabel}`;
          return [[at(r.start - 1), `N · ${lab(r.start)}`], [at(r.end - 1), `C · ${lab(r.end)}`]];
        };
        const out = split ? [...ends('bChain'), ...ends('aChain')] : [[a.nTerminus, 'N'], [a.cTerminus, 'C']];
        // après les coupures : nommer les chaînes B et A et le peptide C qui s'en va
        if (split) {
          for (const id of ['bChain', 'cPeptide', 'aChain']) {
            const r = REGIONS.find((x) => x.id === id).prepro;
            out.push([pp.residuePosition(Math.round((r.start + r.end) / 2) - 1, st).add(v3(0, 0.12, 0)), t(`molecules.items.region.${id}.name`)]);
          }
        }
        return out;
      };
      return pp;
    },
    // après la coupure, cadrer les chaînes B et A (pas le peptide C qui s'éloigne)
    box: (p, mol, st) => {
      if (M.maturationPhase(p.maturation).cuts.length < 2) return null;
      const box = new THREE.Box3();
      for (const id of ['bChain', 'aChain']) {
        const r = REGIONS.find((x) => x.id === id).prepro;
        for (let i = r.start - 1; i < r.end; i++) box.expandByPoint(mol.residuePosition(i, st));
      }
      return box.expandByScalar(M.AA_RADIUS * 2);
    },
    state: (p, time) => {
      const m = M.maturationState(M.maturationPhase(p.maturation));
      return { time, visible: p.maturation > 0 ? PREPRO_LENGTH : p.visible, colorBy: p.lens ? 'class' : 'region', fold: m.fold, bridges: m.bridges, cut: m.cut, hide: m.hide, move: m.move };
    },
  },
  ...['capComplex', 'initiationFactors', 'eef1a', 'eef2', 'erf1', 'erf3', 'spliceosome', 'nxf1', 'srp', 'srpReceptor', 'sec61', 'signalPeptidase', 'pdi', 'pc13', 'cpe'].map((kind) => ({
    id: kind, item: kind, size: M.MOLECULE_SIZE_FACT[kind] === 'trna' ? 'trna' : null, likeTrna: kind === 'erf1',
    place: { sec61: 'erLumen', signalPeptidase: 'erLumen', pdi: 'erLumen', pc13: 'granule', cpe: 'granule', spliceosome: 'nucleus', nxf1: 'nucleus' }[kind] ?? 'cytoplasm',
    cheats: ['factorsStylized', ...(kind === 'initiationFactors' ? ['eif3Small'] : []), ...(kind === 'capComplex' ? ['capBead'] : [])],
    view: FACTOR_VIEW[kind],
    params: [],
    build: (s) => M.createFactor(s, kind),
    state: (p, time) => ({ time }),
  })),
  { id: 'nuclearPore', item: 'nuclearPore', size: 'nuclearPore', place: 'pore', cheats: ['membranesStylized'], params: [], build: (s) => M.createNuclearPore(s), state: (p, time) => ({ time }), view: [0, 1, 0.47], pad: 1.1 },
  { id: 'nuclearEnvelope', item: 'nuclearEnvelope', size: null, place: 'pore', cheats: ['membranesStylized'], params: [], build: (s) => M.createNuclearEnvelope(s), state: (p, time) => ({ time }), view: [0.4, 0.45, 1] },
  { id: 'erMembrane', item: 'erMembrane', size: null, place: 'erLumen', cheats: ['membranesStylized', 'erRibosomeCount', 'noPolysome'], params: [], build: (s) => M.createErMembrane(s, { stack: 1, ribosomes: 10 }), state: (p, time) => ({ time }), view: [0.3, 0.4, 1] },
  { id: 'golgi', item: 'golgi', size: null, place: 'golgi', cheats: ['golgiScale', 'membranesStylized'], params: [], build: (s) => M.createGolgi(s), state: (p, time) => ({ time }), view: [0.15, 0.3, 1] },
  { id: 'granule', item: 'granule', size: 'granule', place: 'granule', cheats: ['granuleCore', 'immatureGranule'], params: [P('maturity', 0, 1, 0.01, 1)], build: (s) => M.createGranule(s), state: (p, time) => ({ time, maturity: p.maturity }) },
  { id: 'betaCell', item: 'betaCell', size: 'betaCell', place: 'cytoplasm', cheats: ['betaCellOwnScale', 'betaCellDetails', 'membranesStylized'], params: [], build: (s) => M.createBetaCell(s), state: (p, time) => ({ time }), ownScale: true, view: [0.2, 0.62, 1] },
  // monomère : forme circulante (sang) ; hexamère : forme de stockage (granule)
  { id: 'insulinMonomer', item: 'insulinMonomer', size: 'insulinMonomer', place: 'blood', cheats: ['insulinTrace'], credit: true, params: [P('bridges', 0, 1, 0.01, 1), P('beads', 0, 1, 0.01, 0)], build: (s) => M.createInsulin(s, { form: 'monomer' }), state: (p, time) => ({ time, bridges: p.bridges, beads: p.beads }) },
  // vue le long de l'axe d'ordre 3 (+y) : symétrie lisible ; dissocié : hors de la cellule
  { id: 'insulinHexamer', item: 'insulinHexamer', size: 'insulinHexamer', place: (p) => (p.dissociate > 0.5 ? 'blood' : 'granule'), reframe: true, cheats: ['insulinTrace', 'zincSphere'], credit: true, params: [P('dissociate', 0, 1, 0.01, 0), P('beads', 0, 1, 0.01, 0)], build: (s) => M.createInsulin(s, { form: 'hexamer' }), state: (p, time) => ({ time, dissociate: p.dissociate, beads: p.beads }), view: [0.12, 1, 0.3] },
];

/**
 * Ribosome en élongation au codon k (site P), piloté par elongationCycle : ARNm, peptidyl-ARNt du site P (puis
 * ARNt désacylé qui passe en E et s'en va), aminoacyl-ARNt qui arrive au site A avec eEF1A, ARNt non apparié
 * rejeté (option), chaîne naissante (résidus 1…k, puis k + 1 après le transfert) dans le tunnel, eEF2.
 * ARNm et ARNt suivent la petite sous-unité ; la chaîne suit le CCA de l'ARNt qui la porte puis le tunnel (60S).
 */
function buildRibosomeEntry(s, k) {
  // 60S en coupe, sans seeThrough (la coque voilait et brûlait) : ligne de vue dégagée vers l'ARNt du site P
  // depuis la vue par défaut de l'entrée ; la 60S derrière l'ARNt garde son opacité normale
  const ribo = M.createRibosome(s, { cutaway: { view: RIBO_VIEW } });
  const L = ribo.layout;
  const pCodon = cdsCodon(k), aCodon = cdsCodon(k + 1);
  const mid = pCodon.mrnaStart; // nt du milieu du codon P (index 0-based = mrnaStart)
  const window = 60;
  const from = mid - window / 2;
  const rna = M.createRna(s, { sequence: SEQUENCES.mrna.seq.slice(from, from + window), path: M.straightPath([-(mid - from) * M.NT_SPACING, 0, 0], [1, 0, 0], window * M.NT_SPACING) });
  const tP = M.createTrna(s, { codon: pCodon.rnaCodon, seed: 3, ...TRNA_IN_RIBO });
  const tA = M.createTrna(s, { codon: aCodon.rnaCodon, withEef1a: true, seed: 4, ...TRNA_IN_RIBO });
  // ARNt rejeté : anticodon non apparié à la base 2 du codon du site A, autre acide aminé
  const wrongCodon = M.nonCognateCodon(aCodon.rnaCodon);
  const tW = M.createTrna(s, { codon: wrongCodon, withEef1a: true, seed: 6, ...TRNA_IN_RIBO });
  const ef2 = M.createEef2(s);
  const chain = M.createPolypeptide(s, { sequence: SEQUENCES.preproinsulin.seq.slice(0, k + 1), path: [L.ptc, ...L.tunnel] });
  const small = new THREE.Group(); // repère de la 40S (suit l'assemblage et la rotation)
  small.add(rna.group, tP.group, tA.group, tW.group, ef2.group);
  const group = new THREE.Group();
  group.add(ribo.group, small, chain.group);
  // ARNt et facteurs dessinés APRÈS les deux sous-unités translucides (classe shell, ordre 1) : lisibles au
  // travers de la 60S à l'interface (E2-B06) ; la profondeur reste testée contre les acteurs opaques
  for (const m of [tP, tA, tW, ef2]) m.group.traverse((o) => { if (o.isMesh) o.renderOrder = 1.5; });
  const q = new THREE.Quaternion();
  const toEntry = (v) => v.clone().applyQuaternion(small.quaternion).add(small.position);
  const AXIS = v3(1, 0, 0), DOWN = v3(0, -1, 0);
  const E_EXIT = v3(-1.4, 1.5, 2.4); // l'ARNt désacylé quitte le site E vers le cytosol

  function pose(st) {
    const el = st.el;
    ribo.update({ time: st.time, motion: st.motion, assembly: st.assembly, ratchet: el.ratchet });
    const body = ribo.small.parent;
    small.quaternion.copy(body.quaternion).multiply(ribo.small.quaternion);
    small.position.copy(ribo.small.position).applyQuaternion(body.quaternion).add(body.position);
    const assembled = (st.assembly ?? 1) > 0.98;
    const sh = assembled ? el.translocate : 0;
    const u = sh / 3;
    const transferred = assembled && el.transfer >= 0.5;
    // ARNt du site P (porte la chaîne jusqu'au transfert) → site E → départ
    const ccaP0 = L.cca.P.clone().lerp(L.cca.E, u);
    const exit = E_EXIT.clone().multiplyScalar(assembled ? el.eExit : 0);
    const acP = L.anticodon.P.clone().lerp(L.anticodon.E, u).add(exit);
    const ccaP = ccaP0.clone().add(exit);
    // aminoacyl-ARNt : arrivée, état A/T, accommodation, puis A → P à la translocation
    const d = M.aSiteDelivery({ arrive: el.arrive, accommodate: el.accommodate }, L);
    const acA = d.anticodon.lerp(L.anticodon.P, u);
    const ccaA = d.cca.lerp(L.cca.P, u);
    const w = el.wrong ? M.aSiteDelivery({ arrive: el.wrong.arrive, accommodate: 0, reject: el.wrong.reject }, L) : null;
    return { el, assembled, sh, u, transferred, acP, ccaP, ccaP0, acA, ccaA, d, w };
  }

  function update(st) {
    const o = pose(st);
    const el = o.el;
    rna.update({ ...st, shift: o.sh, still: [0, window], wiggle: 0 });
    // sans 80S assemblé, pas d'ARNt ni de chaîne (pas de peptidyl-ARNt sur une 40S libre)
    // (la visibilité est posée APRÈS update, qui règle lui-même group.visible)
    tP.group.position.copy(o.acP);
    tP.group.quaternion.copy(M.trnaPose(o.acP, o.ccaP, L.elbowDir, q));
    tP.update({ time: st.time, charged: o.transferred ? 0 : 1, peptidyl: o.transferred ? 0 : 1, visible: 1 - smooth((el.eExit - 0.6) / 0.4), ...(el.eExit > 0 ? {} : { anticodonAxis: AXIS, anticodonDown: DOWN }) });
    tP.group.visible = o.assembled && el.eExit < 1;
    tA.group.position.copy(o.acA);
    tA.group.quaternion.copy(M.trnaPose(o.acA, o.ccaA, o.d.elbowHint, q));
    tA.update({ time: st.time, charged: 1, peptidyl: o.transferred ? 1 : 0, eef1a: o.d.eef1a, visible: smooth(el.arrive / 0.15), anticodonAxis: AXIS, anticodonDown: DOWN });
    tA.group.visible = o.assembled && el.arrive > 0.001;
    if (o.w) {
      tW.group.position.copy(o.w.anticodon);
      tW.group.quaternion.copy(M.trnaPose(o.w.anticodon, o.w.cca, o.w.elbowHint, q));
      tW.update({ time: st.time, charged: 1, eef1a: 1, visible: Math.min(smooth(el.wrong.arrive / 0.15), 1 - smooth((el.wrong.reject - 0.6) / 0.4)), anticodonAxis: AXIS, anticodonDown: DOWN });
    }
    tW.group.visible = o.assembled && !!o.w && el.wrong.arrive > 0.001 && el.wrong.reject < 1;
    // eEF2 : entre au site A pendant la translocation (après le transfert), puis repart
    ef2.group.position.copy(L.anticodon.A).add(v3(0.15, 0.1, 0.35)).addScaledVector(v3(1.6, 0.9, 2.4), 1 - el.eef2);
    ef2.update({ time: st.time, visible: el.eef2 });
    ef2.group.visible = o.assembled && el.eef2 > 0.01;
    // chaîne : extrémité C sur le CCA de l'ARNt porteur, puis PTC et tunnel (60S), sortie courbe
    const k1 = o.transferred ? 1 : 0;
    const attach = toEntry(o.ccaP0.clone().lerp(o.ccaA, smooth(el.transfer)));
    const tun = L.tunnel.map((_, i) => ribo.anchor(`tunnel.${i}`, st));
    const exitPt = tun[tun.length - 1];
    const nrm = exitPt.clone().sub(tun[tun.length - 2]).normalize();
    const side = v3(-1, 0, 0).addScaledVector(nrm, nrm.x).normalize();
    const bin = new THREE.Vector3().crossVectors(nrm, side);
    // chaîne sortie : pelote lâche (hélice de rayon 0,55) près de la sortie, qui reste dans le cadre
    const outside = [exitPt.clone().addScaledVector(nrm, 0.5)];
    for (let j = 1; j <= 40; j++) {
      const a = j * 0.45;
      const axis = exitPt.clone().addScaledVector(nrm, 0.5 + a * 0.12).addScaledVector(side, a * 0.08);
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
    pickables: [...ribo.pickables, ...rna.pickables, ...tP.pickables, ...tA.pickables, ...tW.pickables, ...ef2.pickables, ...chain.pickables],
    dispose: () => { ribo.dispose(); rna.dispose(); tP.dispose(); tA.dispose(); tW.dispose(); ef2.dispose(); chain.dispose(); },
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
        if (o.w && st.el.wrong.arrive > 0.3 && st.el.wrong.reject < 0.7) out.push([toEntry(o.w.anticodon.clone().add(v3(0.6, -0.55, 0.3))), t('molecules.sheet.wrongTrna', { anticodon: tW.anticodon })]);
      }
      return out;
    },
    measureOf: ribo.group, // cadrage sur le ribosome (l'ARNm et la pelote sortie débordent un peu)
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
// vue à l'échelle : part de la hauteur de vue réservée aux étiquettes, de chaque côté de la rangée
const SCALE_LBL = 0.17;
let time = 0;

const placeOf = (entry, p) => (typeof entry.place === 'function' ? entry.place(p) : entry.place);

// lieux de src/style/ (dont « blood » pour l'insuline circulante) ; un lieu inconnu est une erreur
function setPlace(place, dist) {
  if (!engine.ambience.places[place]) throw new Error(`planche : lieu inconnu « ${place} »`);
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
  const notes = [...(f.verified ? [] : [t('molecules.sheet.unverified')]), ...(f.caveat ? [t(`data.caveat.${f.caveat}`)] : [])];
  return `≈ ${v} ${unit}${notes.length ? ` (${notes.join(' ; ')})` : ''}`;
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
/** Boîte à cadrer : zone suivie (focus), boîte propre de l'entrée, sinon géométrie visible. */
function entryBox(entry, mol, p, last) {
  const st = { ...entry.state(p, time), motion: 0 };
  mol.update(st);
  mol.group.updateMatrixWorld(true);
  if (entry.focus) {
    const f = entry.focus(p, last, mol, st);
    if (f) { // null : pas de zone suivie, boîte de toute l'entrée
      const w = f[0].clone().applyMatrix4(mol.group.matrixWorld);
      return new THREE.Box3(w.clone().subScalar(f[1]), w.clone().addScalar(f[1]));
    }
  }
  const own = entry.box?.(p, mol, st) ?? mol.frameBox?.(st);
  if (own) return own.applyMatrix4(mol.group.matrixWorld);
  return visibleBox(mol.measureOf ?? mol.group);
}

function reframe(last) {
  if (!current?.entry) return;
  const box = entryBox(current.entry, current.mol, params[current.entry.id], last);
  if (box.isEmpty()) return;
  const dir = engine.camera.position.clone().sub(controls.target).normalize();
  Object.assign(current, frame(box, dir.toArray()), current.entry.focus ? {} : { box: visibleBox(current.mol.measureOf ?? current.mol.group) });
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
  $('scale-zoom').hidden = true;
  $('scale').setAttribute('aria-pressed', 'false');
  index = (i + ENTRIES.length) % ENTRIES.length;
  const entry = ENTRIES[index];
  const p = (params[entry.id] ??= Object.fromEntries(entry.params.map((x) => [x.id, x.value])));
  const mol = mount(entry, p);
  const all = visibleBox(mol.measureOf ?? mol.group);
  // centrer la molécule sur l'origine, puis cadrer la zone suivie (ou toute la molécule)
  const c = all.getCenter(new THREE.Vector3());
  mol.group.position.sub(c);
  all.translate(c.clone().negate());
  const box = entryBox(entry, mol, p, null);
  applyViewOffset();
  const f = frame(box, entry.view, entry.pad);
  setPlace(placeOf(entry, p), f.dist);
  current = { entry, mol, ...f, box: all }; // box : taille affichée (molécule entière), pas la zone suivie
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

function showScale(zoom = 'all') {
  clearScene();
  scaleMode = true;
  $('scale-zoom').hidden = false;
  $('scale').setAttribute('aria-pressed', 'true');
  applyViewOffset();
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
  // pore nucléaire et granule DANS LE PLAN de la rangée (z = 0), centrés au-dessus d'elle : même échelle pour
  // toutes (en retrait, la perspective les rapetissait : granule / ribosome 4,8 à l'écran au lieu de ~10)
  const pore = M.createNuclearPore(style);
  pore.update({ time: 0 });
  pore.group.rotation.x = Math.PI / 2;
  const granule = M.createGranule(style);
  granule.update({ time: 0 });
  engine.root.add(pore.group, granule.group);
  mols.push(pore, granule);
  const boxOf = (mol) => { mol.group.updateMatrixWorld(true); return visibleBox(mol.group); };
  const pBox = boxOf(pore), gBox = boxOf(granule);
  const pSize = pBox.getSize(new THREE.Vector3()), gSize = gBox.getSize(new THREE.Vector3());
  const GAP = 10;
  const pairW = pSize.x + GAP + gSize.x;
  // cadrage : bande d'étiquettes de chaque côté de la rangée (part LBL de la hauteur de vue, pour que les
  // hauteurs d'étiquettes restent lisibles en pixels), pore et granule au-dessus, tout dans la zone libre
  const LBL = SCALE_LBL;
  const aspect = engine.camera.aspect;
  const panel = Math.min(0.45, (sideRight() + 16) / canvas.clientWidth);
  const tanH = Math.tan((engine.camera.fov * Math.PI) / 360);
  const rowH = Math.max(...items.map((it) => it.top));
  const bgH = Math.max(gSize.y, pSize.y);
  const contentW = Math.max(x, pairW);
  let viewH = (rowH + bgH) / (1 - 2 * LBL - 0.14);
  viewH = Math.max(viewH, contentW / (0.9 * (1 - panel)) / aspect);
  const rowTop = Math.max(rowH + LBL * viewH, lensCenter.y + lensR * 1.3);
  const bottom = -(LBL + 0.06) * viewH; // sous les étiquettes basses : place de la barre d'aide
  const place = (mol, b, cx) => mol.group.position.add(v3(cx - (b.min.x + b.max.x) / 2, rowTop - b.min.y, -(b.min.z + b.max.z) / 2));
  place(pore, pBox, -pairW / 2 + pSize.x / 2);
  place(granule, gBox, pairW / 2 - gSize.x / 2);
  const top = rowTop + bgH + 0.06 * viewH; // nom du granule au-dessus
  viewH = Math.max(viewH, (top - bottom) / 0.98);
  const frameOf = (vh, cy) => ({ target: v3(-vh * aspect * (panel / 2), cy, 0), dist: vh / 2 / tanH }); // centre de la zone libre
  const overview = frameOf(viewH, (top + bottom) / 2);
  // second niveau : loupe sur la rangée des petites molécules (même échelle, caméra plus proche)
  const lensTop = lensCenter.y + lensR * 1.3;
  let rowVH = Math.max(x / (0.92 * (1 - panel)) / aspect, 1);
  for (let k = 0; k < 3; k++) {
    const rTop = Math.max(rowH + LBL * rowVH, lensTop) + 0.05 * rowVH, rBottom = -(LBL + 0.06) * rowVH;
    rowVH = Math.max(rowVH, (rTop - rBottom) / 0.98);
  }
  const rowFrame = frameOf(rowVH, (Math.max(rowH + LBL * rowVH, lensTop) + 0.05 * rowVH - (LBL + 0.06) * rowVH) / 2);
  current = { entry: null, mols, items, row, frames: { all: overview, row: rowFrame }, lens: { center: lensCenter, r: lensR, hex }, bg: [[pore, 'nuclearPore'], [granule, 'granule']].map(([m, key]) => { const b = visibleBox(m.group); return [v3((b.min.x + b.max.x) / 2, b.max.y + 1.5, 0), key]; }) };
  if (!location.hash.startsWith('#scale')) location.hash = zoom === 'row' ? 'scale-row' : 'scale'; // entrée d'historique
  setScaleZoom(zoom === 'row' ? 'row' : 'all');
  renderPanel();
  $('params').replaceChildren();
}

/** Niveau de zoom de la vue à l'échelle : 'all' (vue d'ensemble) ou 'row' (rangée des petites molécules). */
function setScaleZoom(level) {
  if (!scaleMode || !current?.frames) return;
  const f = current.frames[level];
  current.zoom = level;
  controls.target.copy(f.target);
  engine.camera.position.copy(f.target).addScaledVector(v3(0, 0.12, 1).normalize(), f.dist);
  engine.camera.near = Math.max(0.02, f.dist / 300);
  engine.camera.updateProjectionMatrix();
  controls.update();
  Object.assign(current, f);
  setPlace('cytoplasm', current.frames.all.dist * 2); // brouillard très allégé : la rangée doit rester lisible de loin
  $('zoom-all').setAttribute('aria-pressed', String(level === 'all'));
  $('zoom-row').setAttribute('aria-pressed', String(level === 'row'));
  const h = level === 'row' ? 'scale-row' : 'scale';
  if (location.hash.slice(1) !== h) history.replaceState(null, '', `#${h}`);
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
    let real = sizeText(typeof e.size === 'function' ? e.size(params[e.id]) : e.size);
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
  // tricheries de l'entrée affichée seulement (toutes dans la vue à l'échelle) ; crédit de la structure 1MSO
  const ul = $('cheats');
  const ids = scaleMode ? null : new Set(current.entry.cheats ?? []);
  const credit = $('credit');
  credit.hidden = scaleMode || !current.entry.credit;
  credit.textContent = t('molecules.sheet.credit1mso');
  ul.replaceChildren(...M.SCALE_CHEATS.filter((c) => !ids || ids.has(c.id)).map((c) => {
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
  const refresh = [];
  // curseurs sans effet dans l'état courant : grisés ; sous-étape du cycle sous son curseur
  const refreshAll = () => refresh.forEach((f) => f());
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
    const step = document.createElement('span');
    step.className = 'step';
    step.setAttribute('aria-live', 'polite');
    refresh.push(() => {
      const on = def.active ? def.active(values) : true;
      input.disabled = !on;
      wrap.classList.toggle('off', !on);
      wrap.title = on ? '' : t('molecules.sheet.inactive');
      if (def.stepName) step.textContent = def.stepName(values);
    });
    input.addEventListener('input', () => {
      values[def.id] = Number(input.value);
      fmt();
      refreshAll();
      // paramètre structurel (codon du ribosome) : reconstruction pendant le glissement
      if (e.rebuild?.includes(def.id)) rebuild();
      // lieu dépendant d'un paramètre (étape de maturation → lumière du RE, Golgi, granule)
      if (typeof e.place === 'function') setPlace(placeOf(e, values), current.dist);
    });
    // fin du glissement : recadrage sur la zone suivie ou sur la géométrie visible
    input.addEventListener('change', () => {
      if (e.reframe || e.focus) reframe(def.id);
    });
    fmt();
    wrap.append(label, out, input);
    if (def.stepName) wrap.append(step);
    box.append(wrap);
  }
  refreshAll();
}

// Étiquettes 3D en DOM (jamais floutées ni dans le bloom, §7.5)
const _p = new THREE.Vector3();
const toScreen = (pos) => {
  _p.copy(pos).project(engine.camera);
  return { x: ((_p.x + 1) / 2) * canvas.clientWidth, y: ((1 - _p.y) / 2) * canvas.clientHeight, behind: _p.z > 1 };
};
let sideRect = { right: 0, bottom: 0 };
function renderLabels(list) {
  if (sideEl?.isConnected) sideRect = sideEl.getBoundingClientRect();
  while (labelsEl.children.length < list.length) labelsEl.append(document.createElement('span'));
  while (labelsEl.children.length > list.length) labelsEl.lastChild.remove();
  list.forEach(([pos, text, cls, color], i) => {
    const el = labelsEl.children[i];
    const s = toScreen(pos);
    // jamais sous le panneau latéral (zone d'exclusion)
    el.hidden = s.behind || (s.x < sideRect.right + 12 && s.y < sideRect.bottom + 8);
    el.style.left = `${s.x}px`;
    el.style.top = `${s.y}px`;
    el.className = cls ?? '';
    el.style.borderColor = color ?? ''; // étiquette rattachée à un objet par sa couleur (ex. 5′ / 3′ d'un brin)
    el.style.borderWidth = color ? '2px' : '';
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

/** Barre d'échelle à la distance de la cible : longueur ronde (1, 2, 5 × 10ⁿ) de 60 à 150 px. */
const scaleBarEl = $('scalebar');
function renderScaleBar() {
  const dist = engine.camera.position.distanceTo(controls.target);
  const pxPerUnit = canvas.clientHeight / (2 * dist * Math.tan((engine.camera.fov * Math.PI) / 360));
  const own = current?.entry?.ownScale ? current.mol.scale : null;
  const unitsPer = own ? own.unitsPerUm : M.SCENE_UNITS_PER_NM; // unités par µm (cellule) ou par nm
  const pxPer = pxPerUnit * unitsPer;
  let v = 10 ** Math.floor(Math.log10(90 / pxPer));
  for (const k of [1, 2, 5, 10]) if (k * v * pxPer >= 60) { v *= k; break; }
  const unit = own ? 'µm' : v >= 1000 ? 'µm' : 'nm';
  const shown = !own && v >= 1000 ? v / 1000 : v;
  scaleBarEl.firstChild.style.width = `${Math.round(v * pxPer)}px`;
  scaleBarEl.lastChild.textContent = `${formatNumber(shown)} ${unit}`;
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fpsEl = $('fps');
const debug = { freeze: false }; // mesures (captures comparées) : temps et mouvement figés
engine.onFrame((dt) => {
  if (!debug.freeze) time += dt;
  const motion = reduced || debug.freeze ? 0 : 1;
  if (current?.entry) {
    const st = { ...current.entry.state(params[current.entry.id], time), motion };
    current.mol.update(st);
    if (current.mol.labels) {
      const list = current.mol.labels(st).map(([p, txt, cls, color]) => [p.clone().applyMatrix4(current.mol.group.matrixWorld), txt, cls, color]);
      renderLabels(list);
    } else renderLabels([]);
  } else if (current?.mols) {
    for (const m of current.mols) m.update({ time, motion });
    // étiquettes en quinconce (au-dessus / au-dessous, deux hauteurs), reliées à leur molécule par un trait
    // placement glouton en espace écran : chaque étiquette prend la première hauteur (alternant dessous /
    // dessus, de plus en plus loin) dont le cadre ne recoupe ni une étiquette déjà posée ni la loupe
    const rows = [-1.0, 1.2, -2.2, 2.4, -3.4, 3.6, -4.6, 4.8, -5.8, 6.0, -7.0, 7.2];
    // pas des hauteurs : suit la distance de la caméra (deux niveaux de zoom, molette)
    const step = (SCALE_LBL * 2 * engine.camera.position.distanceTo(controls.target) * Math.tan((engine.camera.fov * Math.PI) / 360)) / 7.6;
    const labels = [], lines = [], placed = [];
    const L = current.lens;
    {
      const lc = toScreen(L.center), le = toScreen(L.center.clone().add(v3(L.r * 1.25, 0, 0)));
      const lr = Math.abs(le.x - lc.x);
      placed.push({ x0: lc.x - lr, x1: lc.x + lr, y0: lc.y - lr, y1: lc.y + lr });
    }
    const hit = (b) => placed.some((q) => b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0);
    current.items.forEach((it, k) => {
      const text = t(`molecules.items.${SCALE_ITEM[it.id] ?? it.id}.name`);
      const el = labelsEl.children[k];
      // taille du cadre : celle de l'élément déjà affiché (même texte), sinon une estimation
      const same = el && el.textContent === text && el.offsetWidth;
      const w = (same ? el.offsetWidth : Math.min(9 * 11, text.length * 6.2) + 12) + 6;
      const h = (same ? el.offsetHeight : 14 * Math.ceil(text.length * 6.2 / 99) + 4) + 4;
      const x = it.cx + current.row.position.x;
      // candidats : chaque hauteur, centrée puis décalée d'un demi-cadre à gauche et à droite ; à défaut
      // de place libre, le candidat qui recouvre le moins les étiquettes déjà posées
      const wpp = (2 * engine.camera.position.distanceTo(controls.target) * Math.tan((engine.camera.fov * Math.PI) / 360)) / canvas.clientHeight;
      const overlap = (b) => placed.reduce((a, q) => a + Math.max(0, Math.min(b.x1, q.x1) - Math.max(b.x0, q.x0)) * Math.max(0, Math.min(b.y1, q.y1) - Math.max(b.y0, q.y0)), 0);
      let best = null;
      search: for (const r of rows) {
        for (const dx of [0, -0.6, 0.6]) {
          const at = v3(x + dx * w * wpp, (r > 0 ? it.top : 0) + r * step, 0);
          const sp = toScreen(at);
          const b = { x0: sp.x - w / 2, x1: sp.x + w / 2, y0: sp.y - h / 2, y1: sp.y + h / 2 };
          const o = overlap(b);
          if (!best || o < best.o) best = { r, at, b, o };
          if (o === 0) break search;
        }
      }
      placed.push(best.b);
      labels.push([best.at, text, 'scale']);
      lines.push([v3(x, best.r > 0 ? it.top : 0, 0), best.at]);
    });
    const hx = L.hex.cx + current.row.position.x;
    labels.push([L.center.clone().add(v3(0, L.r * 1.15, 0)), t('molecules.sheet.magnifier', { k: MAGNIFY }), 'scale']);
    // pore et granule (même plan, au-dessus de la rangée) : nom au-dessus de chacun
    for (const [pos, key] of current.bg) labels.push([pos, t(`molecules.items.${key}.name`), 'scale']);
    lines.push([v3(hx, L.hex.top, 0), L.center.clone().add(v3(0, -L.r, 0))]);
    renderLabels(labels);
    renderLeaders(lines, [[L.center, L.r]]);
  }
  controls.update();
  renderScaleBar();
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

/** Décalage de la projection : le centre de vue est celui de la zone libre à droite du panneau (sauf vue à l'échelle). */
function applyViewOffset() {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const dx = scaleMode ? 0 : Math.min(W * 0.25, sideRight() / 2);
  if (dx > 0) engine.camera.setViewOffset(W, H, -dx, 0, W, H); else engine.camera.clearViewOffset();
  engine.camera.updateProjectionMatrix();
}
function resize() { engine.setSize(window.innerWidth, window.innerHeight); applyViewOffset(); }
window.addEventListener('resize', resize);

$('prev').addEventListener('click', () => show(scaleMode ? index : index - 1));
$('next').addEventListener('click', () => show(scaleMode ? index : index + 1));
$('scale').addEventListener('click', () => (scaleMode ? show(index) : showScale()));
$('zoom-all').addEventListener('click', () => setScaleZoom('all'));
$('zoom-row').addEventListener('click', () => setScaleZoom('row'));
window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.type === 'range') return;
  if (e.key === 'ArrowLeft') show(scaleMode ? index : index - 1);
  else if (e.key === 'ArrowRight') show(scaleMode ? index : index + 1);
  else if (e.key === 'a' || e.key === 'A') (scaleMode ? show(index) : showScale());
});
// Lien direct ou navigation dans l'historique : molecules.html#ribosome, #scale
window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (h === 'scale' || h === 'scale-row') { if (!scaleMode) showScale(h === 'scale' ? 'all' : 'row'); else setScaleZoom(h === 'scale' ? 'all' : 'row'); return; }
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
if (start === 'scale' || start === 'scale-row') showScale(start === 'scale' ? 'all' : 'row');
else show(Math.max(0, ENTRIES.findIndex((e) => e.id === start)));
engine.start();

// Accès pour les vérifications automatiques (console)
window.__sheet = { engine, controls, ENTRIES, show, showScale, reframe, visibleBox, params, debug, get current() { return current; } };
