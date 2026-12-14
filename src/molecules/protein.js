/**
 * Acides aminés (perles par classe) et chaîne polypeptidique.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   createAminoAcid(style, { code, role }) → { group, mesh, update(state), pickables, dispose() }
 *     perle seule (charge d'un ARNt, acide aminé libre) ; forme selon la classe, couleur selon la classe
 *     ou selon `role` (par ex. le rôle de la région à venir).
 *
 *   createPolypeptide(style, {
 *     sequence = préproinsuline,   // code 1 lettre, N → C
 *     firstPrepro = 1,             // numéro dans la préproinsuline du 1er résidu (25 pour la proinsuline ;
 *                                  // null : chaîne quelconque, sans régions ni ponts)
 *     path, up,                    // conformation étendue : résidu i à l'abscisse i × spacing (N en s = 0)
 *     folded,                      // conformation repliée : Vector3[] (un par résidu, repère local) ; voir foldedProinsulin()
 *     spacing = AA_SPACING, seed,
 *     opaque = false,              // perles et liaisons à opacité 1 (chaîne vue au travers d'une coque claire)
 *   }) → {
 *     group, update(state), residuePosition(i, state, out), anchors(state) → { nTerminus, cTerminus },
 *     bridgePairs (indices des cystéines appariées), pickables, pickKey, pickKeyFor, dispose()
 *   }
 *   state = {
 *     time, motion,
 *     visible = longueur,          // résidus visibles depuis l'extrémité N (synthèse N → C)
 *     anchor = 'nTerminus',        // 'cTerminus' : le dernier résidu visible est en s = 0 (au PTC) et la chaîne
 *                                  // s'étend le long du chemin vers son extrémité N (sortie du tunnel)
 *     shift, path,                 // glissement (résidus) et chemin de remplacement
 *     tunnel: { length, capacity, head, headSpacing }, // avec anchor 'cTerminus' : les `capacity` derniers résidus tiennent dans les
 *                                  // `length` premières unités du chemin (tunnel du ribosome, compactés et réduits) ;
 *                                  // les autres suivent au pas normal (voir ribosome.js : tunnelLength, TUNNEL_CAPACITY) ;
                                 // head (0 par défaut) : les `head` derniers gardent leur taille, au pas headSpacing
                                 // (défaut : pas normal ; plus grand : le bâtonnet de la liaison se voit entre les perles)
 *     fold = 0,                    // 0 étendue → 1 repliée (interpolation entre les deux jeux de positions ;
 *                                  // les perles rétrécissent vers la taille d'un Cα si `folded` est à l'échelle réelle)
 *     colorBy = 'region',          // 'region' (lentille par défaut, §2.4) | 'class' (lentille « chimie », §2.5)
 *     bridges = 0,                 // ponts disulfure : nombre 0..1 (les trois) ou tableau [b1, b2, b3] dans l'ordre de DISULFIDES ;
 *                                  // jamais plus que le repliement (min(bridges, fold)) et masqués tant que les deux
 *                                  // cystéines sont à plus de ~2 perles l'une de l'autre (pas de pont sur chaîne dépliée)
 *     hide: [{ from, to, amount }],     // masquer un tronçon (numérotation préproinsuline) : peptide signal coupé…
 *     move: [{ from, to, offset: [x,y,z], amount }],  // déplacer un tronçon (peptide C qui s'éloigne)
 *     dim: [{ from, to, amount, desat?, dark? }], // griser un tronçon (vers son gris de même clarté ; desat : part du
 *                                       // gris, dark : baisse de luminance) : peptide signal coupé, voisines estompées
 *     cut: [56, 89],               // liaisons rompues : après ces positions (préproinsuline), plus de lien i → i + 1
 *                                  // (coupures de PC1/3 ; phases.js maturationPhase().cuts). Une coupure précède
 *                                  // toujours le départ du peptide C (move) : voir boundMaturation.
 *     wiggle = 0.02,
 *     beadScale = 1,               // facteur de taille des perles et des liaisons (chaîne repliée : hélices lisibles)
 *     bridgeWidth = 1,             // épaisseur des ponts disulfure (et de leur halo) : × (geste du pont, plan rapproché)
 *     bridgeGlow = 1,              // éclat des ponts (0..1) : molécule de contexte atténuée
 *     accent: [p, …],              // résidus (préproinsuline) teintés « cystéine » (soufre) : les deux cystéines d'un pont
 *     accentScale: k,              // rayon relatif des résidus d'accent (1,45 par défaut ; mode capture : mise en évidence)
 *   }
 *   foldedProinsulin({ firstPrepro, scale = 'real' }) → Vector3[] (avec .beadScale) : chaînes B et A tirées de 1MSO,
 *     à l'échelle réelle (scale 'beads' : agrandies au pas des perles, ancien comportement) ; peptide C et doublets
 *     basiques en boucle STYLISÉE (structure de la proinsuline native non résolue : §4.1, §7.1 n° 13).
 *   anchors(state) → { nTerminus, cTerminus } : premier et dernier résidus effectivement visibles (hide compris).
 *   maturationState(maturationPhase(phase) | { signalCut, fold, bridges, cut, trim, cMove }) → partie de state
 *     (fold, bridges, cut, hide, move) et lieu (place) : maturation ordonnée de la préproinsuline.
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { SEQUENCES, DISULFIDES, regionOf, PREPRO_LENGTH, REGIONS } from '../data/insulin.js';
import { aminoAcidClass } from '../data/amino-acids.js';
import { AA_SPACING, AA_RADIUS, nm, A_CHAIN_BEAD } from './scale.js';
import { AA_CLASS_ROLE, AA_SHAPE, REGION_ROLE, instanceColor, DENSE, aminoAcidOptions } from './roles.js';
import { Path, straightPath, frameAt, newFrame, setInstance, hideInstance, disposeObject, bodyDrift, clamp01, smooth01, aminoAcidGeometry, sharedGeometry } from './util.js';
import { insulinTrace } from './insulin-mature.js';
import { noise1 } from '../core/rng.js';
import { boundMaturation, CLEAVAGE_AFTER } from './phases.js';

/** Taille relative des perles de la chaîne A (second indice des chaînes A et B, sans la couleur : DA §2.8). */
export { A_CHAIN_BEAD };

