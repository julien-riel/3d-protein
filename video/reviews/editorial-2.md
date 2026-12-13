# Contre-revue éditoriale, scripts v2

Matériel relu : `video/narration.fr.json`, `narration.en.json`, `shorts.json`, `youtube.md` et `NOTES.md` (v2), comparés à la v1 (`adb2e3c`). J'ai aussi lu `tools/video/plan.mjs`, pour savoir comment la vidéo sera réellement minutée, et `video/out/voice/*/index.json` et `check.md` : trois segments en français et six en anglais y sont déjà générés.

En mode capture, j'ai regardé :
- en 16:9, l'accroche telle qu'elle s'affichera (496,5 à 502 s, avec l'incrustation « Fabriquée AVANT le repas » rendue par `setOverlays`) et le carton de titre ;
- en 9:16, dans deux iframes 540 × 960 de même origine (FR et EN), la première image de chaque short, son accroche incrustée et le plan du gène (36 s).

Je n'ai modifié aucun fichier hormis celui-ci, et je n'ai touché ni l'onglet 550776676 ni la langue de la page. Mon onglet est fermé.

**Verdict : la v2 passe de 68 à 81/100 au total pondéré.** Les deux vidéos longues sont à 79, juste sous le seuil ; les shorts et les métadonnées sont à 80 ou plus. **Le script n'est pas prêt pour la voix en l'état. Il le sera après les 6 corrections de texte R1 à R6, environ une demi-heure de travail, sans nouvelle revue nécessaire.** Deux d'entre elles touchent des segments déjà générés (hook-1 EN, b06 FR).

---

## 1. Notes v2 (entre parenthèses : la note v1)

Critères : Accroche /20, Rétention /20, Clarté /20, Accord voix/image /15, Titre-miniature-description /15, Langue /10.

| Livrable | Acc. | Rét. | Clar. | Accord | Titre | Langue | **Total** |
|---|---|---|---|---|---|---|---|
| Longue FR | 15 | 14 | 16 | 13 | 13 | 8 | **79** (66) |
| Longue EN | 15 | 14 | 16 | 13 | 13 | 8 | **79** (64) |
| Short ribosome FR | 16 | 17 | 16 | 13 | 12 | 9 | **83** (73) |
| Short ribosome EN | 16 | 17 | 16 | 13 | 12 | 9 | **83** (74) |
| Short origami FR | 16 | 16 | 16 | 13 | 12 | 8 | **81** (68) |
| Short origami EN | 16 | 16 | 16 | 13 | 12 | 9 | **82** (67) |
| Short noyau FR | 15 | 16 | 16 | 12 | 12 | 9 | **80** (75) |
| Short noyau EN | 15 | 16 | 16 | 12 | 12 | 9 | **80** (75) |
| Métadonnées | — | — | — | — | — | — | **84** (68) |

Pour les métadonnées, les sous-notes sont : envie de cliquer 25/30, miniature 16/20, mots-clés 18/20, chapitres 11/15, description 14/15.

**Pondération** (la même qu'en v1) : 0,25×79 + 0,25×79 + 0,36×81,5 (moyenne des shorts) + 0,14×84 = **80,8, arrondi à 81**.

### Justifications

**Longue FR et EN**

- **Accroche (15)** : l'enjeu personnel est là (« l'essentiel était prêt avant »), suivi d'une question (« Fabriquée comment ? ») et d'un avant-goût. Restent quatre faiblesses.
  - La première image, à 496,5 s, est la plus faible de la plage : avant que la caméra ne s'approche, l'hexamère n'est qu'une petite boule entourée de boucles lilas que rien n'explique.
  - L'incrustation « Fabriquée AVANT le repas » est une petite étiquette en haut à gauche, pas un texte d'accroche.
  - « comme ceci » ne désigne l'image qu'à la cinquième seconde.
  - En anglais, « ready beforehand: made in advance » dit deux fois la même chose.
