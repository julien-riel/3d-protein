# Notes de scénario : « De l'ADN à l'insuline » (version 3, finale avant enregistrement)

Ces notes accompagnent `narration.fr.json`, `narration.en.json`, `shorts.json` et `youtube.md`. La version 3 applique les contre-revues de `reviews/` (`editorial-2.md`, `science-2.md`), après la version 2 qui appliquait `science-1.md` et `editorial-1.md`. En cas de conflit, la science l'emporte.

## 0 bis. Version 5 (secondes revues des vidéos rendues)

- **b37, FR et EN, une phrase à réenregistrer** : « …la signal peptidase, coupe l'étiquette, côté réticulum. » / « …cuts the label off on the ER side. » (`say` : « the E R side »). Le membre « parfois même avant la fin de la traduction » contredisait SCIENCE.md, étape 6, point 6 (« Non établi pour la préproinsuline… la coupure ne peut guère avoir lieu avant la fin de la synthèse »). Les commentaires épinglés sont corrigés dans le même sens. Le n° 38 de la liste des simplifications de SCIENCE.md (« peut avoir lieu pendant ou après la traduction ») reste à harmoniser avec l'étape 6 : je ne l'ai pas modifié.
- **`youtube.md`** : chapitres remplacés par le repère `{{CHAPITRES}}`, que `describe.mjs` remplit avec les horodatages réels ; fiches des couvertures alignées sur les images (texte jaune, pas de flèche sur « noyau », virgule et apostrophe typographique demandées pour « origami »).

## 0. Version 4 (revues des vidéos rendues)

Constats « texte » de `reviews/video-longues-1.md` et `reviews/video-shorts-1.md` ; cadrage, rythme et rendu restent au constructeur.

- **Phrases nouvelles à synthétiser (4)** : s1-3 FR « …et l'ARN du ribosome y accroche la chaîne. » et EN « …and the ribosome's own RNA joins the chain onto it. » (sens du transfert : la chaîne passe sur le nouvel acide aminé) ; s2-6 FR « Le peptide C se détache. » et EN « The C-peptide breaks free. » (il reste dans le granule). La vidéo longue n'avait pas la tournure « soude ».
- **Phrases déplacées, sans nouvelle synthèse** (le cache de `tts.mjs` est indexé par phrase) :
  - b06 → b05 : « On ne lit qu'un des deux brins… sa partenaire » / « The polymerase reads just one… a partner ». Plages b05 38–49,5, b06 49,5–60, b07 60–71 : les paires dites tombent sur les paires surlignées du bandeau (relevé en mode capture : T → A 49,5 s, C → G 51 s, A → U 56,5 s). Reste ≈ 1 s de retard sur « Face à un C, un G » : un gel de 1 s vers 51,5 s, au montage.
  - outro-3 coupé en outro-3 (22–33,5, sur la plongée vers le gène) et **outro-3b** (374–383, proinsuline encore dépliée dans la lumière du RE) pour « Bloquée dans le réticulum… » / « Stuck in the ER… ».
- **Textes affichés** : « On saute 50 codons » (b28, au lieu de « Ellipse ») ; s1-3 « Liaison faite par de l'ARN » / « Bond made by RNA » ; chapitre final « Épilogue : le cycle recommence » / « Epilogue: the cycle starts again ». Typographie française (apostrophe ’, insécables avant : ; ? ! et dans « », n° 1, 1 431) appliquée à `onScreen`, `chapterTitle`, titres et accroches des Shorts, titres et descriptions FR de `youtube.md`. Les `text` (sous-titres) ne sont pas touchés : les modifier ferait réenregistrer les segments sans `say`.
- **`youtube.md`** : lien complet vers SCIENCE.md dans les six descriptions de Shorts ; simplification ajoutée au Short origami (« deux coupes » ne compte pas le travail de la carboxypeptidase E).
- **11 cartons, 13 lignes de chapitres** : les cartons numérotent les 11 chapitres de la visite. La description ajoute « Introduction » (les accroches, sans carton) et l'épilogue (reprise des images du chapitre 1, d'où le carton erroné « Chapitre 1 sur 11 »). La description n'avait pas tort ; l'épilogue est maintenant nommé comme tel.

