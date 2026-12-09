/**
 * ARN simple brin (pré-ARNm, ARNm) le long d'un chemin déformable.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createRna(style, {
 *     sequence,              // ARN 5'→3' (A, C, G, U ; N = nucléotide non affiché, ex. intérieur d'un intron
 *                            // dont la séquence n'est pas dans src/data/) — jamais de T
 *     segments = [],         // [{ id, type, from, to }] positions 1-based incluses ; type : 'utr5' | 'cds' |
 *                            // 'utr3' | 'exon' | 'intron' ; un nucléotide prend le type du DERNIER segment qui le couvre
 *     cap = false,           // coiffe 5' (perle plus grosse, DIRECTION-ARTISTIQUE §2.2)
 *     polyA = 0,             // nombre maximal de A de la queue poly(A) dessinés (raccourcie : SCALE_CHEATS)
 *     path, up = [0, 1, 0],  // chemin (Path | Curve | points) ; s = 0 à l'extrémité 5' ; `up` : côté des bases
 *     spacing = NT_SPACING,  // pas d'un nucléotide (unités)
 *     pickKey = 'molecules.items.mrna', seed,
 *   }) → {
 *     group, update(state), pickables, pickKey, pickKeyFor(instanceId), dispose(),
 *     nucleotidePosition(i, state, out), codonCenter(i, state, out), anchors(state) → { fivePrime, threePrime, cap },
 *     segmentRange(id, state) → { start, end } (Vector3), length (nt), spacing
 *   }
 *
 *   state = {
 *     time, motion,                // agitation (§5.1)
 *     visible = length,            // nombre de nucléotides visibles depuis 5' (réel : le dernier apparaît en douceur)
 *     anchor = 'fivePrime',        // 'threePrime' : le dernier nucléotide visible est en s = 0 et le brin s'étend
 *                                  // le long du chemin vers son extrémité 5' (sortie de la polymérase)
 *     shift = 0,                   // glissement le long du chemin, en nucléotides (avancée d'un codon : 3)
 *     path,                        // remplace le chemin pour cette image (déformation)
 *     cap = 1, polyA = 0,          // apparition de la coiffe (0..1) ; nombre de A visibles de la queue
 *     highlight: { start, length = 3, amount = 1 },   // mise en évidence d'un codon (indices 0-based)
 *     dim: ['utr5', 'utr3'],       // types de segments désaturés (emphasis 'known')
 *     splice: [{ segment, loop, excise, gone }],      // épissage d'un intron (id de segment) :
 *                                  // loop 0..1 formation du lasso, excise 0..1 ligature des exons et départ du lasso,
 *                                  // gone 0..1 disparition du lasso
 *     wiggle = 0.03,               // amplitude d'ondulation (unités) ; still: [from, to] tronçon immobile (ribosome)
 *   }
 *
 * Données : preMrnaModel() et matureMrnaModel() construisent séquence et segments depuis src/data/insulin.js.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { MRNA, SEQUENCES, GENE, mrnaSegmentAt } from '../data/insulin.js';
import { NT_SPACING, PURINE_RADIUS_NM, PYRIMIDINE_RATIO, nm } from './scale.js';
import { BASE_ROLE } from './roles.js';
import { Path, straightPath, frameAt, newFrame, setInstance, hideInstance, disposeObject, bodyDrift, smooth01, clamp01, sharedGeometry, nucleotideGeometry } from './util.js';
import { blobGeometry } from '../style/shapes.js';
import { noise1 } from '../core/rng.js';

const PURINES = new Set(['A', 'G']);
const RNA_N_RE = /^[ACGUN]*$/;

/** ARNm mature NM_000207.3 : 5'UTR, CDS, 3'UTR (positions 1-based). */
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
 * (6 nt donneur / accepteur, src/data/insulin.js) sont connues ; l'intérieur est marqué N (non affiché).
 * @returns {{ sequence, segments, mrnaPos: (number|null)[] }}
 */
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
      const shown = Math.max(s.donorRna.length + s.acceptorRna.length + 6, Math.round(s.length * intronScale));
      const inner = shown - s.donorRna.length - s.acceptorRna.length;
      seq += s.donorRna + 'N'.repeat(inner) + s.acceptorRna;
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

