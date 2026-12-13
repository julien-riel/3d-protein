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

- **Départ de la SRP (299,6–302,5 s)** : départ visible dès 299,6 s et non 299,5 s (la SRP ne part qu'une fois le peptide signal engagé, test « ordre des événements ») ; trajectoire courbe d'≈ 2,1 unités et non 4 (plus longue, la SRP sortait du cadre avant d'avoir été nommée 2,8 s) ; estompée, elle reste plus claire que Sec61 (Y 0,50 contre 0,21 à 300 s), sous la 60S floue (0,57), et masque encore 13–16 % de Sec61 jusqu'à 300,5 s.
- **Saut à froid dans le chapitre 7** : ≈ 0,7 s.
- **Colonne de gauche** : niveau (normal, introduction repliée, resserré) décidé par étape, donc titre et texte qui bougent d'une étape à l'autre ; le décider par chapitre. À 60 s, mode resserré alors que la place semble suffire.
- **Étiquettes** : en mobile, étiquettes sur le sujet à 306, 346 et 371,5 s, Sec61 sous l'encadré d'échelle à 293 et 350,5 s, bout du domaine Alu contre le panneau.
- **Cadrage** : translocon coupé par le haut à 289,6 s ; chaîne sortant par le haut à 347,8 s ; plan réduit de la coupure large (signal peptidase à 20 %).
- **Couleurs à l'écran** : 40S 0,039–0,061 et 60S 0,043 (332,7 et 351,2 s, gros plan `closeFade`) ; perles de chaîne 0,04–0,09 ; chaîne A cyan vue dans le tunnel (335, 344 s).
- **Contraste** : signal peptidase et Sec61 faibles sur le fond de la lumière (360–366 s) et deux bleus voisins en deutéranopie ; chaînes A et B du même jaune en deutéranopie (compensé par les étiquettes).
- **Divers** : intérieur de la 60S chargé en gros plan (326–343 s) ; traits d'encre coupant les perles vers 312 s ; règle `partlyIn` de « Dans la scène » et teintes d'eRF1/peptide C non revues hors des chapitres 7–8.

Jalon C6 clos **sous le seuil** : 66,25/100 en esthétique après quatre passes (63,75 ; 65 ; 70 ; 66,25 ; seuil 75) suivies d'une finition non renotée, 100/100 en science. Critères hiérarchie, cadrage et mouvement à 2/4 à la dernière passe. Restent à traiter :

- **Cadrage** : Golgi sous la colonne et la barre de lecture pendant le bourgeonnement et l'acidification (448,5–457,5 s, `uiScan` 29–43 %) ; en mobile, proinsuline repliée à ≈ 14 % (417 s) et hexamère à ≈ 20 % (493 s) ; `stepStartCheck` ne voit pas ces cas (il compte toute la charge du Golgi).
- **Deutéranopie** : cystéines, chaînes A et B du même jaune (compensé par les étiquettes, le bâtonnet blanc et la taille des perles de A) ; CPE translucide et voisines du même beige à 487 s.
- **Étiquettes sur le sujet** : en mobile, pastille « Hexamère de proinsuline » poussée par le panneau contre la boucle basse (445,5 s), « 3 ponts disulfure » (417, 515 s) et « Pont S–S B7–A7 » (402,9 s) ; traits croisés au plan replié (420 s) ; en mobile « His B10 » et « 2 Zn²⁺ » absents.
- **Couleurs à l'écran** : PC1/3 (teinte relevée à l'écran par `screenGain`, à remesurer), chaîne B 0,035 à 514 s, zinc 0,038 à 499,5 s, cystéine 0,06–0,074 à 416–419 s, peptide C flou du chapitre 9.
- **Cœur dense** : « Cœur dense » posé sur l'hexamère central ; fond cristallin du plan final gris et non ambré.
- **Mouvement réduit** : 12 coupes internes entre 467 et 498 s ; arrêt de fin d'étape manqué trois fois par un réviseur, non reproduit (une lecture lancée dans les 0,1 s avant une frontière la franchit).
- **Mobile** : à 394,5 et 515 s, texte d'étape entier (22 et 66 px au-dessus du bas du panneau) mais la rangée « Dans la scène » / « Simplifications » déborde (71 et 26 px), masquée et atteinte en faisant défiler.
- **Fin de piste** : pas de signal de fin ni d'invitation à revoir (à faire en phase D).

Jalon D4 (construction, côté interface et plateforme ; chapitres 3D non modifiés). Traité :

- **Socle, chunk de plus de 900 kB** : découpé (`vite.config.js`, `codeSplitting`) en `three` (148 kB gzip), `chapters` (73), `molecules` (58), `picking` (98), `main` (34) ; total inchangé (≈ 410 kB gzip), aucun morceau au-delà de 900 kB. Pas d'import dynamique des chapitres : la barre de temps doit pouvoir sauter à tout instant, `enter()` est synchrone.
- **Mouvement réduit, frontière franchie dans les 0,1 s** : arrêts calculés par `src/core/reduced-stops.js` (testé, `tests/reduced-stops.test.js`) ; vérifié dans la page (`matchMedia` surchargé avant chargement) : pas de lecture automatique, arrêt à 37,9 s, caméra immobile en lecture, règle CSS `prefers-reduced-motion` présente.
- **Colonne de gauche** : niveau décidé par chapitre (étape la plus longue du chapitre, réserve d'une rangée de pastilles) ; à 1440 × 913, niveau constant dans chaque chapitre sauf une étape du chapitre 7, adressage au RE (pastilles plus nombreuses que la réserve) ; en mobile, niveau 3 partout.
- **Mobile, 300 s** : texte d'étape entier (ligne « Étape n sur N · titre » sur une ligne, interligne resserré en mode resserré).
- **Repli sans WebGL et contexte perdu** : message bilingue, outils 2D, « Texte de la visite » ; reprise au même instant à `webglcontextrestored`.
- **Accessibilité** : « Texte de la visite » (aide), texte d'étape annoncé seulement en pause, cibles tactiles de 44 px sans changement de mise en page, contrastes de l'interface ≥ 4,5:1 (mesurés, fond `--panel-solid`).

Reste ouvert après D4 :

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
- **Étiquettes courtes déjà présentes** : « Barrière FG » 2,3–2,5 s, « Complexe du pore nucléaire » 2,7 s ; en mobile, « Pré-ARNm » morcelé (87,8–90,6 s, étiquette couverte), « Membrane du RE » 0,1 s (291,6 s) et « Récepteur de la SRP » 2,7 s (293,8 s), comme avant.
- **`stepStartCheck`** : 5 échecs restent (sujet petit à 6,8, 13,8, 26,3, 30,8 et 87,3 s : chapitre 0 sans sujet déclaré par étape, puis chapitre 2) ; non traités. Mesures (D4, gestes clés) : hauteur des points nets 0,27 (6,8 s), 0 (13,8 s, caméra en recul entre deux plans), 0,20 (26,3 s), 0,19 (30,8 s, 0,43 à 32 s) ; les nucléosomes et les granules ne sont pas des « acteurs » (pas de masque), le contrôle ne voit que l'ADN du gène et le noyau : déclarer un sujet par étape ne suffit pas, il faut aussi recadrer la plongée ou compter ces objets.
- **Hiérarchie des chapitres 5 et 6, couleurs à l'écran des chapitres 6 à 10** : non traités (couleurs : seul le peptide C du chapitre 8 a été remesuré, ΔE ≤ 0,05), voir les jalons C4 à C6.

Jalon D4 (gestes clés, côté 3D et colonne mobile ; récit et faits inchangés). Traité, mesuré avant et après, vu à 1440×900, 1440×800 et 390×844 :

- **Coupures (464–490 s)** : voisines (rôle `chainBOther`, `tagNeighbours`) assombries de 0,3 de plus et zinc de 0,8 pendant les coupures, zone nette resserrée de 3 à 1,4 (`CUT_RANGE`) : au bureau, sujet Y 0,22–0,24, voisines 0,17–0,18 → 0,12–0,13, zinc 0,18–0,19 → 0,08–0,10, voisines floues 11–15 % → 43–55 % ; en mobile, voisines 0,12–0,13 → 0,08–0,09, zinc 0,20–0,21 (égal au sujet à 474 s) → 0,11–0,12. Plan serré sur la molécule entière en mobile (sujet sous l'interface 0,15 → 0). Étiquettes des sites sous la molécule (`clear`, `side`). L'écart lecture/saut (1/255 à 477,5 et 490,5 s) venait du fondu des enzymes passé à `setPresence`, réécrit à l'entrée d'un chapitre : passé par `userData.fade`, 0 écart.
- **Vésicule de transport (421–429 s)** : approche puis élargissement vers la face cis ; hauteur 0,10 → 0,29–0,48 (bureau), 0,13–0,23 (mobile) ; nommée dès ≈ 421,5 s ; mouvement ≤ 1,1 %/image, ≤ 4,4°/s.
- **« Dimère » et « Hexamère de proinsuline » (438,5, 445,5 s)** : pastilles hors des molécules (`clear`).
- **« Cœur dense » (503 s)** : le plan et la mise en réseau commencent 2,2 s plus tôt (`CORE_LEAD`) ; cœur à 0,92 de la hauteur et nommé dès 503,6 s au bureau (mobile : nommé à 503 s au lieu de 504,5–505 s).
- **Chapitre 7** : liaisons bornées à 1,5 pas d'acide aminé (`boundLinks`, er-scene.js ; liaison la plus longue 1,13 → 0,44 unité, 305–314 s) ; engagement du peptide signal plus vif (24,6–25,6 s du chapitre) et SRP qui part dès qu'il est fini (299,6 s au lieu de 300,2 s), en courbe le long de la membrane en s'en éloignant, estompée une fois le ribosome posé (part de Sec61 masquée 0,21–0,27 → 0,13–0,16 jusqu'à 300,5 s, puis ≤ 0,04) ; Sec61 à 0,18 → 0,41 de la hauteur à 296,6 s (plan du transfert amorcé 2,4 s avant l'étape) ; « GTP hydrolysés » (299,1–302,5 s) et « La SRP repart » (qui ne s'affichait plus) ancrées près du domaine M, finies avant l'étape 6 ; « Bouchon écarté » au bout du bouchon, après « Translocon Sec61 » ; « Peptide signal en boucle » sous la boucle, nommé à 307,1 s ; mouvement réduit : second plan fixe du transfert cadré sur 5 unités autour du point net (2,6 avant), la SRP qui part y reste entière.
- **Peptide C de la proinsuline (366,4–376 s)** : zone nette 3,0 → 3,8 (`PRO_RANGE`, reprise au début du chapitre 9) ; flou du haut de l'arc 0,8–1,6 px → 0 ; `swatchLit` ΔE 0,067 → 0,014 (370 s), 0,108 → 0,05 (375,8 s).
- **Mobile, texte d'étape coupé (220,6–227,6 s, 349,6 s)** : au niveau 3, si le texte d'étape dépasse encore, le titre du chapitre est masqué à l'œil (gardé pour les lecteurs d'écran, `bare`, main.js et ui.css) et le fondu du bas raccourci : aux 79 débuts d'étape, texte entier (10 px au moins au-dessus du bas) ; titre masqué à 7 débuts d'étape (171,6 ; 220,6 ; 225,2 ; 239,8 ; 297,1 ; 312,6 ; 349,6 s). Bureau inchangé (niveau 3 réservé à l'écran étroit).

### Jalon D5

Corrections de la revue finale (science d'abord, puis esthétique). Mesuré avant et après, vu à 1440×900, 1440×800 et 390×844.

Science, traité :

- Sources vérifiées ajoutées à `SCIENCE.md` §10 (PDB 2KQP : Yang et al., J. Biol. Chem. 285:7847–7851, 2010 ; PDB 1MSO : Smith, Pangborn et Blessing, Acta Cryst. D 59:474–482, 2003) et reprises dans les crédits ; définition de Kozak (positions comptées depuis le A de l'AUG, +1) au glossaire et à l'étape « codon initiateur ».
- Textes précisés (FR et EN) : longueur de l'ARNm mature sans la queue poly(A) ; position bancale de l'inosine ; essais d'ARNt de l'élongation (aucune paire Watson-Crick pour l'un, deux sur trois pour l'autre, données tirées de `CYCLES[0].wrongs` et vérifiées par un test) avec « ✗ non apparié » au bandeau ; numérotation proinsuline / préproinsuline des sites de CPE ; insuline et peptide C libérés en quantités égales, rangée « Insuline + peptide C » au bandeau après la coupure.

Esthétique, traité :

- **ARNt séparés (227–243 s)** : recouvrement à l'écran 0,16–0,19 → 0,04 ; paire centrée (bas de l'ARNt 768 → 642 px sur 900).
- **Relief « papier froissé » des grandes coques** : bosses adoucies et normales lissées (Pol II, 40S, 60S, ARNt), reflet plafonné : stries claires de la Pol II 0,032 → 0,023, de la 40S 0,052–0,074 → 0,039–0,048.
- **Couleurs** : compensation de la Pol II par rôle (`rnaPolII`, `style/index.js`) : ΔE au net 0,029–0,08 → 0,015–0,022 (1440×900, 42–70 s). Atténuation de contexte (`style.setContext`) : Pol II pendant les étapes « bulle » et « une base à la fois » (44,5–62,5 s), 40S de la coiffe au codon initiateur (189–205 s).
- **PC1/3 (464–484 s)** : corps sombre à son hex, mat et opaque, liseré clair (`rimLight`) : clarté 0,60–0,69 → 0,35–0,50, ΔE 0,19–0,29 → 0,005–0,05 au bureau ; liseré à 4,0–5,5:1 du fond.
- **Cadrage** : élongation et transcrit (62–80 s) cadrés par `fitShot` sur la Pol II, l'hybride et le transcrit jusqu'au bout 5′, plan de fin partagé avec le début du chapitre 2 (`gene-scene.js`) ; en mobile, échecs de `stepStartCheck` à 62,5 et 71 s levés, « Hybride ARN-ADN » 2,1 → 7,4 s. Intron 2 : recadrage lent sur le splicéosome et le lasso au branchement (109,1 s). Coupure en 3′ : plan serré tenu jusqu'après la coupure (écart visible 119,6–120,4 s), puis recul vers la queue. Granules neufs en mouvement réduit : formés dès 14,4 s (16,5 avant), ≈ 12 % de la hauteur. Encadré d'échelle ajouté aux zones d'interface de la caméra (grand écran).
- **Fin (506–518 s)** : cœur dense en décor du granule (ambre désaturée sombre, mate, voilée) au lieu de perles grises brillantes ; clarté p50 0,31 → 0,26, contraste avec le sujet ≈ 4,8:1.
- **Deutéranopie (389–417 s)** : cystéines d'un pont 1,45 fois plus grosses (indice de taille).
- **Membrane du RE (289–302 s)** : tranche de la bicouche plus dense (opacité 0,14 → 0,4), lue en deux traits.
- **Mineurs** : notation « 3′-UUC-5′ » jamais coupée (gluon de mot, `i18n/core.js`) ; en-tête collant dans « Ta séquence » ; titre d'étape entier en mobile (296–302 s) ; eRF3 voilé devant eRF1 (337–343 s).

Non-régression (plages touchées, trois formats et mouvement réduit) : aucun nouvel échec de `stepStartCheck` ni de `reducedCheck` (trois échecs de moins en mouvement réduit à 70,9–79,9 s, un de moins à 80 s en mobile), `seekCheck` 0 écart, 0 saut d'étiquette, aucune nouvelle étiquette sous 2,8 s. Balayage final au bureau (1440×900, 0–518 s) : `seekCheck` tous les 4 s 0 écart, `cameraScan` 0 saut, mouvement ≤ 2,8 %/image (14,6 s), rotation ≤ 28,8°/s, 3 étiquettes au plus ; console sans erreur ni avertissement ; anglais complet sur les étapes touchées.

Passe 2 (seconde revue esthétique), traité :

- **Ponts disulfure (389–420 s, 499 s, 514–518 s)** : bâtonnet clair en deux demi-bâtonnets qui partent de chaque soufre (rayon 0,38 × la cystéine), classe lueur à noyau le long de l'axe et halo jaune, dessinés après les perles et rapprochés de la caméra d'un rayon de cystéine (`uDepthBias`) ; vues des ponts cherchées presque perpendiculaires (73°, 86°, 83° à la formation, 55–59° avant) ; étiquette au milieu du pont le moins caché. Longueur visible : 0–23 px → 38–71 px à la formation (bureau), 16–60 px à 417 et 515 s dans les trois formats. ΔE (`swatchLit('disulfide')`) : aucune mesure possible avant (rayons dans les perles) → 0,018–0,030 au bureau ; jusqu'à 0,056 en 1440×800 et 0,043 en mobile à 401,5–405 s. Ponts des voisines atténués avec elles (`bridgeGlow`).
- **Membrane du RE (293–316 s)** : voile entre les deux traits de la coupe (opacité 0,18), traits plus fins ; « Membrane du RE » nommée 292–298,7 s puis 303–306 s (3 étiquettes au plus entre les deux).
- **Gros plans des coupures (464–490 s)** : voisines hors de la bande nette (plage nette 1,4 → 0,95), sans liseré d'encre (`userData.noInk`) ; milieu de la boucle de peptide C de la molécule suivie estompé.
- **Fin (503–518 s)** : liseré d'encre coupé dès ≈ 1 px de flou ; ambre du cœur relevée (× 0,55 → × 0,78) ; monomère final à 47 % de la hauteur au bureau (40 % avant), 43 % en 1440×800, 27 % en mobile (limité par la largeur).
- **PDI (385–415 s)** : gain d'écran retiré, corps à son hex, liseré clair : ΔE 0,10–0,17 → 0,006–0,075 (clarté 0,58–0,65 pour 0,58).
- **Panneau** : à chaque changement d'étape, le texte de l'étape revient dans le panneau ; « Simplifications assumées » se referme au changement de chapitre ; « Aller plus loin » reste ouvert.
- **Accrochage au pore (143–148 s, grand écran)** : cadrage du mouvement réduit repris (mRNP entière sur l'étape) avec la tranche de l'enveloppe ; « Enveloppe nucléaire » 0,1 + 1 s → 3,2 s.
- **Hexamère de proinsuline (442–448 s)** : lueur des deux Zn²⁺ vue à travers les chaînes, nommée « 2 Zn²⁺ » (3,1 s).
- **Chapitre 7 (279–300 s)** : chaîne du tunnel désaturée tant que la SRP et le peptide signal sont le sujet.
- **Ouverture** : vue d'ensemble tenue toute l'étape 1, plongée vers l'exocytose à 7 s. **Granules neufs** : approche plus courte, granules formés de 16,4 à 18,2 s (≥ 20 px dès ≈ 17 s).
- **ARNt** : bras plus fins (≈ 1,3 nm), coude marqué, boucle de l'anticodon en bulbe.
- **Mineurs** : coiffe et eIF4F hors du panneau dès ≈ 191 s ; queue poly(A) décollée du bord haut ; « Signal peptidase » jusqu'à 365,8 s ; lien « Directions artistiques » seulement avec `?debug` ; sites E/P/A et axes du tableau à 13 px ; étiquettes éclair supprimées ou allongées (NTP 3,4 s d'un seul tenant, « SRP » 3,8 s, « Enveloppe nucléaire » 3,2 s ; RE et seconde « Noyau » du chapitre 1 retirées) ; « chapitre suivant » arrive à la fin du fondu du raccord (275,8 s pour le chapitre 8, 279,5 avant).
- Libellés : « appariement incomplet », « Insuline + peptide C-Lys-Arg » tant que Lys-Arg reste ; simplifications déclarées (perles pontées × 1,45, eRF3 translucide, lueur du zinc, chaîne du tunnel grisée).

Passe 3 (retouches), traité :

- **Ponts disulfure brûlés** : plafond du bâtonnet × 1,75 (pic × 1,15) → × 1,0 sans surcroît au noyau ; liseré jaune sous le seuil du bloom, 1,7 → 1,4 × le rayon du bâtonnet. Part des pixels de luminance ≥ 0,95 dans la boîte de la molécule (396 / 405 / 417 / 499 / 515 s), bureau 0,23 / 0,17 / 0,45 / 1,44 / 1,40 % → 0,01 / 0,05 / 0,11 / 0,14 / 0,49 % (mêmes ordres en 1440×800 et en mobile) ; pixels écrêtés hors du noyau du bâtonnet 4–88 px → 0 ; trois ponts distincts, cystéines jaunes visibles de part et d'autre (417 et 515 s, vu). Prix : bâtonnet blanc cassé, ΔE 0,06–0,10 au bureau, 0,08–0,13 en mobile (0,02–0,04 avant).
- **PDI** : ombrage plus plat, liseré plus clair et fond local sombre (coque arrière noire translucide, option de rôle `hull`, `style/index.js`) : contraste avec le fond du lieu 3,0–4,7:1 au bureau, 3,8–4,7:1 en mobile (1,3–2,3:1 avant, mesuré avec les acteurs voisins dans l'anneau) ; ΔE ≤ 0,03 gardé là où il l'était (390–405 s), 0,04–0,05 ailleurs (0,04–0,05 avant).
- **Mobile, début de l'étape 2 (7 s)** : plongée vers l'exocytose finie au début de l'étape sur écran étroit (3,8–7 s, comme avant la passe 2), fusion du granule à 8,6 s sur les deux formats (granule entier au début de l'étape) ; « Noyau » et « Appareil de Golgi » nommés plus tôt (≥ 2,8 s en mobile) ; plus d'échec de `stepStartCheck` à 7 s (63 % sous le panneau avant).
- **Lecture ≠ saut à 11–12 s (introduit par la passe 2)** : la forme de la poche d'exocytose (Ω) était gardée en cache sur une clé arrondie mais calculée sur les valeurs exactes (écart de 1e-5 selon l'image précédente, 4 551 pixels différents) ; calculée désormais sur les valeurs arrondies (`membranes.js`) : `seekCheck` 0 écart, 8–13,5 s au pas de 0,5 s.
- **Mobile, SRP (278,5 s)** : échec déjà présent avant D5 (0,197 hors cadre, 12 décembre) : plan de la SRP amorcé 2,4 s avant l'étape sur écran étroit ; plus d'échec.

Reste ouvert après D5 :

- **ARNt, ΔE** : non corrigé par rôle (moyenne juste, clarté 0,538 pour 0,541 ; dispersion) : médiane ≈ 0,013, mais 0,058 en mobile à 180 s et 0,076–0,09 à 214 s (dans le ribosome).
- **Sujets sous « Outils »** : à 55 s, l'ADN qui traverse l'image passe sous l'en-tête (brin traversant, non compté par le cadrage) ; 91 et 124 s non repris.
- **Pastilles posées sur l'objet (10 et 173 s)**, **perles « jouet » des chapitres 9–10**, **guirlande de l'ARNm (126–136 s)** : non traités.
- **Mobile, 394,5 et 515 s** : rangée « Dans la scène » / « Simplifications » sous le bas du panneau, atteinte en faisant défiler (inchangé).
- **Intron 2, approche (107,3–108,3 s)** : boucle de l'intron sous la barre de lecture pendant ≈ 1 s (`uiScan`).
- **PC1/3** : corps à 1,2–1,65:1 du fond (sombre voulu), lisible par son liseré seulement.
- **Après la passe 3** : ponts disulfure blanc cassé (ΔE 0,06–0,13, choix contre le bloom) ; PDI à 1,4–3,4:1 si l'on compte les perles voisines dans l'anneau (≥ 3:1 avec le fond du lieu) ; traînée floue devant le lasso (94–106 s) non traitée ; « Membrane du RE » absente 298,7–303 s (limite de 3 étiquettes) ; mobile : « Coiffe 5′ » 2,5 s (146,3 s), « boîte TATA » 2,0 s (34,4 s) ; cinquième bouton de fin en mobile non reproduit (390×844, les cinq visibles).

### Clôture du jalon D5 (13 décembre 2026)

Revue scientifique finale : 98,5 puis 100/100 après corrections (aucun critère bloquant en défaut).
Revue esthétique finale, trois réviseurs indépendants successifs : 68,75 ; 70 ; 72,5/100. Le seuil de 75 n'est pas atteint ; le dernier rapport ne contient aucun constat bloquant. Le jalon est clos sous le seuil, décision à confirmer par l'auteur du projet.

Constats du dernier réviseur, non traités (par ordre d'utilité) :

1. 192 s : 43S coupé en haut à droite, Met-ARNtᵢ sous « Outils », coiffe minuscule près du panneau.
2. 386–409 s : auréole sombre autour de la PDI (coque arrière ajoutée pour le contraste), lue comme une ombre portée.
3. 7–14 s : membrane plasmique en disque plat, granule lisse à facettes, contenu non libéré à l'image.
4. 14–20 s : granules neufs à environ 1 % de la hauteur ; Golgi flou sur 60 % de l'image.
5. 26–31 s : fibre de chromatine à environ 8 % de la hauteur.
6. 91 et 124 s : pré-ARNm et queue poly(A) sous l'en-tête droit ; nucléosomes flous au premier plan.
7. 464–490 s : voisines encore presque aussi claires que le sujet.
8. 148–150 s : traversée du pore illisible, surtout en mobile.
9. 290–297 s : membrane du RE quasi invisible avant l'arrimage.
10. 228–245 s : ARNt peu lisibles en L ; sites P et A fondus à 228–237 s.
11. 506 s : cœur dense sous le panneau ; 101 et 217 s : ARNm sous le panneau.
12. Étiquettes clés tenues 2,5–3 s seulement (108,5 ; 467,5 ; 209 s).
13. Raccord 421 s (saut d'échelle) ; entrée brusque de la Pol II à 40–41 s.
14. Panneau : défilement non remis à zéro au changement de chapitre ; simplifications en 14 px ; « Aller plus loin » rogné en mobile.
15. Deutéranopie : eRF1/eRF3, chaînes A/B et cystéines distinguées par la taille seulement.

### Passe 4 sur les constats esthétiques (13 décembre 2026)

Mesures avant → après, à 1440×900 (bureau), 1440×800 et 390×844 (mobile) ; captures dans le dossier de travail de la passe (hors dépôt).

Corrigé :

- **Exocytose (7–14 s)** : membrane plasmique en voile courbe, cœur dense bosselé, hexamères qui sortent par le pore (7 à 9 grains visibles à 10,5–13 s). **TGN (14–20 s)** : granule qui bourgeonne au rebord de la citerne trans, à 37–50 % de la hauteur, Golgi au fond ; étiquette « Appareil de Golgi » sur la citerne (rayon d'étiquette juste sur les trois formats). `stepStartCheck` 14 s : passe sur les trois formats.
- **Chromatine (26–31 s)** : plan rapproché sur le collier, ADN enroulé en superhélice gauche (1,65 tour, `nucleosomeTurns` ajouté à `facts.js` et au §5.1 de SCIENCE.md avec sources ; stylisation déclarée au §7.1 n° 18 et dans le panneau). Collier ≈ 8 % → perles ≈ 120 px. `stepStartCheck` 26,5 s : hauteur 0,31 / 0,37 / 0,34 ; 31 s : 0,31 / 0,34 / 0,41. « Chromatine » 3,3–3,5 s, « Nucléosome » 2,8–3,0 s. Caméra 6–38 s : ≤ 2,8 %/image, ≤ 24,9°/s.
- **Initiation (189–205 s)** : 43S, Met-ARNtᵢ et coiffe dans le cadre, recul ≈ 25 % ; `stepStartCheck` 189, 195 et 202 s passe sur les trois formats.
- **PDI (386–409 s)** : auréole remplacée par un liseré sombre de ≈ 3 px à épaisseur constante à l'écran, liseré clair renforcé. Contraste (anneau 10 px) bureau 3,21 / 3,14 / 3,36 / 2,66 → 3,10 / 3,08 / 3,70 / 2,32 à 388 / 393 / 398 / 404 s ; mobile 3,73 / 2,84 / 2,81 / 2,65 → 3,73 / 3,10 / 3,22 / 2,87.
- **Coupures (464–490 s)** : voisines plus sombres et désaturées pendant les coupures (luminance max. 0,034–0,202 → 0,018–0,059 ; sujet net 0,073–0,233) ; étiquette de coupure 2,9 → 4,1 s.
- **Pore (148–150 s)** : plan de traversée en coupe (bureau ; les deux moitiés du pore visibles, plan qui tient dans l'image), « Canal central (barrière FG) », en mobile « Canal central », 2,8 s, rayon juste ; terme ajouté au glossaire (SCIENCE.md §8).
- **Membrane du RE (287–300 s)** : feuillets voile 0,13 → 0,2 et liseré 0,1 → 0,5 ; lisérés de coupe 0,32 → 0,6, double ligne visible avant l'arrimage.
- **Étiquettes tenues** : « Splicéosome » (intron 2) 2,9 → 4,1 s ; « Facteurs d'initiation » 2,6 → 4,0 s (bureau), 3,4 s (mobile), plus d'extinction à 209 s.
- **Mouvement** : recul de fin du chapitre 9 (distance × 1,6, de 417,4 à ≈ 419,6 s) avant le voile de 421 s, hauteur du sujet 0,70 → 0,34 (bureau), ≤ 1,7 %/image ; Pol II en fondu d'entrée sur 1,6 s (39,9–41,5 s ; fondu 0,09 / 0,59 / 0,99 à 40,2 / 40,8 / 41,4 s), étiquette après le fondu (3,7–3,8 s).
- **Interface** : panneau remis en haut au changement de chapitre ; simplifications en 16 px (interligne 1,55) ; « Aller plus loin » masqué entier quand sa ligne passe sous le bas du panneau (16 débuts d'étape rognés en mobile avant) ; 17 px entre le « C » terminal et le cadre « stop » dans « Ta séquence ».
- **Deutéranopie** : eRF1 assombri `#B0604A` → `#9A4A36` (DA §3 mise à jour ; rapport de luminance rendu eRF3/eRF1 1,34 → 1,52 à 340 s ; contraste d'eRF1 sur son anneau 2,75 → 3,5) ; liseré sombre de 2,5 px autour des cystéines (coque arrière instanciée) ; boucles du peptide C de l'hexamère irrégulières d'une copie à l'autre (`rng.js`), plus de « fleur » à six pétales identiques.
- **Déterminisme** : le granule qui bourgeonne restait visible (à fondu nul) après la fin du chapitre 0 en lecture et pas après un saut (test de déterminisme à 41 s) ; corrigé.

Encore ouvert :

- **ARNt en L, sites P et A (228–245 s)** et **cadrages 91, 101, 124, 217 et 506 s** : non traités dans cette passe.
- **Proinsuline « collier parfait » (356–379 s)** : non traitée.
- **Optionnels** (traînée floue avant le lasso, sujet petit à 87,5 s, SRP hors champ en mouvement réduit mobile à 278,5 s) : non traités ; `stepStartCheck` 87,5 s « petit » (0,18–0,20) sur les trois formats.
- **PDI à 404 s** : contraste bureau 2,66 → 2,32 (sous 3:1, comme avant).
- **`stepStartCheck`** : 259,8 s « petit » (0,29) au bureau ; en mobile, 20 s (trajet vers le noyau, hors cadre), 106,5 s, 137–151 s (export, plan mobile inchangé) et 232,2 s ; base de comparaison incomplète pour 20, 106,5, 232,2 et 259,8 s.
- **`reducedCheck`** : échecs aux chapitres 0 et 1 (bras de chromatine hors cadre à 38–62 s : présents aussi avec l'ancienne chromatine, plus marqués, 0,32–0,40 contre 0,18–0,32) et 107,8 et 397–405 s.
- **Fragments d'étiquettes** : « Balayage » 0,2 s à 201 s (bureau) et « 5′UTR » 0,2 s en mobile pendant le recul de l'initiation ; « boîte TATA » 2,0 s en mobile à 34,4 s (antérieur).

Balayage final au bureau (1440×900, 0–518 s) : `seekCheck` tous les 2 s (259 instants) 0 écart ; `cameraScan` 0 dépassement, 0 saut, mouvement ≤ 2,8 %/image (21 s), rotation ≤ 27,8°/s (170 s), 3 étiquettes au plus ; console sans erreur de l'application ; `npm test` (176) et `npm run build` passent. `reducedCheck`, `focusScan` et `uiScan` n'ont pas été repassés sur toute la durée.

### Passe 4, suite (13 décembre 2026)

Fait :

- **Encre des cystéines (régression de 469 s)** : la coque sombre ne se dessine que sur les cystéines nettes (flou par instance, mêmes uniformes que le corps) et de teinte soufre (`accent`), jamais sur un acteur `noInk` (voisines du chapitre 10) ; plus d'anneau noir sur les perles floues à 469, 499 et 515 s ; à 393 s, seules les deux cystéines en accent sont cernées ; hexamère de 442 s sans encre.
- **PDI (388–410 s)** : teinte `#9E82AC` (DA §3), membrane du RE estompée au chapitre 9 pendant le repliement (`erDim`), coque 3,5 → 2,5 px ; contraste sur l'anneau à 404 s : 2,32 → 3,41 (bureau), 3,33 (1440×800), 3,70 (mobile) ; 3,01–4,48 sur 388–410 s, trois formats.
- **ARNt des sites P et A** : plans des deux ARNt écartés de ±22,5° (angle ≈ 45° entre les plans, fait `trnaPlaneAngleAP`, SCIENCE.md §3 étape 5, PMID 10688361 et 1614849), au chapitre 6, au chapitre 5 (ARNtᵢ) et aux chapitres 7–8 ; à 241 s les deux L se lisent de part et d'autre au lieu d'être vus par la tranche ; liseré sombre net de 1,5 px autour des ARNt (séparation de deux ARNt qui se chevauchent) ; le premier ARNt accepté est nommé « Site A · ARNt-Ala · 3′-CGI-5′ » (5,8 s), le site P l'étant depuis 218 s.
- **Cadrages** : 91 s, le plan du pré-ARNm cadre le lacet jusqu'à 18 unités (le plan tient : 24,2 → 28,4, bureau ; le pré-ARNm n'est plus collé sous l'en-tête) ; 124 s, chromatine et ADN flous du premier plan estompés (× 0,3) pendant le plan de la queue poly(A), jonction queue / ARNm sortie de sous l'en-tête (boule de 3 unités autour du site).
- **Débuts d'étape et fragments** : 87,5 s, la Pol II comptée dans le sujet de l'étape (le texte la nomme deux fois) : 0,19 → 0,47 / 0,33 / 0,40 ; 259,8 s : 0,29 → 0,38 (bureau) ; « Balayage » et « 5′UTR » finissent 0,5 s plus tôt : fragments de 0,2 s supprimés (4,0–4,1 s et 3,9–4,1 s).
- **Proinsuline (356–379 s)** : irrégularité fixe du tracé de la boucle (penchée d'un côté, un flanc plus bombé), terme en N toujours positif aux deux bouts (pas de traversée de la membrane) ; pastilles des chaînes A et B hors du cœur à 3 s du début du repliement au lieu de 2 (saut de « Chaîne A » 56 → 33 px).

Encore ouvert :

- **ARNt** : contraste ARNt / entourage sous 3:1 (228,5 s : 2,14 bureau, 2,46 mobile ; 241 s : 1,18 / 1,42) ; un liseré clair (3,6:1 à 241 s) délavait l'ARNt en blanc, retiré ; le liseré sombre abaisse la mesure (2,56 → 2,14 à 228,5 s) tout en séparant les deux ARNt ; L non retouché dans sa géométrie.
- **Cadrages 101, 217 et 506 s** : non traités.
- **Mobile, traversée du pore (148–150 s)** : la vue en coupe du bureau ne tient pas en portrait (plan non tenu à la distance limite du brouillard, 21,8 ; moitiés du pore aux bords ; 24 % du sujet sous le panneau) : plan mobile inchangé.
- **PDI** : ΔE de la nuance rendue 0,006–0,059 selon l'instant (au-dessus de 0,03 à 404 s en 1440×800 et en mobile).
- **`stepStartCheck` mobile** (antérieurs, plan mobile de l'export inchangé) : 20 s (hors cadre), 106,5 s (hors cadre), 137 s, 147,8 s et 151,3 s (sous l'interface), 143,4 s (pore absent). 1440×800 : 0 échec.
- **`reducedCheck`** (bureau) : chapitres 0 et 1 (20–62 s, bras de chromatine, antérieur) et 397–405 s (b7a7) ; 107,8 s ne sort plus.
- **`uiScan`** (bureau, acteurs nets ≥ 50 % sous l'interface) : coiffe et eIF4F 190–221 s, ARNm 107–125 s, voisines et ponts de l'hexamère 466–489 s, isolés à 21,5, 87, 121,5 et 296 s ; pas de base de comparaison.
- « boîte TATA » 2,0 s en mobile (antérieur) ; « Pré-ARNm » en mobile : fragments de 0,3 et 0,5 s vers 88–90 s.

Contrôles : `cameraScan` (avec sauts) 0–518 s en 1440×800 et en mobile : 0 dépassement (mouvement, rotation, échelle, étiquettes ≤ 3, luminance), 0 saut d'étiquette compté (le saut de « Chaîne A » à 384,5 s, 49–56 px, créé par la boucle irrégulière, ramené à 28–34 px) ; `seekCheck` tous les 4 s (130 instants par format) en 1440×800 et en mobile : 0 écart ; `focusScan` bureau 0–518 s : rien ; lecture réelle à 60 images/s : Pol II en fondu 0,01 → 1 de 40,0 à 41,5 s, recul de 417–421 s continu (pas ≤ 0,065 unité par image, coupe au voile de 421 s) ; `npm test` (176) et `npm run build` passent.

## Risques

| Risque | Parade |
|---|---|
| Post-traitement trop coûteux (profondeur de champ) | Qualité adaptative ; budget mesuré dès B1 |
| Glissement arrière de la barre de temps incohérent | État fonction pure du temps, imposé dès B2 et testé |
| Erreur dans la séquence | Table unique issue de `SCIENCE.md`, test automatique en B4 |
| Dérive entre textes français et anglais | Test qui compare les clés des deux dictionnaires |
| Scène illisible à cause de l'encombrement | Revue esthétique à chaque jalon, critère « lisibilité pédagogique » |