## 1. Mode d'emploi des fichiers

- **Lecture des segments.** Chaque segment couvre la plage `from` → `to` de la piste (secondes, 0 à 518). Au rendu, `tools/video/plan.mjs` étire ou comprime la plage pour qu'elle dure autant que la voix. Le rapport `estSeconds / (to − from)` reste entre 0,6 et 1,7 pour tous les segments : 0,70 à 1,60 en français, 0,62 à 1,65 en anglais.
- **Champ `shot`.** Nouveau en v3, sur hook-1 seulement : `{ "zoom": 1.8, "focus": "zinc" }`, lu par `plan.mjs` (cadrage de capture). Pour un plan fixe à la place du ralenti : `--shot "hook-1:hold=499"`.
- **Voix et sous-titres.** La voix lit `parts` s'il existe, sinon `say`, sinon `text`. Les sous-titres affichent toujours `text`. Aucun segment ne dépasse 400 caractères : `parts` n'est pas utilisé.
- **Prononciation (Voxtral `fr_female`, Kokoro `af_heart`).** Texte brut, sans balise. Dans `say` :
  - aucun chiffre ni symbole (vérifié par script) : nombres en lettres, « cinq prime », « poly A », « PC un-trois » / « PC one-three », « sec soixante et un » / « sec sixty-one » ;
  - sigles épelés : « I N S », « S R P », « P D I », « ARN T » ; en anglais « T R N A », « E R » ; le codon de départ est épelé « A, U, G » ;
  - « ARN » et « ADN » restent tels quels. À la première génération, « l'ARN » a été transcrit « l'Aéren » dans b06 (voir § 6) : écouter avant d'épeler « A R N » partout ;
  - la voix française dit « réticulum », jamais « RE » ;
  - coupures qui aident la synthèse : « pré-pro-insuline », « pro-insuline(s) », « pré-ARN messager », « carboxy-peptidase » (anglais).
- **Calcul des durées.** `estSeconds` = unités prononcées ÷ débit × 60 (150 mots/min en français, 155 en anglais) ; une lettre épelée compte une demi-unité.
- **Incrustations.** `onScreen` (≤ 5 mots) garde les chiffres, séquences et réserves retirés de la voix. Pour les accroches, il apparaît dès la première image.
- **Notes.** Chaque `note` cite l'étiquette de la visite (texte exact, dans la langue du fichier) et l'instant où elle apparaît, relevés en mode capture.

## 2. Durées estimées

| Vidéo | Français | Anglais |
|---|---|---|
| Longue, voix seule (57 segments) | 1 316,5 unités, ≈ 8 min 47 s | 1 354 unités, ≈ 8 min 44 s |
| Longue, montage `plan.mjs` (carton 3 s, attaque 0,4 s, pauses 0,25 / 0,6 / 1,2 s, fin 5 s) | ≈ 9 min 55 s | ≈ 9 min 54 s |
| Short « ribosome » | ≈ 39 s | ≈ 37 s |
| Short « origami » | ≈ 47 s | ≈ 45 s |
| Short « noyau » | ≈ 42 s | ≈ 40 s |

La v3 gagne ≈ 15 s de voix en français et ≈ 13 s en anglais sur la v2. Les premières voix réelles sont plus courtes que l'estimation (≈ −3 % en français, ≈ −10 % en anglais) : la vidéo longue devrait tenir autour de 9 min 40 s en français et de 9 min 05 s en anglais. Aucune durée n'est plus promise à l'oral (b01).

## 3. Ce qui a changé en version 3

### Revue éditoriale 2 (R1 à R12)

