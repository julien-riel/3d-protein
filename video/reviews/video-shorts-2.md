# Revue indépendante des Shorts (2) : ribosome, origami, noyau (FR et EN)

Matériel revu : `video/out/final/short-{ribosome,origami,noyau}-{fr,en}.mp4` avec leurs `.srt` et `.description.txt`, les couvertures `video/out/final/thumbs/short-*-{fr,en}.jpg` et `-160.png`, `video/shorts.json`, `video/youtube.md` et `docs/SCIENCE.md`.

Méthode : j'ai extrait 2 images par seconde de chaque Short. Je les ai regardées en planches-contact annotées (horodatage et repères de zone sûre : 14 % en haut, 20 % en bas, 12 % à droite), puis en pleine taille pour les premières secondes, les changements de plan et la fin. J'ai extrait 4 images par seconde pour quatre passages litigieux. Pour l'audio, j'ai mesuré la sonie (loudnorm), l'enveloppe RMS par fenêtres de 100 ms, les silences et la fin de piste, puis je les ai croisés avec les `.srt`. **Je n'ai pas entendu le son.**

Fichiers de travail : `/private/tmp/claude-501/s/300009418019/scratchpad/rev-shorts-2/`. Les images y sont nommées `<short>-<langue>/fNNN.jpg`, avec t = (NNN − 1) × 0,5 s. On y trouve aussi les planches `sheet-*.jpg`, les zooms `zoom/*.jpg`, les couvertures `covers.jpg` et `covers160.png`, et les mesures `*.rms.txt`.

## Tableau des notes

Critères : 1 accroche · 2 une idée, chute et boucle · 3 rythme · 4 cadrage vertical · 5 sous-titres · 6 autres textes · 7 synchronisation voix/image · 8 exactitude · 9 son et durée · 10 couverture, titre et description.

| Short | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | **/100** | Seuil (80, aucun bloquant) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ribosome FR (43,3 s) | 7 | 8 | 8 | 8 | 8 | 6 | 6 | 9 | 8 | 8 | **76** | non |
| ribosome EN (37,3 s) | 7 | 8 | 8 | 8 | 6 | 6 | 6 | 9 | 8 | 8 | **74** | non |
| origami FR (51,5 s) | 7 | 8 | 6 | 5 | 8 | 6 | 6 | 8 | 8 | 6 | **68** | non |
| origami EN (40,9 s) | 7 | 8 | 6 | 5 | 5 | 6 | 5 | 8 | 8 | 6 | **64** | non |
| noyau FR (43,6 s) | 6 | 7 | 8 | 6 | 7 | 7 | 7 | 9 | 8 | 7 | **72** | non |
| noyau EN (36,8 s) | 6 | 7 | 8 | 6 | 6 | 7 | 7 | 9 | 8 | 7 | **71** | non |

