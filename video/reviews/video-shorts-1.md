# Revue des six Shorts rendus (vidéo), passe 1

Matériel relu : `video/out/final/short-{ribosome,origami,noyau}-{fr,en}.mp4` avec leurs `.srt` et `.description.txt`, les couvertures `video/out/final/thumbs/short-*-{fr,en}.jpg` et leurs aperçus `-160.png`, `video/shorts.json`, `video/youtube.md`, `video/out/final/qc.md` et `docs/SCIENCE.md` (sections 0, 3, 7.2 et 9).

Méthode : extraction à 2 images/s de chaque Short (images `fNNN.jpg`, où *t* = (NNN − 1) / 2 s), planches-contact 6 × 4 (12 s par planche) avec les limites de zone sûre tracées en rouge (14 % en haut, 20 % en bas, 12 % à droite), images en pleine taille pour les 3 premières secondes, les changements de plan et la dernière seconde, puis extraits à 10 images/s aux endroits douteux. Pour le son : `silencedetect` (−40 dB, 0,3 s), `ebur128`, niveaux RMS par tranches de 0,1 s sur la dernière seconde, `freezedetect` (tolérance 0,02, 2 s) pour repérer les plans quasi immobiles.

**Je n'entends pas le son.** Tout ce qui concerne la voix vient des mesures et des `.srt`.

