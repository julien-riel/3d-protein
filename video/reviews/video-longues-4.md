# Revue indépendante n° 4 : vidéos longues (FR et EN)

Matériel revu : `video/out/final/insuline-fr.mp4` (9 min 54,6 s) et `insuline-en.mp4` (8 min 43,6 s), 1920×1080, 30 i/s ; leurs `.srt`, `.chapters.txt`, `.description.txt`, `.pinned.txt` ; les variantes `-bed.mp4` (son seulement) ; les miniatures de `video/out/final/thumbs/` ; `video/narration.{fr,en}.json`, `video/youtube.md`, `docs/SCIENCE.md`.

Je n'entends pas le son : l'audio est jugé uniquement sur des mesures ffmpeg (ebur128, silencedetect, astats).

Méthode : extraction à 1 i/s sur toute la durée des deux vidéos (planches-contact à 1 image toutes les 5 s), 2 i/s sur les 20 premières secondes, 4 i/s sur 2 s autour de chacune des 12 transitions de chapitre par langue, et images pleine taille aux moments clés. Le `.srt` a été lu en regard des images, réplique par réplique, pour la version française, et par sondage pour l'anglaise. J'ai aussi mesuré la différence entre images successives pour repérer les plans figés.

Images de travail : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-longues-4/` (noté `$R` ci-dessous ; `sheets/` pour les planches-contact, `full/` pour les images pleine taille).

## Notes

| # | Critère | FR | EN |
|---|---|---|---|
| 1 | Accroche des 15 premières secondes | 8 | 8 |
| 2 | Miniature et titre | 8 | 8 |
| 3 | Rythme et rétention | 7 | 8 |
| 4 | Synchronisation voix/image | 9 | 9 |
| 5 | Lisibilité à l'écran | 7 | 7 |
| 6 | Qualité de l'image | 9 | 9 |
| 7 | Exactitude scientifique | 9 | 9 |
| 8 | Sous-titres | 9 | 9 |
| 9 | Son mesurable | 8 | 8 |
| 10 | Fin et emballage | 9 | 9 |
| | **Total** | **83/100** | **84/100** |

**Verdict : publiable dans les deux langues** (≥ 80/100, aucun constat bloquant).

Justifications en bref :

1. **Accroche.** Le paradoxe (« fabriquée avant le repas ») est posé à la première seconde, sur l'hexamère. Vient ensuite une question (« Fabriquée comment ? ») et un aperçu rapide : ribosome à 8,4 s, repliement à 15 s, découpe à 18 s. Ce qui coûte des points :
   - le jargon visible dès la première image (« His B10 », « 2 Zn²⁺ ») ;
   - le bandeau de séquence, dense, dès 8,5 s ;
   - l'incrustation, mal calée sur la voix (constat M1).
2. **Miniature et titre.**
   - La miniature principale se lit bien à 160 px et reste cohérente avec le titre 1 et la vidéo.
   - « L'usine à insuline » est une métaphore acceptable.
   - La variante « Fabriquée avant le repas » est un peu plus absolue que la vidéo, qui dit « l'essentiel ».
3. **Rythme.**
   - Aucun plan totalement figé hors du carton de fin : toutes les fenêtres de 10 s bougent.
   - Deux passages dépassent toutefois 8 s sans événement visible (I1). Ils durent plus longtemps en français, dont la narration est plus lente d'environ 70 s pour les mêmes images.
4. **Synchronisation.** Elle est remarquable : en français, chaque réplique vérifiée correspond à l'image (exemples ci-dessous).
5. **Lisibilité.**
   - Le bandeau de séquence et les étiquettes principales sont nets et bien contrastés.
   - En revanche, plusieurs textes secondaires sont trop petits pour un téléphone, et quelques étiquettes se chevauchent ou fantôment (I2).
6. **Qualité de l'image.** Le rendu est propre et cohérent, sans artefact de compression visible. Le cadrage est presque toujours juste.
7. **Exactitude scientifique.**
   - Aucune des erreurs rédhibitoires de la grille.
   - Tous les chiffres dits ou affichés que j'ai vérifiés sont conformes à `docs/SCIENCE.md` : 30 nm, 465 nt, ≈ 250 A, ≈ 180 ms, 5,6 aa/s, 110 aa puis 86 aa, coupure Ala24|Phe25, ordre B19–A20 → B7–A7 → A6–A11, PC1/3 aux deux jonctions (B/C d'abord) puis la CPE, pH 5,7 → 5,2, « plusieurs jours ».
   - Restent trois détails de bandeau (m1 à m3).
8. **Sous-titres.**
   - Au plus 42 caractères par ligne et 2 lignes par réplique.
   - Lecture : 13,7 car/s en médiane en français, 14,7 en anglais, 18,9 au maximum.
   - Typographie française exemplaire : espace fine insécable avant « : ; ? », apostrophes typographiques.
   - Quelques coupures de ligne maladroites (m5).
9. **Son.**
   - Intensité intégrée : −14,1 LUFS (FR) et −14,0 LUFS (EN). Crête vraie : −1,4 dBTP. LRA : 4,5 LU (FR) et 2,4 LU (EN).
   - Aucun blanc de plus de 1,5 s : les 14 pauses de 1,0 à 1,3 s tombent aux changements de chapitre.
   - Fin en fondu, sans coupure.
10. **Fin et emballage.**
    - Le carton de fin est propre et dure 12 s ; sa moitié droite reste libre pour les éléments d'écran de fin.
    - Les chapitres sont valides pour YouTube.
    - Descriptions de 1 877 caractères (FR) et 1 753 (EN), donc sous la limite de 5 000.
    - « Fait avec Claude » / « Made with Claude » figure dans la description, sur le carton de fin et dans la dernière réplique.
    - Les crédits de voix sont cohérents avec `video/out/voice/*/index.json` : Voxtral en français, Kokoro en anglais.

### Synchronisation : sondages vérifiés (FR)

| Moment | Ce que dit la voix | Ce que montre l'image | Accord |
|---|---|---|---|
| 0:35–0:39 | « quelques granules fusionnent » | « Exocytose » | ✓ |
| 0:47 | « l'ADN, lui, n'en sort jamais » | encart « L'ADN reste dans le noyau » | ✓ |
| 1:27 | « Face à un T, un A » | T encadré sur le brin matrice, A dans l'ARN (`$R/sheets/fr-checks1.jpg`) | ✓ |
| 1:29,5 | « Face à un C, un G » | C sur le brin matrice, G dans l'ARN | ✓ |
| 1:32,5 | « Face à un A… un U » | A sur le brin matrice, U dans l'ARN | ✓ |
| 2:30 | « un signal déclenche une coupure » | AAUAAA et le site de clivage | ✓ |
| 3:05 | « moins d'un cinquième de seconde » | « ≈ 180 ms (ARNm de β-actine) » | ✓ |
| 4:35 | « l'ARNt de l'alanine » | « 5′-GCC-3′ apparié à 3′-CGI-5′ » | ✓ |
| 5:05 | « environ 5,6 acides aminés par seconde » | « ≈ 5,6 aa/s (cellules de souris) » | ✓ |
| 6:20–6:30 | « Aucun ARNt ne lui correspond » | codon stop UAG au site A, puis eRF1 | ✓ |
| 6:45 | signal peptidase | « Coupure Ala24 \| Phe25 » | ✓ |
| 7:20–7:35 | les trois ponts, dans l'ordre | B19–A20, puis B7–A7, puis A6–A11 | ✓ |
| 8:15 | acidification du granule | « pH ≈ 5,7 → ≈ 5,2 » | ✓ |
| 8:20–8:35 | PC1/3, CPE, PC1/3 | Arg31-Arg32, des-31,32, Lys64-Arg65 | ✓ |

## Constats

### Bloquants

Aucun.

### Importants

**I1. Deux plans de plus de 8 s sans événement visible (surtout en FR).**

1. **Promoteur.**
   - FR 1:01 → 1:13, ≈ 12 s : la même double hélice dérive lentement avec l'étiquette « Promoteur · boîte TATA ». Le chapitre « Copier le gène » commence à 1:07 sur ce même plan ; l'ARN polymérase n'arrive qu'à ≈ 1:13.
   - EN 0:53 → 1:04, ≈ 11 s.
   - Images : `$R/sheets/fr-slow1.jpg`, `$R/sheets/fr-tr_0.jpg` (1:06–1:08), `$R/sheets/en-5s_00.jpg` (0:50–1:05).
2. **Proinsuline dépliée dans la lumière du RE.**
   - FR 6:53 → 7:11, ≈ 18 s, dont ≈ 10 s (6:54 → 7:03) où seules changent des étiquettes et la carte de chapitre ; les cystéines ne s'allument qu'à 7:04, la PDI arrive vers 7:12.
   - EN 6:00 → 6:13, ≈ 13 s.
   - Images : `$R/sheets/fr-slow2.jpg`, `$R/sheets/en-5s_03.jpg` (6:00–6:10).
- **Correction proposée** :
  - Pour le promoteur, faire entrer l'ARN polymérase (et sa silhouette) dès « la machinerie de copie s'y installe » (FR 1:01,7 ; EN 0:55,3), au lieu d'attendre la phrase de 1:11.
  - Pour la proinsuline, allumer les cystéines dès « Pour l'instant, c'est un fil » (FR 7:00,4) et faire entrer la PDI pendant « peuvent s'y lier deux à deux ».
  - À défaut, ajouter un léger travelling ou zoom vers la chaîne A pendant ces passages.

**I2. Textes secondaires trop petits pour un téléphone, et quelques chevauchements.**
- **Textes trop petits** (≈ 18 à 22 px sur 1 080 lignes, soit moins de 1 mm sur un écran de 6 pouces) :
  - en-têtes au-dessus des bandeaux, comme « Exon 1 · Intron 1 » à FR 1:45 (`$R/full/fr-105-crop.jpg`) ou « Peptide C · Chaîne A » à FR 8:35 (`$R/full/fr-515.0.jpg`) ;
  - sous-titres des cartes de chapitre (« Noyau », « Cytoplasme », `$R/full/fr-68.5.jpg`) ;
  - libellés du bandeau de durée (« Temps stylisé », « Accéléré : ½ convertie en ≈ 45 min »).
- **Chevauchements** :
  - FR 3:05 : les cadres « Coiffe 5′ » et « Canal central (barrière FG) » se touchent, et un trait de rappel passe sous l'autre cadre (`$R/full/fr-185.0.jpg`) ;
  - FR 4:23 : l'étiquette « Site E vide », à moitié transparente, flotte sur le ribosome (`$R/full/fr-263.5.jpg`) ;
  - EN 0:19,2 : le titre « From DNA to insulin » est encore à l'écran quand l'étiquette « Nucleus » apparaît dessous (`$R/sheets/en-tr_0.jpg`).
- **Correction proposée** :
  - porter les en-têtes de bandeau et les sous-titres de carte à 26–28 px minimum ;
  - dans le gestionnaire d'étiquettes, imposer un écart minimal entre cadres (anticollision) ;
  - n'afficher les étiquettes 3D du plan d'ouverture du chapitre 1 qu'après la sortie complète du titre.

### Mineurs

**M1. Incrustation de l'accroche mal calée sur la voix.**
- FR : « Fabriquée AVANT le repas » disparaît à 3,5–4,0 s, au moment même où la voix commence « Mais l'essentiel était fabriqué avant » (3,93 s).
- EN : « Made BEFORE the meal » s'efface dès 3,0 s, avant « Most of it was made earlier » (3,26 s).
- L'incrustation, absolue, devance donc la phrase nuancée sans l'accompagner. Images : `$R/sheets/fr-intro_00.jpg`, `$R/sheets/en-intro_00.jpg`.
- **Correction** : garder l'incrustation de 0 s jusqu'à la fin de la réplique 2 (FR 7,2 s ; EN 5,9 s), et envisager « L'essentiel, fabriqué AVANT le repas » / « Mostly made BEFORE the meal ».

**M2. Jargon visible dès la première image.**
- « His B10 » et « 2 Zn²⁺ » sont les premiers mots lus, avant même la promesse (`$R/full/fr-0.0.jpg`).
- **Correction** : masquer ces deux étiquettes pendant l'accroche ; elles reviennent à 8:50, où elles ont leur place.

**M3. Variante de miniature « FABRIQUÉE AVANT LE REPAS » / « MADE BEFORE THE MEAL ».**
- Elle est un peu plus absolue que la vidéo (« l'essentiel », environ 80 %), et le texte blanc chevauche le noyau bleu pâle (`$R/sheets/thumbs-var.jpg`).
- La miniature principale (`thumbs/insuline-{fr,en}.jpg`) ne pose pas ce problème.
- **Correction** : si cette variante sert au test A/B, écrire « SURTOUT FAITE AVANT LE REPAS » / « MOSTLY MADE BEFORE THE MEAL » et décaler le texte sur le fond sombre, à gauche du noyau.

**m1 (science, affichage). Fenêtre du bandeau de traduction.**
- Ce qui s'affiche :
  - FR 0:09 (accroche) : la ligne « Chaîne » se lit « N A L W » (`$R/full/fr-9.0.jpg`) ;
  - FR 5:05 : elle se lit « N M R L » (`$R/full/fr-305.0.jpg`).
- Pourquoi : la Met initiale, ou les résidus antérieurs, sont sortis de la fenêtre visible, mais le « N » reste collé à gauche. Un élève attentif peut lire que la chaîne commence par Ala, alors que la séquence débute par MALWMRLL.
- **Correction** : afficher « N … » quand des résidus sont hors champ, ou mettre le « N » en gris quand il n'est pas adjacent au résidu 1.

**m2 (science, affichage). L'inosine n'est pas expliquée.**
- Les anticodons « CGI », « GAI », « GCI » apparaissent dès 0:10 et tout au long de la traduction.
- Pour un lycéen, un « I » dans un ARN surprend, alors que la vidéo insiste par ailleurs sur « pas de T dans l'ARN ».
- **Correction** : à la première occurrence lisible (FR 4:35, « 3′-CGI-5′ »), ajouter un encart du coin supérieur gauche : « I = inosine, base modifiée de l'ARNt » / « I = inosine, a modified tRNA base ».

**m3 (science, affichage). Bandeau qui ne suit pas le démontage du ribosome.**
- À FR 6:37,5 (« Le ribosome se sépare en deux »), le bandeau affiche toujours l'anticodon UUG au site P et la case « stop », alors que la 60S est déjà séparée sur le translocon (`$R/sheets/fr-checks1.jpg`, image en bas à gauche). C'est défendable, puisque l'ARNt désacylé reste lié à la 40S après la terminaison selon `SCIENCE.md`, mais ambigu.
- **Correction** : estomper le bandeau à la séparation des sous-unités.

**m4. Pause en silence numérique.**
- Dans les versions sans nappe, les 14 pauses d'environ 1,2 s entre chapitres sont en silence numérique absolu (−inf dB, par exemple FR 1:06,3).
- Sur un casque, ce silence « troue » le son ; les versions `-bed` le comblent (−31 à −38 dB RMS).
- **Correction** : publier la version `-bed`, ou ajouter un bruit de salle à environ −60 dBFS dans les pauses.

**m5. Sous-titres : coupures de ligne.**
- Coupures après un déterminant :
  - FR n° 21 « des deux / brins » ;
  - FR n° 87 « la / porte d'entrée » ;
  - FR n° 91 « un / réseau » ;
  - FR n° 64 « avec / cet ARNt ».
- Phrases coupées entre deux répliques :
  - FR n° 8 → 9 « la cellule | puise » ;
  - FR n° 9 → 10 et EN n° 9 → 10 « granules | fusionnent / fuse » ;
  - EN n° 126 → 127 « gather | in sixes ».
- EN n° 3 « Made how? » ne dure que 0,91 s.
- **Correction** :
  - recouper au groupe syntaxique (par exemple FR n° 87 : « direction le réticulum endoplasmique, / la porte d'entrée des protéines à sécréter. ») ;
  - réunir les blocs 8 à 10 en deux blocs qui se terminent sur une ponctuation ;
  - porter EN n° 3 à 1,2 s en empruntant 0,3 s à la pause qui précède.

**m6. Cadrage.**
- EN 2:35 / FR 3:05 : le haut du complexe du pore nucléaire est coupé par le bord du cadre (`$R/full/en-155.0.jpg`).
- **Correction** : reculer légèrement la caméra.

**m7. Dernière réplique FR.**
- « La visite interactive est en lien sous la vidéo, réalisée avec Claude. » est ambiguë : on ne sait pas si c'est la vidéo ou la visite qui est « réalisée avec Claude ».
- **Correction** : faire deux phrases, comme en anglais : « La visite interactive est en lien sous la vidéo. Cette vidéo a été réalisée avec Claude. »

**m8. Emballage.**
- La piste audio des deux MP4 porte la langue « und ».
- **Correction** : marquer `language=fra` / `eng` au multiplexage (`-metadata:s:a:0 language=fra`), et régler la langue audio dans YouTube Studio.
- Le commentaire épinglé anglais ne rappelle pas « Made with Claude ». Ce n'est pas exigé, puisque la description le dit, mais une ligne d'en-tête le rendrait symétrique.

## Ce que je n'ai pas pu vérifier

- **Le son lui-même.** Je n'ai jugé ni la qualité des voix (Voxtral en français, Kokoro en anglais), ni la prononciation (« PC1/3 », « Sec61 », « INS », « 5′ », liaisons françaises), ni le contenu de la nappe et du son du carton de fin (≈ −31 LUFS en momentané, fondu propre), ni les clics éventuels entre phrases. Seuls les niveaux, les blancs et la fin ont été mesurés.
- **Les événements de moins d'une seconde** entre deux images échantillonnées : le survol est à 1 i/s, 2 i/s sur l'accroche, 4 i/s aux transitions.
- **Les liens** : je ne les ai pas ouverts (`julien-riel.github.io/3d-protein`, GitHub, NCBI, UniProt, RCSB, PubMed), puisque rien ne devait partir sur le réseau. Je n'ai vérifié que leur cohérence entre la description, le commentaire épinglé et le carton de fin.
- **Le titre retenu** au téléversement : j'ai jugé les titres candidats de `youtube.md`. Je n'ai pas vu non plus le rendu réel des chapitres et des éléments d'écran de fin sur YouTube.
- **La lisibilité sur un vrai téléphone** : je l'ai estimée par le calcul des tailles en pixels et sur des images réduites.
- **Les sources** : l'exactitude scientifique a été vérifiée contre `docs/SCIENCE.md`, sans relire les sources primaires.
- **Les sous-titres anglais** ont été lus en entier, mais leur calage sur l'image a été vérifié par sondage, pas réplique par réplique.
