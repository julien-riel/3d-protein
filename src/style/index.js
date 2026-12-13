/**
 * Style du site : variante 09 « Synthèse douce » (docs/DIRECTION-ARTISTIQUE.md fait foi).
 *
 * Les chapitres et les molécules ne créent jamais leurs couleurs ni leurs matériaux : ils les
 * demandent ici par RÔLE moléculaire. Changer de direction artistique ne touche que ce dossier.
 *
 * ─── API ──────────────────────────────────────────────────────────────────────────────────────
 *   import { style } from '../style/index.js';
 *
 *   style.palette                      { rôle: '#hex' } — palette finale (§2), lecture seule
 *   style.roleClass(rôle)              'actor' | 'shell' | 'glow' | 'membrane' | 'decor' | 'particle'
 *   style.color(rôle, { emphasis })    THREE.Color (espace de travail linéaire) pour setColorAt()
 *   style.material(rôle, options)      THREE.ShaderMaterial « gelée » réglé pour ce rôle
 *   style.mesh(géométrie, rôle, options)               THREE.Mesh prêt à l'emploi (ordre de dessin réglé)
 *   style.instanced(géométrie, rôle, nombre, options)  THREE.InstancedMesh prêt à l'emploi
 *   style.createDecor(options)         foule + neige marine du lieu ({ group, update(s, motion), dispose() })
 *   style.shapes                       { blobGeometry, membraneGeometry, ringGeometry } formes bosselées
 *   style.places                       ambiances par lieu (§4) : nucleus, pore, cytoplasm, erLumen, golgi, granule, blood
 *   style.ui                           couleurs de l'interface (§7.2)
 *   style.lightDir                     direction de la lumière unique, en espace vue (§3.3)
 *   style.quality                      { decorScale } réglé par la qualité adaptative (lecture seule)
 *   style.setHighlight(objet, valeur)  repère #FFD166 (§7.2) sur un objet et ses enfants : 0 rien,
 *                                      ~0,5 survol, 1 sélection (appelé par l'application, pas par les chapitres)
 *   style.setPresence(objet, k)        fondu d'apparition (0..1) d'un objet et de ses enfants (application)
 *   style.setContext(objet, k)         atténuation de contexte (0..1) d'une masse qui n'est pas le sujet de l'étape (chapitres)
 *
 * Socle (déterminisme, lueurs) :
 *   - InstancedMesh : sphère englobante recalculée des instances (clé du tri des transparents), jamais figée.
 *   - Lueurs (classe glow) : corps sous le seuil du bloom (cap 0,62), seul un noyau face à la caméra le
 *     passe (peak 1,9, GLOW_EDGE) ; pas de reflet. Voile de lueur (opacity < classe) : sans écriture de profondeur.
 *   - Enveloppes : plafond 0,57 (couches empilées sous le seuil).
 *
 * Ajouts rétrocompatibles (revue 3) :
 *   - Bloom : seuil 0,75 (genou 0,1), intensité 0,8 ; plafond des acteurs 0,62 ; reflet doux plafonné.
 *   - Option relief ; rôle dibasic ; réglages propres à aaHydrophobic (mat) et aaPolar (lisse).
 *   - setHighlight : survol (valeur < 0,75) contour de 1,5 px, sélection (valeur >= 0,75) 2,5 px, #FFD166 plein.
 *
 * Ajouts rétrocompatibles (revue 2) :
 *   - Couleurs claires : le centre éclairé s'affiche à l'hex du rôle (clarté OKLab ajustée à teinte et
 *     chroma constantes, sous le seuil du bloom), calculé dans le shader : vaut aussi pour les couleurs
 *     par instance (instanceColors + setColorAt), sans réglage.
 *   - Options dense et bilayer (ci-dessous) ; style.setPresence(objet, k).
 *   - setHighlight : contour #FFD166 en espace écran (l'objet garde sa couleur). LIMITE : pas de repère
 *     par instance ; sur un InstancedMesh, le contour entoure toutes les instances.
 *   - Membranes (membraneGeometry) : bords de calotte fondus.
 *
 * Ajouts rétrocompatibles (décembre) :
 *   - createDecor({ views, avoid, foreground }) : foule placée dans le champ des plans (voir decor.js) ;
 *     sans `views`, comportement d'origine.
 *   - Couleurs très claires : lumière diffuse et transmise modérées automatiquement (pas de surface brûlée).
 *   - Fonds de lieu affichés exactement aux hex du §4 (inverse du rendu des tons), fondus en OKLCh.
 *
 * Rôles (palette.js) :
 *   ADN/ARN  dnaTemplate dnaCoding mrna baseA baseG baseU baseC baseT baseI
 *   machines rnaPolII ribosome40S ribosome60S trna srp sec61 nuclearPore
 *   insuline signalPeptide chainB cPeptide chainA disulfide disulfideHalo
 *   chimie   aaHydrophobic aaPolar aaBasic aaAcidic aaCysteine
 *   membranes nuclearEnvelope erMembrane golgiMembrane granuleMembrane granuleCore plasmaMembrane nucleoplasm
 *   facteurs eif eef1a eef2 erf1 erf3 aars pdi signalPeptidase pc13 cpe spliceosome nxf1 srpReceptor
 *   repères  intron cap rrna (lueur) ribosomeMarker zinc (lueur)
 *   décor    crowd particle clathrin (classe décor, couleur propre)
 *   Un rôle inconnu lève une erreur : ajouter d'abord la couleur dans palette.js (après palette_check.py).
 *
 * Options de material / mesh / instanced :
 *   emphasis: 'actor' (défaut, saturé) | 'known' (molécule déjà vue, désaturée d'environ 50 %, §2.1)
 *   instanceColors: true   couleur de base blanche : la couleur vient de setColorAt(i, style.color(…))
 *   opacity: nombre         remplace l'opacité de la classe (à éviter : la classe suit la direction)
 *   class: 'actor' | …      force la classe (ex. une perle de chaîne en 'glow' le temps d'un geste)
 *   dense: true             objet compact (perles serrées, petites molécules) : opacité 0,92, liseré réduit, ombre propre
 *                           marquée (wrap 0,25), écrit la profondeur
 *   finish: 'matte'|'smooth'|'broad'|'lit'|'sulfur' fini de surface quel que soit le rôle (lentille chimie sur des perles à couleur
 *                           par instance : 'matte' = hydrophobe, sans reflet, liseré 0,6 ; 'smooth' = polaire ;
 *                           'broad' = grande coque vue de près : relief large, reflet et bords éclairés baissés)
 *   relief: 0..1            facteur du micro-relief de la classe (0 : surface lisse, sans hachurage ;
 *                           conseillé pour les perles de nucléotides et d'acides aminés)
 *   rim: nombre             intensité (lumière) du liseré de Fresnel (défaut de la classe : acteur 1,6, lueur 0,9,
 *                           membrane 1,0 ; dense 0,9) ; rim 0 avec rimAlpha 0,1 : objet sombre vu dans une coque
 *                           claire, sans halo clair qui le rapproche d'elle (ARNt dans la coupe du ribosome)
 *   rimAlpha: nombre        opacité ajoutée par le liseré de Fresnel (défaut de la classe : 0,55, membranes
 *                           0,24) ; ~0,1 pour une grande masse qu'on doit voir au travers (60S à l'interface)
 *   seeThrough: true        coque translucide qui laisse voir son contenu (mesh() et instanced()) : la passe de
 *                           couleur n'écrit pas la profondeur ; une passe de profondeur seule (enfant
 *                           « :depth », renderOrder + 0,5) l'écrit juste après. Le contenu dessiné AVANT la
 *                           coque (acteurs, lueurs : ordre 0) se voit au travers ; le décor et les membranes
 *                           (ordres 2, 3) restent cachés derrière elle ; le flou de profondeur suit la coque.
 *                           Les plis d'une même coque se mélangent sans tri (forme convexe conseillée).
 *                           Les membranes (classe membrane, hors dense) le reçoivent toujours : une vésicule
 *                           dessinée avant une citerne ne la masque plus (billes sombres du Golgi).
 *   tight: true             instanced() : sphère englobante sans les instances cachées (échelle nulle) ; sinon
 *                           elle s'étend jusqu'à l'origine (boîte écran d'un sujet fait de quelques instances)
 *   bilayer: true           membranes : second liseré fin en retrait du contour (bicouche, §2.6) ;
 *                           l'épaisseur vient de membraneGeometry({ offset }) (deux voiles parallèles)
 *
 * Classes et ordre de dessin (corrige le prototype où le décor masquait l'ARNm) :
 *   actor (0) → shell (1, ribosome, Pol II, pore, translocon : dessinés APRÈS ce qu'ils enveloppent)
 *   → decor/particle (2) → membrane (3). Les acteurs et enveloppes reçoivent le liseré d'encre
 *   quand ils sont nets ; le décor et les membranes jamais.
 *
 * Règles :
 *   - Ne jamais placer une membrane entre la caméra et l'acteur net (elle écrit la profondeur).
 *   - Libérer dans exit() : geometry.dispose(), material.dispose() (chaque appel crée un matériau neuf).
 *   - Pour la mise au point, le chapitre déclare un point focal (voir src/core/camera-rig.js).
 *
 * Exemple :
 *   const geo = style.shapes.blobGeometry({ detail: 20, radii: [2.4, 1.7, 2], seed: 11 });
 *   const ribo = style.mesh(geo, 'ribosome60S');
 *   const bases = style.instanced(beadGeo, 'mrna', 120, { instanceColors: true });
 *   bases.setColorAt(0, style.color('baseA'));
 * ──────────────────────────────────────────────────────────────────────────────────────────────
 */
