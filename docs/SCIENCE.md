# Dossier scientifique de référence : synthèse de l'insuline humaine, de l'ADN à la protéine mature

> **Statut** : vérité de terrain pour l'animation 3D et pour les revues de rigueur.
> **Rédaction et vérification** : 8 décembre 2026. Les séquences et coordonnées ont été téléchargées des bases (NCBI E-utilities, UniProt REST, RCSB Data API) et recalculées par script, pas recopiées de mémoire.
> **Convention** : chaque fait important porte sa source entre crochets, par exemple [NM_000207.3] ou [PMID 32291281]. La mention **« non vérifié »** signale un fait que je n'ai pas pu confirmer dans une source consultée pendant cette revue : il vient d'un manuel ou de connaissances générales et doit être relu avant d'être affiché comme un fait chiffré.
> **Liste complète des sources** : section 10.

---

## 0. Ce qu'il faut savoir avant de concevoir (synthèse)

1. **La réponse rapide au glucose n'est pas une hausse de l'ARNm mature.** À court terme (≤ 1-2 h), le glucose augmente surtout la **traduction** des ARNm d'insuline déjà présents : environ ×6 en 1 h, sans changement du taux d'ARNm (îlots de rat) [PMID 12928442 ; PMID 6985712 ; PMID 8522057]. **La transcription du gène est, elle aussi, accélérée dès la première heure** : dans des îlots humains, les pré-ARNm d'INS augmentent en moins de 60 min et le recrutement de l'ARN polymérase II au promoteur double, alors que l'ARNm mature n'augmente qu'au bout de 48 h (il est abondant et a une longue demi-vie) [Evans-Molina et al. 2007, PMID 17327454, résumé]. Il ne faut donc pas dire « traduction d'abord, transcription ensuite » : les deux sont accélérées dans la première heure ; seuls les nouveaux ARNm mettent environ deux jours (48 h, îlots humains) à compter. *Les chiffres de traduction viennent d'îlots de rat et de la lignée murine MIN6.* **L'insuline sécrétée après un repas provient surtout de granules déjà fabriqués avant le repas** : chez des volontaires humains, environ 80 % du peptide C libéré pendant les 3,5 h d'une hyperglycémie provoquée par voie orale vient de stocks « anciens », fabriqués avant un marquage isotopique fait 45 min avant le test [PMID 30230185]. **Nuance** : parmi les granules stockés, les plus récents sont libérés de préférence aux plus anciens (îlots de rat) [Rhodes & Halban 1987, PMID 3301864 ; PMID 34436456]. Le message reste : on sécrète des granules déjà fabriqués, puis on reconstitue le stock. Le récit « repas → gène → insuline » doit être présenté comme un **cycle de fabrication et de réapprovisionnement des stocks**, pas comme une réponse immédiate.
2. **Le gène INS est sur le brin moins (−) du chromosome 11.** Si l'animation montre le chromosome dans l'orientation de l'assemblage de référence, l'ARN polymérase avance vers les coordonnées décroissantes, et le brin matrice est le brin « + » de la référence [NC_000011.10].
3. **Le gène compte 3 exons et 2 introns, et le premier intron est dans la 5'UTR.** Il ne coupe donc aucune partie codante. Le second intron coupe le **peptide C**, à l'intérieur du codon 63 (GUG, Val) [NM_000207.3, NG_007114.1, calcul].
4. **Le stop est UAG.** La CDS fait **333 nt avec le stop**, soit 110 codons sens + 1 stop [NM_000207.3].
5. **La translocation de la préproinsuline est en partie post-traductionnelle.** Le schéma classique SRP → pause → Sec61 co-traductionnel est **incomplet pour l'insuline**. Cette petite protéine de 110 aa est souvent achevée avant d'être transloquée : 5 à 15 % ne sont pas transloquées après 10 min, jusqu'à 40 % après 5 min. Une voie post-traductionnelle dépendante de Sec62 prend le relais [PMID 30230185 ; PMID 29229776].
6. **Le rôle de PC2 chez l'humain est contesté.** Le modèle classique (PC1/3 à la jonction B/C, puis PC2 à la jonction C/A) a été établi chez la **souris**. Ramzy et al. (2020) n'ont pas détecté PC2 dans les cellules β humaines saines, ni dans celles du rat (résumé : « rat β-cells were not immunoreactive for PC2 »). UniProt P01308 indique désormais « Processed by PCSK1 but not PCSK2 » [PMID 32291281 ; UniProt P01308]. **Décision pour l'animation** : le cas principal montré est **PC1/3 aux deux jonctions (B/C d'abord, puis C/A), puis la carboxypeptidase E** ; PC2 n'apparaît qu'en « aller plus loin », comme modèle établi chez la souris et contesté chez l'humain. *Correction de la relecture du 9 déc. 2026 : « modèle des rongeurs » remplacé par « modèle établi chez la souris », puisque la même source ne trouve pas PC2 dans les cellules β de rat [PMID 32291281, résumé].*
7. **Le transporteur principal du glucose dans la cellule β humaine n'est pas GLUT2** (c'est le cas chez la souris), mais GLUT1 et GLUT3 [PMID 21920790]. *Donnée surtout fondée sur les ARNm (qRT-PCR) ; les trois transporteurs sont présents dans la cellule β humaine.*
8. **Échelles** : ribosome 80S ≈ 26 à 30 nm ; hexamère d'insuline ≈ 5 nm ; monomère ≈ 3 nm ; granule ≈ 300 nm ; pore nucléaire ≈ 100 à 120 nm. Un ribosome est donc environ 6 fois plus grand qu'un hexamère d'insuline, et un granule contient de 200 000 à 1 million de molécules d'insuline.
9. **Faits de l'accroche vidéo (ouverture v2, déc. 2026).** « De minuscules machines moléculaires fabriquent une hormone qui vous garde en vie » / « tiny molecular machines are building a hormone that keeps you alive » :
   - **L'insuline est vitale.** Avant sa découverte (1921) et son emploi en clinique, le diabète de type 1 (carence absolue en insuline) était mortel : « This discovery and insulin's rapid clinical deployment effectively transformed type 1 diabetes from a fatal diagnosis into a medically manageable chronic condition » [Sims et al. 2021, *Nat Med* 27:1154–1164, PMID 34267380, résumé consulté le 16 déc. 2026 ; dans le même sens : PMID 34400466, 33610859].
   - **« En ce moment même »** : la cellule β reconstitue son stock en continu (point 1 : cycle de fabrication et de réapprovisionnement, PMID 30230185), et le glucose accélère la traduction des ARNm d'insuline en moins d'une heure (point 1). *Nuance* : ce n'est pas vrai d'une personne atteinte de diabète de type 1, dont les cellules β ont été détruites ; la phrase vise le public général.
   - **« Machines moléculaires » minuscules** : les ribosomes, ≈ 26 à 30 nm (point 8).
   - **Ce que l'image montre** : la chaîne qui sort du ribosome est la **préproinsuline** (son peptide signal sort en premier, étape 6), pas l'insuline mature ; aucune étiquette ne l'appelle « insuline ». « Elle s'assemble acide aminé par acide aminé » / « it's assembled one amino acid at a time » est exact au sens où les 51 acides aminés de l'insuline sont ajoutés un à un, au sein de la chaîne de 110 aa ; les coupes viennent ensuite (étapes 6 et 8). Le plan suivant montre le repliement de la proinsuline dans le RE (premier pont disulfure, étape 7).

---

## 1. Le gène INS

### 1.1 Identité et localisation

| Élément | Valeur | Source |
|---|---|---|
| Symbole / nom | INS, *insulin* | NCBI Gene 3630 |
| Identifiants | NCBI Gene ID **3630** ; HGNC:6081 ; OMIM 176730 | NCBI Gene 3630 |
| Bande cytogénétique | **11p15.5** (bras court du chromosome 11) | NCBI Gene 3630 |
| Coordonnées GRCh38.p14 | **NC_000011.10 : 2 159 779 – 2 161 209, brin complémentaire (−)** | NCBI Gene 3630 (annotation RS_2026_11) |
| Taille du gène (transcrit primaire, coiffe → site poly(A)) | **1 431 pb** | calcul à partir des coordonnées ; séquence téléchargée (1 431 nt) |
| RefSeqGene (région génomique de référence) | **NG_007114.1** (8 416 pb ; INS aux positions 4 986–6 416) | NG_007114.1 |
| Gènes voisins | En amont (5') : **TH** (tyrosine hydroxylase). En aval (3') : **IGF2**. Il existe un transcrit de lecture continue **INS-IGF2**. | NG_007114.1 ; résumé RefSeq de NM_000207.3 |

### 1.2 Structure exon/intron (transcrit de référence NM_000207.3, MANE Select)

Coordonnées vérifiées par alignement exact des exons de NM_000207.3 sur la séquence génomique NC_000011.10 (brin −). Les tailles d'introns sont identiques dans NG_007114.1, ce qui donne deux vérifications indépendantes.

| Segment | Taille | Positions dans l'ARNm (NM_000207.3) | Coordonnées chr11 (GRCh38, brin −, de 5' à 3' du gène) | Contenu / ce qu'il code |
|---|---|---|---|---|
| **Exon 1** | **42 pb** | 1–42 | 2 161 209 → 2 161 168 | Uniquement de la **5'UTR** (non codant) |
| **Intron 1** | **179 pb** | — | 2 161 167 → 2 160 989 | Dans la 5'UTR. Commence par **GT**CTGT…, finit par …TCCC**AG** ; ses 38 premiers nt (+43 à +80) : GTCTGT TCCAAGGGCCTTTGCGTCAGGTGGGCTCAGGA (lecture de NC_000011.10, brin −, 2 161 167 → 2 161 130, le 9 déc. 2026) |
| **Exon 2** | **204 pb** | 43–246 | 2 160 988 → 2 160 785 | Fin de la 5'UTR (17 nt, positions 43–59), puis les codons 1 à 62 et le 1er nucléotide du codon 63 : **peptide signal (24 aa), chaîne B (30 aa), Arg-Arg (jonction B/C), 6 premiers acides aminés du peptide C** et 1 nt du 7e |
| **Intron 2** | **787 pb** | — | 2 160 784 → 2 159 998 | **Coupe le peptide C** à l'intérieur du codon 63 (intron de phase 1 : G \| UG). Commence par **GT**GAGC…, finit par …TGGC**AG** |
| **Exon 3** | **219 pb** | 247–465 | 2 159 997 → 2 159 779 | 2 derniers nt du codon 63, puis les codons 64 à 110 et le stop : **reste du peptide C, Lys-Arg (jonction C/A), chaîne A (21 aa), codon stop UAG**, puis la **3'UTR (73 nt)** avec le signal **AAUAAA** (positions 446–451) et le site de poly(A) majeur (position 465) |

Bilan : ARNm mature de 465 nt hors poly(A), soit 5'UTR 59 nt + CDS 333 nt + 3'UTR 73 nt [NM_000207.3]. Les deux introns respectent la règle canonique GT…AG, vérifiée sur la séquence.

### 1.3 Identifiants RefSeq, UniProt et Ensembl

| Objet | Identifiant (avec version) | Remarque |
|---|---|---|
| Gène | NCBI Gene **3630** ; RefSeqGene **NG_007114.1** | |
| ARNm de référence | **NM_000207.3** (465 nt, variant 1, *MANE Select*) | Correspond à Ensembl **ENST00000381330.5** / ENSP00000370731.5. Remplace NM_000207.2 depuis le 2 juin 2019. |
| Autres variants d'ARNm | NM_001185097.2 (491 nt), NM_001185098.2 (644 nt), NM_001291897.2 (525 nt) | D'après RefSeq, « tous les variants codent la même protéine ». **L'animation utilise NM_000207.3.** |
| Protéine | **NP_000198.1** (préproinsuline, 110 aa) ; CCDS7729.1 | |
| UniProt | **P01308** (INS_HUMAN), séquence version 1, entrée version 285 (4 nov. 2026) | Annotations : signal 1–24, chaîne B 25–54, peptide C 57–87, chaîne A 90–110, ponts disulfure 31–96, 43–109, 95–100 |

### 1.4 Promoteur : ce qu'on peut montrer simplement

