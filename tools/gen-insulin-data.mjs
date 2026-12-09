#!/usr/bin/env node
// Générateur de src/data/insulin.js à partir de docs/SCIENCE.md (Node, sans dépendance).
//
// Commande (depuis la racine du dépôt) :
//
//   node tools/gen-insulin-data.mjs
//
// Lit la table codon par codon (§2.5), les séquences (§2.1 à §2.4), la structure du gène
// (§1.1 à §1.4), les ponts disulfure (§2.4), les sites de coupure (§9, critère A4) et la
// structure PDB recommandée (§4.1, §3 étape 8). Recoupe tout ce qui peut l'être et s'arrête
// avec une erreur à la moindre incohérence : rien n'est complété de mémoire.
// La sortie est déterministe (aucune date) : relancer le générateur ne change rien.
// Exporte aussi parseScience() et generate() pour tests/data.test.js.

import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  codingDnaToRna,
  complement,
  reverseComplement,
  transcribe,
  translateSequence,
  THREE_TO_FIVE,
} from '../src/data/genetic-code.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SCIENCE_PATH = resolve(ROOT, 'docs/SCIENCE.md');
export const OUTPUT_PATH = resolve(ROOT, 'src/data/insulin.js');

// ---------------------------------------------------------------- utilitaires

function fail(msg) {
  throw new Error(`gen-insulin-data : ${msg}`);
}

function check(cond, msg) {
  if (!cond) fail(msg);
}

const stripMd = (s) => s.replace(/\*\*/g, '').replace(/\\\|/g, '|').trim();

/** Texte d'une section, du titre `heading` (début de ligne) au titre suivant de même niveau ou plus haut. */
function section(text, heading) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(heading));
  check(start >= 0, `section introuvable : « ${heading} »`);
  const level = heading.match(/^#+/)[0].length;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const m = lines[i].match(/^(#+) /);
    if (m && m[1].length <= level) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join('\n');
}

/** Cellules d'une ligne de tableau Markdown (les « \| » échappés ne coupent pas). */
function cells(line) {
  const parts = line.replace(/\\\|/g, '\u0000').split('|').slice(1, -1);
  return parts.map((c) => c.replace(/\u0000/g, '|').trim());
}

/** Premier bloc de code ``` d'une section, numéros de ligne et espaces retirés. */
function codeBlockSequence(sec, alphabet) {
  const m = sec.match(/```\n([\s\S]*?)```/);
  check(m, 'bloc de code attendu');
  const seq = m[1].replace(/\d+/g, '').replace(/\s+/g, '');
  check(new RegExp(`^[${alphabet}]+$`).test(seq), `bloc de séquence : caractères hors de ${alphabet}`);
  return seq;
}

const range = (s) => {
  const m = stripMd(s).match(/^(\d+)\s*–\s*(\d+)$/);
  check(m, `intervalle attendu (a–b), reçu « ${s} »`);
  return { start: Number(m[1]), end: Number(m[2]) };
};

const int = (s) => Number(String(s).replace(/[^\d]/g, ''));

// Libellés de région du dossier → identifiants de code. §2.4 dit « Paire dibasique »,
// §2.5 dit « Clivage dibasique » : les deux désignent la même région.
const REGION_LABELS = {
  'Peptide signal': 'signal',
  'Chaîne B': 'bChain',
  'Clivage dibasique B/C': 'bcJunction',
  'Paire dibasique B/C': 'bcJunction',
  'Peptide C': 'cPeptide',
  'Clivage dibasique C/A': 'caJunction',
  'Paire dibasique C/A': 'caJunction',
  'Chaîne A': 'aChain',
  'Codon stop': 'stop',
};

// Lettre de chaîne utilisée par la colonne « Position dans la chaîne » de §2.5.
const CHAIN_OF_REGION = { signal: 'S', bChain: 'B', cPeptide: 'C', aChain: 'A' };

// ---------------------------------------------------------------- analyse du dossier

