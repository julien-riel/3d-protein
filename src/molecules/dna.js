/**
 * ADN double brin le long d'un chemin, avec bulle de transcription.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createDna(style, {
 *     sequence,          // brin CODANT, 5'→3' (A, C, G, T) — séquence réelle lue dans src/data/
 *     path,              // Path | THREE.Curve | points ; défaut : droite le long de +x. s = 0 au 1er pb.
 *     up = [0, 1, 0],    // orientation de référence du repère le long du chemin
 *     phase = 0,         // angle (rad) du squelette codant au 1er pb
 *     seed,
 *   }) → {
 *     group, update(state), pickables, pickKey, pickKeyFor(instanceId), dispose(),
 *     anchors(state?) → { coding5, coding3, template5, template3 } (repère local du groupe),
 *     templateBaseTip(i, state, out), codingBaseTip(i, state, out), axisPoint(i, out),
 *     layout, length (pb), bpLength (unités par pb)
 *   }
 *
 *   state = {
 *     time, motion,                                   // agitation (§5.1) ; motion 0 = figé
 *     bubble: { center, width, open },                // bulle : centre (pb, réel), largeur (pb), ouverture 0..1
 *     bubbleDirection: [x, y, z],                     // côté où part le brin codant (défaut : binormale du chemin)
 *     shift,                                          // glissement le long du chemin (pb)
 *     emphasis: 'actor' | 'known'                     // non utilisé à la volée : voir options de matériaux
 *   }
 *
 * Conventions (docs/SCIENCE.md §6 n° 5, AGENTS.md) :
 *   - brin codant : 5' en s = 0, 3' au bout ; brin matrice antiparallèle (3' en s = 0) ;
 *   - le brin matrice est le plus épais (×1,3) et légèrement lumineux (rôle dnaTemplate) ;
 *   - hélice droite : (n, b, t) est direct et l'angle croît avec s ;
 *   - appariement A–T / G–C calculé par complement() de src/data/genetic-code.js ;
 *   - purines (A, G) perles longues, pyrimidines (C, T) ≈ 0,7 × (DIRECTION-ARTISTIQUE §2.2).
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { complement, isDna } from '../data/genetic-code.js';
import { DNA, PYRIMIDINE_RATIO } from './scale.js';
import { BASE_ROLE } from './roles.js';
import { Path, straightPath, frameAt, newFrame, setInstance, hideInstance, disposeObject, bodyDrift, smooth01, sharedGeometry } from './util.js';
import { blobGeometry } from '../style/shapes.js';

const PURINES = new Set(['A', 'G']);
const TEMPLATE_THICKNESS = 1.3;

/**
 * Données pures : brins alignés base à base. codingBases[i] s'apparie avec templateBases[i].
 * Le brin matrice est écrit ici 3'→5' (aligné sous le brin codant).
 */
export function dnaLayout(sequence) {
  if (!isDna(sequence) || !sequence.length) throw new Error('createDna : séquence d\'ADN (A, C, G, T) attendue');
  return { coding: sequence, template: complement(sequence), n: sequence.length };
}

/** Profil d'ouverture de la bulle au pb i (0 fermé, 1 ouvert). */
export function bubbleProfile(i, bubble) {
  if (!bubble || !(bubble.open > 0)) return 0;
  const half = (bubble.width ?? 12) / 2;
  const soft = Math.max(1.5, half * 0.35);
  const d = Math.abs(i - (bubble.center ?? 0));
  return bubble.open * smooth01((half + soft - d) / soft);
}

/**
 * Position du squelette du brin `strand` ('coding' | 'template') au pb i (repère local).
 * Fonction pure de (i, état) : sert aussi aux tests (sens de l'hélice, antiparallélisme).
 */