import * as THREE from 'three';
import { PALETTE, PLACES, UI_COLORS, roleClass } from './palette.js';
import { CLASS_PARAMS, FOCUS_CAP, FOCUS_UNIFORM, LIGHT_DIR, jellyMaterial, setMicroRelief } from './materials.js';
const _focusC = new THREE.Color(), _focusIc = new THREE.Color();
import { AMBIENT_UNIFORMS, Ambience } from './ambience.js';
import { blobGeometry, membraneGeometry, ringGeometry, warmShapes } from './shapes.js';
import { createDecor } from './decor.js';

export { Ambience } from './ambience.js';
export { PostPipeline, POST_09 } from './post.js';
export { PALETTE, PLACES, PLACE_IDS, UI_COLORS } from './palette.js';

const _gray = new THREE.Color();
const CONTEXT_DIM = 0.7; // assombrissement d'un acteur à pleine atténuation de contexte (setContext)
/** Réglages de l'option dense (opacité ~0,85, ombre propre plus marquée). */
const DENSE = Object.freeze({ opacity: 0.92, wrap: 0.25, rim: 0.9, rimAlpha: 0.3 });

// Couleurs dont le rendu sature (plafond de clarté des acteurs : la clarté baisse, la chroma reste) : couleur de
// matériau rapprochée de sa luminance, pour qu'à l'écran le centre éclairé revienne vers l'hex (peptide C : pipette
// #A076F0 pour #D0B0FF, revue C5). La palette (légende, pastilles) garde l'hex.
const SCREEN_DESAT = Object.freeze({ cPeptide: 0.35 });
// Couleurs par instance des chaînes (perles serrées, souvent un peu hors foyer, sous la lumière du RE ou du granule) :
// la pipette par instance lisait la chaîne A désaturée (chroma × 0,6–0,87), la cystéine trop sombre (clarté 0,76 pour
// 0,87) et le peptide C pâle (revue C6) ; screen : couleur d'instance compensée (chroma relevée, clarté pour la
// cystéine). La palette (légende, pastilles) garde l'hex.
const INSTANCE_SCREEN = Object.freeze({ chainA: { chroma: 1.25 }, chainB: { chroma: 1.06 }, cPeptide: { chroma: 1.25, lit: 1.12 }, aaCysteine: { lit: 1.2, chroma: 1.1 } });
function color(role, { emphasis = 'actor', screen = false } = {}) {
  const hex = PALETTE[role];
  if (!hex) throw new Error(`style : rôle inconnu « ${role} »`);
  const c = new THREE.Color(hex);
  if (SCREEN_DESAT[role]) {
    const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    c.lerp(_gray.setRGB(l, l, l), SCREEN_DESAT[role]);
  }
  if (emphasis === 'known') {
    // désaturation d'environ 50 % vers la luminance (§2.1, principe 2)
    const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
    c.lerp(_gray.setRGB(l, l, l), 0.5);
  }
  const k = screen ? INSTANCE_SCREEN[role] : null;
  if (k) {
    const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, ch = k.chroma ?? 1;
    c.setRGB(Math.max(0, l + (c.r - l) * ch), Math.max(0, l + (c.g - l) * ch), Math.max(0, l + (c.b - l) * ch));
    if (k.lit) c.multiplyScalar(k.lit);
  }
  return c;
}

