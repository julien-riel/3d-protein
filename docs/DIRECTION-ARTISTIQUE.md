# Direction artistique : de l'ADN à l'insuline

Document de référence pour la construction du site éducatif bilingue (FR/EN) sur la synthèse de
l'insuline. Il fixe l'aspect visuel, le mouvement et l'interface, et donne aux réviseurs une grille
de revue esthétique à appliquer à chaque jalon.

**Base retenue** : *Gelée bioluminescente* (proposition 04), enrichie d'apports de l'*Aquarelle
scientifique* (03 : lisibilité des silhouettes, aplats) et du *MEB colorisé* (02 : micro-relief, bords
éclairés, décor désaturé). Les prototypes sont dans `art-directions/` (styles 4, 9 et 10).

> **Décision du commanditaire (9 décembre 2026) : la 09, *Synthèse douce*, est retenue.**
> Partout où le marqueur **[CHOIX 4/9/10]** apparaît, ce sont les valeurs de **09** qui s'appliquent.
> Les réglages 04 et 10 ne sont pas portés dans le site.

---

## 1. Intention

On plonge dans une cellule comme dans un océan profond et vivant. Les molécules sont des
gelées translucides éclairées de l'intérieur : on devine leur volume, on lit leur forme, et la
lumière qu'elles émettent guide l'œil vers ce qui se passe. Le plan focal fait office de
narrateur : il est toujours sur l'élément dont parle le texte, et tout le reste se fond dans un
cytoplasme encombré, flou et calme. La couleur est un code. Une molécule garde sa couleur
d'un bout à l'autre du parcours, et seuls les acteurs de l'étape en cours sont pleinement saturés.

Le ton visé est celui d'un documentaire scientifique haut de gamme pour lycéens avancés :
beau, précis, jamais enfantin.

### Ce que le style ne doit jamais devenir

- **Un écran de veille** : de la lueur et des bulles sans hiérarchie, où l'on ne sait plus quoi regarder.
- **Un néon criard** : du bloom qui brûle les formes, du blanc pur sur de grandes surfaces, des halos qui débordent sur le texte.
- **Un dessin animé** : formes lisses en « bonbon », visages, couleurs de jouet. Les molécules restent bosselées et organiques.
- **Un faux document scientifique** : barres d'échelle, réglages d'instrument ou textures de microscope présentés comme réels. On évoque la microscopie, on ne prétend pas en être.
- **Un arc-en-ciel décoratif** : une couleur qui ne code rien, ou deux molécules différentes de la même couleur dans une même scène.
- **Une démonstration technique** : effets (aberration chromatique, grain, reflets) poussés pour eux-mêmes au détriment de la lecture.

---

## 2. Palette

### 2.1 Principes

1. **Une couleur = une identité moléculaire, pour tout le site.** L'ARNt a la même couleur dans le cytoplasme et près du RE ; la chaîne B est orange de sa traduction à sa sécrétion.
2. **Couleur pour les acteurs, neutre pour le décor.** Les acteurs de l'étape en cours sont saturés. Les autres molécules connues (vues dans un chapitre précédent) gardent leur teinte, désaturée d'environ 50 %. Le décor anonyme est bleu-gris. **[CHOIX 4/9/10]** : 04 garde un décor coloré ; 09 le désature ; 10 le rend presque monochrome.
3. **Daltonisme : aucune distinction essentielle par la couleur seule.** Chaque distinction est doublée par un second indice : forme, taille, position, étiquette ou motif. La palette a été vérifiée par simulation de la protanopie, de la deutéranopie et de la tritanopie (Machado et al. 2009) : `python3 art-directions/tools/palette_check.py`. Les paires faibles sont listées en 2.8 avec leur indice de compensation.
4. **Rouge et vert ne s'opposent jamais.** Les oppositions qui comptent jouent sur l'axe bleu/orange-jaune et sur la clarté.
5. **Contraste sur fond.** Les acteurs ont un contraste d'au moins 3:1 avec le fond de leur lieu (critère 1.4.11 des WCAG pour les éléments graphiques).

Les valeurs sont des couleurs de base, en sRGB. Le moteur les applique en couleur d'instance ;
la lumière interne et le liseré les éclaircissent à l'écran.

### 2.2 Acides nucléiques

| Rôle | Hex | Indice secondaire obligatoire |
|---|---|---|
| ADN, brin matrice (lu par la polymérase) | `#8FA8F0` | Ruban de squelette plus épais (×1,3) que le brin codant, légèrement lumineux |
| ADN, brin codant | `#6A80AA` | Ruban fin et mat |
| ARNm, squelette | `#EADCC2` | Ruban simple brin, ivoire ; coiffe 5′ marquée par une perle plus grosse, queue poly-A en chapelet régulier |
| Adénine **A** | `#F2CF3B` | Purine : perle grande |
| Guanine **G** | `#F2713A` | Purine : perle grande |
| Uracile **U** (ARN) | `#87CFF1` | Pyrimidine : perle petite (≈ 0,7 × une purine) |
| Cytosine **C** | `#B57BFF` | Pyrimidine : perle petite |
| Thymine **T** (ADN) | `#5CD4AA` | Pyrimidine : perle petite ; n'existe que dans l'ADN |
| Inosine **I** (ARNt) | `#D05050` | Purine modifiée : perle grande, rouge brique plus sombre (clarté OKLab 0,60) que les autres bases ; base 34 de certains ARNt (ARNt-Ala du chapitre 4). Écart minimal 0,10 aux rôles des chapitres 4 et 5, y compris en protanopie et deutéranopie (`palette_check.py`) ; lettre « I » dans le bandeau |

