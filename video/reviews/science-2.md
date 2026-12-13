# Contre-revue scientifique des scripts vidéo, version 2

Objet : `video/narration.fr.json`, `video/narration.en.json`, `video/shorts.json`, `video/youtube.md` et `video/NOTES.md`, comparés à la v1 (`adb2e3c`).

Conditions de la revue :
- dépôt en lecture seule ; seul ce fichier a été créé ;
- vérification à l'écran dans mon propre onglet en mode capture (`?capture=1&format=wide&lang=fr`, `__capture.frame(t)`), fermé ensuite ;
- `insuline.lang` vaut `fr` ;
- sources vérifiées par PubMed (E-utilities) et par le texte intégral PMC de Liu 2018 (PMC6463291) ; aucune donnée personnelle dans les requêtes.

## Verdict

**Prêt pour la voix : oui.**
- Aucun constat bloquant ni important.
- Cinq retouches mineures, toutes facultatives pour l'enregistrement (r1 à r5), et deux à faire sur la v2 du texte de `docs/SCIENCE.md` (r6, r7).
- Les trois sources nouvelles (Wahle, Dunn, Støy) sont citées dans `youtube.md` mais **absentes de `docs/SCIENCE.md`** : 0 occurrence. Le texte du §8 de NOTES.md doit y être inséré **avant la publication**, conformément à AGENTS.md (« tout fait nouveau doit d'abord être ajouté, avec sa source, à docs/SCIENCE.md »). Cela ne bloque pas l'enregistrement de la voix.

| Fichier | Verdict | Bloquant | Important | Mineur |
|---|---|---|---|---|
| narration.fr.json | prêt | 0 | 0 | 3 (b44, b48, b36) |
| narration.en.json | prêt | 0 | 0 | 2 (b44, b36) |
| shorts.json | prêt | 0 | 0 | 1 facultatif (s1-2) |
| youtube.md | prêt | 0 | 0 | 1 (description du Short ribosome) |
| NOTES.md §8 | exact et bien référencé | 0 | 0 | 2 (pages de fin, nuance MIDY et source de l'âge d'apparition, dimères) |

## 1. Sort des corrections de la revue n° 1

| Correction | Sort | Commentaire |
|---|---|---|
| I1 b31/b32 (SRP après l'engagement) | **Appliquée** | b31 est conforme au texte proposé. b32 est réordonné (« ouvre le canal : le bouchon s'écarte, et il s'y loge, en boucle ») pour suivre l'image : bouchon écarté à 304,5 s, « porte latérale (peptide signal) » et « peptide signal en boucle : N côté cytosol » à 308,5 s. C'est exact (Voorhees & Hegde 2016, PMID 26721998) ; la simultanéité réelle est notée en NOTES §9 n° 6. |
| I2 b47 (ordre usuel) | **Appliquée** | FR : « le plus souvent dans cet ordre » ; EN : « this is the usual order ». Simplification déclarée dans youtube.md. |
| I3 b04 (promoteur non copié) | **Appliquée**, raccourcie | « la machinerie de copie s'y installe, mais lui-même n'est pas copié ». Exact. Le chromosome 11 n'apparaît plus qu'à l'écran : exact. |
| I4 b02 (réserves) | **Appliquée** | « puise d'abord dans ses réserves : quelques granules fusionnent » ; EN : « a few granules ». |
| I5 « mot que personne ne lit » | **Appliquée** | youtube.md FR et EN, et champ `angle` de shorts.json : « qu'aucun ARNt ne lit » / « no tRNA can read ». |
| m1 b09 (au-delà de la fin du gène) | **Adaptée** | La voix dit « la copie se poursuit, au-delà même de la fin du gène ». Les 1 431 nt sont à l'écran (« Pré-ARNm : 1 431 nucléotides »). Exact : c'est la longueur du pré-ARNm de la coiffe au site de coupure. |
| m2 incrustation 180 ms | **Appliquée** | b15 et s3-6 : « ≈ 180 ms (ARNm de β-actine) ». b15 ajoute à l'oral « Mesuré sur un autre ARN, ce passage dure moins d'un cinquième de seconde ». Exact : 180 ms < 200 ms. |
| m3 b28 (sortie du tunnel) | **Appliquée** | Texte proposé repris mot pour mot, FR et EN. |
| m4 b37 (coupure parfois co-traductionnelle) | **Appliquée** | Simplification ajoutée à youtube.md FR et EN. |
| m5 outro-3 (MIDY) | **Appliquée** | EN « often in the first months of life » : équivalent exact du FR. |
| m6 sources Wahle et Dunn (+ Støy) | **Appliquée dans youtube.md**, **pas encore dans SCIENCE.md** | Voir §3 et la condition de publication. |
| m7 titre « 3 coupes » | **Appliquée** | FR et EN, avec la justification en note. |
| m8 retouches facultatives | **Appliquées** | b18 « son anticodon, CAU, lira le signal de départ, AUG » ; b20 « grâce à des facteurs » ; b27/s1-4 « mesurés dans des cellules de souris » ; Short noyau recentré sur « Le gène de l'insuline ne sort jamais du noyau » (règle aussi la nuance de l'ADN mitochondrial). |

## 2. Phrases nouvelles ou réécrites

Légende : **E** = exact, **I** = imprécis, **F** = faux. Seules les phrases imprécises reçoivent un remplacement.

### Vidéo longue

| Segment | Verdict | Justification |
|---|---|---|
| hook-1 « Après un repas… l'essentiel était prêt avant : fabriqué, puis stocké comme ceci » / « Fabriquée AVANT le repas » | **E** | Liu 2018 (PMID 30230185, texte intégral, §0.1) : volontaires sains, marquage isotopique, puis HGPO de 75 g : « ~80% of the C-peptide released from beta cells over the ensuing 3.5 h is derived from ‘old’ (i.e., previously-made) hormone pools ». Image à 496,5–502,5 s : hexamère d'insuline, cohérent avec « stocké comme ceci ». |
| hook-2 « Fabriquée comment ? … environ 30 nanomètres » | **E** | 6QZP ≈ 30 × 27,5 × 26 nm. |
| hook-3 « se replie, se verrouille par trois ponts… et se fait découper » | **E** | |
| b01 « En moins de dix minutes… du gène jusqu'à ce stock » | **E** sous réserve | Durée estimée ≈ 9 min 24 s (FR) et 9 min 20 s (EN) d'après NOTES §2. À vérifier sur le montage réel. |
| b02 | **E** | |
| b03 « l'ADN, lui, n'en sort jamais… nucléosomes » | **E** | Image à 27 s : nucléosomes, étiquette « Chromatine ». |
| b05 « L'ARN polymérase… se pose sur le promoteur, et la double hélice s'ouvre » | **E** | L'ouverture par TFIIH est déclarée en simplification. |
| b06 « Face à un T, un A… un U, car l'ARN n'a pas de T » | **E** | |
| b09 | **E** | Voir m1. |
| b11 « Même chose pour le second intron, bien plus long » | **E** | Intron 1 de 179 pb, intron 2 de 787 pb (SCIENCE §1). Image à 110 s : « Intron 2 » en lasso. |
| b12 « un signal déclenche une coupure… environ 250 A » / « AAUAAA → queue poly(A) » | **E** | Wahle 1995 (PMID 7852352). Signal polyA en 446..451 de NM_000207.3. |
| b13 « 465 maillons, ou nucléotides, plus sa queue » | **E** | |
| b15 | **E** | Voir m2. |
| b17 « Qui traduit ? Les ARN de transfert… Ici, une enzyme active la méthionine » | **E** | Image à 163–168 s : MetRS, méthionine et ATP. |
| b18 | **E** | L'anticodon 5′-CAU-3′ s'apparie à 5′-AUG-3′. L'image l'écrit 3′-UAC-5′ : même anticodon, lu dans l'autre sens. |
| b27 « Le rythme se rapproche du réel » | **E** | Image à 262 s : « Ralenti : ×6 à ×11 », contre ×140 à 226 s. |
| b29 « direction le réticulum… la porte d'entrée des protéines à sécréter… SRP » | **E** | |
| b30 (EN « or ER ») | **E** | |
| b31, b32 | **E** | Voir I1. |
| b34 « Ici, elle entre pendant sa fabrication ; une partie y entre aussi après, par une autre voie » | **E** | Lakkaraju 2012 (PMID 22648169). Image à 326 s : ellipse sur les codons 77 à 104, cohérente avec « ses derniers codons ». |
| b35 « À sa place, une protéine, le facteur de terminaison » / « Stop : UAG » | **E** | Image à 348 s : eRF1 au site A sur UAG. |
| b36 « Il déclenche la coupure du lien avec le dernier ARNt : la chaîne est libre, 110 acides aminés » | **I** (léger) | « libre » contredit à l'oreille b37 (« encore accrochée par son étiquette »). Voir r4. |
| b37 | **E** | Voir m4. |
| b40 « la future chaîne B, en orange… A, en vert… en général celui-ci qui se forme d'abord » | **E** | Image à 396 s : B orange, A verte, « Pont S–S B19–A20 ». Ordre consensus (PMID 30230185). |
| b41 | **E** | |
| b43 « Dans de petites vésicules… l'appareil de Golgi… de part en part » | **E** | Image à 428 s : Golgi, « Face cis », vésicule orange. |
| b44 « les proinsulines s'associent par deux, puis par six, autour de deux ions zinc » | **I** | La proinsuline dimérise **déjà dans le RE** : Sun et al. 2020, *Diabetes* 69:954 (PMID 32139596) : « Normally, PI-WT dimerizes in the ER ». « En chemin » (vers le TGN) place la dimérisation dans le Golgi. À l'image, les dimères sont déjà formés (étiquette « Dimère de proinsuline »), et le texte du panneau de l'application dit « déjà associée par deux (dimères) ». La v1 était juste sur ce point. Voir r1. Les 2 Zn²⁺ sont exacts (Dunn 2005, PMID 16158220). |
| b45 « Ce granule encore immature s'acidifie : une pompe y fait entrer des protons » / « pH ≈ 5,7 → 5,2 » | **E** | PMID 34436456. Image à 455 s : « Granule immature », « Manteau de clathrine ». La pompe n'est pas dessinée : la voix explique, elle ne désigne rien. |
| b46, b47 | **E** | PC1/3 coupe après RR et KR ; la CPE retire ces deux paires (PMID 32291281). |
| b48 « les médecins le dosent pour mesurer sa sécrétion » | **I** (formulation) | « sa » renvoie grammaticalement au peptide C, alors qu'on dose le peptide C pour estimer la sécrétion **d'insuline**. L'anglais est juste. Voir r2. |
| b49, b50 | **E** | |
| outro-1 « un granule fusionne… le cristal se dissout, et l'insuline circule seule » / « Insuline en monomère » | **E** | |
| outro-2 | **E** | |
| outro-3 | **E** | Støy 2007 (PMID 17855560) ; Edghill 2008 (PMID 18162506), dont le titre dit que les mutations d'INS sont « a common cause of neonatal diabetes but a rare cause of diabetes diagnosed in childhood or adulthood ». L'image (22–33,5 s : noyau, nucléosomes, puis gène INS) est cohérente avec un propos sur le gène. |
| outro-4 « La visite interactive est en lien sous la vidéo, réalisée avec Claude » | **E** | Hors science. Remarque de style : « réalisée » peut se rapporter à la visite comme à la vidéo, sans conséquence puisque les deux sont vraies. |

**`say` et `onScreen`.** Toutes les formes `say` suivent leur `text`, et les nombres sont bien développés (« mille quatre cent trente et un » n'est plus dit ; « quatre cent soixante-cinq », « cinq virgule six », « cent dix »). Les incrustations sont exactes, notamment :
- « Coupure après Ala24 » : le résidu 24 de la préproinsuline est Ala ;
- « Proinsuline · 86 acides aminés » : 110 − 24 = 86 ;
- « Stop : UAG » : codon stop de NM_000207.3.

**FR/EN.** Les textes sont équivalents ; l'anglais n'est plus nulle part plus affirmatif que le français.

### Shorts

| Segment | Verdict | Justification |
|---|---|---|
| s1-1 « Cette machine lit des mots de trois lettres. C'est un ribosome, dans une de vos cellules » | **E** | |
| s1-2 « Chaque mot, un codon, appelle le bon ARN de transfert » | **I** (léger, facultatif) | « appelle » suggère que le codon attire l'ARNt, alors que les ARNt arrivent au hasard (b23 le dit). « Chaque mot » inclut aussi le stop, que s1-5 dit sans ARNt. Voir r5. |
| s1-3 « l'ARN du ribosome le soude à la chaîne. Puis tout avance de trois lettres » / « Soudé par de l'ARN » | **E** | Simplification acceptable : c'est la chaîne qui est transférée sur le nouvel acide aminé. |
| s1-4 | **E** | Image : « Ralenti ×6 à ×11 ». |
| s1-5 « Aucun ARN de transfert ne le lit : c'est une protéine qui vient libérer la chaîne » | **E** | |
| s1-6 « 110 acides aminés : la préproinsuline » | **E** | |
| s2-1 « L'insuline est faite de deux chaînes. Pourtant, elle naît en une seule. La voici : la proinsuline » | **E** | Ce que montre l'image à 379–389 s est bien la proinsuline. La chaîne unique est d'abord la préproinsuline, mais la phrase ne dit pas le contraire. |
| s2-2 « la PDI aide ses cystéines à se lier deux à deux par leur soufre » | **E** | |
| s2-3 « Un troisième pont se forme à l'intérieur de la future chaîne A… le peptide C » | **E** | A6–A11. |
| s2-4, s2-5 « dans un granule acide… une première fois… de l'autre côté du peptide C » | **E** | |
| s2-6 « deux chaînes, tenues par les ponts formés plus tôt » | **E** | Les deux ponts interchaînes. |
| s2-7 « Une chaîne, trois ponts, deux coupes » | **E** | Les coupes comptées sont celles de PC1/3, à partir de la proinsuline. |
| s3-1 « Le gène de l'insuline ne sort jamais du noyau » | **E** | Règle la nuance « ADN mitochondrial » de la revue n° 1. |
| s3-2 à s3-7 | **E** | s3-2 à 34,5–38 s : gène INS et boîte TATA, à l'image (36 s). s3-6 « en une fraction de seconde », avec la réserve et la source à l'écran au même moment : acceptable. |
| titres, `hookOnScreen`, `punchline`, `cta` | **E** | |

### youtube.md

| Élément | Verdict | Justification |
|---|---|---|
| Titres longs 1–3, FR et EN | **E** | Titre 2 : « L'essentiel de votre insuline est fabriqué avant le repas » est soutenu par Liu 2018 (≈ 80 % sur 3,5 h après HGPO, volontaires humains). |
| Descriptions longues FR et EN, ajout « l'ADN, lui, ne sort jamais du noyau » | **E** | |
| Chapitres (13, de 0:00 à 8:48 / 8:43) | **E** | Titres conformes aux `chapterTitle`. Horodatages estimés, à remplacer au montage, comme indiqué. |
| Sources (32 PMID) | **E** | Les trois nouvelles références existent et correspondent : Wahle 1995 *J Biol Chem* 270:2800–2808 ; Dunn 2005 *Biometals* 18:295–303 ; Støy 2007 *PNAS* 104:15040–15044. Liu 2018 est désormais annoté « insuline libérée issue de stocks anciens » : exact. Wikipédia est retirée des sources secondaires, à juste titre. |
| Simplifications (2 ajouts : coupure du peptide signal, ordre des coupes) | **E** | |
| Miniatures (usine sur le ribosome à 262/241 s ; cellule à 2 s ; Met–Ala à 241 s ; hexamère à 500 s) | **E** | « L'usine à insuline » sur un ribosome : métaphore juste. À 262 s, une seule étiquette (« Tunnel de sortie (60S) ») : vérifié. |
| Short ribosome, description « Dans vos cellules, un ribosome lit l'ARN messager de l'insuline » | **I** (léger) | Seules les cellules bêta traduisent l'ARNm de l'insuline. Voir r3. |
| Short origami, description « elle naît en une seule, la proinsuline » | **E** (simplification) | La chaîne naît préproinsuline ; on peut le laisser. |
| Short noyau, titres et description | **E** | |
| Mentions des voix (Voxtral CC BY-NC 4.0, Kokoro Apache-2.0) | non vérifié | Hors du champ scientifique. |

## 3. NOTES.md §8 : texte proposé pour docs/SCIENCE.md

**a) Wahle 1995.** Exact. La citation est textuelle (résumé PubMed). Eckmann, Rammelt & Wahle 2011 (PMID 21957022) existe et traite de la longueur de la queue poly(A). Ajouter la page de fin : *J Biol Chem* 270:2800–2808.

**b) Dunn 2005.** Exact. Les citations du résumé sont textuelles : « In the golgi apparatus, proinsulin is … assembled into a Zn(2+) and Ca(2+) containing hexameric species, (Zn(2+))(2)(Ca(2+))(Proin)(6) » ; « significantly lowers the solubility of the hexamer, causing crystallization within the vesicle ». Points à compléter :
- préciser qu'il s'agit d'une **revue** ;
- ajouter la page de fin (*Biometals* 18:295–303) ;
- **ajouter la dimérisation dans le RE** (r6) : « La proinsuline dimérise déjà dans le RE [Sun et al. 2020, *Diabetes* 69:954–964, PMID 32139596 : « Normally, PI-WT dimerizes in the ER »] ; les dimères s'assemblent ensuite en hexamères autour de 2 Zn²⁺ dans le Golgi [Dunn 2005]. »