/**
 * Réglages propres à un rôle (s'ajoutent à ceux de sa classe) : la lentille « chimie » distingue
 * hydrophobe mat (sans reflet, liseré 0,6) et polaire lisse (reflet net, sans micro-relief), §2.5.
 */
const FINISH = Object.freeze({
  matte: { spec: 0, rim: 0.6, micro: 0, semEdge: 0 },
  smooth: { spec: 0.85, micro: 0, specCap: 0.8 }, // reflet net d'une surface polaire, lisible contre le mat
  // grande coque vue de près (Pol II en gros plan) : relief à grains ≈ 3 × plus larges (pas de « papier froissé »),
  // reflet et bords éclairés baissés (pas de traits blancs sur la moitié de l'image)
  // (revue D5 : grain de 4 « papier froissé » ; retour au grain de la direction, §3.1, en plus faible)
  broad: { micro: 0.006, microFreq: 11, spec: 0.2, specCap: 0.12, semEdge: 0.05 },
  // petite perle claire isolée et nommée (méthionine, adénosine de l'ATP) : modelé plus plein, son centre éclairé
  // atteint l'hex (revue C3 passe 2 : −0,06 à −0,08 en clarté sinon, « gris »)
  lit: { core: 0.95, wrap: 1.0, lit: 1.05 },
  // perle soufrée (cystéine) : plafond de clarté relevé, sous le seuil du bloom : teintée en jaune soufre (accent des
  // ponts), son centre éclairé plafonnait à 0,76–0,80 de clarté pour 0,87 (revue C6 C10-07) ; liseré renforcé
  // (second indice de la cystéine, sans la couleur : revue C6 C10-08)
  sulfur: { cap: 0.74, rim: 1.0, hull: { px: 2.5, opacity: 0.9, depth: true, accent: 'aaCysteine' } },
  // (hull : liseré sombre de 2 à 3 px autour de la perle soufrée, qui la sépare des perles orange voisines en
  // deutéranopie, où jaune et orange se rapprochent ; revue D5 passe 3. Seulement sur une cystéine nette, peinte
  // en jaune soufre, d'une molécule qui n'est pas une voisine : jamais d'encre sur une perle floue, §3.5)
});
const ROLE_PARAMS = Object.freeze({
  aaHydrophobic: FINISH.matte, aaPolar: FINISH.smooth,
  // 60S : plus opaque, pour que la pipette lise l'hex malgré la transparence (§8.2) ; chroma de classe (un
  // relèvement ne sert à rien : l'hex est choisi dans le gamut que le rendu des tons sait afficher, §3.7)
  // (closeFade : en gros plan, micro-relief, reflet et bords fondus ; revue C3 passe 2 : « film plastique froissé »)
  ribosome60S: { opacity: 0.62, closeFade: true, oofDim: 0.8 },
  // ARNt : ombre propre adoucie (wrap) : son côté à l'ombre ne se fond plus dans le fond sombre ; la pipette du
  // centre éclairé reste à l'hex (revue C3 passe 1 : contraste 2,0–2,5:1 → ≈ 3:1)
  // (liseré, reflet et bords « SEM » bas : l'ARNt est fin, presque tout son corps est vu en incidence rasante et
  // le liseré l'éclaircissait au-dessus de son hex selon son orientation ; revue C3 passe 2)
  // (hull : liseré sombre de 1,5 px, net seulement : deux ARNt qui se chevauchent aux sites P et A se séparent, et
  // l'ARNt se détache de la 60S claire ; revue D5 passe 4 suite)
  trna: { wrap: 1.2, rim: 0.35, spec: 0.3, semEdge: 0.04, closeFade: true, hull: { px: 1.5, opacity: 0.9, depth: true } },
  // 40S : coque claire vue de près, sa pipette sortait trop claire (+0,04 à +0,10 en clarté) et pâle (−0,02 à −0,05
  // de chroma), avec un aspect de « papier froissé » (revue C3 passe 1) : couleur du corps baissée, chroma relevée,
  // grain large et liseré plus bas (« broad », comme la Pol II)
  // (gain : le rouge du corps baissé, la pipette tirait vers le violet : #4E9AEE au lieu de #2F9EE8)
  // (hors foyer, assombrie ×0,55 à plein flou : floue au premier plan, elle ne doit pas être plus claire que le
  // sujet net ; revue C5 passe 3)
  ribosome40S: { lit: 0.83, chroma: 1.24, rim: 0.8, ...FINISH.broad, spec: 0.1, back: 0.5, closeFade: true, oofDim: 0.55 },
  // splicéosome : coque plus opaque (la coque translucide virait au saumon pâle). Plus de chroma ni de clarté
  // propres : réglées sur un splicéosome à moitié flou (désaturé, brouillard non compensé), elles le rendaient trop
  // clair et trop saturé une fois net (écran étroit : ΔE 0,07–0,12). Fini « broad » (grande coque vue de près,
  // comme la Pol II) : le reflet, que la compensation du centre éclairé ne compte pas, y éclaircissait la
  // pipette de +0,03 à +0,05 en clarté une fois le splicéosome net
  spliceosome: { opacity: 0.8, ...FINISH.broad },
  // Pol II : vue de près en coupe, sa pipette sortait trop sombre (clarté 0,49–0,54 pour 0,557) et trop saturée (chroma
  // +0,02 à +0,036 ; revue D5, ΔE jusqu'à 0,08) : couleur du corps éclaircie, chroma baissée
  rnaPolII: { lit: 1.14, chroma: 0.88 },
  // NXF1–NXT1 : petite protéine sombre devant la pelote claire ; la lumière transmise et le liseré des lobes
  // l'éclaircissaient de +0,045 à +0,06 en clarté (pipette éclairée, revue C2 passe 5) : couleur du corps baissée
  // (gain linéaire) et sa chroma relevée (la pipette perdait ≈ 20 % de chroma) : l'hex mesuré à l'écran reste #277A55
  nxf1: { lit: 0.8, chroma: 1.3 },
  // PDI : enzyme translucide sombre sur le fond sombre de la lumière du RE, à 1,6–2,4:1 (revue C6 passe 4). Le gain
  // d'écran (× 1,6) la rendait trop claire (clarté 0,69–0,75 pour 0,58, ΔE 0,10–0,17 ; revue D5 passe 2) : corps à
  // son hex, plus opaque, et liseré clair (comme PC1/3) qui la détache du fond ; contraste retombé à 1,3–2,3:1 :
  // ombrage plus plat (wrap), liseré plus clair et fond local sombre (coque arrière, backHull) : 3,0–4,7:1 avec le fond
  // du lieu (revue D5 passe 3)
  // passe 4 : la coque arrière sortait floue (sans profondeur, le flou de profondeur lui donnait celle du fond : halo
  // noir de 40 à 80 px, lu comme une ombre portée ; revue D5 passe 3) : coque mince (≈ 2–3 px) qui écrit la
  // profondeur, nette au plan de la PDI ; sans elle, contraste 2,0–2,8:1
  pdi: { opacity: 0.86, wrap: 1.6, rim: 2.4, rimPow: 2.8, rimAlpha: 1.0, rimLight: 1.0, hull: { px: 2.5, opacity: 1, depth: true } },
  // pont disulfure : bâtonnet clair, noyau le long de l'axe (sinon seul le bout face à la caméra ressortait, revue
  // D5 passe 2) ; plafond bas, sans surcroît au noyau : à × 1,75 (pic × 1,15), le bloom en faisait une tache blanche de
  // 40 à 80 px qui effaçait les cystéines et fondait les trois ponts (revue D5 passe 3). Prix : blanc cassé à l'écran
  // (clarté ≈ 0,93–0,95, ΔE 0,06–0,08) ; à × 1,2 et au-delà, le halo du bloom revient sur les cystéines
  disulfide: { glowAxis: true, opacity: 0.95, cap: 1.0, peak: 1.0 },
  // liseré jaune du pont : sous le seuil du bloom (pas de halo propre)
  disulfideHalo: { peak: 1.0 },
  // PC1/3 : le gain d'écran la rendait lavande claire (clarté 0,63 pour 0,37, ΔE 0,23) sur le peptide C lavande
  // (revue D5) : corps sombre à son hex, opaque et mat ; lisible sur le fond sombre du granule par un liseré clair
  pc13: { ...FINISH.matte, opacity: 0.9, rim: 1.5, rimPow: 3.2, rimAlpha: 0.9, rimLight: 0.75 },
  // pore nucléaire : ses anneaux, grands et clairs, passent souvent flous au premier plan (cytoplasme) : assombris
  // hors foyer (×0,55 à plein flou), pas d'aplat blanc devant la mRNP (revue C2 passe 5)
  nuclearPore: { oofDim: 0.55 },
  // récepteur de la SRP : face éclairée tournée vers la caméra pendant l'amarrage, sa pipette sortait trop claire
  // (ΔE 0,05–0,06, clarté +0,05 ; revue C5) : couleur du corps baissée
  srpReceptor: { lit: 0.81, chroma: 1.18 },
  // SRP : pâle (#D7D7F6), sa pipette sortait trop sombre (clarté −0,035 à −0,04 ; revue C5 passe 3) : le centre
  // éclairé était plafonné sous l'hex (plafond des acteurs 0,62) ; plafond propre relevé, sous le seuil du bloom
  srp: { cap: 0.7, lOffset: 0 },
  // Sec61 : liseré de coque adouci (contour « bleu électrique » vu de près ; revue C5 passe 3)
  sec61: { rim: 0.6, lit: 0.86, chroma: 1.12 },
  // signal peptidase : violet sombre, sa pipette sortait trop claire (clarté 0,55 au lieu de 0,483, revue C5 passe 3)
  signalPeptidase: { lit: 0.61, chroma: 1.46 },
  // zinc : noyau de lueur plus bas (revue C6 : halo ≈ 2 × sa surface, plus clair que le sujet ; DA §3.7)
  zinc: { peak: 1.3 },
});