Aucun constat bloquant, mais aucun Short n'atteint 80. L'écart vient surtout de trois défauts corrigeables : la synchronisation de moments clés (rejet de l'ARNt, premier pont, détachement du peptide C), le cadrage (origami, ouverture du noyau) et le découpage des sous-titres anglais.

Mesures audio, identiques pour les six Shorts : sonie intégrée de −14,0 à −14,1 LUFS, crête vraie de −1,45 à −1,49 dBTP. La voix commence à 0,1 s et finit 0,3 à 0,7 s avant la fin du fichier, en décroissance naturelle, sans coupe. Aucun blanc ≥ 1 s : la plus longue pause entre deux mots dure 0,7 s. La piste ne contient que la voix (silence numérique entre les phrases), sans fond musical ni ambiance. Durées de 36,8 à 51,5 s, donc toutes sous 60 s et dans la cible de 35 à 55 s.

## Constats

### Bloquant

Aucun.

### Important

**I1. Ribosome FR et EN : « refusé » tombe sur un site A vide, puis sur l'arrivée du bon ARNt.**
- `short-ribosome-fr.mp4` : l'ARNt-Gly quitte le site A vers 10,25 s. Le site est vide de 10,5 à 11,75 s, puis l'ARNt-Ala arrive à 12,0 s avec l'étiquette « Site A · ARNt-Ala ».
- La réplique « Celui-ci ne colle pas : refusé » est dite de 10,9 à 12,2 s (pause de la voix, cue de 10,95 à 13,58 s). « Celui-ci » ne désigne donc rien, et « refusé » se superpose au bon ARNt.
- Images : `zoom/ribfr-8.5-13.5.jpg` (4 images/s), `ribosome-fr/f023.jpg` (11,0 s), `ribosome-fr/f025.jpg` (12,0 s).
- EN, même défaut : « This one doesn't fit: rejected » est dit de 8,7 à 10,5 s. L'ARNt-Gly est parti à 8,25 s et l'ARNt-Ala arrive à 10,0 s (`zoom/riben-6-11.jpg`).
- Correction : figer ou ralentir le plan pendant que l'ARNt-Gly est encore dans le site A, avec l'étiquette « appariement incomplet » (environ 228,5 à 229,5 s de la piste source), jusqu'à la fin de « refusé ». Laisser l'ARNt-Ala entrer seulement sur « Celui-là, si » / « That one does ». Il faut environ +1,5 s en FR et +0,8 s en EN avant la coupe vers 232,2 s.

**I2. Origami FR et EN : le peptide C, sujet de la phrase clé, sort du cadre et passe sous la zone haute.**
- De 26,5 à 30,2 s en FR (« cette longue boucle, au milieu, le peptide C ») et de 20,5 à 23,4 s en EN, la boucle lilas sort par le haut et par la droite. Son sommet occupe les 0 à 10 % du haut, sous l'interface de YouTube. La légende « Temps stylisé… » recouvre la boucle, et quatre cartouches s'entassent dans le tiers supérieur.
- Images : `origami-fr/f058.jpg` (28,5 s), `sheet-origami-fr-03.jpg`, `sheet-origami-en-03.jpg`.
- De 7 à 15 s, pendant le repliement, le peptide C reste coupé par le bord haut (`sheet-origami-fr-01.jpg`, `-02.jpg`).
- Correction : dézoomer d'environ 25 % et descendre la caméra pour que la boucle entière tienne entre 15 et 60 % de la hauteur. Pendant ce segment, retirer la légende d'échelle ou la déplacer à gauche, et ne garder qu'un cartouche (« Peptide C · boucle souple »). L'incrustation « Le peptide C partira » peut remplacer le cartouche « Proinsuline repliée ».

**I3. Origami FR et EN : on ne voit pas le peptide C se détacher, et le plan qui suit est confus.**
- FR : à 40,25 s, on coupe d'un gros plan (« Coupure après Arg65 ») vers un plan large de granule où l'insuline est noyée dans un amas (hexamère avec zinc, chaînes voisines en brun). Le spectateur ne voit aucun mouvement de départ. Le cartouche « Peptide C (soluble) » n'apparaît qu'à 41,75 s.
- De 40,5 à 48 s (FR) et de 31 à 37,5 s (EN), le plan est presque statique pendant 6,5 à 7,5 s, ce qui dépasse la limite de 4 s. « Reste l'insuline : deux chaînes » s'entend sur une boule de dizaines de chaînes, et l'étiquette « Insuline » pointe un seul protomère, non isolé.
- Images : `zoom/orifr-39.5-43.5.jpg`, `origami-fr/f089.jpg` (44,0 s), `origami-en/f063.jpg` (31,0 s).
- Correction : rester en gros plan sur la molécule coupée et montrer la boucle qui s'éloigne, avec le cartouche dès « se détache » / « breaks free ». Ensuite, couper directement sur l'insuline isolée du plan final (« Chaîne B · 30 aa | Chaîne A · 21 aa »), qui sert déjà de chute. On gagne 4 à 6 s, et l'origami FR passerait d'environ 51 à 46 s. À défaut, estomper les chaînes voisines à moins de 20 % d'opacité.

**I4. Origami FR et EN : le « premier pont » est annoncé après sa disparition de l'écran. En EN, « right here » ne désigne rien.**
- L'étiquette « Pont S–S B19–A20 » / « S–S bond B19–A20 » est visible de 13,0 à 15,0 s en FR et de 10,0 à 11,5 s en EN.
- La voix dit « un premier pont… » de 16,1 à 17,0 s en FR, et « forms right here… » de 12,3 à 13,4 s en EN. À ce moment, l'étiquette a disparu et la molécule tourne.
- Images : `zoom/orien-10.5-14.5.jpg`, `origami-fr/f033.jpg` (16,0 s).
- Correction : maintenir l'étiquette du pont B19–A20 jusqu'à la fin de « un premier pont » / « a first bridge forms right here », par un gel de 1,5 à 2 s sur la source vers 395 s. Autre solution : supprimer « right here » du texte anglais.

**I5. Noyau FR et EN : dans l'accroche, l'objet désigné par « Ceci » / « This » est caché.**
- De 0 à 2 s, la mRNP (le « ceci ») est sous le bandeau « Le gène, lui, reste », sous le sous-titre et dans les 20 % du bas. Seules la coiffe et un fil restent visibles au-dessus du texte.
- Rien n'indique quel côté est le noyau : l'étiquette « Noyau » n'apparaît qu'à 38,5 s. Sans le son, « Le gène, lui, reste » est énigmatique, puisqu'aucun gène n'est à l'écran.
- Le même défaut revient de 35 à 37 s (FR) et de 29 à 31 s (EN). Entre 3 et 5 s, puis vers 31,5 s, la mRNP sort par le haut du cadre.
- Images : `noyau-fr/f001.jpg`, `noyau-en/f001.jpg`, `noyau-fr/f071.jpg` (35,0 s).
- Correction : monter la caméra d'environ 20 % de la hauteur pour placer la mRNP entre 25 et 60 % et le pore vers 15 à 25 %. Ajouter deux repères fixes, « Noyau ↓ » et « Cytoplasme ↑ » (clés i18n), dès la première image. On peut aussi faire suivre la mRNP par la caméra pendant qu'elle traverse.

**I6. Sous-titres anglais : découpage qui coupe les groupes de mots.**
- `short-origami-en.srt` :
  - « An enzyme, PDI, helps / its cysteines pair » puis « up through their sulfur / atoms: a first bridge » puis « forms right here… » (cues 4 à 6) ;
  - « But one part of this / strand won't stay: that » puis « long, floppy loop… » (cues 9 et 10).
- `short-ribosome-en.srt` : « It delivers its amino / acid, and the » (cue 6, image `ribosome-en/f025.jpg`, 12,0 s).
- `short-noyau-en.srt` : « Then the copy gets / edited: stretches » puis « called introns loop… » (cues 8 et 9, `noyau-en/f033.jpg`), et « …the copy, the messenger » puis « RNA, wanders… » (cues 11 et 12, `noyau-en/f047.jpg`).
- Correction : couper aux frontières de syntagmes et de pauses. Exemples :
  - « An enzyme, PDI, / helps its cysteines pair up » | « through their sulfur atoms: » | « a first bridge forms right here… » ;
  - « But one part of this strand / won't stay: » | « that long, floppy loop / in the middle, the C-peptide. » ;
  - « It delivers its amino acid, » | « and the ribosome's own RNA / joins the chain onto it. ».
- En FR, l'effet est moindre mais existe : « la copie, l'ARN / messager, erre » et « des passages, les introns, partent » | « en lasso… » (`short-noyau-fr.srt`, cues 11, 12 et 14). Regrouper « l'ARN messager » sur une ligne.

**I7. Couverture origami FR et EN : sujet petit et coupé, image différente de la fiche.**
- `thumbs/short-origami-{fr,en}.jpg` : la proinsuline occupe environ 25 % du cadre, coupée par le bord haut, avec la boucle du peptide C hors champ. La moitié basse est vide (fond vert et structure grise).
- `youtube.md` (§ 5) annonce pourtant « la boucle en haut, le cœur replié en bas ». En aperçu de 160 px (`covers160.png`), on lit un texte sur fond vide.
- La couverture FR écrit « 2 CHAÎNES NÉES D'UNE SEULE » sans virgule, alors que l'incrustation porte « 2 chaînes, nées d'une seule ».
- Correction : reprendre le cadrage du constat I2 (boucle entière en haut, cœur replié en bas, sujet sur environ 60 % de la hauteur), placer le texte sur le fond vide et rétablir la virgule.

### Mineur

**M1. Légende « Temps stylisé : durée réelle non chiffrée / ici ».**
- Le mot « ici » reste seul sur la seconde ligne. On le voit dans ribosome FR (0,0 s, puis de 29 à 43 s : `ribosome-fr/f001.jpg`, `f059.jpg`) et dans origami FR (de 0 à 30 s : `origami-fr/f001.jpg`).
- Dans ribosome FR, la légende change dès 0,5 s (« Ralenti : ×140 ») : elle saute dans l'image d'accroche.
- Correction : élargir le cartouche, ou écrire « Temps stylisé (durée réelle non chiffrée) ». Afficher « Ralenti : ×140 » dès la première image.

**M2. Bandeau de séquence du ribosome : texte qui déborde.**
- « non apparié » (FR) et « unpaired » (EN) débordent du cadre du site A et chevauchent le « C » de fin de chaîne (de 1,5 à 10,5 s).
- Images : `ribosome-fr/f004.jpg`, `ribosome-en/f007.jpg`.
- Correction : remplacer par « ✕ », ou réduire le corps de ce mot et l'aligner sous le site A.

**M3. Ribosome EN : étiquette 3D avec l'ordre des mots français.**
- « Codon GCC: incomplete pairing » apparaît de 2,5 à 9 s (`ribosome-en/f007.jpg`), alors que l'étiquette voisine dit bien « GCC codon ».
- Correction : « GCC codon: incomplete pairing » (clé i18n EN).

**M4. Origami EN : trois termes pour la même liaison.**
- La voix et la chute disent « bridge », les étiquettes « S–S bond B19–A20 » et « 3 disulfide bonds » (`sheet-origami-en-02.jpg`, `-03.jpg`). La note de `shorts.json` prévoyait « bridge » partout, y compris à l'écran.
- En FR, « ponts de soufre » (voix) et « 3 ponts disulfure » (étiquette) cohabitent : c'est acceptable, car le glossaire de SCIENCE.md dit « pont disulfure ».
- Correction : en EN, « S–S bridge » et « 3 disulfide bridges ».

**M5. Textes trop petits pour un téléphone.**
- Les bandeaux de séquence (ribosome, origami, noyau) ont des lettres d'environ 20 à 22 px de haut sur 1 080 px, soit environ 7 à 8 pt à l'écran. C'est illisible sans arrêt sur image : `origami-fr/f029.jpg`, `noyau-fr/f035.jpg`.
- Les légendes d'échelle et de durée, de 28 à 32 px, sont justes.
- Correction : en format vertical, agrandir les bandeaux de 30 à 40 %, ou n'en garder qu'une ligne utile (codon et anticodon, ou chaîne B et chaîne A).

**M6. Cartouches qui touchent la colonne de droite de YouTube.**
- « Codon stop UAG : aucun ARNt », « eRF1 (facteur de terminaison) » et « Cys A20 » vont jusqu'à x ≈ 960 à 1 010 px, vers 41 à 52 % de la hauteur. C'est le début de la colonne des boutons.
- Images : `ribosome-fr/f059.jpg`, `ribosome-fr/f071.jpg`, `origami-fr/f029.jpg`.
- Correction : limiter les étiquettes à x ≤ 950 px en format vertical.

**M7. Synchronisation de « un U » dans noyau FR et EN.**
- Le U est ajouté face à un A vers 15,5 à 16,0 s en FR (pendant « Petite différence : ») et vers 11,5 s en EN. Le mot « U » est dit environ 1,5 à 2 s plus tard, quand la polymérase ajoute déjà un C.
- Images : `sheet-noyau-fr-02.jpg`, `noyau-fr/f035.jpg`.
- Correction : décaler le segment source de s3-3 d'environ +1,5 s, ou geler l'ajout du U jusqu'à « U ».

**M8. Origami : la chute dit « deux coupes », alors que la CPE apparaît à l'écran.**
- Le cartouche « Carboxypeptidase E (CPE) » s'affiche de 35,5 à 36,5 s (FR) et de 27 à 27,5 s (EN) sans être commenté. Cela reste exact : la description précise que « deux coupes » compte les coupures de PC1/3.
- Correction : sans changer la voix, retirer ce cartouche du Short pour garder une seule idée. Sinon, le laisser, car la simplification est déclarée.

**M9. Noyau : nuance de l'accroche « ne sort jamais ».**
- En mitose, l'enveloppe nucléaire se désassemble. Les cellules β se divisent peu, et l'affirmation vaut pour la cellule qui fabrique l'insuline.
- Correction : ajouter « en dehors de la division cellulaire » aux simplifications assumées de la description. Ne pas toucher à la voix.

**M10. Pas de fond sonore.**
- Entre les phrases, le silence est numérique (−∞). Je ne peux pas juger l'effet, mais un Short sans aucun son entre les phrases peut paraître creux. La vidéo longue a une piste « bed » (`insuline-fr-bed.mp4`) ; les Shorts n'en ont pas.
- Correction : ajouter un fond sonore discret (environ −30 LUFS sous la voix), s'il existe déjà pour la vidéo longue.

**M11. Ribosome FR : diction hachée sur « Puis tout avance de trois lettres ».**
- L'enveloppe montre « Puis », puis 0,7 s de silence, « tout », 0,4 s, puis « avance de trois lettres » (de 19,3 à 22,3 s).
- Correction : réécouter ce passage, et régénérer la phrase si la pause s'entend comme une hésitation.

**M12. Typographie des sous-titres anglais.**
- Apostrophes droites (« It's », « doesn't », « isn't »), alors que les sous-titres FR ont des apostrophes courbes.
- Correction : remplacer par « ’ » pour harmoniser.

**M13. Couverture noyau : la flèche annoncée manque.**
- `youtube.md` (§ 7 et 8) annonce une flèche vers le bas, côté noyau. Elle est absente de `thumbs/short-noyau-{fr,en}.jpg`, et la mRNP est coupée par le bas.
- Correction : ajouter la flèche ou corriger la fiche. Remonter le sujet de 10 %.

**M14. Plan peu animé dans noyau.**
- De 5,5 à 9,0 s en FR (de 4,0 à 6,3 s en EN), l'hélice « Gène INS » reste fine et presque immobile pendant 3,5 s, et l'étiquette « +1 » est minuscule. La note de `shorts.json` conseillait un zoom ×1,3, qui ne semble pas appliqué (`noyau-fr/f013.jpg`).
- Correction : appliquer le zoom ×1,3 et un léger travelling.

### Points vérifiés et conformes

- **Exactitude**, vérifiée contre SCIENCE.md :
  - codon GCC et ARNt-Ala 3′-CGI-5′ (inosine), ARNt-Lys 3′-UUC-5′ et ARNt-Gly 3′-CCG-5′ correctement non appariés ;
  - stop UAG, ARNt-Asn 3′-UUG-5′ sur AAC, eRF1 « une protéine », 110 aa, ≈ 5,6 aa/s avec la réserve « cellules de souris » à l'écran ;
  - ribosome posé sur Sec61 à la terminaison ;
  - séquences B15–B23, A16–A21, B4–B9 et A3–A11 exactes, ponts B19–A20, B7–A7 et A6–A11 ;
  - PC1/3 aux deux jonctions (Arg32, Arg65) conforme au choix « humain » de SCIENCE.md, chaînes B de 30 aa et A de 21 aa, peptide C « soluble » ;
  - séquence de départ de l'ARNm AGCCCUCC…, U face à A, brin matrice lu 3′→5′, lasso, coiffe en tête, ≈ 180 ms avec sa source ;
  - aucune erreur de la liste rouge (ADN qui sort, T dans l'ARN, brins confondus, ARNt sur le stop, etc.).
- **Sous-titres** : bonne taille (environ 48 px de capitale), bon contraste, deux lignes au plus. Ils restent au-dessus de la zone basse et collent aux pauses de la voix, avec des écarts inférieurs à 0,2 s aux changements de cue. Les espaces avant « : » et « ? » sont respectées en FR.
- **Incrustations d'accroche** : présentes dès la première image, au-dessus de la bande des sous-titres et sans chevauchement.
- **Descriptions** : mention « réalisé avec Claude (Anthropic) / made with Claude (Anthropic) », repère `{{VIDEO_LONGUE}}`, sources avec PMID, simplifications assumées, avertissement médical. Le commentaire épinglé est prévu (`cta`). Les titres sont courts et cohérents avec l'accroche, et les couvertures sont lisibles en 160 px.
- **Boucles** : la fin de noyau (mRNP dans le cytoplasme) enchaîne naturellement sur le début (mRNP au pore). Les fins de ribosome et d'origami coupent net, sans appel à l'action parlé.

## Ce que je n'ai pas pu vérifier

- **Le son lui-même**, car je ne l'entends pas : timbre et naturel des voix, prononciation (« P D I », « cinq virgule six », « pré-pro-insuline », « C peptide »), hésitations, clics, souffle. Je ne sais pas non plus si la voix française est bien celle qu'annonce la description (Voxtral, CC BY-NC).
- **La synchronisation mot par mot**. Je ne l'ai déduite que des pauses de la voix et des cues ; il n'y a pas eu d'alignement phonétique.
- **Le rendu réel dans l'application YouTube**. Les zones sûres sont celles de la consigne, pas une capture de l'interface.
- **La possibilité de téléverser une couverture personnalisée** pour les Shorts, et la validité des liens des descriptions (aucun accès réseau).
- **La conformité de la licence CC BY-NC** avec la publication. La mention « vidéo non monétisée » suppose que la monétisation reste désactivée sur la chaîne.
- **Les sources primaires citées**. Je ne les ai pas relues en ligne ; j'ai vérifié contre SCIENCE.md uniquement.
