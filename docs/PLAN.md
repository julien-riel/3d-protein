# Plan de réalisation

Chaque jalon se termine par : build vert, vérification dans Chrome, revue esthétique et revue scientifique (sous-agents Opus 5.5), corrections, commit. Voir `CONCEPTION.md` §5.

## Phase A — Cadrage

| Jalon | Contenu | Terminé quand |
|---|---|---|
| A1 | Dépôt git, Vite + Three.js, serveur local | http://localhost:5173 répond |
| A2 | Galerie de 8 propositions artistiques (`art-directions/`) | Les 8 vues s'affichent et s'animent |
| A3 | Dossier scientifique (`docs/SCIENCE.md`) | Séquences et faits sourcés ; contre-relecture faite |
| A4 | Conception, plan, `AGENTS.md` | Documents commités |
| A5 | **Choix de la direction artistique** par le commanditaire | `docs/DIRECTION-ARTISTIQUE.md` écrit, avec la grille de revue esthétique |

## Phase B — Socle

| Jalon | Contenu | Terminé quand |
|---|---|---|
| B1 | Moteur : renderer, boucle, post-traitement de la direction retenue, redimensionnement | Une scène de test tourne à 60 i/s |
| B2 | Ligne de temps : chapitres, lecture/pause, vitesse, glissement dans les deux sens | Glisser la barre rejoue exactement le même état |
| B3 | i18n FR/EN, bascule de langue, panneau d'information, survol et clic | Aucun texte en dur ; les deux langues complètes |
| B4 | Données : `insulin.js` généré depuis `SCIENCE.md`, `genetic-code.js`, test de cohérence | La traduction du CDS par le code redonne les 110 acides aminés |
| B5 | Bibliothèque de molécules : ADN, ARN, nucléotides, acides aminés, membrane | Une page « planche de molécules » les montre toutes |

## Phase C — Chapitres

Un jalon par bloc ; chacun est jouable seul dès qu'il est commité.

| Jalon | Chapitres | Points de vigilance scientifique |
|---|---|---|
| C1 | 0 Cellule β, 1 Transcription | Brin matrice lu 3'→5', ARN synthétisé 5'→3', U à la place de T |
| C2 | 2 Maturation, 3 Export | Deux introns, coiffe, poly-A ; l'ADN ne sort pas du noyau |
| C3 | 4 Charge des ARNt, 5 Initiation | Spécificité des synthétases ; balayage jusqu'à AUG ; ARNt initiateur au site P |
| C4 | 6 Élongation | Sites A/P/E ; essais et rejets d'ARNt ; liaison formée par l'ARN ribosomique |
| C5 | 7 Adressage au RE, 8 Terminaison | Peptide signal, SRP, translocon ; facteur de terminaison (pas un ARNt) |
| C6 | 9 Repliement, 10 Maturation finale | Trois ponts disulfure aux bonnes positions ; clivage du peptide C ; structure PDB |

## Phase D — Finition

| Jalon | Contenu |
|---|---|
| D1 | Bandeau de séquence synchronisé, table du code génétique interactive |
| D2 | Mode « ta séquence » |
| D3 | Panneau « simplifications assumées », glossaire bilingue |
| D4 | Accessibilité, mode mouvement réduit, repli sans WebGL, performance |
| D5 | Revue finale complète (esthétique et scientifique) sur l'ensemble du parcours |

### Défauts connus, reportés au jalon D4/D5

Jalon C2 clos à 72,5/100 en esthétique (seuil 75, six passes) et 97/100 en science. Restent à traiter :

