# Fiches YouTube

Six vidéos : la vidéo longue en français et en anglais, puis trois Shorts, chacun en deux langues.

Champs à remplir plus tard :

- `{{CHAPITRES}}` : horodatages des chapitres, calculés au montage. Les titres sont les `chapterTitle` de `narration.*.json`.
- `{{DEPOT}}` : lien du dépôt.
- `{{SITE}}` : lien de la version interactive.
- `{{VIDEO_LONGUE}}` : lien de la vidéo longue dans la même langue (Shorts seulement).

Pour toutes les vidéos, la catégorie YouTube est « Éducation » (Education, ID 27). Les miniatures sont extraites de la piste au temps *t* (en secondes), avec les panneaux d'interface masqués.

---

## 1. Vidéo longue, français

**Langue** : français (titre, description, audio et sous-titres).
**Catégorie** : Éducation.

### Titres candidats (le préféré en premier)

1. Comment vos cellules fabriquent l'insuline, du gène à l'hormone
2. De l'ADN à l'insuline : une visite en 3D au cœur d'une cellule
3. 110 acides aminés, 3 ponts, 2 coupes : la naissance de l'insuline

### Description

> Après un repas, votre pancréas libère de l'insuline… surtout fabriquée avant ce repas.
> Suivez cette fabrication en 3D, du gène INS jusqu'à l'hormone mise en réserve.
>
> Dans le noyau d'une cellule β, le gène de l'insuline est copié en ARN messager, puis retouché (coiffe, épissage, queue poly(A)) et exporté par un pore nucléaire. Dans le cytoplasme, un ribosome lit ce message codon par codon et assemble une chaîne de 110 acides aminés, la préproinsuline. Son peptide signal la conduit au réticulum endoplasmique. Là, elle se replie et se verrouille par trois ponts disulfure. Dans les granules de sécrétion, deux coupes retirent enfin le peptide C : il reste l'insuline, stockée en hexamères autour d'ions zinc jusqu'à la prochaine hausse de la glycémie.
>
> **Chapitres**
> {{CHAPITRES}}
>
> **Comment c'est fait**
> Cette vidéo a été réalisée avec Claude (Anthropic). La visite 3D est programmée en Three.js. Le code, les textes et cette narration ont été écrits par Claude. Des agents Claude ont mené les revues scientifiques et esthétiques de chaque étape, en vérifiant contre les sources ci-dessous. La voix est une voix de synthèse locale. Chaque image est rendue depuis la visite interactive, qui affiche à l'écran les facteurs de ralenti et d'accélération.
> Dépôt : {{DEPOT}}
> Version interactive, à explorer à votre rythme (en français et en anglais) : {{SITE}}
>
> **Sources**
> *Séquences et bases de données*
> - Gène INS, NCBI Gene 3630 : https://www.ncbi.nlm.nih.gov/gene/3630
> - ARNm de référence NM_000207.3 : https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3
> - Préproinsuline NP_000198.1 : https://www.ncbi.nlm.nih.gov/protein/NP_000198.1
> - UniProt P01308 (INS_HUMAN) : https://www.uniprot.org/uniprotkb/P01308
>
> *Structures 3D (RCSB PDB, domaine public CC0)*
> - 1MSO, insuline humaine T6, Smith, Pangborn & Blessing 2003, Acta Cryst D 59:474–482 : https://www.rcsb.org/structure/1MSO
> - 2KQP, analogue de la proinsuline (ce n'est pas la forme native), Yang et al. 2010, J Biol Chem 285:7847–7851 : https://www.rcsb.org/structure/2KQP
> - Pour les tailles : 6QZP (ribosome humain), 5FLM (ARN polymérase II), 1EHZ (ARNt), 1KX5 (nucléosome), sur https://www.rcsb.org/structure/ suivi de l'identifiant
>
> *Articles (PubMed : https://pubmed.ncbi.nlm.nih.gov/ suivi du PMID)*
> - Liu et al. 2018, Diabetes Obes Metab, biosynthèse et repliement de la proinsuline : PMID 30230185
> - Ramzy, Asadi & Kieffer 2020, Diabetes, PC1/3 et non PC2 dans la cellule β humaine : PMID 32291281
> - Germanos et al. 2021, Metabolites, l'intérieur du granule : PMID 34436456
> - Omar-Hmeadi & Idevall-Hagren 2021, Cell Mol Life Sci, maturation des granules : PMID 33146746
> - Sizonenko et al. 1993, Diabetes, ordre des coupures dans des îlots humains : PMID 8495816
> - Evans-Molina et al. 2007, Diabetes, transcription du gène INS et glucose : PMID 17327454
> - Rorsman & Ashcroft 2018, Physiol Rev, sécrétion d'insuline : PMID 29212789
> - Rorsman & Renström 2003, Diabetologia, granules et exocytose : PMID 12879249
> - Jonkers, Kwak & Lis 2014, eLife, vitesse de l'ARN polymérase II : PMID 24843027
> - Rasmussen & Lis 1993, PNAS, formation de la coiffe : PMID 8367444
> - Martin et al. 2013, Cell Rep, durée de l'épissage : PMID 24035393
> - Grünwald & Singer 2010, Nature, traversée du pore nucléaire : PMID 20844488
> - Mor et al. 2010, Nat Cell Biol, trajet de l'ARNm jusqu'au pore : PMID 20453848
> - Ashkenazy-Titelman et al. 2022, Nat Commun, export de l'extrémité 5′ en tête : PMID 36202822
> - Meinnel et al. 1992, Nucleic Acids Res, reconnaissance de l'anticodon par la MetRS : PMID 1408786
> - Torres et al. 2015, Nucleic Acids Res, inosine des ARNt humains : PMID 25916855, DOI 10.1093/nar/gkv277
> - Hinnebusch 2014, Annu Rev Biochem, initiation et balayage : PMID 24499181
> - Wang et al. 2022, Cell, vitesse du balayage : PMID 36334590
> - Kozak 1987, Nucleic Acids Res, contexte de l'AUG : PMID 3313277
> - Ingolia, Lareau & Weissman 2011, Cell, vitesse d'élongation (≈ 5,6 acides aminés/s) : PMID 22056041
> - Holm et al. 2023, Nature, décodage chez l'humain : PMID 37020024
> - Halic et al. 2004, Nature, la SRP et la pause de l'élongation : PMID 14985753
> - Connolly, Rapiejko & Gilmore 1991, Science, transfert de la SRP au translocon : PMID 1851576
> - Voorhees & Hegde 2016, Science, ouverture de Sec61 par le peptide signal : PMID 26721998
> - Lakkaraju et al. 2012, Mol Biol Cell, translocation de la préproinsuline et Sec62 : PMID 22648169
> - Brown et al. 2015, Nature, terminaison (eRF1, eRF3) : PMID 26245381
> - Pisarev et al. 2010, Mol Cell, recyclage du ribosome (ABCE1) : PMID 20122402
> - Liaci & Förster 2021, Int J Mol Sci, peptides signal et signal peptidase : PMID 34769302
> - Autin et al. 2022, QRB Discovery, modèle 3D du granule : PMID 37529283
>
> *Sources secondaires* : Wikipédia, « Polyadenylation » (longueur de la queue poly(A) à l'ajout, ≈ 250 A) ; PDB-101, Molecule of the Month « Insulin » et « Ribosome » (https://pdb101.rcsb.org/motm/14, https://pdb101.rcsb.org/motm/121).
> Le dossier scientifique complet, avec toutes les références, est dans le dépôt (docs/SCIENCE.md).
>
> **Simplifications assumées**
> - Les échelles changent par zooms successifs ; les durées sont ralenties ou accélérées (facteur affiché à l'écran).
> - Le cytoplasme est dépeuplé pour la lisibilité, et un seul ribosome lit l'ARNm, alors qu'en réalité plusieurs le lisent à la fois (polysome).
> - Plusieurs acteurs sont regroupés ou non dessinés. Par exemple, l'ouverture de l'ADN est en réalité faite par le facteur TFIIH.
> - Coiffe, épissage et queue poly(A) sont montrés l'un après l'autre ; en réalité, ils se chevauchent pendant la transcription.
> - Seule la voie de la SRP, pendant la traduction, est montrée. Une partie de la préproinsuline entre dans le réticulum après la traduction, par une voie qui dépend de Sec62.
> - Aucune structure de la proinsuline native n'existe : sa forme est stylisée, d'après l'insuline (1MSO).
> - L'ordre des ponts disulfure est l'ordre le plus fréquent observé in vitro, pas un ordre strict.
> - Seules PC1/3 et la carboxypeptidase E sont montrées. PC2 relève d'un modèle établi chez la souris et contesté chez l'humain.
> - Les couleurs sont conventionnelles.
>
> *Contenu éducatif, pas un avis médical. Pour toute question sur votre santé, adressez-vous à un professionnel de santé.*
>
> #insuline #biologie #ADN

### Mots-clés

insuline, synthèse de l'insuline, ADN, ARN messager, ARNm, transcription, traduction, synthèse des protéines, ribosome, ARN de transfert, épissage, cellule bêta, pancréas, réticulum endoplasmique, appareil de Golgi, proinsuline, peptide C, ponts disulfure, biologie cellulaire, SVT, lycée, animation 3D, Three.js, vulgarisation scientifique, Claude

### Concepts de miniature

1. **(préféré) L'usine à insuline**, *t* = 500 s (hexamère d'insuline, 12 chaînes et 2 Zn²⁺). Cadrage serré : l'hexamère occupe les deux tiers droits, avec la lueur des ions zinc au centre optique. Texte en deux lignes à gauche, « L'USINE À INSULINE », en blanc très gras sur le fond brun-noir. Le contraste vient des perles orange (chaîne B) et vertes (chaîne A) sur le fond sombre ; ajouter un léger halo jaune derrière le texte.
2. **Lu en 3 lettres**, *t* = 241 s (liaison Met–Ala : deux ARNt magenta, sphère du centre peptidyl-transférase). Cadrage sur les deux ARNt et le point de liaison, en légère contre-plongée. Texte « LU EN 3 LETTRES » en jaune chaud sur le vert d'eau de la grande sous-unité, avec un contour sombre.
3. **Du gène à l'hormone**, *t* = 2 s (cellule β entière : noyau bleu, Golgi violet, granules orange). Cellule centrée, un peu décalée à droite. Texte « DU GÈNE À L'HORMONE » en blanc sur le bleu nuit. Le contraste vient des granules orange en grappe.

---

## 2. Vidéo longue, anglais

**Language**: English (title, description, audio and captions).
**Category**: Education.

### Candidate titles (preferred first)

1. How Your Cells Make Insulin, From Gene to Hormone
2. DNA to Insulin: A 3D Journey Inside a Pancreas Cell
3. 110 Amino Acids, 3 Bonds, 2 Cuts: How Insulin Is Born

### Description

> After a meal, your pancreas releases insulin… most of it made before you sat down to eat.
> Watch how it's built in 3D, from the INS gene to the stored hormone.
>
> Inside the nucleus of a β cell, the insulin gene is copied into messenger RNA, then edited (cap, splicing, poly(A) tail) and exported through a nuclear pore. In the cytoplasm, a ribosome reads the message codon by codon and assembles a chain of 110 amino acids: preproinsulin. Its signal peptide steers it to the endoplasmic reticulum, where it folds and locks itself with three disulfide bonds. In secretory granules, two cuts finally remove the C-peptide. What's left is insulin, stored as hexamers around zinc ions until blood glucose rises again.
>
> **Chapters**
> {{CHAPITRES}}
>
> **How it was made**
> This video was made with Claude (Anthropic). The 3D tour is built with Three.js. Claude wrote the code, the on-screen texts and this narration. Claude agents ran the scientific and visual reviews of every step, checking against the sources below. The voice is a local text-to-speech voice. Every frame is rendered from the interactive tour, which shows slow-motion and speed-up factors on screen.
> Repository: {{DEPOT}}
> Interactive version, to explore at your own pace (English and French): {{SITE}}
>
> **Sources**
> *Sequences and databases*
> - INS gene, NCBI Gene 3630: https://www.ncbi.nlm.nih.gov/gene/3630
> - Reference mRNA NM_000207.3: https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3
> - Preproinsulin NP_000198.1: https://www.ncbi.nlm.nih.gov/protein/NP_000198.1
> - UniProt P01308 (INS_HUMAN): https://www.uniprot.org/uniprotkb/P01308
>
> *3D structures (RCSB PDB, public domain CC0)*
> - 1MSO, human T6 insulin, Smith, Pangborn & Blessing 2003, Acta Cryst D 59:474–482: https://www.rcsb.org/structure/1MSO
> - 2KQP, a proinsulin analogue (not the native form), Yang et al. 2010, J Biol Chem 285:7847–7851: https://www.rcsb.org/structure/2KQP
> - For sizes: 6QZP (human ribosome), 5FLM (RNA polymerase II), 1EHZ (tRNA), 1KX5 (nucleosome), at https://www.rcsb.org/structure/ followed by the ID
>
> *Papers (PubMed: https://pubmed.ncbi.nlm.nih.gov/ followed by the PMID)*
> - Liu et al. 2018, Diabetes Obes Metab, proinsulin biosynthesis and folding: PMID 30230185
> - Ramzy, Asadi & Kieffer 2020, Diabetes, PC1/3, not PC2, in human β cells: PMID 32291281
> - Germanos et al. 2021, Metabolites, inside the insulin granule: PMID 34436456
> - Omar-Hmeadi & Idevall-Hagren 2021, Cell Mol Life Sci, granule maturation: PMID 33146746
> - Sizonenko et al. 1993, Diabetes, order of cleavages in human islets: PMID 8495816
> - Evans-Molina et al. 2007, Diabetes, INS gene transcription and glucose: PMID 17327454
> - Rorsman & Ashcroft 2018, Physiol Rev, insulin secretion: PMID 29212789
> - Rorsman & Renström 2003, Diabetologia, granules and exocytosis: PMID 12879249
> - Jonkers, Kwak & Lis 2014, eLife, RNA polymerase II speed: PMID 24843027
> - Rasmussen & Lis 1993, PNAS, cap formation: PMID 8367444
> - Martin et al. 2013, Cell Rep, splicing time: PMID 24035393
> - Grünwald & Singer 2010, Nature, crossing the nuclear pore: PMID 20844488
> - Mor et al. 2010, Nat Cell Biol, mRNA travel to the pore: PMID 20453848
> - Ashkenazy-Titelman et al. 2022, Nat Commun, 5′-first export: PMID 36202822
> - Meinnel et al. 1992, Nucleic Acids Res, anticodon recognition by MetRS: PMID 1408786
> - Torres et al. 2015, Nucleic Acids Res, inosine in human tRNAs: PMID 25916855, DOI 10.1093/nar/gkv277
> - Hinnebusch 2014, Annu Rev Biochem, initiation and scanning: PMID 24499181
> - Wang et al. 2022, Cell, scanning speed: PMID 36334590
> - Kozak 1987, Nucleic Acids Res, AUG context: PMID 3313277
> - Ingolia, Lareau & Weissman 2011, Cell, elongation rate (≈ 5.6 amino acids/s): PMID 22056041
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
> *Secondary sources*: Wikipedia, “Polyadenylation” (poly(A) tail length when added, ≈ 250 A); PDB-101 Molecule of the Month “Insulin” and “Ribosome” (https://pdb101.rcsb.org/motm/14, https://pdb101.rcsb.org/motm/121).
> The full science dossier, with every reference, is in the repository (docs/SCIENCE.md, in French).
>
> **Deliberate simplifications**
> - Scales change through successive zooms, and timings are slowed down or sped up (the factor is shown on screen).
> - The cytoplasm is emptied out for clarity. One ribosome reads the mRNA, whereas in reality several read it at once (a polysome).
> - Several players are grouped or not drawn. For example, the DNA is actually opened by the factor TFIIH.
> - Cap, splicing and poly(A) tail are shown one after another, although in reality they overlap during transcription.
> - Only the SRP route during translation is shown. Some preproinsulin enters the ER after translation, by a Sec62-dependent route.
> - No structure of native proinsulin exists: its shape is stylized, based on insulin (1MSO).
> - The disulfide-bond order is the most frequent one seen in vitro, not a fixed sequence.
> - Only PC1/3 and carboxypeptidase E are shown. PC2 belongs to a model established in mice and disputed in humans.
> - Colors are conventional.
>
> *Educational content, not medical advice. For any question about your health, talk to a healthcare professional.*
>
> #insulin #biology #DNA

### Tags

insulin, how insulin is made, insulin synthesis, DNA, messenger RNA, mRNA, transcription, translation, protein synthesis, ribosome, transfer RNA, splicing, beta cell, pancreas, endoplasmic reticulum, Golgi apparatus, proinsulin, C-peptide, disulfide bonds, cell biology, biology, 3D animation, Three.js, science explained, Claude

### Thumbnail concepts

1. **(preferred) The insulin factory**, *t* = 500 s (insulin hexamer, 12 chains and 2 Zn²⁺). Tight crop: the hexamer fills the right two-thirds, with the zinc glow at the optical center. Two lines of text on the left, “THE INSULIN FACTORY”, in heavy white on the brown-black background. Contrast comes from the orange (B chain) and green (A chain) beads on dark; add a soft yellow glow behind the text.
2. **Read in 3 letters**, *t* = 241 s (Met–Ala bond: two magenta tRNAs, peptidyl-transferase center sphere). Crop on the two tRNAs and the bond point, slightly from below. Text “READ IN 3 LETTERS” in warm yellow over the teal large subunit, with a dark outline.
3. **Gene to hormone**, *t* = 2 s (whole β cell: blue nucleus, purple Golgi, orange granules). Cell centered, slightly right. Text “GENE TO HORMONE” in white on navy. Contrast comes from the cluster of orange granules.

---

## 3. Short « ribosome », français

**Langue** : français. **Catégorie** : Éducation. **Format** : vertical, 9:16, ≈ 44 s.

### Titres candidats

1. Votre ribosome lit en mots de 3 lettres #shorts
2. Le code de l'insuline, lu trois lettres à la fois
3. Aucun ARNt ne lit ce mot : le codon stop

### Description

> Un ribosome lit l'ARN messager de l'insuline en mots de trois lettres, les codons.
> Il essaie des ARNt, refuse les mauvais… et s'arrête sur un mot que personne ne lit.
>
> Extrait de la visite 3D « De l'ADN à l'insuline ». Vidéo complète : {{VIDEO_LONGUE}}
> Chapitres : sans objet (Short).
>
> **Comment c'est fait** : réalisé avec Claude (Anthropic). Visite 3D en Three.js ; code, textes, revues scientifiques et esthétiques menées par des agents Claude ; voix de synthèse locale. Dépôt : {{DEPOT}} · Version interactive : {{SITE}}
>
> **Sources** : NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3) ; UniProt P01308 (https://www.uniprot.org/uniprotkb/P01308) ; Ingolia et al. 2011, Cell, PMID 22056041 ; Holm et al. 2023, Nature, PMID 37020024 ; Brown et al. 2015, Nature, PMID 26245381. Liste complète dans la description de la vidéo longue et dans docs/SCIENCE.md.
> **Simplifications assumées** : action ralentie (facteur affiché) ; un seul ribosome ; peu d'ARNt rejetés montrés ; GTP et facteurs en partie non dessinés.
> *Contenu éducatif, pas un avis médical.*
>
> #shorts #biologie #ribosome

**Mots-clés** : ribosome, codon, ARN messager, ARNt, traduction, codon stop, insuline, biologie, SVT, shorts

**Miniature (image de couverture)** : *t* = 228 s, un ARNt rejeté au-dessus du codon GCC, avec l'étiquette « appariement incomplet ». Cadrage vertical centré sur le site A. Texte « 3 LETTRES » en jaune sur le vert d'eau de la grande sous-unité.

---

## 4. Short « ribosome », anglais

**Language**: English. **Category**: Education. **Format**: vertical, 9:16, ≈ 45 s.

### Candidate titles

1. Your Ribosomes Read in 3-Letter Words #shorts
2. Reading Insulin's Code, Three Letters at a Time
3. The Word No tRNA Can Read: the Stop Codon

### Description

> A ribosome reads insulin's messenger RNA in three-letter words called codons.
> It tries out tRNAs, rejects the wrong ones… and stops at a word nobody reads.
>
> Clip from the 3D tour “From DNA to Insulin”. Full video: {{VIDEO_LONGUE}}
> Chapters: not applicable (Short).
>
> **How it was made**: made with Claude (Anthropic). 3D tour built with Three.js; code, texts, and scientific and visual reviews by Claude agents; local text-to-speech voice. Repository: {{DEPOT}} · Interactive version: {{SITE}}
>
> **Sources**: NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3); UniProt P01308 (https://www.uniprot.org/uniprotkb/P01308); Ingolia et al. 2011, Cell, PMID 22056041; Holm et al. 2023, Nature, PMID 37020024; Brown et al. 2015, Nature, PMID 26245381. Full list in the long video's description and in docs/SCIENCE.md.
> **Deliberate simplifications**: slowed-down action (factor shown); a single ribosome; few rejected tRNAs shown; GTP and some factors not drawn.
> *Educational content, not medical advice.*
>
> #shorts #biology #ribosome

**Tags**: ribosome, codon, messenger RNA, tRNA, translation, stop codon, insulin, biology, shorts

**Thumbnail (cover frame)**: *t* = 228 s, a rejected tRNA above the GCC codon, with its “incomplete pairing” label. Vertical crop centered on the A site. Text “3 LETTERS” in yellow on the teal large subunit.

---

## 5. Short « origami », français

**Langue** : français. **Catégorie** : Éducation. **Format** : vertical, 9:16, ≈ 52 s.

### Titres candidats

1. L'insuline naît en une seule chaîne #shorts
2. 1 chaîne, 3 ponts, 2 coupes : voilà l'insuline
3. L'origami de l'insuline, en 3D

### Description

> L'insuline n'est pas fabriquée en deux morceaux : elle naît en une seule chaîne.
> Trois ponts de soufre la verrouillent, puis deux coupes en retirent le peptide C.
>
> Extrait de la visite 3D « De l'ADN à l'insuline ». Vidéo complète : {{VIDEO_LONGUE}}
> Chapitres : sans objet (Short).
>
> **Comment c'est fait** : réalisé avec Claude (Anthropic). Visite 3D en Three.js ; code, textes, revues scientifiques et esthétiques menées par des agents Claude ; voix de synthèse locale. Dépôt : {{DEPOT}} · Version interactive : {{SITE}}
>
> **Sources** : UniProt P01308 (ponts disulfure, https://www.uniprot.org/uniprotkb/P01308) ; PDB 1MSO (https://www.rcsb.org/structure/1MSO) ; Liu et al. 2018, PMID 30230185 ; Ramzy et al. 2020, PMID 32291281 ; Germanos et al. 2021, PMID 34436456 ; Sizonenko et al. 1993, PMID 8495816. Liste complète dans la description de la vidéo longue et dans docs/SCIENCE.md.
> **Simplifications assumées** : forme de la proinsuline stylisée (aucune structure native connue) ; ordre des ponts établi in vitro, non strict ; une seule PDI, une seule PC1/3 ; durées accélérées (facteur affiché).
> *Contenu éducatif, pas un avis médical.*
>
> #shorts #insuline #biologie

**Mots-clés** : insuline, proinsuline, peptide C, pont disulfure, repliement des protéines, PC1/3, granule de sécrétion, biologie, SVT, shorts

**Miniature (image de couverture)** : *t* = 418 s, proinsuline repliée, avec la longue boucle lilas du peptide C et les cystéines jaunes. Cadrage vertical : la boucle en haut, le cœur replié en bas. Texte « 1 CHAÎNE » en blanc sur le fond vert sombre.

---

## 6. Short « origami », anglais

**Language**: English. **Category**: Education. **Format**: vertical, 9:16, ≈ 51 s.

### Candidate titles

1. Insulin Starts Out as ONE Chain #shorts
2. 1 Chain, 3 Bridges, 2 Cuts: That's Insulin
3. Insulin's Molecular Origami, in 3D

### Description

> Insulin isn't built in two pieces: it starts out as a single chain.
> Three sulfur bridges lock it into shape, then two cuts remove the C-peptide.
>
> Clip from the 3D tour “From DNA to Insulin”. Full video: {{VIDEO_LONGUE}}
> Chapters: not applicable (Short).
>
> **How it was made**: made with Claude (Anthropic). 3D tour built with Three.js; code, texts, and scientific and visual reviews by Claude agents; local text-to-speech voice. Repository: {{DEPOT}} · Interactive version: {{SITE}}
>
> **Sources**: UniProt P01308 (disulfide bonds, https://www.uniprot.org/uniprotkb/P01308); PDB 1MSO (https://www.rcsb.org/structure/1MSO); Liu et al. 2018, PMID 30230185; Ramzy et al. 2020, PMID 32291281; Germanos et al. 2021, PMID 34436456; Sizonenko et al. 1993, PMID 8495816. Full list in the long video's description and in docs/SCIENCE.md.
> **Deliberate simplifications**: stylized proinsulin shape (no native structure is known); bond order established in vitro, not strict; a single PDI and a single PC1/3; sped-up timings (factor shown).
> *Educational content, not medical advice.*
>
> #shorts #insulin #biology

**Tags**: insulin, proinsulin, C-peptide, disulfide bond, protein folding, PC1/3, secretory granule, biology, shorts

**Thumbnail (cover frame)**: *t* = 418 s, folded proinsulin, with the long lilac C-peptide loop and the yellow cysteines. Vertical crop: loop at the top, folded core below. Text “ONE CHAIN” in white on the dark green background.

---

## 7. Short « noyau », français

**Langue** : français. **Catégorie** : Éducation. **Format** : vertical, 9:16, ≈ 46 s.

### Titres candidats

1. Votre ADN ne sort jamais du noyau #shorts
2. Comment le gène de l'insuline sort du noyau
3. Le voyage de l'ARN messager, en 3D

### Description

> Votre ADN ne quitte jamais le noyau. Alors comment ses instructions en sortent-elles ?
> Par une copie : l'ARN messager, retouché puis exporté par un pore nucléaire.
>
> Extrait de la visite 3D « De l'ADN à l'insuline ». Vidéo complète : {{VIDEO_LONGUE}}
> Chapitres : sans objet (Short).
>
> **Comment c'est fait** : réalisé avec Claude (Anthropic). Visite 3D en Three.js ; code, textes, revues scientifiques et esthétiques menées par des agents Claude ; voix de synthèse locale. Dépôt : {{DEPOT}} · Version interactive : {{SITE}}
>
> **Sources** : NCBI Gene 3630 (https://www.ncbi.nlm.nih.gov/gene/3630) ; NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3) ; Grünwald & Singer 2010, Nature, PMID 20844488 ; Martin et al. 2013, Cell Rep, PMID 24035393 ; Ashkenazy-Titelman et al. 2022, Nat Commun, PMID 36202822. Liste complète dans la description de la vidéo longue et dans docs/SCIENCE.md.
> **Simplifications assumées** : une partie seulement de la transcription est montrée ; épissage et export ralentis ou accélérés (facteur affiché) ; pore vu en coupe ; trajet jusqu'au pore raccourci (5 à 40 min en réalité).
> *Contenu éducatif, pas un avis médical.*
>
> #shorts #ADN #biologie

**Mots-clés** : ADN, noyau, ARN messager, transcription, épissage, pore nucléaire, gène de l'insuline, biologie, SVT, shorts

**Miniature (image de couverture)** : *t* = 148,5 s, la mRNP traverse le pore nucléaire, coiffe en tête, entre les deux anneaux du pore. Cadrage vertical sur l'axe du pore. Texte « L'ADN RESTE ICI » en blanc sur le bleu nuit, avec une flèche vers le bas, côté noyau.

---

## 8. Short « noyau », anglais

**Language**: English. **Category**: Education. **Format**: vertical, 9:16, ≈ 45 s.

### Candidate titles

1. Your DNA Never Leaves the Nucleus #shorts
2. How the Insulin Gene's Message Escapes the Nucleus
3. The Journey of a Messenger RNA, in 3D

### Description

> Your DNA never leaves the nucleus. So how do its instructions get out?
> With a copy: messenger RNA, edited and then exported through a nuclear pore.
>
> Clip from the 3D tour “From DNA to Insulin”. Full video: {{VIDEO_LONGUE}}
> Chapters: not applicable (Short).
>
> **How it was made**: made with Claude (Anthropic). 3D tour built with Three.js; code, texts, and scientific and visual reviews by Claude agents; local text-to-speech voice. Repository: {{DEPOT}} · Interactive version: {{SITE}}
>
> **Sources**: NCBI Gene 3630 (https://www.ncbi.nlm.nih.gov/gene/3630); NM_000207.3 (https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3); Grünwald & Singer 2010, Nature, PMID 20844488; Martin et al. 2013, Cell Rep, PMID 24035393; Ashkenazy-Titelman et al. 2022, Nat Commun, PMID 36202822. Full list in the long video's description and in docs/SCIENCE.md.
> **Deliberate simplifications**: only part of the transcription is shown; splicing and export slowed or sped up (factor shown); pore shown cut open; the trip to the pore is shortened (5 to 40 min in reality).
> *Educational content, not medical advice.*
>
> #shorts #DNA #biology

**Tags**: DNA, nucleus, messenger RNA, transcription, splicing, nuclear pore, insulin gene, biology, shorts

**Thumbnail (cover frame)**: *t* = 148.5 s, the mRNP crossing the nuclear pore cap first, between the pore's two rings. Vertical crop along the pore axis. Text “DNA STAYS HERE” in white on navy, with a downward arrow on the nucleus side.
