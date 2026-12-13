/**
 * Complexe de transcription : ARN polymérase II sur le début du gène INS, bulle de transcription et
 * ARN naissant (assemble createPolII, createDna et createRna dans le repère de la Pol II).
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   transcriptionDnaSequence({ upstream, downstream }) → brin codant 5′→3′ : `upstream` pb en amont du +1
 *     (boîte TATA lue dans GENE.tataBox ; le reste du promoteur est absent des données : paires N), puis les
 *     `downstream` premiers nt du transcrit primaire (exon 1, début de l'intron 1 ; intérieur inconnu en N).
 *   TRANSCRIPTION_PATH, TRANSCRIPTION_CENTER : chemin de l'ADN dans le repère de la Pol II (amont → aval,
 *     5′ du brin codant en amont) et pb du chemin qui passe sous le site actif.
 *   dnaStateFor({ upstream, transcribed, translocation, bubbleOpen, bubbleWidth, time }) → état de l'ADN (pur) :
 *     glissement (la polymérase avance vers l'aval, donc vers le 5′ du brin matrice) et bulle.
 *   createTranscriptionComplex(style, { upstream = 34, downstream = 80, maxTranscript = 60, cap = true, seed, rnaTail, seeThrough, cutaway, finish })
 *     seeThrough : Pol II en coque translucide (createPolII), pour lire l'appariement dans le sillon
 *     cutaway : { view } Pol II ouverte en façade (createPolII) : la bulle se voit sans coque devant elle
 *     rnaTail : points ([x,y,z], repère de la Pol II) ajoutés au chemin de sortie de l'ARN (transcrit long lisible)
 *     → { group, pol, dna, rna, upstream, transcriptLength, update(state), parts(state), anchors(q?),
 *         baseTip(strand, bp, out, q?), rnaBase(i, out, q?), axis(bp, out, q?), pickables, dispose() }
 *   state = {
 *     time, motion,          // agitation du complexe entier (une seule dérive : l'hybride reste apparié)
 *     transcribed,           // nucléotides incorporés (entier, 0 … maxTranscript)
 *     translocation = 1,     // 0..1 : avancée d'un pb après le dernier ajout (0 : pré-transloqué)
 *     bubbleOpen = 1, bubbleWidth = 14, clamp = 1,
 *     polOffset = [0, 0, 0], // position de la Pol II par rapport à sa place sur l'ADN (arrivée au promoteur)
 *     polVisible = true, cap,  // cap : 0..1 (défaut : posée de 20 à 30 nt, CAP_AT_NT)
 *   }
 *   parts(state) → { n, active, dnaState, rnaState } (états des molécules ; q pour les fonctions ci-dessous)
 *   anchors(q?) → points réservés (repère du groupe, réécrits à chaque appel) : tata, plusOne, activeSite (base
 *     matrice du dernier nt), nextSite (base matrice suivante, où s'apparie le NTP), rna5, rna3, hasRna.
 *   Le nt i du transcrit (0-based) s'apparie à la base matrice du pb `upstream + i`.
 *
 * Polarités (docs/SCIENCE.md §3 étape 1) : brin codant 5′ en amont (−x), brin matrice antiparallèle ;
 * l'ARN croît de 5′ vers 3′, son 3′ au site actif ; il a la séquence du brin codant, avec U pour T.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { GENE } from '../data/insulin.js';
import { DNA } from './scale.js';
import { Path, bodyDrift, smooth01 } from './util.js';
import { createDna } from './dna.js';
import { createRna, nascentTranscript } from './rna.js';
import { createPolII, polIILayout, transcriptPath, CAP_AT_NT } from './polymerase.js';

const LAYOUT = polIILayout();

/** Chemin de l'ADN, amont → aval (le 5′ du brin codant est en amont) ; recadré à l'amont. */
export const TRANSCRIPTION_PATH = (() => {
  const pts = [...LAYOUT.dnaPath].reverse();
  pts.splice(0, 2, pts[1].clone().lerp(pts[2], 0.45));
  return new Path(pts);
})();

/** pb du chemin le plus proche du site actif. */
export const TRANSCRIPTION_CENTER = (() => {
  let best = 0, bestD = Infinity;
  for (let s = 0; s < 8; s += 0.005) {
    const d = TRANSCRIPTION_PATH.point(s).distanceTo(LAYOUT.activeSite);
    if (d < bestD) { bestD = d; best = s; }
  }
  return Math.round(best / DNA.rise);
})();

/** Brin codant du début du gène : promoteur (TATA réelle, reste N) puis transcrit primaire (U → T). */
export function transcriptionDnaSequence({ upstream = 34, downstream = 80 } = {}) {
  // promoteur lu (GENE.promoter, §1.4) ; au-delà, N (séquence non montrée)
  const pr = GENE.promoter;
  const promoter = Array.from({ length: upstream }, (_, j) => {
    const pos = j - upstream; // −upstream … −1 (pas de position 0)
    return pos >= pr.from ? pr.seq[pos - pr.from] : 'N';
  }).join('');
  return promoter + nascentTranscript(downstream).sequence.replace(/U/g, 'T');
}

/** État de l'ADN pour un avancement donné (fonction pure). */
export function dnaStateFor({ upstream = 34, transcribed = 0, translocation = 1, bubbleOpen = 1, bubbleWidth = 14, time = 0 } = {}) {
  // pb (réel) sous le site actif : dernier nucléotide transcrit, après sa translocation
  const at = upstream + transcribed - 1 - (1 - translocation) * (transcribed > 0 ? 1 : 0);
  return { time, motion: 0, shift: TRANSCRIPTION_CENTER - at, bubble: { center: at - 2, width: bubbleWidth, open: bubbleOpen } };
}

