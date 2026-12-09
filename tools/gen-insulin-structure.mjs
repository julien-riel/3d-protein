#!/usr/bin/env node
// Génère src/data/insulin-structure.js : trace réduite de l'hexamère d'insuline humaine T6,
// PDB 1MSO, assemblage biologique 1 (docs/SCIENCE.md §4.1).
//
// Usage :
//   curl -o <dossier vide>/1MSO-assembly1.cif https://files.rcsb.org/download/1MSO-assembly1.cif
//   node tools/gen-insulin-structure.mjs <chemin>/1MSO-assembly1.cif
//
// Extrait, pour chacune des 12 chaînes : les carbones α (CA), les soufres des cystéines (SG) ;
// et les ions zinc (positions distinctes seulement). Pour les atomes à positions alternatives,
// on garde l'altloc « A » (ou l'unique position). Le script vérifie, et échoue sinon :
//   - 12 chaînes, 6 de type A et 6 de type B, de séquences identiques aux chaînes A et B de src/data/insulin.js ;
//   - 6 enregistrements de zinc mais 2 positions distinctes (piège signalé par le dossier) ;
//   - les trois ponts disulfure de chaque monomère (A6–A11, A7–B7, A20–B19) à une distance S–S plausible.
// Le fichier téléchargé est une donnée : il n'est jamais exécuté, seulement lu ligne à ligne.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { SEQUENCES, DISULFIDES } from '../src/data/insulin.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const OUTPUT_PATH = resolve(ROOT, 'src/data/insulin-structure.js');

const AA3 = {
  ALA: 'A', ARG: 'R', ASN: 'N', ASP: 'D', CYS: 'C', GLN: 'Q', GLU: 'E', GLY: 'G', HIS: 'H', ILE: 'I',
  LEU: 'L', LYS: 'K', MET: 'M', PHE: 'F', PRO: 'P', SER: 'S', THR: 'T', TRP: 'W', TYR: 'Y', VAL: 'V',
};

/** Distance S–S plausible pour un pont disulfure (Å). */
export const SS_RANGE = [1.95, 2.15];
/** Distance maximale Zn–NE2 (His B10) retenue pour la coordination (Å). */
export const ZN_HIS_MAX = 2.3;

/** Lit la boucle _atom_site d'un fichier mmCIF (sans valeurs entre guillemets dans cette boucle). */
export function parseAtomSite(text) {
  const lines = text.split(/\r?\n/);
  const cols = [];
  let i = 0;
  while (i < lines.length && !lines[i].startsWith('_atom_site.')) i++;
  while (i < lines.length && lines[i].startsWith('_atom_site.')) cols.push(lines[i++].trim().slice('_atom_site.'.length));
  if (!cols.length) throw new Error('boucle _atom_site absente');
  const col = (name) => {
    const k = cols.indexOf(name);
    if (k < 0) throw new Error(`colonne _atom_site.${name} absente`);
    return k;
  };
  const C = {
    group: col('group_PDB'), type: col('type_symbol'), atom: col('label_atom_id'), alt: col('label_alt_id'),
    comp: col('label_comp_id'), asym: col('label_asym_id'), entity: col('label_entity_id'), seq: col('label_seq_id'),
    x: col('Cartn_x'), y: col('Cartn_y'), z: col('Cartn_z'), occ: col('occupancy'),
    authSeq: col('auth_seq_id'), authAsym: col('auth_asym_id'),
  };
  const atoms = [];
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l.startsWith('ATOM') && !l.startsWith('HETATM')) {
      if (l.startsWith('#') || l.startsWith('loop_') || l.startsWith('_')) break;
      continue;
    }
    const f = l.trim().split(/\s+/);
    if (f.length !== cols.length) throw new Error(`ligne _atom_site inattendue : ${l}`);
    atoms.push({
      group: f[C.group], type: f[C.type], atom: f[C.atom], alt: f[C.alt], comp: f[C.comp], asym: f[C.asym],
      entity: f[C.entity], seq: f[C.seq] === '.' ? null : Number(f[C.seq]),
      x: Number(f[C.x]), y: Number(f[C.y]), z: Number(f[C.z]), occ: Number(f[C.occ]),
      authSeq: f[C.authSeq], authAsym: f[C.authAsym],
    });
  }
  return atoms;
}