U et T respectent la règle de gamut du §3.7 (aller-retour inverse d'ACES → ACES : ΔE 0,000 pour U, 0,009 pour T).
Les anciens U `#6FD3FF` et T `#2BD9A6` étaient hors de ce que la chaîne affiche (aller-retour 0,044 et 0,041). La
proposition U `#83D1F5` rendait la paire U / SRP un peu plus faible en protanopie (0,041) que la plus faible paire
d'avant (0,042, même paire) ; U a été ajusté à teinte constante (chroma 0,092 → 0,086, clarté 0,823 → 0,819).
Distances OKLab (normal / protan / deutan, `palette_check.py`) : U/T 0,118 / 0,101 / 0,093 ; U/C 0,221 / 0,206 /
0,156 ; T/A 0,184 / 0,127 / 0,162 ; U/SRP 0,100 / 0,045 / 0,080 ; T/60S 0,054 / 0,048 / 0,047 (U et SRP, T et 60S
ne partagent pas l'écran). Paires déjà signalées faibles : U/60S passe de 0,089 / 0,082 / 0,086 à 0,080 / 0,071 /
0,065 (indice secondaire : la base est une perle sur l'ARNm, la 60S une masse) ; U/peptide C s'améliore en deutéranopie
(0,007 → 0,023) ; U/ADN matrice sort de la liste des paires faibles.

La taille purine/pyrimidine est un vrai fait structural. Elle sert de second canal pour distinguer
A/G de U/C/T. La lettre est toujours lisible dans le bandeau de séquence (section 7.4).

*Écart avec le prototype* : les prototypes 4/9/10 utilisent encore U `#7CFF6B` (vert) et
G `#FF8F5A`. Le vert de U s'opposait au rouge-orangé de G, une paire illisible en deutéranopie. La palette
ci-dessus prime.

### 2.3 Machines moléculaires

| Rôle | Hex | Remarque |
|---|---|---|
| ARN polymérase II | `#6A5AE0` | Grande masse indigo, vue surtout en coupe autour de la bulle de transcription |
| Ribosome, petite sous-unité (40S) | `#2F9EE8` | Reprise du prototype 04 |
| Ribosome, grande sous-unité (60S) | `#77DDCA` | Aqua du prototype 04 (`#46E0C8`), ramené dans le gamut que le rendu des tons sait afficher : même teinte (180°), clarté 0,82 → 0,83, chroma 0,131 → 0,100 (voir §3.7, limite de gamut). Contraste de luminance avec l'ARNt : 3,46:1 |
| ARNt | `#B7317E` | Framboise sombre. **Remplace le rose `#FF7AC8` du prototype**, qui se confondait avec l'aqua du ribosome en deutéranopie. Révision 3 : assombri depuis `#D04A94` (L 0,61 → 0,54, même teinte et même chroma) pour un contraste de luminance de 3,4:1 avec la 60S (2,6:1 avant ; 3,46:1 avec la 60S `#77DDCA`) : l'ARNt se lit dans le ribosome sans s'appuyer sur la seule teinte |
| SRP (particule de reconnaissance du signal) | `#D7D7F6` | Blanc lavande ; forme allongée en bâtonnet coudé, très différente des autres |
| Translocon (Sec61) | `#5866F0` | Anneau dans la membrane du RE ; identifié par sa forme et sa position (dans la membrane) |
| Pore nucléaire | `#B8C4D6` | Grand anneau argenté à symétrie d'ordre 8, toujours vu en partie |

### 2.4 Insuline : segments et liaisons (lentille par défaut)

| Rôle | Hex | Remarque |
|---|---|---|
| Peptide signal (24 aa) | `#9AA0A8` | Gris : il est clivé à l'entrée du RE, puis s'estompe et disparaît |
| Chaîne B (30 aa) | `#F59E2A` | Orange |
| Peptide C (31 aa ; 35 avec les deux doublets basiques de clivage) | `#D0B0FF` | Lavande ; excisé dans les granules de sécrétion immatures |
| Chaîne A (21 aa) | `#89EA66` | Vert clair, lumineux. Contraste fort avec B par la clarté et la teinte |
| Ponts disulfure (3 : A6–A11, A7–B7, A20–B19) | `#FFFFFF` | Liaisons courtes en bâtonnet, lueur blanche, plus un halo léger `#FFE27A`. Reconnaissables à leur forme, pas seulement à leur couleur |

### 2.5 Acides aminés par classe (lentille « chimie », sur demande)

Cette lentille ne s'affiche que dans les passages qui expliquent la chimie des résidus. Elle a sa
propre légende et remplace la coloration par segments, sans jamais s'y ajouter.

| Classe | Hex | Indice secondaire |
|---|---|---|
| Hydrophobe (A V L I M F W P G) | `#D8D2C4` | Perle mate, sans lueur |
| Polaire non chargé (S T N Q Y) | `#7EE0B5` | Perle lisse |
| Basique, + (K R H) | `#5AA9FF` | Signe « + » en étiquette au survol ou au focus |
| Acide, − (D E) | `#FF5F5F` | Signe « − » en étiquette |
| Paire dibasique (RR, KR aux jonctions B–C et C–A de la proinsuline ; clé `dibasic`) | `#2A55B8` | Cobalt, famille du basique `#5AA9FF` mais plus sombre ; deux perles jointives, toujours entre deux segments |
| Cystéine (C) | `#F2D43C` | Petite sphère de soufre en surface : prépare la lecture des ponts disulfure |

Le bleu pour + et le rouge pour − suivent la convention électrostatique et restent distincts pour
les daltoniens. La paire hydrophobe/polaire est faible en protanopie et deutéranopie : le rendu mat
ou lisse est donc obligatoire.

Révision 3 : les hex de l'ARNm (`#FFF1D6` → `#EADCC2`), du SRP (`#E0E0FF` → `#D7D7F6`), de la chaîne A
(`#9DFF7A` → `#89EA66`) et de la cystéine (`#FFE14D` → `#F2D43C`, clarté OKLab 0,87, teinte et chroma
gardées) sont abaissés au minimum pour s'afficher à leur hex sous le seuil du bloom (§3.6). Le rendu mat
(hydrophobe : pas de reflet, liseré 0,6) et lisse (polaire : reflet, sans micro-relief) est porté par le
style (`aaHydrophobic`, `aaPolar`).

### 2.6 Membranes et compartiments

Les membranes sont des voiles translucides (bicouche suggérée par deux liserés parallèles). On les
identifie par leur forme et leur position, pas par une teinte vive. Vue en coupe (pore nucléaire, chapitre 4) :
la tranche de chaque membrane est un tube plein de la teinte de l'enveloppe (coque, pas voile : un tube
presque transparent se lit comme un sillon sombre), et les deux tranches se rejoignent autour du canal par le
demi-tour de la membrane du pore (revue C2 passe 5). Opacité de 0,12 à 0,3, liseré plus
clair (0,13 dans le site : au-delà, un grand voile grise le fond du lieu ; bords de calotte fondus).

| Rôle | Hex (teinte de la membrane) |
|---|---|
| Enveloppe nucléaire (double membrane) | `#7FA3C8` |
| Réticulum endoplasmique (RE rugueux) | `#9FB9C6` |
| Appareil de Golgi (citernes empilées) | `#A89BD0` |
| Granule de sécrétion (membrane) | `#D9C27A` |
| Cœur dense du granule (hexamères insuline-zinc cristallisés) | `#FFD27A`, lueur interne |

### 2.7 Décor et fonds

| Rôle | Hex | |
|---|---|---|
| Foule moléculaire, 04 | `#2A8FA8`, `#3B6FB6`, `#2AA88F`, `#5A5FC0` | **[CHOIX 4/9/10]** |
| Foule moléculaire, 09 | `#3E6472`, `#4B5D6E`, `#43665F`, `#535A72` | **[CHOIX 4/9/10]** |
| Foule moléculaire, 10 | `#1D4656`, `#214D5E`, `#1A4150`, `#24505F` | **[CHOIX 4/9/10]** |
| Particules (neige marine) | `#B8D8E0` (09) ; `#C8F4FF` (04) ; `#6FA3B3` (10) | **[CHOIX 4/9/10]** |
| Fonds de chaque lieu | voir section 4 | |

### 2.8 Paires faibles en vision déficiente et indices de compensation

Liste tirée de `palette_check.py` (distance OKLab inférieure à 0,09 en vision normale, protanopie ou deutéranopie).
Toute nouvelle couleur doit repasser ce test.

| Paire | Chapitre | Compensation |
|---|---|---|
| U ou C / brin matrice | Transcription | Perle (base) contre ruban (squelette) |
| A / chaîne B ; G / chaîne B ; A / chaîne A | Traduction | Les bases sont sur l'ARNm, en bas et à l'horizontale ; la chaîne naissante sort du tunnel, en haut. Les perles d'acides aminés sont plus grosses (×1,5) |
| U / ribosome 60S ; C / ribosome 40S ; C / translocon | Traduction | Échelle : une perle de 0,1 contre un objet de plusieurs unités |
| U / SRP ; ARNm / SRP ; 60S / SRP | Traduction | Forme unique du SRP (bâtonnet coudé), étiquette à son arrivée |
| U / peptide C ; 60S / peptide C | Traduction | Le peptide C est montré coloré surtout dans le RE et le Golgi ; pendant la traduction, il porte une étiquette |
| ARNt / peptide signal | Traduction | Forme en L contre chapelet ; le peptide signal porte une étiquette quand il émerge |
| NXF1–NXT1 / ARNm (mRNP) | Export | Mesuré à l'écran en deutéranopie (revues C2) : la mRNP repliée, ivoire voilé, et NXF1 vert tendre se confondaient. NXF1 assombri (`#277A55`, clarté 0,52 contre 0,90 pour l'ARNm et 0,67 pour les grains) : il se lit plus sombre que la pelote dans toutes les visions. NXF1–NXT1 est agrandi (×1,4, ≈ 13 nm) : haltère à deux lobes (RRM–LRR ; NTF2–NXT1, reliés par un col étroit, l'UBA en petit bouton : pas de chapelet de lobes égaux, revue C2 passe 5) nettement plus grosse que les grains de la mRNP, posée en saillie sur la pelote, nommée à la fixation et au départ, l'étiquette sur le lobe qui dépasse |
| Coiffe / ARN pol II ; coiffe / brin codant | Maturation de l'ARN, export | Paires relevées en décembre (groupes « Maturation de l'ARN » et « Export » ajoutés à `palette_check.py`) : la coiffe est une perle en tête du fil d'ARN, nommée « Coiffe 5′ » ; la Pol II est une masse de plusieurs unités ; le brin codant est un ruban dans la double hélice |
| U / pore nucléaire ; enveloppe / brin matrice ; protéines de la mRNP / enveloppe | Export | Échelle et lieu : une perle de 0,1 ou un grain sur la pelote contre l'anneau du pore et la membrane, qui n'entrent dans le champ qu'au pore, loin du gène |
| Méthionine (`aaHydrophobic`) / phosphates de l'ATP (`mrna`, ivoire) ; Met / `aars` ; Met / U | Charge des ARNt (chapitre 4) | Ajoutées au groupe « Charge des ARNt et initiation » de `palette_check.py` (jalon C3). Les phosphates de l'ATP, du PPi et de l'AMP sont l'ivoire du squelette de l'ARN (même sens : phosphates) : petites perles lisses (rayon ≈ 0,4 × celui de la Met) en chaînette derrière la perle jaune de l'adénosine ; la Met est une perle bosselée mate, plus grosse, nommée à chaque geste (« Méthionine », « Met-AMP », « Met-ARNtᵢ ») ; la MetRS est une masse en pince de plusieurs fois leur taille |
| `aars` / eIF ; `aars` / 60S ; Met / 60S ; ARNm ivoire / 60S | Initiation (chapitre 5) | La MetRS reste au chapitre 4 (jamais avec les eIF ni la 60S). La Met est la perle bosselée au bout du L de l'ARNt, dans la fenêtre de coupe de la 60S, nommée avec lui (« Site P · Met-ARNtᵢ ») ; l'ARNm est un fil de perles colorées qui passe sous la 60S, entre les deux sous-unités |
| ARN en aval dégradé (`rnaDegraded`) / brin codant ; / intron ; / C (tritanopie) | Maturation (coupure) | Fil fin sans bases colorées, rattaché à la Pol II et qui se défait ; les introns sont déjà partis ; le brin codant est un ruban dans la double hélice |
| Chaîne A (`chainA`, vert) / chaîne B (`chainB`, orange) | Repliement, maturation finale (chapitres 9 et 10) | Revue C6 : en deutéranopie, le vert et l'orange se rapprochent. Second indice de taille : les perles de la chaîne A sont plus petites (`A_CHAIN_BEAD` = 0,65 du diamètre des perles de la chaîne B, `src/molecules/protein.js`, lentille « segments » seulement ; cœur dense compris). Les deux chaînes sont nommées par une étiquette au moins une fois par plan rapproché, et au début de chaque plan de pont (chapitre 9) ; cystéines à liseré renforcé |
| PC1/3 (`pc13`) / peptide C (`cPeptide`) | Maturation finale (chapitre 10) | Revue C6 : l'ancienne PC1/3 (`#736DC3`, translucide) posée sur la boucle lavande du peptide C s'y confondait, même bleu en deutéranopie. PC1/3 assombrie (`#4A3F73`, clarté OKLab ≈ 0,37 contre 0,80 pour le peptide C ; distance ≥ 0,40 dans les trois visions ; passe 4 : l'hex reste, mais le rendu est éclairci à l'écran (gain ×2,5, chroma ×1,5, `src/style/index.js`) pour ≥ 3:1 sur le fond sombre du granule ; un hex plus clair se rapprochait du bleu de la paire dibasique en protanopie et deutéranopie ; elle reste nettement plus sombre que les perles du peptide C) et posée du côté extérieur de la jonction, à l'opposé de la boucle C ; nommée à son arrivée |

### 2.9 Rôles ajoutés pour la bibliothèque de molécules

Teintes imposées par la bibliothèque (`src/molecules/`) ou choisies ici pour maximiser la distance
OKLab minimale (vision normale, protanopie, deutéranopie) aux rôles qui partagent l'écran.
Classe de matériau entre parenthèses quand ce n'est pas « acteur ».

| Rôle (clé) | Hex | Origine | Remarque |
|---|---|---|---|
| Facteurs d'initiation eIF (`eif`) | `#D48490` | imposée | |
| eEF1A (`eef1a`) | `#CCB987` | imposée | |
| eEF2 (`eef2`) | `#9179BB` | choisie | Lilas grisé, entre 40S et ARNt |
| eRF1 (`erf1`) | `#9A4A36` | imposée | C5 : rouille, teinte distincte d'eRF3 (chamois), pas seulement plus sombre. D5 passe 4 : assombri depuis `#B0604A` (L OKLab 0,58 → 0,51) : contraste de luminance avec eRF3 2,1:1 → 2,9:1, lisible aussi en deutéranopie (ΔE simulé le plus proche : `nxf1` 0,046, jamais à l'écran ensemble ; `rrna` 0,048 → 0,064) |
| eRF3 (`erf3`) | `#C9AE86` | choisie | Chamois ; toujours collé à eRF1. C5 reprise 1 : remplace `#D1D486` (paille claire), confondue avec la chaîne A en deutéranopie (ΔE 0,027 → 0,101) ; proche d'eEF1A (même famille de GTPases), jamais à l'écran en même temps |
| Récepteur du SRP (`srpReceptor`) | `#80AAD7` | choisie | Bleu doux, dans la membrane du RE à côté du translocon |
| Aminoacyl-ARNt synthétase (`aars`) | `#ADC1A9` | imposée | |
| PDI (`pdi`) | `#9E82AC` | imposée | D5 passe 4 (suite) : éclaircie depuis `#8A6E97` (L OKLab 0,58 → 0,65) et membrane du RE atténuée derrière elle pendant le repliement : contraste ≥ 3:1 avec son entourage sans auréole (2,3:1 à 404 s avant). Deutéranopie : plus proche `clathrin` 0,039 (jamais ensemble), peptide signal 0,066 ; vision normale : peptide C 0,14 |
| Signal peptidase (`signalPeptidase`) | `#7A3E9D` | imposée | C5 : violet foncé (était #C2673B, orange confondu avec la chaîne B qu'elle touche au site de coupure) ; ARNt et eRF1, proches en daltonisme, ne sont jamais à l'écran avec elle |
| PC1/3 et PC2 (`pc13`) | `#4A3F73` | imposée, assombrie (revue C6, était `#736DC3`) | Violet sombre : nettement plus sombre que le peptide C lavande qu'elle touche |
| Carboxypeptidase E (`cpe`) | `#D15264` | imposée | |
| Splicéosome (`spliceosome`) | `#BD4334` | choisie | Brique ; seule masse chaude du noyau |
| NXF1 (`nxf1`) | `#277A55` | choisie | Vert sapin (OKLCH L 0,52, C 0,10, teinte 160°) ; n'apparaît qu'au pore. Historique : `#BD4049` (rouge brique) trop proche du splicéosome `#BD4334` (0,024–0,032, revue C2 passe 3) ; puis `#90C986` (vert tendre, L 0,78) qui, à l'écran en deutéranopie, prenait le même crème que le fil d'ARNm (revue C2 passe 4). Assombri : écart de clarté net avec l'ARNm (−0,38 en deutéranopie) et les grains de la mRNP (−0,15) ; distance minimale aux rôles de l'export 0,091 (G, protanopie), 0,18 en vision normale (grains). Rendu : la lumière transmise et le liseré l'éclaircissaient (+0,045 à +0,06 en clarté à la pipette éclairée, chroma −20 %) : couleur du corps ajustée par rôle (`src/style/index.js`, gain 0,8, chroma ×1,3), pipette ΔE ≤ 0,028 sur grand écran (revue C2 passe 5) |
| Protéines de la mRNP (`mrnpProtein`) | `#9C9488` | choisie | Gris chaud neutre : grains génériques sur la mRNP (chapitre 3) ; distance minimale 0,089 (enveloppe, deutéranopie), membrane voilée contre grains opaques |
| Intron (`intron`) | `#78A380` | choisie | Sauge éteinte : segment retiré, jamais saturé |
| ARN en aval du site de clivage (`rnaDegraded`) | `#A3A0A6` | choisie | Gris neutre : ARN transcrit après le site, qui part avec la Pol II et se dégrade (chapitre 2) ; ni bases colorées ni sauge de l'intron |
| Coiffe 5′ (`cap`) | `#8E51B6` | choisie | Perle plus grosse en tête de l'ARNm (§2.2) |
| ARNr, repère du centre peptidyl-transférase (`rrna`, lueur) | `#B0540E` | choisie | Petit point lumineux dans la 60S |
| Repère de ribosome (`ribosomeMarker`) | `#298084` | choisie | Sarcelle sombre (polysomes, RE rugueux vus de loin) |
| Zinc (`zinc`, lueur) | `#BFE6F0` | imposée | |
| Clathrine (`clathrin`, décor) | `#8C9AA8` | imposée | Classe décor mais couleur propre (pas la teinte du lieu) |
| Membrane plasmique (`plasmaMembrane`, membrane) | `#A79564` | choisie | Voile kaki clair |
| Nucléoplasme (`nucleoplasm`, membrane) | `#547B6D` | choisie | Voile de volume, très transparent |

Paires faibles (< 0,09) ajoutées par ces rôles, avec leur second indice. Les paires entre teintes imposées
(`eef1a` / `aars`, `erf1` / `signalPeptidase`, `cpe` / `signalPeptidase`, `pdi` / `pc13`,
`clathrin` / peptide signal, `clathrin` / Golgi) sont signalées à la bibliothèque : elles reposent sur la
forme et l'étiquette.

| Paire | Lieu | Compensation |
|---|---|---|
| `eef1a` / `aars` ; `eef1a` / 60S ; `aars` / 60S ; `aars` / RE | Traduction | Jamais ensemble au premier plan ; étiquette à l'arrivée ; taille (facteur ≪ ribosome) |
| `eef2` / 40S ; `eef2` / ARNt ; `eef2` / coiffe | Traduction | Forme (facteur globulaire contre ARNt en L, perle de coiffe) et position (site A) |
| `erf1` / ARNt ; `erf1` / `rrna` ; `erf1` / `signalPeptidase` | Traduction, terminaison | Forme en ARNt « mimé » mais sans acide aminé ; `rrna` est une lueur ponctuelle |
| `eif` / peptide signal ; `eif` / membrane plasmique ; `eif` / `aars` | Traduction | Les eIF quittent la scène avant l'émergence du peptide signal |
| `ribosomeMarker` / ARNt ; `ribosomeMarker` / eIF | Traduction | Repère vu de loin seulement, jamais au foyer |
| `erf3` / A ; / chaîne A ; / `eef1a` ; / `aars` ; / 60S | Traduction, terminaison | Toujours lié à eRF1 au site A ; étiquette |
| `srpReceptor` / RE ; / 40S ; / C ; / peptide C ; / peptide signal | Ciblage vers le RE | Position (enchâssé dans la membrane du RE), forme ; étiquette à l'arrimage du SRP |
| coiffe / brin codant ; coiffe / Pol II | Noyau | Perle isolée en tête du fil ivoire |
| nucléoplasme / brin codant ; nucléoplasme / splicéosome | Noyau | Le nucléoplasme est un voile (opacité < 0,15), jamais un objet |
| membrane plasmique / G ; / peptide signal ; / signal peptidase ; / `cpe` | Traduction, sécrétion | Membrane : voile translucide, position (bord de cellule) |
| `cpe` / `signalPeptidase` ; `pdi` / `pc13` ; `pdi` / `cpe` | Maturation | Lieux différents (RE contre granule), étiquette |
| pont S-S / zinc | Granule | Bâtonnet court contre ion ponctuel |

Paires affaiblies par les hex de la révision 3 (`palette_check.py`, 45 paires sous 0,09 au total) :

| Paire | Distance mini | Compensation |
|---|---|---|
| Chaîne B / chaîne A | D = 0,078 | Position (B et A ne se touchent qu'aux ponts S-S) ; étiquettes ; le peptide C lavande les sépare dans la proinsuline |
| Chaîne A / adénine | D = 0,044 | Perle d'acide aminé ×1,5 sur la chaîne qui sort du tunnel, base sur l'ARNm à l'horizontale |
| Chaîne A / eRF3 ; adénine / eRF3 ; ARNm / eRF3 | D = 0,027 ; 0,069 ; 0,071 | eRF3 est une masse globulaire collée à eRF1 au site A ; étiquette à la terminaison. **À surveiller** : si eRF3 et la chaîne A sont au foyer ensemble, revoir la teinte d'eRF3 |
| SRP / U ; ARNm / SRP ; 60S / SRP | P = 0,042 ; 0,078 ; 0,060 | Forme en bâtonnet coudé du SRP, étiquette à son arrivée |
| ARNm / 60S ; T / ARNm | P = 0,035 ; 0,058 | Fil simple brin contre grande masse ; T n'est jamais sur l'ARNm |
| Paire dibasique / PC1/3 | P = 0,090 | Perles jointives sur la chaîne contre enzyme globulaire ; la convertase vient s'y poser |
| `signalPeptidase` / translocon (Sec61) | D = 0,133 (hex), plus proche à l'écran : deux bleus voisins en deutéranopie à la coupure (revue C5 passe 3) | Forme : enzyme globulaire au ras de la membrane, côté lumière, contre anneau d'hélices dans la membrane ; étiquette « Signal peptidase » jusqu'à 3 s après la coupure. Listée dans `WATCH` de `palette_check.py` |

---

## 3. Matériaux, lumière, atmosphère

Les valeurs de départ viennent de `art-directions/js/styles.js` (styles 4, 9, 10) et sont
exprimées dans les unités du prototype : un ribosome mesure environ 5 unités de large.

### 3.1 Matériau « gelée » (acteurs)

Shader `opticalMaterial('JELLY', …)` de `art-directions/js/materials.js` :

| Paramètre | 04 | 09 | 10 | Rôle |
|---|---|---|---|---|
| `core` (lumière diffuse enveloppée) | 0,75 | 0,75 | 0,95 | Volume |
| `rim` / `rimPow` (liseré de Fresnel) | 1,6 / 2,4 | 1,6 / 2,4 | 1,05 / 2,8 | Lecture du contour |
| `opacity` ribosome / autres acteurs | 0,42 / 0,6 | 0,46 / 0,64 | 0,64 / 0,82 | Translucidité |
| `spec` (reflet spéculaire) | 1,3 | 0,85 | 0,7 | Humidité |
| `back` (lumière transmise) | 0,9 | 0,9 | 0,55 | Effet « éclairé de l'intérieur » |
| `wrap` | 0,6 | 0,6 | 0,5 | Douceur des ombres propres |
| `micro` / `microFreq` (micro-relief façon MEB) | 0 | 0,011 / 11 | 0,02 / 15 | Grain de surface |
| `semEdge` (bords éclairés façon MEB) | 0 | 0,25 | 0,38 | Silhouette |
| `steps` (lumière en aplats) | 0 | 0 | 3 | Lisibilité « illustration » |

**[CHOIX 4/9/10]** pour toutes les colonnes. Règles valables quel que soit le choix :
- la géométrie reste bosselée et organique (relief en bruit, lobes) ; jamais de sphères lisses pour les macromolécules ;
- les petites molécules (nucléotides, acides aminés) gardent un relief léger pour ne pas scintiller ;
- au-delà de `spec` 1,0 avec le micro-relief, la surface « paillette » : c'est à proscrire.

### 3.2 Décor

Même shader, sans micro-relief ni bords éclairés : `core` 0,6 à 0,75, `opacity` 0,3 à 0,35, `spec` 0,2 à 0,5.
Le décor est dessiné **après** les acteurs (`decorLast`) pour ne jamais les masquer par la profondeur.
Ce réglage manque au prototype 04, où une molécule de décor peut couper l'ARNm : à corriger dans le site.

### 3.3 Lumière

- Une seule lumière directionnelle attachée à la caméra, direction (0,4 ; 0,75 ; 0,55) dans l'espace vue : la lumière vient toujours d'en haut à droite de l'écran, quel que soit le lieu.
- Pas d'ombres portées : la translucidité et la lumière interne suffisent, et c'est le premier poste d'économie.
- La lumière interne (`back`) est la signature du style. Elle ne descend jamais sous 0,5.

### 3.4 Brouillard et profondeur atmosphérique

`FogExp2`, couleur proche du milieu du dégradé de fond. Densité de 0,05 (04/09) ou 0,055 (10) à
l'échelle du prototype. À ajuster par lieu (section 4), sans descendre sous 0,035 : sans brouillard,
la foule devient lisible et vole l'attention.

### 3.5 Profondeur de champ

- **Règle : le plan focal suit l'élément dont parle le texte.** Chaque paragraphe ou étape du récit déclare sa cible de mise au point (un objet ou un point). La distance de mise au point est la profondeur, en espace vue, de cette cible.
- **Un seul plan net à la fois.** Pas de double mise au point. Si deux éléments doivent être nets, on cadre pour qu'ils soient à la même profondeur, ou on élargit la zone nette (`range`).
- **Changement de mise au point** : transition de 0,8 à 1,2 s, accélération puis décélération. Elle commence *avant* le mouvement de caméra éventuel. Jamais de saut instantané, sauf en mouvement réduit (section 5.4).
- Valeurs de départ (bokeh maison de `art-directions/js/post.js`) : `aperture` 0,045 (10 : 0,04), `range` 1,0 (10 : 1,1), `maxBlur` 0,02 de la hauteur d'écran. Le texte et l'interface ne sont jamais floutés.
- Les contours d'encre (09/10) ne s'appliquent qu'aux acteurs nets : ils sont masqués par rôle et s'éteignent dès que le cercle de confusion dépasse environ 1 pixel.

### 3.6 Bloom, grain, finitions

| Effet | 04 | 09 | 10 | Règle |
|---|---|---|---|---|
| Bloom (intensité / rayon / seuil) | 0,75 / 0,7 / 0,55 | 0,8 / 0,7 / 0,75, genou doux 0,1 | 0,5 / 0,6 / 0,7 | Seuls les reflets et les lueurs dépassent le seuil ; jamais une surface entière. 09 : seuil relevé de 0,55 à 0,75 (revue 3) pour que les couleurs claires (ARNm, SRP, chaîne A) s'affichent à leur hex sans alimenter le halo |
| Grain | 0,025 | 0,032 | 0,06 | Grain animé, jamais au-dessus de 0,06 |
| Aberration chromatique | 0,25 | 0,25 | 0,15 | Uniquement en bord de cadre, sur le flou : nulle jusqu'à 0,3 de distance au centre (en fraction de l'image), pleine à 0,6 et au-delà (revue C2 passe 4 : visible sur le pore jusqu'au tiers de l'image) |
| Vignette | 0,5 | 0,5 | 0,55 | Couleur `#010812` |
| Contour d'encre (intensité / épaisseur en px) | 0 | 0,7 / 1,5 | 0,95 / 2,1 | Couleur `#03111B` (09) ou `#020A10` (10) ; acteurs nets uniquement |
| Rendu des tons | ACES, exposition 1,25 | ACES 1,25 | ACES 1,2 | |

**[CHOIX 4/9/10]** pour tout le tableau.

### 3.7 Ce que fait le code (style 09)

État du socle (`src/style/materials.js`, `src/style/index.js`, `src/style/post.js`, `src/core/engine.js`, `src/main.js`), à tenir à jour.

**Classes de matériau** (`CLASS_PARAMS`). `cap` est le plafond de luminance du centre éclairé, avant le rendu des tons. Il se compare au seuil du bloom, 0,75.

| Classe | opacity | spec | cap | peak | Remarque |
|---|---|---|---|---|---|
| actor | 0,64 | 0,5 | 0,62 | 1,2 (défaut) | couleur claire affichée à son hex au centre éclairé (`comp`) |
| shell | 0,46 | 0,5 | 0,57 | 1,0 | 0,57 : même empilées (60S), les couches restent sous le seuil |
| glow | 0,8 | 0 | 0,62 | 1,9 | voir « Lueurs » |
| decor, particle, membrane | 0,4 / 0,45 / 0,13 | ≤ 0,45 | — | — | pas de compensation |

Un genou doux ramène toute surface sous `cap` (ou sous `peak × cap` en comptant le reflet). Le reflet est plafonné à `specCap` (0,25 par défaut) × la luminance de la couleur de base : il n'y a jamais de plaque blanche.

**Réglages par rôle** (`ROLE_PARAMS`, `FINISH`) :
- `aaHydrophobic` : mat (spec 0, liseré 0,6) ;
- `aaPolar` : lisse (spec 0,85, specCap 0,8) ;
- `ribosome60S` : opacity 0,62, pour que la pipette lise l'hex malgré la transparence ; chroma de classe (`chromaK` 1,15).

L'option `finish: 'matte' | 'smooth'` applique le même fini à n'importe quel rôle. Les options `rim` et `rimAlpha` règlent, objet par objet, l'intensité et l'opacité du liseré de Fresnel (par exemple `rim` 0 et `rimAlpha` 0,1 pour l'ARNt vu dans la coupe du ribosome : sans le liseré clair, son contraste local avec ce qui l'entoure passe de 2,8:1 à 3,1:1, en médiane de luminance dans un anneau de 12 px CSS autour de l'ARNt du site P).

**Membranes : couleur, puis profondeur.** Une membrane (classe membrane) se dessine sans écrire la profondeur. Une passe de profondeur seule la suit, comme pour une coque `seeThrough`, y compris pour les membranes instanciées. Avant, la première dessinée (les vésicules du Golgi, en une seule instance groupée) masquait les citernes situées derrière elle, ce qui donnait des billes sombres. Le flou de profondeur lit toujours la distance de la membrane, et les vésicules isolées restent nettes.

**Limite de gamut des couleurs claires et saturées (règle pour tout rôle).** Le rendu des tons ACES désature. Une couleur claire et très saturée n'est affichable que par une lumière négative avant le rendu des tons. La chaîne ne l'admet pas : l'inverse d'ACES et la conversion OKLab → linéaire bornent à 0.

L'ancien aqua de la 60S en est l'exemple. Pour `#46E0C8` (L 0,82, C 0,131), la chroma affichée plafonnait vers 0,09. Au mieux, une surface opaque parfaitement calibrée restait à ΔE 0,032 de l'hex. Relever `chromaK` n'y changeait rien, car la cible, encore plus hors gamut, était bornée.

Règle : un rôle clair et saturé reçoit un hex dont l'aller-retour inverse d'ACES → ACES reste à ΔE ≤ 0,01. On le vérifie avec `acesInverse` puis `acesForward` de `src/style/color.js`. Sinon, on baisse la chroma, à teinte et clarté constantes, jusqu'à ce seuil. La 60S est ainsi passée à `#77DDCA` (aller-retour : ΔE 0,010). Au centre éclairé, elle est rendue à ΔE 0,022 / 0,014 / 0,019 de son hex aux temps 162 / 172 / 190. Sa clarté (0,83 au lieu de 0,82) garde un contraste local de 3:1 avec l'ARNt dans la coupe du ribosome.

**Lueurs** (classe glow : `granuleCore`, `zinc`, `rrna`, `disulfide`, `disulfideHalo`). Le rôle seul fixe le halo, sans dépendre de la taille à l'écran, de la lumière ni de la scène :
- le corps s'affiche à l'hex du rôle, sous le seuil (`cap` 0,62) ;
- seul un noyau face à la caméra passe le seuil. Il est défini par le cosinus entre la direction centre → surface et la vue, en fondu de `GLOW_EDGE` (0,93) à 1, avec un gain jusqu'à `peak × cap` ≈ 1,2, soit environ 1,6 × le seuil. Il couvre environ 1,5 à 3 % de la surface vue ;
- les lueurs n'ont pas de reflet : sa taille dépendrait de la taille à l'écran ;
- un voile de lueur (rôle glow avec `opacity` inférieure à celle de la classe, par exemple le halo du cœur de granule) est compensé à l'opacité de la classe et n'écrit pas la profondeur. Il ne cache donc jamais le cœur et ne double pas sa luminance.

**Hors foyer, par acteur** (`style.setFocus`, appelé par `main.js` à chaque image) :
- pour chaque acteur, l'application prend le 1er quartile du cercle de flou de ses sommets visibles ;
- elle en tire `uOof.x` = smoothstep(0,5 px ; 1,6 px), le flou de 0 à 1 ;
- `uOof.y` est une échelle de luminance uniforme qui garde l'acteur flou sous `FOCUS_CAP` (0,7) × la luminance de l'hex de l'acteur net. Le dégradé de l'acteur est conservé ;
- un `InstancedMesh` est décidé **par instance**, dans le vertex shader. La même formule s'applique à la profondeur du centre de chaque instance, avec le plan net partagé (`uFocus` : distance, demi-profondeur nette, gain du cercle de flou, `FOCUS_CAP` × luminance de l'hex net). La teinte de référence est celle de chaque instance (`instanceColor`). Pour l'acteur net, la référence est son instance la plus proche du plan net, et non plus l'instance 0. Une réserve floue et le nucléotide net qui en sort, dans le même maillage, sont donc traités chacun selon sa profondeur. Un maillage simple reste décidé par objet : un facteur par sommet ferait des taches sombres dans les coques ;
- à égalité d'écart, l'acteur net reste un maillage simple plutôt qu'un `InstancedMesh` (écart + 0,01) ;
- les classes actor et shell sont en plus désaturées de `desat` 0,4 × flou ;
- le brouillard, compensé au centre éclairé, couvre au plus 90 % de la couleur, et rien hors foyer ;
- option par rôle `oofDim` (`src/style/index.js`) : luminance multipliée en plus jusqu'à ce facteur à plein flou. Pore nucléaire : 0,55 (ses anneaux, grands et clairs, passaient en aplats blancs flous au premier plan, revue C2 passe 5).

**Chaîne de rendu** (`PostPipeline`, une image) :
1. scène dans une cible MSAA 4×, en demi-flottants, avec texture de profondeur ;
2. masque des acteurs (liseré d'encre, repère de survol et de sélection) ;
3. flou de profondeur en deux niveaux :
   - les petits flous (cercle jusqu'à `DOF_SPLIT` = 4 px du niveau fin) sont collectés à la demi-résolution de l'image, sur un rayon de `DOF_SMALL_R` = 6 px au plus, une prise pour ≈ 5,3 px² ;
   - les grands flous sont collectés à la résolution CSS / `dofDiv` (2), donc au quart de l'image au pixel ratio 2, sur tout le rayon (`maxBlur` 0,02 de la hauteur), avec une spirale plus serrée (une prise pour ≈ 1,9 px²) pour qu'une petite source vive donne un disque et non une étoile ;
   - au pixel ratio 1, les deux niveaux sont confondus et un seul est calculé ;
4. composition net / flou à pleine résolution. Le flou propre d'un point est relu à pleine résolution ; le niveau réduit ne fournit que la couleur et le débord d'un premier plan flou ;
5. bloom `UnrealBloomPass` sur la scène HDR : intensité 0,8, rayon 0,7, seuil 0,75, genou (`smoothWidth`) 0,1, 5 niveaux (3 au palier « bloom 3 ») ;
6. étalonnage (liseré, repère, voile, vignette, aberration, grain), puis rendu des tons ACES (exposition 1,25) et sRGB, dans la même passe, vers l'écran. Les lectures du repère ne sont faites que si un objet est survolé ou sélectionné.

**Ordre de dessin des transparents.** Three trie par `renderOrder`, puis par profondeur du centre de la sphère englobante. Pour un `InstancedMesh`, three calcule cette sphère une seule fois, au premier rendu, et ne la met plus à jour. `style.instanced` la remplace par une sphère recalculée des instances à chaque changement de `instanceMatrix` ou de `count`. Sans cela, l'image à l'instant t dépendait de l'instant d'entrée dans le chapitre, ce qui contredisait « le temps commande tout ».

---

## 4. Ambiance par lieu

**Règles d'unité**, communes à tous les lieux :
- les mêmes matériaux, la même direction de lumière, la même profondeur de champ, le même grain, le même rendu des tons ;
- les couleurs des acteurs ne changent jamais (section 2) ;
- ce qui varie : le dégradé de fond, la couleur et la densité du brouillard, la composition de la foule et la teinte des membranes ;
- d'un lieu au suivant, la teinte du fond tourne d'au plus 60° environ, en fondu de 1,5 à 2 s pendant le déplacement de caméra ;
- les fonds restent sombres (clarté OKLab ≤ 0,35) pour que les acteurs lumineux gardent leur contraste.

| Lieu | Fond (haut → bas) | Brouillard | Foule et matière | Intention |
|---|---|---|---|---|
| **Noyau** | `#1B1450` → `#07051A` | `#120C2E`, densité 0,05 | Chromatine en fibres floues indigo, nucléosomes en perles ; ADN au premier plan | Indigo profond, recueilli : on est dans la bibliothèque |
| **Pore nucléaire** | `#16234A` → `#050A1A` | `#0E1A33`, 0,045 | Anneau argenté du pore au premier plan, flux de molécules qui le traversent | Seuil : passage de l'indigo au bleu, un faisceau de lumière traverse le pore |
| **Cytoplasme** | `#0A4256` → `#020D1A` | `#04263A`, 0,05 | Foule dense (prototype), neige marine, polysomes | Océan profond du prototype : la référence du style |
| **Lumière du RE** | `#0B3A35` → `#031512` | `#062A26`, 0,05 | Membrane du RE en voûte, ribosomes accrochés en arrière-plan, chaperons (BiP) en foule | Lagon vert-bleu, plus calme, plus confiné |
| **Golgi** | `#2A1E48` → `#0B0718` | `#1A1230`, 0,045 | Citernes empilées en arcs lilas, vésicules qui bourgeonnent | Crépuscule lilas, structure en strates |
| **Granule de sécrétion** | `#2E2108` → `#0C0803` | `#1E1505`, 0,055 | Membrane dorée, cœur dense d'hexamères insuline-zinc qui scintillent faiblement | Ambre chaud et dense : l'aboutissement, le trésor |
| **Sang (milieu extracellulaire)** | `#441317` → `#130303` | `#2A090B`, 0,035 | Très clairsemée : quelques protéines plasmatiques floues, aucune membrane au premier plan ; insuline circulante, hexamères qui se dissocient | Bordeaux profond et ouvert : on est sorti de la cellule. Teinte OKLCH ≈ 20°, à environ 55-60° de l'ambre du granule (fondu permis), clarté du fond 0,27 |

Attention au granule : l'orange de la chaîne B doit rester plus lumineux et plus saturé que le fond
ambré. Vérifier sur capture le contraste minimal de 3:1.

---

## 5. Mouvement

### 5.1 Agitation brownienne

- **Acteurs** : de 0,015 à 0,02 unité, de 0,1 à 0,2 Hz. Rotation d'au plus 1°. Ils restent lisibles et vivants sans trembler.
- **Foule** : de 0,15 à 0,4 unité, de 0,13 à 0,31 Hz, rotation lente (au plus 0,06 rad/s). Particules : 0,2 à 0,6 unité, dérive verticale lente.
- **Molécules libres en approche** (ARNt, SRP) : basculement visible qui s'amortit quand elles se fixent (le prototype interpole l'orientation).
- Jamais de mouvement mécanique (translation linéaire, rotation à vitesse constante) sur un objet biologique.

### 5.2 Rythme

- Un cycle d'élongation (un codon) dure 3,4 s, soit environ 20 fois plus lent que dans une cellule humaine (quelques acides aminés par seconde). Le texte le dit.
- Chaque cycle suit trois temps : translocation (0 à 25 % du cycle), arrivée de l'ARNt (≈ 20 à 65 %), liaison peptidique (≈ 72 à 90 %). On respecte ces proportions quand la vitesse change.
- Les gestes clés (clivage, épissage, formation d'un pont disulfure) ralentissent à 0,5× et sont précédés d'une seconde de calme.

### 5.3 Caméra

- Dérive permanente lente : amplitude de 0,5 à 0,9 unité, périodes de 120 à 170 s.
- Transitions entre étapes : 1,2 à 2,5 s, accélération puis décélération, rotation d'au plus 30°/s, trajectoire courbe. La mise au point change avant le mouvement (3.5).
- Changement de lieu : traversée de la frontière (membrane, pore) quand c'est possible, sinon fondu par la couleur de fond. Pas de coupe sèche.
- Cadrage : l'acteur principal occupe 35 à 60 % de la hauteur de l'image, décalé vers le tiers opposé au panneau de texte.
- Écran étroit (revue C2 passe 5) : les plans cadrés (`fitShot`) tiennent dans la zone libre (sous l'encadré d'échelle, au-dessus du panneau), à 32 px des bords gauche et droit ; la cible des plans guidés reste au milieu de la bande entre l'en-tête et le panneau (la descendre au centre de la zone libre faisait passer la Pol II de la transcription sous le panneau, 66–71 s). Une étiquette s'efface entre 32 et 24 px du bord et disparaît en deçà ; une étiquette posée parmi plusieurs points ne choisit jamais un point de cette bande. Un sujet trop long pour la largeur (intron 1 étendu, course de la Pol II après la coupure) est vu un peu en biais, direction inclinée vers son axe d'au plus 36° : la rotation tient dans le mouvement minimal de 2,2 s.

### 5.4 Mouvement réduit (`prefers-reduced-motion: reduce`)

- Pas de lecture automatique : chaque étape se lance au clic ou au clavier.
- Ni dérive de caméra ni agitation brownienne : la scène est figée sur une composition étudiée.
- Les transitions de caméra deviennent des fondus de 200 ms au plus. La mise au point change instantanément.
- Le grain est statique ; aucun clignotement, aucune pulsation de lueur.
- Les animations essentielles à la compréhension (avancée d'un codon) se jouent pas à pas, à la demande. On peut aussi les remplacer par un état avant/après.
- Plan fixe d'une étape : il cadre l'enveloppe du sujet net sur toute l'étape (point net et acteurs nets à moins de 5 unités, aux instants de l'étape), dans la zone libre de l'image (`src/chapters/reduced-shot.js`, `ctx.camera.fitShot`). Si cette enveloppe ne tient pas sous le brouillard du lieu, l'étape est coupée en plans fixes successifs, raccordés par un fondu de 200 ms. Sur écran étroit, ces plans fixes ont un champ de 52° (au lieu de 34°), 62° en dernier recours quand même un plan court ne tient pas. L'errance de la mRNP jusqu'au pore (chapitre 3) est remplacée par un état avant/après : au changement d'étape, la mRNP passe au bout de son errance, d'où elle rejoint le panier. Contrôle : `__app.debug.reducedCheck(t0, t1)` (avec `prefers-reduced-motion`).

---

## 6. Rendu, performance et dégradation

### 6.1 Budget (cible : 60 i/s sur MacBook Air M1, pixel ratio jusqu'à 2)

| Poste | Budget par image |
|---|---|
| Scène (acteurs, foule, membranes) | ≤ 7 ms |
| Profondeur de champ (demi-résolution) | ≤ 3 ms |
| Bloom | ≤ 1,5 ms |
| Masque des acteurs et contours (09/10) | ≤ 1,5 ms |
| Étalonnage et sortie | ≤ 1 ms |
| Interface et texte (DOM) | ≤ 1 ms |
| **Total** | **≤ 15 ms** (marge sur 16,7 ms) |

Plafonds : 1,5 million de triangles visibles, 80 appels de dessin (instanciation obligatoire pour la
foule, les nucléotides et les acides aminés), 64 Mo de textures, un seul contexte WebGL par page.

Mesure du prototype : Apple M5, Chrome, 3420 × 1902 px. Les styles 4, 9 et 10 tiennent 60 i/s.
Non mesuré sur M1 : à vérifier au premier jalon.

**Mesure du site (socle, décembre)** sur Apple M5, Chrome, 1440 × 900 CSS au pixel ratio 2 (2880 × 1800 px).

Méthode : chaque image est rendue puis suivie d'une attente de la fin du travail du GPU, par la lecture d'un pixel d'une petite cible (`__app.debug.frameTime()`). On prend la médiane sur 120 images. Ce temps varie du simple au double selon l'état d'horloge du GPU : on compare toujours en alternant image par image. On n'utilise pas le minuteur `EXT_disjoint_timer_query`, qui compte aussi l'attente de l'affichage.

| Poste (temps 150, mêmes conditions) | Avant | Après |
|---|---|---|
| Scène (MSAA 4×, demi-flottants ; dont ≈ 1,3 ms d'effacement et de résolution) | 3,1 ms | 3,0 ms |
| Masque des acteurs | 0,5 | 0,5 |
| Flou de profondeur (cercle de confusion + collecte) | 6,3 | 3,1 (deux niveaux) |
| Composition net / flou | 0,6 | 0,6 |
| Bloom | 1,1 | 1,1 |
| Étalonnage et sortie (rendu des tons) | 2,8 | 0,9 (une passe) |
| Travail CPU par image (`step`, hors rendu) | 0,3 à 0,9 | idem |
| **Image entière (médiane)** | **12 à 14 ms** | **8 à 11 ms** |

Chaque passe est mesurée avec une synchronisation avant et après. La somme dépasse donc l'image entière d'environ 0,3 ms par passe.

### 6.2 Dégradation adaptative

**Palier de départ.** À la première image, le moteur rend 12 images de la scène de départ, une à une, avec attente du GPU. Il garde la médiane des 8 dernières. Il prend alors le plus grand pixel ratio de la liste dont le coût estimé (proportionnel au nombre de pixels) tient dans 14 ms. Cela dure environ 0,1 à 0,3 s, au lieu d'une descente d'une quinzaine de secondes de lecture saccadée.

**En cours de lecture.** Si la cadence passe sous 55 i/s au palier 0, puis sous 45 i/s aux paliers suivants, pendant 2 s, on applique le palier suivant. On ne remonte jamais pendant une même séquence, pour éviter les oscillations. La qualité ne change jamais en pause ni pendant que l'on glisse la barre de temps (`engine.canAdapt`) : à qualité donnée, l'image à l'instant t ne dépend que de t. Les paliers s'appliquent dans cet ordre :

1. Pixel ratio : 2 → 1,75 → 1,5 → 1,25 → 1.
2. Bloom à 3 niveaux au lieu de 5.
3. Grands flous de profondeur au quart de la résolution CSS au lieu de la moitié.
4. Foule et particules réduites de moitié (les plus lointaines d'abord).
5. Masque et contours d'encre désactivés **[CHOIX 4/9/10 : sans objet pour 04]**.
6. Micro-relief désactivé.

Ne se dégradent jamais : les couleurs des acteurs, la règle du plan focal, la lisibilité de
l'interface, le respect du mouvement réduit. Sur mobile, on démarre directement au palier 1 (pixel ratio 1,5).

---

## 7. Interface 2D

### 7.1 Typographie

- **Titres** : un serif humaniste (référence du prototype : Iowan Old Style, Palatino, Georgia ; une fonte libre comme Source Serif 4 conviendrait pour le site). Graisse 400, interlettrage −0,01 à −0,02 em.
- **Texte courant** : sans empattement système (`-apple-system`, `Segoe UI`, `system-ui`). Au moins 16 px, interligne 1,55, 60 à 70 caractères par ligne.
- **Séquences, étiquettes techniques, numéros** : monospace (`SF Mono`, `ui-monospace`, `Menlo`). Au moins 13 px ; les lettres de séquence font au moins 16 px.
- Bilingue : prévoir un texte anglais 10 % plus court et un texte français jusqu'à 25 % plus long. Pas de libellés tronqués. Les termes scientifiques suivent l'usage de chaque langue (ARNm/mRNA, RE/ER).

### 7.2 Couleurs de l'interface

Contrastes calculés sur le fond de panneau `#0A1C27` et, entre parenthèses, sur le haut du fond océan `#0A4256` :

| Rôle | Hex | Contraste |
|---|---|---|
| Texte principal | `#EAF6FA` | 15,8:1 (9,9:1) |
| Texte secondaire | `#A9C3CC` | 9,4:1 (5,9:1) |
| Texte tertiaire, mentions | `#7E9AA5` | 5,8:1. À n'utiliser que sur panneau : seulement 3,7:1 sur le fond haut |
| Accent interactif (liens, focus) | `#7FE3D2` | 11,4:1 |
| Mise en avant de l'élément net (repère de focus) | `#FFD166` | 12,1:1 |
| Erreur de saisie (« Ta séquence » : message, champ refusé) ; distincte du jaune de mise en avant et du rouge des acides (§2.5) | `#FF9A85` | 8,5:1 (5,3:1) |

Toute couleur moléculaire utilisée dans l'interface (légende, bandeau) reprend exactement l'hex de la section 2.

### 7.3 Panneaux

- Fond `rgba(6, 20, 30, 0.72)`, flou d'arrière-plan de 12 px avec saturation 1,2, bordure de 1 px `rgba(200, 240, 255, 0.12)`, rayon de 4 px. Pas d'ombre portée lourde.
- Le panneau ne recouvre jamais l'acteur net. La caméra compose avec le panneau (5.3).
- Le contraste AA (4,5:1 pour le texte courant) doit tenir même quand une lueur passe derrière le panneau. À vérifier sur la capture la plus claire de chaque lieu.
- Focus clavier : anneau de 2 px `#7FE3D2` à 2 px de décalage, sur tous les éléments interactifs.
- Panneaux d'outils (code génétique dans la colonne, « Ta séquence », glossaire, simplifications, aide) : fond quasi opaque, opacité 0,96 à 0,97 (`rgba(6, 20, 30, 0.97)` ou `#0A1C27`), sans flou utile : leurs lettres colorées (classes, bases) doivent garder 4,5:1 même devant l'acteur le plus clair (pire cas mesuré : 4,6:1, rouge des acides sur une case gardée). Le texte de la visite garde le fond à 0,72 ci-dessus.
- Table du code génétique : codon lu = cadre jaune `#FFD166` de 2 px intérieur ; case consultée = cadre `#7FE3D2` de 2 px intérieur ; synonymes = pointillé fin `#7FE3D2` ; focus clavier = anneau `#7FE3D2` de 2 px à 2 px à l'extérieur.

### 7.4 Bandeau de séquence

- Bande horizontale en bas d'écran, fond `#07141C`, hauteur ≥ 56 px. Elle se fait discrète (opacité 0,6) quand l'étape ne parle pas de séquence.
- Lettres en monospace, colorées avec les couleurs de bases (2.2). Contraste de 6,4:1 à 15:1 sur la bande.
- **Le codon en cours est signalé par un cadre**, pas seulement par la couleur. Les sites E, P et A sont étiquetés au-dessus.
- Sous chaque codon traduit : l'acide aminé en code à une lettre (code à trois lettres au survol), coloré selon la lentille active (segments par défaut, classes en lentille chimie).
- Le bandeau défile en synchronie exacte avec l'ARNm en 3D (même cycle, même accélération).

### 7.5 Étiquettes en 3D

- Ligne de rappel de 1 px `#EAF6FA` à 60 %, pastille de texte sur fond de panneau.
- Au plus 3 étiquettes visibles à la fois, uniquement sur des éléments nets ou en passe de l'être.
- Les étiquettes ne passent jamais par le bloom ni par la profondeur de champ : elles sont rendues en DOM ou dans une passe distincte.

---

## 8. Grille de revue esthétique

À appliquer à chaque jalon, à partir de captures d'écran, par un réviseur qui n'a pas construit le
jalon. La grille note le résultat visible, pas l'intention.

### 8.1 Jeu de captures exigé

Pour chaque lieu présent dans le jalon :
- **C1** : vue de bureau 1440 × 900, pixel ratio 2, pendant une étape clé (acteur principal net) ;
- **C2** : même vue 1 s puis 3 s plus tard (trois images pour juger le mouvement), ou une courte vidéo ;
- **C3** : mobile 390 × 844 en portrait ;
- **C4** : C1 en simulation de deutéranopie (Chrome DevTools > Rendu > Émuler des déficiences de la vision) ;
- **C5** : C1 avec `prefers-reduced-motion` activé ;
- **C6** : C1 en anglais ;
- **C7** : relevé d'images par seconde (compteur affiché) sur la machine de référence.

Nommage : `jalon-<n>_<lieu>_<C1..C7>.png`.

### 8.2 Critères, poids et points vérifiables

Chaque critère reçoit une note de 0 à 4 :

- **4** : exemplaire ;
- **3** : conforme ;
- **2** : acceptable avec réserves ;
- **1** : insuffisant ;
- **0** : absent ou contraire à la direction.

Score total = somme des (poids × note / 4), sur 100.

| # | Critère | Poids | Points vérifiables sur capture |
|---|---|---|---|
| 1 | **Lisibilité pédagogique** | 20 | L'élément dont parle le texte est identifiable en moins de 2 s sans lire la légende. Les acteurs de l'étape se distinguent les uns des autres (formes, couleurs, étiquettes). Aucune information essentielle codée par la couleur seule (vérifié sur C4). Le geste biologique de l'étape est compréhensible sur C2 |
| 2 | **Hiérarchie visuelle et plan focal** | 15 | Le plan net est sur l'élément du texte (3.5). Un seul plan net. L'élément net est l'objet le plus contrasté de l'image. La foule est floue, désaturée et plus sombre que les acteurs. Pas de contour d'encre sur un objet flou (09/10) |
| 3 | **Cohérence de palette** | 15 | Chaque hex des acteurs correspond à la section 2 (pipette sur C1, lue au centre éclairé de l'objet au foyer : zone face à la caméra, côté lumière, hors reflet et hors liseré ; tolérance ΔE OKLab ≤ 0,03 et |ΔC| ≤ 0,02). Même couleur pour la même molécule d'un lieu à l'autre. Pas deux molécules différentes de même teinte à l'écran. Décor conforme au choix **[CHOIX 4/9/10]** |
| 4 | **Qualité des matériaux et de la lumière** | 10 | Translucidité et lumière interne visibles. Surfaces bosselées, sans paillettes ni scintillement (C2). Bloom limité aux reflets. Pas d'aplat blanc brûlé. Lumière venant d'en haut à droite |
| 5 | **Composition et cadrage** | 10 | Acteur principal à 35–60 % de la hauteur, côté opposé au panneau. Aucun élément de premier plan qui coupe l'acteur. Profondeur lisible en 3 plans (premier plan flou, sujet, fond). C3 reste cadré |
| 6 | **Mouvement** | 10 | Agitation perceptible mais calme (C2). Rythme du cycle respecté (5.2). Transitions courbes et sans saut. Mouvement réduit conforme (C5 : rien ne bouge sans action) |
| 7 | **Intégration de l'interface** | 10 | Texte AA sur la capture la plus claire. Panneau qui ne masque pas l'acteur. Bandeau de séquence synchrone et lisible. Typographie conforme (7.1). Libellés anglais non tronqués (C6) |
| 8 | **Fidélité à la direction** | 10 | L'image appartient à la famille 04/09/10 ; aucun écueil de la liste 1 (néon, écran de veille, dessin animé, faux document). Cadence ≥ 55 i/s sur C7, ou dégradation conforme à 6.2 |

### 8.3 Seuil d'acceptation

Un jalon est accepté si **toutes** ces conditions sont réunies :
- score total ≥ **75/100** ;
- aucun critère noté sous **2** ;
- les critères 1 et 2 notés au moins **3** ;
- **aucun constat bloquant** ouvert.

Entre 60 et 75, ou avec un critère à 1 : jalon à reprendre sur les constats listés, puis revue
partielle des seuls critères concernés. Sous 60 : revue complète après reprise.

### 8.4 Gravité des constats

- **Bloquant** : empêche la compréhension, viole une règle d'accessibilité (contraste, daltonisme, mouvement réduit) ou contredit la direction. Exemples : acteur principal flou, ARNt et ribosome indiscernables en C4, panneau illisible.
- **Important** : dégrade nettement la qualité ou la cohérence sans bloquer. Exemples : hex d'un acteur faux, bloom qui brûle une surface, transition saccadée, foule trop saturée.
- **Mineur** : finition. Exemples : grain un peu fort, étiquette mal alignée, léger débord de flou.

### 8.5 Format attendu du rapport de revue

En-tête : jalon, date, réviseur, machine, captures fournies, **variante de référence [CHOIX 4/9/10]**.

Tableau des notes :

| Critère | Poids | Note (0–4) | Points | Justification en une phrase |
|---|---|---|---|---|
| 1 Lisibilité pédagogique | 20 | 3 | 15,0 | … |
| … | | | | |
| **Total** | 100 | | **…/100** | Accepté / À reprendre |

Tableau des constats, du plus grave au moins grave :

| ID | Gravité | Critère | Capture (fichier et zone) | Constat | Correction proposée |
|---|---|---|---|---|---|
| J3-01 | Bloquant | 1 | `jalon-3_cytoplasme_C4.png`, quart supérieur droit | En deutéranopie, l'ARNt arrivant se confond avec la grande sous-unité | Remettre l'ARNt à `#D04A94` (le build utilise encore `#FF7AC8`) |
| J3-02 | Important | 4 | `jalon-3_cytoplasme_C2.png`, ribosome | Micro-relief qui scintille en mouvement | Baisser `spec` à 0,85 ou `microFreq` à 11 |
| J3-03 | Mineur | 7 | `jalon-3_noyau_C6.png`, panneau | Libellé anglais à 2 px du bord | Augmenter la marge intérieure à 16 px |

Chaque constat est vérifiable, localisé sur une capture et accompagné d'une correction concrète
(valeur, paramètre ou règle de ce document). Les réviseurs citent la section concernée quand une
règle est en jeu.

---

## 9. Décisions en attente

| Sujet | Options | Effet |
|---|---|---|
| Variante de base **[CHOIX 4/9/10]** | 04 gelée pure ; 09 synthèse douce ; 10 synthèse marquée | Matériau (3.1), finitions (3.6), décor (2.7), budget du masque (6.1) |
| Lentille « chimie » des acides aminés | Toujours accessible, ou seulement dans le chapitre traduction | Interface (7.4) |
| Fonte de titre | Pile système (prototype) ou fonte libre embarquée | Poids de page, rendu identique entre plateformes |
