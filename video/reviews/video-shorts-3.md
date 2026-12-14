# Revue indépendante n° 3 des six Shorts (ribosome, origami, noyau × FR/EN)

Date : 14 décembre 2026. Réviseur : sous-agent, sans accès aux revues précédentes ni à `video/NOTES.md`.

**Matériel examiné** : `video/out/final/short-{ribosome,origami,noyau}-{fr,en}.mp4` (1080 × 1920, 30 i/s, AAC 48 kHz), leurs `.srt` et `.description.txt`, les couvertures `video/out/final/thumbs/short-*-{fr,en}.jpg` et `-160.png`, `video/shorts.json`, `video/youtube.md` (§ 3 à 8), `docs/SCIENCE.md` (étapes 1 à 8, § 5 à 7).

**Méthode** : 2 images par seconde extraites de chaque Short (508 images), survolées en planches-contact, puis vues en pleine taille ou en demi-taille pour les 3 premières secondes, chaque changement de plan, la chute et la dernière seconde. Coupes de plan détectées avec `select=gt(scene,…)` et plans figés avec `freezedetect`. Pour l'audio : EBU R128 (`ebur128`), `silencedetect`, et un profil RMS par fenêtres de 25 à 50 ms, confronté aux horodatages des `.srt`.

**Je n'entends pas le son.** Tout ce qui touche à la voix (prononciation, intonation, fidélité mot à mot au sous-titre) est déduit des mesures et du `.srt`. Je ne l'ai pas écouté.

Repère des images : `<short>/fNNN.jpg` correspond à *t* = (NNN − 1) × 0,5 s. Toutes les images citées sont dans `/private/tmp/claude-501/s/300009418019/scratchpad/rev-shorts-3/`.

---

## 1. Notes

| Critère (sur 10) | Ribo FR | Ribo EN | Origami FR | Origami EN | Noyau FR | Noyau EN |
|---|---|---|---|---|---|---|
| 1. Accroche (2 premières s) | 7 | 7 | 8 | 8 | 6 | 6 |
| 2. Une idée, chute, boucle | 8 | 8 | 9 | 9 | 9 | 9 |
| 3. Rythme | 8 | 9 | 6 | 8 | 7 | 8 |
| 4. Cadrage vertical, zones sûres | 7 | 7 | 7 | 7 | 7 | 7 |
| 5. Sous-titres incrustés | 8 | 8 | 8 | 8 | 8 | 7 |
| 6. Lisibilité des autres textes | 7 | 7 | 7 | 7 | 8 | 8 |
| 7. Synchronisation voix/image | 9 | 9 | 8 | 8 | 8 | 8 |
| 8. Exactitude scientifique | 9 | 9 | 8 | 8 | 9 | 9 |
| 9. Son mesurable, durée | 9 | 9 | 9 | 9 | 9 | 9 |
| 10. Couverture, titre, description | 8 | 8 | 9 | 9 | 7 | 7 |
| **Total / 100** | **80** | **81** | **79** | **81** | **78** | **78** |
| Durée | 43,3 s | 37,3 s | 51,5 s | 40,9 s | 43,6 s | 36,8 s |

**Seuil (80/100 et aucun constat bloquant)** : je n'ai relevé **aucun constat bloquant**.
- **Publiables en l'état** : ribosome FR (80, tout juste), ribosome EN (81), origami EN (81).
- **Sous le seuil** : origami FR (79 : trop long et lent pour une seule idée), noyau FR et EN (78 : accroche faible, couverture ambiguë). Les corrections I-1 à I-6 ci-dessous suffisent à les faire passer.

### Mesures audio (les six fichiers)

| Short | Intensité intégrée | Crête vraie | LRA | Plus long blanc (< −45 dB) | Début de la voix | Fin de la voix → fin du fichier |
|---|---|---|---|---|---|---|
| ribosome FR | −14,0 LUFS | −1,5 dBTP | 4,1 LU | 0,75 s (19,60–20,35) | 0,10 s | 42,90 → 43,31 s |
| ribosome EN | −14,0 | −1,5 | 1,7 | 0,60 s | 0,15 s | 36,90 → 37,25 s |
| origami FR | −14,1 | −1,5 | 3,0 | 0,75 s (5,00–5,75) | 0,15 s | 51,15 → 51,50 s |
| origami EN | −14,0 | −1,4 | 1,7 | 0,60 s | 0,15 s | 40,55 → 40,83 s |
| noyau FR | −14,0 | −1,5 | 5,6 | 0,65 s (21,15–21,80) | 0,10 s | 42,95 → 43,61 s |
| noyau EN | −14,0 | −1,5 | 2,2 | 0,60 s | 0,15 s | 36,25 → 36,80 s |