const keepAlt = (a) => a.alt === '.' || a.alt === 'A';
const r3 = (v) => Math.round(v * 1000) / 1000;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** Extrait la trace réduite et vérifie sa cohérence. Renvoie l'objet à écrire. */
export function extract(text) {
  const atoms = parseAtomSite(text);
  const title = /_struct\.title\s+"([^"]+)"/.exec(text)?.[1] ?? null;

  // Chaînes polypeptidiques : identifiées par label_asym_id (A, C, A-2… pour la chaîne A ; B, D… pour la B)
  const chains = new Map();
  for (const a of atoms) {
    if (a.group !== 'ATOM' || !keepAlt(a)) continue;
    if (!chains.has(a.asym)) chains.set(a.asym, { id: a.asym, authId: a.authAsym, entityId: a.entity, residues: new Map() });
    const ch = chains.get(a.asym);
    if (!ch.residues.has(a.seq)) ch.residues.set(a.seq, { n: a.seq, authN: a.authSeq, comp: a.comp, ca: null, sg: null, ne2: null });
    const r = ch.residues.get(a.seq);
    if (a.atom === 'CA') r.ca = [r3(a.x), r3(a.y), r3(a.z)];
    if (a.atom === 'SG' && a.comp === 'CYS') r.sg = [r3(a.x), r3(a.y), r3(a.z)];
    if (a.atom === 'NE2' && a.comp === 'HIS') r.ne2 = [r3(a.x), r3(a.y), r3(a.z)];
  }

  const seqA = SEQUENCES.aChain.seq;
  const seqB = SEQUENCES.bChain.seq;
  const out = [];
  for (const ch of chains.values()) {
    const res = [...ch.residues.values()].sort((p, q) => p.n - q.n);
    const sequence = res.map((r) => AA3[r.comp] ?? 'X').join('');
    let type;
    if (sequence === seqA) type = 'A';
    else if (sequence === seqB) type = 'B';
    else throw new Error(`chaîne ${ch.id} : séquence ${sequence} différente des chaînes A et B de src/data/insulin.js`);
    res.forEach((r, k) => {
      if (r.n !== k + 1) throw new Error(`chaîne ${ch.id} : numérotation discontinue en ${r.n}`);
      if (String(r.n) !== r.authN) throw new Error(`chaîne ${ch.id} : numéro auteur ${r.authN} ≠ ${r.n}`);
      if (!r.ca) throw new Error(`chaîne ${ch.id} : CA manquant au résidu ${r.n}`);
      if (r.comp === 'CYS' && !r.sg) throw new Error(`chaîne ${ch.id} : SG manquant à la Cys ${r.n}`);
    });
    const sg = {};
    for (const r of res) if (r.sg) sg[r.n] = r.sg;
    const his = {};
    for (const r of res) if (r.ne2) his[r.n] = r.ne2;
    out.push({ id: ch.id, authId: ch.authId, type, sequence, ca: res.flatMap((r) => r.ca), sg, his });
  }
  const nA = out.filter((c) => c.type === 'A').length;
  const nB = out.filter((c) => c.type === 'B').length;
  if (out.length !== 12 || nA !== 6 || nB !== 6) throw new Error(`attendu 12 chaînes (6 A + 6 B), trouvé ${nA} A + ${nB} B`);

  // Zinc : enregistrements et positions distinctes (tolérance 0,01 Å)
  const zn = atoms.filter((a) => a.group === 'HETATM' && a.type === 'ZN');
  const distinct = [];
  for (const a of zn) {
    const p = [r3(a.x), r3(a.y), r3(a.z)];
    if (!distinct.some((q) => dist(p, q) < 0.01)) distinct.push(p);
  }
  if (zn.length !== 6 || distinct.length !== 2) throw new Error(`zinc : ${zn.length} enregistrements, ${distinct.length} positions distinctes (attendu 6 et 2)`);
  distinct.sort((p, q) => q[2] - p[2]);

  // Coordination du zinc : chaque Zn doit avoir exactement trois NE2 d'His B10 à moins de ZN_HIS_MAX Å
  const zincHis = distinct.map((z) => {
    const near = [];
    for (const c of out.filter((ch) => ch.type === 'B')) {
      const ne2 = c.his[10];
      if (ne2 && dist(z, ne2) < ZN_HIS_MAX) near.push({ chain: c.id, residue: 10, distance: Math.round(dist(z, ne2) * 1000) / 1000 });
    }
    if (near.length !== 3) throw new Error(`zinc ${z} : ${near.length} His B10 coordinantes (attendu 3)`);
    return near;
  });

  // Monomères : chaque chaîne A est associée à la chaîne B dont le SG de B7 est le plus proche de A7
  const byId = new Map(out.map((c) => [c.id, c]));
  const bridgeIdx = (label) => Number(label.slice(1));
  const b7a7 = DISULFIDES.find((d) => d.chain.includes('B7') && d.chain.includes('A7'));
  const monomers = [];
  const usedB = new Set();
  for (const a of out.filter((c) => c.type === 'A')) {
    const sA = a.sg[bridgeIdx('A7')];
    let best = null, bestD = Infinity;
    for (const b of out.filter((c) => c.type === 'B' && !usedB.has(c.id))) {
      const d = dist(sA, b.sg[bridgeIdx('B7')]);
      if (d < bestD) { bestD = d; best = b; }
    }
    usedB.add(best.id);
    monomers.push({ a: a.id, b: best.id });
  }
  if (!b7a7) throw new Error('pont B7–A7 absent de src/data/insulin.js');

  // Ponts : distances S–S de chaque monomère, à partir des positions données par src/data/insulin.js
  const bridges = [];
  for (const m of monomers) {
    for (const d of DISULFIDES) {
      const [l1, l2] = d.chain;
      const c1 = byId.get(l1[0] === 'A' ? m.a : m.b), c2 = byId.get(l2[0] === 'A' ? m.a : m.b);
      const s1 = c1.sg[bridgeIdx(l1)], s2 = c2.sg[bridgeIdx(l2)];
      if (!s1 || !s2) throw new Error(`pont ${d.id} : SG manquant`);
      const len = dist(s1, s2);
      if (len < SS_RANGE[0] || len > SS_RANGE[1]) throw new Error(`pont ${d.id} (${m.a}/${m.b}) : S–S = ${len.toFixed(3)} Å, hors de ${SS_RANGE.join('–')} Å`);
      bridges.push({ id: d.id, a: m.a, b: m.b, length: Math.round(len * 1000) / 1000 });
    }
  }
  return { title, chains: out, monomers, zinc: distinct, zincRecords: zn.length, bridges, zincHis };
}