function material(role, { emphasis = 'actor', instanceColors = false, opacity, class: forced, dense = false, bilayer = false, rim, rimAlpha, relief, finish, seeThrough = false } = {}) {
  if (!PALETTE[role]) throw new Error(`style : rôle inconnu « ${role} »`);
  const cls = forced ?? roleClass(role);
  const p = CLASS_PARAMS[cls];
  if (!p) throw new Error(`style : classe inconnue « ${cls} »`);
  // dense : objet compact et opaque (perles d'une chaîne, petites molécules serrées) : ombrage lisible
  // (presque opaque : les perles et tubes serrés ne s'additionnent pas ; liseré plus discret, sinon il
  // domine sur un objet fin et éclaircit tout l'assemblage)
  let q = dense ? { ...p, opacity: DENSE.opacity, wrap: DENSE.wrap, rim: DENSE.rim, rimAlpha: DENSE.rimAlpha, back: Math.max(0.5, p.back * 0.7) } : p;
  if (ROLE_PARAMS[role]) q = { ...q, ...ROLE_PARAMS[role] };
  if (FINISH[finish]) q = { ...q, ...FINISH[finish] };
  // relief : facteur du micro-relief (0 le coupe : perles, petits objets où il crée un hachurage qui aliase)
  if (relief !== undefined) q = { ...q, micro: (q.micro ?? 0) * Math.max(0, relief), semEdge: relief > 0 ? q.semEdge : 0 };
  const m = jellyMaterial({ ...q, opacity: opacity ?? q.opacity, rim: rim ?? q.rim, rimAlpha: rimAlpha ?? q.rimAlpha, bilayer: bilayer && cls === 'membrane' });
  if (role === 'crowd' || role === 'particle') {
    // teinte partagée avec l'ambiance : la foule change de couleur avec le lieu
    m.uniforms.uColor = cls === 'decor' ? AMBIENT_UNIFORMS.crowdTint : AMBIENT_UNIFORMS.particleTint;
  } else if (!instanceColors) {
    // Couleurs claires : la compensation (centre éclairé à l'hex, sous le seuil du bloom, chroma gardée)
    // est faite dans le shader (materials.js), donc aussi pour les couleurs par instance.
    m.uniforms.uColor.value.copy(color(role, { emphasis }));
    const u = m.uniforms.uColor.value;
    if (q.chroma) { const l = u.r * 0.2126 + u.g * 0.7152 + u.b * 0.0722; u.setRGB(Math.max(0, l + (u.r - l) * q.chroma), Math.max(0, l + (u.g - l) * q.chroma), Math.max(0, l + (u.b - l) * q.chroma)); }
    if (q.lit) u.multiplyScalar(q.lit);
    if (q.gain) u.setRGB(u.r * q.gain[0], u.g * q.gain[1], u.b * q.gain[2]);
  }
  if (q.screenGain) m.uniforms.uGain.value = q.screenGain;
  if (dense) m.depthWrite = true;
  // seeThrough : la coque n'écrit pas la profondeur pendant sa passe de couleur (son contenu, dessiné avant
  // elle, reste visible à travers) ; mesh() lui ajoute une passe de profondeur seule, juste après.
  // membranes : même schéma, sinon la première dessinée (vésicules instanciées) masque les suivantes
  const depthPass = !!seeThrough || (cls === 'membrane' && !dense);
  if (depthPass) m.depthWrite = false;
  // voile de lumière (lueur plus transparente que sa classe, posée autour d'un cœur) : n'écrit pas la
  // profondeur ; sinon, trié avant le cœur (centres presque confondus), il le cache entièrement
  if (cls === 'glow' && opacity !== undefined && opacity < p.opacity) m.depthWrite = false;
  m.name = `style:${role}`;
  m.userData = { role, styleClass: cls, mask: p.mask, order: p.order, dense, seeThrough: !!seeThrough, depthPass, depthWrite: m.depthWrite, closeFade: !!q.closeFade, hull: FINISH[finish]?.hull };
  return m;
}