- **Rétention (14)** :
  - Ce qui s'améliore : la relance « Qui traduit ? », le récapitulatif en une phrase, une fin qui monte (« Et quand ce parcours déraille ? »), et le tunnel 0:40–2:30 allégé (plus de « II », de bulle de transcription, de 1 431 ni d'AAUAAA dits à voix haute).
  - Ce qui pèse encore :
    - la minute 0:40–2:30 aligne toujours environ 18 termes (enveloppe nucléaire, nucléosomes, promoteur, transcription, ARN polymérase, brin matrice, 5′→3′, brin codant, pré-ARNm, coiffe, introns, splicéosome, lasso, exons, épissage, queue poly(A)…) ;
    - « U à la place des T » est dit deux fois (b06 et b08) ;
    - la promesse « en moins de dix minutes » risque d'être fausse (voir § 4).
- **Clarté (16)** :
  - Corrigés : 465 nt, les séquences épelées, « la SRP, la saisit », « A face à T ».
  - Nouveaux défauts :
    - b32 : « le bouchon s'écarte, et il s'y loge » (le « il » renvoie grammaticalement au bouchon) ;
    - b18 : la voix et l'incrustation disent « CAU » alors que la scène affiche « 3′-UAC-5′ », et qu'un lycéen a appris « UAC » sous « AUG » ;
    - b06 : « Un seul brin est lu » a été transcrit « Seul brun élu » à la génération réelle (`out/voice/fr/check.md`).
- **Accord voix/image (13)** :
  - Les notes citent maintenant l'étiquette exacte et son instant. L'ordre « bouchon » puis « boucle » de b32 est suivi. Le récapitulatif tombe sur les granules neufs. Aucun rapport voix/image n'est hors bornes.
  - Restent le premier plan de l'accroche et b18, toujours à ×1,24.
- **Titre et miniature (13)** :
  - Bons choix : titre à mots-clés, miniature du ribosome, chapitres en langage parlant à partir de 0:00, titre de test corrigé.
  - Les horodatages sont estimés avec 0,4 s entre segments, alors que `plan.mjs` met 0,25 s entre phrases, 0,6 s entre segments, 1,2 s entre chapitres et un carton de 3 s. Le dernier chapitre dérivera d'environ 40 s : il faut les recalculer après le plan, ce que `youtube.md` prévoit déjà.
  - L'image sans étiquettes pour la miniature n'existe pas encore.
- **Langue (8)** : les tics ont nettement reculé. Restent l'ambiguïté de b32, « Un premier pont… c'est en général celui-ci qui se forme d'abord » (b40, redondant) et la redondance de hook-1 en anglais.

**Short ribosome (83)**
- Bonne première image en 9:16 : ribosome entier, bandeau de séquence lisible.
- Il finit sur sa chute et se relit en boucle (environ 42 s).
- Mais l'accroche incrustée, placée à environ 22 % de la hauteur, masque la grande sous-unité.
- « mesurés dans des cellules de souris » ralentit le rythme d'un short.

**Short origami (81 FR, 82 EN)**
- Première image excellente : le fil unique, étiqueté « Chaîne B » en orange et « Chaîne A » en vert, montre le paradoxe tout seul.
- L'incrustation française « 2 chaînes, née d'une seule » est bancale : « née » est au singulier à côté de « chaînes » au pluriel, et le sujet manque.
- L'accroche incrustée couvre la boucle du peptide C.

**Short noyau (80)**
- L'accroche est exacte (le gène, pas « votre ADN »).
- Mais la première image (la mRNP qui traverse le pore) contredit le texte : on lit « Ce gène ne sort jamais » sur quelque chose qui sort. En une seconde, le spectateur croit voir le gène.
- Le plan du gène (36 s) reste maigre en vertical.

**Métadonnées (84)**
- Titres, chapitres, #SVT, crédits des voix et première ligne de description sont bons.
- Les horodatages restent à recalculer.
- La couverture du short origami reprend l'incrustation bancale.

---

## 2. Ce que sont devenues les 20 corrections de la v1

