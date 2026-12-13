# Notes de scénario : « De l'ADN à l'insuline »

Ces notes accompagnent `narration.fr.json`, `narration.en.json`, `shorts.json` et `youtube.md`.

## 1. Mode d'emploi des fichiers

- **Lecture des segments.** Chaque segment couvre la plage `from` → `to` de la piste (secondes, 0 à 518). Au rendu, la plage est étirée ou comprimée pour durer autant que la voix. Le rapport `estSeconds / (to − from)` reste entre 0,6 et 1,7 pour tous les segments, soit une vitesse d'image comprise entre ×0,6 et ×1,7.
- **Voix et sous-titres.** La voix lit `say` s'il existe, sinon `text`. Les sous-titres affichent toujours `text`.
- **Prononciation.** Dans `say`, les sigles sont épelés (« I N S », « S R P », « P D I », « ARN T », « M R N P »), les nombres sont écrits en lettres, et les notations sont transcrites (« cinq prime vers trois prime », « A, U, G », « P C un trois », « sec soixante et un »). « ARN » et « ADN » sont laissés tels quels : à vérifier sur la voix retenue, et à épeler (« A R N ») si elle les prononce comme un mot. La voix ne dit jamais « RE » : elle dit « réticulum », pendant que le sous-titre garde « RE ».
- **Calcul des durées.** `estSeconds` = mots prononcés ÷ débit × 60, avec 150 mots/min en français et 155 en anglais. Les sigles épelés comptent un mot par lettre : l'estimation est donc un peu haute pour l'anglais (« T R N A »).
- **Incrustations.** `onScreen` donne le texte à incruster (≤ 5 mots), à afficher pendant la seconde moitié du segment, sauf pour les accroches, où il apparaît dès la première image.
- **Interface.** Le rendu doit masquer les panneaux de la visite (texte d'étape, légende, barre de temps). Les captures de travail montrent le panneau gauche, qui couvre environ 40 % de l'image en 16:9. Les mentions de ralenti ou d'accélération en bas à droite (« Ralenti ×100 », « Accéléré : en réalité 20 à 30 s par intron ») sont à **garder** : la grille T1 de SCIENCE.md exige un facteur de temps affiché.

## 2. Durées estimées

| Vidéo | Français | Anglais |
|---|---|---|
| Longue (56 segments) | 1 364 mots, ≈ 9 min 06 s | 1 457 mots, ≈ 9 min 24 s |
| Short « ribosome » | ≈ 44 s | ≈ 45 s |
| Short « origami » | ≈ 52 s | ≈ 51 s |
| Short « noyau » | ≈ 46 s | ≈ 45 s |

Ces durées sont estimées, pas mesurées. Il faut les recaler sur la voix réelle : si la voix française parle à 165 mots/min, la vidéo descend vers 8 min 15 s. On peut alors ralentir l'image sur les segments signalés « image lente » (b43 à b45), qui ont de la marge.

## 3. Structure et choix éditoriaux

**Accroche (hook-1 à hook-3, ≈ 18 s).** On ouvre à froid sur trois images prises ailleurs dans la piste :
1. l'hexamère d'insuline (496,5 s), sur un fait : six molécules autour de deux ions zinc ;
2. le ribosome qui accélère (259,8 s), sur une question : « comment votre corps la fabrique-t-il ? » ;
3. le premier pont disulfure (389 s), sur un teaser : « se replie, se verrouille… et se fait découper ».

La promesse du parcours ouvre le corps (b01), sur la vue d'ensemble de la cellule : elle tombe vers 18 s. L'accroche commence bien dans les 15 premières secondes ; la promesse arrive juste après.

**Corps (b01 à b50).** Il suit la piste de 0 à 518 s, sans trou ni retour : le script vérifie que les segments se suivent exactement. Les règles appliquées :
- un segment par étape ou groupe d'étapes ;
- un seul chiffre marquant par segment ;
- chaque terme technique expliqué à sa première apparition (glycémie, promoteur, brin matrice, intron, exon, nucléotide, ARNt, anticodon, codon, ribosome, peptide signal, SRP, RE, lumière, cystéine, PDI, hexamère) ;
- des relances placées aux points de bascule : « Mais ce n'est qu'un brouillon » (b08), « Mais tout n'est pas à garder » (b10), « Mais comment sortir du noyau ? » (b14), « Et ce n'est pas de l'insuline : c'est une étiquette d'adresse » (b28), « Aucun ARNt ne lui correspond » (b35).

L'accroche annonce l'hexamère et la vidéo y revient en b48 (même image à 496 s) : la boucle se referme.

**Fin (outro-1 à outro-3, ≈ 41 s).** C'est un **épilogue qui reprend des images du chapitre 1** (6,5 → 38 s), comme l'accroche reprend des images d'autres chapitres. C'est la seule entorse au principe « sans retour », et elle est volontaire.
- **Pourquoi une reprise.** Il était impossible de dire la synthèse, l'ouverture et l'appel sur les 15 dernières secondes de piste sans dépasser le rapport de 1,7. L'image du gel final ne peut pas porter 40 s de voix.
- **Ce que la reprise apporte.** L'exocytose (outro-1) montre la sécrétion que le corps n'a fait qu'annoncer. La reconstitution des stocks puis la plongée vers le gène (outro-2, outro-3) disent « et le cycle recommence ».
- **Ce qu'on y dit.** On y place la synthèse en trois phrases, l'ouverture sur le diabète, l'invitation à la visite interactive et la mention « réalisée avec Claude ».
- **Repli.** Si on refuse cette reprise, on peut placer outro-1 à outro-3 sur un gel de 518 s, en assumant un rapport hors bornes, ou sur un carton de fin.

**Ouverture médicale.** Elle s'en tient à ce que SCIENCE.md permet : les mutations du gène INS qui empêchent le repliement de la proinsuline (diabète MIDY, §3 étape 7), et le peptide C dosé comme marqueur de la sécrétion (étape 8), ce dernier placé en b48. **Rien sur l'insuline thérapeutique** : SCIENCE.md ne mentionne que l'hexamère R6 cristallisé avec du m-crésol « contexte pharmaceutique » (1EV6), ce qui est trop mince pour une phrase grand public. Aucune promesse de traitement.

**Choix d'exactitude dans le texte.**
- **b05, ouverture de l'ADN.** On ne dit pas que la polymérase ouvre l'ADN : c'est TFIIH qui le fait (§7.1 n° 21). La narration dit « la double hélice s'ouvre ».
- **b02, glycémie.** Le récit respecte la grille T2 : réserves d'abord (« vide d'abord ses réserves »), reconstitution ensuite (« Ensuite seulement »). La vidéo ne dit nulle part que l'insuline libérée après un repas a été transcrite après ce repas.
- **b15, export.** La durée de la traversée du pore est donnée avec sa réserve : « mesuré sur un autre ARN ».
- **b34, translocation.** La voie post-traductionnelle (Sec62) est mentionnée en une phrase, faute de quoi le seul schéma de la SRP passerait pour la règle.
- **b16, ce qui sort du noyau.** On évite « seul l'ARNm sort du noyau » (corrigé dans SCIENCE.md le 9 déc.) et on dit « c'est sa copie qui voyage ».
- **Shorts, peptide C.** Le mot « intrus » a été écarté pour le peptide C : il suggérait un déchet (idée fausse n° 13).
- **b40, b41, ordre des ponts.** L'ordre est présenté comme « le plus souvent » et « observé en laboratoire » (in vitro), « pas obligatoire ».