const SHAPES = ['knobbly', 'smooth', 'long', 'flat', 'sulfur'];
const _dc = new THREE.Color(), _dg = new THREE.Color();
const _bd = new THREE.Vector3(), _bs = new THREE.Vector3();
// pont disulfure : rayon du bâtonnet (part du rayon des cystéines : ≥ 0,35 × leur diamètre), largeur de référence
// (bridgeWidth au-delà : plus épais), décalage de profondeur (part du rayon des cystéines), opacité du halo
const BRIDGE_RADIUS = 0.38, BRIDGE_REF_WIDTH = 1.8, BRIDGE_BIAS = 1.2, BRIDGE_HALO_OPACITY = 0.3;
// liseré : 1,4 × le rayon du bâtonnet (1,7 avant : avec le bloom, une tache ; revue D5 passe 3)
const BRIDGE_HALO_WIDTH = 1.4;
const REGION_SPEC = 0.1; // part du reflet des perles lisses gardée en lentille des segments
/** Gris de même luminance (espace linéaire) qu'une couleur. */
const greyOf = (c, out) => { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; return out.setRGB(l, l, l); };

/**
 * État de createPolypeptide (préproinsuline, firstPrepro = 1) pour une étape de maturation (fonction pure).
 * Entrée : sortie de maturationPhase(phase) (phases.js), ou anciens paramètres séparés
 * { signalCut, fold, bridges, cut, trim, cMove } — bornés par l'ordre biologique (boundMaturation).
 * Coupures : signal peptidase après le résidu 24 ; PC1/3 après chaque doublet basique (RR 55–56, KR 88–89) ;
 * la CPE retire ensuite RR (bout C de la chaîne B) et KR (bout C du peptide C) ; le peptide C ne s'éloigne
 * qu'une fois les deux liaisons rompues.
 * @returns {{ fold, bridges, cut: number[], hide, move, place }}
 */