| Point | Segments | Correction |
|---|---|---|
| R1 | b01 | Plus de chiffre dans la promesse : « On va suivre toute cette fabrication, du gène jusqu'à ce stock. » / « We'll follow the whole production line… ». Coupes du § 4 : voir le tableau suivant. |
| R2 | b32 | « …et le peptide s'y loge, en boucle » / « …and the signal peptide settles in as a loop » : plus de « il » ambigu. |
| R3 | b18 | L'anticodon n'est plus épelé : « son anticodon s'appariera au signal de départ, AUG ». Incrustation « Anticodon 3′-UAC-5′ ↔ AUG », la même écriture que la scène (178 s), équivalente à 5′-CAU-3′. |
| R4 | b06 (FR) | « On ne lit qu'un des deux brins : le brin matrice. » (« Un seul brin est lu » avait été entendu « Seul brun élu »). |
| R5 | Short noyau, s3-1 | « Ceci sort du noyau. Le gène de l'insuline, lui, n'en sort jamais. » / « This is leaving the nucleus. The insulin gene never does. » Accroche à l'écran « Le gène, lui, reste » / « The gene stays inside » ; `hook` et couverture mis à jour. |
| R6 | hook-1 | Plage 498,5–502,5 s, zoom ×1,8 sur le zinc (`shot`). Anglais sans redondance : « Most of it was made earlier, and stored like this. » Note : « Fabriquée AVANT le repas » en très gros, centrée au-dessus de la bande des sous-titres. Voir § 4 pour le texte français. |
| R7 | b08 | « Cet ARN reprend donc la séquence de l'autre brin, le brin codant. » (« avec des U à la place des T » retiré, déjà dit en b06). |
| R8 | Short origami | « 2 chaînes, nées d'une seule » (accroche, s2-1, couverture dans `youtube.md`). |
| R9 | b40 | « Un pont disulfure, un pont de soufre, les relie : en général, c'est le premier à se former. » |
| R10 | `shorts.json` (`format.hookOverlay`) | Note : accroche des Shorts juste au-dessus des sous-titres incrustés, ou descendue avec `dy`. |
| R11 | `youtube.md` | Horodatages réestimés avec les règles de `plan.mjs`, et consigne de les recalculer avec `plan.mjs` après la génération des voix. |
| R12 | s1-4, b27 | « environ 5,6 acides aminés par seconde » ; « (cellules de souris) » / « (mouse cells) » passe à l'écran. |

**Coupes du § 4 de la revue éditoriale**

| Coupe | Faite ? |
|---|---|
| b26 « essai, rejet, puis le bon » | Oui. |
| b27 « mesurés dans des cellules de souris » | Oui, la réserve passe à l'écran. |
| b29 « pour particule de reconnaissance du signal » | Oui. Le développement passe à l'écran (« SRP : reconnaissance du signal » / « SRP: signal recognition particle ») : le sigle reste expliqué à sa première apparition. |
| b43 « Elle le traverse de part en part » | Oui, en français et en anglais. b43 et b44 partagent maintenant leur frontière à 433 s (au lieu de 436 s). |
| b10 « une machine d'ARN et de protéines » | Oui, avec une définition minimale gardée : « Une machine, le splicéosome, les repère. » |
| b17 « leurs briques » | Oui. |
| b21 « et les facteurs d'escorte se détachent » | Non : voir § 4. |
| `--pause-segment` | Hors de mon périmètre (`tools/video/plan.mjs`). |

### Revue scientifique 2 (r1 à r7)

| Point | Segments ou fichier | Correction |
|---|---|---|
| r1 | b44 | « les proinsulines, déjà associées par deux depuis le réticulum, s'assemblent par six autour de deux ions zinc ». Anglais : « proinsulins that already paired up in the ER gather in sixes around two zinc ions, forming a hexamer that stays dissolved » (même sens que la proposition, tournure un peu plus longue pour le rapport voix/plage). |
| r2 | b48 (FR) | « les médecins le dosent pour estimer la sécrétion d'insuline ». |
| r3 | `youtube.md` | Short ribosome : « Dans les cellules bêta de votre pancréas… » / « Inside the beta cells of your pancreas… ». |
| r4 | b36 | « la chaîne, 110 acides aminés, se détache » / « the chain, 110 amino acids long, comes away » : en b37, elle reste accrochée par son étiquette. |
| r5 | s1-2 | « Chaque mot, un codon, correspond à un ARN de transfert » / « matches a transfer RNA ». |
| r6, r7 | `docs/SCIENCE.md` | Inséré : voir § 8. |

### Relecture pour la voix de synthèse