**c) MIDY.** Exact. Støy 2007 : 10 mutations hétérozygotes, 16 probands, âge médian au diagnostic 9 semaines, mauvais repliement **prédit** (« we predict that they prevent normal folding »). Wright 2013 (PMID 24022479) et Sun 2020 (PMID 32139596) emploient bien le terme MIDY. Une réserve (r7) : la série de Støy est **sélectionnée** sur le diabète néonatal, donc elle ne peut pas fonder seule « souvent néonatale ». Ajouter Edghill et al. 2008, *Diabetes* 57:1034–1042, PMID 18162506. Texte proposé pour la fin du passage :
> « Elles causent une forme **rare** de diabète, le plus souvent **néonatale** : les mutations d'INS sont « a common cause of neonatal diabetes but a rare cause of diabetes diagnosed in childhood or adulthood » [Edghill et al. 2008, *Diabetes* 57:1034–1042, PMID 18162506, titre]. Dans la série de Støy et al. 2007 (*PNAS* 104:15040–15044, PMID 17855560 ; 16 probands atteints de diabète néonatal), l'âge médian au diagnostic est de 9 semaines, et le mauvais repliement est prédit à partir de la position des mutations. »

Remplacer aussi « mauvais repliement » par « mauvais repliement (prédit par Støy 2007, démontré pour plusieurs mutants dans les travaux ultérieurs, p. ex. Wright 2013) ».