Aucun blanc ne dépasse 1 s, et aucune voix n'est coupée en fin de fichier : l'énergie décroît sur 3 à 5 fenêtres avant le silence numérique, ce qui ressemble à une fin de mot naturelle. Les six fichiers font moins de 60 s. Les débuts de sous-titres tombent à ±0,07 s de la reprise de la voix après chaque pause (script `sync.py`), donc la synchronisation des sous-titres sur la voix est bonne partout. Il n'y a ni musique ni ambiance : entre les phrases, le signal est un silence numérique strict (−120 dB).

---

## 2. Constats

### Bloquants

Aucun.

### Importants

**I-1. Origami FR : 51,5 s pour une seule idée, avec une fin presque immobile.** (critère 3, et 7 pour la chute)
- Fichier : `short-origami-fr.mp4`, 43,1–51,5 s.
- Images : `origami-fr/f087.jpg` à `f103.jpg` ; triptyque `o-fr-c.jpg` (panneaux 2 et 3).
- Constat : la même insuline en gros plan reste à l'écran pendant 8,4 s. La caméra tourne lentement et seules les étiquettes changent (« Insuline : chaînes A + B », puis « Chaîne B · 30 aa », puis « 3 ponts, 2 coupes »). La chute « Une chaîne, trois ponts, deux coupes » n'est pas illustrée : on ne voit ni la chaîne unique, ni les trois ponts comptés, ni les deux sites de coupe. La version EN a la même faiblesse, plus courte (32,9–40,8 s, `origami-en/f066.jpg` à `f082.jpg`). La version FR fait 10,6 s de plus que l'EN, à cause du débit de la voix et de pauses de 0,5 à 0,75 s (5,00–5,75 ; 18,30–18,85 ; 19,05–19,60 ; 43,35–43,95).
- Correction : (a) Sur « Une chaîne, trois ponts, deux coupes », monter un rappel de trois plans de 0,6 à 0,8 s chacun : l'anneau de proinsuline de 0 s, puis les trois ponts S–S allumés l'un après l'autre (repris de 15,7, 17 et 19 s), puis les deux coupes (33 et 38 s). (b) Ramener la version FR à environ 45 s : resserrer les pauses à 0,3 s au plus, et couper 2 à 3 s du plan « Reste l'insuline » (43,1–48,2 s).

**I-2. Origami (FR et EN) : le réticulum endoplasmique n'est jamais nommé.** (critère 8)
- Fichiers : `short-origami-fr.mp4` 4,8–9,7 s (« La voici : la proinsuline, dans une cellule du pancréas ») et `short-origami-en.mp4` 3,7–6,9 s.
- Images : `origami-fr/f010.jpg` à `f020.jpg`.
- Constat : le récit passe de « dans une cellule du pancréas » (repliement, ponts disulfure) à « Plus tard, dans un granule acide ». Le repliement et la formation des ponts ont lieu dans la lumière du RE (SCIENCE.md, étape 7). Rien n'est faux, mais l'erreur « insuline sans passage par le RE », qu'AGENTS.md classe parmi celles à ne jamais introduire, devient possible chez le spectateur. Les plans translucides en diagonale du décor ne sont pas étiquetés.
- Correction : sans regénérer la voix, ajouter de 4 à 9 s une étiquette `onScreen` « Réticulum endoplasmique » / « Endoplasmic reticulum » sur les membranes du décor. À la prochaine génération de la voix, dire « dans le réticulum endoplasmique d'une cellule du pancréas ». Dans les simplifications de la description, ajouter « Golgi non montré ».