- **b06 (EN)** : « Only one strand is read » a été entendu « red », et « Opposite T, an A » entendu « Opposite T and A ». Nouveau texte : « The polymerase reads just one of the two strands… Opposite a T, it adds an A. »
- **hook-1 (FR)** : « votre pancréas libère » a été entendu « se libère » : remplacé par « sécrète ».
- **b18** : « A, U, G » épelé avec des virgules dans `say` (FR et EN).
- Relu tous les `say` : pas d'autre suite de monosyllabes ambiguë repérée. Restent à écouter : « Face à un T, un A. Face à un C, un G. » (b06, la transcription a bien rendu ces paires) et « Ceci sort du noyau » (s3-1).

## 4. Corrections non appliquées ou adaptées

- **b21, « et les facteurs d'escorte se détachent » (coupe du § 4).** Gardé. Sans cette phrase, la voix tombe à ≈ 4,4 s pour 8,5 s d'image (rapport ≈ 0,52, hors bornes), et elle commente l'étiquette « Facteurs d'initiation » qui apparaît à 208 s. Raccourcir la plage déplacerait l'arrivée de la grande sous-unité (210,6 s), qui ouvre b22.
- **hook-1, texte français.** La revue gardait le texte v2. Il est raccourci : « Mais l'essentiel était fabriqué avant, stocké comme ceci. » Sur la nouvelle plage de 4 s, le texte v2 (≈ 7,2 s estimées) donnait un rapport de 1,8, au-delà de 1,7. « libère » devient « sécrète » (voir § 3).
- **hook-1, texte anglais.** La proposition « But most of it was made long before, and stored like this » est estimée à 7,4 s, soit un rapport de 1,84. Retenu : « Most of it was made earlier, and stored like this » (rapport 1,65). Si l'on préfère la proposition exacte, la voix réelle de Kokoro (≈ 10 % plus rapide que l'estimation) la ferait tenir vers 1,64 ; ou bien geler à 499 s (`--shot "hook-1:hold=499"`).
- **b43 (EN), rapport 0,62.** La coupe laisse 7,4 s de voix pour 12 s d'image : c'est dans les bornes. `plan.mjs` accélère la piste à ≈ ×1,4, sous le plafond de ×1,8.
- **Rappels de la v2, toujours valables** : l'aparté sur la voie post-traductionnelle (b34) est gardé, car SCIENCE.md §0 n° 5 le demande ; « observé en laboratoire » (b41) est gardé, car l'ordre des ponts est établi *in vitro* ; l'ordre des paires en b06 suit l'image ; « environ 6 000 préproinsulines par seconde » n'est pas utilisé (source de seconde main).

## 5. Structure et choix éditoriaux

**Accroche (hook-1 à hook-3, ≈ 17 s de voix).** Trois images prises plus loin dans la piste. (1) L'hexamère d'insuline (498,5 s, zoom ×1,8 sur le zinc) : l'insuline libérée après un repas a surtout été fabriquée avant. (2) Le ribosome qui accélère (259,8 s) : « Fabriquée comment ? ». (3) Le premier pont disulfure (389 s).

**Corps (b01 à b50).** Il suit la piste de 0 à 518 s, sans trou ni retour (vérifié par script). Au plus un chiffre marquant par segment ; les autres sont à l'écran. Chaque terme est expliqué à sa première apparition ; pour la SRP, le développement du sigle est à l'écran.

**Fin (outro-1 à outro-4, ≈ 35 s).** Épilogue sur des images du chapitre 1 (6,5 → 38 s) : l'exocytose, le récapitulatif, l'ouverture médicale (mutations du gène INS, diabète rare, souvent néonatal), puis l'appel et la mention de Claude.

**Ouverture médicale.** Mutations du gène INS et peptide C comme marqueur de la sécrétion (b48). Rien sur l'insuline thérapeutique, aucune promesse de traitement.

**Shorts.** Chacun finit sur sa chute, sans appel à l'action ; le renvoi est un commentaire épinglé (`cta`). La dernière image se raccorde à la première, pour la boucle.

## 6. Où la voix devance ou suit l'image

