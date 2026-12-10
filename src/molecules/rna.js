/**
 * ARN simple brin (pré-ARNm, ARNm) le long d'un chemin déformable, avec épissage en lasso.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createRna(style, {
 *     sequence,              // ARN 5′→3′ (A, C, G, U ; N = nucléotide dont la séquence n'est pas dans
 *                            // src/data/, ex. intérieur d'un intron : perle neutre) — jamais de T
 *     segments = [],         // [{ id, type, from, to }] positions 1-based incluses ; type : 'utr5' | 'cds' |
 *                            // 'utr3' | 'exon' | 'intron' ; un nucléotide prend le type du DERNIER segment qui le couvre
 *     cap = false,           // coiffe 5′ (perle dorée plus grosse, DIRECTION-ARTISTIQUE §2.2)
 *     polyA = 0,             // nombre maximal de A de la queue poly(A) dessinés (raccourcie : SCALE_CHEATS)
 *     path, up = [0, 1, 0],  // chemin (Path | Curve | points) ; s = 0 à l'extrémité 5′ ; `up` : côté des bases
 *     spacing = NT_SPACING,  // pas d'un nucléotide (unités)
 *     pickKey = 'molecules.items.mrna', seed,
 *     backboneRole = 'mrna', neutralRole = 'intron',  // rôles du squelette (hors introns) et des perles N
 *   }) → {
 *     group, update(state), pickables, pickKey, pickKeyFor(instanceId), dispose(),
 *     nucleotidePosition(i, state, out), codonCenter(i, state, out), anchors(state) → { fivePrime, threePrime, cap },
 *     segmentRange(id, state) → { start, end } (Vector3), branchPoint(segmentId) → indice 0-based,
 *     bonds(state) → [[i, j, kind]] liaisons du squelette, length (nt), spacing
 *   }
 *
 *   state = {
 *     time, motion,                // agitation (§5.1)
 *     visible = length,            // nucléotides visibles depuis 5′ (croissance ; le dernier apparaît en douceur)
 *     anchor = 'fivePrime',        // 'threePrime' : le dernier nucléotide visible est en s = 0 et le brin s'étend
 *                                  // le long du chemin vers son extrémité 5′ (sortie de la polymérase)
 *     shift = 0,                   // glissement le long du chemin, en nucléotides (avancée d'un codon : 3)
 *     path,                        // remplace le chemin pour cette image (déformation)
 *     cap = 1, polyA = 0,          // apparition de la coiffe (0..1) ; nombre de A de la queue. La queue n'apparaît
 *                                  // que sur un transcrit complet (visible = length) : elle suit le clivage en 3′.
 *     highlight: { start, length = 3, amount = 1 },   // mise en évidence d'un codon (indices 0-based)
 *     dim: ['utr5', 'utr3'],       // types de segments désaturés (emphasis 'known') et perles × 0,8
 *     blend = 0,                   // 0..1 : perles des bases fondues vers la couleur du squelette, et plus petites
 *                                  // (ARN replié en mRNP : on lit le fil, plus les bases)
 *     branchGlow = 0,              // 0..1 : point de branchement mis en valeur (perle plus grosse et plus claire)
 *     splice: [{ segment, branch, ligate, gone }],    // épissage d'un intron (docs/SCIENCE.md §3, étape 2) :
 *        branch 0 → 0,5 : le splicéosome rapproche le point de branchement (un A) du site 5′ ;
 *               à 0,5 : 1re transestérification — le 2′-OH du A attaque le site 5′ : l'exon 5′ est libéré,
 *               le G du GU se lie au A (liaison 2′-5′), le lasso reste attaché à l'exon 3′ ;
 *        ligate 0 → 0,5 : le 3′-OH de l'exon 5′ s'approche du site 3′ ;
 *               à 0,5 : 2e transestérification — les exons sont ligués, le lasso est libéré ; puis il s'écarte ;
 *        gone 0..1 : débranchement et dégradation du lasso (disparition).
 *        Anciens noms acceptés : loop = branch, excise = ligate.
 *     wiggle = 0.03,               // amplitude d'ondulation (unités) ; still: [from, to] tronçon immobile (ribosome)
 *   }
 *
 *   spliceShortening(segments, splice) → nt  recul de l'extrémité 3′ dû à l'épissage (pur ; ancre 3′ fixe : shift − valeur)
 *   rnaBonds(n, total, segments, splice) → [[i, j, kind]]  topologie pure du squelette (testée) :
 *     kind 'chain' (3′-5′), 'branch' (2′-5′ du lasso), 'ligation' (jonction exon-exon).
 *
 * Données : preMrnaModel() et matureMrnaModel() construisent séquence et segments depuis src/data/insulin.js.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { boundSplice } from './phases.js';
import { MRNA, SEQUENCES, GENE, mrnaSegmentAt } from '../data/insulin.js';
import { NT_SPACING, PURINE_RADIUS_NM, PYRIMIDINE_RATIO, nm } from './scale.js';
import { BASE_ROLE, roleMesh, roleInstanced, instanceColor, DENSE } from './roles.js';
import { Path, straightPath, frameAt, newFrame, setInstance, hideInstance, disposeObject, bodyDrift, smooth01, clamp01, sharedGeometry, nucleotideGeometry, TubeStrip } from './util.js';
import { blobGeometry } from '../style/shapes.js';
import { noise1 } from '../core/rng.js';

const PURINES = new Set(['A', 'G']);
const RNA_N_RE = /^[ACGUN]*$/;
const CHEM = 0.5; // instant de la réaction chimique dans branch et ligate

/** ARNm mature NM_000207.3 : 5′UTR, CDS, 3′UTR (positions 1-based). */
export function matureMrnaModel() {
  return {
    sequence: SEQUENCES.mrna.seq,
    segments: [
      { id: 'utr5', type: 'utr5', from: MRNA.utr5.start, to: MRNA.utr5.end },
      { id: 'cds', type: 'cds', from: MRNA.cds.start, to: MRNA.cds.end },
      { id: 'utr3', type: 'utr3', from: MRNA.utr3.start, to: MRNA.utr3.end },
    ],
    // position dans l'ARNm du 1er nucléotide du CDS (0-based dans `sequence`)
    cdsStartIndex: MRNA.cds.start - 1,
  };
}