**Anglais.** Il est écrit nativement, avec la même structure, les mêmes `id`, `from` et `to`. Il est un peu plus long (1 457 mots) parce que la même idée y tient en phrases plus courtes et plus nombreuses. Les termes suivent le glossaire de SCIENCE.md : *template strand*, *coding strand*, *signal peptide*, *signal recognition particle*, *Sec61 translocon*, *release factor*, *signal peptidase*, *C-peptide*, *carboxypeptidase E*. Le seul écart est « shipping label » pour l'« étiquette d'adresse » du texte français, qui est une image et non un terme.

## 4. Où la voix devance ou suit l'image

| Segment | Écart | Réglage proposé |
|---|---|---|
| b02 (7,5–20 s) | « Ensuite seulement » doit tomber sur la coupe « quelques heures plus tard » (14 s). | Ralentir 7,5–14, accélérer 14–20. |
| b04 → b05 | Rapport 1,26 en français, 1,16 en anglais : la voix finit pendant le voile (37,2–39 s). | Ralentir l'image à ×0,8. |
| b09 | La voix parle de la coiffe sur l'image de la coiffe, mais en réalité la coiffe est posée pendant la transcription (§7.1 n° 22). | Aucun : la simplification est déclarée. |
| b10 | « lasso » doit tomber entre 98,5 et 101 s ; la voix risque d'arriver en retard. | Ralentir 94–101 (×0,8), accélérer 101–106,5. |
| b11 | Voix courte (rapport 0,67) : l'image du second épissage défile à ×1,5. | Acceptable, l'épissage 2 est déjà montré « plus vite ». |
| b18 | « Pas le bon » doit coïncider avec le départ de l'ARNt-Ala (≈ 172,6–173,8 s). La voix suit l'image d'environ 1 s. | Geler 0,5 s à 171 s. |
| b21 | « Le voilà » au moment de l'appariement (202,4 s), donc la voix démarre presque avec le segment. | — |
| b23 | Les deux ARNt rejetés passent entre 224,6 et 232 s ; « Celui-ci / Celui-là » doivent les désigner. | Caler au montage, quitte à ralentir 224–232. |
| b25 | La liaison peptidique (≈ 241 s) est le geste clé. | Geler ≈ 1 s sur la liaison avant « catalysée non par une protéine ». |
| b28 | L'ellipse (coupe sous voile à 266,6 s) doit tomber sur « Cinquante codons plus loin ». | Démarrer la voix 0,3 s après la coupe. |
| b32, b43 à b45 | Image lente, voix courte (rapports 0,63 à 0,72). | Accélérer l'image (×1,4 à ×1,6). |
| b34 | Les codons 72 à 76 sont lus à l'écran avant l'ellipse des codons 77 à 108 ; la voix enjambe la coupe. | — |
| b35 | « Aucun ARNt ne lui correspond » sur le site A vide. | Geler ≈ 1 s. |
| b37 | La voix annonce la coupe un peu avant l'image (étape à 360 s). | Ralentir 353–360. |
| outro-1 | L'exocytose de reprise commence avec la fusion à 8,6 s. | Démarrer la voix à 7 s. |