| Segment | Écart | Réglage proposé |
|---|---|---|
| hook-1 | ≈ 6,4 s de voix pour 4 s d'image (rapport 1,6). | Ralenti par `plan.mjs` ; ou plan fixe à 499 s (« 2 Zn²⁺ » et « His B10 » affichés). Incrustation d'accroche en très gros. |
| b02 | « Puis elle reconstitue son stock » doit tomber sur la coupe « quelques heures plus tard » (14 s). | Ralentir 7,5–14, accélérer 14–20. |
| b04 | La voix déborde sur le voile (37,2–39 s). | Ralentir l'image à ×0,75. |
| b06 | Première génération : « l'ARN » entendu « l'Aéren ». | Écouter ; si le défaut se confirme, épeler « A R N » dans `say`. |
| b10 | « lasso » sur l'étiquette « Lasso » (102–103 s). | Ralentir 94–101 si la voix est en retard. |
| b18 | « Pas le bon » au départ de l'ARNt-Ala (172–173,8 s) ; « Le suivant » sur 3′-UAC-5′ (178 s). | Geler 0,5 s à 171 s. |
| b21 | « se détachent » sur « Facteurs d'initiation » (208 s). | — |
| b23 | « Celui-ci / Celui-là » sur les ARNt-Lys (226 s) et ARNt-Gly (229 s). | Ralentir 224–232. |
| b31, b32 | « Puis la SRP repart » sur 301 s ; « bouchon » sur 304,5 s ; « boucle » sur 308 s. | Caler au montage. |
| b37 | « coupe » sur l'étiquette de 361 s. | Ralentir 353–360. |
| b43, b44 | Frontière déplacée à 433 s ; « déjà associées par deux » sur « Dimère de proinsuline » (439 s) ; « deux ions zinc » sur 445 s. | — |
| outro-1 | Fusion à 8,6 s. | Démarrer la voix à 7 s. |

## 7. Vérification