**d) Littérature.** Ajouter les pages de fin, ainsi que Sun 2020 et Edghill 2008 si r6 et r7 sont retenues. Les ajouter alors aussi aux Sources de youtube.md.

## 4. Cohérence voix/image (mode capture, 16:9, FR)

Instants vérifiés : 4, 27, 36, 110, 163, 168, 226, 262, 304,5, 308,5, 326, 348, 396, 428, 455 s. La revue n° 1 avait aussi vu 438 et 497 s.

- **b31/b32 : réglé.** L'ordre de la voix suit l'image : engagement, puis départ de la SRP, puis bouchon écarté, puis boucle.
- **b44 : écart voix/image** (r1). L'image montre des dimères déjà formés, la voix les fait se former « en chemin ».
- **Sans écart :** b11 (intron 2 en lasso à 110 s), b17 (MetRS, Met, ATP), b27 (ralenti ×6–×11), b34 (codons 77–104), b35/b36 (eRF1 sur UAG), b40 (couleurs et pont B19–A20), b43 (Golgi, vésicules), b45 (granule immature), outro-3/outro-4 (noyau puis gène INS), s3-2 (gène INS).

## 5. Corrections restantes (toutes mineures)

**r1. b44 : dimères déjà formés dans le RE** (Sun 2020, PMID 32139596 ; cohérence avec l'image).
- FR text : « En chemin, les proinsulines, déjà associées par deux depuis le réticulum, s'assemblent par six autour de deux ions zinc : un hexamère, qui reste soluble. »
- FR say : « En chemin, les pro-insulines, déjà associées par deux depuis le réticulum, s'assemblent par six autour de deux ions zinc : un hexamère, qui reste soluble. »
- EN text : « On the way, proinsulins, already paired up since the ER, gather in sixes around two zinc ions: a hexamer, which stays dissolved. »
- EN say : « On the way, pro-insulins, already paired up since the E R, gather in sixes around two zinc ions: a hexamer, which stays dissolved. »

**r2. b48 FR : lever l'ambiguïté de « sa sécrétion ».**
- FR text : « Le peptide C se détache ; il sortira avec l'insuline, et les médecins le dosent pour estimer la sécrétion d'insuline. Reste l'insuline : deux chaînes, A et B, reliées par leurs ponts. »
- Si la répétition gêne : « …et les médecins le dosent pour estimer combien d'insuline est sécrétée. »
- L'anglais est juste.

**r3. youtube.md, description des Shorts ribosome.**
- FR : « Dans les cellules bêta de votre pancréas, un ribosome lit l'ARN messager de l'insuline en mots de trois lettres, les codons. »
- EN : « Inside the beta cells of your pancreas, a ribosome reads insulin's messenger RNA in three-letter words called codons. »

**r4. b36 : « la chaîne est libre » contre « encore accrochée » en b37** (facultatif).
- FR text : « Il déclenche la coupure du lien avec le dernier ARNt : la chaîne, 110 acides aminés, se détache. Le ribosome se sépare en deux. »
- FR say : « … le dernier ARN T : la chaîne, cent dix acides aminés, se détache. … »
- EN text : « It triggers the cut between the chain and the last tRNA: the 110-amino-acid chain comes away. The ribosome splits in two. »
- EN say : « … the last T R N A: the hundred-and-ten-amino-acid chain comes away. … »

**r5. s1-2 : « appelle »** (facultatif).
- FR : « Chaque mot, un codon, correspond à un ARN de transfert. Celui-ci ne colle pas : refusé. Celui-là, si. »
- EN : « Each word, a codon, matches a transfer RNA. This one doesn't fit: rejected. That one does. »

**r6. NOTES §8 b).** Ajouter la dimérisation dans le RE (Sun 2020) et les pages de fin (§3 b).

