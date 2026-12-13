// Outils communs aux chapitres 7 et 8 : « Dans la scène » (picking), décor, étiquettes et bandeau de séquence.
import * as THREE from 'three';
import { smoothstep } from '../core/math.js';
import { SEQUENCES, MRNA, REGIONS } from '../data/insulin.js';
import { REGION_ROLE } from '../molecules/index.js';
import { L, W, N, EXIT, chP, CAP, SIGNAL, codon, pCenter, trnaFor, aligned, STOP_N, LAST_N, SIGNAL_REGIONS, RIB } from './er-scene.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fade = (s, a, b, w = 0.5) => smoothstep(a, a + w, s) * (1 - smoothstep(b - w, b, s));
const narrowOf = (ctx) => (ctx.camera.camera?.aspect ?? 1.6) < 1;

/** Inscrit les molécules de la scène dans « Dans la scène » (comme le chapitre 6, plus les acteurs du RE). */
export function registerErPicking(ctx, sc, getCs) {
  for (const [o, k] of sc.rna.pickables) {
    if (k === 'molecules.items.intron') continue;
    if (typeof k === 'function') ctx.picking.register(o, () => 'molecules.items.mrna', { roleKey: k });
    else ctx.picking.register(o, k);
  }
  for (const [o, k] of sc.rib.pickables) ctx.picking.register(o, k);
  for (const t of sc.trnas.values()) for (const [o, k] of t.pickables) ctx.picking.register(o, k);
  for (const [o, k] of sc.ef2.pickables) ctx.picking.register(o, k);
  // chaîne : une entrée par segment (peptide signal, chaîne B, peptide C, chaîne A…) d'après les résidus réellement
  // dans le cadre, tunnel compris (ils y sont dessinés à la couleur de leur région ; revue C5)
  for (const [o, k] of sc.chain.pickables) ctx.picking.register(o, k);
  ctx.picking.register(sc.ptc, 'molecules.items.ptc');
  for (const k of ['srp', 'erf1', 'erf3', 'sec61', 'sr', 'spc']) if (sc[k]) for (const [o, key] of sc[k].pickables) ctx.picking.register(o, key);
  if (sc.er) for (const [o, key] of sc.er.pickables) ctx.picking.register(o, key);
  if (sc.plug) ctx.picking.register(sc.plug, 'molecules.items.sec61');
  for (const m of sc.gateRods ?? []) ctx.picking.register(m, 'molecules.items.sec61');
}

/** Décor (foule) : rien dans la membrane ni au-delà, côté lumière (la membrane s'approche à travers cette zone). */
export function erDecor(ctx, views, seed, { lumen = false } = {}) {
  const asp = ctx.camera.camera?.aspect ?? 1.6;
  const R = 60;
  const side = lumen ? -1 : 1;
  // demi-espace approché par une grande sphère : côté lumière (cytosol : lumen = false) ou côté cytosol
  const half = chP(0, 0, side * (R - 0.6) + (lumen ? 0 : 0)).toArray();
  const avoid = [
    { center: half, radius: R },
    { center: W(v3(0, 1.5, 0)).toArray(), radius: 6 },
    { center: EXIT.toArray(), radius: 3 },
    ...(lumen ? [] : [{ center: [RIB.x - 8, -3, 2], radius: 5 }]),
  ];
  return ctx.style.createDecor({ seed, center: chP(0, 0, lumen ? 3 : -4).toArray(), crowd: lumen ? 50 : 90, views, foreground: asp < 1 ? 0 : 1, avoid });
}