Fichiers de travail : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-shorts/` (noté `S/` ci-dessous) : `S/short-<nom>-<langue>/fNNN.jpg`, `S/sheet-short-<nom>-<langue>-NN.jpg`, `S/zoom-*.jpg`, `S/crop-*.jpg`, `S/covers.jpg`, `S/covers-160.png`.

**Verdict : aucun Short n'est publiable en l'état, sauf ribosome EN (80/100, sans constat bloquant), qui est juste au seuil.** Origami (FR et EN) a un défaut bloquant : la caméra perd le sujet au moment exact de la première coupe. Noyau et origami restent sous 70 à cause d'ouvertures presque immobiles, de plans morts, de cadrages qui sortent de la zone sûre et d'une couverture « noyau » trompeuse. Les textes, la science et le niveau sonore sont bons ; les problèmes sont surtout de cadrage et de rythme, donc corrigeables au rendu.

---

## 1. Notes

Critères : 1 accroche, 2 une idée / chute / boucle, 3 rythme, 4 cadrage vertical, 5 sous-titres, 6 autres textes, 7 synchronisation voix/image, 8 exactitude scientifique, 9 son et durée, 10 couverture / titre / description. Chaque critère sur 10.

| Short | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | **/100** | Bloquant |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ribosome FR (46,3 s) | 7 | 8 | 8 | 8 | 9 | 6 | 8 | 9 | 8 | 8 | **79** | non |
| ribosome EN (38,6 s) | 7 | 8 | 9 | 8 | 9 | 6 | 8 | 9 | 8 | 8 | **80** | non |
| origami FR (52,6 s) | 5 | 9 | 6 | 4 | 8 | 6 | 5 | 8 | 8 | 6 | **65** | **oui (B1)** |
| origami EN (42,6 s) | 6 | 9 | 7 | 4 | 7 | 6 | 5 | 8 | 8 | 8 | **68** | **oui (B1)** |
| noyau FR (47,0 s) | 5 | 9 | 5 | 6 | 8 | 6 | 8 | 9 | 7 | 5 | **68** | non |
| noyau EN (40,2 s) | 5 | 9 | 6 | 6 | 8 | 6 | 8 | 9 | 7 | 5 | **69** | non |

Seuil : 80/100 et aucun bloquant. **Passe : ribosome EN. Échouent : les cinq autres.**

Justification rapide des notes les plus basses :

- **Accroche (5 à 7).** Le texte d'accroche est bien là dès la première image, lisible, et placé comme demandé au-dessus des sous-titres. Mais l'image ne bouge presque pas pendant les premières secondes : origami 0 à 4,0 s (FR) et 0 à 3,4 s (EN) ; noyau 0,2 à 2,7 s (FR) et 0,2 à 2,4 s (EN), d'après `freezedetect`. Ribosome : seul un lent travelling avant, et le premier événement (l'arrivée d'un ARNt) ne survient qu'à ≈ 5 s. L'image d'ouverture de « noyau » (panier gris du pore, mRNP beige) ne se lit pas comme un noyau sans contexte.
- **Cadrage (4 à 8).** Ribosome est propre : sujet entier, rien d'important dans les zones de l'interface. Origami perd son sujet pendant la première coupe (B1). Dans « noyau », la traversée du pore, c'est-à-dire l'image clé, se fait au bord haut du cadre, sous la zone de 14 % (I2).
- **Autres textes (6 partout).** Les bandeaux (`onScreen`) sont lisibles, mais beaucoup d'étiquettes 3D font 18 à 26 px de haut sur 1 920 px (« eEF1A·GTP », « ARNt-Lys · 3′-UUC-5′ », « Peptide C (soluble) », « Insuline »), soit 1,5 à 2 mm sur un téléphone. Plusieurs bandeaux recouvrent le sujet au moment clé (I2, I7, M5).
- **Couverture (5 à 8).** Ribosome est bonne. La couverture origami FR a un texte trop petit pour la vignette de 160 px. La flèche de la couverture « noyau » pointe sur l'ARN messager sous les mots « le gène reste » (I1).

---

## 2. Constats

### Bloquant

**B1. Origami FR et EN : la caméra perd le sujet pendant la première coupe, puis « saute » pour le retrouver.**
- Fichiers : `short-origami-fr.mp4` de **35,3 à 36,4 s** ; `short-origami-en.mp4` de **27,4 à 28,0 s**.
- Images : `S/short-origami-fr/f073.jpg` (36,0 s : cadre presque vide, seuls la CPE en rose et un bout de fil dans la zone basse de 20 %) ; `S/zoom-origami-fr-35.jpg` (10 images/s, de 35,0 à 37,3 s) ; `S/zoom-origami-en-26.jpg` (10 images/s, de 26,2 à 28,2 s).
- Ce qu'on voit : pendant « une enzyme coupe une première fois… » / « an enzyme makes a first cut… », la proinsuline glisse hors du cadre vers le bas à droite, la PC1/3 reste seule puis s'efface. On voit ≈ 0,6 à 1 s de fond presque vide, puis un saut net vers un autre cadrage où la CPE est déjà présente. La coupe annoncée par la voix n'est donc jamais visible, et le saut ressemble à un bug de rendu. C'est l'événement central d'un Short dont la chute est « deux coupes ».
- Correction : dans le segment s2-4 (piste 466–472 s), garder la caméra « écran étroit » centrée sur le site Arg32/PC1/3 jusqu'à la fin de la coupe. À défaut, monter s2-4 en deux morceaux avec une coupe franche juste avant le glissement (plan de la PC1/3 sur Arg32, puis plan avec la CPE), ou recadrer en post-production (recadrage numérique ×1,2 qui suit le site de coupe). Vérifier ensuite à 10 images/s qu'aucune image entre 34 et 38 s (FR) ou 26 et 29 s (EN) n'a un cadre sans sujet.

### Important

**I1. Couverture « noyau » (FR et EN) : la flèche ↓ sous « LE GÈNE, LUI, RESTE » / « THE GENE STAYS INSIDE » pointe sur l'ARN messager.**
- Fichiers : `thumbs/short-noyau-fr.jpg`, `thumbs/short-noyau-en.jpg` et leurs `-160.png`. Image : `S/covers.jpg` (colonne de droite), `S/covers-160.png`.
- La flèche est posée juste au-dessus de la mRNP, qui est justement ce qui sort. Lue en vignette, l'image dit « ceci est le gène, et il reste ». C'est l'inverse du message du Short, et cela frôle une erreur interdite (le gène confondu avec ce qui traverse le pore). `youtube.md` voulait une flèche « vers le bas, côté noyau », mais sur l'image elle désigne un objet.
- Correction : supprimer la flèche ; ou retourner la logique (« CECI SORT. LE GÈNE, NON. » / « THIS LEAVES. THE GENE DOESN'T. », avec une flèche ↑ qui pointe sur la mRNP) ; ou placer le texte et la flèche dans le bas du cadre, sous le panier, loin de la mRNP.

**I2. Noyau FR et EN : la traversée du pore se fait au bord haut du cadre, sous l'interface, et le bandeau « ≈ 180 ms » couvre le canal central au même moment.**
- Fichiers : `short-noyau-fr.mp4` de 39 à 43 s ; `short-noyau-en.mp4` de 32 à 36 s ; même plan à l'ouverture (FR et EN, 4 à 6 s).
- Images : `S/crop-noyau-fr-41.jpg` (41,0 s : coiffe à y ≈ 90 px, dans les 14 % du haut ; bandeau « ≈ 180 ms (ARNm de β-actine) » posé sur le canal) ; `S/sheet-short-noyau-fr-04.jpg` (rangées 2 et 3) ; `S/sheet-short-noyau-en-03.jpg` (rangée 4) ; `S/sheet-short-noyau-fr-01.jpg` (rangée 2 : la mRNP sort du cadre par le haut de 8,5 à 10 s).
- Correction : baisser la caméra du chapitre export en format étroit (canal central à 35–40 % de la hauteur, soit environ 250 px plus bas, ou dézoomer de 10 %). Déplacer le bandeau « ≈ 180 ms » sous le pore (y ≈ 900 px) ou dans le cartouche d'échelle en haut à droite.

**I3. Ouvertures presque immobiles (origami, noyau) ; rien ne se passe avant ≈ 5 s (ribosome).**
- Mesure `freezedetect` (tolérance 0,02, ≥ 2 s) : origami FR 0–4,0 s, EN 0–3,4 s ; noyau FR 0,2–2,7 s, EN 0,2–2,4 s. Ribosome : premier ARNt à ≈ 5,5 s (FR), ≈ 4,5 s (EN).
- Images : `S/short-origami-fr/f002.jpg`, `S/short-noyau-fr/f002.jpg`, `S/short-ribosome-fr/f001.jpg`, `S/short-ribosome-fr/f004.jpg`.
- Correction : origami, commencer la piste à ≈ 382,5 s (début du repliement, l'image montre toujours un fil B-C-A) ou accélérer ×1,5 les 3 premières secondes ; noyau, commencer quand la mRNP entre vraiment dans le canal (≈ 147 s) ; ribosome, commencer à ≈ 224 s pour que l'ARNt-Lys arrive dans la première seconde.

**I4. Noyau : plan mort sur l'hélice du gène.**
- FR 6,5–10,8 s (4,2 s quasi immobiles, dont 1,24 s de silence total) ; EN 5,0–8,0 s (3 s, dont 1,31 s de silence).
- Image : `S/short-noyau-fr/f017.jpg` (8,0 s : hélice fine en diagonale, deux étiquettes « Gène INS » redondantes, la moitié du cadre vide).
- Correction : ramener s3-2 à ≤ 2,5 s et supprimer la pause qui suit ; appliquer le recadrage numérique ×1,3 prévu dans la note de `shorts.json`, avec une légère dérive ; retirer l'une des deux étiquettes « Gène INS ».

**I5. Origami FR et EN : la chute visuelle « 3 ponts, 2 coupes » cache un pont.**
- FR 49,4–52,6 s, EN 39,3–42,6 s. Image : `S/short-origami-fr/f101.jpg` (le bandeau couvre le haut de la chaîne A et un pont ; l'étiquette « Chaîne B · 30 aa » chevauche la chaîne B).
- Ce plan est aussi quasi immobile pendant 3,2 s (`freezedetect`).
- Correction : remonter le bandeau au-dessus de la molécule (y ≈ 250–300 px, sous la zone de 14 %) ou le placer juste au-dessus des sous-titres. Ajouter une lente rotation pour que les trois ponts soient visibles tour à tour.

**I6. Origami FR et EN : « Le peptide C s'en va » ne se lit pas.**
- FR 41,5–44 s, EN 32–34,5 s. Image : `S/short-origami-fr/f087.jpg`.
- On voit un amas brun (hexamère, autres molécules), six ou sept peptides C lilas, et aucun départ identifiable. L'insuline (≈ 450 px) est petite. `shorts.json` le notait déjà (« le sujet est petit en vertical : zoom ×1,4 possible »).
- Correction : recadrage ×1,4 ; estomper les peptides C qui ne sont pas « le nôtre » et garder en surbrillance celui de la molécule suivie depuis les coupes.

**I7. Silences numériques de plus de 1 s, sans fond sonore.**
- Les pauses entre segments sont du silence total (−91 dB mesuré à 31,0 s dans ribosome FR). Le mixage ne comporte ni musique ni ambiance.
- Durées des blancs (en s) :
  - ribosome FR : 30,64–31,89 (1,25) ;
  - ribosome EN : 24,93–26,25 (1,32) ;
  - origami FR : 30,31–31,55 (1,24) ;
  - origami EN : 23,52–24,82 (1,30) ;
  - noyau FR : 5,29–6,52, 9,53–10,77, 22,07–23,32, 30,13–31,38 (1,23 à 1,25 chacun) ;
  - noyau EN : 3,69–5,01, 6,75–8,06, 17,19–18,50, 24,75–26,07 (1,31 chacun).
- Images associées : `S/sheet-short-noyau-fr-03.jpg` (rangée 3 : 30–31,5 s, fils diagonaux sans sujet, sans voix) ; `S/sheet-short-noyau-en-03.jpg` (rangée 1 : 24,5–26 s).
- Correction : pour les Shorts, ramener l'écart entre segments de 1,2 s à 0,4–0,5 s (règle de `plan.mjs`). Cela fait gagner 1 à 5 s par Short. Ou ajouter une nappe discrète (−30 à −35 LUFS sous la voix) qui ne s'arrête pas. Faire démarrer la voix à 0,1 s au lieu de 0,4 s.

**I8. Couverture origami FR : texte illisible en vignette.**
- `thumbs/short-origami-fr-160.png` ; `S/covers-160.png` (2ᵉ vignette) : « 2 CHAÎNES, NÉES D'UNE SEULE » a été réduit pour tenir sur une ligne. À 160 px, les lettres font ≈ 6 px. Le sujet est petit et placé en haut à gauche ; 60 % de l'image est vide.
- Correction : texte sur trois lignes au corps de la version EN (« 2 CHAÎNES / NÉES / D'UNE SEULE »), en jaune comme « ribosome » pour harmoniser la série ; recadrer serré sur le cœur replié et sa boucle.

### Mineur

**M1. Science, ribosome : sens du transfert.** « l'ARN du ribosome le soude à la chaîne » / « welds it onto the chain » (FR 17,75–21,3 s ; EN 14,4–17,8 s). D'après SCIENCE.md § étape 6, point 3, c'est la chaîne qui passe de l'ARNt du site P à l'acide aminé du site A. Acceptable au niveau lycée, mais le sens est inversé. Proposition : « et l'ARN du ribosome y accroche la chaîne » / « and the ribosome's own RNA joins the chain onto it ». Ce segment est déjà enregistré : à garder pour une révision du texte.

**M2. Science, origami : « Le peptide C s'en va » / « drifts away ».** D'après SCIENCE.md § étape 8, point 6, le peptide C reste soluble dans le granule et il est co-sécrété. Proposition : « Le peptide C se détache » / « The C-peptide breaks free ». La chute « deux coupes » ne compte pas le travail de la CPE, alors que l'image l'étiquette à 36,5–38 s (FR). Ajouter aux simplifications de la description : « les acides aminés basiques retirés ensuite par la carboxypeptidase E ne sont pas comptés ».

**M3. Origami : étiquettes de ponts en retard sur la voix.** « puis un deuxième » est dit vers 17,5–18,7 s (FR), mais « Cys B7 | Cys A7 » n'apparaît qu'à 19,0 s. « Un troisième pont se forme » est dit à 19,4–21,3 s, mais « Pont S–S A6–A11 » n'apparaît qu'à 23,5 s. Images : `S/sheet-short-origami-fr-02.jpg` (rangée 3, col. 3 ; rangée 4, col. 6). Correction : avancer ces étiquettes d'≈ 1,5 s, ou geler la voix jusqu'à l'apparition du pont.

**M4. Étiquettes 3D trop petites pour un téléphone.** De 18 à 26 px de haut : `S/crop-rib-fr-9.jpg` (« Codon GCC : appariement incomplet » reste lisible, « eEF1A·GTP » et « ARNt-Lys · 3′-UUC-5′ » non) ; `S/short-origami-fr/f087.jpg`. Correction : en format étroit, corps minimal de 34 px, ou masquer les étiquettes secondaires dans les Shorts.

**M5. Ribosome : « Pas encore de l'insuline » posé sur le translocon.** FR 43,5–45,5 s, EN 37–38 s. Images : `S/short-ribosome-fr/f088.jpg` (bandeau en cours d'apparition, semi-transparent sur Sec61) et `S/crop-rib-fr-44.5.jpg`. Correction : placer le bandeau dans la bande vide au-dessus des sous-titres (y ≈ 1 150 px).

**M6. Accroche redondante (ribosome) et ordre de lecture (noyau).** Ribosome : le bandeau « Des mots de 3 lettres » et le sous-titre « Cette machine lit des mots de trois lettres » disent la même chose. Noyau : le bandeau « Le gène, lui, reste », placé au-dessus, se lit avant « Ceci sort du noyau ». Le spectateur lit donc la réponse avant la question. Correction pour noyau : afficher le bandeau 1,5 s après le début, sur « Le gène de l'insuline, lui, n'en sort jamais ». Le bandeau d'accroche recouvre aussi le bas du sujet dans les trois Shorts (`S/short-ribosome-fr/f001.jpg`, `S/short-origami-fr/f002.jpg`, `S/short-noyau-fr/f002.jpg`) : le remonter de ≈ 100 px dans origami, ou réduire le sujet.

**M7. Découpage des cartons de sous-titres.** EN origami : « up through their sulfur atoms: a first bridge » / « forms right here… » coupe le groupe nominal. FR noyau : le carton « l'ARN messager, erre jusqu'à un pore du noyau. » a l'air d'une faute de virgule quand on le lit seul. Dans le `.srt` FR origami, la coupure tombe au milieu de « deux | à deux » (cartons 4 et 5), alors que les sous-titres incrustés sont bien coupés. Ne pas téléverser ces `.srt` comme sous-titres YouTube sans les redécouper : ils doubleraient le texte incrusté si le spectateur active les sous-titres.

**M8. Typographie française.** Les sous-titres incrustés et les `.srt` FR utilisent l'apostrophe droite (« l'ARN »), alors que les étiquettes 3D utilisent l'apostrophe courbe (« l’ARNm », `S/short-ribosome-fr/f093.jpg`). Espaces insécables : présentes dans `short-origami-fr.srt`, absentes de ribosome et noyau. Harmoniser : apostrophe ’ et espace fine insécable avant « : ? ! ».

**M9. Marge droite.** Le carton de sous-titres le plus large (EN ribosome, « and the ribosome's own RNA », `S/crop-rib-en-16.jpg`) va jusqu'à x = 960, dans la bande des 12 % à droite, où se trouvent les boutons de YouTube. Correction : largeur maximale de 800 px centrée.

**M10. Noyau : la mRNP sort en partie du cadre pendant « erre jusqu'à un pore ».** FR ≈ 33–34 s, EN ≈ 31,5–32 s. Images : `S/sheet-short-noyau-fr-03.jpg` (rangée 4, col. 3–4) ; `S/sheet-short-noyau-en-03.jpg` (rangée 2, col. 4–5). Correction : dézoomer légèrement ce plan.

**M11. Descriptions.** `{{VIDEO_LONGUE}}` est encore à remplacer (prévu dans `youtube.md`). « docs/SCIENCE.md » n'est pas un lien cliquable pour un spectateur : mettre l'URL complète (`https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md`), comme dans la description de la vidéo longue. La mention « réalisé avec Claude (Anthropic) » / « made with Claude (Anthropic) » est présente dans les six descriptions. Pour les couvertures, harmoniser le style : seul « ribosome » est en jaune.

---

## 3. Ce que j'ai vérifié, Short par Short

- **Durées** (toutes < 60 s) : ribosome 46,3 / 38,6 s ; origami 52,6 / 42,6 s ; noyau 47,0 / 40,2 s.
- **Niveaux** : −14,0 à −14,1 LUFS intégrés, LRA de 2,1 à 6,4 LU. Crête vraie de −1,4 à −1,5 dBTP selon `qc.md` (non remesurée).
- **Fin de fichier** : la voix n'est jamais coupée. Elle décroît naturellement (−24 → −42 dB) et la fin du fichier laisse 0,2 à 0,6 s de silence. Origami EN est le plus juste : voix jusqu'à ≈ 42,4 s pour un fichier de 42,63 s.
- **Sous-titres incrustés** : grands (≈ 70 px de hauteur de capitale), blanc sur cartouche sombre, bon contraste, entre 63 et 72 % de la hauteur (hors de la zone basse), pas de faute relevée. Ils apparaissent en même temps que la voix d'après les `.srt` (écart parole/sous-titre ≤ 80 ms selon `qc.md`).
- **Science** :
  - ribosome : 5′ GCC AUG GCC 3′ au départ ; codons Trp-Met-Arg ensuite ; ARNt-Ala à anticodon 3′-CGI-5′ ; dernier codon AAC (Asn) puis stop UAG ; eRF1 ; 110 acides aminés ; 5,6/s avec la réserve « cellules de souris » ;
  - origami : ordre B19–A20, puis B7–A7, puis A6–A11 ; PC1/3 aux deux jonctions, comme pour le cas humain de SCIENCE.md ; coupure « après Arg32 (proinsuline) » avec sa numérotation ;
  - noyau : brin codant 5′ AGCCCTCCAGG 3′ et brin matrice complémentaire ; ARN naissant 5′ AGCCCUC 3′, sans T ; « brin matrice · lu 3′ → 5′ » ; 2 exons étiquetés ; coiffe en tête ; 180 ms avec sa réserve ;
  - aucune des 18 erreurs de la section 7.2 n'est présente.
- **Boucle** : origami et noyau bouclent très bien (dernière phrase → première phrase). Ribosome boucle correctement : la tension « pas encore de l'insuline » relance sur le ribosome.

## 4. Ce que je n'ai pas pu vérifier

- **Le son lui-même** : timbre et naturel des voix (Voxtral FR, Kokoro EN), prononciation de « P D I », « pré-pro-insuline », « cinq virgule six », « C peptide », souffle ou artefacts TTS. Absence de musique : déduite du silence numérique entre les phrases.
- **L'interface réelle de YouTube** sur un téléphone : j'ai utilisé des zones sûres théoriques (14 / 20 / 12 %). La position exacte du titre, de la description et des boutons varie selon l'appareil et la version de l'application.
- **La lisibilité réelle sur un écran** : estimée à partir de la taille en pixels, sans essai sur un appareil.
- Si YouTube accepte une couverture téléversée pour ces Shorts ou impose une image tirée de la vidéo (les images de couverture ne sont pas dans la vidéo telles quelles, avec leur texte).
- Le comportement de la boucle dans le lecteur, la vidéo longue liée et le commentaire épinglé, qui ne sont pas encore publiés.
- La synchronisation fine voix/image au-delà des `.srt` : j'ai supposé que la voix suit les sous-titres, ce que `qc.md` mesure à ≤ 80 ms.