- **Mobile, export (134–159 s)** : la mRNP passe sous le panneau (19 à 49 % du sujet) ; pore réduit à des fragments à l'arrimage ; coiffe sous l'en-tête à la traversée ; enveloppe nucléaire non nommée.
- **Bureau, pore (143,5–151 s)** : moitié gauche du pore sous le panneau ; viser l'axe du canal au milieu de la zone libre.
- **Repli de l'ARNm (125,1–125,7 s)** : trop rapide (0,6 s) ; l'étaler sur 2 à 3 s.
- **Étape « pré-ARNm complet » (87–95 s)** : Pol II nette à la place du pré-ARNm ; brins parallèles lus comme plusieurs ARN ; images sans sujet à 93 et 105–106 s.
- **Queue poly(A) (122–125 s)** : poly(A) polymérase nommée mais non montrée ; queue petite et hors foyer au début de l'étape.
- **Couleurs à l'écran** : splicéosome (98,5 s), coiffe, Pol II légèrement hors tolérance selon le plan.
- **« Dans la scène »** : ne tient pas compte de l'occlusion ni de la netteté.
- **Mouvement réduit** : 107,84 s (3,9 % sous l'interface), plan fixe large à 98,5 s, fin du chapitre 1 à 79,88 s.
- **Divers** : anneaux du pore et nucléosomes trop clairs hors foyer ; entrée du chapitre 2 à 80 s (36 à 65 ms) ; palier de qualité de départ instable ; « boîte TATA » au bord gauche en mobile à 45 s.
- **Chapitres 0–1** : 3′ de l'ARN non nommé pendant le vol du NTP ; « NTP » trop bref ; Pol II en coupe lue comme deux objets ; à-coups 66,4–68,3 s (l'ARN avance d'un nucléotide par pas pendant la transcription accélérée) ; sujet net ne correspondant pas au texte à 20 s ; chromatine trop petite à 27 s ; étiquettes mal ancrées à 17, 60,5 et 66 s.
- **Socle** : estompage de sélection sur horloge réelle ; géométries de `prepare` non libérées ; chunk de plus de 900 kB.

Jalon C3 clos à 77,5/100 en esthétique (seuil 75, trois passes) et 99/100 en science. Restent à traiter :

- **Transfert de la méthionine (181–183,5 s)** : la perle se déplace devant la MetRS, de clarté voisine (contraste 1,07 à 1,23:1) ; cadrer le trajet sur le fond ou renforcer le liseré.
- **Étape « coiffe » (190–192,5 s)** : coiffe et eIF4F sous le panneau, aucune étiquette ; commencer sur le plan de 193 s.
- **Mobile** : pastilles « Extrémité 3′ (CCA) » (181,5–182,3 s) et « AUG » (202–203 s) posées sur le sujet.
- **ARNt seul sur le fond (176–189 s)** : contraste 2,0 à 2,2:1 pour 3:1 demandé.
- **Mouvement réduit** : sujet petit aux étapes « balayage » et « codon initiateur » (0,21 à 0,22 de la hauteur).
- **Couleurs à l'écran** : méthionine et adénosine (163 s), eIF (197 s), ARNt (203 s), 40S (214 s) entre 0,037 et 0,047.
- **Anticodon (202–205 s)** : le A paraît plus petit que le U (profondeur) ; forme en L de l'ARNt peu lisible ; bases d'anticodon petites en mobile.
- **Divers** : eIF4F et facteurs regroupés du même rose ; « Dans la scène » liste la coiffe hors champ (215–219 s) ; coût du gros plan à 203 s (18,7 ms) ; deux images à 117 ms à l'entrée du chapitre 4.

Jalon C4 clos à 77,5/100 en esthétique (seuil 75, trois passes : 57,5 ; 71,25 ; 77,5) et 100/100 en science. Restent à traiter :

- **Tailles des bases appariées (233,6–237 s, 252,6 s, et chapitre 5 à 205 s)** : les copies agrandies de l'anticodon prennent l'échelle de la base d'en face ; leur donner celle de leur propre base (purine grande, pyrimidine ≈ 0,7×).
- **Centre peptidyl-transférase (239,3–241 s)** : masqué par les deux acides aminés au début de la liaison, ancre d'étiquette sur l'acide aminé, traits de rappel croisés à 242 s.
- **ARNt voisins** : deux ARNt du même magenta fusionnent (226,2 ; 230,3 ; 258,3 ; 265,6 s) ; teinte « déjà vue » sur l'ARNt du site P pendant les essais et cycles rapides.
- **Légende** : pastille « Méthionine » ivoire alors que la perle est grise (221,4–225,3 s) ; « ARNt initiateur » encore listé à 248,4 s.
- **Deutéranopie, liaison (241,8 s)** : ARNt et 60S estompée à 1,3–1,7:1 ; estomper la 60S vers le clair.
- **Hiérarchie des plans serrés (222–248 s)** : la 60S claire couvre 50–70 % de l'image, l'ARNt net a 2,5 à 3 fois moins de luminance ; `oofDim` sur la 60S hors foyer.
- **Mouvement réduit** : tunnel coupé et étiquette dans l'en-tête à l'accélération (260,5–266 s) ; Met et Ala superposées à 240,8 s.
- **Couleurs à l'écran** : ARNt à 263 s (0,083), 60S à 237,3 s (0,053) et sur le plan du tunnel, 40S jusqu'à 0,048 ; eEF2 non mesurable.
- **Divers** : ARNt annoncé absent du champ pendant 0,6 s au début des étapes 2 et 3 ; essai rejeté lu face au codon suivant (230,3 s) ; première lettre du bandeau contre le marqueur 5′ en défilement ; encadré d'échelle sur l'ARNm (239,5 s) et la 40S (267–273 s) ; ARNt sortant qui s'efface au lieu de partir ; coût d'un saut dans le chapitre (≈ 0,4 s) ; bandeaux des autres chapitres à revoir après le changement de `.seq-end`.

Jalon C5 clos **sous le seuil** : 71,25/100 en esthétique après quatre passes (63,75 ; 68,75 ; 71,25 ; 71,25 ; seuil 75), 100/100 en science. Sept critères à 3/4, palette à 2/4. Restent à traiter :

- **Peptide C de la proinsuline (366,4–376 s)** : milieu de l'arc violet ardoise (clarté 0,40–0,53 pour 0,813), assombri hors foyer ; élargir la zone nette (`focusRange` ≈ 3,8) ou rapprocher `PRO_FOCUS`.
- **Liaison étirée dans le canal (305–314 s)** : bâtonnet droit d'environ 5 diamètres de perle, gris puis orange, à travers Sec61 (`outsideSlots`, `setLoopProfile`) ; borner la longueur d'une liaison.
- **Départ de la SRP (296,5–304 s)** : la SRP reste immobile puis s'efface sur place ; trajectoire courbe d'au moins 4 unités dès 299,5 s. Elle masque Sec61 et est l'objet le plus lumineux (Y 0,59 contre 0,20) de 299 à 302,6 s.
- **Saut à froid dans le chapitre 7** : ≈ 0,7 s.
- **Colonne de gauche** : niveau (normal, introduction repliée, resserré) décidé par étape, donc titre et texte qui bougent d'une étape à l'autre ; le décider par chapitre. À 60 s, mode resserré alors que la place semble suffire.
- **Étiquettes** : « GTP hydrolysés » débordant sur l'étape 6 (302,5–303,5 s) ; « Bouchon écarté » visant l'amas du peptide signal, « Peptide signal en boucle » affiché avant que la boucle se lise (303,6–309 s) ; en mobile, étiquettes sur le sujet à 306, 346 et 371,5 s, Sec61 sous l'encadré d'échelle à 293 et 350,5 s, bout du domaine Alu contre le panneau.
- **Cadrage** : Sec61 à 18 % de la hauteur à 296,6 s ; translocon coupé par le haut à 289,6 s ; chaîne sortant par le haut à 347,8 s ; plan réduit de la coupure large (signal peptidase à 20 %).
- **Couleurs à l'écran** : 40S 0,039–0,061 et 60S 0,043 (332,7 et 351,2 s, gros plan `closeFade`) ; perles de chaîne 0,04–0,09 ; chaîne A cyan vue dans le tunnel (335, 344 s).
- **Contraste** : signal peptidase et Sec61 faibles sur le fond de la lumière (360–366 s) et deux bleus voisins en deutéranopie ; chaînes A et B du même jaune en deutéranopie (compensé par les étiquettes).
- **Divers** : intérieur de la 60S chargé en gros plan (326–343 s) ; traits d'encre coupant les perles vers 312 s ; règle `partlyIn` de « Dans la scène » et teintes d'eRF1/peptide C non revues hors des chapitres 7–8.

Jalon C6 clos **sous le seuil** : 66,25/100 en esthétique après quatre passes (63,75 ; 65 ; 70 ; 66,25 ; seuil 75) suivies d'une finition non renotée, 100/100 en science. Critères hiérarchie, cadrage et mouvement à 2/4 à la dernière passe. Restent à traiter :

- **Hiérarchie pendant les coupures (464–490 s)** : zinc et voisines assombris, mais le plan net n'a pas pu être resserré (écart lecture/saut de 3/255) ; à revoir par un réviseur.
- **Cadrage** : vésicule de transport à ≈ 8 % de la hauteur (421–428 s) ; Golgi sous la colonne et la barre de lecture pendant le bourgeonnement et l'acidification (448,5–457,5 s, `uiScan` 29–43 %) ; en mobile, proinsuline repliée à ≈ 14 % (417 s) et hexamère à ≈ 20 % (493 s) ; `stepStartCheck` ne voit pas ces cas (il compte toute la charge du Golgi).
- **Deutéranopie** : cystéines, chaînes A et B du même jaune (compensé par les étiquettes, le bâtonnet blanc et la taille des perles de A) ; CPE translucide et voisines du même beige à 487 s.
- **Étiquettes sur le sujet** : « Dimère de proinsuline » (438,5 s), « Hexamère de proinsuline » (445,5 s), « Arg31–Arg32 » (474 s), « Lys64–Arg65 » (487 s) ; en mobile « 3 ponts disulfure » (417, 515 s) et « Pont S–S B7–A7 » (402,9 s) ; traits croisés au plan replié (420 s) ; en mobile « His B10 » et « 2 Zn²⁺ » absents.
- **Couleurs à l'écran** : PC1/3 (teinte relevée à l'écran par `screenGain`, à remesurer), chaîne B 0,035 à 514 s, zinc 0,038 à 499,5 s, cystéine 0,06–0,074 à 416–419 s, peptide C flou du chapitre 9.
- **Cœur dense** : l'étape commence sur le gros plan de l'hexamère (503,4 s) ; fond cristallin du plan final gris et non ambré.
- **Mouvement réduit** : 12 coupes internes entre 467 et 498 s ; arrêt de fin d'étape manqué trois fois par un réviseur, non reproduit (une lecture lancée dans les 0,1 s avant une frontière la franchit).
- **Mobile** : panneau débordant à 394,5 et 515 s (texte d'étape long) ; à 300 s le bandeau masque 14 px du texte d'étape.
- **Fin de piste** : pas de signal de fin ni d'invitation à revoir (à faire en phase D).

Jalon D4 (construction, côté interface et plateforme ; chapitres 3D non modifiés). Traité :

- **Socle, chunk de plus de 900 kB** : découpé (`vite.config.js`, `codeSplitting`) en `three` (148 kB gzip), `chapters` (73), `molecules` (58), `picking` (98), `main` (34) ; total inchangé (≈ 410 kB gzip), aucun morceau au-delà de 900 kB. Pas d'import dynamique des chapitres : la barre de temps doit pouvoir sauter à tout instant, `enter()` est synchrone.
- **Mouvement réduit, frontière franchie dans les 0,1 s** : arrêts calculés par `src/core/reduced-stops.js` (testé, `tests/reduced-stops.test.js`) ; vérifié dans la page (`matchMedia` surchargé avant chargement) : pas de lecture automatique, arrêt à 37,9 s, caméra immobile en lecture, règle CSS `prefers-reduced-motion` présente.
- **Colonne de gauche** : niveau décidé par chapitre (étape la plus longue du chapitre, réserve d'une rangée de pastilles) ; à 1440 × 913, niveau constant dans chaque chapitre sauf une étape du chapitre 7, adressage au RE (pastilles plus nombreuses que la réserve) ; en mobile, niveau 3 partout.
- **Mobile, 300 s** : texte d'étape entier (ligne « Étape n sur N · titre » sur une ligne, interligne resserré en mode resserré).
- **Repli sans WebGL et contexte perdu** : message bilingue, outils 2D, « Texte de la visite » ; reprise au même instant à `webglcontextrestored`.
- **Accessibilité** : « Texte de la visite » (aide), texte d'étape annoncé seulement en pause, cibles tactiles de 44 px sans changement de mise en page, contrastes de l'interface ≥ 4,5:1 (mesurés, fond `--panel-solid`).

Reste ouvert après D4 :

- **Mobile, texte d'étape coupé d'une ligne (16 px)** à 220,6–227,6 s et 349,6 s ; dernière ligne sous le fondu à 18 autres instants (171–392 s). La colonne est bornée à 36 % de la hauteur (cadrage déterministe) : à traiter par des textes plus courts ou un autre partage de l'écran.
- **Table du code, colonne de 355 à 500 px** : codon et acide aminé serrés (2 px) pour tenir sur une ligne.

Jalon D4 (construction, côté 3D : mise en scène, étiquettes, fluidité ; récit et faits inchangés). Traité :

- **Sauts d'étiquettes** : 0 saut de plus de 40 px sur 0–518 s à 1440×900 (44 avant), 1440×800 et 390×844, jamais plus de 3 étiquettes. Choix d'ancre continu (`src/ui/overlay.js`, `labelAmong`) : un candidat qui cesse de convenir s'efface en fondu au lieu de céder sa place d'un coup ; options `weights`, `blend` (l'ancre glisse d'un point voisin à l'autre, en fondu si les candidats en balance sont loin), `order` (premier point d'une liste qui convient), `near`. Points candidats qui glissent avec la molécule (pré-ARNm, 5′UTR), fenêtres retouchées (chapitres 1, 2, 4, 6, 8). `labelDurations` : aucune nouvelle étiquette sous 2,8 s aux trois formats (une de moins à 1440×900) ; `labelRays` : aucune nouvelle ancre hors de son objet (échantillons de 1 à 262 s).
- **`seekCheck` sur toute la piste (pas de 4 s)** : deux causes trouvées et corrigées. 50–70 s : couleur du NTP caché qui dépendait du dernier NTP envoyé, lue par le hors-foyer (`01-transcription.js`, et `main.js` qui ignore les instances d'échelle nulle) ; 454–462 s : le voile du Golgi (fondu propre `userData.fade`) n'était appliqué qu'au saut, jamais en lecture (`10-final-maturation.js`). Bornes des acteurs recalculées quand leurs sommets changent (`main.js`).
- **Gel à 267,7 s** : 141–151 ms (développement) → 25 ms. Cause : les sous-unités entières du ribosome des ribosomes arrimés à la membrane du RE, construites d'un bloc ; préparées par tranches (`prepareRibosomeGeometry`, `prepareErMembraneGeometry`), scène du RE construite pas à pas (`buildErSceneSteps`).
- **Mémoire** : géométries 26 → 26 → 26 après deux allers-retours 0 → 518 → 0 s (une de plus par aller-retour avant : géométrie partagée des NTP jamais relâchée au chapitre 1).
- **Images lentes aux entrées des chapitres 2 et 3** (suite D4) : plans du chapitre 2 calculés dans `prepare` et repris à l'entrée si la mise en page n'a pas changé (`layoutKey`), un état d'ARN par instant dans `buildShots` (29 → 10 ms) ; complexe de transcription (`transcriptionComplexSteps`), enveloppe nucléaire (`nuclearEnvelopeSteps`), acteurs du chapitre 3 et scène du chapitre 4 construits pas à pas ; shaders des chapitres 2 et 3 compilés à l'avance (`src/chapters/prepare-util.js`). Pire image, production (`vite preview`, 1440×797, deux passes) : 80 s 42/29 → 20/12 ms ; 123,3 s 50/29 → 26/20 ms ; 153,2 s 28/27 → 26/25 ms. Développement : 80 s 37–47 → 16–17 ms.
- **`stepStartCheck`, coiffe absente à 80 s** : au début de l'étape, la coiffe n'est pas encore posée (elle l'est de 1,4 à 4,2 s, comme le dit le texte) ; le sujet de l'étape est l'extrémité 5′ du transcrit, puis la coiffe (`02-processing.js`, `SUBJECT.cap`). Vu à 80,6 s : extrémité 5′ nommée, dans le cadre.

Reste ouvert après D4 (3D) :

- **Image la plus lente aux frontières** (production, après la suite D4) : 25–26 ms à la préparation du chapitre 4 (153,2 s : un ARNt, `createTrna`, coûte à lui seul 18 ms), 27–30 ms vers 368,3 s (préparation du chapitre 9) et 21–22 ms à l'entrée du chapitre 10 (421 s), inchangés. Les mesures varient de ±10 ms d'une passe à l'autre.
- **Étiquettes courtes déjà présentes** : « Barrière FG » 2,3–2,5 s, « Complexe du pore nucléaire » 2,7 s ; en mobile, « Pré-ARNm » morcelé (87,8–90,6 s, étiquette couverte), comme avant.
- **`stepStartCheck`** : 5 échecs restent (sujet petit à 6,8, 13,8, 26,3, 30,8 et 87,3 s : chapitre 0 sans sujet déclaré par étape, puis chapitre 2) ; non traités.
- **Cadrage et gestes clés (coupures 464–490 s, vésicule 421–428 s, liaison étirée 305–314 s, départ de la SRP, « cœur dense » à 503,4 s, étiquettes à 438,5–487 s, peptide C assombri 366–376 s), hiérarchie des chapitres 5 et 6, couleurs à l'écran des chapitres 6 à 10, mobile (texte coupé, panneau débordant à 394,5 et 515 s)** : non traités, voir les jalons C5 et C6 et la liste ci-dessus.

## Risques

| Risque | Parade |
|---|---|
| Post-traitement trop coûteux (profondeur de champ) | Qualité adaptative ; budget mesuré dès B1 |
| Glissement arrière de la barre de temps incohérent | État fonction pure du temps, imposé dès B2 et testé |
| Erreur dans la séquence | Table unique issue de `SCIENCE.md`, test automatique en B4 |
| Dérive entre textes français et anglais | Test qui compare les clés des deux dictionnaires |
| Scène illisible à cause de l'encombrement | Revue esthétique à chaque jalon, critère « lisibilité pédagogique » |