/**
 * Pré-ARNm du gène INS : exons réels, introns raccourcis (intronScale) dont seules les extrémités
 * (6 nt donneur / accepteur, src/data/insulin.js) sont connues ; l'intérieur est marqué N (perle neutre).
 * @returns {{ sequence, segments, mrnaPos: (number|null)[] }}
 */
/**
 * Transcrit naissant de la Pol II : les n premiers nt du transcrit primaire (gène INS, introns à leur vraie
 * longueur, intérieur inconnu en N), jamais l'ARNm mature. → { sequence, segments } (segments rognés à n)
 */
export function nascentTranscript(n) {
  const pre = preMrnaModel({ intronScale: 1 });
  return {
    sequence: pre.sequence.slice(0, n),
    segments: pre.segments.filter((g) => g.from <= n).map((g) => ({ ...g, to: Math.min(g.to, n) })),
  };
}

export function preMrnaModel({ intronScale = 0.12 } = {}) {
  const mrna = SEQUENCES.mrna.seq;
  let seq = '';
  const segments = [];
  const mrnaPos = [];
  for (const s of GENE.segments) {
    const from = seq.length + 1;
    if (s.type === 'exon') {
      seq += mrna.slice(s.mrna.start - 1, s.mrna.end);
      for (let p = s.mrna.start; p <= s.mrna.end; p++) mrnaPos.push(p);
      segments.push({ id: `exon${s.number}`, type: 'exon', from, to: seq.length });
    } else {
      // assez de place pour un point de branchement ≥ BRANCH_MIN nt avant le AG, dans la zone intérieure (N)
      const shown = Math.max(s.donorRna.length + BRANCH_MIN + 10, Math.round(s.length * intronScale));
      const inner = shown - s.donorRna.length - s.acceptorRna.length;
      const body = 'N'.repeat(inner).split('');
      // le A de branchement (position stylisée) remplace un N, jamais un nucléotide réel
      const br = branchIndex(0, shown - 1) - s.donorRna.length;
      body[br] = 'A';
      // début lu de l'intron (headRna, après le site donneur) : bases réelles, puis au moins un N avant le A
      // stylisé (la base réelle qui suit n'est pas un A)
      const head = s.headRna ?? '';
      for (let k = 0; k < br - 1 && s.donorRna.length + k < head.length; k++) body[k] = head[s.donorRna.length + k];
      seq += s.donorRna + body.join('') + s.acceptorRna;
      for (let k = 0; k < shown; k++) mrnaPos.push(null);
      segments.push({ id: `intron${s.number}`, type: 'intron', from, to: seq.length, realLength: s.length });
    }
  }
  // sous-régions de l'ARNm (UTR / CDS) dans les exons
  const overlay = [];
  let cur = null;
  mrnaPos.forEach((p, i) => {
    const type = p === null ? null : mrnaSegmentAt(p);
    if (type !== (cur?.type ?? null) || (p === null) !== (cur === null)) {
      if (cur) overlay.push(cur);
      cur = type ? { id: `${type}@${i + 1}`, type, from: i + 1, to: i + 1 } : null;
    } else if (cur) cur.to = i + 1;
  });
  if (cur) overlay.push(cur);
  return { sequence: seq, segments: [...segments.filter((s) => s.type === 'exon'), ...overlay, ...segments.filter((s) => s.type === 'intron')], mrnaPos };
}

