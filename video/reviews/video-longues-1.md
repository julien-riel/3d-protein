# Revue indépendante des vidéos longues, n° 1

Vidéos revues : `video/out/final/insuline-fr.mp4` (9:49,5) et `video/out/final/insuline-en.mp4` (8:40,1), 1920×1080, 30 i/s, AAC 48 kHz stéréo, avec leurs `.srt`, `.chapters.txt`, `.description.txt`, et les miniatures `thumbs/insuline-{fr,en}[-variante][-160]`.

Je n'entends pas le son. Les remarques sur l'audio viennent de mesures ffmpeg (ebur128, astats, silencedetect, RMS par tranches de 20 ms), recoupées avec les `.srt`.

Matériel de travail (images extraites, planches) : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-longues/` (abrégé `R/` ci-dessous).
- 15 premières secondes à 2 i/s : `R/{fr,en}/hook/`, planches `R/{fr,en}/hookSheet{1,2}.jpg`.
- Une image par seconde sur toute la durée : `R/{fr,en}/s1/NNNN.jpg` (le fichier N correspond à t = N − 1 s).
- Planches à une image toutes les 5 s, une par minute : `R/{fr,en}/sheets/minMM.jpg` (min01 = 0:00–0:55).
- Planches à 1 i/s autour de chaque changement de chapitre : `R/{fr,en}/tr_<s>.jpg`.
- Bandeau de séquence de la transcription à 2 i/s : `R/fr/tx_sheet.jpg` (de 84 s à 99,5 s), `R/en/tx_sheet.jpg` (de 70 s à 85,5 s).
- Images pleine taille aux moments clés : `R/{fr,en}/full/t<s>.jpg`.
- Mesures audio : `R/{fr,en}/audio.log`.

## Notes

| Critère | FR | EN |
|---|---|---|
| 1. Accroche des 15 premières secondes | 7 | 7 |
| 2. Miniature et titre | 8 | 8 |
| 3. Rythme et rétention | 6 | 7 |
| 4. Synchronisation voix/image | 6 | 6 |
| 5. Lisibilité à l'écran | 7 | 7 |
| 6. Qualité de l'image | 8 | 8 |
| 7. Exactitude scientifique | 9 | 9 |
| 8. Sous-titres | 8 | 8 |
| 9. Son mesurable | 8 | 8 |
| 10. Fin et emballage | 4 | 4 |
| **Total /100** | **71** | **72** |

**Verdict : pas publiable en l'état.** Les deux vidéos sont sous le seuil de 80 et portent chacune un constat bloquant (description de plus de 5 000 caractères). Les corrections proposées ci-dessous sont peu coûteuses. Une fois le bloquant et les constats importants traités, les deux vidéos devraient passer le seuil.

Justification rapide :
1. L'accroche est forte : la promesse « Fabriquée AVANT le repas » est claire, la coupe vers le ribosome tombe à 8,4 s (FR) ou 7,1 s (EN) avec « ≈ 30 nm » au mot près, et le repliement arrive à 15 s. Deux faiblesses : environ 4 s d'hexamère presque immobile au début, puis 4,2 s de silence numérique juste après l'accroche.
2. Les miniatures se lisent à 160 px et correspondent au contenu (le ribosome est au cœur de la vidéo). Les titres de `youtube.md` sont honnêtes, avec « l'essentiel » ou « most » et non « toute ».
3. Une séquence presque fixe de 17 à 19 s (FR) ou 13 s (EN) dans le RE, plus plusieurs plans de 8 à 10 s.
4. Au moment le plus didactique de la transcription, le bandeau contredit la voix. Plusieurs bandeaux de titre sont en avance ou en retard.
5. Grands titres et bandeau de séquence nets. Étiquettes de flèche et facteurs de vitesse trop petits pour un téléphone. Carton de chapitre final mal numéroté.
7. Je n'ai trouvé aucune erreur rédhibitoire (détail plus bas).
10. Description trop longue (bloquant) et carton de fin trop court.

---

## Constats

### Bloquant

**B1. Les descriptions dépassent la limite de 5 000 caractères de YouTube (FR et EN).**
- Fichiers : `video/out/final/insuline-fr.description.txt` fait **7 491 caractères** (7 677 octets) ; `insuline-en.description.txt` fait **6 925 caractères**. Mesure : `wc -m` en UTF-8.
- Effet : YouTube refuse d'enregistrer la description, ou impose de la couper à la main au moment de publier, au risque de perdre les chapitres ou la mention « fait avec Claude ».
- Correction : appliquer ce que prévoit `video/youtube.md` (§1, « Commentaire épinglé ») :
  - Garder dans la description l'accroche, le résumé, les chapitres, « Comment c'est fait » (mention Claude et crédits de la voix), les liens vers le dépôt et la version interactive, 6 à 8 sources principales, l'avertissement médical et les hashtags.
  - Déplacer la liste complète des articles et les « Simplifications assumées » dans le commentaire épinglé (limite de 10 000 caractères).
  - Viser 4 500 caractères au plus, puis le vérifier par un test `wc -m` dans la chaîne de production.

### Importants

**I1. Pendant la transcription, la voix et le bandeau de séquence ne disent pas la même chose (FR et EN).**
- FR, de 1:29,5 à 1:38,3 (voir `R/fr/tx_sheet.jpg` et `R/fr/full/t90.jpg`) :
  - À 1:29,5, la voix dit « Face à un T, un A », mais le cadre surligne G (matrice) → C (ARN) ; l'appariement T → A a eu lieu à 1:24, celui de +1.
  - À 1:31,4, la voix dit « Face à un C, un G », mais l'écran montre A → U (à 1:31,0), puis G → C. L'appariement C → G a eu lieu à 1:24,5.
  - À 1:33,3, la voix dit « face à un A… un U » : le U est déjà posé depuis 2 s, et l'écran surligne ensuite T → A (à 1:35,5).
- EN, de 1:18,1 à 1:25,3 (`R/en/tx_sheet.jpg`) : même décalage. T → A a lieu à 1:12 et C → G à 1:13,5, soit 6 s avant la phrase, et A → U à 1:19, pendant « Opposite a T ».
- Gravité : un élève qui compare la voix au bandeau voit le contraire de ce qu'on lui dit, au cœur de la notion de complémentarité. Le bandeau est juste ; seule la synchronisation est en cause.
- Correction, au choix :
  - (a) Dans le plan vidéo, retarder le départ de l'élongation pour que les nucléotides +1 (T → A) et +2 (C → G) tombent sur leurs phrases, puis caler un gel ou un ralenti pour que +6 (A → U) tombe sur « face à un A… un U ».
  - (b) Réordonner la narration dans l'ordre réel de la séquence d'INS : « Face à un T, un A. Face à un C, un G. Face à un G, un C… Et face à un A, un U. »
  - Dans les deux cas, ajouter un contrôle automatique qui vérifie que la base surlignée correspond à la base nommée à l'instant du sous-titre.

**I2. Séquence presque fixe de 17 à 19 s dans le réticulum (FR 6:53–7:12 ; EN 6:04–6:17).**
- Images : `R/fr/sheets/min07.jpg` (dernière vignette), `R/fr/sheets/min08.jpg` (trois premières vignettes), `R/fr/s1/0416.jpg` à `0432.jpg`.
- Ce qu'on voit : la boucle de proinsuline à 86 acides aminés reste immobile ; seuls changent le bandeau « Lumière oxydante » et le carton de chapitre. La voix enchaîne pendant ce temps « Ce qui est libéré… proinsuline », « Pour l'instant, c'est un fil » et « Mais le réticulum est oxydant… ». La mesure de différence d'image donne moins de 2/255 par seconde pendant 17 s.
- Correction :
  - Faire entrer la PDI et lancer le rapprochement des cystéines dès « le réticulum est oxydant », vers 7:05 (FR).
  - Ou raccourcir le plan de proinsuline libérée à 4–5 s (gel plus court) et lancer un lent travelling vers les cystéines, surlignées en jaune au mot « cystéines ».

**I3. Le carton du dernier chapitre est mal numéroté et mal sous-titré (FR et EN).**
- FR, de 9:09 à 9:12 : « Chapitre 1 sur 11 · Le cycle recommence · Cellule β, jusqu'au noyau » (`R/fr/tr_546.jpg`).
- EN, vers 8:03–8:05 : « Chapter 1 of 11 · The cycle starts again · β cell, down to the nucleus » (`R/en/full/t484.jpg`).
- Par ailleurs, les cartons comptent 11 chapitres alors que la description en liste 12 après l'introduction.
- Correction : pour ce segment, afficher « Épilogue » (« Epilogue ») sans numéro, ou « Chapitre 12 sur 12 » en renumérotant tous les cartons. Remplacer le sous-titre du carton par « Exocytose, puis retour au gène » (« Exocytosis, then back to the gene »).

**I4. Le carton de fin est trop court.**
- Le carton est entièrement visible de 9:45 à 9:49,5 en FR (`R/fr/full/t588.5.jpg`) et de 8:36 à 8:40 en EN (`R/en/full/t519.8.jpg`), soit environ 4 à 5 s, en silence numérique.
- L'écran de fin de YouTube (vidéo suivante, abonnement) couvre les 5 à 20 dernières secondes : avec 4–5 s de carton, ses éléments masqueront les adresses ou n'auront pas le temps d'être cliqués.
- Correction :
  - Prolonger le carton à 12–15 s, avec une bande de fond calme (la cellule β floue, par exemple).
  - Laisser libres les deux tiers droits ou le bas pour les éléments de YouTube.
  - Ajouter si possible une ambiance sonore légère. La variante `insuline-fr-bed.mp4` existe peut-être pour cela ; je ne l'ai pas revue.

**I5. Silence de 4,2 s à la fin de l'accroche (FR 0:19,7–0:23,9 ; EN 0:17,3–0:21,6).**
- Mesure : silencedetect donne 4,21 s (FR) et 4,30 s (EN) à −91 dB, c'est-à-dire un silence numérique. Le carton de titre « De l'ADN à l'insuline » ne s'affiche qu'à partir de 0:21 (FR, `R/fr/tr_21.jpg`).
- Gravité : c'est le moment où l'on perd le plus de spectateurs, et la vidéo n'a ni musique ni ambiance.
- Correction : réduire la pause à 1,5 s, ou la remplir d'un court motif sonore. Faire apparaître le carton de titre dès la fin de la phrase « …et se fait découper ».

**I6. Étiquettes trop petites pour un téléphone (FR et EN, toute la durée).**
- Exemples à 1080p : les étiquettes de flèche (« Hexamère d'insuline · 12 chaînes », « Appareil de Golgi », « Granule de sécrétion ») ont une hauteur de capitale d'environ 16–18 px ; le cartouche de vitesse en haut à droite (« Ralenti : ×11 à ×54 », « Accéléré : maturation complète en ≈ 3 h ») environ 18 px ; les lettres du bandeau de séquence environ 22 px.
- Sur un téléphone en paysage, cela fait 4 à 5 pt pour les étiquettes, donc illisible ; or les facteurs de vitesse servent l'honnêteté des échelles.
- Images : `R/fr/full/t1.jpg`, `R/fr/full/t41.jpg`, `R/fr/full/t270.jpg`.
- Correction : pour le rendu vidéo seulement (mode capture), agrandir d'environ 1,4× les étiquettes de flèche et le cartouche de vitesse, et d'environ 1,2× le bandeau de séquence. Les grands bandeaux de titre en haut à gauche sont bien dimensionnés.

### Mineurs

**M1. Bandeaux de titre en décalage avec l'image ou la voix.**
- FR 0:41 : le bandeau « Exocytose » reste affiché sur un plan qui montre des granules neufs près du Golgi, avec « Quelques heures plus tard » (`R/fr/full/t41.jpg`). Corriger en « Granules neufs » ou en retirant le bandeau.
- FR 0:46 : le bandeau « L'ADN reste dans le noyau » s'affiche sur le Golgi et les granules, avant l'entrée dans le noyau (`R/fr/full/t46.jpg`). Le retarder à 0:48,4, sur « l'ADN, lui, n'en sort jamais ».
- EN 8:04 : le bandeau « Insulin as a monomer » s'affiche sur la vue de la cellule entière, en même temps que le carton de chapitre, avant toute fusion (`R/en/full/t484.jpg`). Le retarder à la sortie des monomères, vers 8:08. En FR, il arrive correctement vers 9:13.
- FR 5:18 / EN 4:40 : le bandeau « SRP : reconnaissance du signal » arrive environ 8 s avant que la voix nomme la SRP (FR 5:28,7) et s'empile sous le carton de chapitre (`R/fr/tr_316.jpg`). Le faire apparaître à l'arrivée de la SRP.
- FR 9:33–9:40 / EN 8:20–8:31 : la voix dit « Bloquée dans le réticulum… forme rare de diabète » sur la chromatine et le gène (`R/fr/full/t575.jpg`). Montrer une proinsuline mal repliée retenue dans le RE (le plan du RE existe déjà), puis revenir au gène pour la conclusion.

**M2. Autres plans de 8 à 10 s avec peu de changement visible.**
- FR : 0:24–0:32 (cellule entière), 1:02–1:11 (gène et promoteur), 2:42–2:51 (ARNm mûr en pelote), 3:21–3:31 et 3:36–3:45 (MetRS), 5:10–5:19 (sortie du peptide signal).
- EN : 0:54–1:02, 2:51–2:59, 5:20–5:28.
- Ils sont acceptables un par un, mais ils s'ajoutent à I2. Correction : un travelling lent ou un zoom de 5 à 10 % par plan, ou des gels raccourcis de 1 à 2 s.

**M3. Le premier plan est presque fixe pendant environ 4 s (FR et EN, 0:00–0:04).**
- Un hexamère de sphères abstraites, avec l'étiquette « Accéléré : maturation complète en ≈ 3 h » qui n'a pas de sens à ce stade (`R/fr/full/t1.jpg`).
- Correction : commencer le recul vers plusieurs hexamères dès 0:01, et masquer le cartouche de vitesse pendant l'accroche.

**M4. Jargon dans le bandeau FR « Ellipse : 50 codons » (5:10).**
- « Ellipse » est un terme de montage. L'EN dit plus clairement « Skipping 50 codons ».
- Correction : « On saute 50 codons ».

**M5. Sous-titres.**
- Coupures de ligne maladroites : FR « environ 30 / nanomètres » (cue 4), « 465 / maillons » (cue 40), « grâce / à des facteurs » (fin de la cue 60 et début de la 61) ; EN « a β / cell » (cue 7).
- Les apostrophes sont droites (').
- Les espaces insécables avant « : ; ? ! » sont bien présentes (41).
- Toutes les lignes font au plus 42 caractères et chaque cue au plus 2 lignes. La vitesse de lecture dépasse 17 caractères/s sur 14 cues FR (maximum 18,9 : cues 121, 137, 140) : c'est limite pour du français.
- Les cues EN « Made how? » (0,91 s) et « Ready to go. » (0,83 s) durent moins de 1 s.
- Correction : forcer des insécables dans « 30 nanomètres », « 465 maillons » et « β cell » ; passer aux apostrophes typographiques (’) si l'outil le permet ; allonger à 1 s les cues trop courtes en mordant sur la pause qui suit.
- Le texte de chaque segment parlé de la vidéo longue (`video/out/voice/{fr,en}/index.json`) se retrouve mot pour mot dans le `.srt`.

**M6. Profondeur de champ forte sur certains plans.**
- Exemple : FR 3:58 / EN 3:25, où la petite sous-unité et les facteurs d'initiation sont très flous sous le carton de chapitre (`R/fr/full/t238.jpg`, `R/en/full/t205.jpg`). Le sujet du chapitre (le ribosome) n'est pas lisible pendant 2–3 s.
- Correction : réduire le flou de mise au point de ce plan ou décaler le carton.

**M7. Silence numérique entre les chapitres.**
- Chaque pause de chapitre (environ 1,2 s en FR, 1,3 s en EN) descend à −∞ dB après une décroissance naturelle de la voix jusqu'à environ −55 dB en 40 ms. Je n'ai pas mesuré de coupure brutale.
- Dans un casque, ce vide total peut se remarquer. Correction : une ambiance de fond à environ −40 LUFS, ou le lit musical s'il est prévu.

---

## Exactitude scientifique (critère 7) : constats

J'ai vérifié contre `docs/SCIENCE.md` (étapes 1 à 8, §5) les images, les bandeaux et le texte des `.srt`.

**Erreurs rédhibitoires : aucune.**
- **ADN dans le noyau** : seule la mRNP traverse le pore, coiffe en tête, et l'ADN reste dans le noyau, ce que la voix et un bandeau disent explicitement (FR 3:01–3:18).
- **Pas de T dans l'ARN** : les bandeaux d'ARN naissant et d'ARNm ne portent que A, U, G, C. Le bandeau « Brin codant, avec U » est juste.
- **Sens 5′→3′** : il est correct partout. Brin matrice 3′→5′ lu 3′ → 5′, ARN 5′→3′, anticodons 3′→5′ alignés sous les codons 5′→3′ (`R/fr/full/t90.jpg`, `t270.jpg`).
- **Codon stop** : le site A est vide, le bandeau indique « Codon stop UAG : aucun ARNt » et eRF1 arrive ensuite (`R/fr/full/t386.jpg`).
- **Passage par le RE** : SRP, pause, Sec61, peptide signal en boucle, signal peptidase côté lumière après Ala24, proinsuline de 86 acides aminés, puis Golgi.
- **Points justes et sourcés** : ponts B19–A20, B7–A7 et A6–A11 dans l'ordre le plus fréquent, présenté comme non obligatoire ; PC1/3 aux deux jonctions (B/C d'abord), CPE et intermédiaire des-31,32 ; hexamère de proinsuline avec 2 Zn²⁺ ; pH ≈ 5,7 → 5,2 ; monomère après sécrétion ; 5,6 aa/s attribué à des cellules de souris ; 180 ms mesurés sur l'ARNm de β-actine.

**Remarques mineures.**
- Le problème de synchronisation de I1 n'est pas une erreur de fait, mais il peut faire croire, à tort, qu'un T de la matrice donne autre chose qu'un A.
- Le carton « Chapitre 1 sur 11 » de I3 est une erreur de structure, pas de science.

---

## Fin et emballage (critère 10) : détail

- Chapitres (`.chapters.txt`, identiques à ceux de la description) : premier à 0:00, 13 entrées, chacune de 10 s ou plus. Chaque horodatage tombe à moins de 1 s du début réel de la voix du chapitre, d'après silencedetect (FR 1:10 ↔ 70,54 s, 9:08 ↔ 548,74 s ; EN 2:24 ↔ 144,39 s, 8:02 ↔ 482,64 s ; EN 5:24 ↔ 324,97 s, environ 1 s plus tôt).
- Mention « fait avec Claude » : présente dans la description, sur l'avant-dernier plan (FR 9:40, « Réalisé avec Claude ») et sur le carton de fin (« Fait avec Claude », « Made with Claude »).
- Crédits de la voix : FR Voxtral (CC BY-NC 4.0, vidéo non monétisée) et EN Kokoro-82M (Apache-2.0), conformes au champ `model.variant` de `video/out/voice/{fr,en}/index.json`.
- Avertissement médical et hashtags : présents.
- Défauts : B1 (longueur) et I4 (carton de fin).

---

## Ce que je n'ai pas pu vérifier

- **Le son lui-même** : prononciation, intonation, naturel des voix de synthèse, prononciation des sigles (ARNt, PC1/3, Sec61, NXF1–NXT1), éventuels artefacts audibles. Je n'ai que des mesures : −14,0 LUFS intégrés pour les deux, crête vraie de −1,2 dBFS (FR) et −1,4 dBFS (EN), LRA de 4,5 LU (FR) et 2,3 LU (EN), pas d'écrêtage (flat factor 0).
- **L'adéquation fine du rythme de la voix à l'image en dehors des moments vérifiés** : début des 15 premières secondes, transcription, changements de chapitre, fin. Ailleurs, je n'ai contrôlé qu'à une image toutes les 5 s, plus les planches à 1 i/s aux transitions.
- **Les liens de la description et du carton de fin** (GitHub, GitHub Pages, NCBI, RCSB, PDB-101, PubMed) : aucune requête réseau, conformément à la consigne.
- **La licence exacte de Voxtral** (CC BY-NC 4.0) : non revérifiée à la source.
- **Le rendu réel sur téléphone** : estimé par calcul de taille, pas observé sur un appareil.
- **Le fichier `insuline-fr-bed.mp4`** (variante avec lit sonore ?) : non revu, car il n'est pas dans le périmètre.
- **Le titre réellement choisi pour la publication** : j'ai jugé les titres candidats de `video/youtube.md` (§1 et §2), pas un titre définitif.