| N° | Correction v1 | État en v2 | Avis |
|---|---|---|---|
| 1 | hook-1, enjeu personnel | Appliquée ; recadrage ×1,8 et ralenti prévus dans `note` | Bien. Mais le plan commence à 496,5 s, sa pire image : voir R6. Redondance en anglais. |
| 2 | b13, 465 nt | Appliquée, sous la forme « 465 maillons… plus sa queue », avec 1 431 à l'écran en b09 | Exact. On perd le contraste 1 431 → 465, qui faisait un petit « waouh » : acceptable. |
| 3 | outro-3, diabète rare | Fusionnée avec la correction scientifique m5 | Bien, et mieux sourcée que ma version. |
| 4 | b47, ordre des coupes | Appliquée | Bien. |
| 5 | b05, alléger | Appliquée | Bien. |
| 6 | b06, paires de bases | Appliquée, dans l'ordre de l'image | Décision juste. Nouveau défaut à la voix réelle : R4. |
| 7 | b12, AAUAAA épelé | Appliquée | Bien. |
| 8 | b17, « Qui traduit ? » | Appliquée | Bien : c'est la meilleure relance du milieu de vidéo. |
| 9 | b02 | Appliquée, avec « quelques granules » exigé par la science | Bien. |
| 10 | b34, aparté | Gardé, raccourci | **J'accepte** : SCIENCE.md §0 n° 5 l'exige à l'oral, et sans lui le rapport voix/image tomberait à 0,36. |
| 11 | outro-2, récapitulatif | Appliquée ; la plage passe à 14–22 s | Bien. |
| 12 | Fins des shorts | Appliquée ; l'appel passe dans un commentaire épinglé | Bien. |
| 13 | Short origami | Appliquée | Voix bonne ; l'incrustation française est à reprendre (R8). |
| 14 | Short noyau | Appliquée, avec ouverture sur le pore | Exact, mais l'image contredit maintenant l'accroche (R5). |
| 15 | b29, SRP | Appliquée | Bien. |
| 16 | b36 | Appliquée | Bien. |
| 17 | b40, b41 | Appliquée ; « observé en laboratoire » gardé | **J'accepte** pour b41 (exigence scientifique, 1 s). Redondance en b40 (R9). |
| 18 | b01, promesse chiffrée | Appliquée | Crée un risque : la vidéo française pourrait dépasser 10 min (R1). C'est ma proposition qui l'a introduit. |
| 19 | Retouches de langue | Appliquée, tics réduits de 7 à 3 « voici / voilà » | Bien. |
| 20 | Short ribosome | Appliquée | Bien. |

**Décisions où le scénariste n'a pas suivi ma proposition**
- **b34** : acceptée, pour la raison ci-dessus.
- **b11** : acceptée. « Il ne reste alors que les exons, mis bout à bout » est clair et tient l'image.
- **b41** : acceptée.
- **b06** : acceptée. L'ordre de l'image prime sur le mien.
- **Titre de test** : acceptée. « L'essentiel de votre insuline est fabriqué avant le repas » / « Most of Your Insulin Was Made Before Your Meal » est plus exact que ma version, qui laissait entendre « toute » l'insuline, et tout aussi cliquable.

---

## 3. Corrections restantes, par rentabilité

### À faire avant de générer la voix

**R1. b01 : la promesse « en moins de dix minutes » n'est pas garantie** (voir § 4)

Retirer le chiffre ; c'est la solution la plus simple.
- FR : « On va suivre toute cette fabrication, du gène jusqu'à ce stock. Point de départ : une cellule β du pancréas. »
  - Forme prononcée : « … une cellule bêta du pancréas. »
- EN : « We'll follow the whole production line, from a gene to that stockpile. Our starting point: a β cell in the pancreas. »
  - Forme prononcée : « … a beta cell in the pancreas. »
- Si vous tenez au chiffre, appliquer les coupes du § 4 et vérifier la durée du rendu avant publication.

**R2. b32 : le « il » désigne grammaticalement le bouchon**
- FR : « La traduction reprend. Le peptide signal ouvre le canal : le bouchon s'écarte, et le peptide s'y loge, en boucle. »
- EN : « Translation resumes. The signal peptide pries the channel open: the plug swings aside, and the signal peptide settles in as a loop. »

**R3. b18 : « CAU » à l'oral et à l'écran, « 3′-UAC-5′ » dans la scène, « UAC » dans les manuels de lycée**

Ne plus épeler l'anticodon, et aligner l'incrustation sur la scène.
- FR text : « Un ARNt arrive. L'enzyme lit son anticodon, trois bases. Pas le bon : il repart. Le suivant est le bon : son anticodon s'appariera au signal de départ, AUG. »
  - Forme prononcée : « Un ARN T arrive. L'enzyme lit son anticodon, trois bases. Pas le bon : il repart. Le suivant est le bon : son anticodon s'appariera au signal de départ, A, U, G. »
  - Incrustation : « Anticodon 3′-UAC-5′ ↔ AUG »