function render(data, sha256) {
  const chains = data.chains.map((c) => `  { id: ${JSON.stringify(c.id)}, authId: ${JSON.stringify(c.authId)}, type: ${JSON.stringify(c.type)}, sequence: ${JSON.stringify(c.sequence)},
    ca: [${c.ca.join(', ')}],
    sg: ${JSON.stringify(c.sg)},
    his: ${JSON.stringify(c.his)} },`).join('\n');
  const ss = data.bridges.map((b) => b.length);
  return `// FICHIER GÉNÉRÉ — NE PAS ÉDITER À LA MAIN.
// Généré par tools/gen-insulin-structure.mjs à partir de 1MSO-assembly1.cif (sha256 ${sha256}).
// Régénérer : télécharger https://files.rcsb.org/download/1MSO-assembly1.cif dans un dossier vide,
// puis : node tools/gen-insulin-structure.mjs <chemin>/1MSO-assembly1.cif
//
// Source : RCSB PDB 1MSO, assemblage biologique 1 (« ${data.title} » ;
//   Smith, Pangborn & Blessing, Acta Crystallogr. D 59:474-482, 2003). Insuline humaine T6
//   (peptides de synthèse de séquence humaine), rayons X, 1,0 Å. docs/SCIENCE.md §4.1.
// Licence : fichiers de l'archive PDB dans le domaine public (CC0 1.0) ; attribution encouragée.
//
// Mises en garde du dossier (docs/SCIENCE.md §4.1), vérifiées par le générateur :
//   - c'est l'ASSEMBLAGE biologique (12 chaînes = 6 monomères A + B), pas l'unité asymétrique (4 chaînes) ;
//   - le fichier contient ${data.zincRecords} enregistrements de zinc mais seulement ${data.zinc.length} positions distinctes
//     (chaque Zn, sur l'axe d'ordre 3, est recopié 3 fois) : seules les ${data.zinc.length} positions distinctes sont gardées ;
//   - 1MSO est un hexamère T6 : ne pas le remplacer par 1ZNJ / 1EV6 (R6, phénol) ni par 4INS (porc).
//
// Contenu (trace réduite, coordonnées en ångströms, repère du fichier ; l'axe d'ordre 3 est l'axe z) :
//   chains[]  : id (label_asym_id), authId, type 'A' | 'B', sequence (code 1 lettre, vérifiée contre
//               src/data/insulin.js), ca : x, y, z des carbones α du résidu 1 au dernier (altloc A),
//               sg : { n° de résidu : [x, y, z] } soufres des cystéines ;
//               his : { n° de résidu : [x, y, z] } azotes NE2 des histidines (B5, B10) ;
//   monomers[]: paires { a, b } de chaînes formant une molécule d'insuline (appariées par le pont A7–B7) ;
//   zinc      : positions distinctes des ions Zn²⁺ ;
//   zincHis[] : pour chaque Zn, les trois His B10 qui le coordonnent (chaîne, distance Zn–NE2 en Å) ;
//   bridges[] : distances S–S mesurées (Å), de ${Math.min(...ss).toFixed(3)} à ${Math.max(...ss).toFixed(3)} Å.

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

export const INSULIN_STRUCTURE = deepFreeze({
  source: { pdb: '1MSO', assembly: 1, file: '1MSO-assembly1.cif', sha256: '${sha256}', license: 'CC0-1.0', conformation: 'T6', resolutionAngstrom: 1.0 },
  units: 'angstrom',
  zincRecordsInFile: ${data.zincRecords},
  chains: [
${chains}
  ],
  monomers: ${JSON.stringify(data.monomers)},
  zinc: ${JSON.stringify(data.zinc)},
  zincHis: ${JSON.stringify(data.zincHis)},
  bridges: [
${data.bridges.map((b) => `    ${JSON.stringify(b)},`).join('\n')}
  ],
});

export default INSULIN_STRUCTURE;
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const input = process.argv[2];
  if (!input) {
    console.error('usage : node tools/gen-insulin-structure.mjs <chemin>/1MSO-assembly1.cif');
    process.exit(1);
  }
  const text = readFileSync(input, 'utf8');
  const sha = createHash('sha256').update(text).digest('hex');
  const data = extract(text);
  writeFileSync(OUTPUT_PATH, render(data, sha));
  const ss = data.bridges.map((b) => b.length);
  console.log(`écrit ${OUTPUT_PATH}`);
  console.log(`${data.chains.length} chaînes, ${data.monomers.length} monomères, zinc : ${data.zincRecords} enregistrements → ${data.zinc.length} positions`);
  console.log(`S–S : ${Math.min(...ss).toFixed(3)} – ${Math.max(...ss).toFixed(3)} Å`);
}