/** Distance (nt) entre le point de branchement et la fin de l'intron : 21 à 34 nt dans 83 % des cas (PMID 18285363). */
export const BRANCH_MIN = 24;
/**
 * Point de branchement d'un intron (indices 0-based a..b) : un A à BRANCH_MIN nt avant l'extrémité 3′, toujours dans la zone intérieure (N), jamais sur le donneur ni
 * sur l'accepteur réels (SCALE_CHEATS lariatBranchPoint).
 */
export const branchIndex = (a, b) => b - Math.min(BRANCH_MIN, b - a - 8);

function spliceParams(splice, segById) {
  return (splice ?? []).map((sp) => {
    const s = segById.get(sp.segment);
    if (!s) return null;
    const a = s.from - 1, b = s.to - 1;
    // ordre biologique imposé (phases.js) : ligature après le branchement, départ du lasso après la ligature
    return { a, b, bp: branchIndex(a, b), ...boundSplice(sp) };
  }).filter(Boolean).sort((x, y) => x.a - y.a);
}

/**
 * Forme d'un épissage en cours : approche en deux temps, les exons se rapprochent et l'intron se bombe en arc
 * (gc) ; puis l'arc se referme en lasso autour du point de branchement (g).
 */
function spliceShape(sp) {
  sp.gc = smooth01(sp.branch / (CHEM * 0.5));
  sp.g = smooth01((sp.branch - CHEM * 0.5) / (CHEM * 0.5));
  sp.close = smooth01(sp.ligate / CHEM);              // le 3′-OH de l'exon 5′ s'approche du site 3′
  sp.gap = 1.8 - 0.8 * sp.close;                     // écart exon 5′ / exon 3′ (en pas) : entaille visible
  sp.L = sp.b - sp.a + 1;
  return sp;
}

/**
 * Raccourcissement (en nucléotides) de l'abscisse de l'extrémité 3′ dû aux épissages en cours (fonction pure) :
 * le soustraire de `shift` (ancre 'threePrime') garde l'extrémité 3′ immobile pendant que les exons se
 * rapprochent (épissage pendant que l'ARN est encore tenu par la Pol II). Vaut la longueur dessinée des introns
 * une fois les exons ligués.
 */
export function spliceShortening(segments, splice) {
  const segById = new Map(segments.map((s) => [s.id, s]));
  let k = 0;
  for (const sp of spliceParams(splice, segById)) {
    spliceShape(sp);
    k += (sp.L + 1 - sp.gap) * sp.gc;
  }
  return k;
}