export function createRna(style, {
  sequence, segments = [], cap = false, polyA = 0, path, up = [0, 1, 0], spacing = NT_SPACING,
  pickKey = 'molecules.items.mrna', seed = 11,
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

  const group = new THREE.Group();
  group.name = 'rna';
  const body = new THREE.Group();
  group.add(body);

  // Squelette : segments de ruban ivoire ; introns en teinte « connue » (désaturée) et plus fins.
  const segGeo = sharedGeometry('rna:seg', () => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false);
    g.scale(1, 1, 0.6);
    g.translate(0, 0.5, 0);
    return g;
  });
  const backbone = style.instanced(segGeo, 'mrna', total);
  const intronBackbone = style.instanced(segGeo, 'mrna', total, { emphasis: 'known' });
  backbone.name = 'rna:backbone';
  intronBackbone.name = 'rna:intron';

  // Bases : perles bosselées, purines grandes, pyrimidines ≈ 0,7 (§2.2)
  const baseGeo = nucleotideGeometry();
  const bases = style.instanced(baseGeo, 'baseA', total, { instanceColors: true });
  bases.name = 'rna:bases';

  const baseColor = [], dimColor = [], baseKey = [];
  for (let i = 0; i < total; i++) {
    const b = seq[i];
    if (b === 'N') { baseColor.push(null); dimColor.push(null); baseKey.push(null); continue; }
    baseColor.push(style.color(BASE_ROLE[b]));
    dimColor.push(style.color(BASE_ROLE[b], { emphasis: 'known' }));
    baseKey.push(type[i] === 'polyA' ? 'molecules.items.polyA' : `molecules.items.rnaBase${b}`);
  }
  body.add(backbone, intronBackbone, bases);

  let capMesh = null;
  if (cap) {
    const capGeo = sharedGeometry('rna:cap', () => blobGeometry({ detail: 4, seed: 17, radii: [1, 0.9, 0.95], lobes: [{ dir: [0, 1, 0], amp: 0.25, width: 0.2 }], bumps: [{ freq: 2.5, amp: 0.1 }, { freq: 6, amp: 0.05, billow: true }] }));
    capMesh = style.mesh(capGeo, 'mrna');
    capMesh.name = 'rna:cap';
    body.add(capMesh);
  }

  const R = nm(PURINE_RADIUS_NM) * 0.95;
  const segR = spacing * 0.16;
  const tmpCol = new THREE.Color();
  const fr = newFrame();
  const pos = Array.from({ length: total }, () => new THREE.Vector3());
  const nrm = Array.from({ length: total }, () => new THREE.Vector3());
  const visibleScale = new Float32Array(total);
  const d = new THREE.Vector3(), c = new THREE.Vector3(), sc = new THREE.Vector3(), lin = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};

  /** Calcule positions et normales de tous les nucléotides pour l'état donné (fonction pure). */
  function layout(state) {
    const P = state.path ? new Path(state.path) : P0;
    const visible = Math.min(n, state.visible ?? n);
    const tail = Math.min(polyA, Math.max(0, state.polyA ?? 0));
    const last = visible >= n ? n - 1 + tail : visible - 1;
    const shift = state.shift ?? 0;
    const anchor3 = state.anchor === 'threePrime';
    const amp = (state.wiggle ?? 0.03) * (state.motion ?? 1);
    const time = state.time ?? 0;
    const still = state.still;
    const splices = (state.splice ?? []).map((sp) => {
      const s = segById.get(sp.segment);
      return s ? { a: s.from - 1, b: s.to - 1, loop: clamp01(sp.loop ?? 0), excise: clamp01(sp.excise ?? 0), gone: clamp01(sp.gone ?? 0) } : null;
    }).filter(Boolean).sort((x, y) => x.a - y.a);

    // abscisse « linéaire » de chaque nucléotide, après ligature des exons
    const sOf = (i) => {
      let k = i;
      for (const sp of splices) if (i > sp.b) k -= sp.excise * (sp.b - sp.a + 1);
      return (anchor3 ? last - k + shift : k - shift) * spacing;
    };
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
    // lassos : l'intron se referme en boucle accrochée au site 5' d'épissage, puis part
    for (const sp of splices) {
      if (sp.loop <= 0 && sp.excise <= 0) continue;
      const L = sp.b - sp.a + 1;
      const tailN = Math.max(3, Math.round(L * 0.15)); // point de branchement stylisé (SCALE_CHEATS)
      const loopN = L - tailN;
      const r = (loopN * spacing) / (2 * Math.PI);
      const J = lin.copy(pos[sp.a]);
      const sJ = sOf(sp.a);
      frameAt(P, sJ, upV, fr);
      const out = fr.n.clone();
      const away = (r + sp.excise * r * 2.5);
      const center = J.clone().addScaledVector(out, away);
      const shrink = 1 - sp.gone;
      for (let k = 0; k < L; k++) {
        const i = sp.a + k;
        const target = new THREE.Vector3();
        if (k < loopN) {
          const phi = (k / loopN) * 2 * Math.PI;
          target.copy(center).addScaledVector(out, -Math.cos(phi) * r).addScaledVector(fr.t, Math.sin(phi) * r);
        } else {
          // queue du lasso : du point de branchement vers le site 3'
          const u = (k - loopN + 1) / (tailN + 1);
          const end = pos[Math.min(total - 1, sp.b + 1)];
          const start = c.copy(center).addScaledVector(out, -r);
          target.copy(start).lerp(end, u * (1 - sp.excise));
        }
        pos[i].lerp(target, Math.max(sp.loop, sp.excise));
        visibleScale[i] *= shrink;
      }
    }
    return { visible, last };
  }

  function update(state = {}) {
    cur = state;
    bodyDrift(state, seed, drift, 0.012);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    layout(state);
    const hl = state.highlight;
    const hlA = hl ? clamp01(hl.amount ?? 1) : 0;
    const dim = new Set(state.dim ?? []);
    for (let i = 0; i < total; i++) {
      const v = visibleScale[i];
      const isIntron = type[i] === 'intron';
      // squelette vers le nucléotide suivant
      const next = i + 1 < total ? visibleScale[i + 1] : 0;
      if (v > 0 && next > 0) {
        d.subVectors(pos[i + 1], pos[i]);
        const len = d.length();
        q.setFromUnitVectors(Y, d.multiplyScalar(1 / Math.max(len, 1e-6)));
        const thick = segR * (isIntron ? 0.7 : type[i] === 'cds' ? 1.1 : 0.9) * Math.min(v, next);
        setInstance(isIntron ? intronBackbone : backbone, i, pos[i], q, sc.set(thick, len, thick));
        hideInstance(isIntron ? backbone : intronBackbone, i);
      } else {
        hideInstance(backbone, i);
        hideInstance(intronBackbone, i);
      }
      // base
      const b = seq[i];
      if (b === 'N' || v <= 0) { hideInstance(bases, i); continue; }
      const inHl = hl && i >= hl.start && i < hl.start + (hl.length ?? 3);
      const k = (PURINES.has(b) ? 1 : PYRIMIDINE_RATIO) * v * (inHl ? 1 + 0.3 * hlA : 1);
      q.setFromUnitVectors(Y, nrm[i]);
      c.copy(pos[i]).addScaledVector(nrm[i], R * 1.35 * k + (inHl ? 0.25 * R * hlA : 0));
      setInstance(bases, i, c, q, sc.set(R * k, R * k, R * k));
      const col = dim.has(type[i]) ? dimColor[i] : baseColor[i];
      tmpCol.copy(col);
      if (inHl) tmpCol.multiplyScalar(1 + 0.45 * hlA);
      bases.setColorAt(i, tmpCol);
    }
    backbone.instanceMatrix.needsUpdate = true;
    intronBackbone.instanceMatrix.needsUpdate = true;
    bases.instanceMatrix.needsUpdate = true;
    bases.instanceColor.needsUpdate = true;
    if (capMesh) {
      const k = clamp01(state.cap ?? 1) * (visibleScale[0] > 0 ? 1 : 0);
      capMesh.visible = k > 0;
      const P = state.path ? new Path(state.path) : P0;
      d.subVectors(pos[0], pos[Math.min(1, total - 1)]).normalize();
      if (!Number.isFinite(d.x) || d.lengthSq() < 1e-6) P.tangent(0, d).negate();
      capMesh.position.copy(pos[0]).addScaledVector(d, spacing * 1.25).addScaledVector(nrm[0], R * 0.8);
      capMesh.scale.setScalar(R * 1.9 * Math.max(k, 1e-4));
    }
  }

  function nucleotidePosition(i, state = cur, out = new THREE.Vector3()) {
    layout(state);
    return out.copy(pos[Math.max(0, Math.min(total - 1, i))]).applyQuaternion(body.quaternion).add(body.position);
  }

  update({});

  const pickKeyFor = (id) => baseKey[id] ?? pickKey;
  const pickables = [[backbone, pickKey], [intronBackbone, 'molecules.items.intron'], [bases, pickKeyFor]];
  if (capMesh) pickables.push([capMesh, 'molecules.items.cap']);
  return {
    group,
    length: n,
    spacing,
    types: type,
    update,
    nucleotidePosition,
    codonCenter: (i, state, out) => nucleotidePosition(i + 1, state, out),
    anchors(state = cur) {
      layout(state);
      const visible = Math.min(n, state.visible ?? n);
      const tail = Math.min(polyA, Math.max(0, state.polyA ?? 0));
      const lastI = visible >= n ? n - 1 + Math.ceil(tail) : Math.max(0, Math.ceil(visible) - 1);
      const map = (v) => v.clone().applyQuaternion(body.quaternion).add(body.position);
      return { fivePrime: map(pos[0]), threePrime: map(pos[Math.min(total - 1, lastI)]), cap: capMesh ? capMesh.position.clone() : null };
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