export function maturationState(m = {}) {
  let s = m;
  if (!Array.isArray(m.cuts)) {
    const b = boundMaturation(m);
    const cuts = [...(b.cutBC >= 0.5 ? [CLEAVAGE_AFTER.bc] : []), ...(b.cutCA >= 0.5 ? [CLEAVAGE_AFTER.ca] : [])];
    s = { ...b, cuts, place: b.cut > 0 ? 'granule' : b.signalCut > 0 ? 'erLumen' : 'cytoplasm' };
  }
  const bc = REGIONS.find((r) => r.id === 'bcJunction').prepro, ca = REGIONS.find((r) => r.id === 'caJunction').prepro;
  const signal = REGIONS.find((r) => r.id === 'signal').prepro;
  return {
    fold: s.fold, bridges: s.bridges,
    cut: [...(s.signalCut >= 0.5 ? [signal.end] : []), ...s.cuts],
    hide: [{ from: signal.start, to: signal.end, amount: s.signalCut },
      { from: bc.start, to: bc.end, amount: s.trimBC }, { from: ca.start, to: ca.end, amount: s.trimCA }],
    move: [{ from: bc.end + 1, to: ca.end, offset: [0, 3, 2.5], amount: s.cMove }],
    place: s.place,
  };
}

/** Rôle de couleur d'un résidu selon la lentille. */
export function residueRole(code, preproPos, colorBy = 'region') {
  if (colorBy === 'region' && preproPos >= 1 && preproPos <= PREPRO_LENGTH) {
    const r = regionOf(preproPos);
    if (r && REGION_ROLE[r.id]) return REGION_ROLE[r.id];
  }
  return AA_CLASS_ROLE[aminoAcidClass(code)];
}

export function createAminoAcid(style, { code = 'G', role } = {}) {
  const cls = aminoAcidClass(code);
  if (!cls) throw new Error(`createAminoAcid : acide aminé inconnu « ${code} »`);
  const group = new THREE.Group();
  const mesh = style.mesh(aminoAcidGeometry(AA_SHAPE[cls]), role ?? AA_CLASS_ROLE[cls], aminoAcidOptions(AA_SHAPE[cls]));
  mesh.scale.setScalar(AA_RADIUS);
  group.add(mesh);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  return {
    group, mesh,
    update(state = {}) { bodyDrift(state, code.charCodeAt(0), drift, 0.02); mesh.position.copy(drift.p); mesh.quaternion.copy(drift.q); },
    pickKey: 'molecules.items.aminoAcid',
    pickables: [[mesh, 'molecules.items.aminoAcid']],
    dispose() { disposeObject(group); },
  };
}

/**
 * Conformation repliée stylisée de la proinsuline (ou préproinsuline : le peptide signal pend en ligne droite).
 * Chaînes B et A : carbones α de 1MSO agrandis pour que les perles gardent leur pas (AA_SPACING).
 */