/**
 * Passe de profondeur seule d'une coque « seeThrough » ou d'une membrane, dessinée juste après elle (renderOrder + 0,5) :
 * le flou de profondeur lit la distance de la coque et les objets dessinés plus tard (décor, membranes)
 * restent cachés derrière elle. Invisible au masque (liseré, plan net), au pointage et aux sujets du rig.
 */
function depthProxy(m) {
  // transparent : rangé dans la liste transparente, donc trié par renderOrder (un matériau opaque serait
  // dessiné avant tous les transparents et cacherait le contenu de la coque)
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, side: m.material.side });
  mat.userData = { styleClass: 'depthProxy', mask: -1 };
  let proxy;
  if (m.isInstancedMesh) {
    // mêmes instances que l'objet : matrices, nombre et sphère englobante (tri) partagés
    proxy = new THREE.InstancedMesh(m.geometry, mat, m.instanceMatrix.count);
    proxy.instanceMatrix = m.instanceMatrix;
    Object.defineProperty(proxy, 'count', { configurable: true, get: () => m.count, set() {} });
    Object.defineProperty(proxy, 'boundingSphere', { configurable: true, get: () => m.boundingSphere, set() {} });
    proxy.frustumCulled = false;
  } else {
    proxy = new THREE.Mesh(m.geometry, mat);
  }
  proxy.name = `${m.material.name}:depth`;
  proxy.renderOrder = m.renderOrder + 0.5;
  proxy.raycast = () => {};
  proxy.userData.depthProxy = true;
  m.add(proxy);
}

