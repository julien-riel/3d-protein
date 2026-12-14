# Revue indépendante des Shorts, n° 4

Matériel revu : `video/out/final/short-{ribosome,origami,noyau}-{fr,en}.mp4`, leurs `.srt` et `.description.txt`, les couvertures `video/out/final/thumbs/short-*-{fr,en}.jpg` et `-160.png`, `video/shorts.json`, `video/youtube.md` et `docs/SCIENCE.md`.

Méthode : j'ai extrait 2 images par seconde de chaque Short avec ffmpeg et je les ai regardées sur planches-contact (`sheet_0N.jpg`, 10 × 3 images, 15 s par planche). J'ai ouvert en pleine taille les 3 premières secondes, les changements de plan et la dernière seconde. Pour l'audio, j'ai mesuré la sonie (EBU R128), le pic vrai, les silences (seuil −40 dB et −38 dB) et l'enveloppe des 0,8 dernières secondes, puis j'ai croisé les débuts de répliques des `.srt` avec les reprises de voix détectées (script `tools/sync.py`). **Je n'entends pas le son** : la prononciation, le timbre et la justesse de la voix ne sont pas évalués.

Fichiers de travail : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-shorts-4/<short>-<langue>/f_NNN.jpg`, où l'image n° N correspond à t ≈ (N − 1) × 0,5 s. Dans la suite, ce dossier est abrégé `RS4/`.

## 1. Notes

| Critère (/10) | Ribosome FR | Ribosome EN | Origami FR | Origami EN | Noyau FR | Noyau EN |
|---|---|---|---|---|---|---|
| 1. Accroche (0–2 s) | 8 | 8 | 8 | 8 | 7 | 7 |
| 2. Une idée, chute, boucle | 7 | 7 | 9 | 9 | 9 | 9 |
| 3. Rythme | 8 | 9 | 7 | 8 | 8 | 8 |
| 4. Cadrage vertical, zones sûres | 8 | 8 | 7 | 7 | 7 | 7 |
| 5. Sous-titres incrustés | 8 | 8 | 8 | 8 | 7 | 7 |
| 6. Autres textes | 7 | 7 | 6 | 6 | 8 | 8 |
| 7. Synchronisation voix/image | 9 | 9 | 9 | 9 | 8 | 8 |
| 8. Exactitude scientifique | 9 | 9 | 9 | 9 | 9 | 9 |
| 9. Son mesurable et durée | 9 | 9 | 9 | 9 | 9 | 9 |
| 10. Couverture, titre, description | 9 | 9 | 9 | 9 | 8 | 8 |
| **Total /100** | **82** | **83** | **81** | **82** | **80** | **80** |

Note par Short (moyenne des deux langues) : **ribosome 82,5 · origami 81,5 · noyau 80**.

Verdict : aucun constat bloquant. Les six versions atteignent le seuil de 80, mais le Short « noyau » est juste au seuil et l'« origami » en est proche. Je recommande de traiter les constats importants I1 à I4 avant la mise en ligne. Ils sont tous corrigeables au montage ou au rendu, sans toucher à la science.

Mesures audio (les six fichiers) :

| Short | Durée | Sonie intégrée | Pic vrai | Plus long silence | Fin de voix → fin du fichier |
|---|---|---|---|---|---|
| ribosome FR | 43,3 s | −14,0 LUFS | −1,5 dBTP | 0,73 s | ≈ 0,3 s, puis silence numérique |
| ribosome EN | 37,3 s | −14,0 | −1,5 | 0,62 s | ≈ 0,25 s |
| origami FR | 49,9 s | −14,1 | −1,5 | 0,77 s | ≈ 0,3 s |
| origami EN | 40,9 s | −14,0 | −1,4 | 0,60 s | ≈ 0,3 s |
| noyau FR | 43,6 s | −14,0 | −1,5 | 0,67 s | ≈ 0,6 s |
| noyau EN | 36,8 s | −14,0 | −1,5 | 0,62 s | ≈ 0,57 s |

Toutes les durées sont sous 60 s et aucun blanc ne dépasse 1 s. Sur chaque fichier, la voix décroît en 80 à 160 ms avant le silence final. Je ne mesure aucune coupe franche, mais je n'ai pas pu l'écouter. Il n'y a pas de musique de fond : le niveau entre les phrases tourne autour de −60 dB. Les répliques qui commencent une phrase tombent à ±0,1 s de la reprise de voix mesurée.

## 2. Constats

### Bloquants

Aucun.

### Importants

**I1. Origami FR et EN : l'étiquette de lieu masque le début du badge de vitesse.** L'étiquette « Granule de sécrétion » (« Secretory granule ») recouvre « Accéléré » (« Sped up »). Le badge se lit alors « léré : ½ convertie en ≈ 45 min » (« …ed up: ½ converted in ≈ 45 min »). Le mot qui annonce que la durée est accélérée, et qui porte la simplification assumée, disparaît.
- FR : de 29,5 s à ≈ 41,5 s, soit environ 12 s. Images : `RS4/origami-fr/f_068.jpg` ; voir aussi `RS4/origami-fr/sheet_03.jpg`.
- EN : de 23,5 s à ≈ 32,5 s. Image : `RS4/origami-en/f_051.jpg` ; recadrage : `RS4/origami-en/f_051_top.jpg`.
- Correction : en format `tall`, placer l'étiquette de lieu sous le badge (y ≈ 410 px au lieu de 300). Sinon, raccourcir le badge (« Accéléré · ½ en ≈ 45 min » / « Sped up · ½ in ≈ 45 min ») et le caler à droite, avec au moins 16 px de marge entre les deux boîtes. Contrôler aussi la variante « ≈ 3 h en réalité », qui passe aujourd'hui de justesse.

**I2. Noyau FR et EN : l'accroche est moins forte que celle des deux autres Shorts et l'image peut se lire à contresens.**
- (a) `hookOnScreen` n'apparaît qu'à **2,0 s**. Pendant les deux premières secondes, seul le sous-titre « Ceci sort du noyau. » est affiché (`RS4/noyau-fr/f_001.jpg`, `RS4/noyau-en/f_001.jpg`). Les Shorts ribosome et origami affichent pourtant leur accroche dès la première image, comme le prévoit `shorts.json`. En anglais, l'accroche reste visible seulement de 2,0 à 3,5 s environ.
- (b) De 2,5 à 5 s, l'étiquette « ← ARN messager » a disparu alors que le grand bandeau « Le gène, lui, reste » s'affiche au-dessus de l'objet en mouvement. Un spectateur sans contexte peut croire que cet objet est le gène (`RS4/noyau-fr/f_006.jpg`, `f_009.jpg` ; EN `f_006.jpg` à `f_008.jpg`).
- (c) Pendant ce temps, la mRNP sort par le haut du cadre et passe sous la zone réservée du haut (14 %, soit y < 269 px) : `RS4/noyau-fr/f_009.jpg`.
- Correction : afficher le bandeau dès l'image 0, avec un texte qui nomme les deux objets : « L'ARN sort. Le gène, lui, reste » / « The RNA leaves. The gene stays ». Garder « ARN messager » à l'écran jusqu'à la coupe de 5,5 s (3,95 s en EN). Faire suivre la mRNP par la caméra (ou descendre le cadre d'environ 250 px) pour qu'elle reste entre y = 300 et y = 1200 pendant la traversée.

**I3. Noyau FR et EN : deux plans faibles en milieu de Short.**
- (a) « Alors comment ses instructions en sortent-elles ? » : FR de 5,5 à 9,1 s, EN de 4,0 à 6,3 s. Le plan montre une hélice fine en diagonale, presque immobile, qui couvre environ un tiers de la surface (`RS4/noyau-fr/f_014.jpg`). La note de `shorts.json` recommandait un zoom numérique ×1,3, qui n'a pas été appliqué.
- (b) « et les exons se soudent » (« and the exons are stitched together ») : FR de 26,1 à 28,3 s, EN de 20,3 à 22,9 s. Le splicéosome est déjà parti. L'écran ne montre qu'un fil d'ARN nu sur fond vide, et le changement de couleur au milieu du fil n'est pas expliqué (`RS4/noyau-fr/f_056.jpg`). La voix annonce une jonction que l'image ne montre pas.
- Correction : (a) appliquer le zoom ×1,3 avec un léger travelling le long de l'hélice, ou couper dès 7,4 s, puis 5,0 s en EN. (b) Garder le splicéosome et l'étiquette « Exon 1 | Exon 2 » jusqu'à la fin de la réplique, ou ajouter une étiquette « Exon 1 + Exon 2 soudés » sur la jonction. À défaut, enchaîner plus tôt sur la mRNP (28,3 s → 26,5 s).

**I4. Noyau FR et EN : le découpage de plusieurs répliques coupe les groupes de sens.**
- FR : « des passages, » ne reste que 0,9 s (23,14–24,04 s). « …l'ARN messager, erre » est suivi de « jusqu'à un pore du noyau » (30,3–34,9 s). « Alors comment / ses instructions » et « en sortent-elles ? » sont répartis sur deux répliques (5,5–9,1 s). « coiffe en tête, en une / fraction de seconde » coupe entre « une » et « fraction ».
- EN : la réplique « Then the copy / gets edited: stretches » laisse « stretches » orphelin (16,0–18,2 s). « …wanders until » est suivi de « it finds a nuclear pore. » (24,9–28,8 s).
- Correction : découper sur la syntaxe. FR : « La copie est ensuite retouchée : » / « des passages, les introns, / partent en lasso, » ; « la copie, l'ARN messager, / erre jusqu'à un pore du noyau. » ; « Alors comment ses instructions / en sortent-elles ? » en une seule réplique ; « coiffe en tête, / en une fraction de seconde. ». EN : « Then the copy gets edited: » / « stretches called introns / loop off as lariats, » ; « the messenger RNA, wanders / until it finds a nuclear pore. ». Aligner ces coupures sur les pauses mesurées (par exemple 23,56 s et 24,36 s).

### Mineurs

**M1. Ribosome FR et EN : beaucoup de faits, une chute qui suppose une suite.** Le Short enchaîne lecture par triplets, rejet d'ARNt, catalyse par l'ARN, translocation, vitesse (avec la réserve « souris »), codon stop, eRF1 et 110 acides aminés. Tout est juste, mais c'est dense pour une seule idée. La chute « pas encore de l'insuline… » est une relance, pas une conclusion. La boucle fonctionne (retour au ribosome en gros plan).
- Correction possible, si l'on veut alléger : retirer « Et ça recommence : environ 5,6 acides aminés par seconde » (22,8–29,0 s en FR). On gagne environ 6 s et la réserve « souris » disparaît.

**M2. Ribosome : des étiquettes apparaissent juste avant la boucle.** « 60S · reste sur le translocon » et « 40S · part avec l'ARNm et l'ARNt » surgissent dans la dernière demi-seconde (`RS4/ribosome-fr/f_087.jpg` ; EN, dernière image de `sheet_03.jpg`). De même, « Motif GGQ · centre peptidyl-transférase » ne reste qu'environ 0,4 s (FR ≈ 37,3–37,8 s, EN ≈ 34,0 s : `RS4/ribosome-fr/ggq.jpg`, `RS4/ribosome-en/ggq.jpg`), trop peu pour être lu.
- Correction : masquer ces trois étiquettes dans le Short, ou couper 0,5 s plus tôt.

**M3. Ribosome : le bas du cadre est inutilisé et le plan large est petit.** Sous les sous-titres, de y ≈ 1380 à 1536 px, la bande reste vide en permanence. Dans le plan large (FR 22,5–29 s, EN 20–25 s), le ribosome n'occupe qu'environ 60 % de la largeur (`RS4/ribosome-fr/f_053.jpg`). Le bandeau de séquence (texte d'environ 30 px) se lit sur téléphone, mais tout juste.
- Correction : zoom numérique ×1,1 à ×1,15 sur le plan large ; agrandir le bandeau de séquence d'environ 15 % en format `tall`.

**M4. Ribosome FR et EN : quelques coupures de ligne maladroites.** « Cette machine lit des / mots de trois lettres. » ; « Celui-ci ne colle / pas : refusé. » / « This one doesn't / fit: rejected. » ; « environ » seul sur sa ligne, au-dessus de « 5,6 acides aminés » (`RS4/ribosome-fr/f_053.jpg`). Par ailleurs, les répliques coupées en milieu de phrase devancent parfois la voix de 0,5 à 0,8 s : « c'est une protéine qui… » à 33,99 s pour une voix qui reprend à 34,76 s ; en EN, « a protein steps in… » à 29,21 s pour une reprise à 29,74 s.
- Correction : « Cette machine lit / des mots de trois lettres. » ; « Celui-ci ne colle pas : / refusé. » ; « environ 5,6 acides aminés / par seconde. ». Caler les coupures internes sur les pauses mesurées, ou faire un alignement forcé mot à mot.

**M5. Origami FR et EN : la boucle du peptide C sort du cadre par le haut.** De 9 à 20 s en FR (de 7 à 16 s en EN), elle passe sous la zone réservée du haut (`RS4/origami-fr/sheet_01.jpg`, rangées 2 et 3 ; `sheet_02.jpg`, rangée 1). Elle ne redevient entière qu'à partir de 23 s en FR. Plus tard, l'étiquette « Chaîne A · 21 aa » se place dans la colonne de droite à y ≈ 1110 px, là où se trouvent les boutons de YouTube (FR 42–47 s, EN 35–37 s : `RS4/origami-fr/f_086.jpg` et suivantes).
- Correction : dézoomer d'environ 10 % ou descendre le cadre pendant le repliement ; ancrer l'étiquette de la chaîne A à gauche ou plus haut.

**M6. Origami FR : un long passage sur la même vue.** Avec 49,9 s, c'est le plus long des six. De 17,5 à 29,3 s (environ 12 s), la caméra tourne lentement autour de la proinsuline repliée, et seules les étiquettes changent (`RS4/origami-fr/sheet_02.jpg`). Il n'y a pas de plan mort de plus de 4 s, mais la densité baisse.
- Correction : commencer s2-3 à 407 s au lieu de 405 s, ou accélérer légèrement l'orbite, pour viser environ 46 s.

**M7. Origami FR et EN : vocabulaire hors glossaire et mélangé.** La voix et le bandeau disent « ponts de soufre » / « sulfur bridges ». La dernière image affiche « 3 ponts disulfure ». Le glossaire de `docs/SCIENCE.md` donne « Pont disulfure / Disulfide bond ».
- Correction : dire une fois « des ponts disulfure, entre atomes de soufre » / « disulfide bridges, between sulfur atoms », ou du moins harmoniser le bandeau avec l'étiquette finale.

**M8. Origami FR et EN : un retour à la ligne coupe un groupe de mots.** « Mais une partie de ce / fil ne restera pas : » / « But one part of this / strand won't stay: ». Certaines coupures internes devancent aussi la voix d'environ 0,7 s : en EN, « in the middle, the C-peptide » à 21,27 s pour une reprise à 22,03 s, et « two cuts: that's insulin » à 39,04 s pour une reprise à 39,77 s.
- Correction : « Mais une partie / de ce fil ne restera pas : » / « But one part / of this strand won't stay: » ; recaler sur les pauses.

**M9. Noyau : l'étiquette de durée touche le sous-titre.** « ≈ 180 ms (ARNm de β-actine) » s'arrête à y ≈ 1195 px et le sous-titre commence à y ≈ 1210 px (FR 34,9–39,6 s, `RS4/noyau-fr/f_073.jpg` et `f_078.jpg`). Les deux blocs se lisent comme un seul.
- Correction : remonter l'étiquette d'environ 60 px ou l'ancrer en haut, près du pore.

**M10. Couvertures : trois formulations différentes pour le noyau, et une marge droite étroite.** Pour le noyau, la couverture dit « CE N'EST PAS LE GÈNE : SA COPIE », le titre « Ce gène ne sort jamais du noyau. Ses ordres, si. » et l'accroche « Le gène, lui, reste ». C'est cohérent sur le fond, mais l'on perd l'écho. Sur les six couvertures, le texte s'arrête à environ 5 % du bord droit (`RS4/thumbs_all.jpg`) ; il reste lisible à 160 px (`RS4/thumbs_160.png`). Si la couverture personnalisée n'est pas disponible pour les Shorts, l'image choisie dans la vidéo du noyau doit être prise après 2,2 s, car l'accroche n'existe pas avant (voir I2).
- Correction : aligner le texte de la couverture du noyau sur l'accroche corrigée (« L'ARN SORT. LE GÈNE RESTE. ») ; garder 8 % de marge à droite.

**M11. Description du ribosome : une simplification non déclarée.** La fin du Short montre le ribosome sur le translocon, avec la chaîne déjà transloquée, alors que l'adressage au RE n'est ni montré ni dit. La liste des simplifications de `short-ribosome-*.description.txt` ne le mentionne pas.
- Correction : ajouter « adressage au réticulum endoplasmique non montré (fin du Short) » / « ER targeting not shown (end of the Short) ».

**M12. Sous-titres en double.** Si les `.srt` sont téléversés comme piste de sous-titres, un spectateur qui active les sous-titres verra le texte en double, par-dessus les sous-titres incrustés.
- Correction : téléverser la piste pour l'accessibilité et le référencement, mais ne pas l'activer par défaut. Le savoir avant la mise en ligne.

## 3. Points vérifiés et conformes

- **Science**, contre `docs/SCIENCE.md` :
  - Codon stop UAG, avec eRF1 et aucun ARNt.
  - Lecture de GCC par l'ARNt-Ala d'anticodon 3′-CGI-5′ (wobble, inosine).
  - Bandeau « Chaîne » conforme à la préproinsuline (M, R, L ; N et C en fin de chaîne).
  - Vitesse de 5,6 aa/s avec la réserve « cellules de souris ».
  - Ordre des ponts B19–A20, B7–A7, puis A6–A11, conforme à la simplification n° 10.
  - PC1/3 aux deux jonctions, puis CPE, conforme au n° 12 ; pas de PC2.
  - Coupes dans le granule ; peptide C dit « se détache », non « s'en va ».
  - Transcription correcte : brin matrice lu 3′→5′, ARN naissant 5′-AGCCCU…-3′ conforme au début de NM_000207.3, aucun T dans l'ARN.
  - Recyclage : 40S avec l'ARNm et l'ARNt, 60S reste sur la membrane ; NXF1–NXT1 libéré côté cytoplasme.
  - Passage par le réticulum endoplasmique, nommé à l'écran dans « origami ».
  - Aucune des erreurs interdites par AGENTS.md n'est présente.
- **Typographie française** des `.srt` et des sous-titres incrustés : espaces fines insécables avant « : » et « ? », apostrophes et points de suspension typographiques, « préproinsuline » et « proinsuline » bien orthographiés.
- **Sous-titres incrustés** : environ 60 px de hauteur de capitale, blanc sur fond sombre, deux lignes au plus, entièrement au-dessus de la réserve basse (bas des boîtes à y ≈ 1375 px sur 1920).
- **Descriptions** : « réalisé avec Claude (Anthropic) » / « made with Claude (Anthropic) », emplacement `{{VIDEO_LONGUE}}` prévu, liens du dépôt et du site remplis, sources et simplifications présentes.
- **Boucles** : origami (« voilà l'insuline » → « L'insuline est faite de deux chaînes ») et noyau (« c'est sa copie qui part » → « Ceci sort du noyau ») bouclent très bien. La chute en montage rapide de l'origami (46,6–49,6 s en FR : chaîne → repliement → coupe → insuline, `RS4/origami-fr/end_tile.jpg`) est parfaitement synchronisée.

## 4. Ce que je n'ai pas pu vérifier

- **Le son lui-même** : prononciation (« P D I », « cinq virgule six », « pré-pro-insuline »), naturel, intelligibilité et éventuels artefacts de synthèse. La fin de voix décroît en 80 à 160 ms (aucune coupe franche mesurée), mais l'oreille seule peut confirmer qu'aucune syllabe n'est rognée.
- **Le rendu réel sous l'interface de YouTube** : les zones sûres sont estimées à partir des pourcentages du brief, sans capture de l'application, sur un seul format d'écran.
- **La possibilité de téléverser une couverture personnalisée** pour un Short à la date de mise en ligne.
- **La lecture sur un vrai téléphone** : luminosité, taille physique du bandeau de séquence et des étiquettes d'environ 30 px.
- **Les images entre deux échantillons** : l'échantillonnage à 2 images par seconde (6 par seconde sur deux passages) peut manquer un défaut de moins de 0,5 s.