export function backbonePoint(path, i, strand, state = {}, opts = {}, out = new THREE.Vector3(), frame = newFrame()) {
  const rise = opts.rise ?? DNA.rise;
  const radius = opts.radius ?? DNA.radius;
  const up = opts.up ?? new THREE.Vector3(0, 1, 0);
  const s = (i + (state.shift ?? 0)) * rise;
  frameAt(path, s, up, frame);
  const theta = (opts.phase ?? 0) + (2 * Math.PI * i) / (opts.bpPerTurn ?? DNA.bpPerTurn) + (strand === 'template' ? DNA.grooveOffset : 0);
  const hx = Math.cos(theta) * radius, hy = Math.sin(theta) * radius;
  out.copy(frame.p).addScaledVector(frame.n, hx).addScaledVector(frame.b, hy);
  const w = bubbleProfile(i, state.bubble);
  if (w > 0) {
    // bulle : les brins se séparent de part et d'autre de l'axe et cessent de s'enrouler
    const dir = _dir.copy(state.bubbleDirection ? _tmp.set(...state.bubbleDirection) : frame.b);
    dir.addScaledVector(frame.t, -dir.dot(frame.t)).normalize();
    const sign = strand === 'coding' ? 1 : -1;
    const open = _open.copy(frame.p).addScaledVector(dir, sign * radius * 2.6);
    out.lerp(open, w);
  }
  return out;
}

const _dir = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _open = new THREE.Vector3();

/** Sens 5'→3' d'un brin par rapport au chemin : +1 (codant) ou −1 (matrice, antiparallèle). */
export const strandDirection = (strand) => (strand === 'coding' ? 1 : -1);

function backboneSegmentGeometry(radius) {
  // segment de ruban légèrement effilé : plus large côté 5', indice visuel du sens du brin
  const g = new THREE.CylinderGeometry(radius * 0.8, radius * 1.15, 1, 10, 1, false);
  g.scale(1, 1, 0.55); // aplati : lecture de ruban
  g.translate(0, 0.5, 0);
  return g;
}

