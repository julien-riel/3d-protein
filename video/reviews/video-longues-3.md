# Revue indépendante n° 3 : vidéos longues « De l'ADN à l'insuline » (FR et EN)

Date : 14 décembre 2026. Réviseur : sous-agent Claude, sans accès aux revues précédentes ni aux notes de production.

Matériel évalué : `video/out/final/insuline-fr.mp4` (9 min 55,4 s) et `insuline-en.mp4` (8 min 44,4 s), 1920 × 1080, 30 i/s. J'ai aussi évalué leurs `.srt`, `.chapters.txt`, `.description.txt` et `.pinned.txt`, les miniatures de `thumbs/`, `narration.*.json`, `youtube.md` et `docs/SCIENCE.md`. Pour les variantes `-bed.mp4`, je n'ai évalué que le son mesurable.

Images de travail : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-longues-3/`. Ce dossier contient :
- `fr/hook/`, `en/hook/` : 2 images/s sur les 20 premières secondes, numérotées à partir de 001 = 0,0 s ;
- `fr/f25/`, `en/f25/` : une image toutes les 2,5 s sur toute la durée, numérotées à partir de 0001 = 0,0 s, donc l'image n correspond à (n − 1) × 2,5 s ;
- `*/sheets/`, `*/hooksheet/` : planches-contact avec horodatage ;
- `fr/z1s/`, `en/z2s/` : passages à 2 images/s ;
- des images isolées aux moments clés.

Méthode :
- J'ai regardé toutes les planches-contact, puis les images en pleine taille aux moments clés.
- J'ai lu les `.srt` en regard des images.
- J'ai mesuré le son avec ffmpeg (ebur128 avec crête vraie, silencedetect à −45 dB sur 0,8 s, RMS par fenêtres de 50 ms à 1 s).
- J'ai mesuré le mouvement entre images (2 images/s, 160 × 90, différence absolue moyenne) pour repérer les plans fixes de plus de 8 s.
- J'ai mesuré la variance des pixels pour repérer les images vides.

**Je n'entends pas le son** : la qualité de la voix, la prononciation et la musique ne sont pas évaluées.

## Notes

| Critère | FR | EN |
|---|---|---|
| 1. Accroche des 15 premières secondes | 7 | 7 |
| 2. Miniature et titre | 7 | 7 |
| 3. Rythme et rétention | 6 | 7 |
| 4. Synchronisation voix/image | 8 | 8 |
| 5. Lisibilité à l'écran | 7 | 7 |
| 6. Qualité de l'image | 8 | 8 |
| 7. Exactitude scientifique | 9 | 9 |
| 8. Sous-titres | 8 | 8 |
| 9. Son mesurable | 8 | 8 |
| 10. Fin et emballage | 8 | 8 |
| **Total** | **76/100** | **77/100** |

**Verdict** : je ne relève **aucun constat bloquant**, mais les deux vidéos restent **sous le seuil de 80/100**. Ce sont le rythme (plans fixes), la lisibilité sur téléphone et deux décalages voix/image qui coûtent des points ; corriger les constats importants n° 1 à 4 devrait suffire à passer le seuil.

### Ce qui fonctionne bien

- **Exactitude scientifique.**
  - Toutes les séquences que j'ai vérifiées sont conformes à NM_000207.3 et à P01308 :
    - transcription : brin codant 5′→3′, brin matrice 3′→5′, ARN naissant avec U ;
    - codons et anticodons : CGI pour Ala, inosine comprise ;
    - chaînes B et A ;
    - jonctions RR et KR, Arg32, Arg65 ;
    - coupe Ala24|Phe25 ;
    - ponts B19–A20, puis B7–A7, puis A6–A11, aux bonnes cystéines ;
    - codon stop UAG occupé par eRF1, pas par un ARNt.
  - Aucune erreur rédhibitoire : l'ADN reste dans le noyau, et le passage par le RE puis par le Golgi est montré.
  - Les nuances sont bien dites : « l'essentiel », « le plus souvent », « observé en laboratoire », « cellules de souris ».
- **Facteurs de temps et barres d'échelle** : ils sont présents sur presque tous les plans.
- **Chapitres** : les 13 horodatages coïncident avec les cartons de chapitre, à moins d'une seconde près, dans les deux langues.
- **Calage voix/sous-titres** : les reprises de parole mesurées tombent au centième sur les débuts de réplique en FR, et avec environ 60 ms d'écart en EN.
- **Niveau sonore** : −14,1 LUFS (FR) et −14,0 LUFS (EN), crête vraie −1,3 et −1,1 dBTP, sans écrêtage.

## Constats

### Bloquants

Aucun.

### Importants

**1. Plans quasi fixes de plus de 8 s, surtout en FR (rythme).** J'ai mesuré la différence entre images sous le seuil de mouvement ; j'ai écarté le carton de fin.

| Vidéo | Passage | Ce qu'on voit | Image |
|---|---|---|---|
| FR | 0:59,5–1:10,5 (11 s) | gène INS et boîte TATA, seules les étiquettes changent | `fr/f25/0025.jpg` à `0029.jpg` |
| FR | 1:44,5–1:53 (8,5 s) | transcription vue de loin | `fr/f25/0043.jpg` à `0046.jpg` |
| FR | 2:40–2:50 (10 s) | ARNm mature froissé, « 465 maillons… Prêt à partir » | `fr/f25/0065.jpg` à `0069.jpg` |
| FR | 5:07,5–5:18 (10,5 s) | peptide signal sorti du tunnel, image identique | `fr/f25/0124.jpg` à `0128.jpg` |
| FR | 6:51–7:10 (≈ 19 s) | boucle de proinsuline, seules des étiquettes et des cystéines apparaissent | `fr/f25/0165.jpg` à `0173.jpg` |
| FR | 0:22,5–0:30,5 (8 s) | cellule entière | `fr/f25/0010.jpg` à `0013.jpg` |
| EN | 1:31–1:39 (8 s) | transcription vue de loin | `en/f25/0038.jpg` à `0040.jpg` |
| EN | 4:30–4:39 (9 s) | peptide signal | `en/f25/0109.jpg` à `0112.jpg` |

Corrections proposées :
- Raccourcir ces plans de 3 à 5 s, ou y ajouter un mouvement de caméra lent (travelling ou rotation de 10 à 15°).
- Faire coïncider l'apparition des étiquettes avec les mots dits.
- Pour 6:51–7:10, couper au moment de « Pour l'instant, c'est un fil » et passer directement au gros plan des cystéines.
- Pour 5:08–5:17, recadrer progressivement sur le peptide signal pendant « c'est une étiquette d'adresse ».

**2. « Qui traduit ? Les ARN de transfert… » sans aucun ARNt à l'écran (synchronisation).**
- FR 3:17,7–3:28,7 et EN 2:47,4–2:57,5 : la voix présente les ARNt, « chacun chargé d'un acide aminé ». L'image ne montre que la MetRS, la méthionine et l'ATP, et cela pendant environ 11 s (FR, plan presque fixe de 3:17,5 à 3:27,5). Le premier ARNt n'arrive qu'à 3:32 (FR) et 3:00 (EN).
- Images : `fr/f25/0081.jpg`, `fr/f25/0083.jpg`, `en/f25/0069.jpg`.
- Correction : ouvrir le chapitre sur un ou deux ARNt chargés qui flottent, étiquetés « ARNt », puis zoomer sur la MetRS au moment de « Ici, une enzyme active la méthionine ». Autre solution : avancer de 4 à 5 s l'arrivée de l'ARNt.

**3. Lisibilité sur téléphone et étiquettes qui masquent l'action.**
- **Taille du texte.** Les étiquettes font environ 26 à 30 px de haut sur 1080. Les écriteaux de temps en haut à droite sont plus petits, et longs : par exemple « Accéléré : la moitié de la proinsuline est convertie en ≈ 45 min » à FR 8:20, `fr/f25/0201.jpg`. Sur un téléphone en paysage, cela fait moins de 2 mm : c'est illisible.
- **Étiquettes qui cachent le geste clé.** FR 4:27,5 (`fr/f25/0108.jpg`) : le bandeau « Codon GCC : appariement incomplet » couvre exactement le contact codon–anticodon qu'il commente, et « × refusé » chevauche le cadre du site A.
- **Lignes de rappel qui croisent la mauvaise chaîne.** FR 7:35 (`fr/f25/0183.jpg`) : « Cys A6 » et « Cys A11 » pointent sur des billes orange, couleur de la chaîne B. FR 0:15,5 et 7:20 : la ligne de « Chaîne A » traverse toute la chaîne B (`fr/hook/031.jpg`, `fr/f25/0176.jpg`).
- Corrections :
  - Pour la vidéo, passer les étiquettes à environ 36 px et les écriteaux de temps à environ 30 px.
  - Raccourcir les écriteaux, par exemple « ×N : ½ convertie en ≈ 45 min ».
  - Placer les bandeaux d'action au-dessus ou à côté de la zone d'appariement, jamais dessus.
  - Faire pointer les étiquettes des cystéines A6 et A11 sur des atomes verts visibles, en tournant la caméra de quelques degrés.

**4. Accroche : 7 s sur un seul objet abstrait, et un creux de 1,8 s avant le titre.**
- De 0 à 8 s (FR et EN), la voix parle de repas et de pancréas sur un hexamère d'insuline vu en boules, que le public visé ne sait pas lire. Le texte « Fabriquée AVANT le repas » n'apparaît que de 0 à 3,5 s.
- Silence mesuré de 1,81 s (FR, 19,69–21,50 s) et de 1,90 s (EN, 17,30–19,20 s) sur le carton-titre.
- Images : `fr/hook/003.jpg`, `en/hook/003.jpg`, `fr/f25/0009.jpg`.
- Corrections :
  - Ouvrir sur 1,5 à 2 s de la cellule β, puis des granules qui fusionnent (le plan de 0:32 existe déjà), puis zoomer dans un granule jusqu'à l'hexamère.
  - Garder l'incrustation jusqu'à « stocké comme ceci ».
  - Ramener le silence avant « On va suivre… » à 0,6 s au plus.

**5. Images vides d'environ 0,3 à 0,4 s aux changements de scène (qualité de l'image).** Pendant ces creux, on ne voit que le fond, avec l'étiquette-mot et la barre d'échelle du plan précédent. Ils tombent souvent au milieu d'une phrase et ressemblent à un défaut de chargement.

| Vidéo | Horodatages |
|---|---|
| FR | 0:37,1, 3:17,5, 6:12,1, 7:57,5, 8:19,1 et 9:06,1 (ce dernier est un fondu au noir voulu, à garder) |
| EN | 0:31,9, 5:26,7, 7:01,1 et 7:13,0 |

- Images : `fr-0037_25.jpg` et `en-0701_2.jpg` à la racine du dossier de travail, et `en/z2s/sheet_0000.jpg` (EN 6:58–7:04).
- Correction : remplacer ces creux par un fondu enchaîné direct entre les deux plans, ou, à défaut, masquer l'étiquette-mot et la barre d'échelle pendant le creux.

**6. Variantes `-bed.mp4` : 13 s de silence numérique total sur le carton de fin (son).**
- Dans `insuline-fr-bed.mp4` (582,43–595,42 s) et `insuline-en-bed.mp4` (511,39–524,40 s), la nappe et l'habillage de fin sont coupés net à la dernière syllabe : le niveau passe de −42 dB à −∞ en 50 ms.
- La version principale, elle, garde une fin musicale qui monte doucement jusqu'à −32 dB, puis s'éteint à −62 dB.
- La nappe est par ailleurs très basse : environ −45 dB RMS sous la voix, soit environ 30 dB sous la parole. Elle est sans doute à peine audible.
- Correction : si une variante `-bed` doit être publiée, y reprendre la musique de fin de la version principale et faire décroître la nappe en 1 à 2 s au lieu de la couper.

### Mineurs

1. **Silences numériques entre chapitres (versions principales).** On compte 14 blancs de 1,2 à 1,3 s, de silence absolu (−∞ dB), aux changements de chapitre (FR 1:06,9, 1:51,9, 2:47,1, etc.). Au casque, c'est un trou plutôt qu'une respiration. Correction : y glisser un bruit de fond très bas, vers −60 dB, ou la nappe de la variante `-bed`.
2. **Promoteur non nommé à l'écran.** FR 1:00,5 et EN 0:52 : la voix dit « le promoteur », l'écran affiche seulement « boîte TATA (−30 à −25) » (`fr/f25/0027.jpg`). Correction : « Promoteur · boîte TATA (−30 à −25) ».
3. **Queue poly(A) annoncée sur un plan de transition.** FR 2:32,4–2:37 : « une longue queue d'environ 250 A » est dite sur un mouvement de caméra qui montre deux brins coupés et la polymérase floue. La queue n'apparaît qu'à 2:37,5 (`fr/f25/0063.jpg`). Correction : avancer l'apparition de la queue de 2 s.
4. **Chaîne étirée par rapport à la barre d'échelle.** FR 6:55 (`fr/f25/0167.jpg`) : les résidus sont espacés d'environ 1,1 nm, pour une barre de 5 nm de 95 px, alors que l'espacement réel est d'environ 0,38 nm. La chaîne est donc environ 3 fois trop longue. Cette tricherie n'est pas dans la liste des simplifications (§ 5.2 de SCIENCE.md, commentaire épinglé). Correction : l'ajouter au commentaire épinglé (« chaînes étirées pour la lisibilité ») ou masquer la barre sur ces plans.
5. **« Appariement incomplet » pour un ARNt qui n'apparie aucune base.** FR 4:27,5 et EN 3:52,5 : l'ARNt-Lys 3′-UUC-5′ est montré face au codon GCC, où aucune paire n'est de type Watson-Crick. Correction : « Codon GCC : ne s'apparie pas ».
6. **« Pré-ARNm : 1 431 nucléotides » affiché au moment de la coiffe.** FR 1:55, `fr/f25/0047.jpg`. Cette longueur vaut du +1 au site de poly(A), alors que la voix dit juste après que la copie se poursuit au-delà du gène. Correction : « Gène transcrit : 1 431 nt (du +1 au site poly(A)) », ou déplacer l'écriteau après la coupure.
7. **Doublon d'étiquettes.** FR 6:55 : « Proinsuline · 86 acides aminés » en haut à gauche et « Proinsuline (86 aa) » sur l'objet. Correction : n'en garder qu'une.
8. **Retour visuel en arrière dans l'épilogue.** FR 9:24–9:42 et EN 8:12–8:31 : les plans du noyau, du gène et de la boucle de proinsuline sont repris presque à l'identique. « Bloquée dans le réticulum » est illustré par une proinsuline qui n'a rien de bloqué (`fr/f25/0230.jpg`, 9:32,5). Correction : montrer une proinsuline mal repliée, avec des ponts erronés ou des agrégats, ou au moins un écriteau « mutation → mauvais repliement ».
9. **Sous-titres.**
   - Débit maximal de 18,9 caractères/s : FR n° 127, 143, 146 et 153 ; EN n° 2, 5, 6, 44, 82, 142 et 152. La moyenne est de 13,4 (FR) et 14,5 (EN).
   - EN n° 3 « Made how? » dure 0,91 s.
   - Plusieurs coupures tombent au milieu d'un groupe de mots :
     - FR n° 8–9 « le sucre / du sang » ;
     - FR n° 87 « …endoplasmique, la / porte d'entrée » ;
     - FR n° 90–91 « réticulum endoplasmique » / « rugueux » sur deux répliques ;
     - EN n° 8–9 « the sugar in your / blood » ;
     - EN n° 63–64 « with the help » / « of some factors ».
   - FR n° 155 : « …sous la vidéo, réalisée avec Claude » est ambigu (qui est réalisée avec Claude ?).
   - Correction : resegmenter aux frontières de groupes syntaxiques, allonger les répliques de plus de 17 caractères/s en les fusionnant avec le blanc qui suit, et écrire « La visite interactive est en lien sous la vidéo. Cette vidéo a été réalisée avec Claude. »
   - Le reste est correct : la typographie française (espaces insécables avant « : ; ? », apostrophes courbes) et les lignes de 42 caractères au plus.
10. **Miniatures.**
    - Elles sont lisibles à 160 px : j'ai assemblé les six aperçus dans `thumbs160.png`, à la racine du dossier de travail.
    - Le ribosome reste une tache verte et bleue peu parlante. La variante « FABRIQUÉE AVANT LE REPAS » est la plus intrigante, mais elle laisse tomber la nuance « l'essentiel » ; c'est acceptable pour une miniature si le titre garde la nuance.
    - L'apostrophe de « L'USINE » et « L'INSULINE » paraît droite (`thumb-apos.png`). Correction : utiliser ’.
    - Dans `youtube.md`, le titre candidat 3, « 3 coupes », contredit le chapitre « Deux coupes : l'insuline ». Correction : ne pas l'utiliser, ou écrire « 1 coupe + 2 coupes ».
11. **Carton de fin EN** (`en/f25/0208.jpg`) : le titre se coupe en « From DNA to / insulin ». Correction : « From DNA / to insulin ».
12. **Description.**
    - Elle ne donne pas de lien direct vers le dépôt, alors que le carton de fin affiche « github.com/julien-riel/3d-protein ». Correction : ajouter « Code source : https://github.com/julien-riel/3d-protein ».
    - Les crédits de voix diffèrent entre les langues (FR Voxtral CC BY-NC, EN Kokoro Apache-2.0). C'est cohérent seulement si les pistes ont bien été générées ainsi, ce que je n'ai pas pu vérifier.
    - Le reste est conforme : 1 896 et 1 701 caractères, soit bien moins de 5 000 ; les chapitres sont exacts ; « Fait avec Claude » et « Made with Claude » sont présents ; le commentaire épinglé fait 5 882 et 5 253 caractères, soit moins de 10 000.

## Ce que je n'ai pas pu vérifier

- **Le son lui-même** : voix, prononciation des termes et des sigles (ARNt, PC1/3, Sec61), intelligibilité, musique, équilibre entre voix et nappe à l'oreille, clics. J'ai seulement mesuré les niveaux, les silences et les fondus.
- **Les liens** : aucune requête réseau. Les URL (github.io, GitHub, NCBI, UniProt, RCSB, PubMed) n'ont été vérifiées que pour leur forme et leur cohérence avec le carton de fin.
- **Le moteur de voix** réellement utilisé pour chaque langue, et donc l'exactitude des crédits et de la licence dans les descriptions.
- **Le rendu réel sur téléphone** : ma lisibilité est estimée par calcul (hauteur des glyphes en pixels sur 1080).
- **Ce qui se passe entre deux images échantillonnées** : une image toutes les 2,5 s sur toute la durée, 2 images/s sur les 20 premières secondes et sur deux passages, plus une analyse de mouvement et de variance à 2 images/s. Un défaut de moins de 0,5 s a pu m'échapper.
- **Le comportement des miniatures dans l'interface de YouTube** (recadrage, superposition de la durée).