- **Le promoteur proximal.** Les séquences qui règlent l'expression du gène tiennent dans **environ 400 pb autour du site d'initiation de la transcription** [Hay & Docherty 2006, PMID 17130462, résumé].
- **La boîte TATA.** On trouve **TATAAA en −30 à −25** par rapport au premier nucléotide de NM_000207.3. Contexte : 5'-…GAGAC**TATAAA**GCCAGCGG…-3' (vérifié par lecture de NC_000011.10). C'est là que se fixe la TBP (sous-unité de TFIID).
- **Séquence de −34 à −1** (brin codant, 5'→3', lue sur NC_000011.10 brin −, 2 161 243 → 2 161 210, le 9 déc. 2026) : `AGACTATAAAGCCAGCGGGGGCCCAGCAGCCCTC`. La boîte TATA y occupe −30 à −25. Le +1 qui suit est le A de `AGCCCUCCAGG…` (NM_000207.3).
- **Les éléments spécifiques de la cellule β** (conservés au cours de l'évolution) [PMID 17130462, résumé] :
  - **boîtes A**, fixées par **PDX1** : ce sont les sites les plus conservés ;
  - **E1** (boîte E, CANNTG), fixée par **NEUROD1 (BETA2)/E47** ;
  - **C1**, fixée par **MAFA** ;
  - **CRE**, fixée par CREB et les facteurs de la voie AMPc.
- **Positions précises de A, E1, C1 et CRE : non vérifiées.** Je n'ai pas eu accès au texte intégral de Hay & Docherty 2006. Une recherche de motifs sur GRCh38 donne seulement des candidats : CATCTG en −109/−104 (candidat E1), cœur TAAT en −81 (candidat boîte A), TGACG en −183 (candidat CRE-like). Ne pas afficher ces positions comme des faits.
- **Le VNTR (locus IDDM2).** Plus en amont se trouve une répétition en tandem d'une unité ACAGGGGTGTGGGG (14 pb), associée au risque de diabète de type 1. Sur GRCh38, les répétitions finissent vers **−363** par rapport au site d'initiation de la transcription (lecture de la séquence). C'est cohérent avec les « ~365 pb » souvent cités ; la publication primaire n'a pas été consultée. Pour le volet « aller plus loin » seulement.
- **À montrer au lycée** : une boîte TATA, quelques facteurs de transcription « spécifiques de la cellule β » (PDX1, MAFA, NEUROD1) qui se fixent en amont, puis le recrutement de l'ARN pol II. **Ne pas montrer** un interrupteur on/off actionné directement par le glucose (voir point 0.1).

---

## 2. Séquences exactes

**Sources** : NM_000207.3 (CDS 60..392, `/translation` identique à NP_000198.1), NP_000198.1 et UniProt P01308 (séquence v1). Traduction recalculée par script avec le code génétique standard : **correspondance parfaite** avec NP_000198.1 et P01308 (110 aa).

**Vérification de la longueur** : CDS = **333 nt stop compris** (positions 60 à 392 de l'ARNm) = 111 codons, soit 110 acides aminés + stop **TAG/UAG**.

### 2.1 CDS de la préproinsuline, brin codant (ADN, 5'→3', 333 nt)

```
   1  ATGGCCCTGT GGATGCGCCT CCTGCCCCTG CTGGCGCTGC TGGCCCTCTG GGGACCTGAC
  61  CCAGCCGCAG CCTTTGTGAA CCAACACCTG TGCGGCTCAC ACCTGGTGGA AGCTCTCTAC
 121  CTAGTGTGCG GGGAACGAGG CTTCTTCTAC ACACCCAAGA CCCGCCGGGA GGCAGAGGAC
 181  CTGCAGGTGG GGCAGGTGGA GCTGGGCGGG GGCCCTGGTG CAGGCAGCCT GCAGCCCTTG
 241  GCCCTGGAGG GGTCCCTGCA GAAGCGTGGC ATTGTGGAAC AATGCTGTAC CAGCATCTGC
 301  TCCCTCTACC AGCTGGAGAA CTACTGCAAC TAG
```

### 2.2 Partie codante de l'ARNm (5'→3', 333 nt)

```
   1  AUGGCCCUGU GGAUGCGCCU CCUGCCCCUG CUGGCGCUGC UGGCCCUCUG GGGACCUGAC
  61  CCAGCCGCAG CCUUUGUGAA CCAACACCUG UGCGGCUCAC ACCUGGUGGA AGCUCUCUAC
 121  CUAGUGUGCG GGGAACGAGG CUUCUUCUAC ACACCCAAGA CCCGCCGGGA GGCAGAGGAC
 181  CUGCAGGUGG GGCAGGUGGA GCUGGGCGGG GGCCCUGGUG CAGGCAGCCU GCAGCCCUUG
 241  GCCCUGGAGG GGUCCCUGCA GAAGCGUGGC AUUGUGGAAC AAUGCUGUAC CAGCAUCUGC
 301  UCCCUCUACC AGCUGGAGAA CUACUGCAAC UAG
```

### 2.3 ARNm mature complet, NM_000207.3 (465 nt, sans la coiffe ni la queue poly(A))

Repères : 5'UTR = 1–59 ; **AUG = 60–62** ; stop **UAG = 390–392** ; 3'UTR = 393–465 ; signal **AAUAAA = 446–451** ; site de poly(A) = 465. Jonctions d'exons : 42|43 et 246|247.

```
   1  AGCCCUCCAG GACAGGCUGC AUCAGAAGAG GCCAUCAAGC AGAUCACUGU CCUUCUGCCA
  61  UGGCCCUGUG GAUGCGCCUC CUGCCCCUGC UGGCGCUGCU GGCCCUCUGG GGACCUGACC
 121  CAGCCGCAGC CUUUGUGAAC CAACACCUGU GCGGCUCACA CCUGGUGGAA GCUCUCUACC
 181  UAGUGUGCGG GGAACGAGGC UUCUUCUACA CACCCAAGAC CCGCCGGGAG GCAGAGGACC
 241  UGCAGGUGGG GCAGGUGGAG CUGGGCGGGG GCCCUGGUGC AGGCAGCCUG CAGCCCUUGG
 301  CCCUGGAGGG GUCCCUGCAG AAGCGUGGCA UUGUGGAACA AUGCUGUACC AGCAUCUGCU
 361  CCCUCUACCA GCUGGAGAAC UACUGCAACU AGACGCAGCC CGCAGGCAGC CCCACACCCG
 421  CCGCCUCCUG CACCGAGAGA GAUGGAAUAA AGCCCUUGAA CCAGC
```

Remarques vérifiées :
- **La 5'UTR (59 nt) ne contient aucun AUG en amont** : le premier AUG rencontré pendant le balayage est donc le bon.
- **Contexte de Kozak** : …CUGCC **AUG** G… On a un G en −3 (purine, position la plus importante) et un G en +4, donc un contexte favorable.

### 2.4 Protéine : préproinsuline (110 aa) [NP_000198.1 = UniProt P01308]

```
   1  MALWMRLLPL LALLALWGPD PAAAFVNQHL CGSHLVEALY LVCGERGFFY TPKTRREAED
  61  LQVGQVELGG GPGAGSLQPL ALEGSLQKRG IVEQCCTSIC SLYQLENYCN
```

| Région | Positions (préproinsuline) | Positions (proinsuline) | Longueur | Séquence |
|---|---|---|---|---|
| Peptide signal | 1–24 | — | 24 | MALWMRLLPLLALLALWGPDPAAA |
| Chaîne B | 25–54 | 1–30 | 30 | FVNQHLCGSHLVEALYLVCGERGFFYTPKT |
| Paire dibasique B/C | 55–56 | 31–32 | 2 | RR (Arg31-Arg32) |
| Peptide C | 57–87 | 33–63 | 31 | EAEDLQVGQVELGGGPGAGSLQPLALEGSLQ |
| Paire dibasique C/A | 88–89 | 64–65 | 2 | KR (Lys64-Arg65) |
| Chaîne A | 90–110 | 66–86 | 21 | GIVEQCCTSICSLYQLENYCN |

Masses moyennes calculées par script à partir de la séquence ; les ponts disulfure sont comptés (−2 H par pont) :
- préproinsuline ≈ **11 981 Da** (sans pont) ;
- proinsuline (86 aa, 3 ponts) ≈ **9 389 Da** ;
- **insuline (A + B, 3 ponts) ≈ 5 807,6 Da**, la valeur classique de l'insuline humaine ;
- **peptide C ≈ 3 020 Da**.

**Ponts disulfure** [UniProt P01308, DISULFID, appuyés sur des structures PDB] :

| Pont | Préproinsuline | Notation insuline | Type |
|---|---|---|---|
| 1 | Cys31 – Cys96 | **B7 – A7** | interchaîne |
| 2 | Cys43 – Cys109 | **B19 – A20** | interchaîne |
| 3 | Cys95 – Cys100 | **A6 – A11** | intrachaîne (dans la chaîne A) |

> Attention à la formulation : le résumé RefSeq dit que les chaînes A et B sont reliées « par deux ponts disulfure ». C'est exact pour les ponts **inter**chaînes. L'insuline compte bien **trois** ponts au total.

> Classes d'acides aminés (lentille « chimie », `docs/DIRECTION-ARTISTIQUE.md` §2.5) : l'histidine y est rangée parmi les « basiques (+) ». Son pKa d'environ 6 (**valeur de manuel, non vérifiée en ligne**) fait qu'elle n'est que partiellement chargée à pH 7,4, contrairement à la lysine et à l'arginine. Dans l'insuline, His B10 coordonne le Zn²⁺ de l'hexamère [PMID 34436456]. Ajout de la relecture du 9 déc. 2026.

> Numérotations : la littérature emploie trois systèmes, la préproinsuline (1–110), la proinsuline (1–86) et la notation par chaîne (B1–B30, A1–A21). Le code doit stocker les trois et ne jamais les mélanger dans un même affichage.

### 2.5 Table codon par codon (à utiliser telle quelle par le code)

Source : **NM_000207.3** (CDS 60..392), protéine **NP_000198.1** / **UniProt P01308 (séquence v1)**. Table générée par script à partir du fichier GenBank téléchargé, puis contrôlée : la traduction est identique à NP_000198.1.
Colonnes : n° dans la préproinsuline ; n° dans la proinsuline ; positions dans l'ARNm ; codon sur le brin codant de l'ADN (T) ; codon de l'ARNm (U) ; acide aminé ; région ; position dans la chaîne (S = signal) ; exon d'origine ; remarque.

| N° (préproinsuline) | N° proinsuline | Position ARNm (NM_000207.3) | Codon ADN (brin codant 5'→3') | Codon ARNm | AA (3 l.) | AA (1 l.) | Région | Position dans la chaîne | Exon | Remarque |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | — | 60–62 | ATG | AUG | Met | M | Peptide signal | S1 | 2 | Codon initiateur AUG (Met-ARNt_i). Contexte Kozak : G en −3, G en +4 |
| 2 | — | 63–65 | GCC | GCC | Ala | A | Peptide signal | S2 | 2 |  |
| 3 | — | 66–68 | CTG | CUG | Leu | L | Peptide signal | S3 | 2 |  |
| 4 | — | 69–71 | TGG | UGG | Trp | W | Peptide signal | S4 | 2 |  |
| 5 | — | 72–74 | ATG | AUG | Met | M | Peptide signal | S5 | 2 |  |
| 6 | — | 75–77 | CGC | CGC | Arg | R | Peptide signal | S6 | 2 | Arg6 : charge + de la région n du peptide signal (variants R6C/R6H, MODY10) |
| 7 | — | 78–80 | CTC | CUC | Leu | L | Peptide signal | S7 | 2 |  |
| 8 | — | 81–83 | CTG | CUG | Leu | L | Peptide signal | S8 | 2 |  |
| 9 | — | 84–86 | CCC | CCC | Pro | P | Peptide signal | S9 | 2 |  |
| 10 | — | 87–89 | CTG | CUG | Leu | L | Peptide signal | S10 | 2 |  |
| 11 | — | 90–92 | CTG | CUG | Leu | L | Peptide signal | S11 | 2 |  |
| 12 | — | 93–95 | GCG | GCG | Ala | A | Peptide signal | S12 | 2 |  |
| 13 | — | 96–98 | CTG | CUG | Leu | L | Peptide signal | S13 | 2 |  |
| 14 | — | 99–101 | CTG | CUG | Leu | L | Peptide signal | S14 | 2 |  |
| 15 | — | 102–104 | GCC | GCC | Ala | A | Peptide signal | S15 | 2 |  |
| 16 | — | 105–107 | CTC | CUC | Leu | L | Peptide signal | S16 | 2 |  |
| 17 | — | 108–110 | TGG | UGG | Trp | W | Peptide signal | S17 | 2 |  |
| 18 | — | 111–113 | GGA | GGA | Gly | G | Peptide signal | S18 | 2 |  |
| 19 | — | 114–116 | CCT | CCU | Pro | P | Peptide signal | S19 | 2 |  |
| 20 | — | 117–119 | GAC | GAC | Asp | D | Peptide signal | S20 | 2 |  |
| 21 | — | 120–122 | CCA | CCA | Pro | P | Peptide signal | S21 | 2 |  |
| 22 | — | 123–125 | GCC | GCC | Ala | A | Peptide signal | S22 | 2 |  |
| 23 | — | 126–128 | GCA | GCA | Ala | A | Peptide signal | S23 | 2 |  |
| 24 | — | 129–131 | GCC | GCC | Ala | A | Peptide signal | S24 | 2 | Dernier résidu du peptide signal : la signal peptidase coupe après Ala24 (motif A-A-A) |
| 25 | 1 | 132–134 | TTT | UUU | Phe | F | Chaîne B | B1 | 2 | 1er résidu de la proinsuline et de la chaîne B |
| 26 | 2 | 135–137 | GTG | GUG | Val | V | Chaîne B | B2 | 2 |  |
| 27 | 3 | 138–140 | AAC | AAC | Asn | N | Chaîne B | B3 | 2 |  |
| 28 | 4 | 141–143 | CAA | CAA | Gln | Q | Chaîne B | B4 | 2 |  |
| 29 | 5 | 144–146 | CAC | CAC | His | H | Chaîne B | B5 | 2 |  |
| 30 | 6 | 147–149 | CTG | CUG | Leu | L | Chaîne B | B6 | 2 |  |
| 31 | 7 | 150–152 | TGC | UGC | Cys | C | Chaîne B | B7 | 2 | Cys B7 : pont disulfure interchaîne avec Cys A7 (n° 96) |
| 32 | 8 | 153–155 | GGC | GGC | Gly | G | Chaîne B | B8 | 2 |  |
| 33 | 9 | 156–158 | TCA | UCA | Ser | S | Chaîne B | B9 | 2 |  |
| 34 | 10 | 159–161 | CAC | CAC | His | H | Chaîne B | B10 | 2 | His B10 : coordination du Zn²⁺ dans l'hexamère |
| 35 | 11 | 162–164 | CTG | CUG | Leu | L | Chaîne B | B11 | 2 |  |
| 36 | 12 | 165–167 | GTG | GUG | Val | V | Chaîne B | B12 | 2 |  |
| 37 | 13 | 168–170 | GAA | GAA | Glu | E | Chaîne B | B13 | 2 |  |
| 38 | 14 | 171–173 | GCT | GCU | Ala | A | Chaîne B | B14 | 2 |  |
| 39 | 15 | 174–176 | CTC | CUC | Leu | L | Chaîne B | B15 | 2 |  |
| 40 | 16 | 177–179 | TAC | UAC | Tyr | Y | Chaîne B | B16 | 2 |  |
| 41 | 17 | 180–182 | CTA | CUA | Leu | L | Chaîne B | B17 | 2 |  |
| 42 | 18 | 183–185 | GTG | GUG | Val | V | Chaîne B | B18 | 2 |  |
| 43 | 19 | 186–188 | TGC | UGC | Cys | C | Chaîne B | B19 | 2 | Cys B19 : pont disulfure interchaîne avec Cys A20 (n° 109) |
| 44 | 20 | 189–191 | GGG | GGG | Gly | G | Chaîne B | B20 | 2 |  |
| 45 | 21 | 192–194 | GAA | GAA | Glu | E | Chaîne B | B21 | 2 |  |
| 46 | 22 | 195–197 | CGA | CGA | Arg | R | Chaîne B | B22 | 2 |  |
| 47 | 23 | 198–200 | GGC | GGC | Gly | G | Chaîne B | B23 | 2 |  |
| 48 | 24 | 201–203 | TTC | UUC | Phe | F | Chaîne B | B24 | 2 |  |
| 49 | 25 | 204–206 | TTC | UUC | Phe | F | Chaîne B | B25 | 2 |  |
| 50 | 26 | 207–209 | TAC | UAC | Tyr | Y | Chaîne B | B26 | 2 |  |
| 51 | 27 | 210–212 | ACA | ACA | Thr | T | Chaîne B | B27 | 2 |  |
| 52 | 28 | 213–215 | CCC | CCC | Pro | P | Chaîne B | B28 | 2 |  |
| 53 | 29 | 216–218 | AAG | AAG | Lys | K | Chaîne B | B29 | 2 |  |
| 54 | 30 | 219–221 | ACC | ACC | Thr | T | Chaîne B | B30 | 2 | Dernier résidu de la chaîne B (Thr B30) |
| 55 | 31 | 222–224 | CGC | CGC | Arg | R | Clivage dibasique B/C | — | 2 | Arg31 (numérotation proinsuline) : retiré par la carboxypeptidase E |
| 56 | 32 | 225–227 | CGG | CGG | Arg | R | Clivage dibasique B/C | — | 2 | Arg32 (proinsuline) : PC1/3 coupe après ce résidu ; retiré ensuite par la CPE |
| 57 | 33 | 228–230 | GAG | GAG | Glu | E | Peptide C | C1 | 2 | 1er résidu du peptide C (Glu) |
| 58 | 34 | 231–233 | GCA | GCA | Ala | A | Peptide C | C2 | 2 |  |
| 59 | 35 | 234–236 | GAG | GAG | Glu | E | Peptide C | C3 | 2 |  |
| 60 | 36 | 237–239 | GAC | GAC | Asp | D | Peptide C | C4 | 2 |  |
| 61 | 37 | 240–242 | CTG | CUG | Leu | L | Peptide C | C5 | 2 |  |
| 62 | 38 | 243–245 | CAG | CAG | Gln | Q | Peptide C | C6 | 2 |  |
| 63 | 39 | 246–248 | GTG | GUG | Val | V | Peptide C | C7 | 2 / 3 | Codon interrompu par l'intron 2 : G (exon 2) / UG (exon 3) |
| 64 | 40 | 249–251 | GGG | GGG | Gly | G | Peptide C | C8 | 3 |  |
| 65 | 41 | 252–254 | CAG | CAG | Gln | Q | Peptide C | C9 | 3 |  |
| 66 | 42 | 255–257 | GTG | GUG | Val | V | Peptide C | C10 | 3 |  |
| 67 | 43 | 258–260 | GAG | GAG | Glu | E | Peptide C | C11 | 3 |  |
| 68 | 44 | 261–263 | CTG | CUG | Leu | L | Peptide C | C12 | 3 |  |
| 69 | 45 | 264–266 | GGC | GGC | Gly | G | Peptide C | C13 | 3 |  |
| 70 | 46 | 267–269 | GGG | GGG | Gly | G | Peptide C | C14 | 3 |  |
| 71 | 47 | 270–272 | GGC | GGC | Gly | G | Peptide C | C15 | 3 |  |
| 72 | 48 | 273–275 | CCT | CCU | Pro | P | Peptide C | C16 | 3 |  |
| 73 | 49 | 276–278 | GGT | GGU | Gly | G | Peptide C | C17 | 3 |  |
| 74 | 50 | 279–281 | GCA | GCA | Ala | A | Peptide C | C18 | 3 |  |
| 75 | 51 | 282–284 | GGC | GGC | Gly | G | Peptide C | C19 | 3 |  |
| 76 | 52 | 285–287 | AGC | AGC | Ser | S | Peptide C | C20 | 3 |  |
| 77 | 53 | 288–290 | CTG | CUG | Leu | L | Peptide C | C21 | 3 |  |
| 78 | 54 | 291–293 | CAG | CAG | Gln | Q | Peptide C | C22 | 3 |  |
| 79 | 55 | 294–296 | CCC | CCC | Pro | P | Peptide C | C23 | 3 |  |
| 80 | 56 | 297–299 | TTG | UUG | Leu | L | Peptide C | C24 | 3 |  |
| 81 | 57 | 300–302 | GCC | GCC | Ala | A | Peptide C | C25 | 3 |  |
| 82 | 58 | 303–305 | CTG | CUG | Leu | L | Peptide C | C26 | 3 |  |
| 83 | 59 | 306–308 | GAG | GAG | Glu | E | Peptide C | C27 | 3 |  |
| 84 | 60 | 309–311 | GGG | GGG | Gly | G | Peptide C | C28 | 3 |  |
| 85 | 61 | 312–314 | TCC | UCC | Ser | S | Peptide C | C29 | 3 |  |
| 86 | 62 | 315–317 | CTG | CUG | Leu | L | Peptide C | C30 | 3 |  |
| 87 | 63 | 318–320 | CAG | CAG | Gln | Q | Peptide C | C31 | 3 | Dernier résidu du peptide C (Gln) |
| 88 | 64 | 321–323 | AAG | AAG | Lys | K | Clivage dibasique C/A | — | 3 | Lys64 (proinsuline) : retiré par la CPE |
| 89 | 65 | 324–326 | CGT | CGU | Arg | R | Clivage dibasique C/A | — | 3 | Arg65 (proinsuline) : coupure après ce résidu par PC1/3 (cas montré, humain, Ramzy 2020) ; PC2 dans le modèle établi chez la souris (aller plus loin) |
| 90 | 66 | 327–329 | GGC | GGC | Gly | G | Chaîne A | A1 | 3 | 1er résidu de la chaîne A (Gly A1) |
| 91 | 67 | 330–332 | ATT | AUU | Ile | I | Chaîne A | A2 | 3 |  |
| 92 | 68 | 333–335 | GTG | GUG | Val | V | Chaîne A | A3 | 3 |  |
| 93 | 69 | 336–338 | GAA | GAA | Glu | E | Chaîne A | A4 | 3 |  |
| 94 | 70 | 339–341 | CAA | CAA | Gln | Q | Chaîne A | A5 | 3 |  |
| 95 | 71 | 342–344 | TGC | UGC | Cys | C | Chaîne A | A6 | 3 | Cys A6 : pont disulfure intrachaîne avec Cys A11 (n° 100) |
| 96 | 72 | 345–347 | TGT | UGU | Cys | C | Chaîne A | A7 | 3 | Cys A7 : pont interchaîne avec Cys B7 (n° 31) |
| 97 | 73 | 348–350 | ACC | ACC | Thr | T | Chaîne A | A8 | 3 |  |
| 98 | 74 | 351–353 | AGC | AGC | Ser | S | Chaîne A | A9 | 3 |  |
| 99 | 75 | 354–356 | ATC | AUC | Ile | I | Chaîne A | A10 | 3 |  |
| 100 | 76 | 357–359 | TGC | UGC | Cys | C | Chaîne A | A11 | 3 | Cys A11 : pont intrachaîne avec Cys A6 (n° 95) |
| 101 | 77 | 360–362 | TCC | UCC | Ser | S | Chaîne A | A12 | 3 |  |
| 102 | 78 | 363–365 | CTC | CUC | Leu | L | Chaîne A | A13 | 3 |  |
| 103 | 79 | 366–368 | TAC | UAC | Tyr | Y | Chaîne A | A14 | 3 |  |
| 104 | 80 | 369–371 | CAG | CAG | Gln | Q | Chaîne A | A15 | 3 |  |
| 105 | 81 | 372–374 | CTG | CUG | Leu | L | Chaîne A | A16 | 3 |  |
| 106 | 82 | 375–377 | GAG | GAG | Glu | E | Chaîne A | A17 | 3 |  |
| 107 | 83 | 378–380 | AAC | AAC | Asn | N | Chaîne A | A18 | 3 |  |
| 108 | 84 | 381–383 | TAC | UAC | Tyr | Y | Chaîne A | A19 | 3 |  |
| 109 | 85 | 384–386 | TGC | UGC | Cys | C | Chaîne A | A20 | 3 | Cys A20 : pont interchaîne avec Cys B19 (n° 43) |
| 110 | 86 | 387–389 | AAC | AAC | Asn | N | Chaîne A | A21 | 3 | Dernier résidu de la chaîne A (Asn A21) |
| 111 | — | 390–392 | TAG | UAG | Stop | * | Codon stop | — | 3 | Codon stop UAG (ambre), reconnu par eRF1 |

Récapitulatif pour le code : 24 codons pour le signal, 30 pour la chaîne B, 2 pour la jonction B/C, 31 pour le peptide C, 2 pour la jonction C/A, 21 pour la chaîne A et 1 stop, soit **111 codons**.

---

## 3. Le parcours complet, étape par étape

> Pour chaque étape : **Acteurs**, **Ce qui se passe**, **Lieu**, **Ordres de grandeur**, **À retenir (lycée)**, **Pour aller plus loin (licence)** et **Vigilance pour l'animation**.

### Étape 0. Contexte : la cellule β et le stimulus glucose

- **Acteurs** : cellule β des îlots de Langerhans (pancréas endocrine) ; glucose ; transporteurs GLUT ; glucokinase ; mitochondries (production d'ATP) ; canaux K_ATP ; canaux Ca²⁺ dépendants du voltage ; granules de sécrétion.
- **Ce qui se passe (couplage stimulus-sécrétion)** : le glucose entre et est métabolisé, ce qui augmente le rapport ATP/ADP. Les canaux K_ATP se ferment, la membrane se dépolarise, des canaux Ca²⁺ dépendants du voltage s'ouvrent, le Ca²⁺ entre, et ce Ca²⁺ déclenche l'exocytose des granules d'insuline [Rorsman & Ashcroft 2018, PMID 29212789].
- **Côté biosynthèse** : le glucose stimule la **traduction** des ARNm de préproinsuline en moins de 2 h (environ ×6 en 1 h, sans changement des ARNm), puis le taux d'ARNm à plus long terme (environ ×2 en 24 h) [PMID 12928442 ; PMID 6985712]. *Données d'îlots de rat.* Dans des îlots **humains**, la **transcription** du gène INS augmente elle aussi dès la première heure : pré-ARNm accrus en moins de 60 min, recrutement de la Pol II au promoteur doublé (précédé d'une acétylation de l'histone H4 multipliée par 6) ; l'ARNm mature n'augmente qu'à 48 h [PMID 17327454, résumé].
- **Lieu** : îlot de Langerhans ; cytoplasme et membrane plasmique de la cellule β.
- **Ordres de grandeur** : une cellule β peut synthétiser **environ 6 000 molécules de préproinsuline par seconde** [PMID 30230185, citant sa réf. 8]. Environ 80 % du peptide C libéré pendant une hyperglycémie provoquée vient de stocks anciens [PMID 30230185], même si les granules récents sont libérés de préférence aux plus anciens [PMID 3301864, îlots de rat]. Taille d'une cellule β ≈ 10–15 µm : **non vérifié**.
- **À retenir (lycée)** : la cellule β détecte une glycémie élevée. Elle libère l'insuline déjà stockée et relance la fabrication pour reconstituer ses stocks.
- **Pour aller plus loin** : la cellule β humaine exprime surtout **GLUT1 et GLUT3**, pas GLUT2 comme chez la souris [PMID 21920790 ; mesures d'ARNm surtout, GLUT2 reste présent]. La sécrétion est biphasique : une 1re phase rapide puis une 2e phase soutenue [PMID 12879249].
- **Vigilance pour l'animation** : ne pas suggérer que le glucose entre dans le noyau ou se fixe sur le gène. Ne pas faire du glucose → transcription la seule réponse.

### Étape 1. Transcription par l'ARN polymérase II

- **Acteurs** : ARN polymérase II (12 sous-unités : structures complètes de la Pol II de levure à 12 sous-unités, Rpb1 à Rpb12 [Armache, Kettenberger & Cramer 2003, PNAS 100:6964, PMID 12746495 ; Bushnell & Kornberg 2003, PNAS 100:6969, PMID 12746498] ; chez l'humain, les 12 sous-unités homologues sont codées par POLR2A à POLR2L ; RPB1 humaine = POLR2A, UniProt P24928, dont le **CTD compte 52 répétitions heptapeptidiques**) ; facteurs généraux TFIID (TBP sur la boîte TATA), TFIIA, TFIIB, TFIIE, TFIIF et TFIIH ; Médiateur ; facteurs spécifiques (PDX1, MAFA, NEUROD1) ; ribonucléosides triphosphates (ATP, GTP, CTP, UTP).
- **Ce qui se passe** :
  - **Initiation** : les facteurs spécifiques se fixent sur le promoteur ; la TBP se fixe sur la boîte TATA ; le complexe de pré-initiation s'assemble ; TFIIH ouvre l'ADN (bulle de transcription) et phosphoryle le CTD (Ser5), ce qui libère la polymérase du promoteur. La **pause proximale** juste en aval du promoteur, suivie de la sortie de pause, est une étape générale du cycle [PMID 24843027]. Structures de référence : complexe de pré-initiation avec Médiateur (facteurs humains, Pol II porcine), 7NVR [PMID 33902107].
  - **Élongation** : la polymérase lit le **brin matrice de 3' vers 5'** et synthétise l'ARN de **5' vers 3'**, complémentaire et antiparallèle au brin matrice. L'ARN a donc la séquence du **brin codant, avec U à la place de T**. L'ADN se rouvre devant la polymérase et se referme derrière elle. Seul un court hybride ARN-ADN subsiste dans le site actif : environ 8–9 pb, 9 pb dans la structure du complexe d'élongation (PDB 1I6H, Gnatt et al. 2001) [PMID 11313499]. Deux ions métalliques (Mg²⁺) sont présents au site actif [PMID 11313498].
  - **Terminaison** : après le signal AAUAAA, l'ARN est **coupé** par le complexe CPSF, environ 10–30 nt en aval [Wikipedia « Polyadenylation », citant Liu 2006]. La polymérase continue un peu, puis se détache. Modèle « torpille » : la coupure laisse à l'ARN en aval une extrémité 5′ libre, non protégée, que l'exonucléase 5′→3′ XRN2 dégrade jusqu'à rattraper la polymérase, ce qui provoque sa terminaison [West, Gromak & Proudfoot 2004, *Nature* 432:522, PMID 15565158 : résumé consulté le 10 déc. 2026 ; **réserve** : montré pour le site de coupure co-transcriptionnelle (CoTC) situé ≈ 1 kb en aval du signal poly(A) du gène de la β-globine humaine, pas pour INS ; chez la levure, même rôle pour Rat1 [Kim et al. 2004, *Nature* 432:517, PMID 15565157 : résumé consulté : l'ARN en aval du site de poly(A) est dégradé par Rat1, ce qui déclenche la terminaison]].
- **Lieu** : noyau (nucléoplasme), sur la chromatine.
- **Ordres de grandeur** : la vitesse d'élongation de la Pol II est d'environ **2 kb/min en moyenne** (≈ 33 nt/s). Elle est plus lente au début du gène (≈ 0,5 kb/min) et accélère ensuite (≈ 1,8–2,4 kb/min), avec une forte variabilité entre gènes [Jonkers et al. 2014, PMID 24843027, texte intégral]. Les mesures sur gènes individuels vont de 1 à 4 kb/min (même source). Le gène INS (1 431 pb) est donc transcrit en **environ 40 s à 3 min**. Taille de la Pol II : ≈ 15 nm (mesuré sur 1I50 et 5FLM, voir section 5).
- **À retenir (lycée)** : un seul brin d'ADN sert de modèle, le brin matrice. L'ARN est construit de 5' vers 3' avec A, U, G et C. L'ADN reste dans le noyau, et seule une copie (l'ARN) en sortira.
- **Pour aller plus loin** : régulation par la phosphorylation du CTD (Ser5 à l'initiation, Ser2 pendant l'élongation) ; facteurs d'élongation (DSIF, PAF, SPT6 : structure 6GMH) ; pause proximale ; la vitesse de la polymérase ralentit au niveau des exons [PMID 24843027].
- **Vigilance pour l'animation** : la polymérase est une grosse machine (~15 nm, environ la moitié d'un ribosome) qui enveloppe plusieurs dizaines de pb d'ADN (nombre exact non vérifié), pas un petit curseur. Montrer l'ARN qui sort par un canal de sortie. **L'ADN reste double brin en dehors de la bulle**. Orientation : sur le chromosome dans l'orientation de référence, INS est transcrit vers la gauche (brin −).

### Étape 2. Maturation du pré-ARNm : coiffe, épissage, polyadénylation

Ces trois étapes sont **co-transcriptionnelles** : elles ont lieu pendant que la Pol II transcrit, et le CTD de la polymérase sert de plateforme aux enzymes [PMID 11313498, résumé : « coupling synthesis to RNA processing by enzymes bound to this domain »].

- **Coiffe 5'**
  - **Acteurs** : enzyme de coiffage (triphosphatase et guanylyltransférase) et méthyltransférase.
  - **Ce qui se passe** : une 7-méthylguanosine est ajoutée à l'extrémité 5' par une liaison **5'-5' triphosphate** (m⁷GpppN). Elle est posée tôt, dès que l'ARN naissant émerge de la polymérase : l'essentiel de la coiffe se forme quand le transcrit passe de 20 à 30 nt [Rasmussen & Lis 1993, *PNAS*, PMID 8367444, résumé consulté]. **Réserve** : mesuré sur trois gènes de choc thermique de drosophile (hsp70, hsp27, hsp26), pas sur un gène humain.
  - **Rôles** : protection contre la dégradation, export, reconnaissance par eIF4E pour la traduction.
- **Épissage**
  - **Acteurs** : le splicéosome, formé des snRNP U1, U2, U4/U6 et U5 et de nombreuses protéines.
  - **Ce qui se passe** : U1 reconnaît le site 5' (**GU**), U2 le point de branchement (un A). Le point de branchement se trouve en général dans les 40 derniers nucléotides de l'intron [Hallegger, Sobala & Smith 2010, *RNA*, PMC2844630 : « usually located within 40 nucleotides » du AG] ; dans 83 % des lassos séquencés de 52 introns humains, il est **21 à 34 nt** en amont de l'extrémité 3′ de l'intron, et c'est un A dans 92 % des cas [Gao et al. 2008, *Nucleic Acids Res*, PMID 18285363, PMC2367711 : résumé consulté]. L'intervalle « 18–40 nt » souvent cité n'a pas été retrouvé tel quel dans ces deux sources. Deux transestérifications suivent. La 1re (le 2′-OH de l'adénosine de branchement attaque le site 5′) libère l'exon 5′ et forme le **lasso**, encore attaché à l'exon 3′ ; la 2e (le 3′-OH de l'exon 5′ attaque le site 3′) ligue les exons et libère le lasso [PMC6934263, PMC6450755, PMC5156311]. INS a **2 introns** (179 et 787 pb ; leurs extrémités GU…AG sont vérifiées). Le lasso libéré est ouvert par l'enzyme de débranchement DBR1, qui coupe la liaison 2′-5′ du point de branchement, puis dégradé [UniProt Q9UK59, DBR1_HUMAN : « converts them into linear molecules that can be subsequently degraded »]. Après épissage, le complexe de jonction des exons (EJC) reste déposé en amont de chaque jonction (≈ 20–24 nt : **non vérifié**).
- **Extrémité 3' et poly(A)**
  - **Acteurs** : CPSF (reconnaît AAUAAA), CstF (reconnaît une région riche en GU en aval), poly(A) polymérase (PAP), PABPN1.
  - **Ce qui se passe** : l'ARN est coupé environ 10–30 nt après AAUAAA, puis une queue d'environ **250 A** est ajoutée chez les mammifères [Wahle 1995, *J Biol Chem* 270:2800–2808, PMID 7852352 : « about 250 nucleotides, a length corresponding to that of newly synthesized poly(A) tails in vivo » ; revue : Eckmann, Rammelt & Wahle 2011, *WIREs RNA*, PMID 21957022 ; résumés vérifiés par la revue scientifique des scripts vidéo du 13 déc. 2026, qui remplacent la source secondaire Wikipédia]. **Cette longueur est celle de la queue à son ajout** : elle raccourcit ensuite dans le cytoplasme, et les médianes mesurées à l'équilibre dans des cellules de mammifères vont de **67 à 96 nt** [Subtelny et al. 2014, PMID 24476825, texte intégral (PMC4086860) ; ajout de la relecture du 9 déc. 2026]. Pour INS, AAUAAA est en 446–451 et le site majeur de poly(A) en 465 [NM_000207.3]. Après la coupure, la Pol II continue de transcrire sur une certaine distance avant de quitter l'ADN ; l'ARN produit au-delà du site, resté attaché à elle, est dégradé (« The remaining transcript is selectively unraveled and degraded » [Proudfoot 2016, *Science*, PMID 27284201 : revue, résumé consulté le 10 déc. 2026]) depuis son extrémité 5′ libre par l'exonucléase XRN2 (modèle « torpille » [PMID 15565158, β-globine humaine ; Rat1 chez la levure : PMID 15565157], voir étape 1).
- **Lieu** : noyau.
- **Ordres de grandeur** : dans des cellules humaines vivantes, les introns d'un gène rapporteur de la β-globine sont transcrits et excisés en **20 à 30 s** [Martin et al. 2013, *Cell Rep* 4:1144, PMID 24035393 : résumé consulté le 10 déc. 2026] ; les snRNP U2 et U5 restent fixées au pré-ARNm 15 à 30 s, ce qui borne la durée de l'épissage [Huranová et al. 2010, *J Cell Biol* 191:75, PMID 20921136 : résumé consulté]. **Réserve** : mesures sur des gènes rapporteurs ; la durée varie d'un intron à l'autre (la valeur de 5–10 min de [BioNumbers, « What is faster, transcription or translation? »], source secondaire, n'est pas retenue pour l'affichage).
- **À retenir (lycée)** : le pré-ARNm est modifié avant de quitter le noyau. Il reçoit une coiffe en 5' et une queue poly(A) en 3', et ses **introns sont retirés** pour ne garder que les exons. L'ARNm mature d'INS fait 465 nt, plus la queue poly(A), alors que le transcrit primaire fait 1 431 nt.
- **Pour aller plus loin** : mécanisme chimique en deux transestérifications ; couplage avec le CTD ; l'intron 1 d'INS est dans la 5'UTR, et un variant allélique de son site accepteur 3' (une autre région que le VNTR) module l'expression d'INS [Kralovicova & Vorechovsky 2010, PMID 20628762, cité par NM_000207.3 : titre seulement vérifié].
- **Vigilance pour l'animation** : l'intron n'est pas découpé par des « ciseaux » isolés, il est excisé sous forme de **lasso** par le splicéosome. L'ordre des trois événements n'est pas strictement séquentiel : ils se chevauchent pendant la transcription.

### Étape 3. Export par le pore nucléaire

- **Acteurs** : complexe TREX (THO, UAP56/DDX39B, ALYREF), récepteur d'export **NXF1–NXT1 (TAP–p15)**, TREX-2, nucléoporines FG, panier nucléaire (TPR) et filaments cytoplasmiques [Fu et al. 2026, PMID 41943216].
- **Ce qui se passe** : l'ARNm mature est empaqueté en ribonucléoprotéine (mRNP). Le chargement de TREX commence pendant la transcription, près de la coiffe, via le complexe de fixation de la coiffe. NXF1–NXT1 fait traverser le pore à l'ARNm, **indépendamment de Ran-GTP**. Côté cytoplasmique, le mRNP est remodelé : des protéines sont retirées et l'ARNm devient accessible aux facteurs de traduction [PMID 41943216]. Dans le pore, la particule passe **extrémité 5′ en tête** : observé d'abord en tomographie électronique pour la particule des anneaux de Balbiani [PMID 1586943], puis dans des cellules humaines, où les ARNm et ARN non codants qui sortent du pore passent majoritairement 5′ en tête [Ashkenazy-Titelman et al. 2022, *Nat Commun*, PMID 36202822 : résumé consulté le 10 déc. 2026 : « predominant 5'-first export »]. La même étude montre une mRNP compacte pendant son trajet dans le nucléoplasme, le plus souvent **en bâtonnet** aux extrémités 5′ et 3′ éloignées, et **flexible** (« mostly rod-shaped », « a flexible structure during travels »).
- **Trajet jusqu'au pore** : la mRNP n'est pas guidée ; elle **diffuse** dans le nucléoplasme (« not directed but … governed by simple diffusion » [Shav-Tal et al. 2004, *Science*, PMID 15205532 : résumé consulté le 10 déc. 2026]). De la transcription au pore, le trajet prend **5 à 40 min** dans des cellules de mammifère [Mor et al. 2010, *Nat Cell Biol*, PMID 20453848 : résumé consulté le 10 déc. 2026 ; la même étude mesure un passage du pore d'environ 0,5 s pour de grandes mRNP].
- **Lieu** : enveloppe nucléaire (pore), du noyau vers le cytoplasme.
- **Ordres de grandeur** : passage d'un ARNm à travers un pore en **≈ 180 ms** au total : ancrage ≈ 80 ms, transport 5–20 ms, libération ≈ 80 ms [Grünwald & Singer 2010, PMID 20844488]. **Réserve** : mesuré pour l'ARNm endogène de la **β-actine**, marqué, dans des **fibroblastes embryonnaires de souris** immortalisés (MEF d'une souris *knock-in* β-actine-MBS ; texte intégral PMC3005609, consulté le 10 déc. 2026), pas pour l'ARNm de l'insuline ni dans une cellule β. Le pore mesure **≈ 100–120 nm** de diamètre, ≈ 125 MDa chez les vertébrés, avec environ 30 nucléoporines différentes et une symétrie d'ordre 8. Son canal central fait ≈ 40–60 nm de diamètre effectif [PMID 20844488 ; PMID 41943216].
- **À retenir (lycée)** : **l'ADN ne sort jamais du noyau** ; c'est une copie du gène, l'ARNm, qui en sort par les pores nucléaires. *Correction de la relecture du 9 déc. 2026 : la version précédente disait « seul l'ARNm sort du noyau », ce qui est faux en général : les ARNt (récepteur d'export exportine-t [Kutay et al. 1998, PMID 9660920]) et les sous-unités du ribosome, fabriqués dans le noyau, sortent aussi par les pores.*
- **Pour aller plus loin** : la sélectivité est assurée par les répétitions FG des nucléoporines ; tous les pores ne sont pas également actifs ; l'ARNm peut faire des allers-retours dans le pore, ou y rester bloqué un moment [PMID 20844488].
- **Vigilance pour l'animation** : un ARNm nu et étiré qui passe dans un tube est faux. Il s'agit d'une mRNP compacte, et le pore est un anneau octogonal de 100–120 nm, plus de trois fois la taille d'un ribosome.

### Étape 4. Charge des ARNt par les aminoacyl-ARNt synthétases

- **Acteurs** : ARNt (≈ 76–90 nt, extrémité 3' **CCA**) ; aminoacyl-ARNt synthétases (aaRS) ; ATP ; acides aminés.
- **Ce qui se passe** : l'aaRS active l'acide aminé avec de l'ATP (aminoacyl-AMP + PPi), puis le transfère sur l'extrémité 3' de l'ARNt qui lui correspond. On obtient un aminoacyl-ARNt. La fidélité du code repose sur cette reconnaissance : l'aaRS reconnaît l'acide aminé et l'ARNt, et beaucoup possèdent une activité de correction (« édition »).
  - **Deux étapes** : (1) activation, l'ATP forme avec l'acide aminé un intermédiaire aminoacyl-adénylate (aminoacyl-AMP), le pyrophosphate (PPi) part ; (2) transfert, un hydroxyle (2′ ou 3′) de l'adénosine terminale A76 de l'ARNt (le A de CCA) attaque l'aminoacyl-AMP : on obtient l'aminoacyl-ARNt et l'AMP part [Perona & Gruic-Sovulj 2014, PMID 23852030 : « common two-step reaction », résumé consulté le 10 déc. 2026].
  - **Reconnaissance de l'ARNt par la méthionyl-ARNt synthétase (MetRS)** : l'enzyme de mammifère « utilizes the anticodon of tRNA as main recognition element » (anticodon 5′-CAU-3′ des ARNt-Met) ; la taille et la séquence de la boucle de l'anticodon comptent aussi [Meinnel et al. 1992, *Nucleic Acids Res* 20:4741, PMID 1408786, résumé consulté le 10 déc. 2026]. Un ARNt d'un autre anticodon n'est donc pas chargé en méthionine (discrimination montrée au chapitre 4 avec l'ARNt de l'alanine qui lit GCC, le codon 2 d'INS).
  - **ARNt-Ala qui lit GCC** : l'ensemble de haute confiance de GtRNAdb (gènes jugés fonctionnels) compte pour l'humain (hg38) 38 gènes d'ARNt-Ala, d'anticodons AGC (26), CGC (4) et TGC (8), et **aucun** d'anticodon GGC (le complément exact de GCC) ; la liste « All Predictions », qui inclut les gènes de faible score et les pseudogènes, en mentionne 2, non retenus [GtRNAdb, *Homo sapiens* GRCh38/hg38, page de synthèse consultée le 10 déc. 2026]. GCC est donc lu par l'ARNt-Ala(AGC), dont la base 34 (1re de l'anticodon, face à la 3e base du codon) est une **inosine** : l'anticodon mûr est 5′-IGC-3′, soit 3′-CGI-5′ aligné sous 5′-GCC-3′ (paires G–C, C–G et C•I, cette dernière bancale). L'inosine 34 vient de la désamination de A34 par l'hétérodimère ADAT2/ADAT3 ; l'enzyme humaine désamine l'ARNt-Ala(AGC) en position 34, et I34 « can pair with U-, C- and A-ended codons » [Torres et al. 2015, *Nucleic Acids Res* 43:5145, PMID 25916855, PMC4446420, texte consulté le 10 déc. 2026]. Donnée : `HUMAN_TRNA.AlaGCC` (src/data/genetic-code.js).
  - **Complexe multi-synthétase** : chez l'humain, la MetRS (MARS1) fait partie d'un complexe qui regroupe plusieurs aminoacyl-ARNt synthétases et des protéines associées (AIMP1–3) [UniProt P56192, section « Subunit », consultée le 10 déc. 2026].
  - **ARNt initiateur** : l'ARNt initiateur (ARNtᵢ^Met) est distinct de l'ARNt-Met d'élongation, qui apporte les méthionines internes (par exemple celle du codon 5, AUG) ; les deux sont chargés par la **même** MetRS. Une fois chargé, le Met-ARNtᵢ forme un complexe ternaire avec eIF2·GTP ; c'est le seul ARNt qui entre directement au site P du ribosome [Kolitz & Lorsch 2010, *FEBS Lett* 584:396, PMID 19925799, PMC2795131, introduction consultée le 10 déc. 2026].
  - **Durée** : la durée réelle d'une aminoacylation n'est pas chiffrée dans ce dossier ; à l'écran, la réaction est ralentie, sans facteur (« durée réelle non chiffrée ici »).
- **Lieu** : cytosol.
- **Ordres de grandeur** : il existe en général **une aaRS par acide aminé** [Wikipedia « Transfer RNA »]. Exception humaine : **GluRS et ProRS sont fusionnées** en une enzyme bifonctionnelle, **EPRS1** (UniProt P07814 « Bifunctional glutamate/proline--tRNA ligase »). Taux d'erreur de l'aminoacylation ≈ 1/10⁴–10⁵ : **non vérifié**.
- **À retenir (lycée)** : chaque ARNt porte un acide aminé précis à une extrémité et un **anticodon** à l'autre. C'est l'enzyme (aaRS), et non le ribosome, qui associe le bon acide aminé au bon ARNt.
- **Pour aller plus loin** : aaRS de classe I et de classe II ; appariement bancal (*wobble*), qui fait que 61 codons sens sont lus par moins de 61 ARNt [Wikipedia « Transfer RNA », citant Crick : selon cette source, 31 ARNt suffisent en théorie pour les 61 codons sens] ; activité d'édition.
- **Vigilance pour l'animation** : l'ARNt a une **forme en L** 3D (≈ 8 × 6 nm, mesuré sur 1EHZ), pas une forme en trèfle plate. Le trèfle est une représentation 2D des appariements. L'anticodon et l'acide aminé sont aux **deux extrémités opposées du L**, à environ 7 nm l'un de l'autre.

### Étape 5. Traduction (cas général)

#### 5a. Initiation
- **Acteurs** :
  - **eIF4F**, qui comprend eIF4E (fixe la coiffe), eIF4G (charpente) et eIF4A (hélicase) ;
  - **PABP** (fixe la queue poly(A)) ;
  - sous-unité **40S** avec eIF1, eIF1A, eIF3 et eIF5 ;
  - **complexe ternaire eIF2·GTP·Met-ARNtᵢ** (ARNt initiateur) ;
  - **eIF5B**, puis la sous-unité **60S**.
- **Ce qui se passe** :
  1. Le complexe 43S (40S + facteurs + Met-ARNtᵢ) est recruté sur la coiffe via eIF4F.
  2. Il **balaie** la 5'UTR de 5' vers 3' jusqu'au premier AUG en bon contexte, ici à la position 60 de NM_000207.3, sans AUG en amont.
  3. Le GTP d'eIF2 est hydrolysé pendant le balayage, avec l'aide d'eIF5, mais la réaction ne s'achève pas sur un triplet autre que AUG : l'appariement codon-anticodon à l'AUG permet la libération du phosphate (eIF2-GDP), puis le départ des facteurs.
  4. eIF5B·GTP aide la 60S à s'associer : on obtient un **ribosome 80S avec Met-ARNtᵢ dans le site P**.
- **Sources du mécanisme** : Hinnebusch 2014, *Annu Rev Biochem* 83:779–812, PMID 24499181 (résumé consulté le 10 déc. 2026) : le Met-ARNtᵢ se lie à la 40S en complexe ternaire avec eIF2·GTP, aidé d'eIF1, eIF1A, eIF3 et eIF5 ; le complexe rejoint l'extrémité 5′ de l'ARNm activée par eIF4F et la PABP ; pendant le balayage, « every triplet in the messenger RNA leader is inspected for complementarity to the anticodon » ; « Hydrolysis of eIF2-bound GTP is stimulated by eIF5 in the scanning PIC, but completion of the reaction is impeded at non-AUG triplets » ; à l'AUG, le Met-ARNtᵢ s'apparie, puis eIF2-GDP libère son phosphate ; « eIF5B, catalyzes the joining of the 60S subunit to produce an 80S initiation complex ». Le Met-ARNtᵢ est le seul ARNt qui entre directement au site P [PMID 19925799].
- **Contexte de Kozak** : consensus des vertébrés (GCC)GCCA/GCCAUGG, la position −3 (purine) étant la plus conservée [Kozak 1987, *Nucleic Acids Res* 15:8125, PMID 3313277, résumé consulté le 10 déc. 2026]. Le consensus porte aussi un G en +4 (…AUG**G**). INS : G en −3 (purine) et G en +4 (§2.3), comme le consensus.
- **Ordres de grandeur** : balayage ≈ **100 nt/s** une fois le 43S engagé (mesuré *in vitro*, en molécule unique, avec des composants de levure) ; le chargement sur l'ARNm est lent et dépend de l'ATP [Wang et al. 2022, PMID 36334590]. La 5'UTR d'INS (59 nt) se balaie donc en moins d'1 s.

#### 5b. Élongation (cycle répété 109 fois : codons 2 à 110, le Met initiateur étant placé au site P pendant l'initiation ; la 109e translocation amène UAG au site A)
- **Acteurs** : sites **A** (aminoacyl), **P** (peptidyl) et **E** (exit) du ribosome ; **eEF1A·GTP** (amène l'aminoacyl-ARNt) ; **eEF2·GTP** (translocation) ; **centre peptidyl-transférase** formé d'**ARNr 28S** (ribozyme).
- **Ce qui se passe** :
  1. eEF1A·GTP présente un aminoacyl-ARNt au site A. **De nombreux ARNt incorrects sont essayés et rejetés** avant que le bon soit accepté.
  2. Si l'appariement est correct, le GTP est hydrolysé et l'ARNt est accommodé dans le site A.
  3. La **liaison peptidique** se forme : la chaîne naissante passe de l'ARNt du site P à l'acide aminé de l'ARNt du site A. La réaction est catalysée par l'**ARN ribosomique** : le ribosome est un ribozyme [PDB-101 « Ribosome », motm 121].
  4. **eEF2·GTP** fait avancer l'ARNm d'**un codon (3 nt)**. Les ARNt passent de A à P et de P à E, puis l'ARNt déchargé quitte le site E.
  - La chaîne s'allonge de l'**extrémité N vers l'extrémité C** et sort par le **tunnel de sortie** de la grande sous-unité.
- **Ordres de grandeur** : ≈ **5,6 acides aminés/s** dans les cellules de mammifère (mesuré dans des cellules souches embryonnaires de souris) [Ingolia et al. 2011, PMID 22056041, texte intégral]. Le décodage chez l'humain est environ **10 fois plus lent** et plus fidèle que chez les bactéries [Holm et al. 2023, PMID 37020024]. La traduction de la préproinsuline prend **moins de 20 s** [PMID 30230185]. Tunnel de sortie ≈ 30–40 acides aminés en conformation étendue : la **borne haute** est sourcée (le segment de chaîne naissante protégé par la grande sous-unité mesure environ 39 acides aminés [Blobel & Sabatini 1970, *J Cell Biol*, PMID 5458992, résumé consulté ; ribosomes de foie de rat, protéolyse ménagée]) ; la **borne basse** (30 aa) reste **non vérifiée** (valeur de manuel). Taux d'erreur de traduction ≈ 1/10⁴ par codon : **non vérifié**.
- **Polysomes** : plusieurs ribosomes traduisent le même ARNm en même temps. Pour l'insuline, ce sont des **polysomes liés à la membrane** du RE [Itoh & Okamoto 1980, PMID 6985712].
- **Orientation des ARNt des sites A et P** : leurs anticodons sont côte à côte sur deux codons voisins et leurs extrémités CCA proches au centre peptidyl-transférase, mais leurs plans ne sont pas parallèles : configuration « S » (définie par Lim et al. 1992, PMID 1614849, qui favorisaient alors la configuration R ; la configuration S et l'angle d'≈ 45° sont ceux de Joseph et al. 2000, PMID 10688361), la boucle D de l'ARNt du site A face à la boucle T de celui du site P [Lim et al. 1992, *Nucleic Acids Res* 20:2627, PMID 1614849, résumé consulté le 13 déc. 2026], avec un angle d'environ 45° entre les plans des deux molécules (« an angle of about 45 degrees between the respective planes of the molecules ») [Joseph et al. 2000, *RNA* 6:220, PMID 10688361, résumé consulté le 13 déc. 2026, modèle tiré de données de sondage par radicaux hydroxyle] (ribosome 70S d'*E. coli*). Animation : les coudes des deux ARNt s'écartent chacun de la moitié de cet angle. Clé : `trnaPlaneAngleAP`.
- **Appariement bancal (wobble)** : la 3e base du codon peut s'apparier de façon non Watson-Crick avec la 1re base de l'anticodon ; un même ARNt lit alors plusieurs codons. Exemple : le codon GCC (Ala) est lu par l'ARNt-Ala d'anticodon 3′-CGI-5′ (5′-IGC-3′, inosine en 34), aucun gène d'ARNt-Ala GGC jugé fonctionnel n'étant connu chez l'humain (ensemble de haute confiance de GtRNAdb) [GtRNAdb hg38 ; PMID 25916855 ; étape 4]. Règle de Crick (1966) ; le chapitre 4 montre cet anticodon réel ; la planche dessine un appariement strictement complémentaire (tricherie déclarée « wobble »).
- **ARNt montrés au chapitre 6 (anticodons réels, 5′→3′ du gène → ARNt mûr)** : ensemble de haute confiance de GtRNAdb, *Homo sapiens* hg38 (nombre de gènes entre parenthèses) [GtRNAdb, page de synthèse, consultée le 10 déc. 2026].
  - ARNt acceptés : Ala AGC → **IGC** (26 ; lit GCC par C•I et GCA par A•I) ; Leu CAG (9 ; lit CUG) ; Leu AAG → **IAG** (9 ; lit CUC par C•I ; **aucun** gène Leu-GAG) ; Trp CCA (7 ; UGG) ; Met CAT d'élongation (11 ; AUG interne ; ARNtᵢ distinct, 9 gènes iMet-CAT) ; Arg ACG → **ICG** (7 ; lit CGC par C•I ; **aucun** gène Arg-GCG) ; Glu CTC (8 ; GAG).
  - ARNt essayés et rejetés au site A : Lys CTT (15 ; aucune paire avec GCC), Gly GCC (14 ; une seule différence avec GCC, au milieu), Gln CTG (13 ; une différence avec CUG, au milieu), Cys GCA (29 ; une différence avec UGG, en 3e position du codon, G•G impossible).
  - Inosine 34 : « nearly all molecules of natural mature tRNAs bearing an A at position 34 (ANN tRNAs) are deaminated into I34 », chez l'humain par ADAT2/ADAT3 ; l'ARNt-Arg(ACG) et l'ARNt-Ala(AGC) y sont nommés comme substrats [Torres et al. 2015, PMID 25916855, DOI 10.1093/nar/gkv277, texte consulté le 10 déc. 2026]. L'ARNt-Leu(AAG) est un ARNt ANN : son inosine 34 en découle (non nommé explicitement dans la partie relue).
  - Les autres bases de ces anticodons (C34, G34 de Leu-CAG, Trp-CCA, Met, Glu, Lys, Gly, Gln, Cys) sont dessinées non modifiées : leurs éventuelles modifications ne changent pas les codons lus ici (**non vérifié** base par base).
  - Données : `HUMAN_TRNA` (src/data/genetic-code.js) ; appariements vérifiés par `pairing()` (tests/translation.test.js).
- **ARNt montrés aux chapitres 7 et 8** (même source, ensemble de haute confiance de GtRNAdb hg38, page consultée le 11 déc. 2026 ; 429 ARNt de haute confiance) : Asp GTC → GUC (13 ; lit GAC ; aucun gène Asp-ATC) ; Val CAC (13 ; lit GUG) ; Gly CCC (5 ; lit GGG) ; Tyr GTA → GUA (13 ; lit UAC ; aucun gène Tyr-ATA) ; Asn GTT → GUU (25 ; lit AAC ; aucun gène Asn-ATT dans l'ensemble de haute confiance, 2 dans « All Predictions ») ; Cys GCA (29 ; lit UGC). Les autres codons lus au chapitre 7 (CUG, CAG, GAG) réutilisent les ARNt du chapitre 6. Début du chapitre 8 (codons 72 à 76) : Pro AGG (9 ; lit CCU, codon 72, par l'inosine I34 : A34 désaminée par ADAT2/ADAT3 [Torres et al. 2015, PMID 25916855 ; la présence de Pro parmi les ARNt modifiés est une connaissance de manuel, non revérifiée sur le texte]) ; Gly GCC (14 ; lit GGU, codon 73, par appariement bancal G34·U ; aucun gène Gly-ACC dans l'ensemble de haute confiance) ; Ser GCT → GCU (8 ; lit AGC, codon 76 ; aucun gène Ser-ACT) ; les codons 74 (GCA) et 75 (GGC) réutilisent les ARNt déjà montrés (page GtRNAdb reconsultée le 11 déc. 2026).
  - Queuosine : « Q occurs at the wobble position of tRNAs with GUN anticodons tRNA Asp GUC, tRNA His GUG, tRNA Tyr GUA, and tRNA Asn GUU » ; G34 et Q34 lisent tous deux les codons en C (NAC) [Tuorto et al. 2018, *EMBO J* 37:e99777, PMID 30093495, PMC6138434, texte consulté]. La modification n'est pas complète : elle dépend de la queuine apportée par l'alimentation et le microbiote [même source ; Zhang et al. 2020, *RNA* 26:1291, PMID 32439717, résumé]. Ces anticodons sont donc dessinés avec G34 (forme non modifiée, présente dans la cellule) ; le codon lu est le même.

#### 5c. Terminaison
- **Acteurs** : **eRF1** (UniProt P62495), qui imite un ARNt (forme et dimensions d'ensemble proches d'un ARNt ; domaines 1, 2 et 3 ↔ boucle de l'anticodon, tige acceptrice et tige T [Song et al. 2000, *Cell*, PMID 10676813, résumé consulté]) et reconnaît les 3 codons stop ; **eRF3** (GSPT1, P15170, une GTPase) ; **ABCE1** pour le recyclage.
- **Ce qui se passe** : le codon **UAG** (position 390–392) arrive dans le site A. eRF1·eRF3·GTP s'y fixe, la chaîne est hydrolysée et libérée, puis les sous-unités sont recyclées. **Aucun ARNt ne reconnaît le codon stop.**
- **Détail vérifié (chapitre 8)** :
  - « Termination of translation in eukaryotes is initiated when a ternary complex of eRF1-eRF3-GTP binds to a stop codon in the ribosomal A site. GTP hydrolysis by eRF3 induces a conformational change that leads to its dissociation, permitting eRF1 to accommodate fully in the A site. This change is thought to bring a universally conserved GGQ motif close to the ester bond between the nascent polypeptide and the tRNA, stimulating its hydrolysis » [Brown et al. 2015, *Nature* 524:493, PMID 26245381, PMC4591471, texte consulté le 11 déc. 2026]. Avant l'hydrolyse du GTP, le motif GGQ est tenu à plus de 80 Å du PTC [Shao et al. 2016, PMID 27863242]. eRF1 reconnaît les trois codons stop et induit l'hydrolyse du peptidyl-ARNt ; la fixation d'eRF1, d'eRF3 et du GTP mène à l'hydrolyse du GTP puis à celle du peptidyl-ARNt [Alkalaeva et al. 2006, *Cell* 125:1125, PMID 16777602, résumé]. Remplacer les deux glycines du motif GGQ (G183, G184) inactive eRF1 [Frolova et al. 1999, PMID 10445876, résumé ; rôle direct ou indirect].
  - Recyclage : « ABCE1 dissociates post-TCs into free 60S subunits and mRNA- and tRNA-bound 40S subunits » ; il faut l'hydrolyse d'un NTP par ABCE1 [Pisarev et al. 2010, *Mol Cell* 37:196, PMID 20122402, résumé]. ABCE1 est une ATPase de la famille ABC (pas une GTPase) ; il se lie aussi au ribosome chargé d'eRF1 après le départ d'eRF3 et stimule la libération du peptide [Preis et al. 2014, PMID 25001285]. Après la terminaison, l'ARNt désacylé reste au site P et l'ARNm reste lié à la 40S jusqu'à la suite du recyclage (non montré).
  - Sur la membrane du RE : « following the termination of protein synthesis, the majority of ribosomal particles remained membrane-associated » ; la terminaison s'accompagne de « the release of small ribosomal subunits from the ER membrane; the majority of the large subunits remained membrane-bound » [Seiser & Nicchitta 2000, *J Biol Chem* 275:33820–33827, PMID 10931837, résumé consulté le 11 déc. 2026 ; cellules en culture : terminaison naturelle après la pactamycine, ou prématurée par la puromycine]. Animation : la 40S quitte la membrane avec l'ARNm et l'ARNt désacylé ; la 60S reste sur Sec61, puis s'estompe (§7.1 n° 37).
  - Le codon 110 (AAC, Asn) est le dernier lu par un ARNt ; l'ARNt-Asn(GUU) le lit (voir « ARNt montrés aux chapitres 7 et 8 »).
- **Lieu (5a–5c)** : cytosol au début, puis **surface du RE rugueux** pour l'insuline (étape 6).
- **À retenir (lycée)** : le ribosome lit l'ARNm par **codons de 3 nucléotides**, de 5' vers 3'. Chaque codon est reconnu par l'anticodon d'un ARNt chargé. La protéine se construit de l'extrémité N vers l'extrémité C, du premier AUG jusqu'au codon stop.
- **Pour aller plus loin** : rôles des GTPases eEF1A, eEF2, eIF2 et eIF5B ; états hybrides des ARNt (A/P, P/E) [PMID 24930395] ; fidélité du décodage ; circularisation de l'ARNm via eIF4G–PABP.

### Étape 6. Spécificité de l'insuline : une protéine sécrétée

- **Acteurs** :
  - **peptide signal** (aa 1–24 : région n chargée positivement avec Arg6, région h hydrophobe LLPLLALLALW, région c avec AAA en −3 à −1) ;
  - **SRP**, particule de reconnaissance du signal : **ARN 7SL** (≈ 300 nt ; 299 nt pour RN7SL1, NR_002715) + six protéines : SRP9/14, SRP19, **SRP54**, SRP68/72 [UniProt P61011, SUBUNIT] ;
  - **récepteur de la SRP** (SRα/SRβ) sur le RE ;
  - **translocon Sec61** (Sec61α1 = P61619, β, γ) ;
  - **TRAP** et **Sec62/Sec63** ;
  - **complexe signal peptidase** (sous-unité catalytique SEC11A, P67812).
- **Ce qui se passe (modèle classique, co-traductionnel)** :
  1. Le peptide signal sort du tunnel du ribosome.
  2. **SRP54 le reconnaît** ; le domaine Alu de la SRP (SRP9/14) atteint le site de fixation des facteurs d'élongation et provoque une **pause** de l'élongation [Halic et al. 2004, PMID 14985753 ; dans des cellules : Lakkaraju et al. 2008, PMID 18455985].
  3. Le complexe ribosome-SRP est adressé au récepteur de la SRP sur la membrane du RE (étape dépendante du GTP).
  4. Le ribosome est transféré sur **Sec61**. Le peptide signal **ouvre** le canal, à la fois axialement et latéralement vers la bicouche : il **remplace l'hélice 2 de Sec61α** [Voorhees & Hegde 2016, PMID 26721998].
  5. La traduction reprend et la chaîne passe dans la **lumière du RE**.
  6. La **signal peptidase** coupe après **Ala24**. Il en résulte la **proinsuline** (86 aa) dans la lumière du RE.
     - **Établi (cas général)** : c'est le **complexe signal peptidase** de la membrane du RE, et non le ribosome ni Sec61, qui coupe ; son site actif est au ras de la membrane, **côté lumière**. On admet que la coupure est en général **co-traductionnelle**, mais elle peut aussi être post-traductionnelle ; le plus tôt possible est après la translocation d'environ **80 acides aminés** à travers Sec61 [Liaci & Förster 2021, PMID 34769302 ; Liaci et al. 2021, PMID 34388369].
     - **Non établi pour la préproinsuline** : aucune mesure directe du moment de la coupure n'a été trouvée. Par déduction (110 aa au total, environ 30–40 aa dans le tunnel du ribosome, seuil d'environ 80 aa transloqués), la coupure ne peut guère avoir lieu avant la fin de la synthèse ; pour la fraction transloquée après la traduction (voir plus bas), elle est forcément post-traductionnelle.
     - **Recommandation pour l'animation** : montrer la coupure par la signal peptidase, côté lumière, **une fois la chaîne entière passée dans le RE** (à la fin de la traduction ou juste après), jamais pendant les premiers codons.
- **Spécificité de la préproinsuline (à montrer en « aller plus loin »)** : la préproinsuline est courte (110 aa). Avec un peptide signal de 24 aa et un tunnel qui abrite environ 30–40 aa (**non vérifié**), le signal n'émerge qu'après environ 54–64 codons (**déduction**, fondée sur la capacité du tunnel, dont la borne basse n'est pas vérifiée : 24 + 30–40). Il reste alors environ 46–56 codons, soit environ 8–10 s à 5,6 aa/s (**déduction**) : la fenêtre pour la SRP est étroite. Les données montrent que :
  - dans des îlots humains et des lignées β, **5 à 15 %** des préproinsulines achevées ne sont pas transloquées après 10 min de marquage, et **jusqu'à 40 %** après 5 min ;
  - l'inhibition de la SRP ou de son récepteur n'empêche pas la translocation, alors que l'inhibition de **Sec62** la diminue [Lakkaraju et al. 2012, *Mol Biol Cell* 23:2712, PMID 22648169, PMC3395660, texte consulté le 11 déc. 2026 : cellules HeLa, construction de 152 aa (préproinsuline + étiquette 3×FLAG, « pInf ») ; voie de la SRP affaiblie par ARN interférence contre la sous-unité SRP14 (h14) ou contre SRα ; construction transloquée à 96 % sans SRα, 67 % sans Sec62] ;
  - une **voie post-traductionnelle** contribue donc de façon importante à l'entrée dans le RE [Liu et al. 2018, PMID 30230185, texte consulté le 11 déc. 2026 : les chiffres 5–15 % et 40 % y sont, pas dans le résumé ; « Sec62 is the only component of the translocation machinery that has been experimentally confirmed to play a role in promoting post-translational translocation » de la préproinsuline]. Même revue : « an important fraction of translocation-dependent preproinsulin signal peptide cleavage was observed in beta cells to occur during the 10 minutes following completion of nascent chain biosynthesis ».
  - **TRAP** : le peptide signal de l'insuline « is rather weakly gating and requires the assistance of auxiliary translocon components to initiate translocation » ; TRAPβ contacte la préproinsuline avant son entrée dans Sec61 [Kriegler et al. 2020, *J Mol Biol* 432:166694, PMID 33137310, résumé, in vitro]. La délétion de TRAPα diminue la translocation de la préproinsuline (cellules INS832/13, *C. elegans*) [Li et al. 2019, *Sci Adv* 5:eaax0292, PMID 31840061, PMC6892615] ; la baisse de TRAPγ/SSR3 dans les cellules β inhibe sa translocation co- et post-traductionnelle [Xu et al. 2022, *Diabetes* 71:440, PMID 34857543, résumé]. **Ne pas citer** Li et al. 2025, *J Clin Invest* (PMID 40392602) : article rétracté.
- **Détail vérifié du mécanisme (chapitre 7)** :
  - SRP54 et SRα sont des GTPases (domaines NG) ; leur association est dépendante du GTP ; l'hydrolyse du GTP défait le complexe SRP–récepteur et recycle SRP et récepteur ; la protéine en cours de synthèse passe au translocon [Akopian et al. 2013, *Annu Rev Biochem* 82:693, PMID 23414305, PMC3805129, texte consulté ; détail surtout bactérien]. Chez les mammifères : « Displacement of the SRP from the signal sequence of a nascent polypeptide is a guanosine triphosphate (GTP)-dependent reaction mediated by the membrane-bound SRP receptor. A nonhydrolyzable GTP analog can replace GTP in the signal sequence displacement reaction, but the SRP then fails to dissociate from the membrane » [Connolly, Rapiejko & Gilmore 1991, « Requirement of GTP hydrolysis for dissociation of the signal recognition particle from its receptor », *Science* 252:1171–1173, PMID 1851576, résumé consulté le 11 déc. 2026]. **Ordre retenu** : SRP54 cède le peptide signal (liaison du GTP, sans hydrolyse) et le ribosome passe sur Sec61, où le peptide signal s'engage (il n'est jamais montré sans prise) ; **ensuite** les deux GTP sont hydrolysés, la SRP et son récepteur se séparent et la SRP repart.
  - Peptide signal tenu par SRP54 : il est en **hélice** dans un sillon hydrophobe du domaine M (« the signal peptide binds to a groove formed between helix αM4 and helices αM1 and αM2 » ; « The signal peptide helix interacts extensively with hydrophobic residues on the binding groove ») [Janda et al. 2010, *Nature* 465:507–510, PMID 20364120, PMC2897128, texte consulté le 11 déc. 2026 ; SRP54 d'archée, *Sulfolobus solfataricus*]. L'animation le dessine en pelote serrée (§7.1 n° 35).
  - Le peptide signal s'insère en boucle : densité « suggests a looped configuration for the nascent chain » ; le signal prend la place de l'hélice 2 de Sec61α dans la porte latérale ; le bouchon (« plug ») est déstabilisé et le canal s'ouvre [Voorhees & Hegde 2016, PMID 26721998, PMC4700591, texte consulté]. Selon la revue de Liaci & Förster (2021, PMID 34769302, PMC8584900, texte consulté), le signal entre d'abord « tête la première », puis la chaîne « re-organizes into a hairpin that exposes the N-terminus to the cytosol » (N dans le cytosol, signal dans la porte latérale) ; ensuite, les parties hydrophiles passent dans la lumière.
  - Le site actif du complexe signal peptidase « abuts the ER membrane » [Liaci et al. 2021, PMID 34388369, résumé] ; les résidus −1/−3 du site de coupure sont « in direct proximity to the ER membrane–lumen interface » ; la coupure, admise en général pendant la traduction, peut aussi être post-traductionnelle [Liaci & Förster 2021, texte]. Le passage du peptide signal de Sec61 au complexe signal peptidase **n'est pas élucidé** : « the peptides eventually need to be transferred from Sec61 to the SPC, although it is currently unclear how this handover may take place » [Liaci & Förster 2021, texte consulté le 11 déc. 2026].
  - Le peptide signal coupé reste dans la membrane du RE, où la **peptidase du peptide signal** (SPP) le coupe ; pour la préproinsuline : « its signal peptide is cleaved and retained within the endoplasmic reticulum (ER) membrane … PPI signal peptide antigen processing requires signal peptide peptidase (SPP) » [Kronenberg-Versteeg et al. 2018, *Diabetes* 67:687, PMID 29343547, résumé ; Weihofen et al. 2002, PMID 12077416].
  - Découpage du peptide signal (lu dans la séquence, aa 1–24 de P01308) : région n M1–R6, région h L7–W17 (LLPLLALLALW), région c G18–A24. Les bornes exactes des régions n, h et c sont un découpage du dossier (**non vérifié** contre une source). Donnée : `SIGNAL_REGIONS` (src/data/signal-peptide.js).

  La charge positive de la région n (Arg6) favorise cette translocation post-traductionnelle. Des mutations du peptide signal causent un MODY [Guo et al. 2018, PMID 29229776 ; UniProt P01308 : variants R6C/R6H (MODY10) et A24D (PNDM4)].
- **Lieu** : cytosol, puis membrane du **RE rugueux**, puis lumière du RE.
- **À retenir (lycée)** : l'insuline doit sortir de la cellule. Le début de la protéine porte une **« étiquette d'adresse »**, le peptide signal, qui conduit le ribosome jusqu'au RE. La chaîne traverse la membrane par un **canal protéique** (Sec61), puis l'étiquette est coupée.
- **Pour aller plus loin** : SRP et pause d'élongation ; cycle GTPase SRP54/SRα ; ouverture latérale de Sec61 ; inefficacité de la translocation de l'insuline et rôle de Sec62 et de TRAP ; conséquences pathologiques (MODY, diabète néonatal).
- **Vigilance pour l'animation** : montrer le **ribosome posé sur Sec61**, son tunnel de sortie aligné avec le canal. La chaîne ne doit pas traverser la membrane « à nu ». Le peptide signal est **coupé côté lumière du RE par la signal peptidase**, pas dans le cytosol ni par le ribosome, et une fois la chaîne entière transloquée (voir le point 6 ci-dessus). La séquence ne commence donc pas par Met dans la proinsuline.

### Étape 7. Repliement de la proinsuline dans le RE et ponts disulfure

- **Acteurs** : environnement **oxydant** de la lumière du RE ; famille **PDI** (PDIA1 = P4HB, P07237 ; ERp72, P5, ERp57, ERp44) ; **ERO1α et ERO1β** (ERO1β est très exprimée dans la cellule β) ; BiP ; p58^IPK ; calnexine et calréticuline ; système ERAD pour les protéines mal repliées [Liu et al. 2018, PMID 30230185].
- **Ce qui se passe** :
  - La proinsuline se replie et forme **3 ponts disulfure** : **B7–A7** (Cys31–Cys96), **B19–A20** (Cys43–Cys109) et **A6–A11** (Cys95–Cys100) [UniProt P01308].
  - **Ordre consensus** (modèles *in vitro*, mini-proinsuline et IGF-I) : **A20–B19 se forme en premier** et constitue un noyau de repliement. Viennent ensuite A7–B7 (rapide) ou A6–A11 (lent) [Liu et al. 2018, *Diabetes Obes Metab*, PMID 30230185, PMC6463291]. **Nuance** : l'ordre est établi *in vitro* ; il n'est pas strict (après B19–A20, « le plus souvent » B7–A7 puis A6–A11) et n'a pas été suivi ainsi dans la cellule β.
  - Les PDI aident à former et à corriger les ponts ; ERO1 réoxyde les PDI. Le rôle essentiel de PDIA1 *in vivo* reste **non établi** [PMID 30230185].
  - La proinsuline **se dimérise dans le RE** avant d'en sortir [Germanos et al. 2021, PMID 34436456 ; Sun et al. 2020, *Diabetes* 69:954–964, PMID 32139596 : « Normally, PI-WT dimerizes in the ER »]. Les dimères s'assemblent ensuite en hexamères autour de 2 Zn²⁺ dans le Golgi (étape 8).
- **Lieu** : lumière du RE rugueux.
- **Ordres de grandeur** : temps de résidence dans le RE et délai de sortie vers le Golgi : **non vérifiés** (ordre de grandeur de quelques dizaines de minutes, de mémoire).
- **À retenir (lycée)** : la chaîne se replie en 3D dans le RE. Des **ponts disulfure** entre cystéines verrouillent la forme. Des protéines auxiliaires (chaperons, PDI) aident ce repliement.
- **Pour aller plus loin** : paysage de repliement par appariements successifs ; contrôle qualité et ERAD ; mutations MIDY (*Mutant INS-gene-induced Diabetes of Youth*) : des mutations hétérozygotes du gène INS empêchent la proinsuline de bien se replier (mauvais repliement prédit par Støy et al. 2007, démontré pour plusieurs mutants dans les travaux ultérieurs, p. ex. Wright et al. 2013) ; la proinsuline mutante reste bloquée dans le RE (stress du RE, UPR). Elles causent une forme **rare** de diabète, le plus souvent **néonatale** : les mutations d'INS sont « a common cause of neonatal diabetes but a rare cause of diabetes diagnosed in childhood or adulthood » [Edghill et al. 2008, *Diabetes* 57:1034–1042, PMID 18162506, titre]. Dans la série de Støy et al. 2007 (*PNAS* 104:15040–15044, PMID 17855560 ; 16 probands atteints de diabète néonatal, 10 mutations hétérozygotes), l'âge médian au diagnostic est de 9 semaines, et le mauvais repliement est prédit à partir de la position des mutations. Le terme MIDY est employé par Wright et al. 2013 (PMID 24022479) et Sun et al. 2020 (PMID 32139596). Ces données ont été vérifiées par la revue scientifique des scripts vidéo (13 déc. 2026) ; la vidéo en tire une phrase d'ouverture (outro-3).
- **Vigilance pour l'animation** : les 3 ponts doivent relier les **bonnes cystéines** : 31–96, 43–109, 95–100. La protéine **ne se replie pas toute seule en une fois** dans le vide : l'animation peut le simplifier, mais doit montrer au moins une PDI.

### Étape 8. Golgi, granules de sécrétion, maturation et exocytose

- **Acteurs** :
  - vésicules COPII (ER → Golgi : **non vérifié** pour l'insuline en particulier) ;
  - appareil de Golgi (cis → trans), réseau trans-golgien (TGN) ;
  - **granules immatures** recouverts de clathrine ;
  - **V-ATPase** (acidification) ;
  - **PC1/3** (PCSK1, P29120), seule convertase du cas montré ; **PC2** (PCSK2, P16519 ; son chaperon 7B2) en « aller plus loin » seulement (modèle établi chez la souris) ;
  - **carboxypeptidase E/H** (CPE, P16870) ;
  - **Zn²⁺** et le transporteur **ZnT8** (SLC30A8, Q8IWU4) ;
  - machinerie SNARE pour l'exocytose.
- **Ce qui se passe** :
  1. La proinsuline traverse le Golgi. **Sur le trajet vers le TGN, elle forme des hexamères avec le Zn²⁺**, et ces hexamères de proinsuline restent **solubles** [PMID 34436456]. Les dimères formés dans le RE (étape 7) s'assemblent autour de **2 Zn²⁺** et d'un Ca²⁺ : « In the golgi apparatus, proinsulin is … assembled into a Zn(2+) and Ca(2+) containing hexameric species, (Zn(2+))(2)(Ca(2+))(Proin)(6) » ; la conversion en insuline « significantly lowers the solubility of the hexamer, causing crystallization within the vesicle » [Dunn 2005, *Biometals* 18:295–303, PMID 16158220, revue, résumé vérifié par la revue scientifique des scripts vidéo du 13 déc. 2026].
  2. Au TGN, la proinsuline est triée dans des **granules immatures**.
  3. Le granule s'**acidifie** grâce à la V-ATPase en environ **30 min** après son bourgeonnement, et perd son manteau de clathrine [Omar-Hmeadi & Idevall-Hagren 2021, PMID 33146746].
  4. **Clivages, cas montré (cellule β humaine)** [PMID 32291281 ; sites et rôle de la CPE : Germanos et al. 2021, PMID 34436456] (numérotation de la proinsuline) :
     - **PC1/3** coupe du côté C-terminal de **Arg32** (jonction B/C, paire Arg31-Arg32) ;
     - **PC1/3** coupe ensuite du côté C-terminal de **Arg65** (jonction C/A, paire Lys64-Arg65) ;
     - après chaque coupure, la **carboxypeptidase E (CPE)** retire les acides aminés basiques restés aux extrémités, ce qui produit les intermédiaires « des-31,32 » ou « des-64,65 » ;
     - **ordre observé dans des îlots humains** : la jonction B/C est coupée **avant** la jonction C/A. L'intermédiaire des-31,32 s'accumule (≈ 29 % à 75 min de chasse) alors que des-64,65 reste mineur (maximum ≈ 5 % : 5,2 ± 1,7 % à 60 min) ; 50 % de la proinsuline marquée est convertie en 45 min, l'insuline complète apparaît avec un temps de demi-apparition de ≈ 100 min [Sizonenko et al. 1993, PMID 8495816, résumé ; ajout de la relecture du 8 déc. 2026] ;
     - un second tour de clivage donne **insuline + peptide C en rapport 1:1** ;
     - **au moins 99 %** de la proinsuline est convertie.

     PC1/3 et PC2 ont un pH optimal d'environ 5,5. PC2 n'est pleinement active qu'à un pH d'environ 5,2, dans les granules matures [PMID 34436456]. Le pH du granule neuf (immature) est estimé à **≈ 5,7**, et il descend à **≈ 5,2** dans le granule mûr : « the pH of the newly formed ISG can be estimated as … ~5.7, but this will drop to 5.2 in the MSG » [Germanos et al. 2021, PMID 34436456 ; ajout des relectures C6 du 11 déc. 2026]. L'animation étiquette « pH ≈ 5,7 → ≈ 5,2 » sur le granule qui s'acidifie.
  5. **Aller plus loin : modèle classique établi chez la souris, contesté chez l'humain.** Dans ce modèle, **PC2** coupe préférentiellement la jonction C/A (après Arg65) [PMID 34436456]. Mais Ramzy et al. (2020) **ne détectent pas PC2 dans les cellules β humaines saines** ; les cellules β de rat ne sont pas non plus marquées par les anticorps anti-PC2 [PMID 32291281, résumé ; PMID 34436456]. Le modèle PC1/3 → PC2 vaut donc pour la souris, pas pour l'ensemble des rongeurs. Dans des îlots humains, PC1/3 suffit à produire l'insuline mature, et PC2 n'apparaît que dans les cellules β de donneurs diabétiques de type 2 [PMID 32291281]. UniProt P01308 (PTM) : « Processed by PCSK1 but not PCSK2 ».
  6. L'insuline mature **cristallise avec le Zn²⁺**. L'hexamère compte **2 Zn²⁺, chacun coordonné par 3 His B10** [PMID 34436456]. Le Zn²⁺ est importé notamment par **ZnT8** [PMID 33146746]. Le **peptide C reste soluble** dans le halo du granule. *Aller plus loin* : l'hexamère est stocké en interaction avec le zinc **et le calcium** [PMID 33146746].
  7. **Exocytose** (voir l'étape 0) : le granule fusionne avec la membrane plasmique (SNARE, Ca²⁺). Au **pH neutre** du milieu extracellulaire, le cristal se dissout rapidement (texte de l'animation : « le cristal se dissout », sans cinétique, celle-ci n'étant pas mesurée directement in vivo), puis les hexamères se dissocient, et l'insuline circule sous forme de **monomère** [PMID 34436456]. Le **peptide C est libéré en quantité équimolaire**, et c'est pour cela qu'il sert de marqueur clinique de la sécrétion.
- **Lieu** : Golgi → TGN → granules immatures puis matures (cytoplasme) → membrane plasmique → espace extracellulaire et capillaires.
- **Ordres de grandeur** :

  | Grandeur | Valeur | Source |
  |---|---|---|
  | Maturation complète (marquage pulse-chase) | ≈ **3 h** | PMID 33146746, qui cite Davidson, Rhodes & Hutton 1988 (source primaire non consultée) |
  | pH du granule neuf → mûr | ≈ **5,7 → ≈ 5,2** (estimations) | PMID 34436456 |
  | Demi-vie de l'insuline stockée | ≈ **3 jours** | PMID 33146746 |
  | Temps de stockage avant libération (souris) | ≈ 96 h | PMID 32736074 |
  | Diamètre d'un granule | ≈ **0,3 µm** | PMID 12879249 |
  | Granule dans le modèle 3D cellPACK | 320 nm, dont un cœur cristallin de 200 nm | PMID 37529283 |
  | Molécules d'insuline par granule | de **200 000 à 1 million** selon les sources | PMID 37529283 |
  | Granules par cellule β | ≈ 10 000 ; souris ≈ 13 000 | **non vérifié** en source primaire |
  | Granules du *pool* immédiatement libérable | ≈ 50–200 | **non vérifié** en source primaire |

- **À retenir (lycée)** : la proinsuline est emballée dans des granules. Des enzymes y **découpent le peptide C** et laissent les chaînes A et B reliées par leurs ponts disulfure : c'est l'insuline. Elle est stockée sous forme d'**hexamères avec du zinc**, puis libérée par **exocytose** quand la glycémie monte.
- **Pour aller plus loin** : ordre des coupures et intermédiaires des-31,32 / des-64,65 ; PC2 (modèle établi chez la souris) et débat chez l'humain ; rôle du pH et du Ca²⁺ (dont le Ca²⁺ associé aux hexamères stockés) ; tri au TGN et dans les granules immatures ; cristallisation ; *pools* de granules et sécrétion biphasique ; proinsuline circulante comme marqueur de stress β.
- **Vigilance pour l'animation** : les coupures ont lieu **dans les granules**, pas dans le RE ni dans le cytosol. L'insuline n'est **pas un hexamère dans le sang** : on montre l'hexamère dans le granule et le monomère après la sécrétion. **Montrer PC1/3 aux deux jonctions (B/C d'abord), puis la CPE.** PC2 n'apparaît qu'en « aller plus loin », étiquetée « modèle établi chez la souris, contesté chez l'humain ».

---

## 4. Structures 3D utilisables (RCSB PDB)

Métadonnées vérifiées via l'API RCSB Data (`data.rcsb.org/rest/v1/core/entry/…`). Les dimensions ont été mesurées par moi sur les coordonnées des atomes lourds (étendues selon les axes principaux). **Licence** : les fichiers de l'archive PDB sont dans le domaine public (**CC0 1.0**). L'attribution aux auteurs est encouragée mais pas obligatoire [wwPDB, https://www.wwpdb.org/about/usage-policies]. Recommandation : citer l'identifiant PDB et l'article principal dans les crédits.

### 4.1 Insuline et proinsuline

**Zinc dans 1MSO (vérifié sur le fichier, relecture du 9 déc. 2026)** : l'unité asymétrique de 1MSO.cif contient 2 Zn ; chacun, sur l'axe d'ordre 3, est lié au NE2 de l'His B10 (2,09 et 2,10 Å) et à l'oxygène d'une eau (2,20 et 2,23 Å). Par la symétrie d'ordre 3, **chaque Zn est hexacoordiné : 3 His B10 + 3 molécules d'eau** (octaèdre). Distance Zn–Zn le long de l'axe ≈ **16,4 Å** (calcul sur src/data/insulin-structure.js, tiré de 1MSO-assembly1.cif). La planche dessine les liaisons Zn–N en bâtonnets et ne montre pas les eaux.

| Usage | PDB | Méthode / résolution | Contenu | Dimensions mesurées | Remarques |
|---|---|---|---|---|---|
| Hexamère **R6** (phénol), *pas pour le granule* | **1ZNJ** | Rayons X, 2,0 Å | Insuline **humaine**, 12 chaînes (6 A + 6 B) = **1 hexamère**, **2 Zn** dans l'unité asymétrique | ≈ 5,3 × 4,8 × 4,2 nm | **Correction (relecture du 8 déc. 2026)** : cristallisé avec **0,7 % de phénol** (conditions RCSB), sites de fixation du phénol (IPH) annotés, hélice B2–B22 dans les 6 chaînes B (distance Cα B1–B8 ≈ 11 Å, comme 1EV6, contre ≈ 21 Å dans 1MSO/3W7Y) : c'est un hexamère **R6**, conformation induite par les phénols dont la signification physiologique n'est pas établie [RCSB 1ZNJ ; PMID 30230185]. Même statut que 1EV6 : **ne pas l'utiliser pour le granule.** |
| **Hexamère T6 haute résolution (recommandé pour le granule)** | **1MSO** (assemblage 1) | Rayons X, 1,0 Å | Séquence humaine (peptides synthétiques), l'assemblage 1 donne 12 chaînes = hexamère T6 avec Zn | ≈ 5,0 × 4,9 × 3,9 nm | **Utiliser l'assemblage biologique, pas l'unité asymétrique** (4 chaînes seulement). **Piège** : le fichier d'assemblage contient **6 enregistrements Zn mais seulement 2 positions distinctes** (chaque Zn, sur l'axe d'ordre 3, est recopié 3 fois) : n'afficher que 2 Zn [fichier 1MSO-assembly1.cif]. |
| Hexamère R6 (contexte pharmaceutique) | 1EV6 | Rayons X, 1,9 Å | Hexamère R6 humain avec m-crésol | — | La conformation R6 est induite par des phénols (formulations). **Ne pas l'utiliser pour le granule.** |
| Hexamère T3R3 | 1TRZ | Rayons X, 1,6 Å | Insuline humaine T3R3, Zn | — | Utilisé par le modèle 3D de granule cellPACK [PMID 37529283]. |
| **Monomère (A + B)** | **3W7Y** (une paire de chaînes A/B) ou une paire A/B de 1MSO | Rayons X, 0,92 Å (3W7Y) | Insuline humaine 2Zn | Monomère ≈ 3 nm | **Piège** : l'« assemblage 1 » RCSB de 3W7Y est annoté « Hetero 6-mer ». Ce sont **6 chaînes, soit 3 monomères**, et non un hexamère d'insuline. Un hexamère d'insuline compte **12 chaînes**. |
| Monomère en solution | 2HIU | RMN, 10 modèles | Insuline humaine sans Zn, dans 20 % d'acide acétique | ≈ 3,0 × 2,8 × 2,4 nm | Utile pour l'insuline circulante. Prendre le modèle 1. |
| **Proinsuline** | **2KQP** | RMN | **Analogue monomérique modifié (« DKP ») : His B10→Asp, Pro B28→Lys, Lys B29→Pro**, 1 chaîne de 86 aa | longueur max ≈ 5,8 nm | **Ce n'est pas la proinsuline native.** La proinsuline native ne cristallise pas ; le domaine C est flexible et en grande partie désordonné [Yang et al. 2010, PMID 20106974]. À signaler dans le panneau « simplifications assumées ». |
| Préproinsuline (modèle prédit) | AlphaFold **AF-P01308-F1** (v6) | Prédiction | 110 aa | — | pLDDT moyen ≈ **52,9** (faible). Le signal et le peptide C ne sont pas fiables. Licence AlphaFold DB : CC BY 4.0 (**non re-vérifié**). À éviter ou à signaler comme « modèle prédit ». |
| *À éviter* | 4INS | Rayons X, 1,5 Å | Insuline de **porc** | — | Diffère de l'humaine en B30 (Ala au lieu de Thr) [PDB-101, motm 14]. Ne pas l'étiqueter « humaine ». |

### 4.2 Machines moléculaires (pour la forme et l'échelle)

| Objet | PDB recommandé | Méthode / résolution | Organisme | Contenu | Dimensions mesurées | Remarques |
|---|---|---|---|---|---|---|
| **Ribosome 80S** | **6QZP** | Cryo-ME, 2,9 Å | *Homo sapiens* | 80S humain complet (ARNr 28S, 5,8S, 5S et 18S ; environ 80 protéines, nombre exact non vérifié) | **≈ 30 × 27,5 × 26 nm** | [Natchiar et al. 2017, PMID 29143818] |
| Ribosome 80S (alternatives) | 4UG0 ; 4V6X ; 8GLP | 3,6 Å ; 5,0 Å ; 1,67 Å (carte consensus, grande sous-unité) | Humain | 4V6X : avec eEF2 et ARNt au site E. 8GLP : 80S avec ARNm et ARNt au site P, **sans eEF1A** (structure consensus affinée sur la grande sous-unité, issue de l'étude du décodage) [RCSB 8GLP] | — | [PMID 25901680 ; 23636399 ; 37020024] |
| **ARN polymérase II** | **5FLM** | Cryo-ME, 3,4 Å | *Bos taurus* | Pol II en transcription avec ADN matrice et ARN | **≈ 16 × 15 × 15 nm** | Pol II bovine = humaine à 7 résidus près [Bernecky et al. 2016, PMID 26789250] |
| Pol II (alternatives) | 1WCM ; 1I50 ; 7NVR ; 6GMH | 3,8 Å ; 2,8 Å ; 4,5 Å ; 3,1 Å | Levure ; levure ; Pol II de porc + Médiateur et facteurs humains ; porc + facteurs humains | 1WCM : 12 sous-unités. 1I50 : 10 sous-unités (≈ 15 nm). 7NVR : Médiateur + complexe de pré-initiation (facteurs généraux humains, Pol II de *Sus scrofa*, identique à 99,9 % à l'humaine) [RCSB 7NVR ; PMID 33902107]. 6GMH : complexe d'élongation | — | 7NVR pour l'initiation ; 6GMH pour l'élongation |
| **ARNt** | **1EHZ** | Rayons X, 1,93 Å | Levure (ARNt^Phe) | ARNt complet en L | **≈ 8,2 × 6,3 × 3,3 nm** | Référence de forme classique. Alternative humaine : 1FIR (ARNt^Lys3, 3,3 Å). |
| **Ribosome + Sec61** | **3J7Q** | Cryo-ME, 3,4 Å | *Sus scrofa* | Ribosome de mammifère au repos + Sec61 | — | [Voorhees et al. 2014, PMID 24930395] |
| Sec61 ouvert par un peptide signal | **3JC2** | Cryo-ME, 3,6 Å | Canin / bovin | Sec61αβγ + peptide signal | — | [PMID 26721998] |
| Ribosome + chaîne naissante + Sec61 | 6R7Q | Cryo-ME, 3,9 Å | Mammifère | Chaîne naissante en pause (XBP1u) | — | [PMID 31246176] |
| **SRP** | **7NFX** | Cryo-ME, 3,2 Å | Humain / lapin | Ribosome-chaîne naissante + SRP + récepteur de la SRP | — | [PMID 34020957] |
| Nucléosome | 1KX5 | Rayons X, 1,94 Å | — | Particule cœur, 147 pb | ≈ 11 nm (**valeur de manuel**, non mesurée ici) | Pour la chromatine |
| ADN B | 1BNA | Rayons X, 1,9 Å | Synthétique | Dodécamère d'ADN B | diamètre ≈ 2 nm (**valeur de manuel**) | |

---

## 5. Échelles et proportions

### 5.1 Tailles

| Objet | Taille | Source / méthode |
|---|---|---|
| Double hélice d'ADN | Ø ≈ 2 nm ; 0,34 nm par pb ; ≈ 10,5 pb par tour | Valeurs de manuel (**non re-vérifiées en ligne**) |
| Gène INS déroulé (1 431 pb) | ≈ 0,49 µm si l'ADN était étendu | Calcul : 1 431 × 0,34 nm |
| Nucléosome | ≈ 11 nm ; 147 pb enroulées en ≈ 1,65 tour de superhélice gauche autour de l'octamère d'histones | 1KX5 (titre « NCP147 ») ; diamètre = valeur de manuel ; 1,65 tour : *Methods Enzymol* 2011, PMID 21195232 (résumé consulté sur Europe PMC le 13 déc. 2026, citant Luger et al. 1997) ; superhélice gauche : *Nat Commun* 2018, PMID 30266901 (résumé) ; rayon et pas de la superhélice dessinés stylisés |
| ARN polymérase II | ≈ 15–16 nm | Mesuré sur 1I50 et 5FLM |
| Insuline monomère | ≈ 3 nm | Mesuré sur 2HIU |
| Insuline hexamère | ≈ 5 × 5 × 4 nm | Mesuré sur 1ZNJ et 1MSO |
| Proinsuline | ≈ 5–6 nm, extrémité flexible | Mesuré sur 2KQP (analogue) |
| ARNt | ≈ 8 × 6 nm (forme en L) | Mesuré sur 1EHZ |
| Ribosome 80S | ≈ 26–30 nm ; ≈ 4,3 MDa | Mesuré sur 6QZP. Masse : recherche web (source citée : Nucleic Acids Res 2014, PMC3973290, Fig. 1), **non vérifiée en texte intégral**. Wikipédia donne ≈ 3,2 MDa (**incohérence** ; valeur générique eucaryote, non spécifique de l'humain). |
| Pore nucléaire | ≈ 100–120 nm de diamètre ; canal ≈ 40–60 nm ; ≈ 125 MDa | PMID 20844488 ; PMID 41943216 |
| Granule de sécrétion | ≈ 300 nm (cœur cristallin ≈ 200 nm) | PMID 12879249 ; PMID 37529283 |
| Noyau / cellule β | ≈ 5–10 µm / ≈ 10–15 µm | **non vérifié** |
| Citerne du Golgi (diamètre) | ≈ 0,5–1 µm (valeur utilisée : ≈ 0,7 µm) | **non vérifié** : la source proposée en relecture (PMC8579194, Pennauer et al. 2021) ne donne que des variations relatives ; aucune mesure absolue retrouvée en texte intégral |
| Vésicules du Golgi (COPI, COPII) | ≈ 50–100 nm ; COPII ≈ 60–70 nm (plantes et algues, tomographie) | **non vérifié** pour les cellules de mammifère (résultat de recherche seulement) |
| Espace périnucléaire (entre les deux membranes de l'enveloppe) | ≈ 30–50 nm | **non vérifié** (valeur de manuel) |
| Lumière du RE (épaisseur d'une citerne) | ≈ 30–60 nm | **non vérifié** (valeur de manuel) |
| Tunnel de sortie du ribosome | ≈ 8–10 nm de long, 1–2 nm de large ; 30–40 aa | longueur : **non vérifié** (valeur de manuel ; Voss et al. 2006, PMID 16784753, consulté : le résumé ne donne aucune longueur) ; capacité : borne haute ≈ 39 aa [PMID 5458992], borne basse non vérifiée (facts exitTunnelCapacity) |
| Pore nucléaire : limite de diffusion passive | ≈ 40–60 kDa (barrière douce, pas un seuil net) | **non vérifié** (valeur de manuel) |

**Rapports utiles pour l'animation** (dérivés des tailles ci-dessus) :

| Comparaison | Rapport approximatif |
|---|---|
| Ribosome / hexamère d'insuline | ×6 |
| Ribosome / monomère d'insuline | ×10 |
| Ribosome / ARNt | ×3,5 |
| Ribosome / Pol II | ×2 |
| Pore nucléaire / ribosome | ×4 |
| Granule / ribosome | ×10 |
| Cellule / granule | ×40 |
| Largeur de l'ADN / largeur d'un ribosome | 1/15 |

### 5.2 Ce qu'on peut tricher sciemment (à signaler dans le panneau)
- **Zooms successifs** : il est impossible de montrer en même temps la cellule (10 µm) et un codon (1 nm). On utilise des changements d'échelle explicites, avec un **indicateur d'échelle visible** (barre en nm ou en µm).
- **Encombrement** : le cytoplasme réel est saturé de macromolécules (le modèle cellPACK du granule teste des concentrations cytosoliques de 0,06 à 0,2 g/mL [PMID 37529283] ; valeur cellulaire précise **non vérifiée**). On peut l'alléger pour la lisibilité, en le disant.
- **Nombre** : on montre un seul ribosome sur l'ARNm, alors qu'il y a en réalité des **polysomes** (plusieurs ribosomes par ARNm).
- **ARNm étiré** : dans la réalité, il est compacté en mRNP. On peut l'étirer pour la lecture des codons, en le disant.

### 5.3 Vitesses réelles et vitesses d'animation

| Processus | Vitesse ou durée réelle | Source | Suggestion pour l'animation |
|---|---|---|---|
| Transcription (Pol II) | ≈ 0,5–2,4 kb/min (≈ 8–40 nt/s), **mesuré dans des cellules souches embryonnaires de souris** (GRO-seq) ; gène INS en ≈ 40 s – 3 min (cf. étape 1) | PMID 24843027 (le résumé confirme le modèle cellulaire ; la plage chiffrée vient du texte intégral, non relu le 9 déc. 2026) | Montrer quelques dizaines de nt au ralenti, puis accélérer (affichage « ×N ») |
| Épissage | 20–30 s par intron (gène rapporteur de la β-globine, cellules humaines) | PMID 24035393 ; PMID 20921136 | Accéléré, durée réelle affichée (« Accéléré : en réalité 20 à 30 s par intron ») ; fait `splicingTime` |
| Coupure en 3′ et polyadénylation | **non chiffré ici** (aucune durée sourcée retenue) | — | Ellipse déclarée, sans durée réelle affichée (« Accéléré : coupure et queue poly(A) condensées ») ; revue C2 passe 5 |
| Trajet de la mRNP jusqu'au pore | 5–40 min | PMID 20453848 (résumé) | Raccourci et accéléré, durée réelle affichée (« Accéléré : en réalité 5 à 40 min ») |
| Export à travers un pore | ≈ 180 ms (ARNm de la β-actine, cellules de souris) | PMID 20844488 | Ralenti ×50 (accrochage, libération), ×100 (passage) ; voir §7.1 n° 30 |
| Aminoacylation d'un ARNt | **non chiffrée ici** (aucune durée sourcée retenue) | — | Ralenti sans facteur, mention « durée réelle non chiffrée ici » (chapitre 4) |
| Balayage 5'UTR | ≈ 100 nt/s (*in vitro*, composants de levure) | PMID 36334590 | Ralenti ×10 à l'écran (`SCAN_SLOW`) : les 46 nt balayés depuis la position d'accrochage durent ≈ 4,6 s au lieu de ≈ 0,5 s (chapitre 5) |
| Élongation de la traduction | ≈ 5,6 aa/s ; préproinsuline < 20 s | PMID 22056041 ; PMID 30230185 | Ralenti ≈ 1 codon/s pour les 5–10 premiers codons, puis accéléré. Chapitre 6 : cycle du codon 2 ≈ ×140 (rejets compris), codons 3 et 4 ≈ ×30, codons 5 à 8 de ×11 à ×6, ellipse des codons 9 à 58 (≈ 9 s réelles à 5,6 aa/s), codon 59 ≈ ×17 ; facteur affiché |
| Essais d'ARNt au site A | des ARNt incorrects entrent et sortent avant le bon | PMID 37020024 | Montrer **au moins 1–2 rejets** avant chaque acceptation dans la séquence au ralenti |
| Synthèse globale | ≈ 6 000 préproinsulines/s par cellule β (valeur citée par une revue, source primaire non relue) | PMID 30230185 | Plan large avec de nombreux ribosomes sur le RE |
| Acidification / maturation des granules | ≈ 30 min / ≈ 3 h | PMID 33146746 | Ellipse temporelle signalée (« quelques heures plus tard ») |
| Stockage | jours (demi-vie ≈ 3 j) | PMID 33146746, cité via une revue (Marsh et al. 2007 via Omar-Hmeadi 2021), source primaire non consultée | Écriteau |
| Sécrétion | 1re phase en minutes | PMID 12879249 | Temps réel possible |

**Règle** : chaque séquence accélérée ou ralentie doit afficher un **facteur de temps** ou une horloge.

---

## 6. Idées fausses fréquentes à ne pas propager

| # | Idée fausse | Réalité | Ce que l'animation doit faire |
|---|---|---|---|
| 1 | Le ribosome est une « tête de lecture » rigide qui glisse en continu | C'est une machine de 4,3 MDa faite surtout d'ARN. Ses sous-unités tournent l'une par rapport à l'autre, les ARNt passent par des états hybrides, et l'ARNm avance **par pas de 3 nt** grâce à eEF2·GTP | Mouvement **par saccades** (un codon à la fois), léger mouvement de rotation des sous-unités |
| 2 | Le bon ARNt arrive toujours du premier coup | Des ARNt arrivent au hasard (diffusion) ; les mauvais sont rejetés et le bon est sélectionné | Montrer des rejets ; montrer les ARNt avec eEF1A |
| 3 | Un gène = une protéine, directement | Il faut un pré-ARNm, l'épissage, la traduction, puis des coupures (préproinsuline → proinsuline → insuline + peptide C) | Montrer les **3 formes successives de la protéine** : préproinsuline (110 aa), proinsuline (86 aa), puis insuline (chaînes A + B), avec le **peptide C** libéré à part à la dernière étape |
| 4 | L'ADN sort du noyau / le gène va au ribosome | L'ADN reste dans le noyau ; c'est sa copie, l'ARNm, qui sort par les pores (les ARNt et les sous-unités du ribosome sortent aussi [PMID 9660920]) | Aucun ADN hors du noyau |
| 5 | Confusion brin matrice / brin codant | L'ARN est complémentaire du brin **matrice** et a la séquence du brin **codant** (T → U) | Étiqueter les deux brins ; mettre en évidence le brin matrice pendant la transcription |
| 6 | T dans l'ARN, U dans l'ADN | ADN : A, T, G, C ; ARN : A, **U**, G, C | Vérification automatique : aucun T dans les ARN affichés |
| 7 | L'ARN est synthétisé de 3' vers 5' ou la protéine de C vers N | ARN de 5' vers 3' ; protéine de N vers C ; l'ARNm est lu de 5' vers 3' | Étiqueter 5'/3' et N/C |
| 8 | L'ARNt est un trèfle plat | Forme en L en 3D | Utiliser 1EHZ |
| 9 | Les acides aminés « flottent » et se fixent directement sur l'ARNm | Ils sont toujours portés par un ARNt chargé par une aaRS | Pas d'acide aminé seul au contact de l'ARNm |
| 10 | La liaison peptidique est faite par une protéine enzyme | C'est l'**ARN ribosomique** (ribozyme) | Mettre en évidence l'ARNr au centre peptidyl-transférase |
| 11 | Un ARNt reconnaît le codon stop | Ce sont des facteurs de terminaison protéiques (eRF1) | eRF1 au site A sur UAG |
| 12 | L'insuline est fabriquée directement sous sa forme finale à deux chaînes | Elle est synthétisée en **une seule chaîne** (préproinsuline), puis coupée | Montrer la chaîne unique, puis les coupures |
| 13 | Le peptide C est un déchet inutile, ou il reste attaché | Il est excisé et co-sécrété en quantité équimolaire ; c'est un marqueur clinique | Le montrer sortir avec l'insuline |
| 14 | Les ponts disulfure se forment dans le cytosol ou sur le ribosome | Ils se forment dans la lumière **oxydante** du RE, aidés par la famille PDI | Ponts formés seulement après la translocation |
| 15 | Le glucose active le gène et l'insuline produite est aussitôt sécrétée | Réponse aiguë : exocytose de granules **déjà stockés** et augmentation de la **traduction** ; la transcription du gène augmente aussi dès la première heure (pré-ARNm, îlots humains), mais l'ARNm mature n'augmente qu'après environ deux jours (48 h, îlots humains) [PMID 17327454] | Montrer les stocks en premier, puis la reconstitution |
| 16 | La protéine sort de la cellule par un « trou » de la membrane | Elle sort par **exocytose** (fusion du granule) | Fusion membranaire explicite |
| 17 | L'insuline circule sous forme d'hexamère | Stockée en hexamère/cristal ; circule en **monomère** | Montrer la dissociation après la sécrétion |
| 18 | Les introns sont « inutiles » ou coupés au hasard | Ils sont excisés précisément aux sites GU…AG, sous forme de lasso | Lasso, sites marqués |
| 19 | Tous les ribosomes sont « sur » le RE | Les ribosomes sont les mêmes partout ; c'est la protéine traduite (peptide signal) qui les adresse au RE | La traduction **commence dans le cytosol** puis le ribosome est adressé au RE |
| 20 | La boîte TATA ou le promoteur est transcrit et traduit | Le promoteur est en amont du site +1 et n'est pas dans l'ARNm | L'ARN commence au site +1, après la boîte TATA |
| 21 | Un hexamère d'insuline compte 6 chaînes | C'est l'assemblage de **6 molécules** d'insuline, soit **12 chaînes** (6 A + 6 B), autour de 2 Zn²⁺ | Hexamère à 12 chaînes et 2 Zn (section 4.1) |
| 22 | L'épissage a lieu dans le cytoplasme, après l'export | L'épissage a lieu **dans le noyau**, en grande partie pendant la transcription ; c'est l'ARNm mature, et non le pré-ARNm, qui est exporté | Lasso excisé dans le noyau, avant le passage du pore |
| 23 | Le ribosome (ou Sec61) coupe le peptide signal | C'est le **complexe signal peptidase** de la membrane du RE, côté lumière [PMID 34388369] | Coupure par la signal peptidase, côté lumière, après la translocation (étape 6) |

---

## 7. Simplifications

### 7.1 Simplifications acceptables (à afficher dans le panneau « Simplifications assumées »)

1. Le cytoplasme et le nucléoplasme sont dépeuplés pour la lisibilité (la réalité est très encombrée).
2. Un seul ribosome sur l'ARNm, alors qu'il y a en réalité des polysomes.
3. Les échelles de temps sont accélérées ou ralenties (facteur affiché, ou mention « durée réelle non chiffrée » quand la durée réelle n'est pas connue).
4. Les échelles spatiales changent par zooms successifs (barre d'échelle affichée).
5. Les facteurs généraux de transcription, le Médiateur et les facteurs spécifiques de la cellule β ne sont pas dessinés : seule la Pol II est montrée sur le promoteur (détail au n° 21).
6. Le splicéosome est représenté par un seul complexe, sans ses étapes d'assemblage.
7. Le transport du noyau à l'ARNm traduit est raccourci (le remodelage de la mRNP n'est pas montré).
8. Les facteurs d'initiation de la traduction sont regroupés, sauf la coiffe, la 40S, Met-ARNtᵢ et la 60S.
9. La voie SRP co-traductionnelle est la seule montrée en niveau « lycée ». La voie post-traductionnelle Sec62 est mentionnée dans « aller plus loin ».
10. Les ponts disulfure apparaissent dans l'ordre consensus (B19–A20, puis B7–A7, puis A6–A11), présenté comme l'ordre le plus fréquent établi *in vitro* et non comme un ordre strict [PMID 30230185, PMC6463291], sans les intermédiaires mal appariés.
11. Golgi et TGN sont résumés en quelques citernes, sans le transport vésiculaire détaillé.
12. Seuls PC1/3 (aux deux jonctions) et la CPE sont montrés, conformément aux données humaines [PMID 32291281]. PC2, l'enzyme de la jonction C/A dans le modèle établi chez la souris, n'apparaît qu'en « aller plus loin », avec la mention « contestée chez l'humain ».
13. La proinsuline est représentée à partir d'un **analogue RMN (2KQP)** ou d'une forme stylisée, et le domaine C est montré flexible.
14. La sécrétion est montrée pour un seul granule ; en réalité, une petite fraction seulement des milliers de granules est libérée lors d'une stimulation (*pool* immédiatement libérable de l'ordre de 50–200 granules : **non vérifié**).
15. Les couleurs sont conventionnelles (A/T/G/C/U, chaînes A/B/C) et n'ont pas de réalité physique. Les perles de la chaîne A sont un peu plus petites que celles de la chaîne B (second indice, sans la couleur, pour les personnes qui confondent le vert et l'orange) ; les cystéines pontées sont teintées en jaune (soufre) aux chapitres 9 et 10.
16. Les molécules d'eau, les ions (sauf Zn²⁺ et Ca²⁺ quand c'est pertinent) et la chromatine compacte sont omis ; autour du gène, la chromatine est stylisée (point 18).
17. La plongée de la cellule au gène est continue : l'échelle change sans rupture d'environ 4 ordres de grandeur, et la barre d'échelle suit. Les détails de la cellule (pores, ribosomes) restent grossis comme à l'échelle propre de la cellule.
18. La chromatine est stylisée : fibres floues pour le noyau, puis ADN « en collier de perles » (nucléosomes de ≈ 11 nm, 147 pb chacun [1KX5]) de part et d'autre du gène. La disposition des fibres, leur épaisseur, l'espacement des nucléosomes et la position du gène dans le noyau ne sont pas réels. Le gène lui-même est montré nu, sans nucléosome, pour la lisibilité. Autour de chaque nucléosome, l'ADN fait ≈ 1,65 tour en superhélice gauche (§5.1, PMID 21195232) ; rayon et pas de l'enroulement sont stylisés, l'ADN y est un tube lisse (passe 4 de la revue D5).
19. La sécrétion est montrée pour quelques granules seulement (voir point 14) ; le cœur cristallin se dissout dès l'ouverture du pore de fusion (pH neutre du milieu extracellulaire) ; les grains qui sortent par le pore de fusion figurent le contenu qui se disperse, pas des molécules à l'échelle ; le granule neuf qui bourgeonne au réseau trans-golgien est dessiné sans son manteau de clathrine (montré au chapitre 10) et avec un cœur dense déjà formé. La reconstitution des stocks (traduction accrue des ARNm présents en moins d'une heure ; transcription du gène accrue elle aussi dès la première heure, mais l'ARNm mature n'augmente qu'après environ deux jours (48 h, îlots humains) [PMID 12928442 ; PMID 17327454]) est résumée par l'apparition de granules neufs près du Golgi, avec une ellipse de temps affichée. Les granules neufs apparaissent déjà mûrs : en réalité, un granule neuf est immature (il contient de la proinsuline) et mûrit en environ 3 h [PMID 33146746].
20. Les ribonucléosides triphosphates (ATP, GTP, CTP, UTP) sont des perles de la couleur de leur base, sans leurs trois phosphates ; le pyrophosphate libéré à chaque ajout et les ions Mg²⁺ du site actif ne sont pas montrés.
21. Les facteurs généraux de transcription (TFIID avec la TBP sur la boîte TATA, TFIIB, TFIIH…), le Médiateur et les facteurs spécifiques de la cellule β ne sont pas dessinés au chapitre 1 : la Pol II paraît se poser seule sur le promoteur, puis ouvrir l'ADN (en réalité, TFIIH ouvre l'ADN).
22. La coiffe 5′ est posée pendant la transcription, quand l'ARN atteint 20 à 30 nt ; elle n'est montrée qu'au chapitre suivant.
23. La transcription n'est montrée que sur les 48 premiers nucléotides (exon 1, 42 nt, puis le début de l'intron 1) ; le reste du gène (1 431 pb au total) est une ellipse.
24. La forme de l'ARN polymérase II est stylisée (taille réelle, 15–16 nm) ; elle est ouverte en façade pour laisser voir la bulle de transcription, et le trajet de sortie de l'ARN est relevé pour rester lisible.
25. Le pore nucléaire que traverse la caméra au chapitre 0 est encore agrandi (≈ 500 nm de diamètre extérieur dessiné au lieu de 100–120 nm) et dessiné vide : en réalité, son canal central (≈ 40–60 nm) est rempli de nucléoporines (barrière FG) qui trient ce qui entre et sort [PMID 20844488 ; canal ≈ 40–60 nm et barrière FG : PMID 41943216]. Ce n'est pas un passage libre, et l'ADN ne quitte jamais le noyau.
26. **Ordre de la maturation (chapitre 2)** : coiffe, épissage de l'intron 1, épissage de l'intron 2, coupure en 3′, puis queue poly(A) sont montrés l'un après l'autre ; la fin de la transcription (du nucléotide 48 au site poly(A), puis 70 nt au-delà) est très accélérée. En réalité, ces étapes sont co-transcriptionnelles et se chevauchent (étape 2 ci-dessus, PMID 11313498). Clé du panneau : `processingOrder`.
27. **Splicéosome d'un bloc** : chaque intron a son splicéosome, dessiné comme un seul bloc stylisé posé sur la jonction, sans ses snRNP U1, U2, U4/U6 et U5 ni ses étapes d'assemblage (déclinaison du point 6 au chapitre 2). Clé : `spliceosomeBlock`.
28. **Coupure en 3′ stylisée** : CPSF, CstF, poly(A) polymérase et PABPN1 ne sont pas dessinés. L'ARN transcrit au-delà du site poly(A) (en réalité jusqu'à la terminaison, souvent plusieurs centaines à milliers de nt plus loin : **non vérifié** pour INS) est réduit à 70 nt dessinés, d'un gris neutre (ni bases colorées ni rôle d'intron) ; à la coupure, il s'écarte de l'ARNm avec la Pol II et se défait depuis son extrémité 5′ libre jusqu'à disparaître (dégradation de l'ARN resté attaché à la Pol II [PMID 27284201] par l'exonucléase XRN2, non dessinée [PMID 15565158] ; vitesse non montrée) ; après la coupure, cet ARN ne s'allonge plus alors que la Pol II avance encore (en réalité, elle continue de transcrire jusqu'à sa terminaison) ; la Pol II quitte l'ADN peu après le site et sort du champ, sans montrer sa terminaison réelle. Le signal AAUAAA (446–451) et le site majeur (465) viennent de NM_000207.3 (§2.3) ; l'écart de 14 nt est dans la fourchette 10–30 nt (étape 2). Clé : `cleavageStylized`.
29. **mRNP stylisée (chapitre 3)** : l'ARNm mature est montré replié en une pelote allongée et irrégulière (bâtonnet flexible, 5′ et 3′ aux deux bouts [PMID 36202822]), dont la tête se déroule en partie pour traverser le pore (déroulement observé pour la particule des anneaux de Balbiani [PMID 1586943]) ; ses bases prennent la couleur du squelette une fois l'ARN replié. Deux copies de NXF1–NXT1 et quelques protéines génériques de la mRNP (grains neutres) sont dessinées ; TREX, EJC, protéines de la coiffe (CBC) et de la queue (PABPN1) ne sont pas distingués, ni le remodelage côté cytoplasme. La forme exacte d'une mRNP est variable ; l'empaquetage commence pendant la transcription (étape 3, PMID 41943216) mais n'est montré qu'après la maturation. Clé : `mrnpCoil`.
30. **Trajet d'export raccourci et ralenti** : la mRNP va du gène au pore en quelques secondes d'animation, sur un trajet sinueux raccourci ; en réalité elle n'est pas guidée : elle diffuse, et met de 5 à 40 min à atteindre un pore [PMID 15205532 ; PMID 20453848]. La traversée (≈ 180 ms au total : accrochage au panier ≈ 80 ms, passage du canal 5–20 ms, libération côté cytoplasme ≈ 80 ms [PMID 20844488], mesurés pour l'ARNm de la β-actine dans des fibroblastes embryonnaires de souris) est ralentie ; le facteur de ralenti est affiché pour chaque phase. Accrochage et libération sont ralentis ×50 (`EXPORT_SLOW`) ; le passage du canal, trop bref à ce facteur pour être vu (moins de 1 s à l'écran), est ralenti davantage, d'un facteur calculé à partir de la borne haute de `mrnaExportTransportTime` pour durer au moins 2 s (×100 avec 20 ms ; `EXPORT_PASS_SLOW`) : à l'écran, le passage du canal paraît donc plus long, relativement à l'accrochage, qu'en réalité. Une mRNP peut aussi faire des allers-retours dans le pore ou y rester bloquée [PMID 20844488] : ce n'est pas montré. Un seul pore est montré, et l'enveloppe est vue en coupe : la moitié du pore et des deux membranes tournée vers la caméra est retirée, pour laisser voir le canal et sa barrière FG. La coiffe 5′ passe en tête, comme observé pour la particule pré-ARNm des anneaux de Balbiani (chironome) : la particule s'oriente à l'entrée du pore, se déroule et passe « with the 5' end of the RNA in the lead » [Mehlin, Daneholt & Skoglund 1992, *Cell* 69:605–613, PMID 1586943 : résumé consulté sur Europe PMC le 9 déc. 2026] ; dans des cellules humaines, la sortie se fait majoritairement 5′ en tête [Ashkenazy-Titelman et al. 2022, PMID 36202822]. Clé : `exportPath`.
31. **Charge de l'ARNt stylisée (chapitre 4)** : une seule synthétase, la MetRS, est montrée, seule et sous une forme générique de pince (sa forme réelle n'est pas reproduite ; chez l'humain, elle fait partie d'un complexe multi-synthétase, non dessiné [UniProt P56192]) ; l'ATP est une perle jaune (la base A) suivie de trois petites perles ivoire (ses phosphates), sans le ribose ni les ions Mg²⁺ ; l'aminoacyl-AMP reste dans le site actif jusqu'au transfert ; la réaction est ralentie, sans facteur (durée réelle non chiffrée ici, §5.3). Pour montrer que l'enzyme reconnaît l'anticodon [PMID 1408786], un ARNt d'un autre anticodon (l'ARNt-Ala 3′-CGI-5′, avec son inosine, qui lit le codon 2, GCC ; étape 4) s'approche et repart sans être chargé ; la correction (« édition ») n'est pas montrée. Le Met-ARNtᵢ chargé est montré seul : sa liaison à eIF2·GTP (complexe ternaire) n'apparaît qu'au chapitre 5, avec les facteurs d'initiation regroupés (point 8). Clé : `trnaChargingStylized`.
32. **Initiation condensée (chapitre 5)** : le complexe 43S arrive déjà assemblé (40S, facteurs d'initiation regroupés, Met-ARNtᵢ au site P) ; eIF4F est posé sur la coiffe ; la PABP, eIF5 et eIF5B ne sont pas dessinés ; l'hydrolyse du GTP d'eIF2 n'est pas représentée autrement que par le départ des facteurs, qui partent ensemble ; seuls les 90 premiers nucléotides de l'ARNm sont dessinés, en ligne droite (la suite, vers l'extrémité 3′, la queue poly(A) et la boucle coiffe–queue ne sont pas montrées). Le balayage est un glissement continu, ralenti ×10 (`SCAN_SLOW`, §5.3) ; le 43S s'accroche avec la coiffe juste à la sortie de l'ARNm, le site P vers le 15e nucléotide (position stylisée). Clé : `initiationStylized`.
33. **Élongation stylisée (chapitre 6)** : GTP et GDP ne sont pas dessinés (nommés avec eEF1A et eEF2) ; eEF1B (facteur d'échange GDP → GTP d'eEF1A, sous-unité catalytique EEF1B2, UniProt P24534, d'après les miroirs Protein Atlas et GeneCards consultés le 10 déc. 2026) n'est pas montré ; la rotation des sous-unités et les états hybrides A/P et P/E ne sont pas montrés ; l'ARNt désacylé quitte le site E dès la fin de chaque translocation ; le centre peptidyl-transférase (ARNr 28S) est figuré par une petite sphère qui s'allume pendant le premier transfert (celui qui est expliqué), pas aux suivants ; les deux derniers acides aminés de la chaîne sont écartés au PTC pour que le bâtonnet de la liaison peptidique se voie ; un ARNt rejeté est montré tenu juste au-dessus du codon, un peu en avant, sans s'y apparier (en réalité, il sonde l'appariement au même endroit que le bon avant d'être rejeté) ; pendant l'accélération, la grande sous-unité est rendue translucide pour montrer la chaîne qui entre dans le tunnel. Clé : `elongationStylized`.
34. **Rythme de l'élongation (chapitre 6)** : premier cycle très ralenti, puis de moins en moins (facteur affiché, calculé avec 5,6 aa/s) ; ellipse déclarée des codons 9 à 58. Deux ARNt rejetés au premier cycle, un aux deux suivants, aucun ensuite (en réalité, de nombreux essais à chaque codon) ; les ARNt rejetés sont des ARNt humains réels choisis pour l'exemple. Le peptide signal est montré entièrement sorti au codon 59 (24 aa + 35 aa de capacité retenue du tunnel ; fourchette déduite 54–64 = 24 + 30–40). Clé : `elongationPace`.
35. **Adressage au RE stylisé (chapitre 7)** : la SRP est une seule forme allongée (ARN 7SL et 6 protéines confondus : le domaine M de SRP54 à un bout, le domaine Alu à l'autre), posée sur la 60S en position stylisée ; le peptide signal tenu par SRP54 est dessiné en pelote serrée (en réalité, une hélice dans le sillon hydrophobe du domaine M [Janda et al. 2010, PMID 20364120]) ; le GTP n'est pas dessiné (nommé avec SRP54 et SRα) ; le récepteur de la SRP est un seul bloc (SRα et SRβ non distingués) ; Sec61 est un anneau d'hélices (sous-unités α, β et γ non distinguées), avec une porte latérale dont les deux hélices voisines s'écartent, et un bouchon figuré par une courte hélice opaque ; TRAP, Sec62/Sec63, l'OST et les autres translocons ne sont pas dessinés. Le ribosome reste immobile et c'est la membrane qui s'approche (mouvement relatif ; en réalité le complexe ribosome–SRP diffuse jusqu'à la membrane, en un temps non chiffré ici). L'élongation est montrée arrêtée dès la sortie du peptide signal, avant même l'arrivée de la SRP (étapes « peptide signal » et « SRP »), puis pendant la pause, comme un arrêt complet. Transfert, dans l'ordre de Connolly et al. 1991 [PMID 1851576] : SRP54 cède le peptide signal, qui s'engage dans l'entrée du canal pendant que le ribosome se pose sur Sec61, puis les GTP sont hydrolysés et la SRP repart (en réalité, ces étapes se recouvrent et leur durée n'est pas chiffrée ici) ; la partie 5′ de l'ARNm s'écarte de la membrane ; tant que la SRP et le peptide signal sont le sujet, la chaîne restée dans le tunnel est grisée (repère visuel). L'élongation reprend avec des cycles ralentis (facteur affiché, calculé avec 5,6 aa/s). Clé : `erTargetingStylized`.
36. **Chaîne dans le canal et dans la lumière (chapitres 7 et 8)** : le peptide signal est posé en boucle (épingle) dans Sec61 : région n côté cytosol, région h en hélice dans la porte latérale, région c sous l'anneau, côté lumière, jusqu'au site de coupure ; les limites des régions (n : 1–6, h : 7–17, c : 18–24) sont déduites de la séquence et marquées « non vérifié » (étape 6) ; la géométrie exacte de chaque résidu est stylisée. La boucle est montrée en place dès la reprise de l'élongation, plus tôt que ne le permet la longueur de chaîne sortie du tunnel (elle se forme en réalité à mesure que la chaîne s'allonge). La partie mûre est dessinée dans la lumière comme une boucle ouverte, au tracé irrégulier et légèrement agitée, qui s'allonge à mesure que la chaîne entre, sans repliement ni chaperon (le repliement est au chapitre 9). Clé : `translocatedLoop`.
37. **Terminaison stylisée (chapitre 8)** : les codons 72 à 76 sont lus à l'écran (cycles ralentis, facteur affiché), puis une ellipse déclarée saute les codons 77 à 108 (lus hors champ, durée réelle affichée à 5,6 aa/s) ; eRF1 garde la forme générique d'un ARNt (domaines non distingués) ; le GTP d'eRF3 n'est pas dessiné (nommé) ; ABCE1, qui sépare les sous-unités, n'est pas dessiné (nommé dans le texte). Après la séparation, la 40S quitte la membrane avec l'ARNm, l'ARNt désacylé et eRF1 (en réalité, eRF1 est libéré à la séparation : ABCE1 sépare le complexe post-terminaison en 60S d'une part, 40S liée à l'ARNt et à l'ARNm d'autre part [Pisarev et al. 2010, *Mol Cell* 37:196–210, PMID 20122402, résumé consulté le 11 déc. 2026]) ; la 60S reste liée au translocon, comme la plupart des grandes sous-unités [Seiser & Nicchitta 2000, PMID 10931837], puis s'estompe pour laisser voir la suite (son devenir n'est pas montré ; d'autres ribosomes lisent le même ARNm : polysome non montré). La chaîne libérée est montrée coulissant dans le tunnel puis dans le canal en quelques secondes ; en réalité, cette durée n'est pas chiffrée, et une part de la préproinsuline entre dans le RE après la traduction, par la voie de Sec62. eRF3 est rendu translucide pour laisser voir eRF1. Clé : `terminationStylized`.
38. **Coupure du peptide signal après la terminaison (chapitre 8)** : la coupure par le complexe signal peptidase est montrée après la terminaison et le départ de la 40S, selon l'ordre de l'étape 6 ; c'est aussi ce que l'étape 6, point 6, déduit pour la préproinsuline : avec 110 aa, la coupure ne peut guère précéder la fin de la synthèse, et une part importante a lieu dans les 10 min qui suivent [PMID 30230185] ; la coupure pendant la traduction ne vaut que dans le cas général, pour des protéines plus longues [Liaci & Förster 2021, PMID 34769302]. Le complexe signal peptidase est un seul bloc (SEC11A/C et SPCS1–3 non distingués), qui arrive par la membrane jusqu'au site de coupure, côté lumière. Le peptide signal est montré restant dans la porte latérale de Sec61 jusqu'à la coupure : c'est une représentation, car le passage du peptide signal de Sec61 au complexe signal peptidase n'est pas élucidé [Liaci & Förster 2021, PMID 34769302]. La région c du peptide signal est dessinée étirée côté lumière, presque à plat le long de la bicouche, pour que le site de coupure se voie (place stylisée). Le peptide signal coupé s'écarte d'une perle dans la bicouche, puis reste grisé et estompé : sa découpe par la peptidase du peptide signal n'est pas montrée. Clé : `signalCleavageTiming`.
39. **Repliement stylisé (chapitre 9)** : la chaîne passe de la boucle ouverte à la forme repliée en quelques secondes (durée réelle non chiffrée, étape 7), sans les intermédiaires mal appariés ; forme finale : carbones α des chaînes A et B de l'insuline (PDB 1MSO, Smith, Pangborn et Blessing 2003) agrandis au pas des perles (≈ ×4 : pas des perles 1,5 nm pour un pas des Cα de ≈ 0,38 nm ; la molécule est plus grande que ne l'indique la barre d'échelle), peptide C en boucle souple stylisée (aucune structure expérimentale de la proinsuline native, §7.1 n° 13) ; une seule PDI stylisée forme les trois ponts, dans l'ordre consensus (établi in vitro, non strict : point 10 et étape 7) ; ponts épaissis, cystéines pontées teintées en jaune (soufre) ; perles de la chaîne A réduites (× 0,65 : second indice, sans la couleur) ; les cystéines pontées sont aussi dessinées un peu plus grosses (× 1,45), second indice sans la couleur ; ERO1, BiP et les autres chaperons ne sont pas dessinés ; la dimérisation dans le RE n'est pas montrée ; avant chaque pont, les deux cystéines sont montrées un peu écartées puis rapprochées, pour que le geste se voie.
40. **Maturation finale stylisée (chapitre 10)** : deux échelles reliées par des ellipses déclarées : vue d'ensemble (Golgi et granule à leur échelle relative, citernes de l'ordre de 0,7 µm, ordre de grandeur non vérifié ; granule ≈ 0,3 µm) et vue moléculaire (une perle d'≈ 0,34 nm par acide aminé de la chaîne B, ≈ 0,22 nm pour la chaîne A (× 0,65, second indice sans la couleur), à l'échelle de la barre ; Zn²⁺ de 0,56 nm, point zincSphere) ; dans la vue d'ensemble, la proinsuline est grossie 1,6 fois pour rester visible ; un groupe de proinsulines suivies monte de citerne en citerne, de la face cis à la face trans (stylisé), entouré d'un halo, les proinsulines résidentes des citernes étant désaturées de moitié (repère visuel, sans réalité) ; le granule bourgeonne au rebord trans et s'en détache en quelques secondes ; les vésicules de transport du RE au Golgi sont dessinées sans manteau (COPII non vérifié pour l'insuline, étape 8) ; le passage de la face cis à la face trans est montré sans mécanisme (maturation des citernes ou transport vésiculaire non tranchés ici) ; l'hexamère de proinsuline reprend la disposition de l'hexamère d'insuline T6 de 1MSO (aucune structure expérimentale de l'hexamère de proinsuline), boucles C stylisées tournées vers l'extérieur ; les trois dimères arrivent déjà formés (dimérisation dans le RE, étape 7) ; les deux Zn²⁺ de l'hexamère de proinsuline sont signalés par une lueur vue à travers les chaînes (repère visuel) ; V-ATPase et ZnT8 ne sont pas dessinés (nommés) ; une seule PC1/3 et une seule CPE, stylisées, coupent et taillent une molécule mise en avant, pendant que les cinq autres de l'hexamère sont converties en même temps (en réalité la conversion est asynchrone : 50 % de la proinsuline en ≈ 45 min) ; l'hexamère reste assemblé pendant la conversion (stylisé) ; chaque coupure de PC1/3 est marquée d'un bref éclat et d'un écart d'une perle entre les deux bouts (repère visuel) ; la CPE, exopeptidase, libère un à un les résidus basiques C-terminaux, le dernier d'abord (Arg32 puis Arg31 ; Arg65 puis Lys64) [Germanos et al. 2021, PMID 34436456 ; UniProt P16870] : les résidus retirés, en réalité des acides aminés libres, s'écartent puis ne sont plus dessinés ; acidification, perte du manteau de clathrine et conversion sont montrées l'une après l'autre, alors qu'elles se chevauchent en réalité [Omar-Hmeadi & Idevall-Hagren 2021, PMID 33146746] ; le cœur dense est un empilement régulier stylisé d'hexamères (agencement du cristal non tiré d'une structure), montré en coupe (hexamères du premier plan omis) ; les peptides C s'éloignent vers le halo puis ne sont plus dessinés ; au plan final, cystéines pontées teintées en jaune (soufre), cœur dense assombri et flou, et les cinq autres molécules de l'hexamère effacées (elles restent en réalité assemblées autour des deux Zn²⁺).
41. **Mode « Ta séquence » (outil hors visite)** : la séquence saisie (ADN, brin codant) est traitée comme un ARNm prêt à être traduit : ni introns ni épissage, ni coiffe ni queue poly(A), aucune régulation (promoteur, facteurs de transcription, contrôle de la traduction) ; le premier AUG à partir de l'extrémité 5′ est pris comme codon initiateur, sans montrer le balayage et sans tenir compte du contexte de Kozak (étape 5a) ; les anticodons sont dessinés strictement complémentaires (pas d'appariement bancal) ; code génétique standard (NCBI, table 1) ; la lecture s'arrête au premier codon stop, que lit un facteur de terminaison (aucun ARNt) ; les nucléotides hors du cadre de lecture (avant l'AUG, après le stop, ou codon final incomplet) ne sont pas lus. Aucun compartiment n'est montré (noyau, export par le pore nucléaire, cytoplasme) ; toute la saisie est transcrite, sans site d'initiation (+1) ni fin de transcription ; aucun ribosome n'est dessiné, et aucun ARNt incorrect n'est essayé puis rejeté. L'exemple « insuline » est l'ARNm (NM_000207.3, nt 1–131) réécrit en ADN, c'est-à-dire un ADNc : dans le gène, le brin codant porte l'intron 1 (179 pb) entre les nucléotides 42 et 43 (§1.2) ; l'ARNm réel se lit jusqu'au codon 111 (UAG), au-delà de l'extrait. Clé : `yourSequence`.

### 7.2 Simplifications inacceptables (erreurs factuelles, bloquantes)

1. Une séquence, un codon ou un acide aminé qui diffère de la table 2.5.
2. Du T dans un ARN ou du U dans un ADN.
3. Une mauvaise polarité : ARN synthétisé de 3' vers 5', protéine allongée de C vers N, ARNm lu de 3' vers 5'.
4. De l'ADN hors du noyau, ou un ribosome qui lit l'ADN.
5. Une traduction dans le noyau.
6. Un nombre d'introns ou d'exons faux (INS : 3 exons, 2 introns), ou le 1er intron placé dans la partie codante.
7. Un codon stop reconnu par un ARNt, ou un codon stop autre que UAG pour INS.
8. Un peptide signal coupé ailleurs qu'après Ala24, ou coupé dans le cytosol.
9. Des ponts disulfure aux mauvaises positions, ou 2 ponts au total au lieu de 3.
10. L'insuline mature présentée en une seule chaîne, ou le peptide C laissé dans l'insuline mature.
11. Des coupures de la proinsuline placées dans le RE ou le cytosol.
12. L'insuline circulante montrée en hexamère.
13. Un ARNt montré comme un trèfle plat dans la vue 3D, sans mention.
14. Une protéine (et non l'ARNr) présentée comme le catalyseur de la liaison peptidique.
15. Une insuline de porc (4INS) présentée comme humaine.
16. Un analogue (2KQP) ou une prédiction (AlphaFold) présenté comme la structure native, sans mention.
17. PC2 montrée dans le cas principal, ou présentée comme établie chez l'humain sans la mention « modèle établi chez la souris, contesté chez l'humain ».
18. Un récit qui affirme que l'insuline libérée après un repas a été transcrite après ce repas.

---

## 8. Glossaire bilingue FR/EN

| Terme français | English term | Définition (FR) | Definition (EN) |
|---|---|---|---|
| Gène | Gene | Segment d’ADN transcrit en un ARN fonctionnel ou codant une protéine. | DNA segment transcribed into a functional or protein-coding RNA. |
| ADN (acide désoxyribonucléique) | DNA (deoxyribonucleic acid) | Double hélice de nucléotides A, T, G, C qui porte l’information génétique. | Double helix of A, T, G, C nucleotides carrying genetic information. |
| ARN messager (ARNm) | Messenger RNA (mRNA) | Copie d’un gène, maturée, lue par les ribosomes. | Processed copy of a gene, read by ribosomes. |
| Pré-ARNm (transcrit primaire) | Pre-mRNA (primary transcript) | ARN tout juste transcrit, contenant encore les introns. | Newly transcribed RNA that still contains introns. |
| Brin matrice | Template strand | Brin d’ADN lu par l’ARN polymérase ; l’ARN lui est complémentaire. | DNA strand read by RNA polymerase; the RNA is complementary to it. |
| Brin codant | Coding strand | Brin d’ADN de même séquence que l’ARNm (T à la place de U). | DNA strand with the same sequence as the mRNA (T instead of U). |
| Promoteur | Promoter | Région d’ADN en amont d’un gène où s’assemble la machinerie de transcription. | DNA region upstream of a gene where the transcription machinery assembles. |
| Boîte TATA | TATA box | Motif TATAAA vers −30, reconnu par la TBP. | TATAAA motif near −30, bound by TBP. |
| Facteur de transcription | Transcription factor | Protéine qui se fixe sur l’ADN et règle la transcription. | Protein that binds DNA and regulates transcription. |
| ARN polymérase II | RNA polymerase II | Enzyme à 12 sous-unités qui transcrit les gènes codant des protéines. | 12-subunit enzyme that transcribes protein-coding genes. |
| Transcription | Transcription | Synthèse d’un ARN à partir d’un modèle d’ADN. | Synthesis of RNA from a DNA template. |
| Exon | Exon | Partie du gène conservée dans l’ARNm mature. | Gene segment retained in the mature mRNA. |
| Intron | Intron | Partie du gène retirée du pré-ARNm par épissage. | Gene segment removed from pre-mRNA by splicing. |
| Épissage | Splicing | Excision des introns et ligature des exons. | Removal of introns and joining of exons. |
| Lasso | Lariat | Forme en boucle de l’intron excisé, fermée au point de branchement. | Looped form of the excised intron, closed at the branch point. |
| Point de branchement | Branch point | Adénosine de l’intron qui attaque le site 5′ lors de la 1re étape de l’épissage. | Intron adenosine that attacks the 5′ splice site in the first splicing step. |
| Splicéosome | Spliceosome | Complexe d’ARN et de protéines qui catalyse l’épissage. | RNA–protein complex that catalyzes splicing. |
| Coiffe 5′ | 5′ cap | Guanosine méthylée ajoutée à l’extrémité 5′ de l’ARNm. | Methylated guanosine added to the mRNA 5′ end. |
| Queue poly(A) | Poly(A) tail | Suite d’adénosines ajoutée à l’extrémité 3′ (environ 250 à l’ajout, puis raccourcie dans le cytoplasme). | Stretch of adenosines added to the 3′ end (about 250 when added, later shortened in the cytoplasm). |
| Signal de polyadénylation | Polyadenylation signal | Motif AAUAAA qui dirige la coupure et l’ajout de la queue poly(A). | AAUAAA motif directing 3′ cleavage and poly(A) addition. |
| Région non traduite (UTR) | Untranslated region (UTR) | Partie de l’ARNm avant l’AUG (5′UTR) ou après le stop (3′UTR). | mRNA segment before the start codon (5′UTR) or after the stop codon (3′UTR). |
| Pore nucléaire (précisément : complexe du pore nucléaire) | Nuclear pore complex (NPC) | Grand complexe protéique de l’enveloppe nucléaire, porte d’entrée et de sortie du noyau. | Large protein complex in the nuclear envelope that gates nuclear traffic. |
| Canal central (du pore) | Central channel (of the pore) | Passage au centre du pore nucléaire (≈ 40–60 nm), rempli par la barrière FG. | Passage at the centre of the nuclear pore (≈ 40–60 nm), filled by the FG barrier. |
| mRNP (ribonucléoprotéine messagère) | mRNP (messenger ribonucleoprotein) | ARNm empaqueté avec ses protéines (dont le récepteur d’export), forme sous laquelle il quitte le noyau. | mRNA packed with its proteins (including the export receptor), the form in which it leaves the nucleus. |
| Site de clivage (site poly(A)) | Cleavage site (poly(A) site) | Point où le pré-ARNm est coupé, 10 à 30 nt après AAUAAA ; la queue poly(A) y est ajoutée. | Point where the pre-mRNA is cut, 10–30 nt after AAUAAA; the poly(A) tail is added there. |
| Codon | Codon | Triplet de nucléotides de l’ARNm qui code un acide aminé ou un stop. | mRNA nucleotide triplet specifying an amino acid or stop. |
| Anticodon | Anticodon | Triplet de l’ARNt complémentaire du codon. | tRNA triplet complementary to the codon. |
| Inosine (I) | Inosine (I) | Base modifiée, issue de la désamination d’une adénine (A34) de l’ARNt ; en 1re position de l’anticodon de certains ARNt, elle s’apparie à U, C ou A. | Modified base, made by deaminating an adenine (A34) of the tRNA; at the first anticodon position of some tRNAs, it pairs with U, C or A. |
| Cadre de lecture | Reading frame | Découpage de l’ARNm en codons successifs à partir de l’AUG. | Partition of the mRNA into successive codons from the AUG. |
| ARN de transfert (ARNt) | Transfer RNA (tRNA) | ARN en forme de L qui apporte un acide aminé au ribosome. | L-shaped RNA that delivers an amino acid to the ribosome. |
| Aminoacyl-ARNt synthétase | Aminoacyl-tRNA synthetase | Enzyme qui fixe le bon acide aminé sur son ARNt. | Enzyme that attaches the correct amino acid to its tRNA. |
| Ribosome | Ribosome | Machine d’ARN et de protéines formée d’une petite (40S) et d’une grande (60S) sous-unité (ribosome 80S ; les valeurs en S ne s’additionnent pas), qui traduit l’ARNm. | RNA–protein machine made of a small (40S) and a large (60S) subunit (80S ribosome; S values are not additive) that translates mRNA. |
| Sites A, P, E | A, P, E sites | Sites du ribosome pour l’aminoacyl-ARNt, le peptidyl-ARNt et l’ARNt sortant. | Ribosome sites for aminoacyl-, peptidyl- and exiting tRNA. |
| Codon initiateur | Start codon | AUG où commence la traduction ; il code la méthionine. | AUG where translation begins; encodes methionine. |
| Codon stop | Stop codon | UAA, UAG ou UGA ; il met fin à la traduction (UAG pour INS). | UAA, UAG or UGA; ends translation (UAG for INS). |
| Facteur d’élongation | Elongation factor | Protéine (eEF1A, eEF2) qui aide à apporter les ARNt ou à déplacer le ribosome. | Protein (eEF1A, eEF2) that delivers tRNAs or moves the ribosome. |
| Facteur de terminaison | Release factor | Protéine qui reconnaît le codon stop (eRF1, aidé de la GTPase eRF3) et libère la chaîne. | Protein that recognizes the stop codon (eRF1, helped by the GTPase eRF3) and releases the chain. |
| Peptidyl-transférase | Peptidyl transferase | Activité du ribosome qui forme la liaison peptidique, portée par l’ARNr. | Ribosomal activity forming the peptide bond, carried by rRNA. |
| Ribozyme | Ribozyme | ARN doté d’une activité catalytique. | RNA with catalytic activity. |
| Traduction | Translation | Synthèse d’une protéine à partir d’un ARNm. | Synthesis of a protein from an mRNA. |
| Polysome | Polysome | ARNm traduit en même temps par plusieurs ribosomes. | mRNA translated simultaneously by several ribosomes. |
| Peptide signal | Signal peptide | Séquence N-terminale qui adresse une protéine au réticulum endoplasmique. | N-terminal sequence targeting a protein to the endoplasmic reticulum. |
| Particule de reconnaissance du signal (SRP) | Signal recognition particle (SRP) | Complexe d’ARN et de protéines qui reconnaît le peptide signal et conduit le ribosome au RE. | RNA–protein complex that binds the signal peptide and brings the ribosome to the ER. |
| Translocon Sec61 | Sec61 translocon | Canal protéique de la membrane du RE par lequel passe la chaîne naissante. | ER membrane channel through which the nascent chain passes. |
| Réticulum endoplasmique rugueux (RER) ; synonyme : réticulum endoplasmique granuleux (REG), usuel en France | Rough endoplasmic reticulum (RER) | Réseau de membranes couvert de ribosomes, lieu d’entrée des protéines sécrétées. | Ribosome-studded membrane network where secretory proteins enter. |
| Signal peptidase (précisément : complexe signal peptidase) | Signal peptidase (precisely: signal peptidase complex) | Enzyme de la membrane du RE, faite de plusieurs sous-unités, qui coupe le peptide signal côté lumière. | Multi-subunit enzyme of the ER membrane that cleaves off the signal peptide on the lumen side. |
| Cytosol | Cytosol | Liquide du cytoplasme, hors des organites ; le ribosome libre et la SRP y circulent. | Fluid part of the cytoplasm, outside organelles, where free ribosomes and SRP move. |
| Translocation co-traductionnelle | Co-translational translocation | Passage de la chaîne dans le RE pendant sa synthèse. | Transfer of the chain into the ER during its synthesis. |
| Préproinsuline | Preproinsulin | Précurseur de 110 aa : peptide signal + chaîne B + peptide C + chaîne A, et deux paires de résidus basiques (RR, KR) aux jonctions. | 110-aa precursor: signal peptide + B chain + C-peptide + A chain, and two pairs of basic residues (RR, KR) at the junctions. |
| Proinsuline | Proinsulin | Précurseur de 86 aa sans peptide signal, replié dans le RE. | 86-aa precursor without signal peptide, folded in the ER. |
| Peptide C | C-peptide | Segment de 31 aa excisé de la proinsuline et co-sécrété avec l’insuline. | 31-aa segment excised from proinsulin and co-secreted with insulin. |
| Chaîne A / chaîne B | A chain / B chain | Les deux chaînes de l’insuline mature (21 et 30 aa). | The two chains of mature insulin (21 and 30 aa). |
| Pont disulfure | Disulfide bond | Liaison covalente S–S entre deux cystéines. | Covalent S–S bond between two cysteines. |
| Protéine disulfure isomérase (PDI) | Protein disulfide isomerase (PDI) | Enzyme du RE qui forme et corrige les ponts disulfure. | ER enzyme that forms and rearranges disulfide bonds. |
| Chaperon moléculaire | Molecular chaperone | Protéine qui aide une autre protéine à se replier. | Protein that assists the folding of another protein. |
| Appareil de Golgi | Golgi apparatus | Empilement de citernes qui modifie et trie les protéines. | Stack of cisternae that modifies and sorts proteins. |
| Réseau trans-golgien (TGN) | Trans-Golgi network (TGN) | Face de sortie du Golgi où se forment les granules. | Exit face of the Golgi where granules form. |
| Granule de sécrétion | Secretory granule | Vésicule (≈ 300 nm) où l’insuline est maturée et stockée. | Vesicle (~300 nm) where insulin is matured and stored. |
| Prohormone convertase (PC1/3, PC2) | Prohormone convertase (PC1/3, PC2) | Protéases qui coupent après des paires d’acides aminés basiques. | Proteases that cleave after pairs of basic residues. |
| Carboxypeptidase E | Carboxypeptidase E | Enzyme qui retire les acides aminés basiques C-terminaux après les coupures. | Enzyme that trims C-terminal basic residues after cleavage. |
| Granule immature / granule mature | Immature / mature granule | Granule tout juste formé au TGN, recouvert de clathrine, où la proinsuline est coupée ; puis granule acidifié qui stocke l’insuline cristallisée. | Newly formed, clathrin-coated granule where proinsulin is cleaved; then acidified granule storing crystallized insulin. |
| Intermédiaire des-31,32 | Des-31,32 proinsulin | Proinsuline coupée à la jonction B/C et débarrassée d’Arg31-Arg32 ; principal intermédiaire chez l’humain. | Proinsulin cleaved at the B/C junction with Arg31-Arg32 removed; main intermediate in humans. |
| Monomère | Monomer | Une molécule d’insuline (chaînes A + B) ; forme qui circule dans le sang. | One insulin molecule (A + B chains); the circulating form. |
| Hexamère | Hexamer | Assemblage de 6 molécules d’insuline (12 chaînes) autour de 2 ions zinc. | Assembly of six insulin molecules (12 chains) around two zinc ions. |
| Exocytose | Exocytosis | Fusion d’une vésicule avec la membrane plasmique qui libère son contenu. | Fusion of a vesicle with the plasma membrane releasing its content. |
| Cellule β | β cell | Cellule des îlots pancréatiques qui produit l’insuline. | Pancreatic islet cell that produces insulin. |
| Îlot de Langerhans | Islet of Langerhans | Amas de cellules endocrines du pancréas. | Cluster of endocrine cells in the pancreas. |
| Glycémie | Blood glucose (glycemia) | Concentration du glucose dans le sang. | Glucose concentration in the blood. |
| Transporteur de glucose (GLUT) | Glucose transporter (GLUT) | Protéine membranaire qui fait entrer le glucose dans la cellule (surtout GLUT1 et GLUT3 dans la cellule β humaine). | Membrane protein that carries glucose into the cell (mainly GLUT1 and GLUT3 in human β cells). |
| Glucokinase | Glucokinase | Enzyme qui phosphoryle le glucose dans la cellule β ; elle règle la vitesse du métabolisme du glucose. | Enzyme that phosphorylates glucose in the β cell, setting the rate of glucose metabolism. |
| Canal K_ATP | K_ATP channel | Canal potassique fermé par l’ATP, qui couple le métabolisme à l’activité électrique. | ATP-inhibited potassium channel linking metabolism to electrical activity. |
| Chromatine | Chromatin | ADN du noyau associé à des protéines, dont les histones des nucléosomes. | Nuclear DNA packaged with proteins, including the histones of nucleosomes. |
| Nucléosome | Nucleosome | Unité de base de la chromatine : 147 pb d’ADN enroulées autour d’un cœur d’histones (≈ 11 nm). | Basic unit of chromatin: 147 bp of DNA wrapped around a histone core (about 11 nm). |
| Chromosome | Chromosome | Une très longue molécule d’ADN et ses protéines ; le gène INS est sur le chromosome 11. | One very long DNA molecule with its proteins; the INS gene is on chromosome 11. |
| Ribonucléoside triphosphate (NTP) | Ribonucleoside triphosphate (NTP) | Nucléotide libre (ATP, GTP, CTP, UTP) que l’ARN polymérase ajoute à l’ARN. | Free nucleotide (ATP, GTP, CTP, UTP) that RNA polymerase adds to RNA. |
| Appariement des bases | Base pairing | Association de bases complémentaires : A avec T (ou U dans l’ARN), G avec C. | Association of complementary bases: A with T (or U in RNA), G with C. |
| Bulle de transcription | Transcription bubble | Région où l’ADN est ouvert dans l’ARN polymérase ; elle avance avec elle. | Region where DNA is held open inside RNA polymerase; it moves with the enzyme. |
| Hybride ARN-ADN | RNA–DNA hybrid | Court appariement (≈ 8–9 pb) entre l’ARN naissant et le brin matrice, dans le site actif. | Short pairing (about 8–9 bp) between the nascent RNA and the template strand, in the active site. |
| ARN naissant | Nascent RNA | ARN en cours de synthèse, encore relié à l’ARN polymérase ; c’est le début du pré-ARNm. | RNA still being made and still attached to RNA polymerase; it is the start of the pre-mRNA. |
| Aminoacylation (charge d’un ARNt) | Aminoacylation (tRNA charging) | Fixation d’un acide aminé sur l’extrémité 3′ de son ARNt par une aminoacyl-ARNt synthétase, en deux étapes : activation par l’ATP (aminoacyl-AMP), puis transfert. | Attachment of an amino acid to the 3′ end of its tRNA by an aminoacyl-tRNA synthetase, in two steps: activation by ATP (aminoacyl-AMP), then transfer. |
| ARNt initiateur (ARNtᵢ) | Initiator tRNA (tRNAᵢ) | ARNt qui porte la méthionine du codon initiateur ; seul ARNt qui entre directement au site P, avec eIF2. | tRNA carrying the methionine of the start codon; the only tRNA that enters the P site directly, with eIF2. |
| Facteur d’initiation (eIF) | Initiation factor (eIF) | Protéine qui aide à placer le ribosome sur le codon initiateur (eIF4F sur la coiffe, eIF2, eIF3…). | Protein that helps position the ribosome on the start codon (eIF4F on the cap, eIF2, eIF3…). |
| Complexe de pré-initiation 43S | 43S preinitiation complex | Petite sous-unité 40S portant des facteurs d’initiation et le complexe ternaire eIF2·GTP·Met-ARNtᵢ. | 40S small subunit carrying initiation factors and the eIF2·GTP·Met-tRNAᵢ ternary complex. |
| Balayage | Scanning | Glissement du complexe 43S le long de la 5′UTR, de 5′ vers 3′, jusqu’au codon initiateur. | Movement of the 43S complex along the 5′UTR, from 5′ to 3′, to the start codon. |
| Contexte de Kozak | Kozak context | Nucléotides qui entourent l’AUG et favorisent sa reconnaissance (surtout une purine en −3 et un G en +4 ; positions comptées depuis le A de l’AUG, +1). | Nucleotides around the AUG that favor its recognition (chiefly a purine at −3 and a G at +4; positions counted from the A of AUG, +1). |


Notes de rédaction (usage des termes, hors définitions) :

- *Signal peptidase* : les textes disent « la signal peptidase » (« the signal peptidase ») ; « complexe signal peptidase » seulement dans « aller plus loin ».
- *Cytosol* : le lieu du chapitre reste « cytoplasme » quand la scène montre tout ce qui entoure le noyau.

---

## 9. Grille de revue de rigueur scientifique

À appliquer à **chaque jalon** : storyboard, animatique, version alpha et version finale. Chaque critère est noté **0** (non conforme), **1** (partiellement conforme) ou **2** (conforme). Score pondéré = Σ (note/2 × poids).

**Seuil d'acceptation** : **≥ 85/100 ET aucun critère bloquant (B) à 0.** Un critère B à 1 impose une correction avant le jalon suivant.

| ID | Critère vérifiable | Méthode de vérification | Poids | Bloquant |
|---|---|---|---|---|
| S1 | Les séquences ADN, ARN et protéine affichées sont identiques à la table 2.5 / NM_000207.3 / NP_000198.1 | Test automatisé : diff entre les données du code et la table ; contrôle visuel de 10 codons tirés au hasard | 10 | B |
| S2 | Aucun T dans un ARN, aucun U dans un ADN | Test automatisé sur les chaînes affichées ; revue visuelle | 4 | B |
| S3 | Régions et numérotations correctes (signal 1–24, B 25–54, RR 55–56, C 57–87, KR 88–89, A 90–110 ; stop UAG) | Contrôle des étiquettes et des couleurs à chaque frontière | 6 | B |
| P1 | Polarités : ARN synthétisé 5'→3' ; ARNm lu 5'→3' ; protéine N→C ; brin matrice lu 3'→5' | Pause sur la frame de chaque étape ; étiquettes 5'/3' et N/C présentes | 6 | B |
| P2 | Brin matrice et brin codant correctement identifiés et étiquetés | Revue de la scène de transcription | 4 | |
| L1 | Bon compartiment pour chaque étape (transcription et maturation : noyau ; traduction : cytosol puis RER ; repliement : RE ; coupures : granules ; ADN jamais hors du noyau) | Liste de contrôle par scène | 8 | B |
| L2 | Ordre des étapes conforme à la section 3 (les chevauchements co-transcriptionnels sont admis) | Comparaison avec le storyboard | 3 | |
| A1 | Acteurs corrects et nommés (Pol II, splicéosome, NXF1/pore, aaRS, 40S/60S, eEF1A, eEF2, eRF1, SRP, Sec61, signal peptidase, PDI, PC1/3, CPE, Zn²⁺) | Liste de contrôle des étiquettes ; aucun acteur inventé | 7 | |
| A2 | Gène : 3 exons et 2 introns, intron 1 dans la 5'UTR, intron 2 dans le peptide C ; épissage en lasso | Revue de la scène d'épissage | 5 | B |
| A3 | Ponts disulfure : 3, aux positions B7–A7, B19–A20 et A6–A11, formés dans le RE | Contrôle des coordonnées 3D et des étiquettes | 5 | B |
| A4 | Coupures, **en numérotation de la préproinsuline (table 2.5)** : signal peptidase après Ala24, côté lumière du RE ; PC1/3 après Arg56 (jonction B/C), puis PC1/3 après Arg89 (jonction C/A) ; CPE retire Arg55-Arg56 et Lys88-Arg89 ; peptide C co-sécrété. Toute étiquette affichée nomme sa numérotation | Revue des scènes du RE et des granules | 5 | B |
| E1 | Proportions entre objets cohérentes avec la section 5.1 (±50 %) dans une même vue, ou tricherie signalée | Mesure à l'écran par rapport au ribosome | 5 | |
| S4 | Structures 3D conformes à la section 4.1 : bon identifiant PDB pour chaque objet (pas de 4INS porcine, pas de 2KQP ni d'AlphaFold présentés comme natifs) ; hexamère du granule en **T6** (1MSO), **jamais R6** (1ZNJ, 1EV6) ; **2 Zn** par hexamère (pas les 6 copies du fichier d'assemblage) ; **12 chaînes** (6 A + 6 B) par hexamère | Contrôle des fichiers chargés par le code et revue de la scène du granule | 4 | |
| E2 | Barre d'échelle ou indication de zoom à chaque changement d'échelle | Revue | 3 | |
| T1 | Facteur de temps affiché pour chaque séquence accélérée ou ralentie ; ordres de grandeur de la section 5.3 respectés dans les textes | Revue des textes et des écriteaux | 4 | |
| T2 | Récit glucose correct : stocks libérés d'abord, puis traduction et reconstitution (pas de « gène → sécrétion immédiate ») | Revue du script narratif | 4 | B |
| M1 | Aucune des idées fausses de la section 6 n'est propagée (vérifier les 23) | Liste de contrôle | 3 | |
| M2 | Sélection des ARNt avec au moins un rejet montré ; avancée du ribosome codon par codon | Revue de la séquence de traduction | 3 | |
| G1 | Terminologie FR et EN conforme au glossaire (section 8), sans faux-amis (par ex. « translocation » ≠ « translation ») | Relecture bilingue | 4 | |
| D1 | Panneau « Simplifications assumées » présent et complet (section 7.1), structures PDB créditées (ID et article) | Revue | 3 | |
| D2 | Contenu « aller plus loin » exact et nuancé : translocation post-traductionnelle, controverse PC2, GLUT1/3 chez l'humain, analogue 2KQP | Revue d'expert | 2 | |
| X1 | **Aucune des simplifications inacceptables de la section 7.2** n'est présente (vérifier les 18) | Liste de contrôle, scène par scène | 2 | B |
| **Total** | | | **100** | |

**Note sur les poids (relecture du 8 déc. 2026)** : la version précédente totalisait 101. Un point a été retiré à D2, le critère le moins vérifiable (« revue d'expert »). Pour faire place à S4 (structures 3D) et X1 (verrou bloquant sur la section 7.2), M1 passe de 6 à 3 (en partie couvert par X1), et A1, L2 et E1 perdent chacun 1 point. X1 a un poids faible parce qu'il agit surtout comme un verrou : à 0, il bloque le jalon.

**Procédure** : deux relecteurs indépendants, dont au moins un biologiste. Les écarts de plus de 10 points entre leurs scores sont arbitrés. Chaque non-conformité est consignée avec le numéro de frame ou de scène et le critère concerné.

---

## 10. Sources consultées

### Bases de données (consultées le 8 décembre 2026)
- NCBI Gene 3630 (INS) : https://www.ncbi.nlm.nih.gov/gene/3630
- NM_000207.3 : https://www.ncbi.nlm.nih.gov/nuccore/NM_000207.3
- NP_000198.1 : https://www.ncbi.nlm.nih.gov/protein/NP_000198.1
- NG_007114.1 (RefSeqGene) : https://www.ncbi.nlm.nih.gov/nuccore/NG_007114.1
- NC_000011.10 (GRCh38.p14), région 2 159 779–2 161 209 (brin −) et 400 pb en amont : https://www.ncbi.nlm.nih.gov/nuccore/NC_000011.10
- Autres variants : NM_001185097.2, NM_001185098.2, NM_001291897.2
- UniProt P01308 (INS_HUMAN) : https://www.uniprot.org/uniprotkb/P01308. Acteurs : P24928 (POLR2A), P07814 (EPRS1), P61619 (SEC61A1), P61011 (SRP54), P67812 (SEC11A), P68104 (EEF1A1), P13639 (EEF2), P62495 (ETF1/eRF1), P15170 (GSPT1/eRF3a), P07237 (P4HB/PDI), P29120 (PCSK1), P16519 (PCSK2), P16870 (CPE), Q8IWU4 (SLC30A8/ZnT8), Q9UK59 (DBR1, enzyme de débranchement du lasso)
- RCSB PDB (API Data) : 1ZNJ, 1MSO, 1EV6, 1TRZ, 3W7Y, 2HIU, 2KQP, 4INS, 6QZP, 4UG0, 4V6X, 8GLP, 5FLM, 1WCM, 1I50, 7NVR, 6GMH, 1EHZ, 1FIR, 3J7Q, 3JC2, 6R7Q, 7NFX, 1KX5, 1BNA : https://www.rcsb.org/structure/<ID>
- wwPDB, politique d'usage (CC0) : https://www.wwpdb.org/about/usage-policies
- AlphaFold DB AF-P01308-F1 : https://alphafold.ebi.ac.uk/entry/P01308
- PDB-101 Molecule of the Month : Insulin (https://pdb101.rcsb.org/motm/14), Ribosome (https://pdb101.rcsb.org/motm/121)

### Littérature (PubMed : https://pubmed.ncbi.nlm.nih.gov/<PMID>/)
- Hay & Docherty 2006, *Diabetes*, promoteurs de l'insuline : PMID 17130462 (résumé seulement)
- Liu et al. 2018, *Diabetes Obes Metab*, biosynthèse et repliement de la proinsuline : PMID 30230185 (PMC6463291, texte intégral)
- Ramzy, Asadi & Kieffer 2020, *Diabetes*, PC1/3 mais pas PC2 : PMID 32291281
- Sizonenko et al. 1993, *Diabetes*, cinétique de conversion de la proinsuline dans des îlots humains : PMID 8495816 (résumé)
- Dunn 2005, *Biometals* 18:295–303, zinc, hexamères de proinsuline et cristallisation de l'insuline (revue) : PMID 16158220 (résumé)
- Sun et al. 2020, *Diabetes* 69:954–964, dimérisation de la proinsuline dans le RE, MIDY : PMID 32139596 (résumé)
- Støy et al. 2007, *PNAS* 104:15040–15044, mutations hétérozygotes du gène INS et diabète néonatal permanent (16 probands, âge médian au diagnostic 9 semaines) : PMID 17855560 (résumé)
- Edghill et al. 2008, *Diabetes* 57:1034–1042, mutations d'INS : cause fréquente de diabète néonatal, rare chez l'enfant et l'adulte : PMID 18162506 (titre et résumé)
- Wright et al. 2013, terme MIDY et mutants mal repliés : PMID 24022479 (résumé)
- Wahle 1995, *J Biol Chem* 270:2800–2808, longueur de la queue poly(A) néosynthétisée (≈ 250 nt) : PMID 7852352 (résumé) ; Eckmann, Rammelt & Wahle 2011, *WIREs RNA*, revue sur la queue poly(A) : PMID 21957022
- Germanos et al. 2021, *Metabolites*, intérieur du granule : PMID 34436456 (PMC8401130, texte intégral)
- Omar-Hmeadi & Idevall-Hagren 2021, *Cell Mol Life Sci* : PMID 33146746 (PMC7966131, texte intégral)
- Autin et al. 2022, *QRB Discovery*, modèle 3D du granule : PMID 37529283 (PMC10392685)
- Rao et al. 2020, *J Struct Biol*, temps de maturation : PMID 32736074
- Wicksteed et al. 2003, *J Biol Chem* : PMID 12928442 ; Itoh & Okamoto 1980, *Nature* : PMID 6985712 ; Skelly et al. 1996, *Diabetes* : PMID 8522057
- Evans-Molina et al. 2007, *Diabetes* 56:827-835 : PMID 17327454 (îlots humains : pré-ARNm d'INS accrus en < 60 min, recrutement de la Pol II au promoteur ×2, ARNm mature accru à 48 h ; résumé lu le 9 déc. 2026).
- Luger et al. 1997, *Nature* 389:251 : PMID 9305837 (particule cœur du nucléosome ; le résumé donne 146 pb et ne donne pas de diamètre : les ≈ 11 nm restent une valeur de manuel).
- PMID 10688361 (*RNA*, 2000, Joseph et al., « Calculation of the relative geometry of tRNAs in the ribosome from directed hydroxyl-radical probing data ») : résumé, angle d'environ 45° entre les plans des ARNt des sites A et P ; PMID 1614849 (*Nucleic Acids Res*, 1992, Lim et al.) : résumé, définition des configurations R et S (les auteurs favorisaient R) (consultés le 13 déc. 2026).
- PMID 21195232 (*Methods Enzymol*, 2011, « A coupled equilibrium approach to study nucleosome thermodynamics ») : résumé, « 147bp of DNA is wrapped in 1.65 superhelical turns (Luger et al., 1997) » ; PMID 30266901 (*Nat Commun*, 2018) : résumé, tours de superhélice « left-handed » autour de l'octamère (consultés le 13 déc. 2026).
- McCulloch et al. 2011, *Mol Genet Metab*, GLUT1/3 vs GLUT2 : PMID 21920790
- Rorsman & Ashcroft 2018, *Physiol Rev* : PMID 29212789 ; Rorsman & Renström 2003, *Diabetologia* : PMID 12879249
- Jonkers, Kwak & Lis 2014, *eLife*, vitesse de la Pol II : PMID 24843027 (PMC4001325, texte intégral)
- Ingolia, Lareau & Weissman 2011, *Cell*, 5,6 aa/s : PMID 22056041 (PMC3225288, texte intégral)
- Holm et al. 2023, *Nature*, décodage humain : PMID 37020024
- Wang et al. 2022, *Cell*, balayage par la 40S : PMID 36334590
- Hinnebusch 2014, *Annu Rev Biochem* 83:779–812, mécanisme du balayage (complexe ternaire, inspection de chaque triplet, eIF5B et la 60S) : PMID 24499181 (résumé consulté le 10 déc. 2026)
- Kolitz & Lorsch 2010, *FEBS Lett* 584:396–404, ARNt initiateur (distinct de l'ARNt-Met d'élongation, chargé par la même MetRS, complexe ternaire avec eIF2·GTP, seul ARNt qui entre directement au site P) : PMID 19925799 (PMC2795131, résumé et introduction consultés le 10 déc. 2026)
- Meinnel, Mechulam, Fayat & Blanquet 1992, *Nucleic Acids Res* 20:4741–4746, la MetRS de mammifère reconnaît surtout l'anticodon : PMID 1408786 (PMC334226, résumé consulté le 10 déc. 2026)
- Perona & Gruic-Sovulj 2014, *Top Curr Chem* 344:1–41, réaction en deux étapes des aaRS (aminoacyl-adénylate, puis transfert sur A76) : PMID 23852030 (résumé consulté le 10 déc. 2026)
- Kozak 1987, *Nucleic Acids Res* 15:8125–8148, contexte de l'AUG chez les vertébrés : PMID 3313277 (résumé consulté le 10 déc. 2026)
- GtRNAdb, *Homo sapiens* (GRCh38/hg38), page de synthèse des gènes d'ARNt (ensemble de haute confiance, ARNt-Ala : AGC 26, CGC 4, TGC 8, aucun GGC ; 2 GGC dans « All Predictions », non retenus) : gtrnadb.ucsc.edu/genomes/eukaryota/Hsapi38/Hsapi38-summary.html (consultée le 10 déc. 2026)
- Torres et al. 2015, *Nucleic Acids Res* 43:5145–5157, inosine 34 des ARNt humains (ADAT2/ADAT3, ARNt-Ala(AGC)) : PMID 25916855 (PMC4446420, texte consulté le 10 déc. 2026)
- UniProt P56192 (MARS1, méthionine–ARNt ligase cytoplasmique humaine), section « Subunit » : complexe multi-synthétase (consultée le 10 déc. 2026)
- Grünwald & Singer 2010, *Nature* 467:604–607, export de l'ARNm de la β-actine dans des fibroblastes embryonnaires de souris immortalisés : PMID 20844488 (PMC3005609, méthodes consultées le 10 déc. 2026)
- Mehlin, Daneholt & Skoglund 1992, *Cell* 69:605–613, passage de la particule des anneaux de Balbiani à travers le pore, 5′ en tête (tomographie électronique) : PMID 1586943 (résumé consulté)
- Ashkenazy-Titelman et al. 2022, *Nat Commun* 13:5881, export directionnel 5′ en tête dans des cellules humaines, mRNP en bâtonnet flexible : PMID 36202822 (PMC9537521, résumé consulté)
- Shav-Tal et al. 2004, *Science* 304:1797, diffusion des mRNP dans le noyau (mouvement non dirigé) : PMID 15205532 (résumé consulté)
- Mor et al. 2010, *Nat Cell Biol* 12:543, trajet de la transcription au pore en 5 à 40 min : PMID 20453848 (résumé consulté)
- Proudfoot 2016, *Science* 352:aad9926, terminaison de la Pol II et dégradation de l'ARN transcrit après le site de clivage : PMID 27284201 (revue, résumé consulté)
- West, Gromak & Proudfoot 2004, *Nature* 432:522–525, XRN2 dégrade l'ARN en aval depuis son extrémité 5′ libre et provoque la terminaison (modèle torpille ; site CoTC de la β-globine humaine) : PMID 15565158 (résumé consulté le 10 déc. 2026) ; Kim et al. 2004, *Nature* 432:517–522, même rôle pour Rat1 chez la levure : PMID 15565157 (résumé consulté)
- Martin, Rino, Carvalho, Kirchhausen & Carmo-Fonseca 2013, *Cell Rep* 4:1144–1155, introns de la β-globine excisés en 20–30 s dans des cellules humaines vivantes : PMID 24035393 (résumé consulté le 10 déc. 2026) ; Huranová et al. 2010, *J Cell Biol* 191:75–86, U2 et U5 fixées 15–30 s au pré-ARNm : PMID 20921136 (résumé consulté)
- Fu et al. 2026, *RNA Biol*, export par le pore nucléaire : PMID 41943216 (PMC13078225)
- Halic et al. 2004, *Nature*, SRP sur le ribosome et pause de l'élongation par le domaine Alu : PMID 14985753 ; Lakkaraju et al. 2008, *Cell*, pause par SRP14 dans des cellules : PMID 18455985 (ces deux sources remplacent Gussakovsky et al. 2024, PMID 39563162, une revue sur l'ARN Alu jugée faible ; la composition de la SRP vient d'UniProt P61011)
- Liaci & Förster 2021, *Int J Mol Sci*, peptides signal et translocation dans le RE : PMID 34769302 (PMC8584900, texte intégral) ; Liaci et al. 2021, *Mol Cell*, structure du complexe signal peptidase humain : PMID 34388369
- Kutay et al. 1998, *Mol Cell*, exportine-t, récepteur d'export des ARNt : PMID 9660920 (résumé consulté)
- Subtelny et al. 2014, *Nature*, longueur des queues poly(A) à l'équilibre : PMID 24476825 (PMC4086860, texte intégral)
- Rhodes & Halban 1987, *J Cell Biol*, libération préférentielle de l'insuline nouvellement synthétisée (îlots de rat) : PMID 3301864
- Guo et al. 2018, *J Biol Chem*, région n du peptide signal : PMID 29229776
- Cramer, Bushnell & Kornberg 2001, *Science* : PMID 11313498 ; Gnatt et al. 2001, *Science*, complexe d'élongation de la Pol II (hybride ARN-ADN de 9 pb, PDB 1I6H) : PMID 11313499 ; Bernecky et al. 2016, *Nature* : PMID 26789250
- Voorhees et al. 2014, *Cell* : PMID 24930395 ; Voorhees & Hegde 2016, *Science* : PMID 26721998
- Yang, Hua, Liu, Shimizu, Choquette, Mackin & Weiss 2010, « Solution structure of proinsulin: connecting domain flexibility and prohormone processing », *J Biol Chem* 285:7847–7851 (PDB 2KQP, analogue de proinsuline) : PMID 20106974 (citation primaire de 2KQP vérifiée sur l'API RCSB Data le 13 déc. 2026)
- Smith, Pangborn & Blessing 2003, « The structure of T6 human insulin at 1.0 Å resolution », *Acta Cryst D* 59:474–482 (PDB 1MSO) : citation primaire de 1MSO vérifiée sur l'API RCSB Data le 13 déc. 2026
- Khatter et al. 2015, *Nature* : PMID 25901680 ; Anger et al. 2013, *Nature* : PMID 23636399 ; Natchiar et al. 2017 : PMID 29143818
- Mécanisme d'épissage (deux transestérifications, lasso) : PMC6934263, PMC6450755, PMC5156311
- Rasmussen & Lis 1993, *PNAS*, pause de la Pol II et formation de la coiffe (20–30 nt) sur trois gènes de choc thermique de drosophile : PMID 8367444 (résumé consulté)
- Blobel & Sabatini 1970, *J Cell Biol*, segment de chaîne naissante protégé par la grande sous-unité (≈ 39 aa) : PMID 5458992 (résumé consulté)
- Song et al. 2000, *Cell*, structure cristalline d'eRF1 humain, forme et dimensions proches d'un ARNt : PMID 10676813 (résumé consulté)
- Voss, Gerstein, Steitz & Moore 2006, *J Mol Biol*, géométrie du tunnel de sortie (Haloarcula marismortui) : PMID 16784753 (résumé consulté, sans valeur de longueur)
- Gao, Masuda, Matsuura & Ohno 2008, *Nucleic Acids Res*, point de branchement humain yUnAy, 21–34 nt avant l'extrémité 3′ (83 %) : PMID 18285363 (PMC2367711, résumé consulté) ; Hallegger, Sobala & Smith 2010, *RNA*, points de branchement distants : PMC2844630 (texte intégral consulté)
- Pennauer et al. 2021, *J Cell Biol*, knockouts des Arf au Golgi : PMC8579194 (consulté : aucune taille absolue de citerne ni de vésicule)
- Akopian et al. 2013, *Annu Rev Biochem* 82:693, cycle de la SRP et de son récepteur (GTPases SRP54 et SRα) : PMID 23414305 (résumé consulté le 11 déc. 2026)
- Connolly, Rapiejko & Gilmore 1991, « Requirement of GTP hydrolysis for dissociation of the signal recognition particle from its receptor », *Science* 252:1171–1173, ordre du transfert (déplacement de la SRP du peptide signal, puis hydrolyse du GTP et dissociation SRP–récepteur) : PMID 1851576 (résumé consulté le 11 déc. 2026)
- Janda et al. 2010, *Nature* 465:507–510, peptide signal en hélice dans le sillon du domaine M de SRP54 : PMID 20364120 (PMC2897128, texte consulté le 11 déc. 2026)
- Seiser & Nicchitta 2000, *J Biol Chem* 275:33820–33827, devenir des ribosomes liés au RE après la terminaison (40S libérées, 60S en majorité restées sur la membrane ; terminaison naturelle après la pactamycine, ou prématurée par la puromycine) : PMID 10931837 (résumé consulté le 11 déc. 2026)
- Pisarev et al. 2010, *Mol Cell* 37:196–210, rôle d'ABCE1 dans le recyclage : le complexe post-terminaison (avec eRF1) est séparé en 60S et en 40S liée à l'ARNt et à l'ARNm : PMID 20122402 (résumé consulté le 11 déc. 2026)
- Lakkaraju et al. 2012, *Mol Biol Cell* 23:2712, préproinsuline (construction de 152 aa avec étiquette 3×FLAG) et voie Sec62 ; voie de la SRP affaiblie par ARN interférence contre SRP14 ou SRα : PMID 22648169 (PMC3395660, texte consulté le 11 déc. 2026)
- Kriegler et al. 2020, *J Mol Biol*, TRAP et peptide signal de la préproinsuline : PMID 33137310 ; Li et al. 2019, *Sci Adv*, TRAPα : PMID 31840061 (PMC6892615) ; Xu et al. 2022, *Diabetes*, TRAPγ : PMID 34857543 (résumés consultés)
- Kronenberg-Versteeg et al. 2018, peptidase du peptide signal : PMID 29343547 ; Weihofen et al. 2002, *Science*, SPP : PMID 12077416 (résumés consultés)
- Brown et al. 2015, *Nature* 524:493, eRF1·eRF3·GTP sur le ribosome humain (motif GGQ) : PMID 26245381 ; Shao et al. 2016, *Cell* : PMID 27863242 ; Alkalaeva et al. 2006, *Cell* : PMID 16777602 ; Frolova et al. 1999, *RNA* : PMID 10445876 ; Pisarev et al. 2010, *Mol Cell* 37:196, ABCE1 : PMID 20122402 ; Preis et al. 2014, *Cell Rep* : PMID 25001285 (résumés consultés le 11 déc. 2026)
- GtRNAdb hg38, ARNt des chapitres 7 et 8 (Asp GTC, Val CAC, Gly CCC, Tyr GTA, Asn GTT, Cys GCA) : page de synthèse consultée le 11 déc. 2026 ; Tuorto et al. 2018 : PMID 30093495 ; Zhang et al. 2020 : PMID 32439717 (queuosine en 34, non dessinée)
- Sims et al. 2021, *Nat Med* 27:1154, « 100 years of insulin » (diabète de type 1 mortel avant l'insuline) : PMID 34267380 ; dans le même sens : PMID 34400466, 33610859 (résumés consultés le 16 déc. 2026, accroche vidéo, §0 point 9)
- Sources secondaires : BioNumbers, *Cell Biology by the Numbers* (https://book.bionumbers.org/what-is-faster-transcription-or-translation/) ; Wikipédia « Polyadenylation » et « Transfer RNA » (pour des valeurs de manuel, signalées comme telles)

### Méthodes de vérification
- Séquences : fichiers GenBank et FASTA téléchargés via NCBI E-utilities. Traduction, positions d'exons, tailles d'introns, recherche de motifs du promoteur et masses moléculaires recalculées par script Python.
- Structures : métadonnées via l'API RCSB Data. Dimensions mesurées par analyse en composantes principales des coordonnées des atomes lourds (fichiers mmCIF et assemblages biologiques RCSB).
- **Limite** : NCBI Bookshelf (Alberts, Lodish) était inaccessible aux requêtes automatisées. Les valeurs de manuel non confirmées ailleurs sont marquées « non vérifié ».
