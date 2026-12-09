# Directions artistiques : de l'ADN à l'insuline

Galerie de 8 propositions visuelles, plus 2 synthèses faites après le choix du commanditaire.
Ouvrir **http://localhost:5173/art-directions/** (serveur Vite du projet).

> **Choix du commanditaire** : 4 (gelée bioluminescente), puis 3 (aquarelle Goodsell), puis
> 2 (MEB colorisé). Les styles **9** et **10** combinent ces trois directions (section « Synthèses »
> ci-dessous). Reste à trancher entre **4, 9 et 10**. La direction artistique du site final est rédigée
> dans [`docs/DIRECTION-ARTISTIQUE.md`](../docs/DIRECTION-ARTISTIQUE.md).

- **Galerie** (`index.html`) : vignettes rendues une à une par un seul contexte WebGL, puis figées. Au survol (ou au focus clavier), la vignette s'anime en direct.
- **Plein écran** (`view.html?style=1` … `?style=10`) : `←` `→`, ou `1`–`9` et `0` (= 10), pour changer de proposition, `Espace` pour mettre en pause, `F` pour afficher les i/s, `Échap` pour revenir à la galerie.
- **Mouvement réduit** : si `prefers-reduced-motion` est actif, l'animation démarre en pause (Espace pour la lancer) et les vignettes ne s'animent pas au survol.

## Même scène, 8 traitements

Les 8 propositions montrent exactement la même scène procédurale (aucun modèle externe) :
un ribosome (grande et petite sous-unités bosselées) traduit l'ARNm de l'insuline humaine
(séquence codante INS réelle, 4 couleurs de nucléotides). Trois ARNt en L se relaient :
un arrive en diffusant, un occupe le site P, un quitte le site E. À chaque cycle (3,4 s),
le ribosome avance d'un codon, l'acide aminé porté par l'ARNt rejoint la chaîne de
préproinsuline qui sort du tunnel, colorée par classe d'acide aminé (cystéines à part).
Deux autres ribosomes sur le même ARNm (polysome) et une foule de protéines et de particules
floues donnent la profondeur. Mouvement brownien léger, dérive lente de la caméra.

Code factorisé :

| Fichier | Rôle |
|---|---|
| `js/geometry.js` | Géométrie procédurale (ribosome, ARNt, nucléotides, acides aminés, foule) |
| `js/scene.js` | Graphe de scène commun et animation de la traduction |
| `js/materials.js` | Shader « optique » (fluorescence / absorption / gelée), matcap MEB, rampe toon, environnement studio |
| `js/post.js` | Post-traitement commun : bokeh à demi-résolution, bloom, étalonnage par style, sortie |
| `js/styles.js` | **Les 8 directions** : palette, matériaux par rôle, lumières, brouillard, mouvement, post-traitement |
| `js/engine.js` | Moteur : renderer, caméra, changement de style, boucle, résolution adaptative |
| `tools/palette_check.py` | Vérification de la palette du site en vision déficiente (protan, deutan, tritan) |

## Les 8 directions

Coût mesuré dans Chrome sur Apple M5, fenêtre 1710 × 951 à ratio 2 (3420 × 1902 px) :
toutes les directions tiennent 60 i/s, sauf *Verre iridescent* (environ 53 i/s). Sur une
machine plus modeste (MacBook Air M1/M2), la vue plein écran réduit sa résolution par paliers
si la cadence reste sous 45 i/s.