export function createDna(style, { sequence, path, up = [0, 1, 0], phase = 0, seed = 5 } = {}) {
  const layout = dnaLayout(sequence);
  const n = layout.n;
  const P = path ? new Path(path) : straightPath([-(n - 1) * DNA.rise / 2, 0, 0], [1, 0, 0], (n - 1) * DNA.rise);
  const opts = { up: new THREE.Vector3(...up), phase, rise: DNA.rise, radius: DNA.radius, bpPerTurn: DNA.bpPerTurn };

  const group = new THREE.Group();
  group.name = 'dna';
  const body = new THREE.Group();
  group.add(body);

  // Squelettes : un segment par pas, matrice plus épais (×1,3).
  const segR = DNA.radius * 0.17;
  const segCoding = sharedGeometry('dna:seg', () => backboneSegmentGeometry(segR));
  const coding = style.instanced(segCoding, 'dnaCoding', Math.max(1, n - 1));
  const template = style.instanced(segCoding, 'dnaTemplate', Math.max(1, n - 1));
  coding.name = 'dna:coding';
  template.name = 'dna:template';

  // Bases : perles allongées le long de la paire, couleur par base.
  const baseGeo = sharedGeometry('dna:base', () => blobGeometry({ detail: 2, seed: 9, radii: [0.5, 0.5, 0.5], bumps: [{ freq: 2.4, amp: 0.08 }] }));
  const bases = style.instanced(baseGeo, 'baseA', 2 * n, { instanceColors: true });
  bases.name = 'dna:bases';
  const baseKeys = [];
  for (let i = 0; i < n; i++) {
    const cb = layout.coding[i], tb = layout.template[i];
    bases.setColorAt(2 * i, style.color(BASE_ROLE[cb]));
    bases.setColorAt(2 * i + 1, style.color(BASE_ROLE[tb]));
    baseKeys.push(`molecules.items.base${cb}`, `molecules.items.base${tb}`);
  }
  bases.instanceColor.needsUpdate = true;
  body.add(coding, template, bases);

  const chord0 = 2 * DNA.radius * Math.sin(DNA.grooveOffset / 2);
  const purineLen = 0.5 * chord0;
  const gap = 0.07 * chord0;
  const baseLen = (b) => (PURINES.has(b) ? purineLen : purineLen * PYRIMIDINE_RATIO);
  const baseThick = DNA.radius * 0.36;

  const pa = new THREE.Vector3(), pb = new THREE.Vector3(), qa = new THREE.Vector3(), qb = new THREE.Vector3();
  const d = new THREE.Vector3(), c = new THREE.Vector3(), sc = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const fr = newFrame();
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const cur = { state: {} };

  function placeSegment(mesh, k, a, b, thick) {
    d.subVectors(b, a);
    const len = d.length();
    q.setFromUnitVectors(Y, d.multiplyScalar(1 / Math.max(len, 1e-6)));
    setInstance(mesh, k, a, q, sc.set(thick, len, thick));
  }

  function update(state = {}) {
    cur.state = state;
    bodyDrift(state, seed, drift);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    for (let i = 0; i < n; i++) {
      backbonePoint(P, i, 'coding', state, opts, pa, fr);
      backbonePoint(P, i, 'template', state, opts, qa, fr);
      if (i + 1 < n) {
        backbonePoint(P, i + 1, 'coding', state, opts, pb, fr);
        backbonePoint(P, i + 1, 'template', state, opts, qb, fr);
        // brin codant 5'→3' dans le sens du chemin ; matrice 5'→3' en sens inverse (côté large = 5')
        placeSegment(coding, i, pa, pb, 1);
        placeSegment(template, i, qb, qa, TEMPLATE_THICKNESS);
      }
      // paire de bases : chaque base part de son squelette vers l'autre
      d.subVectors(qa, pa).normalize();
      q.setFromUnitVectors(Y, d);
      const lc = baseLen(layout.coding[i]), lt = baseLen(layout.template[i]);
      c.copy(pa).addScaledVector(d, gap + lc / 2);
      setInstance(bases, 2 * i, c, q, sc.set(baseThick, lc, baseThick));
      c.copy(qa).addScaledVector(d, -(gap + lt / 2));
      setInstance(bases, 2 * i + 1, c, q, sc.set(baseThick, lt, baseThick));
    }
    if (n === 1) { hideInstance(coding, 0); hideInstance(template, 0); }
    coding.instanceMatrix.needsUpdate = true;
    template.instanceMatrix.needsUpdate = true;
    bases.instanceMatrix.needsUpdate = true;
  }

  /** Extrémité libre d'une base (là où s'apparie un nucléotide d'ARN dans la bulle). */
  function baseTip(strand, i, state = cur.state, out = new THREE.Vector3()) {
    backbonePoint(P, i, 'coding', state, opts, pa, fr);
    backbonePoint(P, i, 'template', state, opts, qa, fr);
    d.subVectors(qa, pa).normalize();
    if (strand === 'coding') return out.copy(pa).addScaledVector(d, gap + baseLen(layout.coding[i]) + gap);
    return out.copy(qa).addScaledVector(d, -(gap + baseLen(layout.template[i]) + gap));
  }

  function anchors(state = cur.state) {
    const end = (strand, i, sign) => {
      const p = backbonePoint(P, i, strand, state, opts, new THREE.Vector3(), fr);
      return p.addScaledVector(fr.t, sign * DNA.rise * 1.5);
    };
    return {
      coding5: end('coding', 0, -1),
      coding3: end('coding', n - 1, 1),
      template3: end('template', 0, -1),
      template5: end('template', n - 1, 1),
    };
  }

  update({});

  const keyFor = (mesh) => (instanceId) => (mesh === bases ? baseKeys[instanceId] : null);
  return {
    group,
    layout,
    length: n,
    bpLength: DNA.rise,
    update,
    anchors,
    templateBaseTip: (i, state, out) => baseTip('template', i, state, out),
    codingBaseTip: (i, state, out) => baseTip('coding', i, state, out),
    axisPoint: (i, out = new THREE.Vector3(), state = cur.state) => P.point((i + (state.shift ?? 0)) * DNA.rise, out),
    pickKey: 'molecules.items.dna',
    pickKeyFor: keyFor(bases),
    pickables: [[template, 'molecules.items.templateStrand'], [coding, 'molecules.items.codingStrand'], [bases, keyFor(bases)]],
    dispose() { disposeObject(group); },
  };
}