export function createTranscriptionComplex(style, opts = {}) {
  const it = transcriptionComplexSteps(style, opts);
  let r;
  while (!(r = it.next()).done);
  return r.value;
}

/** Même construction, en pas (Pol II, ADN, ARN) : prepare() d'un chapitre en fait un par image. → complexe à la fin. */
export function* transcriptionComplexSteps(style, { upstream = 34, downstream = 80, maxTranscript = 60, cap = true, seed = 71, rnaTail = null, seeThrough = false, cutaway = null, finish } = {}) {
  const group = new THREE.Group();
  group.name = 'transcription';
  const body = new THREE.Group();
  group.add(body);
  const pol = createPolII(style, { seeThrough, cutaway, finish }); // finish : fini de la coque (option du style)
  yield;
  const dna = createDna(style, { sequence: transcriptionDnaSequence({ upstream, downstream }), path: TRANSCRIPTION_PATH });
  yield;
  const model = nascentTranscript(maxTranscript);
  const rna = createRna(style, { ...model, cap, pickKey: 'molecules.items.preMrna' });
  body.add(pol.group, dna.group, rna.group);
  const [c0, c1] = CAP_AT_NT.range;
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  const tail = rnaTail?.map((p) => new THREE.Vector3(...p)) ?? null;

  // États des trois molécules (fonction pure de l'état du complexe) ; dernier résultat gardé : pas de nouveau
  // chemin d'ARN tant que l'avancement ne change pas
  let memo = null, memoKey = '';
  function parts(st = {}) {
    const n = Math.max(0, Math.min(maxTranscript, Math.round(st.transcribed ?? 0)));
    const tr = st.translocation ?? 1, bo = st.bubbleOpen ?? 1, bw = st.bubbleWidth ?? 14;
    const key = `${n}|${tr}|${bo}|${bw}|${st.cap ?? ''}`;
    if (key === memoKey) return memo;
    const dnaState = dnaStateFor({ upstream, transcribed: n, translocation: tr, bubbleOpen: bo, bubbleWidth: bw });
    const active = upstream + n - 1; // pb du dernier nucléotide incorporé
    let path = null;
    if (n > 0) {
      path = transcriptPath({ dna, active, dnaState, layout: LAYOUT });
      if (tail) path.push(...tail); // prolongement du chemin de sortie (lisible depuis l'avant)
    }
    const capK = st.cap ?? smooth01((n - c0) / (c1 - c0));
    memoKey = key;
    memo = { n, active, dnaState, rnaState: { time: 0, motion: 0, visible: n, anchor: 'threePrime', path, wiggle: 0, cap: capK } };
    return memo;
  }

  let cur = parts({});
  function update(st = {}) {
    bodyDrift(st, seed, drift, 0.012);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    cur = parts(st);
    pol.group.visible = st.polVisible ?? true;
    const o = st.polOffset;
    if (o) pol.group.position.set(o[0], o[1], o[2]); else pol.group.position.set(0, 0, 0);
    pol.update({ time: st.time, motion: 0, clamp: st.clamp ?? 1 });
    dna.update(cur.dnaState);
    rna.group.visible = cur.n > 0;
    // mis à jour même invisible : son état (agitation comprise) ne dépend que de l'instant, jamais du passé
    rna.update(cur.rnaState);
  }

  // Ancres (repère du groupe), écrites dans des vecteurs réservés : aucune allocation par image
  const A = {
    tata: new THREE.Vector3(), plusOne: new THREE.Vector3(), activeSite: new THREE.Vector3(), nextSite: new THREE.Vector3(),
    rna5: new THREE.Vector3(), rna3: new THREE.Vector3(), hasRna: false,
  };
  const toGroup = (v) => v.applyQuaternion(body.quaternion).add(body.position);
  const clampBp = (i) => Math.max(0, Math.min(dna.length - 1, i));
  /** Bout de base d'un brin au pb i (repère du groupe), pour l'état courant ou `q` (résultat de parts()). */
  function baseTip(strand, i, out, q = cur) {
    return toGroup(dna[`${strand}BaseTip`](clampBp(i), q.dnaState, out));
  }
  /** Squelette d'un brin au pb i (repère du groupe), pour l'état courant ou `q`. */
  function strand(which, i, out, q = cur) {
    return toGroup(dna.strandPoint(which, clampBp(i), q.dnaState, out));
  }
  /** Nucléotide i de l'ARN (0-based) pour l'état courant ou `q`. */
  function rnaBase(i, out, q = cur) {
    return toGroup(rna.nucleotidePosition(i, q.rnaState, out));
  }
  /** Axe de l'ADN au pb i (repère du groupe). */
  function axis(i, out, q = cur) {
    return toGroup(dna.axisPoint(i, out, q.dnaState));
  }
  function anchors(q = cur) {
    const box = GENE.tataBox;
    baseTip('coding', upstream + Math.round((box.from + box.to) / 2), A.tata, q);
    baseTip('coding', upstream, A.plusOne, q);
    baseTip('template', q.active, A.activeSite, q);
    baseTip('template', q.active + 1, A.nextSite, q);
    A.hasRna = q.n > 0;
    if (A.hasRna) { rnaBase(0, A.rna5, q); rnaBase(q.n - 1, A.rna3, q); }
    return A;
  }

  update({});
  return {
    group, pol, dna, rna, upstream, transcriptLength: maxTranscript, model,
    update, parts, anchors, baseTip, strand, rnaBase, axis,
    pickables: [...pol.pickables, ...dna.pickables, ...rna.pickables],
    dispose() { pol.dispose(); dna.dispose(); rna.dispose(); group.removeFromParent(); },
  };
}
