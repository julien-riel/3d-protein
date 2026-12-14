# Fiches YouTube

Six vidéos : la vidéo longue en français et en anglais, puis trois Shorts, chacun en deux langues.

Champs à remplir plus tard :

- `{{DEPOT}}` : lien du dépôt.
- `{{SITE}}` : lien de la version interactive.
- `{{VIDEO_LONGUE}}` : lien de la vidéo longue dans la même langue (Shorts seulement).
- `{{CHAPITRES}}` : chapitres de la vidéo longue. Ne rien écrire à la main : `tools/video/describe.mjs` y insère les horodatages réels du montage (`video/out/<plan>.chapters.txt`, produit par `plan.mjs`), titrés par le `chapterTitle` des segments de `narration.*.json`. YouTube exige un premier chapitre à 0:00 et des chapitres d'au moins 10 s. Coller la description produite (`video/out/final/<nom>.description.txt`), pas cette fiche.

Pour toutes les vidéos, la catégorie YouTube est « Éducation » (Education, ID 27). Les miniatures sont extraites de la piste au temps *t* (en secondes).

**Image sans étiquettes.** Le mode capture affiche les étiquettes 3D et le bandeau de séquence. Pour une miniature « propre », il faut une image sans ces calques : une option du mode capture à prévoir, ou une retouche. À défaut, choisir un instant où peu d'étiquettes sont affichées (262 s n'en a qu'une, « Tunnel de sortie (60S) »).

**Couvertures des Shorts.** Si le téléversement d'une couverture personnalisée n'est pas disponible pour les Shorts, la couverture se choisit parmi les images de la vidéo. Le texte d'accroche (`hookOnScreen`) est incrusté dès la première image de chaque Short, donc il existe bien dans une image de la vidéo.

---

## 1. Vidéo longue, français

**Langue** : français (titre, description, audio et sous-titres).
**Catégorie** : Éducation.

### Titres candidats (le préféré en premier)

1. Comment votre corps fabrique l’insuline | Synthèse des protéines en 3D
2. L’essentiel de votre insuline est fabriqué avant le repas *(titre de test A/B, si la fonction est disponible)*
3. 110 acides aminés, 3 ponts, 3 coupes : la naissance de l’insuline

Le titre 1 met les mots-clés (« insuline », « synthèse des protéines », la requête des lycéens en SVT) avant la troncature mobile. Le titre 2 reprend l'accroche de la vidéo ; il dit « l'essentiel » et non « toute », car environ 80 % de l'insuline libérée vient de stocks anciens (PMID 30230185). Dans le titre 3, les 3 coupes sont celle du peptide signal et les deux coupes de PC1/3.

### Description

> Après un repas, votre pancréas libère de l’insuline… dont l’essentiel a été fabriqué avant ce repas.
> Suivez cette fabrication en 3D, du gène INS jusqu’à l’hormone mise en réserve.
>
> Version interactive, à explorer à votre rythme (en français et en anglais) : {{SITE}}
> Code source : {{DEPOT}}
>
> **Chapitres**
> {{CHAPITRES}}
>
> **Fait avec Claude**
> Le code de la visite 3D (Three.js), les textes et cette narration ont été écrits par Claude (Anthropic), et des agents Claude en ont mené les revues scientifiques et esthétiques contre les sources. Chaque image est rendue depuis la visite interactive, qui affiche à l’écran les facteurs de ralenti et d’accélération.
>
> **Sources principales**
> - Gène INS, NCBI Gene 3630 et ARNm NM_000207.3 : https://www.ncbi.nlm.nih.gov/gene/3630
> - UniProt P01308 (insuline humaine) : https://www.uniprot.org/uniprotkb/P01308
> - Smith et al. 2003, Acta Cryst D, insuline humaine (PDB 1MSO) : https://www.rcsb.org/structure/1MSO
> - Liu et al. 2018, Diabetes Obes Metab : PMID 30230185
> - Ingolia et al. 2011, Cell : PMID 22056041
> - Germanos et al. 2021, Metabolites : PMID 34436456
> - Ramzy et al. 2020, Diabetes : PMID 32291281
> - Edghill et al. 2008, Diabetes : PMID 18162506
> Liste complète en commentaire épinglé et dans le dossier scientifique : https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
>
> Voix : Voxtral (Mistral AI), licence CC BY-NC 4.0 — vidéo non monétisée ; générée localement avec Écurie.
>
> *Contenu éducatif, pas un avis médical.*
>
> #insuline #SVT #biologie

### Commentaire épinglé (sources complètes et simplifications)

À publier puis épingler sous la vidéo. Hors de la description, que YouTube limite à 5 000 caractères ; un commentaire en accepte 10 000.