- EN text : « A tRNA drifts in. The enzyme reads its anticodon, three bases. Wrong one: it leaves. The next one is right: its anticodon will pair with the start signal, AUG. »
  - Forme prononcée : « A T R N A drifts in. … the start signal, A, U, G. »
  - Incrustation : « Anticodon 3′-UAC-5′ ↔ AUG »
- Cela ramène aussi le rapport voix/image de 1,24 vers 1,1.
- *À valider par la revue scientifique, qui a demandé « CAU » (m8)*. L'écriture orientée 3′-UAC-5′ désigne le même anticodon que CAU ; seule la présentation change.

**R4. b06 : à la génération réelle, « Un seul brin est lu » a été transcrit « Seul brun élu »** (`out/voice/fr/check.md`)

Phrase à régénérer.
- FR : « On ne lit qu'un des deux brins : le brin matrice. En face de chaque base, la polymérase place sa partenaire. Face à un T, un A. Face à un C, un G. Et face à un A… un U, car l'ARN n'a pas de T. »
- L'anglais est inchangé.
- Le même rapport signale aussi « ARN » transcrit « Aéren » : à écouter avant d'épeler « A R N » partout.

**R5. Short noyau s3-1 : l'image montre ce qui sort, le texte dit « ne sort jamais »**

Assumer le contraste.
- FR : « Ceci sort du noyau. Le gène de l'insuline, lui, n'en sort jamais. »
  - `hookOnScreen` et incrustation : « Le gène, lui, reste »
- EN : « This is leaving the nucleus. The insulin gene never does. »
  - `hookOnScreen` et incrustation : « The gene stays inside »
- Environ 4 s pour 3,5 s d'image, soit un rapport de 1,15. s3-2 (« Alors comment ses instructions en sortent-elles ? ») enchaîne sans retouche.

**R6. hook-1 : le premier plan et la phrase anglaise**
- Image : ouvrir sur 498,5–502,5 plutôt que 496,5. Ou geler 499 s dès la première image : l'hexamère est alors plus grand et l'étiquette « 2 Zn²⁺ » est apparue. Garder le zoom ×1,8.
- Incrustation : passer « Fabriquée AVANT le repas » / « Made BEFORE the meal » en très gros, centré au-dessus de la bande des sous-titres, et non en petite étiquette en haut à gauche.
- EN text : « After a meal, your pancreas releases insulin. But most of it was made long before, and stored like this. »
- Le français est inchangé. La transcription a entendu « votre pancréas *se* libère » : à écouter.

### Peut attendre

**R7. b08 : « U à la place des T » est déjà dit en b06 (environ −2 s)**
- FR : « Cet ARN reprend donc la séquence de l'autre brin, le brin codant. Mais ce n'est qu'un brouillon : un pré-ARNm. »
  - Forme prononcée : « … un pré-ARN messager. »
  - L'incrustation « Brin codant, avec U » reste.
- EN : « So this RNA matches the other strand, the coding strand. But it's only a rough draft: a pre-mRNA. »
  - Forme prononcée : « … a pre-messenger RNA. »

**R8. Short origami, incrustation française** (`hookOnScreen`, s2-1, couverture)
- FR : « 2 chaînes, nées d'une seule »
- L'anglais « Two chains, born as one » est correct.

**R9. b40 : « premier… d'abord » est redondant**
- FR : « Voici la future chaîne B, en orange, et la future chaîne A, en vert. Un pont disulfure, un pont de soufre, les relie : en général, c'est le premier à se former. Puis un deuxième. »
- EN : « Here's the future B chain, in orange, and the future A chain, in green. A disulfide bond, a sulfur bridge, links them: usually the first to form. Then a second one. »

**R10. Shorts, position de l'accroche incrustée**

En 9:16, l'accroche couvre le sujet : la grande sous-unité du ribosome à 220 s, la boucle du peptide C à 379 s. Deux solutions :
- descendre l'incrustation juste au-dessus de la bande des sous-titres ;
- ou décaler le sujet vers le haut (`dy`).

Pas de changement de texte.

**R11. Horodatages des chapitres**

Les recalculer depuis la sortie de `plan.mjs`, une fois la voix générée. Les valeurs actuelles supposent 0,4 s entre segments, sans les pauses entre phrases ni le carton de titre.