export function parseScience(text) {
  const out = {};

  // §2.5 : table codon par codon
  const s25 = section(text, '### 2.5');
  const rows = s25.split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l)).map(cells);
  check(rows.length === 111, `§2.5 : 111 lignes attendues, ${rows.length} trouvées`);
  out.codons = rows.map((c, i) => {
    check(c.length === 11, `§2.5 ligne ${i + 1} : 11 colonnes attendues, ${c.length}`);
    const [n, pro, mrna, dna, rna, aa3, aa1, regionLabel, chainPos, exon] = c;
    const index = Number(n);
    check(index === i + 1, `§2.5 : numérotation non continue à la ligne ${i + 1}`);
    const region = REGION_LABELS[regionLabel];
    check(region, `§2.5 codon ${index} : région inconnue « ${regionLabel} »`);
    const isStop = region === 'stop';
    const exons = exon.split('/').map((e) => Number(e.trim()));
    check(exons.every((e) => e >= 1 && e <= 3), `§2.5 codon ${index} : exon illisible « ${exon} »`);
    let chain = null;
    let chainIndex = null;
    if (chainPos !== '—') {
      const m = chainPos.match(/^([SBCA])(\d+)$/);
      check(m, `§2.5 codon ${index} : position dans la chaîne illisible « ${chainPos} »`);
      chain = m[1];
      chainIndex = Number(m[2]);
      check(CHAIN_OF_REGION[region] === chain, `§2.5 codon ${index} : chaîne ${chain} incohérente avec la région ${region}`);
    } else {
      check(['bcJunction', 'caJunction', 'stop'].includes(region), `§2.5 codon ${index} : position dans la chaîne manquante`);
    }
    const { start: mrnaStart, end: mrnaEnd } = range(mrna);
    return {
      index,
      preproPos: isStop ? null : index,
      proPos: pro === '—' ? null : Number(pro),
      chain,
      chainIndex,
      chainLabel: chain ? `${chain}${chainIndex}` : null,
      region,
      dnaCodon: dna,
      rnaCodon: rna,
      aa3,
      aa1,
      mrnaStart,
      mrnaEnd,
      cdsStart: 3 * (index - 1) + 1,
      exons,
    };
  });

  // §2.1 à §2.4 : séquences en bloc
  out.cdsDna = codeBlockSequence(section(text, '### 2.1'), 'ACGT');
  out.cdsRna = codeBlockSequence(section(text, '### 2.2'), 'ACGU');
  const s23 = section(text, '### 2.3');
  out.mrna = codeBlockSequence(s23, 'ACGU');
  const s24 = section(text, '### 2.4');
  out.protein = codeBlockSequence(s24, 'ACDEFGHIKLMNPQRSTVWY');

  // §2.3 : repères de l'ARNm
  const marks = stripMd(s23.split('\n').find((l) => l.startsWith('Repères')) ?? fail('§2.3 : ligne « Repères » absente'));
  const grab = (re, what) => {
    const m = marks.match(re);
    check(m, `§2.3 : repère introuvable (${what})`);
    return m;
  };
  const m5 = grab(/5'UTR = (\d+)–(\d+)/, "5'UTR");
  const mAug = grab(/AUG = (\d+)–(\d+)/, 'AUG');
  const mStop = grab(/stop UAG = (\d+)–(\d+)/, 'stop');
  const m3 = grab(/3'UTR = (\d+)–(\d+)/, "3'UTR");
  const mPas = grab(/signal ([ACGU]{6}) = (\d+)–(\d+)/, 'signal poly(A)');
  const mSite = grab(/site de poly\(A\) = (\d+)/, 'site poly(A)');
  const mJ = grab(/Jonctions d'exons : (\d+)\|(\d+) et (\d+)\|(\d+)/, 'jonctions');
  out.landmarks = {
    utr5: { start: +m5[1], end: +m5[2] },
    startCodon: { start: +mAug[1], end: +mAug[2] },
    stopCodon: { start: +mStop[1], end: +mStop[2] },
    utr3: { start: +m3[1], end: +m3[2] },
    polyASignal: { motif: mPas[1], start: +mPas[2], end: +mPas[3] },
    polyASite: +mSite[1],
    exonJunctions: [
      [+mJ[1], +mJ[2]],
      [+mJ[3], +mJ[4]],
    ],
  };

  // §2.4 : régions (tableau) et ponts disulfure
  out.regions = s24
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map(cells)
    .filter((c) => c.length === 5 && /^\d+–\d+$/.test(c[1]))
    .map(([label, prepro, pro, len, seq]) => {
      const id = REGION_LABELS[label];
      check(id, `§2.4 : région inconnue « ${label} »`);
      return {
        id,
        prepro: range(prepro),
        pro: pro === '—' ? null : range(pro),
        length: Number(len),
        sequence: seq.match(/^[A-Z]+/)[0],
      };
    });
  check(out.regions.length === 6, `§2.4 : 6 régions attendues, ${out.regions.length}`);

  out.disulfides = s24
    .split('\n')
    .filter((l) => /^\|\s*\d\s*\|\s*Cys/.test(l))
    .map(cells)
    .map(([n, prepro, chainNotation, type]) => {
      const p = prepro.match(/^Cys(\d+)\s*–\s*Cys(\d+)$/);
      const ch = stripMd(chainNotation).match(/^([AB]\d+)\s*–\s*([AB]\d+)$/);
      check(p && ch, `§2.4 : pont disulfure ${n} illisible`);
      const kind = { interchaîne: 'interchain' }[type] ?? (type.startsWith('intrachaîne') ? 'intrachain' : null);
      check(kind, `§2.4 : type de pont inconnu « ${type} »`);
      return { number: Number(n), prepro: [+p[1], +p[2]], chain: [ch[1], ch[2]], type: kind };
    });
  check(out.disulfides.length === 3, `§2.4 : 3 ponts attendus, ${out.disulfides.length}`);

  // §1.2 : exons et introns
  const s12 = section(text, '### 1.2');
  out.segments = s12
    .split('\n')
    .filter((l) => /^\|\s*\*\*(Exon|Intron) \d\*\*/.test(l))
    .map(cells)
    .map(([name, size, mrnaPos, chr, content]) => {
      const m = stripMd(name).match(/^(Exon|Intron) (\d)$/);
      const type = m[1].toLowerCase();
      const [from, to] = chr.split('→').map(int);
      const seg = {
        type,
        number: Number(m[2]),
        length: int(size),
        mrna: mrnaPos === '—' ? null : range(mrnaPos),
        chr: { from, to },
      };
      if (type === 'intron') {
        const c = stripMd(content);
        const d = c.match(/Commence par ([ACGT]+)…, finit par …([ACGT]+)/);
        check(d, `§1.2 : extrémités de l'intron ${seg.number} illisibles`);
        seg.donor = d[1];
        seg.acceptor = d[2];
        const ph = c.match(/codon (\d+) \(intron de phase (\d)/);
        if (ph) seg.split = { codon: Number(ph[1]), phase: Number(ph[2]) };
        seg.inUtr5 = /Dans la 5'UTR/.test(c);
        // début lu de l'intron (brin codant, 5'→3'), s'il figure au dossier
        const h = c.match(/ses (\d+) premiers nt \(\+(\d+) à \+(\d+)\) : ([ACGT ]+) \(/);
        if (h) {
          seg.head = h[4].replace(/ /g, '');
          check(seg.head.length === Number(h[1]) && seg.head.startsWith(seg.donor), `§1.2 : début de l'intron ${seg.number} incohérent`);
        }
      }
      return seg;
    });
  check(out.segments.length === 5, `§1.2 : 5 segments attendus, ${out.segments.length}`);
  const bilan = s12.match(/ARNm mature de (\d+) nt hors poly\(A\), soit 5'UTR (\d+) nt \+ CDS (\d+) nt \+ 3'UTR (\d+) nt/);
  check(bilan, '§1.2 : ligne « Bilan » illisible');
  out.mrnaSummary = { length: +bilan[1], utr5: +bilan[2], cds: +bilan[3], utr3: +bilan[4] };

  // §1.1 : identité et localisation
  const s11 = section(text, '### 1.1');
  const loc = s11.match(/Coordonnées (GRCh38\.p\d+) \| \*\*(NC_\d+\.\d+) : ([\d ]+) – ([\d ]+), brin complémentaire \((.)\)\*\*/);
  check(loc, '§1.1 : coordonnées illisibles');
  const band = s11.match(/\*\*(\d+)(p|q)([\d.]+)\*\*/);
  const geneSize = s11.match(/\*\*([\d ]+) pb\*\*/);
  const ng = s11.match(/\*\*(NG_\d+\.\d+)\*\* \(([\d ]+) pb ; INS aux positions ([\d ]+)–([\d ]+)\)/);
  const ids = s11.match(/NCBI Gene ID \*\*(\d+)\*\* ; (HGNC:\d+) ; OMIM (\d+)/);
  check(band && geneSize && ng && ids, '§1.1 : identifiants illisibles');
  out.gene = {
    symbol: 'INS',
    ncbiGeneId: Number(ids[1]),
    hgnc: ids[2],
    omim: ids[3],
    chromosome: band[1],
    band: `${band[1]}${band[2]}${band[3]}`,
    assembly: loc[1],
    accession: loc[2],
    start: int(loc[3]),
    end: int(loc[4]),
    strand: loc[5] === '−' ? '-' : fail('§1.1 : brin attendu (−)'),
    length: int(geneSize[1]),
    refSeqGene: { accession: ng[1], length: int(ng[2]), start: int(ng[3]), end: int(ng[4]) },
  };

  // §1.3 : identifiants
  const s13 = stripMd(section(text, '### 1.3'));
  const nm = s13.match(/(NM_\d+\.\d+) \((\d+) nt/);
  const ens = s13.match(/(ENST\d+\.\d+) \/ (ENSP\d+\.\d+)/);
  const np = s13.match(/(NP_\d+\.\d+) \(préproinsuline, (\d+) aa\) ; (CCDS[\d.]+)/);
  const up = s13.match(/(P\d{5}) \((\w+)\), séquence version (\d+), entrée version (\d+) \(([^)]+)\)/);
  check(nm && ens && np && up, '§1.3 : identifiants illisibles');
  out.ids = {
    mrna: nm[1],
    mrnaLength: Number(nm[2]),
    ensemblTranscript: ens[1],
    ensemblProtein: ens[2],
    protein: np[1],
    proteinLength: Number(np[2]),
    ccds: np[3],
    uniprot: up[1],
    uniprotName: up[2],
    uniprotSequenceVersion: Number(up[3]),
    uniprotEntryVersion: Number(up[4]),
    uniprotEntryDate: up[5],
  };
  const cdsLoc = text.match(/(NM_\d+\.\d+) \(CDS (\d+)\.\.(\d+)/);
  check(cdsLoc && cdsLoc[1] === out.ids.mrna, '§2 : annotation CDS a..b illisible');
  out.cdsLocation = { start: +cdsLoc[2], end: +cdsLoc[3] };

  // §1.4 : boîte TATA
  const tata = section(text, '### 1.4').match(/\*\*([ACGT]+) en −(\d+) à −(\d+)\*\*/);
  check(tata, '§1.4 : boîte TATA illisible');
  out.tataBox = { motif: tata[1], from: -Number(tata[2]), to: -Number(tata[3]) };
  // §1.4 : séquence du promoteur proximal (brin codant, 5'→3'), boîte TATA comprise
  const prom = section(text, '### 1.4').match(/\*\*Séquence de −(\d+) à −1\*\*[^`]*`([ACGT]+)`/);
  check(prom && prom[2].length === Number(prom[1]), '§1.4 : séquence du promoteur illisible');
  out.promoter = { from: -Number(prom[1]), to: -1, seq: prom[2] };
  check(prom[2].slice(out.tataBox.from + Number(prom[1]), out.tataBox.to + Number(prom[1]) + 1) === out.tataBox.motif, '§1.4 : boîte TATA absente de la séquence du promoteur');

  // §9, critère A4 : coupures (numérotation de la préproinsuline)
  const a4 = stripMd(text.split('\n').find((l) => l.startsWith('| A4 |')) ?? fail('§9 : critère A4 absent'));
  const sp = a4.match(/signal peptidase après ([A-Z][a-z]{2})(\d+), côté lumière du RE/);
  const pcBC = a4.match(/PC1\/3 après ([A-Z][a-z]{2})(\d+) \(jonction B\/C\)/);
  const pcCA = a4.match(/puis PC1\/3 après ([A-Z][a-z]{2})(\d+) \(jonction C\/A\)/);
  const cpe = a4.match(/CPE retire ([A-Z][a-z]{2})(\d+)-([A-Z][a-z]{2})(\d+) et ([A-Z][a-z]{2})(\d+)-([A-Z][a-z]{2})(\d+)/);
  check(sp && pcBC && pcCA && cpe, '§9 A4 : sites de coupure illisibles');
  out.cuts = {
    signalPeptidase: { aa3: sp[1], after: +sp[2] },
    pc13BC: { aa3: pcBC[1], after: +pcBC[2] },
    pc13CA: { aa3: pcCA[1], after: +pcCA[2] },
    cpeBC: [
      { aa3: cpe[1], pos: +cpe[2] },
      { aa3: cpe[3], pos: +cpe[4] },
    ],
    cpeCA: [
      { aa3: cpe[5], pos: +cpe[6] },
      { aa3: cpe[7], pos: +cpe[8] },
    ],
  };
  // recoupement : §3 étape 6 (préproinsuline) et §3 étape 8 (numérotation de la proinsuline)
  const flat = stripMd(text);
  const sp6 = flat.match(/La signal peptidase coupe après ([A-Z][a-z]{2})(\d+)\./);
  const pc8a = flat.match(/PC1\/3 coupe du côté C-terminal de ([A-Z][a-z]{2})(\d+) \(jonction B\/C, paire ([A-Z][a-z]{2})(\d+)-([A-Z][a-z]{2})(\d+)\)/);
  const pc8b = flat.match(/PC1\/3 coupe ensuite du côté C-terminal de ([A-Z][a-z]{2})(\d+) \(jonction C\/A, paire ([A-Z][a-z]{2})(\d+)-([A-Z][a-z]{2})(\d+)\)/);
  check(sp6 && pc8a && pc8b, '§3 étapes 6 et 8 : sites de coupure illisibles');
  out.cutsCrossCheck = {
    signalPeptidase: { aa3: sp6[1], prepro: +sp6[2] },
    pc13BC: { aa3: pc8a[1], pro: +pc8a[2], pair: [+pc8a[4], +pc8a[6]] },
    pc13CA: { aa3: pc8b[1], pro: +pc8b[2], pair: [+pc8b[4], +pc8b[6]] },
  };
  // §0 point 6 : la décision « PC1/3 aux deux jonctions » doit figurer dans le dossier
  check(/PC1\/3 aux deux jonctions \(B\/C d'abord, puis C\/A\), puis la carboxypeptidase E/.test(text), '§0.6 : décision PC1/3 absente');
  check(/Processed by PCSK1 but not PCSK2/.test(text), '§0.6 : mention UniProt PCSK1/PCSK2 absente');

  // §4.1 : structure recommandée 1MSO
  const s41 = section(text, '### 4.1');
  const mso = s41.split('\n').find((l) => l.includes('**1MSO** (assemblage 1)'));
  check(mso, '§4.1 : ligne 1MSO absente');
  const msoC = cells(mso);
  const res = msoC[2].match(/Rayons X, ([\d,]+) Å/);
  const chains = msoC[3].match(/donne (\d+) chaînes = hexamère (T6)/);
  const dims = msoC[4].match(/≈ ([\d,]+) × ([\d,]+) × ([\d,]+) nm/);
  const asym = msoC[5].match(/\((\d+) chaînes seulement\)/);
  const zn = stripMd(msoC[5]).match(/contient (\d+) enregistrements Zn mais seulement (\d+) positions distinctes/);
  check(res && chains && dims && asym && zn, '§4.1 : ligne 1MSO illisible');
  const num = (s) => Number(s.replace(',', '.'));
  out.pdb = {
    id: '1MSO',
    assembly: 1,
    method: 'X-ray',
    resolutionAngstrom: num(res[1]),
    conformation: chains[2],
    chains: Number(chains[1]),
    asymmetricUnitChains: Number(asym[1]),
    zincRecordsInAssemblyFile: Number(zn[1]),
    zincDistinct: Number(zn[2]),
    dimensionsNm: [num(dims[1]), num(dims[2]), num(dims[3])],
  };
  check(/archive PDB sont dans le domaine public \(\*\*CC0 1\.0\*\*\)/.test(text), '§4 : licence CC0 absente');
  for (const id of ['1ZNJ', '1EV6', '4INS', '2KQP', '3W7Y', 'AF-P01308-F1']) check(s41.includes(id), `§4.1 : ${id} absent`);

  // §3 étape 8 : hexamère et zinc
  const hex = text.match(/L'hexamère compte \*\*(\d+) Zn²⁺, chacun coordonné par (\d+) His B10\*\*/);
  check(hex, '§3 étape 8 : composition de l\'hexamère illisible');
  out.hexamerZinc = { zincIons: Number(hex[1]), hisB10PerZinc: Number(hex[2]) };

  return out;
}

// ---------------------------------------------------------------- recoupements

function validate(d) {
  const { codons } = d;
  const sense = codons.filter((c) => c.region !== 'stop');

  // codons ADN/ARN et séquences en bloc
  for (const c of codons) {
    check(codingDnaToRna(c.dnaCodon) === c.rnaCodon, `codon ${c.index} : ARN ≠ ADN avec T→U`);
    check(c.mrnaStart === d.landmarks.startCodon.start + 3 * (c.index - 1) && c.mrnaEnd === c.mrnaStart + 2, `codon ${c.index} : positions ARNm incohérentes`);
  }
  const cdsDna = codons.map((c) => c.dnaCodon).join('');
  check(cdsDna === d.cdsDna, '§2.5 ≠ §2.1 (CDS ADN)');
  check(codons.map((c) => c.rnaCodon).join('') === d.cdsRna, '§2.5 ≠ §2.2 (CDS ARNm)');
  check(codingDnaToRna(d.cdsDna) === d.cdsRna, '§2.1 avec T→U ≠ §2.2');
  check(d.cdsRna.length === 333 && d.cdsRna.length === d.mrnaSummary.cds, 'longueur du CDS');

  // traduction par le code génétique
  const translated = translateSequence(d.cdsRna);
  check(translated === `${d.protein}*`, 'traduction du CDS ≠ protéine §2.4 + stop');
  check(sense.map((c) => c.aa1).join('') === d.protein, '§2.5 (AA 1 l.) ≠ §2.4');
  check(codons.at(-1).rnaCodon === 'UAG' && codons.at(-1).aa1 === '*', 'stop attendu UAG');

  // ARNm complet et repères
  const L = d.landmarks;
  check(d.mrna.length === d.mrnaSummary.length && d.mrna.length === d.ids.mrnaLength, 'longueur de l\'ARNm');
  check(d.mrna.slice(L.startCodon.start - 1, L.stopCodon.end) === d.cdsRna, 'ARNm complet : CDS mal placé');
  check(d.cdsLocation.start === L.startCodon.start && d.cdsLocation.end === L.stopCodon.end, 'CDS a..b ≠ repères §2.3');
  check(L.utr5.end - L.utr5.start + 1 === d.mrnaSummary.utr5 && L.utr5.end + 1 === L.startCodon.start, "5'UTR");
  check(L.utr3.end - L.utr3.start + 1 === d.mrnaSummary.utr3 && L.utr3.start === L.stopCodon.end + 1 && L.utr3.end === d.mrna.length, "3'UTR");
  check(d.mrna.slice(L.polyASignal.start - 1, L.polyASignal.end) === L.polyASignal.motif, 'signal poly(A) mal placé');
  check(L.polyASite === d.mrna.length, 'site poly(A) ≠ fin de l\'ARNm');
  check(!d.mrna.slice(0, L.utr5.end).includes('AUG'), "AUG dans la 5'UTR");

  // régions
  for (const r of d.regions) {
    const span = sense.filter((c) => c.preproPos >= r.prepro.start && c.preproPos <= r.prepro.end);
    check(span.length === r.length && r.prepro.end - r.prepro.start + 1 === r.length, `région ${r.id} : longueur`);
    check(span.every((c) => c.region === r.id), `région ${r.id} : bornes ≠ §2.5`);
    check(span.map((c) => c.aa1).join('') === r.sequence, `région ${r.id} : séquence`);
    if (r.pro) check(span[0].proPos === r.pro.start && span.at(-1).proPos === r.pro.end, `région ${r.id} : numérotation proinsuline`);
    else check(span.every((c) => c.proPos === null), `région ${r.id} : proinsuline attendue nulle`);
  }
  check(d.regions.map((r) => r.length).join('/') === '24/30/2/31/2/21', 'tailles des régions');

  // numérotations
  for (const c of sense) {
    const expectedPro = c.preproPos > 24 ? c.preproPos - 24 : null;
    check(c.proPos === expectedPro, `codon ${c.index} : numérotation proinsuline`);
  }

  // ponts disulfure
  for (const b of d.disulfides) {
    for (let k = 0; k < 2; k++) {
      const c = codons[b.prepro[k] - 1];
      check(c.aa1 === 'C', `pont ${b.number} : résidu ${b.prepro[k]} n'est pas une Cys`);
      check(c.chainLabel === b.chain[k], `pont ${b.number} : ${b.chain[k]} ≠ ${c.chainLabel}`);
    }
    const sameChain = b.chain[0][0] === b.chain[1][0];
    check((b.type === 'intrachain') === sameChain, `pont ${b.number} : type`);
  }
  check(sense.filter((c) => c.aa1 === 'C' && c.proPos !== null).length === 6, '6 cystéines attendues dans la proinsuline');

  // gène : exons, introns
  const segs = d.segments;
  check(segs.map((s) => s.type).join(',') === 'exon,intron,exon,intron,exon', 'ordre exon/intron');
  const exons = segs.filter((s) => s.type === 'exon');
  check(exons.reduce((a, s) => a + s.length, 0) === d.mrna.length, 'somme des exons ≠ ARNm');
  check(segs.reduce((a, s) => a + s.length, 0) === d.gene.length, 'somme des segments ≠ gène');
  let pos = d.gene.end;
  for (const s of segs) {
    check(s.chr.from === pos && s.chr.from - s.chr.to + 1 === s.length, `${s.type} ${s.number} : coordonnées`);
    if (s.mrna) check(s.mrna.end - s.mrna.start + 1 === s.length, `${s.type} ${s.number} : positions ARNm`);
    pos = s.chr.to - 1;
  }
  check(pos + 1 === d.gene.start, 'fin du gène');
  check(d.gene.end - d.gene.start + 1 === d.gene.length, 'taille du gène');
  check(exons[0].mrna.end === L.exonJunctions[0][0] && exons[1].mrna.end === L.exonJunctions[1][0], 'jonctions d\'exons');
  const intron2 = segs[3];
  check(intron2.split && intron2.split.codon === 63, 'intron 2 : codon coupé attendu (63)');
  const c63 = codons[62];
  const phase = exons[1].mrna.end - c63.mrnaStart + 1; // nt du codon avant l'intron
  check(phase === intron2.split.phase, `intron 2 : phase calculée ${phase} ≠ ${intron2.split.phase}`);
  check(c63.exons.join('/') === '2/3', 'codon 63 : exons 2 et 3 attendus');
  for (const c of codons) {
    const ex = exons.filter((e) => c.mrnaEnd >= e.mrna.start && c.mrnaStart <= e.mrna.end).map((e) => e.number);
    check(ex.join('/') === c.exons.join('/'), `codon ${c.index} : exon ${c.exons} ≠ calcul ${ex}`);
  }
  for (const i of segs.filter((s) => s.type === 'intron')) {
    check(i.donor.startsWith('GT') && i.acceptor.endsWith('AG'), `intron ${i.number} : GT…AG`);
  }
  check(segs[1].inUtr5 && exons[0].mrna.end < L.utr5.end, 'intron 1 attendu dans la 5\'UTR');

  // coupures
  const at = (n) => codons[n - 1];
  const { cuts } = d;
  check(at(cuts.signalPeptidase.after).aa3 === cuts.signalPeptidase.aa3 && cuts.signalPeptidase.after === 24, 'signal peptidase');
  check(at(cuts.pc13BC.after).aa3 === cuts.pc13BC.aa3 && at(cuts.pc13BC.after).region === 'bcJunction', 'PC1/3 B/C');
  check(at(cuts.pc13CA.after).aa3 === cuts.pc13CA.aa3 && at(cuts.pc13CA.after).region === 'caJunction', 'PC1/3 C/A');
  for (const r of [...cuts.cpeBC, ...cuts.cpeCA]) check(at(r.pos).aa3 === r.aa3, `CPE : ${r.aa3}${r.pos}`);
  // §9 A4 (préproinsuline) ↔ §3 étapes 6 et 8 (proinsuline)
  const x = d.cutsCrossCheck;
  check(x.signalPeptidase.prepro === cuts.signalPeptidase.after && x.signalPeptidase.aa3 === cuts.signalPeptidase.aa3, 'signal peptidase : §3 étape 6 ≠ §9 A4');
  for (const [k, cpe] of [['pc13BC', cuts.cpeBC], ['pc13CA', cuts.cpeCA]]) {
    check(at(cuts[k].after).proPos === x[k].pro && x[k].aa3 === cuts[k].aa3, `${k} : §3 étape 8 ≠ §9 A4`);
    check(cpe.map((r) => at(r.pos).proPos).join() === x[k].pair.join(), `${k} : paire retirée par la CPE ≠ §3 étape 8`);
    const junction = at(cuts[k].after).region;
    const span = codons.filter((c) => c.region === junction).map((c) => c.preproPos);
    check(span.join() === cpe.map((r) => r.pos).join(), `${k} : la CPE doit retirer toute la paire dibasique`);
  }

  // zinc : His B10
  check(codons.find((c) => c.chainLabel === 'B10').aa3 === 'His', 'B10 attendu His');
}

// ---------------------------------------------------------------- construction des données

function build(d, sourceHash) {
  const { codons } = d;
  const sense = codons.filter((c) => c.region !== 'stop');
  const L = d.landmarks;
  const exons = d.segments.filter((s) => s.type === 'exon');
  const introns = d.segments.filter((s) => s.type === 'intron');
  const intron2 = introns[1];
  const exon2 = exons[1];

  const CODONS = codons.map((c) => ({
    ...c,
    intronSplit:
      c.index === intron2.split.codon
        ? { intron: intron2.number, phase: intron2.split.phase, ntBefore: intron2.split.phase, ntAfter: 3 - intron2.split.phase }
        : null,
  }));

  const seqOf = (id) => d.regions.find((r) => r.id === id).sequence;
  const SEQUENCES = {
    cdsCodingDna: { seq: d.cdsDna, molecule: 'DNA', strand: 'coding', direction: '5to3' },
    cdsTemplateDna: { seq: reverseComplement(d.cdsDna), molecule: 'DNA', strand: 'template', direction: '5to3' },
    cdsTemplateDnaAligned: { seq: complement(d.cdsDna), molecule: 'DNA', strand: 'template', direction: '3to5' },
    cdsMrna: { seq: d.cdsRna, molecule: 'RNA', direction: '5to3' },
    mrna: { seq: d.mrna, molecule: 'RNA', direction: '5to3', excludes: ['cap', 'polyATail'] },
    preproinsulin: { seq: d.protein, molecule: 'protein', direction: 'NtoC' },
    proinsulin: { seq: d.protein.slice(24), molecule: 'protein', direction: 'NtoC' },
    signalPeptide: { seq: seqOf('signal'), molecule: 'protein', direction: 'NtoC' },
    bChain: { seq: seqOf('bChain'), molecule: 'protein', direction: 'NtoC' },
    cPeptide: { seq: seqOf('cPeptide'), molecule: 'protein', direction: 'NtoC' },
    aChain: { seq: seqOf('aChain'), molecule: 'protein', direction: 'NtoC' },
  };
  // garde-fous : le brin matrice transcrit redonne l'ARNm
  check(transcribe(SEQUENCES.cdsTemplateDna.seq) === d.cdsRna, 'transcription du brin matrice');
  check(transcribe(SEQUENCES.cdsTemplateDnaAligned.seq, { templateDirection: THREE_TO_FIVE }) === d.cdsRna, 'transcription du brin matrice aligné');

  const MRNA = {
    accession: d.ids.mrna,
    length: d.mrna.length,
    utr5: { ...L.utr5, key: 'data.region.utr5' },
    cds: { start: L.startCodon.start, end: L.stopCodon.end, key: 'data.region.cds' },
    utr3: { ...L.utr3, key: 'data.region.utr3' },
    startCodon: { ...L.startCodon, codon: 'AUG' },
    stopCodon: { ...L.stopCodon, codon: d.mrna.slice(L.stopCodon.start - 1, L.stopCodon.end) },
    polyASignal: { ...L.polyASignal, key: 'data.molecule.polyASignal' },
    polyASite: L.polyASite,
    exonJunctions: L.exonJunctions,
    // la coiffe et la queue poly(A) ne font pas partie de la séquence
    cap: { position: 'fivePrimeEnd', inSequence: false, key: 'data.molecule.cap' },
    polyATail: { position: 'afterPolyASite', inSequence: false, key: 'data.molecule.polyATail', lengthFact: 'polyATailLength' },
    kozak: { minus3: d.mrna[L.startCodon.start - 4], plus4: d.mrna[L.startCodon.end] },
  };

  const GENE = {
    ...d.gene,
    transcriptionDirection: 'decreasingCoordinates',
    templateStrandOnReference: '+',
    primaryTranscriptLength: d.gene.length,
    exonCount: exons.length,
    intronCount: introns.length,
    segments: d.segments.map((s) => ({
      ...s,
      key: `data.gene.${s.type}${s.number}`,
      ...(s.type === 'intron'
        ? { donorRna: codingDnaToRna(s.donor), acceptorRna: codingDnaToRna(s.acceptor), split: s.split ?? null,
          ...(s.head ? { headRna: codingDnaToRna(s.head) } : {}) }
        : {}),
    })),
    // l'intron 2 coupe le codon 63 : phase = nt du codon dans l'exon 2
    intron2Split: {
      intron: intron2.number,
      codonIndex: intron2.split.codon,
      phase: intron2.split.phase,
      afterMrnaPos: exon2.mrna.end,
      codonRna: codons[intron2.split.codon - 1].rnaCodon,
      rnaBefore: codons[intron2.split.codon - 1].rnaCodon.slice(0, intron2.split.phase),
      rnaAfter: codons[intron2.split.codon - 1].rnaCodon.slice(intron2.split.phase),
    },
    tataBox: { ...d.tataBox, relativeTo: 'mrnaPos1', key: 'data.gene.tataBox' },
    // promoteur proximal (brin codant 5'→3', positions relatives au nt 1 de l'ARNm), §1.4
    promoter: { ...d.promoter, relativeTo: 'mrnaPos1' },
    // séquence des introns : absente du dossier (extrémités, et début de l'intron 1 : headRna)
    intronSequencesAvailable: false,
  };

  const regionKey = (id) => `data.region.${id}`;
  const REGIONS = d.regions.map((r) => {
    const first = sense.find((c) => c.preproPos === r.prepro.start);
    return {
      id: r.id,
      key: regionKey(r.id),
      chain: first.chain,
      prepro: r.prepro,
      pro: r.pro,
      length: r.length,
      sequence: r.sequence,
      codons: { start: r.prepro.start, end: r.prepro.end },
    };
  });
  const stop = codons.at(-1);
  REGIONS.push({ id: 'stop', key: regionKey('stop'), chain: null, prepro: null, pro: null, length: 0, sequence: '', codons: { start: stop.index, end: stop.index } });

  const proOf = (n) => codons[n - 1].proPos;
  const DISULFIDES = d.disulfides.map((b) => ({
    id: `${b.chain[0]}-${b.chain[1]}`,
    number: b.number,
    type: b.type,
    prepro: b.prepro,
    pro: b.prepro.map(proOf),
    chain: b.chain,
  }));

  const { cuts } = d;
  const res = (n) => ({ prepro: n, pro: proOf(n), aa3: codons[n - 1].aa3 });
  // ordre : §0 point 6 et §3 étape 8 (PC1/3 B/C d'abord, puis C/A ; la CPE suit chaque coupure)
  const CLEAVAGES = [
    { id: 'signalPeptidase', order: 1, enzyme: 'signalPeptidase', enzymeKey: 'data.actor.signalPeptidase', type: 'endoproteolysis', after: res(cuts.signalPeptidase.after), removes: { from: 1, to: cuts.signalPeptidase.after }, place: 'erLumen', placeKey: 'data.place.erLumen', timing: 'afterFullTranslocation', productKeys: ['data.molecule.proinsulin'] },
    { id: 'pc13BC', order: 2, enzyme: 'pc13', enzymeKey: 'data.actor.pc13', type: 'endoproteolysis', junction: 'bcJunction', after: res(cuts.pc13BC.after), place: 'immatureGranule', placeKey: 'data.place.immatureGranule' },
    { id: 'cpeBC', order: 3, enzyme: 'cpe', enzymeKey: 'data.actor.cpe', type: 'trimming', junction: 'bcJunction', follows: 'pc13BC', removes: { from: cuts.cpeBC[0].pos, to: cuts.cpeBC[1].pos }, place: 'immatureGranule', placeKey: 'data.place.immatureGranule', productKeys: ['data.molecule.des3132Proinsulin'] },
    { id: 'pc13CA', order: 4, enzyme: 'pc13', enzymeKey: 'data.actor.pc13', type: 'endoproteolysis', junction: 'caJunction', after: res(cuts.pc13CA.after), place: 'immatureGranule', placeKey: 'data.place.immatureGranule' },
    { id: 'cpeCA', order: 5, enzyme: 'cpe', enzymeKey: 'data.actor.cpe', type: 'trimming', junction: 'caJunction', follows: 'pc13CA', removes: { from: cuts.cpeCA[0].pos, to: cuts.cpeCA[1].pos }, place: 'immatureGranule', placeKey: 'data.place.immatureGranule', productKeys: ['data.molecule.insulin', 'data.molecule.cPeptide'] },
  ];
  for (const c of CLEAVAGES) {
    if (c.removes) c.removes = { ...c.removes, proFrom: proOf(c.removes.from), proTo: proOf(c.removes.to) };
  }
  // modèle des rongeurs, contesté chez l'humain : « aller plus loin » seulement
  const ALTERNATIVE_CLEAVAGES = [
    { id: 'pc2CARodent', enzyme: 'pc2', enzymeKey: 'data.actor.pc2', type: 'endoproteolysis', junction: 'caJunction', after: res(cuts.pc13CA.after), replaces: 'pc13CA', model: 'rodent', contestedInHumans: true, mainStory: false, labelKey: 'data.note.pc2RodentContested' },
  ];

  const STRUCTURE = {
    recommended: {
      ...d.pdb,
      use: 'granuleHexamer',
      sequence: 'human',
      source: 'syntheticPeptides',
      license: 'CC0-1.0',
      caveats: ['useBiologicalAssemblyNotAsymmetricUnit', 'showOnlyDistinctZincPositions'],
    },
    hexamer: { insulinMolecules: d.pdb.chains / 2, chains: d.pdb.chains, zincIons: d.hexamerZinc.zincIons, hisB10PerZinc: d.hexamerZinc.hisB10PerZinc, zincLigand: { chain: 'B10', ...res(codons.find((c) => c.chainLabel === 'B10').preproPos) } },
    avoid: [
      { id: '1ZNJ', reason: 'r6PhenolHexamer' },
      { id: '1EV6', reason: 'r6PhenolHexamer' },
      { id: '4INS', reason: 'porcineInsulin' },
    ],
    flagged: [
      { id: '2KQP', reason: 'proinsulinAnalogNotNative' },
      { id: 'AF-P01308-F1', reason: 'predictedModelLowConfidence' },
      { id: '3W7Y', reason: 'assembly1IsThreeMonomersNotHexamer' },
    ],
  };

  const IDS = {
    ncbiGene: d.gene.ncbiGeneId,
    hgnc: d.gene.hgnc,
    omim: d.gene.omim,
    genomic: `${d.gene.accession} (${d.gene.assembly})`,
    refSeqGene: d.gene.refSeqGene.accession,
    mrna: d.ids.mrna,
    ensemblTranscript: d.ids.ensemblTranscript,
    ensemblProtein: d.ids.ensemblProtein,
    protein: d.ids.protein,
    ccds: d.ids.ccds,
    uniprot: d.ids.uniprot,
    uniprotName: d.ids.uniprotName,
    uniprotSequenceVersion: d.ids.uniprotSequenceVersion,
    uniprotEntryVersion: d.ids.uniprotEntryVersion,
    pdb: d.pdb.id,
    pdbAssembly: d.pdb.assembly,
  };

  const SOURCE = {
    document: 'docs/SCIENCE.md',
    documentSha256: sourceHash,
    mrna: d.ids.mrna,
    cds: `${d.cdsLocation.start}..${d.cdsLocation.end}`,
    protein: d.ids.protein,
    uniprot: `${d.ids.uniprot} (sequence v${d.ids.uniprotSequenceVersion})`,
  };

  return { SOURCE, IDS, CODONS, SEQUENCES, MRNA, GENE, REGIONS, CLEAVAGES, ALTERNATIVE_CLEAVAGES, DISULFIDES, STRUCTURE };
}

// ---------------------------------------------------------------- écriture

const IDENT = /^[A-Za-z_$][\w$]*$/;

function fmt(v, indent = '', inlineMax = 100) {
  const flat = inline(v);
  if (flat.length + indent.length <= inlineMax || v === null || typeof v !== 'object') return flat;
  const next = `${indent}  `;
  if (Array.isArray(v)) return `[\n${v.map((x) => `${next}${fmt(x, next, inlineMax)},`).join('\n')}\n${indent}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${next}${IDENT.test(k) ? k : JSON.stringify(k)}: ${fmt(x, next, inlineMax)},`).join('\n')}\n${indent}}`;
}

function inline(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(inline).join(', ')}]`;
  return `{ ${Object.entries(v).map(([k, x]) => `${IDENT.test(k) ? k : JSON.stringify(k)}: ${inline(x)}`).join(', ')} }`;
}

const HELPERS = String.raw`
// ---------------------------------------------------------------- fonctions utilitaires (pures)

const REGION_BY_ID = new Map(REGIONS.map((r) => [r.id, r]));
const CODON_BY_CHAIN = new Map(CODONS.filter((c) => c.chainLabel).map((c) => [c.chainLabel, c]));

/** Nombre de codons (110 sens + 1 stop). */
export const CODON_COUNT = CODONS.length;
/** Nombre d'acides aminés de la préproinsuline. */
export const PREPRO_LENGTH = SEQUENCES.preproinsulin.seq.length;
/** Nombre d'acides aminés de la proinsuline. */
export const PRO_LENGTH = SEQUENCES.proinsulin.seq.length;
/** Décalage entre numérotations : préproinsuline = proinsuline + PRO_OFFSET. */
export const PRO_OFFSET = PREPRO_LENGTH - PRO_LENGTH;

function assertInt(n, min, max, what) {
  if (!Number.isInteger(n) || n < min || n > max) throw new RangeError(what + ' : entier ' + min + '–' + max + ' attendu, reçu ' + n);
}

/** Codon n° index (1–111, le 111e est le stop UAG). */
export function codonAt(index) {
  assertInt(index, 1, CODON_COUNT, 'codonAt');
  return CODONS[index - 1];
}

/** Codon d'un résidu, en numérotation de la préproinsuline (1–110). */
export function codonForResidue(preproPos) {
  assertInt(preproPos, 1, PREPRO_LENGTH, 'codonForResidue');
  return CODONS[preproPos - 1];
}

/** Région d'un résidu (numérotation préproinsuline 1–110). */
export function regionOf(preproPos) {
  return REGION_BY_ID.get(codonForResidue(preproPos).region);
}

/** Région d'un codon (1–111 ; le 111e donne la région 'stop'). */
export function regionOfCodon(index) {
  return REGION_BY_ID.get(codonAt(index).region);
}

/** Région par identifiant ('signal', 'bChain', 'bcJunction', 'cPeptide', 'caJunction', 'aChain', 'stop'). */
export function regionById(id) {
  return REGION_BY_ID.get(id) ?? null;
}

/** Préproinsuline (1–110) → proinsuline (1–86), ou null dans le peptide signal. */
export function preproToPro(preproPos) {
  return codonForResidue(preproPos).proPos;
}

/** Proinsuline (1–86) → préproinsuline (25–110). */
export function proToPrepro(proPos) {
  assertInt(proPos, 1, PRO_LENGTH, 'proToPrepro');
  return proPos + PRO_OFFSET;
}

/**
 * Préproinsuline → position dans la chaîne : { chain: 'S'|'B'|'C'|'A', index, label },
 * ou null pour les paires dibasiques (RR 55–56, KR 88–89), qui n'appartiennent à aucune chaîne.
 * 'S' = peptide signal, 'C' = peptide C (notation de docs/SCIENCE.md §2.5).
 */
export function preproToChain(preproPos) {
  const c = codonForResidue(preproPos);
  return c.chain ? { chain: c.chain, index: c.chainIndex, label: c.chainLabel } : null;
}

/**
 * Position dans la chaîne ('B7', ou ('B', 7)) → préproinsuline.
 * Casse et espaces indifférents ('b7', ' B 7 ') ; les zéros non significatifs sont refusés ('B07').
 */
export function chainToPrepro(chainOrLabel, index) {
  const raw = index === undefined ? String(chainOrLabel) : String(chainOrLabel) + index;
  const label = raw.replace(/\s+/g, '').toUpperCase();
  const c = CODON_BY_CHAIN.get(label);
  if (!c) throw new RangeError('chainToPrepro : position inconnue « ' + label + ' »');
  return c.preproPos;
}

/** Proinsuline → position dans la chaîne (null pour les paires dibasiques). */
export function proToChain(proPos) {
  return preproToChain(proToPrepro(proPos));
}

/** Position dans la chaîne → proinsuline (null pour le peptide signal). */
export function chainToPro(chainOrLabel, index) {
  return preproToPro(chainToPrepro(chainOrLabel, index));
}

/** Segment de l'ARNm mature à la position pos (1–465) : 'utr5', 'cds' ou 'utr3'. */
export function mrnaSegmentAt(pos) {
  assertInt(pos, 1, MRNA.length, 'mrnaSegmentAt');
  if (pos <= MRNA.utr5.end) return 'utr5';
  if (pos <= MRNA.cds.end) return 'cds';
  return 'utr3';
}

/** Codon contenant la position pos de l'ARNm (1–465), ou null dans les UTR. */
export function codonAtMrnaPos(pos) {
  if (mrnaSegmentAt(pos) !== 'cds') return null;
  return CODONS[Math.floor((pos - MRNA.cds.start) / 3)];
}

/** Exon (1–3) d'où provient la position pos de l'ARNm mature. */
export function exonAtMrnaPos(pos) {
  assertInt(pos, 1, MRNA.length, 'exonAtMrnaPos');
  return GENE.segments.find((s) => s.type === 'exon' && pos >= s.mrna.start && pos <= s.mrna.end).number;
}

/** Ponts disulfure qui engagent un résidu (numérotation préproinsuline, entier 1–110 ; sinon RangeError). */
export function disulfidesOf(preproPos) {
  assertInt(preproPos, 1, PREPRO_LENGTH, 'disulfidesOf');
  return DISULFIDES.filter((b) => b.prepro.includes(preproPos));
}
`;

const DATA_DOCS = {
  SOURCE: 'Provenance des données.',
  IDS: 'Identifiants des bases (avec version).',
  CODONS:
    "Les 111 codons du CDS (110 sens + stop UAG), §2.5.\n" +
    "// index 1–111 ; preproPos 1–110 (null pour le stop) ; proPos 1–86 (null : signal, stop) ;\n" +
    "// chain 'S'|'B'|'C'|'A' et chainIndex/chainLabel (null : paires dibasiques, stop) ;\n" +
    "// dnaCodon : brin codant 5'→3' ; rnaCodon : ARNm 5'→3' ; mrnaStart/mrnaEnd : positions dans NM_000207.3 ;\n" +
    "// cdsStart : 1er nt dans le CDS ; exons : exon(s) d'origine ; intronSplit : codon coupé par un intron.",
  SEQUENCES:
    "Séquences complètes. direction '5to3' : gauche = 5' ; '3to5' : gauche = 3' ; 'NtoC' : protéine.\n" +
    "// cdsTemplateDna : brin matrice écrit 5'→3' (complément inverse du brin codant) ;\n" +
    "// cdsTemplateDnaAligned : le même brin écrit 3'→5', base à base sous le brin codant.",
  MRNA: "ARNm mature NM_000207.3 (sans coiffe ni queue poly(A)), positions 1-based incluses.",
  GENE:
    "Gène INS (brin −, GRCh38) : segments de 5' à 3' du gène ; chr.from > chr.to car le gène est sur le brin −.\n" +
    "// Dans l'orientation de la référence, la polymérase avance vers les coordonnées décroissantes ; le brin matrice est le brin + de la référence.\n" +
    "// donor/acceptor : 6 premiers / 6 derniers nt de l'intron sur le brin codant (5'→3') ; donorRna/acceptorRna : idem dans le pré-ARNm.\n" +
    "// tataBox.from/to : positions relatives au nt 1 de l'ARNm (−1 = nt juste en amont).",
  REGIONS: "Régions de la préproinsuline (§2.4), plus le codon stop.",
  CLEAVAGES:
    "Coupures du cas montré (§0.6, §3 étapes 6 et 8, §9 A4) ; 'after' = coupure du côté C-terminal de ce résidu.\n" +
    "// order : ordre de présentation ; 'follows' : la CPE agit après la coupure nommée (le dossier ne fixe pas\n" +
    "// d'ordre strict entre cpeBC et pc13CA ; l'intermédiaire des-31,32 est le principal chez l'humain).",
  ALTERNATIVE_CLEAVAGES: "Modèle des rongeurs (PC2), contesté chez l'humain : « aller plus loin » seulement, jamais dans le cas principal.",
  DISULFIDES: 'Ponts disulfure (§2.4) dans les trois numérotations.',
  STRUCTURE: 'Structure 3D recommandée (§4.1) et identifiants à ne pas utiliser.',
};

export function generate(scienceText) {
  const parsed = parseScience(scienceText);
  validate(parsed);
  const hash = createHash('sha256').update(scienceText).digest('hex');
  const data = build(parsed, hash);
  const parts = [
    '// FICHIER GÉNÉRÉ — NE PAS ÉDITER À LA MAIN.',
    '// Généré par tools/gen-insulin-data.mjs à partir de docs/SCIENCE.md',
    `// (sha256 ${hash}).`,
    `// Source : ${data.SOURCE.mrna} (CDS ${data.SOURCE.cds}), ${data.SOURCE.protein}, UniProt ${data.SOURCE.uniprot}.`,
    '// Régénérer : node tools/gen-insulin-data.mjs',
    '',
    '// Gel profond : les chapitres lisent ces données sans pouvoir les modifier.',
    'function deepFreeze(o) {',
    "  if (o && typeof o === 'object' && !Object.isFrozen(o)) {",
    '    Object.freeze(o);',
    '    for (const v of Object.values(o)) deepFreeze(v);',
    '  }',
    '  return o;',
    '}',
    '',
  ];
  for (const [name, value] of Object.entries(data)) {
    parts.push(`// ${DATA_DOCS[name]}`);
    if (name === 'CODONS') {
      parts.push(`export const CODONS = deepFreeze([\n${value.map((c) => `  ${inline(c)},`).join('\n')}\n]);`, '');
    } else {
      parts.push(`export const ${name} = deepFreeze(${fmt(value, '', 110)});`, '');
    }
  }
  return parts.join('\n') + HELPERS;
}

// ---------------------------------------------------------------- exécution directe

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const out = generate(readFileSync(SCIENCE_PATH, 'utf8'));
  writeFileSync(OUTPUT_PATH, out);
  console.log(`écrit : ${OUTPUT_PATH} (${out.length} octets)`);
}