// trace : chaînes A et B d'un monomère (nm ; défaut : insulinTrace(), centré ; un monomère de hexamerTrace() garde
// sa place dans l'hexamère) ; outward : direction de la boucle C (défaut : du centre du monomère vers B30–A1)
export function foldedProinsulin({ firstPrepro = 25, count, scale = 'real', trace, outward: outDir, loopShape = null } = {}) {
  const t = trace ?? insulinTrace(); // nm
  let sum = 0, cnt = 0;
  for (const ch of [t.A, t.B]) for (let i = 1; i < ch.length; i++) { sum += ch[i].distanceTo(ch[i - 1]); cnt++; }
  const caNm = sum / cnt; // pas moyen des Cα mesuré sur 1MSO (≈ 0,38 nm)
  // échelle réelle : 1 nm = nm(1) unités ; 'beads' : le pas des Cα devient le pas des perles
  const k = scale === 'beads' ? AA_SPACING / caNm : nm(1);
  const cs = caNm * k; // pas des Cα en unités
  const B = t.B.map((p) => p.clone().multiplyScalar(k));
  const A = t.A.map((p) => p.clone().multiplyScalar(k));
  const bReg = REGIONS.find((r) => r.id === 'bChain').prepro;
  const aReg = REGIONS.find((r) => r.id === 'aChain').prepro;
  const n = count ?? PREPRO_LENGTH - firstPrepro + 1;
  const out = [];
  // boucle C (RR + peptide C + KR) : arc qui contourne le cœur, de B30 à A1
  const b30 = B[B.length - 1], a1 = A[0];
  const centroid = [...A, ...B].reduce((acc, p) => acc.add(p), new THREE.Vector3()).multiplyScalar(1 / (A.length + B.length));
  const mid = b30.clone().add(a1).multiplyScalar(0.5);
  const outward = outDir ? outDir.clone().normalize() : mid.clone().sub(centroid).normalize();
  const side = new THREE.Vector3().crossVectors(outward, a1.clone().sub(b30)).normalize();
  const third = new THREE.Vector3().crossVectors(outward, side).normalize();
  const loopLen = aReg.start - bReg.end - 1;
  // boucle (doublets basiques + peptide C) : arc ondulé (deux vagues hors du plan) dont l'ampleur m est réglée
  // pour que sa longueur vaille ≈ 0,9 pas par liaison (perles ni superposées ni écartées en bâtonnets)
  // loopShape { skew, tilt, wave } : boucle souple irrégulière (copies d'un hexamère : pas six pétales identiques ;
  // stylisation, la boucle n'a pas de structure fixe) ; null : forme d'origine
  const { skew = 0, tilt = 0, wave = 1 } = loopShape ?? {};
  const curve = (m) => {
    const c1 = b30.clone().addScaledVector(outward, 5.8 * cs * m * (1 + 0.35 * skew)).addScaledVector(side, 3.7 * cs * m).addScaledVector(third, tilt * cs * m);
    const c2 = a1.clone().addScaledVector(outward, 5.8 * cs * m * (1 - 0.35 * skew)).addScaledVector(side, -3.7 * cs * m).addScaledVector(third, 0.5 * tilt * cs * m);
    const bz = new THREE.CubicBezierCurve3(b30, c1, c2, a1);
    return (u, out = new THREE.Vector3()) => bz.getPoint(u, out).addScaledVector(third, 1.6 * wave * cs * m * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u));
  };
  const lengthOf = (f) => { let s = 0; const a = f(0), b = new THREE.Vector3(); for (let i = 1; i <= 64; i++) { f(i / 64, b); s += a.distanceTo(b); a.copy(b); } return s; };
  const want = (loopLen + 1) * cs * 0.9;
  let lo = 0.2, hi = 3;
  for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2; if (lengthOf(curve(m)) < want) lo = m; else hi = m; }
  const fm = curve(lo);
  // abscisse curviligne : perles également espacées le long de la boucle
  const SAMPLES = 128, cum = [0], pts = [fm(0)];
  for (let i = 1; i <= SAMPLES; i++) { pts.push(fm(i / SAMPLES)); cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); }
  const loop = { getPointAt(u) {
    const target = u * cum[SAMPLES];
    let i = 1;
    while (i < SAMPLES && cum[i] < target) i++;
    return pts[i - 1].clone().lerp(pts[i], (target - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]));
  } };
  for (let i = 0; i < n; i++) {
    const pos = firstPrepro + i;
    let p;
    if (pos < bReg.start) {
      // peptide signal : prolonge la chaîne B (stylisé : il est coupé avant le repliement complet)
      const dir = B[0].clone().sub(B[1]).normalize();
      p = B[0].clone().addScaledVector(dir, (bReg.start - pos) * cs * 0.9);
    } else if (pos <= bReg.end) p = B[pos - bReg.start].clone();
    else if (pos < aReg.start) {
      const u = (pos - bReg.end) / (loopLen + 1);
      p = loop.getPointAt(u);
      p.addScaledVector(side, 0.65 * cs * noise1(u * 6, 5)).addScaledVector(outward, 0.65 * cs * noise1(u * 6 + 9, 6));
    } else p = A[pos - aReg.start].clone();
    out.push(p);
  }
  // rayon d'une perle repliée relatif à AA_RADIUS : 0,42 × le pas des Cα (perles distinctes, cf. insulin-mature.js)
  out.beadScale = scale === 'beads' ? 1 : (0.42 * cs) / AA_RADIUS;
  return out;
}