- **Scripts** (relancés sur la v3) : JSON valides ; 57 segments en français et en anglais, mêmes `id`, `chapter`, `from`, `to` ; b01–b50 pavent 0 → 518 s sans trou ; rapports voix/plage dans [0,6 ; 1,7] ; textes prononcés ≤ 400 caractères ; aucun chiffre ni symbole dans le texte prononcé (`say`, sinon `text`) ; `onScreen` ≤ 5 mots ; Shorts entre 35 et 55 s, accroche = début du premier segment, chute = fin du dernier, aucun appel à l'action prononcé.
- **Mode capture** : relevés de la v2, inchangés (images fixes toutes les 3 s en 16:9, français et anglais ; 78 instants en 9:16). La v3 ne change pas d'image, sauf hook-1 (498,5 s au lieu de 496,5 s, déjà regardé à 499 s) et la frontière b43/b44.
- **`docs/SCIENCE.md`** : après insertion, `node tools/gen-insulin-data.mjs` a régénéré `src/data/insulin.js` (seule l'empreinte sha256 du document change) et `npm test` passe (180 tests, 0 échec).

## 8. Sources ajoutées à docs/SCIENCE.md (fait en v3)

Insérées par moi, à la demande du coordinateur, selon `science-2.md` (r6, r7) :

- **Étape 2, polyadénylation** : la citation Wikipédia est remplacée par Wahle 1995, *J Biol Chem* 270:2800–2808, PMID 7852352 (citation textuelle du résumé) et la revue Eckmann, Rammelt & Wahle 2011, PMID 21957022.
- **Étape 7, « Ce qui se passe »** : dimérisation dans le RE, avec Sun et al. 2020, *Diabetes* 69:954–964, PMID 32139596 (« Normally, PI-WT dimerizes in the ER ») à côté de Germanos 2021.
- **Étape 7, « Pour aller plus loin »** : MIDY, réécrit. Forme **rare**, le plus souvent **néonatale**, d'après Edghill et al. 2008, *Diabetes* 57:1034–1042, PMID 18162506. Støy et al. 2007 (*PNAS* 104:15040–15044, PMID 17855560) : 16 probands atteints de diabète néonatal, âge médian au diagnostic 9 semaines, mauvais repliement **prédit** ; démontré pour plusieurs mutants par la suite (Wright 2013, PMID 24022479). Le terme MIDY est employé par Wright 2013 et Sun 2020.
- **Étape 8, point 1** : hexamère de proinsuline autour de 2 Zn²⁺ et d'un Ca²⁺ dans le Golgi, conversion qui abaisse la solubilité et fait cristalliser l'insuline (Dunn 2005, *Biometals* 18:295–303, PMID 16158220, revue ; citations textuelles du résumé).
- **§ 10, Littérature** : Dunn, Sun, Støy, Edghill, Wright, Wahle et Eckmann, avec les pages de fin.

`youtube.md` cite maintenant Sun 2020 et Edghill 2008, et donne les pages de fin de Wahle, Dunn et Støy (FR et EN).

## 9. Points pour le réviseur scientifique

1. **hook-1** : « l'essentiel était fabriqué avant » / « Most of it was made earlier » ; ≈ 80 % du peptide C libéré pendant une hyperglycémie provoquée vient de stocks anciens (PMID 30230185, §0.1).
2. **b18** : l'anticodon n'est plus dit ; l'incrustation reprend la scène, 3′-UAC-5′ ↔ AUG.
3. **b36** : « la chaîne, 110 acides aminés, se détache » (r4).
4. **b44** : « déjà associées par deux depuis le réticulum » (r1 ; Sun 2020, Dunn 2005).
5. **b48** : « estimer la sécrétion d'insuline » (r2).
6. **s1-2** : « correspond à un ARN de transfert » (r5).
7. **b29** : le développement « signal recognition particle » est passé à l'écran.
8. **outro-3** : inchangé ; ses sources sont maintenant dans SCIENCE.md (Edghill 2008, Støy 2007).

## 10. Ce que je n'ai pas pu vérifier

- **Le mouvement.** Toutes les vérifications portent sur des images fixes, pas sur une lecture continue.
- **Le 9:16 en anglais.** Les cadrages étroits sont les mêmes ; je n'ai relevé les étiquettes anglaises qu'en 16:9.
- **La voix réelle de la v3.** Les durées sont estimées. Seuls hook-1, b05, b06 (deux langues) et s1-1 à s1-3 (anglais) ont été générés, et c'était sur le texte v2. À écouter en priorité : « ARN » (Voxtral), « sécrète » (hook-1), « Ceci sort du noyau » (s3-1), « pré-ARN messager » (b08), « A, U, G » (b18) ; « T R N A », « E R », « pre-messenger RNA » (Kokoro).
- **L'image sans étiquettes** pour les miniatures : le mode capture les affiche toujours (voir `youtube.md`).
- **Déclaration de contenu synthétique sur YouTube** et **licence de Voxtral** (CC BY-NC 4.0, d'où « vidéo non monétisée ») : à vérifier au moment de la mise en ligne.

## 11. Ouverture v2 (revue de contenu, déc. 2026)

- **Constat.** Sur la longue anglaise publiée, rétention moyenne ≈ 3,5 s : de 0 à 8 s, un petit hexamère sur fond sombre ; le ribosome de la miniature n'arrivait qu'à 7 s.
- **Nouvelle ouverture (hook-1 à hook-4, ≈ 19 s).** Le ribosome en gros plan dès la première image (ARNt, chaîne dans le tunnel), la chaîne qui sort du tunnel, le premier pont disulfure, la plongée vers le noyau, la chromatine et la double hélice ; puis le carton de titre et b01 (« La voici : une cellule β… »). Texte proposé par le spécialiste, adapté : « Cette hormone, c'est l'insuline » plutôt qu'un calque.
- **Exactitude.** Rien à l'écran n'appelle « insuline » la chaîne qui sort du ribosome (préproinsuline ; son peptide signal sort en premier, b29 le dit plus tard). Faits ajoutés à SCIENCE.md §0, point 9 (insuline vitale : PMID 34267380).
- **Retirés.** L'ancienne accroche « Fabriquée AVANT le repas » et « ce stock » (b01). L'idée de réserve reste dans b02. Les titres de test et la première ligne de description de `youtube.md` reprennent encore l'ancienne accroche : à revoir avant une nouvelle mise en ligne.
- **Rythme.** `pause` et `gaps` par segment (réplique enchaînée après « …vous garde en vie. », temps de 0,7 s après la question) ; demi-seconde après toute question dans les longues (`--pause-question 0.5`, b17 recalé).