**I-3. Noyau (FR et EN) : accroche faible.** (critère 1)
- Fichiers : `short-noyau-fr.mp4` et `short-noyau-en.mp4`, 0–2 s.
- Images : `noyau-fr/f001.jpg` à `f004.jpg` ; triptyque `n-fr-a.jpg` (panneaux 1 et 2) ; `noyau-en/f001.jpg`.
- Constat : (a) Le sujet est petit. La mRNP mesure environ 120 × 330 px dans un cadre de 1080 × 1920, beige pâle sur un bleu nuit, entre des pores blancs qui attirent davantage l'œil. (b) Deux textes se disputent les deux premières secondes : l'accroche incrustée « Le gène, lui, reste » et le sous-titre « Ceci sort du noyau. » (EN « The gene stays inside » et « This is leaving the nucleus. »). Le spectateur doit lire deux phrases de sens opposés, et rien ne désigne « ceci ». (c) Le badge passe de « Ralenti : ×50 » à « ×100 » à 1,5 s, en plein plan.
- Correction : cadrer plus serré sur la mRNP et le canal central, pour que la mRNP occupe au moins 25 % de la largeur. Ajouter dès la première image une flèche ou un anneau sur la mRNP avec « ARN messager ». Garder un seul texte pendant les deux premières secondes, par exemple l'accroche seule, le sous-titre n'apparaissant qu'à 1,8 s. Sinon, fondre les deux dans l'accroche : « Ceci sort. Le gène, lui, reste. »