/**
 * Liaisons du squelette pour un état d'épissage (fonction pure, sans géométrie).
 * @returns {Array<[number, number, 'chain' | 'branch' | 'ligation']>}
 */
export function rnaBonds(n, total, segments, splice) {
  const segById = new Map(segments.map((s) => [s.id, s]));
  const sps = spliceParams(splice, segById);
  const cut = new Set();
  const extra = [];
  for (const sp of sps) {
    if (sp.branch >= CHEM) { cut.add(sp.a - 1); extra.push([sp.a, sp.bp, 'branch']); }
    if (sp.ligate >= CHEM && sp.branch >= CHEM) { cut.add(sp.b); extra.push([sp.a - 1, sp.b + 1, 'ligation']); }
  }
  const out = [];
  for (let i = 0; i + 1 < total; i++) if (!cut.has(i)) out.push([i, i + 1, 'chain']);
  return [...out, ...extra];
}

export function createRna(style, {
  sequence, segments = [], cap = false, polyA = 0, path, up = [0, 1, 0], spacing = NT_SPACING,
  pickKey = 'molecules.items.mrna', seed = 11, backboneRole = 'mrna', neutralRole = 'intron',
} = {}) {
  if (typeof sequence !== 'string' || !RNA_N_RE.test(sequence)) throw new Error('createRna : ARN (A, C, G, U, N) attendu — jamais de T');
  const n = sequence.length;
  const total = n + polyA;
  const seq = sequence + 'A'.repeat(polyA);
  const P0 = path ? new Path(path) : straightPath([-(n - 1) * spacing / 2, 0, 0], [1, 0, 0], (n - 1) * spacing);
  const upV = new THREE.Vector3(...up);

  // Type de chaque nucléotide
  const type = new Array(total).fill('rna');
  const segById = new Map();
  for (const s of segments) {
    segById.set(s.id, s);
    for (let i = s.from - 1; i <= s.to - 1 && i < n; i++) type[i] = s.type;
  }
  for (let i = n; i < total; i++) type[i] = 'polyA';
  const introns = segments.filter((s) => s.type === 'intron').sort((x, y) => x.from - y.from);
  const branchAt = new Map(introns.map((s) => [branchIndex(s.from - 1, s.to - 1), s.id]));

  const group = new THREE.Group();
  group.name = 'rna';
  const body = new THREE.Group();
  group.add(body);

  // Squelette : un tube continu par tronçon (exons, introns) ; liaisons entre tronçons en capsules.
  const pieces = [];
  {
    let start = 0;
    const cuts = [];
    for (const s of introns) cuts.push(s.from - 1, s.to);
    for (const c of [...cuts, total]) {
      if (c > start) pieces.push({ from: start, to: c - 1, intron: type[start] === 'intron' });
      start = c;
    }
  }
  const R = nm(PURINE_RADIUS_NM) * 0.95;
  const tubeR = R * 0.62;
  for (const pc of pieces) {
    pc.tube = new TubeStrip(pc.to - pc.from + 1, { radial: 8, sub: 3, bump: 0.16, seed: seed + pc.from });
    pc.mesh = roleMesh(style, pc.tube.geometry, pc.intron ? 'intron' : backboneRole);
    pc.mesh.frustumCulled = false;
    pc.mesh.name = pc.intron ? 'rna:intron' : 'rna:backbone';
    pc.pts = [];
    // visibilité portée par un groupe : l'application règle celle des maillages (fondus de raccord)
    pc.holder = new THREE.Group();
    pc.holder.add(pc.mesh);
    body.add(pc.holder);
  }
  const linkGeo = sharedGeometry('rna:link', () => new THREE.CylinderGeometry(1, 1, 1, 8, 1, true));
  const nLinks = Math.max(1, pieces.length + introns.length * 2);
  const links = roleInstanced(style, linkGeo, backboneRole, nLinks);
  const intronLinks = roleInstanced(style, linkGeo, 'intron', nLinks);
  links.name = 'rna:links';
  intronLinks.name = 'rna:intronLinks';
  body.add(links, intronLinks);

  // Bases : perles bosselées, purines grandes, pyrimidines ≈ 0,7 (§2.2) ; N : perle neutre de l'intron
  const baseGeo = nucleotideGeometry();
  const bases = style.instanced(baseGeo, 'baseA', total, { instanceColors: true, ...DENSE });
  const neutral = roleInstanced(style, baseGeo, neutralRole, total, DENSE);
  bases.name = 'rna:bases';
  neutral.name = 'rna:intronBeads';
  const baseColor = [], dimColor = [], baseKey = [];
  const backboneColor = instanceColor(style, 'mrna');
  for (let i = 0; i < total; i++) {
    let b = seq[i];
    if (branchAt.has(i)) b = 'A'; // le point de branchement est une adénosine (sa position est stylisée)
    if (b === 'N') { baseColor.push(null); dimColor.push(null); baseKey.push('molecules.items.intron'); continue; }
    baseColor.push(instanceColor(style, BASE_ROLE[b]));
    dimColor.push(instanceColor(style, BASE_ROLE[b], { emphasis: 'known' }));
    baseKey.push(branchAt.has(i) ? 'molecules.items.branchPoint' : type[i] === 'polyA' ? 'molecules.items.polyA' : `molecules.items.rnaBase${b}`);
  }
  body.add(bases, neutral);

  let capMesh = null, capHolder = null;
  if (cap) {
    const capGeo = sharedGeometry('rna:cap', () => blobGeometry({ detail: 4, seed: 17, radii: [1, 0.9, 0.95], lobes: [{ dir: [0, 1, 0], amp: 0.25, width: 0.2 }], bumps: [{ freq: 2.5, amp: 0.1 }, { freq: 6, amp: 0.05, billow: true }] }));
    capMesh = roleMesh(style, capGeo, 'cap');
    capMesh.name = 'rna:cap';
    capHolder = new THREE.Group(); // visibilité portée par un groupe (voir les tronçons)
    capHolder.add(capMesh);
    body.add(capHolder);
  }

  const tmpCol = new THREE.Color();
  const fr = newFrame();
  const pos = Array.from({ length: total }, () => new THREE.Vector3());
  const nrm = Array.from({ length: total }, () => new THREE.Vector3());
  const visibleScale = new Float32Array(total);
  const d = new THREE.Vector3(), c = new THREE.Vector3(), sc = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const tgt = new THREE.Vector3(), J = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), along = new THREE.Vector3();
  let cur = {};

  /** Calcule positions et normales de tous les nucléotides pour l'état donné (fonction pure). */
  // mémoire d'une image : même objet d'état, champs inchangés → même résultat (update() l'invalide) ; un champ
  // réassigné en place (state.path = …) invalide aussi la mémoire (copie superficielle comparée champ à champ)
  let laidFor = null, laidRes = null;
  const laidKeys = new Map();
  const sameAsLaid = (state) => {
    if (state !== laidFor) return false;
    let k = 0;
    for (const key in state) { if (!laidKeys.has(key) || laidKeys.get(key) !== state[key]) return false; k++; }
    return k === laidKeys.size;
  };
  function layout(state) {
    if (sameAsLaid(state)) return laidRes;
    const P = state.path ? new Path(state.path) : P0;
    const visible = Math.min(n, state.visible ?? n);
    const complete = visible >= n;
    const tail = complete ? Math.min(polyA, Math.max(0, state.polyA ?? 0)) : 0;
    const last = complete ? n - 1 + tail : visible - 1;
    const shift = state.shift ?? 0;
    const anchor3 = state.anchor === 'threePrime';
    const amp = (state.wiggle ?? 0.03) * (state.motion ?? 1);
    const time = state.time ?? 0;
    const still = state.still;
    const sps = spliceParams(state.splice, segById);
    for (const sp of sps) spliceShape(sp);
    // abscisse « linéaire » (en nucléotides) : l'intron replié sort de l'axe, les exons se rapprochent
    const kOf = (i) => {
      let k = i;
      for (const sp of sps) {
        if (i > sp.b) k -= (sp.L + 1 - sp.gap) * sp.gc;
        else if (i >= sp.a) k -= (i - sp.a + 1) * sp.gc * (1 - sp.gap / (sp.L + 1)); // relatif : plusieurs introns
      }
      return k;
    };
    const sOf = (i) => (anchor3 ? last - kOf(i) + shift : kOf(i) - shift) * spacing;
    for (let i = 0; i < total; i++) {
      const s = sOf(i);
      frameAt(P, s, upV, fr);
      pos[i].copy(fr.p);
      nrm[i].copy(fr.n);
      // ondulation douce, nulle sur le tronçon immobile
      let w = amp;
      if (still) w *= smooth01((still[0] - i) / 6) + smooth01((i - still[1]) / 6);
      if (w > 0) {
        const u = s * 0.35 + time * 0.12;
        pos[i].addScaledVector(fr.n, w * noise1(u, seed)).addScaledVector(fr.b, w * noise1(u + 41.3, seed ^ 0x5bd1));
      }
      visibleScale[i] = i < n ? clamp01(visible - i) : clamp01(tail - (i - n));
    }
    // Lasso : anneau a..bp (liaison 2′-5′ entre le G du GU et le A de branchement), queue bp..b vers le site 3′
    for (const sp of sps) {
      if (sp.gc <= 0 && sp.ligate <= 0) continue;
      const { a, b, bp } = sp;
      const e5 = pos[a - 1] ?? pos[a], e3 = pos[b + 1] ?? pos[b];
      J.addVectors(e5, e3).multiplyScalar(0.5);
      frameAt(P, (sOf(a - 1) + sOf(b + 1)) / 2, upV, fr);
      out.copy(fr.n).negate();            // côté opposé aux bases
      along.copy(fr.t);
      side.copy(fr.b);
      // arc de cercle de e5 à e3, de longueur (L + 1) pas, bombé vers `out` : l'intron garde son pas
      {
        const chord = e3.distanceTo(e5);
        const A = (sp.L + 1) * spacing;
        if (chord > 1e-6 && A / chord > 1.0005) {
          let lo = 1e-4, hi = Math.PI - 1e-4; // θ / sin θ = A / chord (demi-angle au centre)
          for (let it = 0; it < 40; it++) { const th = (lo + hi) / 2; if (th / Math.sin(th) < A / chord) lo = th; else hi = th; }
          const th = (lo + hi) / 2, R = chord / (2 * Math.sin(th));
          const ax = d.subVectors(e3, e5).normalize();
          const ou = c.copy(out).addScaledVector(ax, -out.dot(ax)).normalize();
          const ctrA = tgt.copy(J).addScaledVector(ou, -R * Math.cos(th));
          for (let i = a; i <= b; i++) {
            const phi = -th + (2 * th * (i - a + 1)) / (sp.L + 1);
            pos[i].copy(ctrA).addScaledVector(ax, R * Math.sin(phi)).addScaledVector(ou, R * Math.cos(phi));
          }
        }
      }
      const m = bp - a + 1;
      const r = (m * spacing) / (2 * Math.PI) * 0.92;
      const release = smooth01((sp.ligate - CHEM) / (1 - CHEM)) * 1.4 + sp.gone * 2.5;
      const Q = c.copy(J).addScaledVector(out, spacing * 1.1 + release * r).addScaledVector(side, release * r * 0.4);
      const ctr = Q.clone().addScaledVector(out, r);
      for (let k = 0; k < m; k++) {
        const i = a + k;
        const th = (2 * Math.PI * (k + 0.5)) / m;
        const wob = 1 + 0.14 * noise1(th * 1.3 + time * 0.05, seed + a) ;
        tgt.copy(ctr).addScaledVector(out, -Math.cos(th) * r * wob).addScaledVector(along, Math.sin(th) * r * wob)
          .addScaledVector(side, r * 0.22 * noise1(th * 2.1 + 7, seed ^ a));
        pos[i].lerp(tgt, sp.g);
      }
      // queue du lasso : arc du A de branchement vers le site 3′ (encore lié à l'exon 3′ jusqu'à la ligature)
      const tailN = b - bp;
      const tr = Math.max(spacing, (tailN * spacing) / Math.PI);
      const attached = sp.ligate < CHEM;
      for (let k = 1; k <= tailN; k++) {
        const i = bp + k;
        const u = k / (tailN + 1);
        const end = attached ? e3 : c.clone().addScaledVector(along, spacing * 2).addScaledVector(out, -spacing * 0.2);
        tgt.copy(Q).lerp(end, u).addScaledVector(side, Math.sin(Math.PI * u) * tr * 0.9)
          .addScaledVector(out, Math.sin(Math.PI * u) * tr * 0.25 + 0.2 * spacing * noise1(u * 5, seed + b));
        pos[i].lerp(tgt, sp.g);
      }
      const fade = 1 - sp.gone;
      for (let i = a; i <= b; i++) visibleScale[i] *= fade;
    }
    laidFor = state;
    laidKeys.clear();
    for (const key in state) laidKeys.set(key, state[key]);
    laidRes = { visible, last, sps };
    return laidRes;
  }

  const bondsOf = (state) => rnaBonds(n, total, segments, state.splice);

  function writeLink(mesh, idx, p1, p2, rad) {
    d.subVectors(p2, p1);
    const len = d.length();
    if (len < 1e-6 || rad <= 0) { hideInstance(mesh, idx); return; }
    q.setFromUnitVectors(Y, d.multiplyScalar(1 / len));
    c.addVectors(p1, p2).multiplyScalar(0.5);
    setInstance(mesh, idx, c, q, sc.set(rad, len, rad)); // cylindre ouvert : les bouts arrondis des tubes le ferment
  }

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift, 0.012);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    laidFor = null;
    layout(state);
    const hl = state.highlight;
    const hlA = hl ? clamp01(hl.amount ?? 1) : 0;
    const dim = new Set(state.dim ?? []);
    const blend = clamp01(state.blend ?? 0), bGlow = clamp01(state.branchGlow ?? 0);
    const radiusOf = (i) => tubeR * (type[i] === 'intron' ? 0.8 : type[i] === 'cds' ? 1.1 : 1) * visibleScale[i];
    // tubes : chaque tronçon jusqu'à son dernier nucléotide visible
    for (const pc of pieces) {
      pc.pts.length = 0;
      let cnt = 0;
      for (let i = pc.from; i <= pc.to; i++) { pc.pts.push(pos[i]); if (visibleScale[i] > 0) cnt = i - pc.from + 1; }
      pc.tube.update(pc.pts, cnt, (u) => {
        const i0 = pc.from + Math.floor(u), i1 = Math.min(pc.to, i0 + 1), f = u - Math.floor(u);
        return radiusOf(i0) * (1 - f) + radiusOf(i1) * f;
      });
      pc.holder.visible = cnt >= 2;
    }
    // liaisons entre tronçons et liaisons de l'épissage
    let li = 0, ii = 0;
    const pieceEnd = new Set(pieces.map((p) => p.to));
    for (const [i, j, kind] of bondsOf(state)) {
      if (kind === 'chain' && !pieceEnd.has(i)) continue; // déjà dans un tube
      const rad = tubeR * 0.85 * Math.min(visibleScale[i], visibleScale[j]);
      const intronic = type[i] === 'intron' || type[j] === 'intron';
      if (intronic) writeLink(intronLinks, ii++, pos[i], pos[j], rad);
      else writeLink(links, li++, pos[i], pos[j], rad);
    }
    for (; li < nLinks; li++) hideInstance(links, li);
    for (; ii < nLinks; ii++) hideInstance(intronLinks, ii);
    links.instanceMatrix.needsUpdate = intronLinks.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < total; i++) {
      const v = visibleScale[i];
      const isN = baseColor[i] === null;
      if (v <= 0) { hideInstance(bases, i); hideInstance(neutral, i); continue; }
      q.setFromUnitVectors(Y, nrm[i]);
      if (isN) {
        const k = 0.55 * v;
        c.copy(pos[i]).addScaledVector(nrm[i], R * 0.9 * k);
        setInstance(neutral, i, c, q, sc.set(R * k, R * k, R * k));
        hideInstance(bases, i);
        continue;
      }
      hideInstance(neutral, i);
      const b = branchAt.has(i) ? 'A' : seq[i];
      const inHl = hl && i >= hl.start && i < hl.start + (hl.length ?? 3);
      const isBranch = branchAt.has(i);
      // segments atténués (UTR) : couleur désaturée et perles un peu plus petites (lisible sans la couleur)
      const k = (PURINES.has(b) ? 1 : PYRIMIDINE_RATIO) * v * (inHl ? 1 + 0.3 * hlA : 1) * (isBranch ? 1.3 + 0.5 * bGlow : 1) * (dim.has(type[i]) ? 0.8 : 1) * (1 - 0.45 * blend);
      c.copy(pos[i]).addScaledVector(nrm[i], R * 1.35 * k + (inHl ? 0.25 * R * hlA : 0));
      setInstance(bases, i, c, q, sc.set(R * k, R * k, R * k));
      tmpCol.copy(dim.has(type[i]) ? dimColor[i] : baseColor[i]);
      if (inHl) tmpCol.multiplyScalar(1 + 0.35 * hlA);
      if (isBranch && bGlow > 0) tmpCol.multiplyScalar(1 + 0.3 * bGlow);
      if (blend > 0) tmpCol.lerp(backboneColor, 0.85 * blend);
      bases.setColorAt(i, tmpCol);
    }
    bases.instanceMatrix.needsUpdate = neutral.instanceMatrix.needsUpdate = true;
    bases.instanceColor.needsUpdate = true;
    if (capMesh) {
      const k = clamp01(state.cap ?? 1) * (visibleScale[0] > 0 ? 1 : 0);
      capHolder.visible = k > 0;
      d.subVectors(pos[0], pos[Math.min(1, total - 1)]);
      if (d.lengthSq() < 1e-8) (state.path ? new Path(state.path) : P0).tangent(0, d).negate();
      d.normalize();
      capMesh.position.copy(pos[0]).addScaledVector(d, R * 3.3);
      capMesh.scale.setScalar(R * 3 * Math.max(k, 1e-4)); // perle grossie (SCALE_CHEATS capBead)
    }
  }

  function nucleotidePosition(i, state = cur, outV = new THREE.Vector3()) {
    layout(state);
    return outV.copy(pos[Math.max(0, Math.min(total - 1, Math.round(i)))]).applyQuaternion(body.quaternion).add(body.position);
  }

  update({});

  const pickKeyFor = (id) => baseKey[id] ?? pickKey;
  const pickables = [
    ...pieces.map((pc) => [pc.mesh, pc.intron ? 'molecules.items.intron' : pickKey]),
    [links, pickKey], [intronLinks, 'molecules.items.intron'], [bases, pickKeyFor], [neutral, 'molecules.items.intron'],
  ];
  if (capMesh) pickables.push([capMesh, 'molecules.items.cap']);
  return {
    group,
    length: n,
    spacing,
    types: type,
    update,
    nucleotidePosition,
    codonCenter: (i, state, o) => nucleotidePosition(i + 1, state, o),
    bonds: (state = cur) => bondsOf(state),
    branchPoint: (id) => { const s = segById.get(id); return s ? branchIndex(s.from - 1, s.to - 1) : null; },
    anchors(state = cur) {
      const { last } = layout(state);
      const map = (v) => v.clone().applyQuaternion(body.quaternion).add(body.position);
      return { fivePrime: map(pos[0]), threePrime: map(pos[Math.max(0, Math.min(total - 1, Math.ceil(last)))]), cap: capMesh ? map(capMesh.position) : null };
    },
    segmentRange(id, state = cur) {
      const s = segById.get(id);
      if (!s) return null;
      layout(state);
      return { start: pos[s.from - 1].clone(), end: pos[Math.min(total - 1, s.to - 1)].clone() };
    },
    pickKey,
    pickKeyFor,
    pickables,
    dispose() { disposeObject(group); },
  };
}