/**
 * Fond local d'un acteur sombre (option de rôle hull : { grow, opacity }) : coque arrière gonflée le long des normales,
 * noire et translucide, dessinée avant l'acteur, sans profondeur ni masque d'encre : un anneau sombre autour de la
 * silhouette, qui la détache du fond de son lieu (contraste ≥ 3:1, DA §2 règle 5) sans éclaircir son corps.
 */
// depth : la coque écrit la profondeur (nette au plan de l'acteur, pas floue comme le fond qu'elle recouvre) ;
// px : épaisseur constante à l'écran (px pour une image de 900 px de haut) au lieu de grow (unités de scène)
// accent : rôle de couleur ; seules les instances peintes exactement de cette couleur (cystéines mises en valeur, ni
// grisées ni teintées de leur chaîne) portent le liseré
function backHull(m, { grow = 0, px = 0, opacity, depth = false, accent = null }) {
  const mat = new THREE.ShaderMaterial({
    // uOof (partagé avec l'acteur) et uFocus : comme l'encre (§3.5), le liseré s'efface dès ≈ 0,5 px de flou, par
    // instance pour les perles ; uInk : 0 sur une voisine du sujet (userData.noInk, revue D5 passe 4 suite)
    uniforms: { uGrow: { value: grow }, uPx: { value: px / 450 }, uOpacity: { value: opacity }, uFade: { value: 1 },
      uOof: m.material.uniforms.uOof ?? { value: new THREE.Vector2(0, 1) }, uFocus: FOCUS_UNIFORM, uInk: { value: 1 },
      uAccent: { value: accent ? color(accent, { screen: true }).clone() : new THREE.Color() } },
    defines: accent ? { USE_ACCENT: '' } : {},
    vertexShader: /* glsl */`uniform float uGrow, uPx;
uniform vec2 uOof;
uniform vec4 uFocus;
uniform vec3 uAccent;
varying float vK;
// gonflement en repère caméra (uPx : proportionnel à la profondeur, épaisseur constante à l'écran), puis recul
// d'autant vers l'arrière : dans les creux du relief, la coque gonflée ne perce pas la face avant
void main() {
  vec4 p = vec4(position, 1.0);
  vec3 n = normal;
#ifdef USE_INSTANCING
  p = instanceMatrix * p;
  n = mat3(instanceMatrix) * n;
#endif
  vec4 mv = modelViewMatrix * p;
  float o = max(0.0, uOof.x);
#ifdef USE_INSTANCING
  if (uOof.x < 0.0) {
    float zi = max(0.1, -(modelViewMatrix * (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0))).z);
    o = smoothstep(0.5, 1.6, uFocus.z * max(0.0, abs(zi - uFocus.x) - uFocus.y) / zi);
  }
#endif
  vK = 1.0 - smoothstep(0.0, 0.15, o);
#if defined(USE_ACCENT) && defined(USE_INSTANCING_COLOR)
  vK *= 1.0 - step(0.03, distance(instanceColor, uAccent));
#elif defined(USE_ACCENT)
  vK = 0.0;
#endif
  float g = uGrow + uPx * (-mv.z) / projectionMatrix[1][1];
  mv.xyz += normalize(normalMatrix * n) * g;
  mv.z -= 2.0 * g;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */`uniform float uOpacity, uFade, uInk;
varying float vK;
void main() {
  float a = uOpacity * uFade * uInk * vK;
  if (a < 0.004) discard; // (rien d'écrit, profondeur comprise, sur une perle floue)
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`,
    side: THREE.BackSide, transparent: true, depthWrite: depth,
  });
  mat.name = `${m.material.name}:hull`;
  mat.userData.mask = -1;
  mat.userData.depthWrite = depth;
  let h;
  if (m.isInstancedMesh) {
    // perles instanciées (cystéines) : mêmes instances que l'objet, comme depthProxy
    h = new THREE.InstancedMesh(m.geometry, mat, m.instanceMatrix.count);
    h.instanceMatrix = m.instanceMatrix;
    Object.defineProperty(h, 'count', { configurable: true, get: () => m.count, set() {} });
    Object.defineProperty(h, 'boundingSphere', { configurable: true, get: () => m.boundingSphere, set() {} });
    Object.defineProperty(h, 'instanceColor', { configurable: true, get: () => m.instanceColor, set() {} });
    h.frustumCulled = false;
  } else h = new THREE.Mesh(m.geometry, mat);
  h.name = mat.name;
  h.renderOrder = m.renderOrder - 0.1;
  h.raycast = () => {};
  h.userData.hull = true;
  // voisine du sujet (noInk posé par le chapitre sur l'acteur ou sur la coque) : pas de liseré
  h.onBeforeRender = () => { mat.uniforms.uInk.value = h.userData.noInk || m.userData.noInk ? 0 : 1; };
  m.add(h);
}

function mesh(geometry, role, options) {
  const m = new THREE.Mesh(geometry, material(role, options));
  // calotte de membrane : bords fondus (attribut edgeFade de membraneGeometry)
  if (geometry.getAttribute?.('edgeFade')) { m.material.defines.USE_EDGE_FADE = ''; m.material.needsUpdate = true; }
  m.renderOrder = m.material.userData.order;
  m.userData.role = role;
  if (m.material.userData.depthPass) depthProxy(m);
  if (ROLE_PARAMS[role]?.hull) backHull(m, ROLE_PARAMS[role].hull);
  return m;
}

const _im = new THREE.Matrix4();
const _is = new THREE.Sphere();
/**
 * Sphère englobante d'un InstancedMesh toujours à jour : fonction des instances courantes (recalculée
 * quand instanceMatrix ou count change). three la calcule une seule fois, au premier rendu, puis s'en sert
 * pour trier les objets transparents (profondeur de son centre) : l'ordre de dessin, donc l'image,
 * dépendait de l'instant où l'objet avait été rendu pour la première fois.
 */
function liveBoundingSphere(m, tight = false) {
  const sphere = new THREE.Sphere();
  let version = -1, count = -1;
  Object.defineProperty(m, 'boundingSphere', {
    configurable: true,
    get() {
      if (version !== m.instanceMatrix.version || count !== m.count) {
        const g = m.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        sphere.makeEmpty();
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, _im);
          // tight : instances cachées (échelle nulle, à l'origine) exclues ; sinon la sphère va jusqu'à l'origine
          if (tight && _im.determinant() === 0) continue;
          sphere.union(_is.copy(g.boundingSphere).applyMatrix4(_im));
        }
        version = m.instanceMatrix.version;
        count = m.count;
      }
      return sphere;
    },
    set() {}, // calculée, jamais affectée (three et picking y écrivent null)
  });
  // computeBoundingSphere de three réécrit la même sphère avec toutes les instances (cachées comprises) :
  // recalcul par le calcul ci-dessus
  m.computeBoundingSphere = () => { version = -1; return m.boundingSphere; };
}

function instanced(geometry, role, count, options = {}) {
  const m = new THREE.InstancedMesh(geometry, material(role, options), count);
  liveBoundingSphere(m, !!options.tight);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (options.instanceColors) {
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
  }
  m.frustumCulled = false; // les instances bougent : pas de sphère englobante fixe
  m.renderOrder = m.material.userData.order;
  m.userData.role = role;
  if (m.material.userData.depthPass) depthProxy(m);
  if (m.material.userData.hull) backHull(m, m.material.userData.hull);
  return m;
}

export const style = {
  palette: PALETTE,
  places: PLACES,
  ui: UI_COLORS,
  lightDir: LIGHT_DIR,
  quality: { decorScale: 1 },
  roleClass,
  color,
  material,
  mesh,
  instanced,
  /**
   * Cadre de mise en évidence (codon, paires de bases) : boîte unité invisible à l'image ; seul son contour
   * #FFD166 (§7.2) est dessiné, par-dessus ce qui la cache, quand setHighlight(cadre, v > 0). Placer et
   * dimensionner par position, quaternion et scale ; dispose() de sa géométrie et de son matériau.
   */
  highlightFrame() {
    const m = mesh(new THREE.BoxGeometry(1, 1, 1), 'mrna');
    m.material.colorWrite = false;
    m.material.depthWrite = false;
    m.material.depthTest = false;
    m.userData.hlOnTop = true;
    m.renderOrder = 10;
    m.frustumCulled = false;
    return m;
  },
  createDecor: (options) => createDecor(style, options),
  /** Luminance (linéaire) de la couleur de base de l'acteur au foyer ; 0 : pas de limite relative. */
  /**
   * Hors foyer, par acteur : entries = [{ object, oof, instance? }] (flou 0..1, calculé par l'application sur
   * la profondeur de l'acteur ; instance : pour un InstancedMesh, l'instance la plus proche du plan net),
   * sharp = l'acteur net. Un acteur flou est désaturé (classe) et ramené sous FOCUS_CAP × la luminance de
   * l'hex de l'acteur net (de son instance la plus nette), par une échelle uniforme (le dégradé reste).
   * plane = { distance, range, cocK } (plan net et gain du cercle de flou, comme post.js) : avec lui, un
   * InstancedMesh est décidé PAR INSTANCE dans le vertex shader (profondeur du centre de chaque instance) ;
   * sans lui, par objet. Les acteurs absents de la liste reviennent à l'état net.
   */
  setFocus(entries, sharp, plane = null) {
    const hexLum = (o, i = -1) => {
      const c = _focusC.copy(o.material.uniforms.uColor.value);
      if (o.isInstancedMesh && o.instanceColor && i >= 0) c.multiply(o.getColorAt(i, _focusIc));
      return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    };
    // luminance de référence : moyenne des acteurs pondérée par leur netteté (poids exp(−écart / 0,25)), et non
    // celle du seul acteur le plus net : quand l'acteur net change, elle glisse au lieu de sauter d'une image à
    // l'autre (sinon le plafond de luminance des objets flous bascule et le noyau « clignote »)
    let lf = 0;
    if (sharp?.material?.uniforms?.uColor) {
      let g0 = Infinity, sw = 0, sl = 0;
      for (const e of entries) if (e.object.material?.uniforms?.uColor) g0 = Math.min(g0, e.gap);
      for (const e of entries) {
        if (!e.object.material?.uniforms?.uColor) continue;
        const w = Math.exp(-(e.gap - g0) / 0.25);
        if (w < 1e-3) continue;
        sw += w; sl += w * hexLum(e.object, e.instance ?? -1);
      }
      lf = sw > 0 ? sl / sw : hexLum(sharp);
    }
    if (plane) FOCUS_UNIFORM.value.set(plane.distance, plane.range, plane.cocK, FOCUS_CAP * lf);
    const next = new Set();
    for (const { object: o, oof } of entries) {
      const u = o.material?.uniforms?.uOof;
      if (!u) continue;
      next.add(o);
      if (plane && o.isInstancedMesh) { u.value.set(-1, 1); continue; } // par instance (vertex shader)
      const k = lf > 0 ? Math.min(1, FOCUS_CAP * lf / Math.max(1e-4, hexLum(o))) : 1;
      u.value.set(oof, 1 + (k - 1) * oof);
    }
    for (const o of this._oofSet ?? []) if (!next.has(o)) o.material?.uniforms?.uOof?.value.set(0, 1);
    this._oofSet = next;
  },

  setHighlight(object, amount = 1) {
    object?.traverse?.((o) => {
      const u = o.material?.uniforms?.uHighlight;
      if (u && o.material.userData?.styleClass !== 'membrane') u.value = amount;
    });
  },
  /**
   * Présence (0..1) d'un objet et de ses enfants : fondu d'apparition ou de disparition (raccord sans
   * voile entre deux chapitres). Appelé par l'application ; sous 0,5 l'objet n'écrit plus la profondeur
   * et ne reçoit plus de liseré. À 0, il est masqué.
   */
  setPresence(object, k0 = 1) {
    // userData.fade (0..1) d'un objet : fondu propre, posé par son chapitre, multiplié à la présence de tout son
    // sous-arbre (ainsi un fondu propre survit au fondu de présence d'un raccord, quel que soit l'ordre des appels)
    const fadeOf = (o) => { let f = 1; for (let p = o; p && p !== object.parent; p = p.parent) f *= p.userData?.fade ?? 1; return f; };
    object?.traverse?.((o) => {
      const k = k0 * fadeOf(o);
      const u = o.material?.uniforms?.uFade;
      if (u) {
        u.value = k;
        o.material.depthWrite = k >= 0.5 && (o.material.userData?.depthWrite ?? true);
      }
      // ne rend visible que ce que le fondu a caché : un maillage que son chapitre cache reste caché (sinon, à
      // l'image d'un saut, il réapparaîtrait jusqu'à la mise à jour suivante)
      if (o.isMesh) {
        const show = o.userData.depthProxy ? k >= 0.5 : k > 0.002;
        if (!show && o.visible) { o.visible = false; o.userData.presenceHidden = true; }
        else if (show && o.userData.presenceHidden) { o.visible = true; o.userData.presenceHidden = false; }
      }
    });
  },
  /**
   * Atténuation de contexte (0..1) d'un acteur et de ses enfants, posée par son chapitre : quand l'étape parle d'autre
   * chose (bulle, bases, ARNt), la grande masse qui l'entoure passe vers la teinte « déjà vue » (désaturée de moitié,
   * §2.1) et s'assombrit (× CONTEXT_DIM à 1). Fonction pure : la couleur d'origine du matériau est gardée à part.
   * Pas pour les couleurs par instance (couleur de base blanche).
   */
  setContext(object, k = 0) {
    object?.traverse?.((o) => {
      const m = o.material, u = m?.uniforms?.uColor, role = m?.userData?.role;
      if (!u || !role || o.isInstancedMesh || u === AMBIENT_UNIFORMS.crowdTint || u === AMBIENT_UNIFORMS.particleTint) return;
      const d = (m.userData.context ??= { base: u.value.clone(), to: new THREE.Color() });
      const l = d.base.r * 0.2126 + d.base.g * 0.7152 + d.base.b * 0.0722;
      d.to.setRGB(l, l, l).lerp(d.base, 0.5).multiplyScalar(CONTEXT_DIM);
      u.value.copy(d.base).lerp(d.to, Math.min(1, Math.max(0, k)));
    });
  },
  shapes: { blobGeometry, membraneGeometry, ringGeometry },
  /** Réservé au moteur (qualité adaptative, §6.2). */
  _setQuality({ decorScale, microRelief }) {
    if (decorScale !== undefined) style.quality.decorScale = decorScale;
    if (microRelief !== undefined) setMicroRelief(microRelief);
  },
  /** Réservé à l'application : prépare les formes courantes au chargement (pas d'à-coup plus tard). */
  _warm: () => warmShapes(),
  /** Réservé au moteur : crée l'ambiance (fond + brouillard) dans une scène. */
  _createAmbience: (scene) => new Ambience(scene),
};

export default style;