**I-4. Couverture du noyau (FR et EN) : le texte et l'image se contredisent.** (critère 10)
- Fichiers : `thumbs/short-noyau-fr.jpg`, `thumbs/short-noyau-en.jpg` et leurs `-160.png` ; vue côte à côte : `covers160.png`.
- Constat : le texte dit « LE GÈNE, LUI, RESTE » / « THE GENE STAYS INSIDE ». La seule chose visible est la mRNP, un mince filament beige au centre, sans étiquette. Sur un téléphone, on lit « le gène » posé sur l'objet qui sort : le spectateur risque de prendre l'ARNm pour le gène, ce qui inverse le message. À 160 px, l'objet n'est qu'un trait.
- Correction : recadrer sur la mRNP pour qu'elle occupe au moins 40 % de la hauteur. Changer le texte pour nommer ce qu'on voit (« CE N'EST PAS LE GÈNE », « SA COPIE SORT » ; EN « NOT THE GENE: ITS COPY »), ou ajouter une petite étiquette « ARNm » sur l'objet.

**I-5. Origami (FR et EN) : la boucle du peptide C sort par le haut du cadre pendant environ 8 s.** (critère 4)
- Fichiers : `short-origami-fr.mp4` 17,5–26,5 s ; `short-origami-en.mp4` 14,5–20 s.
- Images : `origami-fr/f036.jpg` à `f053.jpg` ; `o-fr-b.jpg` (panneau 1).
- Constat : les deux brins lilas du peptide C traversent la zone haute (0 à 14 %) et sortent du cadre. Le sujet n'est pas entier. Pendant « Mais une partie de ce fil ne restera pas », on ne voit pas de quelle partie il s'agit : la boucle n'apparaît entière qu'à 26,6 s. Même défaut à la fin : le haut de la chaîne A passe sous le badge « Accéléré : maturation complète en ≈ 3 h » (`origami-fr/f093.jpg`, `f103.jpg`).
- Correction : reculer la caméra de 15 à 20 % sur 17,5–26,5 s, ou commencer le travelling qui révèle la boucle dès « Mais une partie de ce fil » (23,6 s). Sur l'insuline finale, descendre le sujet d'environ 120 px, ou réduire le badge à une ligne (« ≈ 3 h en réalité »).

**I-6. Ribosome (FR et EN) : la fin montre l'appareil du RE sans l'expliquer.** (critères 2 et 6)
- Fichiers : `short-ribosome-fr.mp4` 39,5–43,3 s ; `short-ribosome-en.mp4` 33,5–37,3 s.
- Images : `ribosome-fr/f080.jpg` à `f087.jpg` ; triptyque `r-fr-c.jpg` (panneaux 2 et 3) ; recadrage `crop-r-fr-84.jpg`.
- Constat : pendant la chute « Et ce n'est pas encore de l'insuline… », la caméra s'éloigne et quatre étiquettes jamais introduites apparaissent : « Translocon Sec61 », « Chaîne libérée », « 60S · reste sur le translocon », « 40S · part avec l'ARNm et l'ARNt ». Le ribosome a aussi changé d'orientation depuis 29 s. La chute perd de sa netteté, et la boucle vers le gros plan de 0 s fait un saut visuel. Par ailleurs, le passage d'un ribosome libre (codons 2 à 5) à un ribosome lié au RE (codon stop) n'est signalé ni à l'écran ni dans les simplifications de la description.
- Correction : sur les 3,5 dernières secondes, masquer les étiquettes Sec61, 60S et 40S et ne garder que « Pas encore de l'insuline ». Sinon, couper à 40,7 s sur le gros plan « Chaîne libérée ». Dans les simplifications de la description, ajouter : « l'élongation saute des codons 6 à 108 ; la fin de la traduction a lieu sur le RE (non expliqué ici) ».

### Mineurs

**M-1. Ribosome (FR et EN) : le badge change dans le premier quart de seconde.** Les images 0 à 7 (FR) et 0 à 6 (EN) affichent « Temps stylisé (durée réelle non chiffrée) », puis le badge passe à « Ralenti : ×140 » / « Slowed down: ×140 ». La première image, qui sert aussi de vignette par défaut et de point de reprise de la boucle, porte donc le mauvais badge. Images : `first-ribosome-fr.jpg`, `b-rib.jpg`. Correction : démarrer le rendu une image après le changement d'état, ou forcer l'état du badge à *t* = 0 dans le chapitre `elongation`.

**M-2. Ribosome : dans la planche « Chaîne », les lettres N et C prêtent à confusion.** Dans la planche du codon stop, la ligne « Chaîne N C N C » mêle les étiquettes d'extrémité (N…C) et les acides aminés Cys (C) et Asn (N) des codons 109 et 110. Images : `ribosome-fr/f060.jpg`, `r-fr-b.jpg` (panneau 2). Correction : écrire les extrémités « N-ter » / « C-ter » en gris, ou mettre les résidus en code à trois lettres (Cys, Asn).

**M-3. Ribosome : « × refusé » déborde sur le cadre blanc du site A.** Le mot « refusé » chevauche la bordure gauche du cadre du site A. Images : `ribosome-fr/f004.jpg`, `r-fr-a.jpg` (panneaux 1 et 2). Correction : placer « × refusé » sous le cadre, ou le décaler à droite.

**M-4. Ribosome : « Chaque mot, un codon, correspond à un ARN de transfert ».** La phrase est contredite 20 s plus tard par « Aucun ARN de transfert ne le lit » au codon stop. Le contraste est voulu, mais la phrase est fausse au pied de la lettre. Fichiers : FR 5,86–10,95 s, EN 5,38–8,68 s. Correction possible, sans nouvelle voix : sous-titre « Presque chaque mot… ». Sinon, accepter et le mentionner dans les simplifications.

**M-5. Coupures de sous-titres maladroites** (critère 5).
- Ribosome FR, repère 11 (22,78–25,45) : « Et ça recommence : environ » laisse « environ » seul en fin de carton (`ribosome-fr/f047.jpg`). Ribosome FR, repère 14 : « Aucun ARN de / transfert ne le lit : » coupe le terme.
- Noyau FR, repères 11 et 12 : « des passages, les introns, partent / en lasso ».
- Noyau EN, repère 8 : « gets edited: stretches » ; repère 11 : « Packed with proteins, / the copy, » ; repère 12 : « wanders until ».
- Correction : couper aux frontières de syntagme. Par exemple « Et ça recommence : » / « environ 5,6 acides aminés par seconde. », « Aucun ARN de transfert / ne le lit : », « Then the copy gets edited: » / « stretches called introns loop off as lariats, ».

**M-6. Noyau FR : le U n'est plus mis en évidence quand la voix en parle.** Le U du transcrit est encadré à 16 s, sur « Petite différence : ». Sur « l'ARN met un U là où l'ADN aurait un T » (16,8–20,9 s), le cadre est passé au nucléotide suivant (C). Images : `noyau-fr/f033.jpg` et `f036.jpg`, `n-fr-b.jpg` (panneaux 1 et 2). Même chose en EN, 12,3–16 s. Correction : garder le U et le T de la même colonne surlignés (même couleur) pendant toute la phrase.

**M-7. Noyau : plans pauvres en événements.** (a) Hélice d'ADN presque immobile de 5,5 à 9,1 s en FR (3,6 s, `noyau-fr/f012.jpg` à `f018.jpg`) et de 4,0 à 6,3 s en EN. (b) Après le départ du lasso, il ne reste qu'une ligne d'ARN diagonale, de 25,5 à 28,3 s en FR (`noyau-fr/f052.jpg` à `f057.jpg`) et de 19,5 à 22,9 s en EN (`noyau-en/f040.jpg` à `f046.jpg`). (c) Le passage par le pore est montré deux fois, à 0–5,5 s et à 34,9–39,6 s en FR : cela fait 4,7 s de plan répété. Correction : raccourcir l'hélice à 2 s, avec un zoom vers « +1 ». Sur « les exons se soudent », montrer la jonction qui se referme en gros plan (étiquette « Exon 1 | Exon 2 »). Pour le pore, garder le plan d'ouverture et ne reprendre à la fin que la sortie côté cytoplasme.

**M-8. Origami : étiquettes ambiguës.** « Chaîne B · 30 aa » est posée sur des billes vertes (chaîne A) dans le plan final (`origami-fr/f103.jpg`, `o-fr-c.jpg` panneau 3). La planche du 3e pont porte « Chaîne A » sur ses deux lignes (`origami-fr/f052.jpg`) : c'est exact pour un pont intrachaîne, mais déroutant. Correction : déplacer l'étiquette de la chaîne B sur les sphères orange. Pour le pont intrachaîne, écrire « Chaîne A (6–11) » sur une seule ligne, avec une accolade.

**M-9. Origami : la scène « Le peptide C se détache » est petite et sombre.** Fichiers : FR 40,4–43,1 s, EN 31,1–32,9 s. Images : `origami-fr/f082.jpg`, `f086.jpg`, `o-fr-c.jpg` (panneau 1). La molécule occupe environ 15 % de la largeur, avec un fort flou de profondeur. Correction : zoom numérique d'environ ×1,4 (déjà suggéré dans `shorts.json`) et exposition relevée d'un demi-diaphragme.

**M-10. Origami : objet gris non identifié dans l'accroche.** Une courte chaîne grise touche le bandeau « 2 chaînes, nées d'une seule » de 0 à 2,5 s, puis reste en bas à droite jusqu'à 30 s. Images : `origami-fr/f001.jpg`, `o-fr-a.jpg` (panneau 1). Correction : la sortir du cadre, ou l'estomper pendant l'accroche.

**M-11. Étiquettes dans la colonne de droite de l'interface.** Sur l'insuline finale de l'origami, « Chaîne A · 21 aa » atteint x ≈ 990 px à 58 % de la hauteur, là où se trouvent les boutons J'aime et Commentaires de YouTube (`origami-fr/f103.jpg`). Correction : rapprocher les étiquettes du centre (x ≤ 940 px). Les badges d'échelle en haut à droite (15–21 % de la hauteur) ne posent pas de problème.

**M-12. Noyau : l'extrémité 5′ est dessinée comme un long fil nu.** À l'entrée dans le pore, la coiffe est au bout d'un fil fin et droit d'environ 20 nm, qui précède la mRNP compacte (`noyau-fr/f075.jpg`, `n-fr-c.jpg` panneau 2). La section « Vigilance » de SCIENCE.md, étape 3, met en garde contre un « ARNm nu et étiré ». Le défaut est limité à l'extrémité, mais il est à vérifier. Le mot « coiffe » n'est pas non plus défini pour le public. Correction : raccourcir le segment nu, ou l'ajouter aux simplifications assumées.

**M-13. Origami : la description ne colle pas au badge.** La description annonce « durées accélérées (facteur affiché) », mais la phase de repliement porte « Temps stylisé (durée réelle non chiffrée) ». Correction : « durées stylisées (repliement) ou accélérées (facteur affiché, maturation) ».

**M-14. Audio : silence numérique strict entre les phrases.** Les blancs de 0,5 à 0,75 s tombent à −120 dB, sans ambiance. Sur un téléphone, cela peut sonner sec ou « coupé ». Correction : une ambiance discrète vers −45 LUFS, ou une nappe très basse. Facultatif.

**M-15. Couvertures : texte près des bords.** Le texte atteint x ≈ 1020 px sur `short-ribosome-fr.jpg` (« DES MOTS DE ») et sur `short-noyau-fr.jpg`. Certaines surfaces de YouTube recadrent les vignettes de Shorts. Correction : marge latérale d'au moins 6 % (65 px).

### Points positifs à garder

- **Rythme et précision du ribosome** : chaque phrase tombe sur son événement. Les deux refus sont étiquetés « appariement incomplet », l'acceptation de l'ARNt-Ala « 3′-CGI-5′ » tombe sur « Celui-là, si », la liaison est étiquetée « Liaison faite par de l'ARN », et le codon stop « UAG : aucun ARNt » arrive avec eRF1.
- **Exactitude vérifiée image par image contre SCIENCE.md** :
  - ribosome : contexte GCC|AUG|GCC, anticodons Lys 3′-UUC-5′, Gly 3′-CCG-5′ et Ala 3′-CGI-5′ ; codons 109–110 UGC AAC puis UAG ; ARNt-Asn 3′-UUG-5′ ; 5,6 aa/s avec la réserve « cellules de souris » ; 110 aa ;
  - origami : ponts B19–A20, puis B7–A7, puis A6–A11, sur les bonnes cystéines des planches de séquence ; coupes après Arg32 (YTPKT‖RR‖EAEDL) puis après Arg65 (EGSLQ‖KR‖GIVEQ) par PC1/3, puis CPE ; B 30 aa et A 21 aa ;
  - noyau : brin codant 5′-…CAGCCCTCCAGG…-3′ autour de +1 (A de NM_000207.3), brin matrice complémentaire et antiparallèle « lu 3′ → 5′ », ARN naissant AGCCCU avec U ; épissage avec splicéosome, point de branchement (A) et lasso ; NXF1–NXT1 ; passage coiffe en tête ; « ≈ 180 ms (ARNm de β-actine) ». Aucune des erreurs interdites par AGENTS.md n'apparaît.
- **Boucles** : celles de l'origami (« voilà l'insuline » → « L'insuline est faite de deux chaînes ») et du noyau (« c'est sa copie qui part » → « Ceci sort du noyau ») sont exemplaires.
- **Sous-titres** : grands (environ 52 px), blancs sur plaque sombre, 26 caractères par ligne au plus, entre 64 et 72 % de la hauteur, donc hors des zones de l'interface. Typographie française correcte (espaces insécables fines avant « : » et « ? », apostrophes typographiques), apostrophes typographiques en anglais. Aucune faute relevée.
- **Couvertures** : lisibles à 160 px. Celle de l'origami est la meilleure : boucle lilas, texte jaune sur trois lignes.
- **Descriptions** : complètes. On y trouve la mention « réalisé avec Claude (Anthropic) » / « made with Claude (Anthropic) », le repère `{{VIDEO_LONGUE}}`, les sources avec PMID, les simplifications, l'avertissement médical, la licence de la voix FR et « vidéo non monétisée ».