export function createPolypeptide(style, {
  sequence = SEQUENCES.preproinsulin.seq, firstPrepro = 1, path, up = [0, 1, 0], folded, spacing = AA_SPACING, seed = 81,
  opaque = false,
} = {}) {
  // opaque : perles et liaisons sans transparence résiduelle (opacité 1) ; vues au travers d'une coque claire (canal
  // Sec61), les 8 % de transparence des perles denses laissaient passer la coque, très lumineuse avant le rendu des
  // tons, et la chaîne B virait au rose (revue C5)
  const op = opaque ? { opacity: 1 } : {};
  const n = sequence.length;
  const P0 = path ? new Path(path) : straightPath([-(n - 1) * spacing / 2, 0, 0], [1, 0, 0], (n - 1) * spacing);
  const upV = new THREE.Vector3(...up);
  const prepro = (i) => (firstPrepro == null ? null : firstPrepro + i);

  const group = new THREE.Group();
  group.name = 'polypeptide';
  const body = new THREE.Group();
  group.add(body);

  // Une perle par résidu ; une InstancedMesh par forme de classe (second indice que la couleur)
  const meshes = {};
  const slot = new Array(n);
  const shapeOf = sequence.split('').map((c) => AA_SHAPE[aminoAcidClass(c)]);
  for (const sh of SHAPES) {
    const count = shapeOf.filter((s) => s === sh).length;
    if (!count) continue;
    meshes[sh] = style.instanced(aminoAcidGeometry(sh), 'chainB', count, { instanceColors: true, ...aminoAcidOptions(sh), ...op });
    meshes[sh].name = `polypeptide:${sh}`;
    meshes[sh].userData.residues = [];
    meshes[sh].userData.specBase = meshes[sh].material.uniforms?.uSpec?.value ?? 0;
    body.add(meshes[sh]);
  }
  sequence.split('').forEach((c, i) => {
    const m = meshes[shapeOf[i]];
    slot[i] = m.userData.residues.length;
    m.userData.residues.push(i);
  });
  // second indice, sans la couleur : les perles de la chaîne A sont un peu plus petites que celles de la chaîne B
  // (chaînes A et B confondues en deutéranopie, DA §2.8)
  const regionK = Array.from({ length: n }, (_, i) => (prepro(i) != null && prepro(i) >= 1 && prepro(i) <= PREPRO_LENGTH && regionOf(prepro(i)).id === 'aChain' ? A_CHAIN_BEAD : 1));
  const accentColor = instanceColor(style, 'aaCysteine');
  const ACCENT_BEAD = 1.45; // rayon relatif d'une cystéine d'un pont mise en valeur (accent)
  const colors = {
    region: sequence.split('').map((c, i) => instanceColor(style, residueRole(c, prepro(i), 'region'))),
    class: sequence.split('').map((c, i) => instanceColor(style, residueRole(c, prepro(i), 'class'))),
  };

  // Ponts disulfure (positions lues dans src/data/insulin.js)
  const bridgePairs = [];
  if (firstPrepro != null) {
    for (const b of DISULFIDES) {
      const i = b.prepro[0] - firstPrepro, j = b.prepro[1] - firstPrepro;
      if (i >= 0 && j >= 0 && i < n && j < n) bridgePairs.push({ id: b.id, i, j, index: DISULFIDES.indexOf(b) });
    }
  }
  const rodGeo = sharedGeometry('rod:unit', () => new THREE.CylinderGeometry(1, 1, 1, 10, 1).translate(0, 0.5, 0));
  // un pont = deux demi-bâtonnets, de chaque soufre vers le milieu (le pont se forme des deux côtés à la fois)
  const nRod = Math.max(1, 2 * bridgePairs.length);
  const rods = style.instanced(rodGeo, 'disulfide', nRod, { tight: true });
  const halos = style.instanced(rodGeo, 'disulfideHalo', nRod, { opacity: BRIDGE_HALO_OPACITY, tight: true });
  rods.name = 'polypeptide:disulfides';
  // dessinés après les perles, profondeur rapprochée d'un rayon de cystéine : le bâtonnet se voit sur toute sa
  // longueur entre les deux soufres au lieu de rester caché dans les perles (revue D5 passe 2)
  rods.renderOrder = halos.renderOrder = 0.4;
  // (décalage en unités de la vue : échelle du monde lue au rendu, matrices à jour)
  for (const m of [rods, halos]) {
    m.userData.bias = 0;
    m.onBeforeRender = () => { const u = m.material.uniforms?.uDepthBias; if (u) u.value = m.userData.bias * _bs.setFromMatrixScale(m.matrixWorld).x; };
  }
  body.add(rods, halos);

  // Liaisons entre perles : fin bâtonnet de la couleur du squelette (perles « enfilées »)
  const links = style.instanced(rodGeo, 'chainB', Math.max(1, n - 1), { instanceColors: true, ...DENSE, ...op });
  links.name = 'polypeptide:links';
  body.add(links);

  const pos = Array.from({ length: n }, () => new THREE.Vector3());
  const scale = new Float32Array(n);  // visibilité 0..1
  const size = new Float32Array(n);   // rayon relatif (tunnel, repliement)
  const foldedBead = folded?.beadScale ?? 1;
  const fr = newFrame();
  const tmp = new THREE.Vector3(), d = new THREE.Vector3(), sc = new THREE.Vector3();
  const q = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const drift = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  let cur = {};
  // mode capture (src/ui/capture.js) : état courant relu pour une mise en évidence propre à la vidéo
  group.userData.polypeptide = { update: (st) => update(st), get state() { return cur; } };

  function layout(state) {
    const P = state.path ? new Path(state.path) : P0;
    const visible = Math.min(n, state.visible ?? n);
    const last = visible - 1;
    const shift = state.shift ?? 0;
    const cAnchor = state.anchor === 'cTerminus';
    const fold = folded ? smooth01(state.fold ?? 0) : 0;
    const amp = (state.wiggle ?? 0.02) * (state.motion ?? 1);
    const time = state.time ?? 0;
    const tun = cAnchor ? state.tunnel : null;
    const beadK = state.beadScale ?? 1; // taille des perles (1 : défaut ; < 1 : chaîne repliée plus lisible)
    // head : les `head` derniers résidus (au PTC, avant l'entrée du tunnel) gardent le pas et la taille normaux
    const hStep = tun?.headSpacing ?? spacing;
    const head = tun ? Math.min(tun.head ?? 0, tun.capacity - 1, Math.floor(tun.length / hStep)) : 0;
    const tStep = tun ? (tun.length - head * hStep) / Math.max(1, tun.capacity - head) : spacing;
    const kTun = Math.min(1, 0.35 + tStep / spacing);
    for (let i = 0; i < n; i++) {
      let s, k = 1;
      if (tun) {
        // compactage dans le tunnel : les `capacity` derniers résidus occupent `length` unités
        const j = last - i + shift;
        if (j <= head) s = j * hStep;
        else if (j <= tun.capacity) { s = head * hStep + (j - head) * tStep; k = kTun + (1 - kTun) * clamp01(head + 1 - j); } else s = tun.length + (j - tun.capacity) * spacing;
      } else s = (cAnchor ? last - i + shift : i - shift) * spacing;
      frameAt(P, s, upV, fr);
      pos[i].copy(fr.p);
      size[i] = k;
      if (fold > 0) { pos[i].lerp(folded[i], fold); size[i] = k + (foldedBead - k) * fold; }
      size[i] *= beadK * (state.colorBy === 'class' ? 1 : regionK[i]);
      if (amp > 0) {
        const u = i * 0.5 + time * 0.15;
        pos[i].x += amp * noise1(u, seed); pos[i].y += amp * noise1(u + 17, seed); pos[i].z += amp * noise1(u + 33, seed);
      }
      scale[i] = clamp01(visible - i);
    }
    const pp = (i) => prepro(i);
    for (const h of state.hide ?? []) {
      const k = 1 - clamp01(h.amount ?? 1);
      for (let i = 0; i < n; i++) if (pp(i) >= h.from && pp(i) <= h.to) scale[i] *= k;
    }
    for (const m of state.move ?? []) {
      const k = smooth01(m.amount ?? 1);
      tmp.set(...m.offset).multiplyScalar(k);
      for (let i = 0; i < n; i++) if (pp(i) >= m.from && pp(i) <= m.to) pos[i].add(tmp);
    }
  }

  let cutAfter = new Set();
  // tronçons grisés (dim) : entrée la plus forte pour le résidu i ; desat : part du gris à amount = 1 (défaut 1),
  // dark : baisse de luminance à amount = 1 (défaut 0 : même clarté)
  const dimOf = (i) => { let best = null, k = 0; for (const h of cur.dim ?? []) if (prepro(i) >= h.from && prepro(i) <= h.to && clamp01(h.amount ?? 1) > k) { k = clamp01(h.amount ?? 1); best = h; } return best; };
  const tint = (c, h) => (h ? _dc.copy(c).lerp(greyOf(c, _dg), clamp01(h.amount ?? 1) * (h.desat ?? 1)).multiplyScalar(1 - (h.dark ?? 0) * clamp01(h.amount ?? 1)) : c);
  function update(state = {}) {
    cur = state;
    cutAfter = new Set(state.cut ?? []);
    bodyDrift(state, seed, drift, 0.012);
    body.position.copy(drift.p);
    body.quaternion.copy(drift.q);
    layout(state);
    const lens0 = state.colorBy === 'class' ? colors.class : colors.region;
    // reflet net des perles polaires (fini « lisse ») : indice de la lentille « chimie » (§2.5) ; en lentille des
    // segments, presque éteint : il blanchissait la chaîne A à l'écran (chroma × 0,6 ; revue C6 C10-07)
    const specK = state.colorBy === 'class' ? 1 : REGION_SPEC;
    for (const m of Object.values(meshes)) { const u = m.material.uniforms?.uSpec; if (u) u.value = m.userData.specBase * specK; }
    const acc = state.accent?.length ? new Set(state.accent) : null;
    const lens = acc ? lens0.map((c, i) => (acc.has(prepro(i)) ? accentColor : c)) : lens0;
    // second indice, sans la couleur : cystéines d'un pont (accent) plus grosses (jaune soufre confondu avec les
    // chaînes en deutéranopie, revue D5)
    const accK = (i) => (acc?.has(prepro(i)) ? state.accentScale ?? ACCENT_BEAD : 1);
    for (let i = 0; i < n; i++) {
      const m = meshes[shapeOf[i]];
      if (scale[i] <= 0) hideInstance(m, slot[i]);
      else setInstance(m, slot[i], pos[i], qi.identity(), AA_RADIUS * size[i] * scale[i] * accK(i));
      m.setColorAt(slot[i], tint(lens[i], dimOf(i)));
      if (i + 1 < n) {
        const k = Math.min(scale[i], scale[i + 1]);
        // liaison peptidique rompue (PC1/3) : plus de bâtonnet entre i et i + 1
        if (k <= 0 || cutAfter.has(prepro(i))) { hideInstance(links, i); continue; }
        d.subVectors(pos[i + 1], pos[i]);
        const len = d.length();
        q.setFromUnitVectors(Y, d.multiplyScalar(1 / Math.max(len, 1e-6)));
        // liaison étirée (au-delà de ≈ 1,2 diamètre de perle entre surfaces) : bâtonnet aminci, fil plutôt que tige
        // (revue C5 passe 3)
        const sz = Math.min(size[i], size[i + 1]), gap = len / (2 * AA_RADIUS * sz);
        const lr = AA_RADIUS * 0.28 * k * sz * (gap > 2.2 ? Math.max(0.4, (2.2 / gap) ** 1.2) : 1);
        setInstance(links, i, pos[i], q, sc.set(lr, len, lr));
        links.setColorAt(i, tint(lens[i], dimOf(i)));
      }
    }
    for (const m of Object.values(meshes)) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    links.instanceMatrix.needsUpdate = true;
    links.instanceColor.needsUpdate = true;
    // ponts disulfure
    const br = state.bridges ?? 0;
    const fold = folded ? smooth01(state.fold ?? 0) : 0;
    let bias = 0;
    bridgePairs.forEach((b, k) => {
      d.subVectors(pos[b.j], pos[b.i]);
      const len = d.length();
      // un pont ne se forme que sur la chaîne repliée, entre cystéines proches (≤ ~2 perles)
      const bead = AA_RADIUS * Math.min(size[b.i], size[b.j]);
      const near = 1 - smooth01((len - 4 * bead) / (4 * bead));
      const a = Math.min(clamp01((Array.isArray(br) ? br[b.index] : br) ?? 0), fold) * near * Math.min(scale[b.i], scale[b.j]);
      if (a <= 0.01 || len > 2 * AA_SPACING) { for (const m of [rods, halos]) { hideInstance(m, 2 * k); hideInstance(m, 2 * k + 1); } return; }
      d.multiplyScalar(1 / Math.max(len, 1e-6));
      // rayon : part fixe du rayon des cystéines (accent compris), ≥ 0,35 × leur diamètre ; formation : les deux
      // moitiés poussent de chaque soufre vers le milieu (fonction de a, donc du temps)
      const cys = AA_RADIUS * Math.min(size[b.i] * accK(b.i), size[b.j] * accK(b.j));
      const r = cys * BRIDGE_RADIUS * Math.max(1, (state.bridgeWidth ?? 1) / BRIDGE_REF_WIDTH) * (0.6 + 0.4 * a);
      const half = 0.5 * len * smooth01(a);
      bias = Math.max(bias, cys * BRIDGE_BIAS);
      for (const [h, from, dir] of [[0, pos[b.i], 1], [1, pos[b.j], -1]]) {
        q.setFromUnitVectors(Y, _bd.copy(d).multiplyScalar(dir));
        setInstance(rods, 2 * k + h, from, q, sc.set(r, half, r));
        setInstance(halos, 2 * k + h, from, q, sc.set(r * BRIDGE_HALO_WIDTH, half, r * BRIDGE_HALO_WIDTH));
      }
    });
    rods.userData.bias = halos.userData.bias = bias;
    // bridgeGlow (0..1) : éclat des ponts (molécule de contexte atténuée : ses ponts ne brillent pas plus qu'elle)
    for (const m of [rods, halos]) { const u = m.material.uniforms?.uGain; if (u) u.value = state.bridgeGlow ?? 1; }
    if (!bridgePairs.length) { hideInstance(rods, 0); hideInstance(halos, 0); }
    rods.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
  }

  function residuePosition(i, state = cur, out = new THREE.Vector3()) {
    layout(state);
    return out.copy(pos[Math.max(0, Math.min(n - 1, Math.round(i)))]).applyQuaternion(body.quaternion).add(body.position);
  }
  update({});

  // pastille de « Dans la scène » : couleur de la région nommée par la clé (lentille par défaut)
  const legendRoleOf = (key) => (key === 'molecules.items.bondedCysteine' ? 'aaCysteine' : REGION_ROLE[/^molecules\.items\.region\.(\w+)$/.exec(key)?.[1]] ?? null);
  for (const m of Object.values(meshes)) m.userData.legendRoleOf = legendRoleOf;
  const keyFor = (mesh) => (id) => {
    const i = mesh.userData.residues[id];
    const pp = prepro(i);
    // cystéine pontée teintée (accent) : son entrée propre dans « Dans la scène »
    if (cur.accent?.includes(pp)) return 'molecules.items.bondedCysteine';
    if (pp != null && pp >= 1 && pp <= PREPRO_LENGTH) return `molecules.items.region.${regionOf(pp).id}`;
    return 'molecules.items.polypeptide';
  };
  return {
    group, length: n, bridgePairs,
    update, residuePosition,
    anchors(state = cur) {
      layout(state);
      let first = 0, lastV = 0;
      while (first < n - 1 && scale[first] <= 0) first++;
      for (let i = 0; i < n; i++) if (scale[i] > 0) lastV = i;
      return { nTerminus: residuePosition(first, state), cTerminus: residuePosition(Math.max(first, lastV), state), first, last: Math.max(first, lastV) };
    },
    pickKey: 'molecules.items.polypeptide',
    pickables: [...Object.values(meshes).map((m) => [m, keyFor(m)]), [rods, 'molecules.items.disulfide']],
    dispose() { disposeObject(group); },
  };
}
