# Revue indépendante des vidéos longues, n° 2

Vidéos revues : `video/out/final/insuline-fr.mp4` (9:55, 1920×1080, 30 i/s) et `insuline-en.mp4` (8:46), avec leurs `.srt`, `.chapters.txt`, `.description.txt`, `.pinned.txt` et les miniatures de `video/out/final/thumbs/`.
Référence scientifique : `docs/SCIENCE.md`.

**Je n'ai pas entendu le son.** Pour l'audio, je n'ai que des mesures ffmpeg (ebur128, silencedetect, niveau RMS par demi-seconde) et leur recoupement avec le `.srt`.

Méthode suivie :

- extraction des 15 premières secondes à 2 i/s, puis de 15 à 27 s à 2 i/s ;
- une image toutes les 5 s exactement (sélection à la frame 150·n), soit 120 images FR et 106 images EN ;
- extractions serrées (1 à 2 i/s) sur la transcription (bandeau de séquence), la charge de l'ARNt, les coupes PC1/3 et l'épilogue FR ;
- planches-contact pour le survol, images pleine taille aux moments clés ;
- mesure du mouvement (différence moyenne d'images à 1 s d'écart, puis à 8 s d'écart) pour repérer les plans longs sans changement.

Fichiers de travail : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-longues-2/` (abrégé `SP/` ci-dessous).

## Notes

| Critère | FR | EN |
|---|---|---|
| 1. Accroche (15 premières s) | 7,5 | 7,5 |
| 2. Miniature et titre | 7 | 7 |
| 3. Rythme et rétention | 7 | 7,5 |
| 4. Synchronisation voix/image | 8,5 | 8,5 |
| 5. Lisibilité à l'écran | 7 | 7 |
| 6. Qualité de l'image | 8 | 8 |
| 7. Exactitude scientifique | 9 | 9 |
| 8. Sous-titres | 8 | 8 |
| 9. Son mesurable | 8 | 8 |
| 10. Fin et emballage | 8,5 | 8,5 |
| **Total / 100** | **78,5** | **79** |

**Verdict : je n'ai trouvé aucun constat bloquant, mais le seuil de 80/100 n'est pas atteint (de justesse).** Trois constats importants peu coûteux à corriger (I-1, I-2, I-3) suffiraient à le franchir.

## Ce qui est très réussi

Ces points ont été vérifiés image par image.

- **Synchronisation de la transcription exemplaire (FR).**
  - « Face à un T, un A » commence à 1:27.08 ; le A apparaît dans « ARN naissant » à 1:27.5.
  - « Face à un C, un G » commence à 1:29.04 ; le G apparaît à 1:29.0.
  - « Et face à un A… un U » commence à 1:30.9 ; le U apparaît à 1:33.5, pendant le suspens de la voix.
  - En anglais, le U apparaît à 1:21.0, pour une réplique dite de 1:19.4 à 1:22.9 (`SP/fr/sheets/tx_a.jpg`, `tx_b.jpg`, `SP/en/sheets/tx_b.jpg`).
- **Bandeaux de séquence exacts.** J'ai contrôlé les sites E/P/A et les anticodons écrits 3′→5′ :
  - inosine pour l'ARNt-Ala 3′-CGI-5′ ;
  - stop UAG au site A avec eRF1 et sans ARNt ;
  - ponts B19–A20, B7–A7 et A6–A11 sur les bonnes cystéines ;
  - coupes après Arg32, puis après Arg65 ;
  - intermédiaire des-31,32.
- **Aucune erreur rédhibitoire.**
  - Aucun T dans un ARN, sens 5′→3′ affiché partout.
  - Aucun ARNt sur le codon stop (`SP/fr/5s/f_076.jpg`, `f_078.jpg`).
  - « L'ADN reste dans le noyau » est affiché (`f_010.jpg`).
  - Le passage par le RE, puis par le Golgi, est montré.
- **Recalage exact.** Les débuts de parole mesurés après chaque silence de chapitre tombent au centième près sur les débuts de cue du `.srt`, et sur les horodatages des chapitres. Ceux-ci font tous plus de 10 s et commencent à 0:00.

## Constats

### Bloquants

Aucun.

### Importants

**I-1. Une affirmation est contraire au dossier scientifique (signal peptidase).** Vidéos FR et EN.

- FR, cues 106-107, 6:43.9–6:50.7 : « la signal peptidase, coupe l'étiquette, parfois même avant la fin de la traduction ».
- EN, cues 109-110, 5:54.5–6:01.4 : « sometimes even before translation ends ».
- Images : `SP/fr/5s/f_081.jpg` (6:45), `SP/en/5s/f_072.jpg` (6:00).

`docs/SCIENCE.md` (§ peptide signal, « Non établi pour la préproinsuline ») conclut l'inverse pour cette protéine. Avec 110 aa, 30 à 40 aa dans le tunnel et un seuil d'environ 80 aa transloqués, « la coupure ne peut guère avoir lieu avant la fin de la synthèse ». La coupure co-traductionnelle vaut pour le cas général, pas pour la préproinsuline. Le commentaire épinglé (« elle peut aussi avoir lieu pendant ») reprend la même formule.

Correction proposée :

- remplacer par « coupe l'étiquette, côté réticulum » (FR) et « cuts the label off on the ER side » (EN), puis régénérer ces deux phrases ;
- dans le commentaire épinglé, écrire : « La coupure du peptide signal est montrée après la fin de la traduction : pour une protéine aussi courte, elle ne peut guère avoir lieu avant ; pour des protéines plus longues, elle a souvent lieu pendant. »

**I-2. Un plan long ne montre pas ce que dit la voix (proinsuline « en fil »).**

- FR, de ≈ 6:52 à 7:10 ; EN, de ≈ 6:03 à 6:17.
- Images : `SP/fr/5s/f_083.jpg`, `f_084.jpg`, `f_085.jpg` (6:55, 7:00, 7:05) ; `SP/en/5s/f_073.jpg` à `f_075.jpg`.

Pendant 15 à 18 s, on voit la même boucle de proinsuline sur Sec61, avec une seule dérive de caméra. Seule la carte de chapitre arrive à 7:00. La mesure de mouvement reste à 2 à 4, contre une médiane de 5,6. Pendant ce temps, la voix dit « le réticulum est oxydant : les cystéines, des acides aminés porteurs de soufre, peuvent s'y lier deux à deux » (FR 7:02.9–7:12.3 ; EN 6:09.9–6:16.7), mais aucune cystéine n'est désignée.

Correction proposée : dès « les cystéines », faire briller les 6 Cys (B7, B19, A6, A7, A11, A20) en jaune sur la chaîne dépliée, avec une étiquette « 6 cystéines ». Rapprocher aussi la caméra de 20 à 30 % pendant ce plan. On obtient ainsi un événement et une image qui répond à la voix.

**I-3. Les étiquettes 3D et les bandeaux sont trop petits pour un téléphone.** Toute la durée, dans les deux langues.

- Exemples : `SP/fr/5s/f_043.jpg` (3:35, « ARNt de l'alanine », « Anticodon 3′–CGI–5′ : non reconnu ») ; `SP/fr/5s/f_066.jpg` (5:30) ; `SP/fr/5s/f_103.jpg` (8:35).

À 1080p, le corps du texte des étiquettes fait environ 24 à 28 px. Les lettres du bandeau font environ 28 px, et les sur-titres des cartes de chapitre (« Chapitre 5 sur 11 ») environ 18 px. Sur un téléphone tenu en portrait (vidéo large d'environ 6,5 cm), cela donne environ 1 mm de hauteur de lettre : c'est illisible. Le sujet occupe parfois une petite part de l'image : la MetRS fait environ 15 % de la surface à 3:20–3:45 (`f_040.jpg`, `f_043.jpg`), et l'image a beaucoup de vide.

Correction proposée :

- dans le mode capture vidéo, multiplier par 1,4 à 1,5 la taille des étiquettes 3D, des badges d'échelle et de vitesse et des bandeaux ;
- passer les sur-titres des cartes de chapitre à 26 px au moins ;
- resserrer le cadrage des plans « ARNt / MetRS » pour que le sujet occupe au moins 40 % de la hauteur.

### Mineurs

**M-1. L'accroche promet plus qu'elle ne montre.** FR 0:15–0:20, EN 0:13–0:17 (`SP/fr/sheets/h2_00.jpg`, `SP/en/sheets/h2_00.jpg`).

La voix dit « se verrouille par trois ponts… et se fait découper ». L'image montre un seul pont (B19–A20) et aucune coupe.

Correction proposée : couper en trois plans d'environ 1,5 s, un pont formé, puis la proinsuline repliée (« 3 ponts »), puis la coupe PC1/3 (FR ≈ 8:22, EN ≈ 7:20).

**M-2. Les 3 premières secondes sont quasi statiques, et un badge technique y est hors contexte.** FR et EN, de 0:00 à 0:03 (`SP/fr/hook/h_03.jpg`).

Le mouvement mesuré est d'environ 0,8, contre une médiane de 5,6. Le badge « Accéléré : maturation complète en ≈ 3 h » n'a pas de sens pour un nouveau venu à la première seconde.

Correction proposée : masquer le badge de vitesse dans le plan d'accroche. Démarrer sur un léger travelling avant ou une rotation plus vive de l'hexamère.

**M-3. Des hexamères s'interpénètrent dans l'empilement.** FR 0:05.5–0:08, EN 0:05–0:06.5 ; reprise à FR 8:55 et EN 7:50 (`SP/fr/hook/h_14.jpg`).

On voit des hexamères qui se traversent, ce qui fait désordre en gros plan.

Correction proposée : espacer les hexamères voisins d'au moins un diamètre dans ce plan, ou flouter l'arrière-plan davantage.

**M-4. Le récapitulatif ne colle pas à l'image.** FR 9:15–9:20 (« Résumons : un gène copié, un message lu… ») et EN 8:08.8–8:13.2.

On voit des granules neufs près du Golgi (`SP/fr/epi/e_13.jpg` à `e_17.jpg` ; `SP/en/5s/f_098.jpg`). Le montage gène → ARN → chaîne ne vient qu'ensuite, sur la question des mutations. Vers 9:14.5 (FR), l'image est presque vide pendant environ 0,5 s : seul reste le badge 100 nm (`SP/fr/5s/f_111.jpg`).

Correction proposée : soit trois plans de 1,5 s (gène, ribosome, proinsuline repliée) sous « Résumons », soit déplacer la phrase sur le plan de la cellule entière (FR 9:23).

**M-5. Un ARNt refusé semble revenir.** EN 3:04.5–3:06 (`SP/en/sheets/trna_00.jpg`), même montage en FR vers 3:39–3:41.

L'ARNt-Ala disparaît sur place au lieu de s'éloigner. L'ARNt initiateur apparaît une seconde plus tard au même endroit, et on peut croire que c'est le même. Le départ précède aussi d'environ 0,5 s « Wrong one: it leaves » (3:05.4).

Correction proposée : faire sortir l'ARNt-Ala du cadre par la droite, et faire entrer l'initiateur par la gauche.

**M-6. D'autres plans durent plus de 8 s avec peu de changement.** Mesure à 8 s d'écart, seuil 4 :

- FR 0:59.5 (10 s), 2:40 (9 s), 3:19 (9,5 s), 3:33.5 (9 s), 5:07.5 (9,5 s) ;
- EN 0:52 (8 s), 3:01 (8 s), 4:30 (8 s).

Les étiquettes y changent, et ce sont surtout la MetRS et le saut des codons 9 à 58. C'est acceptable, mais ces plans gagneraient à être raccourcis de 2 à 3 s ou animés davantage. Le plus visible est FR 5:08–5:16.5 / EN 4:30–4:38, où le peptide signal sort lentement.

**M-7. Il n'y a aucun fond sonore.** Mesure FR et EN.

Les blancs entre chapitres sont en silence numérique (RMS −∞) pendant 1,2 à 1,3 s, et deux fois 1,8 s (FR 19.7–21.5) et 1,9 s (EN 17.3–19.2) après l'accroche. Ces deux plus longs tombent sur la carte de titre, donc l'image les justifie. Il n'y a pas de musique ni d'ambiance. Un fichier `insuline-fr-bed.mp4`, plus récent, existe à côté, mais je ne l'ai pas revu.

Correction proposée : publier une version avec une nappe discrète (environ −30 LUFS sous la voix), ou au moins un bruit de salle dans les blancs. Vérifier lequel des deux fichiers FR est le master.

**M-8. Certaines coupures de lignes de sous-titres sont malheureuses.**

- FR :
  - cue 77 « sort par le site / E » (le « site E » est séparé) ;
  - cue 35 « et les / exons » ;
  - cue 59 « qui / associe » ;
  - cue 80 « tout / le début » ;
  - cues 86-87 « réticulum » | « endoplasmique » sur deux cues ;
  - cue 150 : « réalisée avec Claude » est ambigu (la visite ou la vidéo ?).
- EN :
  - cue 106 « 110 amino / acids long » ;
  - cue 133 « two amino / acids » ;
  - cue 61 « amino / acid » ;
  - cue 137 « it / will leave » ;
  - cues 63-64 « with the help » | « of some factors ».

Correction proposée : couper avant « site E », « amino acids » ou « réticulum endoplasmique », jamais dans ces groupes. Pour la cue 150, écrire « La visite interactive, réalisée avec Claude, est en lien sous la vidéo. »

Pour le reste, les sous-titres sont propres :

- 42 caractères par ligne au plus, 2 lignes au plus, aucun chevauchement ;
- FR : espace fine insécable avant « : », « ? » et « ; », apostrophes typographiques ;
- vitesse de lecture au plus de 19 c/s ; 16 cues FR et 20 cues EN dépassent 17 c/s, ce qui est un peu rapide pour des lycéens ;
- cue EN 3 « Made how? » de 0,91 s.

**M-9. Le bandeau de séquence risque de passer sous les sous-titres YouTube.** Toutes les scènes de ribosome et de transcription (`SP/fr/5s/f_066.jpg`).

Le bandeau occupe environ y = 705 à 865 sur 1080, soit 65 à 80 % de la hauteur. Sur mobile, les sous-titres de YouTube activés débordent souvent au-dessus de 80 % et masqueront la ligne « Chaîne ».

Correction proposée : remonter le bandeau d'environ 60 px dans le mode capture vidéo, ou réduire sa hauteur.

**M-10. Détails d'emballage.**

- La carte de fin FR coupe la ligne après « à » : « De l'ADN à / l'insuline » (`SP/fr/5s/f_117.jpg`). Il vaut mieux couper « De l'ADN / à l'insuline ».
- La miniature FR utilise une apostrophe droite (« L'USINE », « L'INSULINE ») alors que tous les autres textes sont typographiques.
- Les horodatages de chapitres de `video/youtube.md` sont encore les estimations (0:24, 1:54, 9:12…). Seuls ceux des `.description.txt` sont justes, et il faut coller ces derniers.
- Commentaire épinglé de 5 550 caractères (FR) et 5 146 (EN), avec plus de 40 liens : YouTube retient parfois en modération les commentaires très chargés en liens. Vérifier qu'il s'affiche bien après publication.
- La carte de chapitre « Les traducteurs (ARNt) » recouvre en partie les phosphates de l'ATP (`SP/fr/5s/f_040.jpg`).

**M-11. Miniature.**

Elle se lit à 160 px et reste cohérente avec le titre « Comment votre corps fabrique l'insuline | Synthèse des protéines en 3D » comme avec le contenu (le ribosome de 4:22 et de l'accroche). En revanche, à cette taille, le ribosome se lit comme deux taches vert d'eau et bleue plutôt que comme une « machine ». L'argument le plus fort de la vidéo, « fabriquée AVANT le repas », n'y figure pas.

Correction proposée : tester en A/B une variante « FABRIQUÉE AVANT LE REPAS » sur la cellule entière (la variante actuelle « DU GÈNE À L'INSULINE » est plus plate).

## Mesures audio

| | FR | EN |
|---|---|---|
| Sonie intégrée | −14,1 LUFS | −14,0 LUFS |
| Pic vrai | −1,3 dBFS | −1,1 dBFS |
| Plage de sonie (LRA) | 4,5 LU | 2,4 LU |
| Blancs > 1,5 s | 1 (19,7–21,5 s, sur la carte de titre) | 1 (17,3–19,2 s, sur la carte de titre) |
| Blancs de chapitre | 13 × ≈ 1,2 s, silence numérique | 13 × ≈ 1,3 s, silence numérique |
| Début | parole à 0,4 s, sans claquement mesurable | idem |
| Fin | son de fond de −33 à −60 dB, en fondu sur 12 s, sous la carte de fin | idem |

Je n'ai trouvé ni écrêtage ni coupure brutale dans les niveaux mesurés.

## Ce que je n'ai pas pu vérifier

- **Le son lui-même** : prononciation (« ARN », « ARNt », « PC1/3 », « Sec61 », « 5′ »), naturel des voix Voxtral et Kokoro, clics éventuels sous le seuil de mesure, nature du son de la carte de fin.
- **Les liens**, faute de réseau : site `julien-riel.github.io/3d-protein`, dépôt GitHub, `docs/SCIENCE.md` en ligne, liens NCBI, UniProt, RCSB et PubMed. Je n'ai pas non plus vérifié la licence Voxtral (CC BY-NC 4.0) annoncée dans la description FR.
- **Le rendu réel sur YouTube** : position des sous-titres face aux bandeaux (M-9), recadrage de la miniature, troncature du titre sur mobile, éléments de l'écran de fin.
- **Les images hors échantillon** : en dehors des segments extraits plus serrés, je n'ai regardé qu'une image toutes les 5 s. Un défaut bref (une ou deux images) entre deux échantillons peut m'avoir échappé, même si la mesure de mouvement à 2 i/s n'a rien signalé d'anormal.
- **Le fichier FR à publier** : `insuline-fr-bed.mp4` n'a pas été revu. J'ai revu `insuline-fr.mp4`, comme demandé.
- **L'exactitude de toutes les sources** citées dans le commentaire épinglé : je ne les ai recoupées qu'avec `docs/SCIENCE.md`, sans consulter les articles.