**R12 (facultative, soumise à la revue scientifique). s1-4 : la réserve « souris » à l'écran plutôt qu'à l'oral**
- FR : « Et ça recommence : environ 5,6 acides aminés par seconde. »
  - Incrustation : « ≈ 5,6/s (cellules de souris) »
- EN : « And again, and again: about 5.6 amino acids per second. »
  - Incrustation : « ≈ 5.6/s (mouse cells) »
- Ne pas l'appliquer si la science tient à la réserve dite à l'oral.

---

## 4. Durée

`NOTES.md` annonce environ 9 min 24 s en français et 9 min 20 s en anglais, en comptant la voix plus 0,4 s par segment. Ce n'est pas le minutage que produira `tools/video/plan.mjs`. Le plan ajoute :
- 0,25 s entre phrases : environ 74 pauses, soit environ 18 s ;
- 0,6 s entre segments et 1,2 s entre chapitres : environ 42 s ;
- 0,4 s d'attaque, un carton de titre de 3 s et un carton de fin de 5 s.

Avec les durées estimées, cela donne environ **10 min 10 s en français et 10 min 05 s en anglais**. Les premières voix générées sont plus courtes que l'estimation : environ −3 % en français sur 3 segments, environ −10 % en anglais sur 6 segments. La vidéo réelle devrait donc faire **entre 9 min 50 s et 10 min 10 s en français**, et environ 9 min 15 s en anglais.

**Avis**
- Pour ce genre de vidéo, 9 à 10 minutes est une durée acceptable. Ce qui compte, c'est la rétention, pas la durée.
- J'accepte l'explication du scénariste : les ajouts exigés par la science, et les phrases que j'ai moi-même proposées, ont compensé les coupes.
- Le seul problème est la promesse chiffrée de b01, qui risque d'être fausse en français. D'où R1.
- Si vous voulez garder le chiffre, voici environ 25 s à gagner sans toucher au fond :

| Coupe | Gain |
|---|---|
| `--pause-segment 0.45` au lieu de 0.6 dans `plan.mjs` | environ −7 s |
| R7, b08 | −2 s |
| R3, b18 | −1,5 s |
| b26, « essai, rejet, puis le bon » | −1,5 s |
| b27, « mesurés dans des cellules de souris », à l'écran | −2 s |
| b29, « pour particule de reconnaissance du signal », à l'écran | −2 s |
| b21, « et les facteurs d'escorte se détachent » | −2 s |
| b43, « Elle le traverse de part en part » | −2 s |
| b10, « une machine d'ARN et de protéines » | −1,5 s |
| b17, « leurs briques » | −0,7 s |

Ensuite, vérifier la durée sur le rendu réel.

---

## 5. Points d'attention vérifiés

- **Accroche, telle qu'elle se verra.**
  - De 0 à environ 7,5 s : l'hexamère. Au cadrage d'origine il est petit ; avec un zoom ×1,8 sur l'image de 499 s, les deux ions zinc et les chaînes orange et vertes sont lisibles.
  - De 8 à 14 s : le ribosome et son tunnel, l'image la plus forte de la vidéo.
  - De 14 à 20 s : le repliement. Puis un carton de titre de 3 s (« De l'ADN à l'insuline », sur la cellule assombrie) : élégant, il peut rester.
  - Les 15 premières secondes donnent désormais une raison de rester.
- **0:40–2:30.** C'est nettement plus respirable qu'en v1. Les leviers qui restent sont R7 et R4. Je n'irais pas plus loin : ces termes sont au programme de SVT.
- **La fin.** La boucle exocytose → récapitulatif → « Et quand ce parcours déraille ? » → appel fonctionne. L'ouverture médicale finit sur une émotion, pas sur une liste. Pas d'autre coupe à faire.

---

## 6. Ce que je n'ai pas pu juger

- **Les voix réelles, pour l'essentiel.** Je n'ai lu que les rapports de transcription de 3 segments français et 6 anglais ; je n'ai rien écouté.
- **Le mouvement.** Je n'ai vu que des images fixes.
- **Le rendu du zoom ×1,8 et du gel de l'accroche** dans `render.mjs`.
- **Les incrustations de chapitres et de mots-clés** au fil de la vidéo, au-delà de l'accroche.
- **Les plages des shorts en anglais au-delà de la première image.**
- **La miniature finale**, faute d'image sans étiquettes.