// ── Étiquettes ────────────────────────────────────────────────────────────────────────────────────────────────
const ON_CHAIN = 'chainB';
const ON_RNA = 'mrna|baseA|baseU|baseC|baseG';
const ON_TRNA = 'trna|baseA|baseU|baseC|baseG|aaHydrophobic|aaPolar|aaBasic|aaAcidic|aaCysteine|chainB';
const SRP_BODY = v3(1.44, 0.13, 0.6); // repère de la SRP : milieu de l'ARN 7SL
/** Milieu d'une région de la préproinsuline (src/data). */
const mid = (id) => { const r = REGIONS.find((x) => x.id === id).prepro; return Math.round((r.start + r.end) / 2); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const ER_SLICE_X = -1.6; // ancre « Membrane du RE » sur le voile de la tranche, à gauche du translocon

/**
 * Spécifications des étiquettes : texte, ancre (monde) et options ; une étiquette n'est dessinée que si son ancre
 * existe (objet visible). k : chapitre (clés i18n chapters.<k>.labels).
 */
function specs(ctx, b, k) {
  const tr = ctx.t, pal = ctx.style.palette, narrow = narrowOf(ctx);
  const { sc, st, cs, ms } = b;
  const off = st.off;
  const outN = Math.max(0, cs.visible + cs.shift - CAP);       // résidus sortis du tunnel
  const res = (p, out) => (p >= 1 && p <= cs.visible && p <= outN + 0.5 ? sc.chain.residuePosition(p - 1, cs, out) : null);
  const nt = (i, out) => sc.rna.group.localToWorld(sc.rna.nucleotidePosition(i, ms, out));
  const L_ = (key, params) => tr(`chapters.${k}.labels.${key}`, params);
  const srpOn = sc.srp?.group.visible;
  const at = (o, local) => (o?.group.visible ? o.group.localToWorld(local.clone()) : null);
  const el = st.el;
  return {
    // (mêmes ancres et décalages qu'à la fin du chapitre 6 : les étiquettes continuent au raccord)
    signal: () => res(Math.round(SIGNAL.end / 2), _a) && { p: _a, text: tr('chapters.elongation.labels.signal', { from: String(SIGNAL.start), to: String(SIGNAL.end) }), o: { dx: 64, dy: -36, expect: ON_CHAIN } },
    exit: () => ({ p: W(L.tunnelExit), text: tr('chapters.elongation.labels.tunnelExit'), o: { kind: 'tag', dx: -60, dy: 40, expect: `ribosome60S|${ON_CHAIN}` } }),
    nTerm: () => res(1, _a) && cs.visible > 0 && { p: sc.chain.anchors(cs).nTerminus, text: tr('chapters.elongation.labels.nTerminus'), o: { kind: 'end', dx: -30, dy: -30, color: pal.signalPeptide, expect: ON_CHAIN } },
    srp: () => srpOn && { p: at(sc.srp, SRP_BODY), text: L_('srp'), o: { dx: narrow ? 40 : 90, dy: -46, expect: 'srp' } },
    // (ancre sur la SRP juste à côté du domaine M : le peptide signal tenu cache le domaine lui-même)
    m: () => srpOn && { p: at(sc.srp, v3(0.61, 0.13, 0.19)), text: L_('srp54'), o: { dx: narrow ? -40 : -100, dy: -40, expect: 'srp' } },
    // (écran étroit : nom court, le long nom traversait la 60S et l'ARNt ; revue C5 passe 3)
    alu: () => srpOn && { p: at(sc.srp, sc.srp.anchors.alu), text: L_(narrow ? 'aluShort' : 'alu'), o: { dx: narrow ? 30 : 60, dy: narrow ? -40 : -70, expect: 'srp' } },
    aEmpty: () => sc.rna.group.visible && { p: nt(pCenter(el.k + 2), _b), text: L_('aSiteEmpty', { codon: codon(el.k + 2).rnaCodon }), o: { kind: 'tag', dx: -60, dy: 46, expect: ON_RNA } },
    er: () => sc.er && { p: chP(-2.8, 0.4, -0.45, off), text: L_('erMembrane'), o: { dx: -40, dy: -50, expect: 'erMembrane' } },
    // (même membrane, de l'autre côté du translocon : à gauche, l'ancre sort du gros plan du canal ; revue D5 passe 2)
    er2: () => sc.er?.sliceAt && { p: sc.er.group.localToWorld(sc.er.sliceAt(ER_SLICE_X, _b)), text: L_('erMembrane'), o: { dx: 30, dy: 60, expect: 'erMembrane' } },
    sr: () => sc.sr?.group.visible && { p: at(sc.sr, v3(0.5, 0.6, 0.1)), text: L_('srpReceptor'), o: { dx: narrow ? 40 : 100, dy: -40, expect: 'srpReceptor' } },
    srp54: () => srpOn && { p: at(sc.srp, sc.srp.anchors.ng), text: L_('srp54Gtp'), o: { dx: narrow ? -40 : -110, dy: 40, expect: 'srp' } },
    // (ancre sur le corps de la SRP (ARN 7SL), visible hors de Sec61 : le domaine NG passe derrière Sec61 ; revue C5)
    // (D4 : près du domaine M, comme « La SRP repart » ; le corps sort de l'image quand la SRP part)
    gtp: () => srpOn && { p: at(sc.srp, v3(0.61, 0.13, 0.19)), text: L_('gtpHydrolysed'), o: { kind: 'tag', dx: narrow ? -20 : 110, dy: 52, expect: 'srp|srpReceptor' } },
    sec61: () => sc.sec61 && { p: chP(-0.5, -0.15, 0.1, off), text: L_('sec61'), o: { dx: narrow ? -50 : -110, dy: -30, expect: 'sec61' } },
    // (ancre sur le domaine NG, côté membrane : le corps, en partant, passe derrière la 60S)
    // (domaine M de SRP54, qui a lâché le peptide signal : le trait ne finit pas sur lui)
    // (ancre sur le domaine Alu, hors de Sec61, étiquette à droite ; revue C5 passe 3)
    // (D4 : la SRP part plus tôt et en courbe ; le domaine Alu passait sous le bas de l'image, l'étiquette ne
    // s'affichait plus : ancre près du domaine M, qui reste le plus longtemps dans l'image, pastille au-dessus)
    srpLeave: () => srpOn && { p: at(sc.srp, v3(0.61, 0.13, 0.19)), text: L_('srpLeaves'), o: { kind: 'tag', dx: narrow ? 40 : 100, dy: -30, expect: 'srp' } },
    gate: () => sc.sec61 && { p: chP(0.62, 0.05, 0.05, off), text: L_('lateralGate'), o: { dx: narrow ? 50 : 110, dy: -20, expect: `sec61|erMembrane|${ON_CHAIN}` } },
    // (ancre près de l'extrémité N, côté cytosol ; pendant l'insertion, elle passe derrière la coque translucide
    // de Sec61, vue au travers : le rayon peut la toucher)
    // (étiquette sous l'ancre ; au-dessus, elle chevauchait « Porte latérale » et s'estompait de 303,6 à
    // 308 s ; D4. Rayon attendu sur le peptide signal lui-même)
    signalIn: () => res(SIGNAL_REGIONS.n.from + 1, _a) && { p: _a, text: L_('signalLoop'), o: { dx: narrow ? 50 : 120, dy: narrow ? 80 : 70, expect: `signalPeptide|${ON_CHAIN}|sec61` } },
    // (ancre au bout du bouchon côté −G, hors de l'amas du peptide signal qui en couvre le milieu ; étiquette en haut
    // à gauche, le trait ne traverse pas les perles ; D4)
    plug: () => sc.plug?.visible && { p: sc.plug.localToWorld(_b.set(0, -0.19, 0)), text: L_('plug'), o: { kind: 'tag', dx: -90, dy: -36, expect: 'sec61' } },
    lumen: () => sc.er && { p: chP(-2.4, 0.3, 2.0, off), text: L_('lumen'), o: { kind: 'tag', dx: 0, dy: 0, expect: '' } },
    // (côté porte latérale, hors du panneau de texte)
    cytosol: () => sc.er && { p: chP(2.6, 0.3, -1.4, off), text: L_('cytosol'), o: { kind: 'tag', dx: 0, dy: 0, expect: '' } },
    chainIn: () => res(SIGNAL.end + Math.max(3, Math.floor((outN - SIGNAL.end) / 2)), _a) && { p: _a, text: L_('chainInLumen'), o: { dx: narrow ? 50 : 100, dy: -40, expect: `${ON_CHAIN}|sec61` } },
    // chapitre 8
    // (ancre sur la 3e base du codon, la plus éloignée de l'ARNt du site P)
    stop: () => sc.rna.group.visible && { p: nt(pCenter(STOP_N) + 1, _b), text: L_('stopCodon', { codon: codon(STOP_N).rnaCodon }), o: { kind: 'tag', dx: 50, dy: 54, expect: ON_RNA } },
    trnaP: () => { const t = sc.trnas.get(LAST_N); return t?.group.visible && { p: t.group.localToWorld(t.anchor('elbow', undefined, _b)), text: L_(st.release >= 0.5 ? 'trnaFree' : 'trnaChain', { aa: codon(LAST_N).aa3, anticodon: aligned(trnaFor(LAST_N).mature) }), o: { dx: narrow ? -100 : -170, dy: narrow ? -40 : -70, expect: ON_TRNA } }; },
    // (ancre sur le domaine qui lit le codon stop, au site A : eRF3 ne le cache pas)
    erf1: () => sc.erf1?.group.visible && { p: at(sc.erf1, v3(0, 0.25, 0)), text: L_('erf1'), o: { dx: narrow ? 50 : 110, dy: 40, expect: 'erf1' } },
    erf3: () => sc.erf3?.group.visible && st.erf.off3 < 0.8 && { p: at(sc.erf3, v3(0, 0, 0)), text: L_('erf3'), o: { dx: narrow ? 50 : 110, dy: 34, expect: 'erf3' } },
    ggq: () => sc.ptc.visible && { p: sc.ptc.getWorldPosition(_b), text: L_('ggq'), o: { dx: -110, dy: -50, expect: `rrna|erf1|${ON_CHAIN}` } },
    // (sur l'extrémité C, qui coulisse dans le tunnel puis dans le canal)
    released: () => cs.visible > 0 && { p: sc.chain.anchors(cs).cTerminus, text: L_('released'), o: { kind: 'tag', dx: narrow ? 40 : 90, dy: 30, expect: `${ON_CHAIN}|ribosome60S|sec61` } },
    // (écran étroit : ancre plus haut sur la 40S, qui descend vers le panneau en partant)
    subunits: () => sc.rib.group.visible && { p: sc.rib.small.localToWorld(narrow ? v3(0.3, 0.1, 0.6) : v3(0, -0.9, 0.3)), text: L_('subunits'), o: { dx: narrow ? 40 : 90, dy: narrow ? 20 : 40, expect: 'ribosome40S|mrna' } },
    large60S: () => sc.rib.group.visible && { p: sc.rib.large.localToWorld(v3(0.2, 2.4, 0.4)), text: L_('large60S'), o: { dx: narrow ? -40 : -100, dy: -40, expect: 'ribosome60S' } },
    // (ancre dans la région h, dans la porte latérale : visible dans le plan de la coupure ; coupé, étiquette
    // au-dessus : l'étiquette de la coupure est en dessous, et le bord droit est proche ; revue C5)
    signalMembrane: () => res(SIGNAL_REGIONS.h.from + 4, _a) && { p: _a, text: L_(st.cut ? 'signalCut' : 'signalInMembrane'), o: st.cut ? { dx: narrow ? -30 : -70, dy: -70, expect: ON_CHAIN + '|sec61' } : { dx: narrow ? 40 : 100, dy: 40, expect: ON_CHAIN + '|sec61' } },
    incoming: () => { const t = sc.trnas.get(el.k + 1); return t?.group.visible && el.arrive > 0.3 && { p: t.group.localToWorld(t.anchor('elbow', undefined, _b)), text: tr('chapters.elongation.labels.trna', { aa: codon(el.k + 1).aa3, anticodon: aligned(trnaFor(el.k + 1).mature) }), o: { dx: narrow ? 40 : 110, dy: narrow ? 74 : -38, expect: ON_TRNA } }; },
    // (ancre sur la tête, du côté opposé au site actif : la chaîne passe devant le site actif)
    // (écran étroit : ancre plus bas sur le complexe, que la chaîne B ne masque pas ; revue C5)
    spc: () => sc.spc?.group.visible && { p: at(sc.spc, narrow ? v3(-0.55, -0.65, -0.2) : v3(-0.25, -0.65, -0.2)), text: L_('signalPeptidase'), o: { dx: narrow ? -20 : -60, dy: narrow ? -90 : 80, expect: 'signalPeptidase' } },
    cutSite: () => res(SIGNAL.end + 1, _a) && { p: _a, text: L_('cutSite', { a: codon(SIGNAL.end).aa3, ia: String(SIGNAL.end), b: codon(SIGNAL.end + 1).aa3, ib: String(SIGNAL.end + 1) }), o: { kind: 'tag', dx: narrow ? -30 : 90, dy: narrow ? 125 : 80, expect: ON_CHAIN + '|signalPeptidase' } },
    // (écran étroit : ancre sur le flanc de la chaîne B, le haut de l'anneau passe sous la note d'échelle)
    // (écran étroit : ancre sur le peptide C, en haut de la boucle, étiquette vers l'intérieur : loin de « Chaîne B »)
    proinsulin: () => res(narrow ? mid('cPeptide') : 60, _a) && { p: _a, text: L_('proinsulin', { n: String(LAST_N - SIGNAL.end) }), o: { dx: narrow ? 30 : 110, dy: narrow ? 50 : -40, expect: ON_CHAIN } },
    // (extrémités : marques de part et d'autre de l'anneau, hors des perles et du canal)
    nPhe: () => res(SIGNAL.end + 1, _a) && { p: _a, text: L_('nEnd', { aa: codon(SIGNAL.end + 1).aa3 }), o: { kind: 'end', dx: narrow ? -50 : -90, dy: -24, color: pal[REGION_ROLE[codon(SIGNAL.end + 1).region]], expect: ON_CHAIN } },
    cAsn: () => res(LAST_N, _b) && { p: _b, text: L_('cEnd', { aa: codon(LAST_N).aa3 }), o: { kind: 'end', dx: narrow ? 50 : 90, dy: -24, color: pal[REGION_ROLE[codon(LAST_N).region]], expect: ON_CHAIN } },
    // noms des chaînes B et A sur la proinsuline (milieu de chaque région, numérotation préproinsuline)
    chainBName: () => res(mid('bChain'), _a) && { p: _a, text: L_('chainB'), o: { dx: narrow ? -40 : -90, dy: -40, expect: ON_CHAIN } },
    chainAName: () => res(mid('aChain'), _a) && { p: _a, text: L_('chainA'), o: { dx: narrow ? 40 : 90, dy: 40, expect: ON_CHAIN } }, // (toute la chaîne : un seul maillage, rôle chainB)
  };
}

/** Dessine les étiquettes dont la fenêtre (WIN, secondes du chapitre) contient s. */
export function erLabels(ctx, b, s, WIN, k, alias = {}) {
  const sp = specs(ctx, b, k);
  for (const [key, w] of Object.entries(WIN)) {
    const a = fade(s, w[0], w[1]);
    const f = sp[alias[key] ?? key];
    if (a <= 0 || !f) continue;
    const r = f();
    if (!r || !r.p) continue;
    ctx.overlay.label(r.p, r.text, { ...r.o, alpha: a });
  }
}

// ── Bandeau : ARNm, anticodons (3′→5′), chaîne ; sites E, P, A ; « stop » au site A ───────────────────────────
export function erBand(ctx, b) {
  const tr = ctx.t, pal = ctx.style.palette, narrow = narrowOf(ctx);
  const st = b.st, el = st.el;
  const H = narrow ? 4 : 8;
  const pos = pCenter(el.k) + el.translocate;
  const c = Math.floor(pos + 1e-6);
  const cols = Array.from({ length: 2 * H + 2 }, (_, i) => c - H + i);
  const seq = SEQUENCES.mrna.seq;
  const acRow = cols.map(() => ' ');
  const put = (n) => { const a = aligned(trnaFor(n).mature); for (let i = 0; i < 3; i++) { const col = pCenter(n) - 1 + i - (c - H); if (col >= 0 && col < cols.length) acRow[col] = a[i]; } };
  const gone = st.gone >= 0.5;
  if (!gone) {
    if (el.eExit < 0.5 && trnaFor(el.k)) put(el.k);
    if (el.arrive >= 0.999 && el.k + 1 < STOP_N) put(el.k + 1);
  }
  const chainRow = cols.map(() => ' '), chainCol = cols.map(() => null);
  // chaîne libérée (liaison à l'ARNt hydrolysée) : plus de chaîne sur l'ARNt du site P (revue C5 passe 3)
  const freed = (st.release ?? 0) >= 0.5;
  for (let n = 1; n <= (freed ? 0 : el.chain); n++) {
    const col = pCenter(n) - (c - H);
    if (col >= 0 && col < cols.length) { chainRow[col] = codon(n).aa1; chainCol[col] = pal[REGION_ROLE[codon(n).region]]; }
  }
  const aN = el.k + 1 + (el.translocate >= 3 ? 1 : 0);
  const stopAtA = aN === STOP_N;
  ctx.overlay.sequence({
    rows: [
      { label: tr('chapters.elongation.seq.mrna'), five: '5′', three: '3′', color: pal.mrna, letters: cols.map((i) => (i >= 0 && i < seq.length ? seq[i] : ' ')) },
      { label: tr('chapters.elongation.seq.anticodons'), five: '3′', three: '5′', color: pal.trna, letters: acRow },
      { label: tr('chapters.elongation.seq.chain'), five: 'N', three: 'C', color: pal[REGION_ROLE[codon(Math.max(1, el.chain)).region]], letters: chainRow, plain: true, colors: chainCol },
    ],
    cursor: H + 2, cursorSpan: 3, scroll: pos - c,
    mark: -1,
    // codon au site A pour la table du code génétique : celui du cadre de la bande, le suivant dès
    // mi-translocation ; au stop : aucun ARNt, facteur de terminaison
    codon: { codon: codon(Math.min(STOP_N, el.k + 1 + (el.translocate >= 1.5 ? 1 : 0))).rnaCodon, site: 'A' },
    // eRF1 au site A (codon stop) : nommé dans la rangée des anticodons, où il prend la place d'un ARNt
    fills: !gone && st.erf && st.erf.arrive >= 0.9 && st.erf.leave < 0.5 ? [{ row: 1, col: H + 2, span: 3, text: tr('chapters.elongation.seq.erf1') }] : [],
    sites: [['siteE', H - 4], ['siteP', H - 1], [stopAtA ? 'stop' : 'siteA', H + 2]].map(([key, col]) => ({ col, span: 3, text: tr(`chapters.elongation.seq.${key}`) })),
  });
}
export { MRNA };