**r7. NOTES §8 c).** Ajouter Edghill 2008 (PMID 18162506) pour « rare » et « le plus souvent néonatale », et les pages de fin (§3 c).

**Condition de publication, pas d'enregistrement.** Insérer dans `docs/SCIENCE.md` les sources citées par youtube.md qui n'y figurent pas encore : Wahle 1995, Dunn 2005, Støy 2007, et, si r1, r6 et r7 sont retenues, Sun 2020 et Edghill 2008. Aujourd'hui, `grep` donne 0 occurrence pour chacun de ces PMID.

## 6. Erreurs interdites et idées fausses

Aucune n'est propagée, accroches, titres, miniatures et Shorts compris :
- l'ADN et le gène restent dans le noyau ;
- l'ARN n'a pas de T ;
- brin matrice et brin codant sont distincts (b06, b08) ;
- le sens 5′→3′ est juste (b07, b20) ;
- aucun ARNt sur le stop (b35, s1-5, titre 3 du Short) ;
- le passage par le RE est présent ;
- le promoteur n'est pas copié (b04) ;
- l'ordre des ponts et des coupes est donné comme le plus fréquent, pas comme obligatoire.

## 7. Ce que je n'ai pas pu vérifier

- Les cadrages 9:16 des Shorts (non rendus), et l'anglais à l'écran.
- La durée réelle de la voix : la promesse de b01 (« moins de dix minutes ») repose sur l'estimation de NOTES §2.
- Les licences des voix et la règle YouTube sur le contenu synthétique (hors champ).
- La demi-vie ≈ 3 jours (b50) reste sourcée via la revue PMID 33146746 ; la source primaire n'a pas été consultée.
- Les animations : la vérification porte sur 16 images fixes, pas sur la lecture continue.