| # | Direction | Intention | Forces | Faiblesses | Coût GPU |
|---|---|---|---|---|---|
| 1 | **Fluorescence confocale** | Chaque espèce est un canal fluorescent sur fond noir ; le plan focal agit comme une coupe optique. | Spectaculaire, très « labo ». Le code couleur par canal est déjà une légende pédagogique. Profondeur de champ et sectionnement très lisibles. | Les formes se lisent par leur contour lumineux, moins par leur volume. Risque de saturation visuelle si trop d'éléments s'allument. | Moyen (prépasse de profondeur, bloom, bokeh) |
| 2 | **MEB colorisé** | Relief argenté de microscope électronique, grain de détecteur, seuls les acteurs de la traduction sont colorisés. | Très crédible scientifiquement, matière riche, coût faible. Le gris met en valeur les acteurs colorés. | Peu coloré dans l'ensemble, grain fatigant à la longue. Un MEB ne voit pas l'intérieur d'une cellule vivante : licence artistique. Profondeur de champ quasi absente, à l'opposé de la demande. | Faible |
| 3 | **Aquarelle scientifique (Goodsell)** | Aplats, contours à l'encre, papier grainé ; profondeur par désaturation atmosphérique. | La plus lisible pour expliquer. Référence reconnue en biologie moléculaire. Coût faible, idéale pour mobile. | Peu de profondeur de champ, moins « microscopie 3D ». Hommage direct à un style d'auteur : à assumer ou à démarquer. | Faible |
| 4 | **Gelée bioluminescente** | Molécules en gelée translucide éclairées de l'intérieur, neige marine, océan profond. | Coloré, immersif, profondeur de champ naturelle. Les espèces restent bien distinctes. Le fond sombre se prête aux légendes et au texte. | Moins « documentaire » ; la transparence peut brouiller les volumes qui se superposent. | Moyen |
| 5 | **Macro-photo, bokeh** | Objectif macro à pleine ouverture : surfaces brillantes, lumière chaude, gros disques de bokeh. | Le plus photographique, très « premium ». La profondeur de champ est la vedette. | Évoque l'objet photographié plus que la microscopie. Le bokeh peut voler la vedette au sujet. Matériaux physiques coûteux. | Élevé |
| 6 | **Verre iridescent** | Verre teinté à couche mince, reflets nacrés selon l'angle, fond gris lilas. | Élégant, très « design ». | La moins lisible pour distinguer les espèces. La plus coûteuse (transparence, iridescence, environnement). | Élevé |
| 7 | **Pâte à modeler** | Maquette en pâte à modeler animée à 12 i/s, couleurs de jouet, ombres douces, flou de maquette. | Chaleureuse, drôle, mémorable. Le volume se lit très bien. L'animation saccadée est une signature forte. | Peut paraître enfantine pour un lycée avancé. Le relief fin des molécules évoque plus le papier froissé que la pâte lisse. | Moyen+ (ombres portées) |
| 8 | **Lame histologique** | Fond clair vu à l'oculaire, colorants absorbants (hématoxyline sur ARN, éosine sur protéines), diaphragme circulaire. | Originale, raconte le « regard au microscope ». La coloration H&E a un sens biologique (les ribosomes sont basophiles). Le tunnel de sortie se voit par transparence. | Échelle trompeuse : un microscope optique ne résout pas un ribosome. Image pâle, contraste faible. | Moyen |

## Recommandation (classement)

1. **Gelée bioluminescente (4)** : le meilleur équilibre entre « coloré, microscopie, profondeur de champ » et lisibilité. Elle reste lisible sur toutes les étapes (noyau, transcription, épissage, traduction, repliement) et laisse de la place au texte bilingue. Coût maîtrisé.
2. **Fluorescence confocale (1)** : la plus fidèle à l'esprit « microscopie ». Son code couleur par canal peut devenir le fil rouge pédagogique du site. À doser : moins de bloom, moins d'éléments allumés en même temps.
3. **Aquarelle scientifique (3)** : la plus claire pour enseigner et la moins chère. Plutôt une alternative sobre, ou un mode « schéma » pour les passages explicatifs.
4. **Macro-photo, bokeh (5)** : superbe en plan d'ouverture ou en transition, trop lourde et trop photographique pour tout le parcours.
5. **Pâte à modeler (7)** : excellente personnalité, mais le ton risque de sous-estimer un public de lycée avancé.
6. **MEB colorisé (2)** : crédible et économique, mais contraire à la demande (peu coloré, peu de profondeur de champ).
7. **Lame histologique (8)** : idée forte, mais elle induit en erreur sur l'échelle et manque de contraste.
8. **Verre iridescent (6)** : la plus belle en image fixe, la moins lisible et la plus coûteuse.