> Sources complètes de la vidéo (le dossier scientifique détaillé, avec chaque citation, est ici : https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md).
>
> Sources
> Séquences et bases de données
> - Gène INS, NCBI Gene 3630 : https://www.ncbi.nlm.nih.gov/gene/3630
> - ARNm de référence NM_000207.3 : https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3
> - Préproinsuline NP_000198.1 : https://www.ncbi.nlm.nih.gov/protein/NP_000198.1
> - UniProt P01308 (INS_HUMAN) : https://www.uniprot.org/uniprotkb/P01308
>
> Structures 3D (RCSB PDB, domaine public CC0)
> - 1MSO, insuline humaine T6, Smith, Pangborn & Blessing 2003, Acta Cryst D 59:474–482 : https://www.rcsb.org/structure/1MSO
> - 2KQP, analogue de la proinsuline (ce n’est pas la forme native), Yang et al. 2010, J Biol Chem 285:7847–7851 : https://www.rcsb.org/structure/2KQP
> - Pour les tailles : 6QZP (ribosome humain), 5FLM (ARN polymérase II), 1EHZ (ARNt), 1KX5 (nucléosome), sur https://www.rcsb.org/structure/ suivi de l’identifiant
>
> Articles (PubMed : https://pubmed.ncbi.nlm.nih.gov/ suivi du PMID)
> - Liu et al. 2018, Diabetes Obes Metab, biosynthèse et repliement de la proinsuline, insuline libérée issue de stocks anciens : PMID 30230185
> - Ramzy, Asadi & Kieffer 2020, Diabetes, PC1/3 et non PC2 dans la cellule bêta humaine : PMID 32291281
> - Germanos et al. 2021, Metabolites, l’intérieur du granule : PMID 34436456
> - Omar-Hmeadi & Idevall-Hagren 2021, Cell Mol Life Sci, maturation des granules : PMID 33146746
> - Sizonenko et al. 1993, Diabetes, ordre des coupures dans des îlots humains : PMID 8495816
> - Dunn 2005, Biometals 18:295–303, zinc et hexamères de proinsuline et d’insuline (revue) : PMID 16158220
> - Sun et al. 2020, Diabetes 69:954–964, dimérisation de la proinsuline dans le réticulum endoplasmique : PMID 32139596
> - Støy et al. 2007, PNAS 104:15040–15044, mutations du gène INS et diabète néonatal : PMID 17855560
> - Edghill et al. 2008, Diabetes 57:1034–1042, mutations du gène INS : cause fréquente de diabète néonatal, rare plus tard : PMID 18162506
> - Evans-Molina et al. 2007, Diabetes, transcription du gène INS et glucose : PMID 17327454
> - Rorsman & Ashcroft 2018, Physiol Rev, sécrétion d’insuline : PMID 29212789
> - Rorsman & Renström 2003, Diabetologia, granules et exocytose : PMID 12879249
> - Jonkers, Kwak & Lis 2014, eLife, vitesse de l’ARN polymérase II : PMID 24843027
> - Rasmussen & Lis 1993, PNAS, formation de la coiffe : PMID 8367444
> - Martin et al. 2013, Cell Rep, durée de l’épissage : PMID 24035393
> - Wahle 1995, J Biol Chem 270:2800–2808, longueur de la queue poly(A) à l’ajout (≈ 250 A) : PMID 7852352
> - Grünwald & Singer 2010, Nature, traversée du pore nucléaire : PMID 20844488
> - Mor et al. 2010, Nat Cell Biol, trajet de l’ARNm jusqu’au pore : PMID 20453848
> - Ashkenazy-Titelman et al. 2022, Nat Commun, export de l’extrémité 5′ en tête : PMID 36202822
> - Meinnel et al. 1992, Nucleic Acids Res, reconnaissance de l’anticodon par la MetRS : PMID 1408786
> - Torres et al. 2015, Nucleic Acids Res, inosine des ARNt humains : PMID 25916855, DOI 10.1093/nar/gkv277
> - Hinnebusch 2014, Annu Rev Biochem, initiation et balayage : PMID 24499181
> - Wang et al. 2022, Cell, vitesse du balayage : PMID 36334590
> - Kozak 1987, Nucleic Acids Res, contexte de l’AUG : PMID 3313277
> - Ingolia, Lareau & Weissman 2011, Cell, vitesse d’élongation (≈ 5,6 acides aminés/s, cellules de souris) : PMID 22056041
> - Holm et al. 2023, Nature, décodage chez l’humain : PMID 37020024
> - Halic et al. 2004, Nature, la SRP et la pause de l’élongation : PMID 14985753
> - Connolly, Rapiejko & Gilmore 1991, Science, transfert de la SRP au translocon : PMID 1851576
> - Voorhees & Hegde 2016, Science, ouverture de Sec61 par le peptide signal : PMID 26721998
> - Lakkaraju et al. 2012, Mol Biol Cell, translocation de la préproinsuline et Sec62 : PMID 22648169
> - Brown et al. 2015, Nature, terminaison (eRF1, eRF3) : PMID 26245381
> - Pisarev et al. 2010, Mol Cell, recyclage du ribosome (ABCE1) : PMID 20122402
> - Liaci & Förster 2021, Int J Mol Sci, peptides signal et signal peptidase : PMID 34769302
> - Autin et al. 2022, QRB Discovery, modèle 3D du granule : PMID 37529283
>
> Sources secondaires : PDB-101, Molecule of the Month « Insulin » et « Ribosome » (https://pdb101.rcsb.org/motm/14, https://pdb101.rcsb.org/motm/121).
>
> Simplifications assumées
> - Les échelles changent par zooms successifs ; les durées sont ralenties ou accélérées (facteur affiché à l’écran).
> - Les chaînes d’acides aminés sont dessinées 3 à 4 fois plus longues que ne l’indique la barre d’échelle (en réalité, ≈ 0,38 nm d’un acide aminé au suivant), pour la lisibilité.
> - Le cytoplasme est dépeuplé pour la lisibilité, et un seul ribosome lit l’ARNm, alors qu’en réalité plusieurs le lisent à la fois (polysome).
> - Plusieurs acteurs sont regroupés ou non dessinés. Par exemple, l’ouverture de l’ADN est en réalité faite par le facteur TFIIH.
> - Coiffe, épissage et queue poly(A) sont montrés l’un après l’autre ; en réalité, ils se chevauchent pendant la transcription.
> - Seule la voie de la SRP, pendant la traduction, est montrée. Une partie de la préproinsuline entre dans le réticulum après la traduction, par une voie qui dépend de Sec62.
> - La coupure du peptide signal est montrée après la fin de la traduction : pour une protéine aussi courte, elle ne peut guère avoir lieu avant ; pour des protéines plus longues, elle a souvent lieu pendant.
> - Aucune structure de la proinsuline native n’existe : sa forme est stylisée, d’après l’insuline (1MSO).
> - L’ordre des ponts disulfure est l’ordre le plus fréquent observé in vitro, pas un ordre strict. L’ordre des deux coupes est le plus fréquent chez l’humain, pas le seul.
> - Seules PC1/3 et la carboxypeptidase E sont montrées. PC2 relève d’un modèle établi chez la souris et contesté chez l’humain.
> - Les couleurs sont conventionnelles.

### Mots-clés

insuline, synthèse de l'insuline, synthèse des protéines, ADN, ARN messager, ARNm, transcription, traduction, ribosome, ARN de transfert, code génétique, épissage, cellule bêta, pancréas, réticulum endoplasmique, appareil de Golgi, proinsuline, peptide C, ponts disulfure, biologie cellulaire, SVT, lycée, animation 3D, Three.js, vulgarisation scientifique, Claude

### Concepts de miniature

1. **(préféré) L’usine à insuline**, *t* ≈ 262 s (ou 241 s) : le ribosome sur l’ARNm, grande sous-unité vert d’eau et petite sous-unité bleue, chaîne grise dans le tunnel. C’est la seule image qui se lit comme une « machine » à 160 px de large. Image sans étiquettes ni bandeau de séquence. Ribosome aux deux tiers droits, légèrement grossi. Texte en trois mots à gauche, « L’USINE À INSULINE », blanc très gras, contour sombre.
2. **(variante de test) Du gène à l’insuline**, *t* = 2 s : la cellule bêta entière (noyau bleu, Golgi violet, granules orange). Cellule centrée, un peu décalée à droite. Texte « DU GÈNE À L’INSULINE » en blanc sur le bleu nuit ; le contraste vient de la grappe de granules orange.
3. **(variante) Lu en 3 lettres**, *t* = 241 s : la liaison Met–Ala, deux ARNt magenta, la sphère du centre peptidyl-transférase. Cadrage serré sur les deux ARNt, en légère contre-plongée. Texte « LU EN 3 LETTRES » en jaune chaud sur le vert d’eau, contour sombre.
4. **(variante, ancienne préférée) L’hexamère**, *t* = 500 s : hexamère d’insuline, 12 chaînes et 2 Zn²⁺, recadré très serré (il n’occupe qu’un quart de la largeur dans l’image d’origine). Texte « FABRIQUÉE AVANT LE REPAS ». À réserver à un test : en petit format, l’hexamère devient une tache orange.
5. **(variante de test, `insuline-fr-variante-2`) L’essentiel avant le repas**, *t* = 2 s : la cellule bêta entière, décalée à droite. Texte sur fond sombre, à gauche : « L’ESSENTIEL | EST FAIT | AVANT LE REPAS » (blanc, puis jaune), nuancé comme la vidéo (≈ 80 % du stock). (`--t 2 --text "L’ESSENTIEL|EST FAIT|AVANT LE REPAS" --variant b --zoom 0.95 --dx -0.34`)

---

## 2. Vidéo longue, anglais

**Language**: English (title, description, audio and captions).
**Category**: Education.

### Candidate titles (preferred first)

1. How Your Body Makes Insulin | Protein Synthesis in 3D
2. Most of Your Insulin Was Made Before Your Meal *(A/B test title, if available)*
3. 110 Amino Acids, 3 Bonds, 3 Cuts: How Insulin Is Born

Title 1 front-loads the search terms. Title 2 echoes the hook; it says “most”, not “all”: about 80% of released insulin comes from old stores (PMID 30230185). In title 3, the three cuts are the signal-peptide cut and the two PC1/3 cuts.

### Description

> After a meal, your pancreas releases insulin… most of it made before you sat down to eat.
> Watch how it's built in 3D, from the INS gene to the stored hormone.
>
> Interactive version, to explore at your own pace (English and French): {{SITE}}
> Source code: {{DEPOT}}
>
> **Chapters**
> {{CHAPITRES}}
>
> **Made with Claude**
> Claude (Anthropic) wrote the code of the 3D tour (Three.js), the texts and this narration, and Claude agents ran the scientific and visual reviews against the sources. Every frame is rendered from the interactive tour, which shows slow-motion and speed-up factors on screen.
>
> **Main sources**
> - INS gene, NCBI Gene 3630 and mRNA NM_000207.3: https://www.ncbi.nlm.nih.gov/gene/3630
> - UniProt P01308 (human insulin): https://www.uniprot.org/uniprotkb/P01308
> - Smith et al. 2003, Acta Cryst D, human insulin (PDB 1MSO): https://www.rcsb.org/structure/1MSO
> - Liu et al. 2018, Diabetes Obes Metab: PMID 30230185
> - Ingolia et al. 2011, Cell: PMID 22056041
> - Germanos et al. 2021, Metabolites: PMID 34436456
> - Ramzy et al. 2020, Diabetes: PMID 32291281
> - Edghill et al. 2008, Diabetes: PMID 18162506
> Full list in the pinned comment and in the science dossier (in French): https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
>
> Voice: Kokoro-82M (Apache-2.0), generated locally with Écurie.
>
> *Educational content, not medical advice.*
>
> #insulin #biology #proteinsynthesis

### Pinned comment (full sources and simplifications)

To post and pin under the video. Kept out of the description, which YouTube caps at 5,000 characters; a comment allows 10,000.

> Full list of sources for this video (the detailed science dossier, with every quote, is here, in French: https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md).
>
> Sources
> Sequences and databases
> - INS gene, NCBI Gene 3630: https://www.ncbi.nlm.nih.gov/gene/3630
> - Reference mRNA NM_000207.3: https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3
> - Preproinsulin NP_000198.1: https://www.ncbi.nlm.nih.gov/protein/NP_000198.1
> - UniProt P01308 (INS_HUMAN): https://www.uniprot.org/uniprotkb/P01308
>
> 3D structures (RCSB PDB, public domain CC0)
> - 1MSO, human T6 insulin, Smith, Pangborn & Blessing 2003, Acta Cryst D 59:474–482: https://www.rcsb.org/structure/1MSO
> - 2KQP, a proinsulin analogue (not the native form), Yang et al. 2010, J Biol Chem 285:7847–7851: https://www.rcsb.org/structure/2KQP
> - For sizes: 6QZP (human ribosome), 5FLM (RNA polymerase II), 1EHZ (tRNA), 1KX5 (nucleosome), at https://www.rcsb.org/structure/ followed by the ID
>
> Papers (PubMed: https://pubmed.ncbi.nlm.nih.gov/ followed by the PMID)
> - Liu et al. 2018, Diabetes Obes Metab, proinsulin biosynthesis and folding, released insulin from old stores: PMID 30230185
> - Ramzy, Asadi & Kieffer 2020, Diabetes, PC1/3, not PC2, in human beta cells: PMID 32291281
> - Germanos et al. 2021, Metabolites, inside the insulin granule: PMID 34436456
> - Omar-Hmeadi & Idevall-Hagren 2021, Cell Mol Life Sci, granule maturation: PMID 33146746
> - Sizonenko et al. 1993, Diabetes, order of cleavages in human islets: PMID 8495816
> - Dunn 2005, Biometals 18:295–303, zinc and proinsulin and insulin hexamers (review): PMID 16158220
> - Sun et al. 2020, Diabetes 69:954–964, proinsulin dimerization in the endoplasmic reticulum: PMID 32139596
> - Støy et al. 2007, PNAS 104:15040–15044, INS gene mutations and neonatal diabetes: PMID 17855560
> - Edghill et al. 2008, Diabetes 57:1034–1042, INS gene mutations: a common cause of neonatal diabetes, rare later on: PMID 18162506
> - Evans-Molina et al. 2007, Diabetes, INS gene transcription and glucose: PMID 17327454
> - Rorsman & Ashcroft 2018, Physiol Rev, insulin secretion: PMID 29212789
> - Rorsman & Renström 2003, Diabetologia, granules and exocytosis: PMID 12879249
> - Jonkers, Kwak & Lis 2014, eLife, RNA polymerase II speed: PMID 24843027
> - Rasmussen & Lis 1993, PNAS, cap formation: PMID 8367444
> - Martin et al. 2013, Cell Rep, splicing time: PMID 24035393
> - Wahle 1995, J Biol Chem 270:2800–2808, poly(A) tail length when added (≈ 250 A): PMID 7852352
> - Grünwald & Singer 2010, Nature, crossing the nuclear pore: PMID 20844488
> - Mor et al. 2010, Nat Cell Biol, mRNA travel to the pore: PMID 20453848
> - Ashkenazy-Titelman et al. 2022, Nat Commun, 5′-first export: PMID 36202822
> - Meinnel et al. 1992, Nucleic Acids Res, anticodon recognition by MetRS: PMID 1408786
> - Torres et al. 2015, Nucleic Acids Res, inosine in human tRNAs: PMID 25916855, DOI 10.1093/nar/gkv277
> - Hinnebusch 2014, Annu Rev Biochem, initiation and scanning: PMID 24499181
> - Wang et al. 2022, Cell, scanning speed: PMID 36334590
> - Kozak 1987, Nucleic Acids Res, AUG context: PMID 3313277
> - Ingolia, Lareau & Weissman 2011, Cell, elongation rate (≈ 5.6 amino acids/s, mouse cells): PMID 22056041
> - Holm et al. 2023, Nature, decoding in humans: PMID 37020024
> - Halic et al. 2004, Nature, SRP and elongation arrest: PMID 14985753
> - Connolly, Rapiejko & Gilmore 1991, Science, SRP handover to the translocon: PMID 1851576
> - Voorhees & Hegde 2016, Science, Sec61 opened by a signal peptide: PMID 26721998
> - Lakkaraju et al. 2012, Mol Biol Cell, preproinsulin translocation and Sec62: PMID 22648169
> - Brown et al. 2015, Nature, termination (eRF1, eRF3): PMID 26245381
> - Pisarev et al. 2010, Mol Cell, ribosome recycling (ABCE1): PMID 20122402
> - Liaci & Förster 2021, Int J Mol Sci, signal peptides and signal peptidase: PMID 34769302
> - Autin et al. 2022, QRB Discovery, 3D model of the granule: PMID 37529283
>
> Secondary sources: PDB-101 Molecule of the Month “Insulin” and “Ribosome” (https://pdb101.rcsb.org/motm/14, https://pdb101.rcsb.org/motm/121).
>
> Deliberate simplifications
> - Scales change through successive zooms, and timings are slowed down or sped up (the factor is shown on screen).
> - Amino-acid chains are drawn 3 to 4 times longer than the scale bar implies (in reality, ≈ 0.38 nm from one amino acid to the next), for readability.
> - The cytoplasm is emptied out for clarity. One ribosome reads the mRNA, whereas in reality several read it at once (a polysome).
> - Several players are grouped or not drawn. For example, the DNA is actually opened by the factor TFIIH.
> - Cap, splicing and poly(A) tail are shown one after another, although in reality they overlap during transcription.
> - Only the SRP route during translation is shown. Some preproinsulin enters the ER after translation, by a Sec62-dependent route.
> - The signal peptide is shown being cut after translation ends: for such a short protein, it can hardly happen earlier; for longer proteins, it often happens during translation.
> - No structure of native proinsulin exists: its shape is stylized, based on insulin (1MSO).
> - The disulfide-bond order is the most frequent one seen in vitro, not a fixed sequence. The order of the two cuts is the usual one in humans, not the only one.
> - Only PC1/3 and carboxypeptidase E are shown. PC2 belongs to a model established in mice and disputed in humans.
> - Colors are conventional.

### Tags

insulin, how insulin is made, insulin synthesis, protein synthesis, DNA, messenger RNA, mRNA, transcription, translation, ribosome, transfer RNA, genetic code, splicing, beta cell, pancreas, endoplasmic reticulum, Golgi apparatus, proinsulin, C-peptide, disulfide bonds, cell biology, biology, 3D animation, Three.js, science explained, Claude

### Thumbnail concepts

1. **(preferred) Your insulin factory**, *t* ≈ 262 s (or 241 s): the ribosome on the mRNA, teal large subunit and blue small subunit, grey chain in the tunnel. It's the only frame that reads as a “machine” at 160 px wide. Frame without labels or sequence strip. Ribosome in the right two-thirds, slightly enlarged. Three words on the left, “YOUR INSULIN FACTORY”, heavy white with a dark outline.
2. **(test variant) Gene to insulin**, *t* = 2 s: the whole beta cell (blue nucleus, purple Golgi, orange granules). Cell centered, slightly right. Text “FROM GENE TO INSULIN” in white on navy; contrast comes from the cluster of orange granules.
3. **(variant) Read in 3 letters**, *t* = 241 s: the Met–Ala bond, two magenta tRNAs, the peptidyl-transferase sphere. Tight crop on the two tRNAs, slightly from below. Text “READ IN 3 LETTERS” in warm yellow on teal, dark outline.
4. **(variant, former favorite) The hexamer**, *t* = 500 s: insulin hexamer, 12 chains and 2 Zn²⁺, cropped very tight (it fills only a quarter of the original width). Text “MADE BEFORE THE MEAL”. Test only: at small sizes the hexamer turns into an orange blob.
5. **(test variant, `insuline-en-variante-2`) Mostly made before the meal**, *t* = 2 s: the whole beta cell, shifted right. Text on the dark background, on the left: “MOSTLY MADE | BEFORE THE MEAL” (white, then yellow), as nuanced as the video (≈ 80% of the stock). (`--t 2 --text "MOSTLY MADE|BEFORE THE MEAL" --variant b --zoom 0.95 --dx -0.34`)

---

## 3. Short « ribosome », français

**Langue** : français. **Catégorie** : Éducation. **Format** : vertical, 9:16, ≈ 39 s.

### Titres candidats

1. Cette machine en vous lit des mots de 3 lettres #shorts
2. Le code de l’insuline, lu trois lettres à la fois
3. Aucun ARNt ne lit ce mot : le codon stop

### Description

> Dans les cellules bêta de votre pancréas, un ribosome lit l’ARN messager de l’insuline en mots de trois lettres, les codons.
> Il essaie des ARNt, refuse les mauvais… et s’arrête sur un mot qu’aucun ARNt ne lit.
>
> Extrait de la visite 3D « De l’ADN à l’insuline ». Vidéo complète : {{VIDEO_LONGUE}}
>
> **Comment c’est fait** : réalisé avec Claude (Anthropic). Visite 3D en Three.js ; code, textes, revues scientifiques et esthétiques menées par des agents Claude. Voix française : Voxtral (Mistral AI), licence CC BY-NC 4.0 — vidéo non monétisée ; générée localement avec Écurie. Dépôt : {{DEPOT}} · Version interactive : {{SITE}}
>
> **Sources** : NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3) ; UniProt P01308 (https://www.uniprot.org/uniprotkb/P01308) ; Ingolia et al. 2011, Cell, PMID 22056041 ; Holm et al. 2023, Nature, PMID 37020024 ; Brown et al. 2015, Nature, PMID 26245381. Liste complète dans la description de la vidéo longue et dans le dossier scientifique : https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
> **Simplifications assumées** : action ralentie (facteur affiché) ; un seul ribosome ; peu d’ARNt rejetés montrés ; GTP et facteurs en partie non dessinés.
> *Contenu éducatif, pas un avis médical.*
>
> #shorts #SVT #biologie

**Mots-clés** : ribosome, codon, ARN messager, ARNt, traduction, code génétique, codon stop, insuline, synthèse des protéines, biologie, SVT, shorts

**Couverture** : *t* = 241 s, la liaison peptidique (deux ARNt magenta, sphère du centre peptidyl-transférase) : plus lisible en vertical que le rejet d'ARNt de 228 s. Texte « DES MOTS DE 3 LETTRES » en jaune sur le vert d'eau de la grande sous-unité.

**Commentaire épinglé** : voir `cta` dans `shorts.json`.

---

## 4. Short « ribosome », anglais

**Language**: English. **Category**: Education. **Format**: vertical, 9:16, ≈ 37 s.

### Candidate titles

1. This Machine in Your Cells Reads 3-Letter Words #shorts
2. Reading Insulin's Code, Three Letters at a Time
3. The Word No tRNA Can Read: the Stop Codon

### Description

> Inside the beta cells of your pancreas, a ribosome reads insulin's messenger RNA in three-letter words called codons.
> It tries out tRNAs, rejects the wrong ones… and stops at a word no tRNA can read.
>
> Clip from the 3D tour “From DNA to Insulin”. Full video: {{VIDEO_LONGUE}}
>
> **How it was made**: made with Claude (Anthropic). 3D tour built with Three.js; code, texts, and scientific and visual reviews by Claude agents. English voice: Kokoro-82M (Apache-2.0), generated locally with Écurie. Repository: {{DEPOT}} · Interactive version: {{SITE}}
>
> **Sources**: NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3); UniProt P01308 (https://www.uniprot.org/uniprotkb/P01308); Ingolia et al. 2011, Cell, PMID 22056041; Holm et al. 2023, Nature, PMID 37020024; Brown et al. 2015, Nature, PMID 26245381. Full list in the long video's description and in the science dossier (in French): https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
> **Deliberate simplifications**: slowed-down action (factor shown); a single ribosome; few rejected tRNAs shown; GTP and some factors not drawn.
> *Educational content, not medical advice.*
>
> #shorts #biology #ribosome

**Tags**: ribosome, codon, messenger RNA, tRNA, translation, genetic code, stop codon, insulin, protein synthesis, biology, shorts

**Cover frame**: *t* = 241 s, the peptide bond (two magenta tRNAs, peptidyl-transferase sphere): reads better in vertical than the 228 s rejection. Text “THREE-LETTER WORDS” in yellow on the teal large subunit.

**Pinned comment**: see `cta` in `shorts.json`.

---

## 5. Short « origami », français

**Langue** : français. **Catégorie** : Éducation. **Format** : vertical, 9:16, ≈ 47 s.

### Titres candidats

1. L’insuline a 2 chaînes… mais naît en une seule #shorts
2. 1 chaîne, 3 ponts, 2 coupes : voilà l’insuline
3. L’origami de l’insuline, en 3D

### Description

> L’insuline est faite de deux chaînes… mais elle naît en une seule, la proinsuline.
> Trois ponts de soufre la verrouillent, puis deux coupes en retirent le peptide C.
>
> Extrait de la visite 3D « De l’ADN à l’insuline ». Vidéo complète : {{VIDEO_LONGUE}}
>
> **Comment c’est fait** : réalisé avec Claude (Anthropic). Visite 3D en Three.js ; code, textes, revues scientifiques et esthétiques menées par des agents Claude. Voix française : Voxtral (Mistral AI), licence CC BY-NC 4.0 — vidéo non monétisée ; générée localement avec Écurie. Dépôt : {{DEPOT}} · Version interactive : {{SITE}}
>
> **Sources** : UniProt P01308 (ponts disulfure, https://www.uniprot.org/uniprotkb/P01308) ; PDB 1MSO (https://www.rcsb.org/structure/1MSO) ; Liu et al. 2018, PMID 30230185 ; Ramzy et al. 2020, PMID 32291281 ; Germanos et al. 2021, PMID 34436456 ; Sizonenko et al. 1993, PMID 8495816. Liste complète dans la description de la vidéo longue et dans le dossier scientifique : https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
> **Simplifications assumées** : forme de la proinsuline stylisée (aucune structure native connue) ; ordre des ponts établi in vitro, non strict ; une seule PDI, une seule PC1/3 ; durées accélérées (facteur affiché) ; « deux coupes » compte les coupures de PC1/3, pas les acides aminés basiques retirés ensuite par la carboxypeptidase E.
> *Contenu éducatif, pas un avis médical.*
>
> #shorts #SVT #insuline

**Mots-clés** : insuline, proinsuline, peptide C, pont disulfure, repliement des protéines, PC1/3, granule de sécrétion, biologie, SVT, shorts

**Couverture** : *t* = 418 s, la proinsuline repliée, avec la longue boucle lilas du peptide C et les cystéines jaunes : la plus forte des trois couvertures. Cadrage vertical : la boucle entière en haut, le cœur replié en bas, le sujet sur environ 60 % de la hauteur. Texte sur trois lignes, en jaune comme les autres couvertures, sur le fond vide : « 2 CHAÎNES, | NÉES | D’UNE SEULE », avec la virgule de l'incrustation d'accroche et l'apostrophe typographique (`--text "2 CHAÎNES,|NÉES|D’UNE SEULE"`).

**Commentaire épinglé** : voir `cta` dans `shorts.json`.

---

## 6. Short « origami », anglais

**Language**: English. **Category**: Education. **Format**: vertical, 9:16, ≈ 45 s.

### Candidate titles

1. Insulin Has Two Chains… But Starts as One #shorts
2. 1 Chain, 3 Bridges, 2 Cuts: That's Insulin
3. Insulin's Molecular Origami, in 3D

### Description

> Insulin is made of two chains… but it starts out as one, proinsulin.
> Three sulfur bridges lock it into shape, then two cuts remove the C-peptide.
>
> Clip from the 3D tour “From DNA to Insulin”. Full video: {{VIDEO_LONGUE}}
>
> **How it was made**: made with Claude (Anthropic). 3D tour built with Three.js; code, texts, and scientific and visual reviews by Claude agents. English voice: Kokoro-82M (Apache-2.0), generated locally with Écurie. Repository: {{DEPOT}} · Interactive version: {{SITE}}
>
> **Sources**: UniProt P01308 (disulfide bonds, https://www.uniprot.org/uniprotkb/P01308); PDB 1MSO (https://www.rcsb.org/structure/1MSO); Liu et al. 2018, PMID 30230185; Ramzy et al. 2020, PMID 32291281; Germanos et al. 2021, PMID 34436456; Sizonenko et al. 1993, PMID 8495816. Full list in the long video's description and in the science dossier (in French): https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
> **Deliberate simplifications**: stylized proinsulin shape (no native structure is known); bridge order established in vitro, not strict; a single PDI and a single PC1/3; sped-up timings (factor shown); “two cuts” counts the PC1/3 cuts, not the basic amino acids then trimmed by carboxypeptidase E.
> *Educational content, not medical advice.*
>
> #shorts #insulin #biology

**Tags**: insulin, proinsulin, C-peptide, disulfide bridge, sulfur bridge, protein folding, PC1/3, secretory granule, biology, shorts

**Cover frame**: *t* = 418 s, folded proinsulin, with the long lilac C-peptide loop and the yellow cysteines. Vertical crop: the whole loop at the top, the folded core below, the subject over about 60% of the height. Text in yellow like the other covers, on the empty background: “TWO CHAINS, | BORN AS ONE”.

**Pinned comment**: see `cta` in `shorts.json`.

---

## 7. Short « noyau », français

**Langue** : français. **Catégorie** : Éducation. **Format** : vertical, 9:16, ≈ 42 s.

### Titres candidats

1. Ce gène ne sort jamais du noyau. Ses ordres, si. #shorts
2. Comment le message du gène de l’insuline sort du noyau
3. Le voyage de l’ARN messager, en 3D

### Description

> Le gène de l’insuline ne quitte jamais le noyau. Alors comment ses instructions en sortent-elles ?
> Par une copie : l’ARN messager, retouché puis exporté par un pore nucléaire.
>
> Extrait de la visite 3D « De l’ADN à l’insuline ». Vidéo complète : {{VIDEO_LONGUE}}
>
> **Comment c’est fait** : réalisé avec Claude (Anthropic). Visite 3D en Three.js ; code, textes, revues scientifiques et esthétiques menées par des agents Claude. Voix française : Voxtral (Mistral AI), licence CC BY-NC 4.0 — vidéo non monétisée ; générée localement avec Écurie. Dépôt : {{DEPOT}} · Version interactive : {{SITE}}
>
> **Sources** : NCBI Gene 3630 (https://www.ncbi.nlm.nih.gov/gene/3630) ; NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3) ; Grünwald & Singer 2010, Nature, PMID 20844488 ; Martin et al. 2013, Cell Rep, PMID 24035393 ; Ashkenazy-Titelman et al. 2022, Nat Commun, PMID 36202822. Liste complète dans la description de la vidéo longue et dans le dossier scientifique : https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
> **Simplifications assumées** : une partie seulement de la transcription est montrée ; épissage et export ralentis ou accélérés (facteur affiché) ; pore vu en coupe ; trajet jusqu’au pore raccourci (5 à 40 min en réalité) ; durée de la traversée (≈ 180 ms) mesurée sur l’ARNm de la β-actine.
> *Contenu éducatif, pas un avis médical.*
>
> #shorts #SVT #ADN

**Mots-clés** : ADN, noyau, gène, ARN messager, transcription, épissage, pore nucléaire, gène de l'insuline, biologie, SVT, shorts

**Couverture** : *t* = 148,5 s, la mRNP traverse le pore nucléaire, coiffe en tête, entre les deux anneaux du pore. Cadrage vertical sur l'axe du pore. Cadrage resserré : la mRNP occupe environ la moitié de la hauteur. Texte sur trois lignes, en jaune, en haut, au-dessus des filaments du pore : « CE N’EST PAS | LE GÈNE : | SA COPIE » (`--text "CE N’EST PAS|LE GÈNE :|SA COPIE" --zoom 1.05 --dy -0.16`) ; il désigne ce qu'on voit, la copie qui sort.

**Commentaire épinglé** : voir `cta` dans `shorts.json`.

---

## 8. Short « noyau », anglais

**Language**: English. **Category**: Education. **Format**: vertical, 9:16, ≈ 40 s.

### Candidate titles

1. This Gene Never Leaves the Nucleus. Its Message Does. #shorts
2. How the Insulin Gene's Message Escapes the Nucleus
3. The Journey of a Messenger RNA, in 3D

### Description

> The insulin gene never leaves the nucleus. So how do its instructions get out?
> With a copy: messenger RNA, edited and then exported through a nuclear pore.
>
> Clip from the 3D tour “From DNA to Insulin”. Full video: {{VIDEO_LONGUE}}
>
> **How it was made**: made with Claude (Anthropic). 3D tour built with Three.js; code, texts, and scientific and visual reviews by Claude agents. English voice: Kokoro-82M (Apache-2.0), generated locally with Écurie. Repository: {{DEPOT}} · Interactive version: {{SITE}}
>
> **Sources**: NCBI Gene 3630 (https://www.ncbi.nlm.nih.gov/gene/3630); NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3); Grünwald & Singer 2010, Nature, PMID 20844488; Martin et al. 2013, Cell Rep, PMID 24035393; Ashkenazy-Titelman et al. 2022, Nat Commun, PMID 36202822. Full list in the long video's description and in the science dossier (in French): https://github.com/julien-riel/3d-protein/blob/main/docs/SCIENCE.md
> **Deliberate simplifications**: only part of the transcription is shown; splicing and export slowed or sped up (factor shown); pore shown cut open; the trip to the pore is shortened (5 to 40 min in reality); the crossing time (≈ 180 ms) was measured on β-actin mRNA.
> *Educational content, not medical advice.*
>
> #shorts #DNA #biology

**Tags**: DNA, nucleus, gene, messenger RNA, transcription, splicing, nuclear pore, insulin gene, biology, shorts

**Cover frame**: *t* = 148.5 s, the mRNP crossing the nuclear pore cap first, between the pore's two rings. Vertical crop along the pore axis. Tighter crop: the mRNP fills about half the height. Text on two lines, in yellow, at the top, above the pore filaments: “NOT THE GENE: | ITS COPY” (`--text "NOT THE GENE:|ITS COPY" --zoom 1.05 --dy -0.16`); it names what is on screen, the copy leaving.

**Pinned comment**: see `cta` in `shorts.json`.