---

## 3. Ce que je n'ai pas pu vérifier

- **Le son lui-même** : prononciation (« P D I », « pré-pro-insuline », « cinq virgule six »), naturel et intonation des voix Voxtral (FR) et Kokoro (EN), concordance mot à mot entre la voix et le sous-titre, souffles, clics, sibilantes. Seules les mesures (niveau, crêtes, blancs, début et fin de la voix) et l'alignement des pauses sur les repères `.srt` ont été vérifiés.
- **Le rendu dans l'application YouTube** : position réelle des boutons et du titre selon l'appareil, recadrage éventuel des vignettes, possibilité de téléverser une couverture personnalisée pour un Short. Les zones sûres ont été appliquées avec les proportions du brief (14 % en haut, 20 % en bas, 12 % à droite).
- **Les facteurs de ralenti affichés** (×140, ×6 à ×11, ×11 à ×54, ×50 et ×100) : je n'ai pas mesuré la vitesse de l'animation pour les recalculer.
- **Les sources primaires** : la vérification scientifique s'est faite contre `docs/SCIENCE.md`, sans consulter les sources en ligne (consigne : rien sur le réseau).
- **Ce qui se passe entre deux images extraites** : l'échantillonnage à 2 i/s peut manquer un défaut de moins de 0,5 s. Seule la première demi-seconde a été vue image par image, pour les six Shorts.
- **La première image du ribosome comme vignette** : je n'ai pas pu vérifier si YouTube l'utilise par défaut (M-1).