## 5. Points à faire vérifier par le réviseur scientifique

Chaque point indique le segment, l'affirmation et la source dans SCIENCE.md. Les points marqués ⚠ s'appuient sur une donnée signalée comme fragile dans le dossier.

1. **hook-2** : des « machines d'environ 30 nanomètres ». Le ribosome 80S mesure 26 à 30 nm (§0.8, §5.1, mesuré sur 6QZP) ; 30 est la borne haute.
2. **hook-1, b44** : l'hexamère compte six molécules autour de deux ions zinc (§3 étape 8, n° 6). En b44, l'hexamère de **proinsuline** porte aussi 2 Zn²⁺ : c'est ce que montre la visite, mais SCIENCE.md dit seulement « forme des hexamères avec le Zn²⁺ » (PMID 34436456).
3. **b02, outro-2** : réserves libérées d'abord, puis stock reconstitué ; « en réserve pour le prochain repas » (§0.1, grille T2). Même vérification pour l'accroche de la description : « surtout fabriquée avant ce repas » (≈ 80 % du peptide C issu de stocks anciens, PMID 30230185).
4. **b09** : le pré-ARNm compte 1 431 nucléotides de la coiffe au site de poly(A) (§1.1).
5. **b12** ⚠ : une queue poly(A) d'« environ 250 au départ ». La source est secondaire (Wikipédia, citant Wahle 1995) ; la valeur est reprise du glossaire.
6. **b13** : l'ARNm mature fait 465 nt sans la queue poly(A) (§1.2).
7. **b15** ⚠ : la traversée du pore dure moins d'un cinquième de seconde (≈ 180 ms), mesurée pour l'ARNm de la β-actine dans des fibroblastes de souris (PMID 20844488). La réserve est dite à l'oral (« mesuré sur un autre ARN »).
8. **b18** : « l'enzyme lit son anticodon ». La MetRS de mammifère reconnaît surtout l'anticodon (PMID 1408786).
9. **b20** : « la petite sous-unité, avec cet ARNt, s'accroche à la coiffe ». C'est un raccourci du recrutement du complexe 43S par eIF4F (§3 étape 5a).
10. **b27** : environ 5,6 acides aminés par seconde, mesuré dans des cellules souches embryonnaires de souris (PMID 22056041). La voix dit « se rapproche du réel », sans préciser le modèle cellulaire.
11. **b28** ⚠ : « Cinquante codons plus loin, le début de la chaîne sort du tunnel ». L'ellipse couvre les codons 9 à 58, et le peptide signal est entièrement sorti au codon 59. Cette valeur est déduite d'une capacité du tunnel retenue à 35 acides aminés, dont la borne basse (30) n'est pas vérifiée (§3 étape 6).
12. **b29** : le peptide signal adresse la protéine au RE, « l'entrée des protéines à sécréter » (glossaire, RER).
13. **b30** : la pause de l'élongation par le domaine Alu de la SRP (PMID 14985753).
14. **b34** : « une partie des préproinsulines n'entre dans le RE qu'après la traduction, par une autre voie » (Sec62 ; PMID 30230185, 22648169).
15. **b36** : « il fait couper le lien avec le dernier ARNt » (eRF1, motif GGQ, PMID 26245381) ; la préproinsuline compte 110 acides aminés.
16. **b37** : « la chaîne est entrée en entier » avant la coupure par la signal peptidase après Ala24. C'est l'ordre choisi par l'animation (§3 étape 6, §7.1 n° 38) ; en réalité, la coupure peut avoir lieu pendant ou après la traduction.
17. **b38** : la proinsuline compte 86 acides aminés, et le peptide signal reste dans la membrane (PMID 29343547).
18. **b40, b41** : les ponts B19–A20 d'abord, puis B7–A7, puis A6–A11, ordre le plus fréquent in vitro (PMID 30230185). Les **couleurs** citées à l'oral (chaîne B orange, chaîne A verte) sont à confirmer sur le rendu final.
19. **b45** : le granule s'acidifie grâce à une pompe à protons (V-ATPase) ; ce milieu « convient aux enzymes de découpe » (pH optimal ≈ 5,5, PMID 34436456).
20. **b46, b47** : PC1/3 aux deux jonctions, B/C puis C/A, chacune suivie de la CPE, et l'ordre « chez l'humain » (PMID 32291281, 8495816). PC2 n'est jamais nommée dans la vidéo.
21. **b48** : le peptide C est co-sécrété et sert de marqueur clinique de la sécrétion (§3 étape 8, n° 7).
22. **b50** ⚠ : l'insuline peut « attendre là plusieurs jours » (demi-vie ≈ 3 jours, PMID 33146746, valeur citée par une revue, source primaire non consultée).
23. **outro-1** : au pH neutre, le cristal se dissout et l'insuline circule en monomère (§3 étape 8, n° 7).
24. **outro-3** : « certaines mutations du gène INS empêchent la proinsuline de se replier : c'est l'origine d'une forme de diabète » (MIDY, §3 étape 7 « aller plus loin »). SCIENCE.md n'a pas de source dédiée à MIDY : seule la mention de Liu et al. 2018 couvre le contexte. Vérifier la formulation et, au besoin, ajouter une source à SCIENCE.md avant publication.
25. **Short « ribosome »** : « dans une cellule de mammifère » (5,6 aa/s) et « une protéine vient libérer la chaîne » (eRF1).
26. **Short « noyau »** : l'appariement « G face à C, A face à T, U face à A » ; aucune mention de T dans l'ARN.

## 6. Ce que je n'ai pas pu vérifier

- J'ai vérifié les plages sur 40 captures de la visite (onglet de travail, temps de 2 à 516 s), mais **pas en mouvement**. Les instants fins (rejets d'ARNt, lasso, coupure) viennent des constantes des chapitres (`S`, `SPLICE1`, `WRONG_IN`, etc.) et non d'un visionnage image par image.
- Les cadrages verticaux (« écran étroit ») des Shorts n'ont pas été capturés.
- Les durées sont estimées au débit cible et n'ont pas été mesurées sur la voix de synthèse.