**Piste de synthèse** : la base *Gelée bioluminescente*, avec le code couleur par espèce de
la *Fluorescence confocale* (une couleur par molécule, reprise dans la légende et dans le
texte), et un contour à l'encre façon *Goodsell* en option sur l'élément dont parle le texte.
Le module `styles.js` permet de prototyper ce mélange rapidement.

## Notes

- L'ARNm affiché suit la vraie séquence codante de l'insuline humaine (vérifiée par traduction : elle donne bien les 110 acides aminés de la préproinsuline). Au-delà d'environ 6 minutes de lecture, la boucle continue sur des codons fictifs.
- Les cartouches d'instrument (canaux confocaux, barre de données MEB, objectif 100×) sont des accessoires de mise en scène, pas des paramètres d'acquisition réels.
- Profondeur de champ maison : bokeh « scatter-as-gather » en une passe à demi-résolution, calé sur la texture de profondeur. Les styles additifs (fluorescence) et multiplicatifs (histologie) passent par une prépasse de profondeur, pour que le flou suive bien les objets.

## Synthèses (styles 9 et 10)

Elles partent de la gelée (4) et y ajoutent ce que le commanditaire a probablement aimé dans 3 et 2.
Les 8 propositions d'origine ne sont pas modifiées : les nouveaux effets du shader et du
post-traitement ne s'activent que pour ces deux styles.

| # | Variante | Ce qui change par rapport à 4 |
|---|---|---|
| 9 | **Synthèse douce** | **Apport de 3** : liseré d'encre fin sur les seuls acteurs de la traduction (pas sur le décor), et seulement s'ils sont nets (près du plan focal, cercle de confusion inférieur à ≈ 1 px). **Apport de 2** : micro-relief granuleux qui accroche la lumière et bords éclairés. **Colorisation sélective** : décor désaturé bleu-gris, acteurs saturés. Reflets atténués pour éviter l'effet « paillettes ». |
| 10 | **Synthèse marquée** | Contours d'encre francs (2 px). Lumière en 3 aplats doux sur les acteurs, plus opaques. Relief granuleux et bords éclairés plus présents. Décor presque monochrome, grain plus présent, bloom réduit. Reste de la famille de 4 : translucidité, lumière interne, océan profond, profondeur de champ. |

Fonctionnement technique :
- Pour 9 et 10, une passe de masque supplémentaire distingue les acteurs du décor, en tenant compte des occultations.
- Le contour est calculé sur les ruptures de profondeur, multiplié par ce masque et par la netteté.
- Le décor translucide est dessiné après les acteurs (`decorLast`). Sans cela, une molécule de décor presque invisible peut masquer l'ARNm par la profondeur.
- **Ce défaut existe aussi dans le style 4**, que je n'ai pas corrigé pour ne pas modifier les 8 propositions d'origine. Selon l'instant, un tronçon d'ARNm peut disparaître derrière une molécule de foule. À corriger dans le site final.

Coût mesuré (Apple M5, Chrome, 3420 × 1902 px) : 4, 9 et 10 tiennent tous 60 i/s. La passe de masque
coûte un rendu de scène sans éclairage.

**Ma préférence : 9.** Elle garde intact ce qui a séduit dans 4 (on reconnaît la même image au premier
coup d'œil) et elle corrige ses deux faiblesses de lisibilité : les silhouettes des acteurs nets et la
concurrence d'un décor trop coloré. La 10 est plus lisible en image fixe et plairait à un public
habitué aux schémas, mais ses aplats et ses contours francs la rapprochent de l'illustration, au
détriment de la sensation « microscopie ». C'est une bonne réserve si les premiers tests montrent
que les élèves peinent à suivre les acteurs.

**Palette** : `docs/DIRECTION-ARTISTIQUE.md` (section 2) fixe une palette par rôle, vérifiée en
vision déficiente. Elle remplace certaines couleurs du prototype :
- l'ARNt passe de `#FF7AC8` à `#D04A94`, parce que l'ancien rose se confondait avec l'aqua du ribosome en deutéranopie ;
- U et G changent, parce que le vert de U contre l'orange de G était illisible pour les daltoniens.

Les prototypes 4/9/10 gardent leurs couleurs d'origine pour que la comparaison reste juste.
