## Revue scientifique des textes vidéo (video/)

Je n'ai modifié aucun fichier. J'ai ouvert mon propre onglet (550776891), puis je l'ai fermé. `insuline.lang` vaut `fr`, vérifié avant la fermeture. Les onglets 550776676 et 550776893 n'ont pas été touchés.

### Verdict par fichier

| Fichier | Verdict | Bloquant | Important | Mineur |
|---|---|---|---|---|
| narration.fr.json | bon, à corriger | 0 | 4 (b31/b32, b47, b04, b02) | 6 |
| narration.en.json | bon, à corriger | 0 | les mêmes 4 ; b47 est plus faux en anglais | les mêmes 6 |
| shorts.json | très bon | 0 | 0 | 2 (s3-5 avec l'incrustation 180 ms, s1-4) ; plus l'angle « personne ne lit » (méta) |
| youtube.md | bon | 0 | 1 (« un mot que personne ne lit ») | 4 (titre « 2 coupes », sources à compléter) |
| NOTES.md §5 | — | voir le tableau des points à vérifier ci-dessous | | |

Aucune des erreurs interdites d'AGENTS.md n'est propagée, accroches et titres compris :
- l'ADN ne sort pas du noyau ;
- l'ARN ne contient pas de T ;
- le sens 5′→3′ est juste ;
- aucun ARNt ne vient sur le stop : b35 et le titre court disent « aucun ARNt ».

Pour les 23 idées fausses de SCIENCE.md, deux points demandent attention :
- l'idée fausse n° 20 (promoteur transcrit) est frôlée en b04 ;
- l'accroche « s'arrête sur un mot que personne ne lit » contredit le rôle d'eRF1.

### Points de NOTES.md §5 vérifiés

| Point | Verdict | Source |
|---|---|---|
| ≈ 250 A à l'ajout | Exact | Source primaire trouvée : Wahle 1995, *J Biol Chem* 270:2800 (PMID 7852352) : « about 250 nucleotides, a length corresponding to that of newly synthesized poly(A) tails in vivo ». Revue : Eckmann, Rammelt & Wahle 2011, *WIREs RNA* (PMID 21957022). La fiche NM_000207.3 montre le signal polyA en 446..451 et le site majeur en 465 : cohérent. |
| 2 Zn²⁺ dans l'hexamère de proinsuline | Exact | Dunn 2005, *Biometals* 18:295 (PMID 16158220) : « (Zn²⁺)₂(Ca²⁺)(Proin)₆ » dans le Golgi. La conversion en insuline abaisse la solubilité. |
| Mutations d'INS et diabète | Exact sur le fond, à formuler | Støy et al. 2007, *PNAS* 104:15040 (PMID 17855560) : 10 mutations hétérozygotes, diabète néonatal, âge médian au diagnostic 9 semaines, mauvais repliement prédit, rétention dans le RE. Le terme MIDY (« Mutant INS-gene-induced Diabetes of Youth ») est employé par Wright et al. 2013 (PMID 24022479) et par Sun et al. 2020 (PMID 32139596). |
| Demi-vie de plusieurs jours | Exact | SCIENCE.md donne ≈ 3 jours, PMID 33146746, mais via une revue : la source primaire n'a pas été consultée. |
| « ≈ 80 % » de l'insuline libérée vient de stocks anciens (accroche « surtout fabriquée avant ce repas ») | Exact | PMID 30230185 ; la mesure porte sur le peptide C, en hyperglycémie provoquée. |
| « Machines d'environ 30 nm » (hook-2) | Exact | 6QZP mesure ≈ 30 × 27,5 × 26 nm. |
| Traversée du pore mesurée sur la β-actine | Exact | PMID 20844488. L'incrustation doit le dire : voir les mineurs. |
| Tunnel et « cinquante codons » | Imprécis | Voir les mineurs, b28. |
| Coupure du peptide signal co-traductionnelle ou non | Les deux existent | Voir les mineurs, b37. |

### Cohérence voix/image (onglet ?debug, `seek`)

Instants vérifiés : 2, 16, 89, 100, 166, 241, 268, 297,5, 301, 356, 438 et 497 s. Tout concorde, sauf b31/b32.

- **b31/b32 : l'ordre est faux.** À 297,5 s, le panneau affiche : « le peptide signal s'engage dans le canal. Les deux GTP sont alors hydrolysés : la SRP et son récepteur se séparent ». À 301 s, l'étiquette « La SRP repart » apparaît. La voix dit au contraire que la SRP repart (b31) avant que le peptide signal s'engage (b32).
- **hook-1 (496,5 s).** On voit bien l'hexamère d'insuline (12 chaînes) et l'étiquette « Hexamère d'insuline ». Concordant.
- **b44 (438 s).** On voit des dimères de proinsuline et le texte « deux ions zinc ». Concordant.
- **b28 (268 s).** Le panneau dit « Ellipse : codons 9 à 58 ». Concordant avec « cinquante codons ».
- **b37 (356 s).** La chaîne est entrée en entier, le peptide signal est accroché, la signal peptidase s'approche. Concordant.
- **Couleurs.** Chaîne B orange, chaîne A verte : exact.

### Corrections

#### Bloquant

Aucune.

#### Important

**I1. b31/b32 : remettre l'ordre transfert → départ de la SRP** (Connolly 1991, PMID 1851576 ; image à 297–301 s).
- **b31**
  - FR text : « Il se pose sur un canal, le translocon Sec61, où le peptide signal s'engage. Puis la SRP repart. »
  - FR say : « Il se pose sur un canal, le translocon sec soixante et un, où le peptide signal s'engage. Puis la S R P repart. »
  - EN text : « It docks on a channel, the Sec61 translocon, and the signal peptide slips in. Then the SRP heads off. »
  - EN say : « It docks on a channel, the sec sixty-one translocon, and the signal peptide slips in. Then the S R P heads off. »
- **b32**
  - FR : « La traduction reprend. Le peptide signal se loge dans le canal, en boucle, et l'ouvre : le bouchon s'écarte. »
  - EN : « Translation resumes. The signal peptide settles into the channel as a loop and pries it open: the plug swings aside. »

**I2. b47 : l'ordre des coupures n'est pas exclusif.** La voie des-64,65 existe à ≈ 5 % (Sizonenko 1993, PMID 8495816).
- FR text : « … Chez l'humain, c'est le plus souvent dans cet ordre. »
- EN text et say : « … In humans, this is the usual order. »
- Le « exactly that order » de l'anglais est faux.

**I3. b04 : le promoteur n'est pas copié** (idée fausse n° 20).
- FR text : « Voici le gène de l'insuline, INS, sur le chromosome 11. Juste avant lui, le promoteur : c'est là que se pose la machinerie de copie, mais lui-même n'est pas copié. »
- FR say : remplacer « INS » par « I N S » et « 11 » par « onze ».
- EN text : « Here is the insulin gene, INS, on chromosome 11. Just before it sits the promoter, where the copying machinery assembles; the promoter itself isn't copied. »
- EN say : même phrase, avec « I N S » et « eleven ».

**I4. b02 : la cellule ne vide pas ses réserves.** Seule une petite fraction des granules est libérée (SCIENCE §7.1 n° 14).
- FR : « … la cellule puise d'abord dans ses réserves : quelques granules fusionnent avec la membrane. C'est l'exocytose. Ensuite seulement, elle reconstitue son stock. »
- EN : « … the cell first draws on its reserves: some granules fuse with the membrane and release their insulin. That's exocytosis. Only afterwards does it restock. »

**I5. youtube.md, description du Short ribosome : le stop est lu, par eRF1.** Le même texte figure dans le champ `angle` de shorts.json.
- FR : « … et s'arrête sur un mot qu'aucun ARNt ne lit. »
- EN : « … and stops at a word no tRNA can read. »

#### Mineur

**m1. b09 : la transcription continue au-delà du site poly(A).** L'image à 89 s le dit elle-même.
- FR text : « … Puis la copie se poursuit au-delà de la fin du gène ; la partie gardée, de la coiffe au site de coupure, compte 1 431 nucléotides, les maillons de l'ARN. »
- FR say : « … mille quatre cent trente et un nucléotides… »
- EN text : « … Then copying runs on past the end of the gene; the part that is kept, from the cap to the cleavage site, is 1,431 nucleotides, the links in the RNA chain. »

**m2. b15 (narrations) et s3-5 (shorts) : l'incrustation « ≈ 180 ms en réalité » ne dit pas d'où vient la mesure.**
- FR : « ≈ 180 ms (ARNm de β-actine) »
- EN : « ≈ 180 ms (β-actin mRNA) »

**m3. b28 : le moment de sortie du tunnel est imprécis.** Le tunnel abrite environ 35 aa : la tête de la chaîne sort bien avant le codon 59.
- FR : « Une cinquantaine de codons plus loin, tout le début de la chaîne a émergé du tunnel. Et ce n'est pas de l'insuline : c'est une étiquette d'adresse. »
- EN : « About fifty codons later, the whole front of the chain has emerged from the tunnel. And it isn't insulin at all: it's a shipping label. »

**m4. b37 : le scénario « chaîne entrée en entier, puis coupure » est présenté comme la règle.** Il faut le déclarer comme le cas montré, car la coupure peut aussi avoir lieu pendant la traduction (§7.1 n° 38).
- FR : « Ici, la chaîne est entrée en entier ; elle reste accrochée par son étiquette. Une enzyme, la signal peptidase, la coupe juste après le 24e acide aminé, parfois même avant la fin de la traduction. »
- EN : « Here the chain is all the way in, still anchored by its label. An enzyme, signal peptidase, cuts it right after the 24th amino acid, sometimes even before translation ends. »

**m5. outro-3 : formulation plus sûre, à sourcer.**
- FR : « Certaines mutations du gène INS empêchent la proinsuline de bien se replier : bloquée dans le réticulum, elle est à l'origine d'une forme rare de diabète, souvent dès les premiers mois de vie. »
- EN : « Some mutations in the INS gene keep proinsulin from folding properly: stuck in the ER, it causes a rare form of diabetes, often starting in infancy. »
- say : « I N S », « pro-insuline » / « pro-insulin ».
- Ajouter Støy 2007 (PMID 17855560) à SCIENCE.md, puis aux Sources de youtube.md.

**m6. Sources à ajouter**, d'abord à SCIENCE.md, puis à youtube.md :
- Wahle 1995 (PMID 7852352), à la place ou en plus de Wikipédia, pour les 250 A ;
- Dunn 2005 (PMID 16158220), pour les 2 Zn²⁺ de l'hexamère de proinsuline (b44).

**m7. Titre candidat 3 de la vidéo longue.** « 110 acides aminés, 3 ponts, 2 coupes » compte la préproinsuline, mais oublie la coupure du peptide signal.
- FR : « 110 acides aminés, 3 ponts, 3 coupes : la naissance de l'insuline »
- EN : « 110 Amino Acids, 3 Bonds, 3 Cuts: How Insulin Is Born »
- Le titre du Short origami (« 1 chaîne, 3 ponts, 2 coupes ») est juste, car il part de la proinsuline.

**m8. Retouches facultatives.**
- b18 : préciser que l'anticodon CAU lit AUG.
- b20 : ajouter « grâce à des facteurs » (eIF4F).
- s1-4 : ajouter « mesuré chez la souris » (PMID 22056041 : cellules souches embryonnaires de souris).
- Short noyau, « Votre ADN ne sort jamais du noyau » : acceptable comme accroche. Les puristes noteront que l'ADN mitochondrial vit hors du noyau. On peut écrire « L'ADN du noyau n'en sort jamais » si on veut être irréprochable.

### Section « Sources » de youtube.md

**PMID.** Les 29 PMID existent. Auteur, année et revue correspondent, vérifiés par E-utilities esummary. Chacun figure dans docs/SCIENCE.md, donc rien de ce qui est cité n'est étranger au projet.

**DOI de Torres 2015.** Le DOI 10.1093/nar/gkv277 est correct.

**Structures PDB.** Vérifiées par l'API RCSB :
- 1MSO : Smith, Pangborn & Blessing, Acta Cryst D 59:474–482, 2003. Exact.
- 2KQP : Yang et al., J Biol Chem 285:7847–7851, 2010. Exact. Le titre PDB est « NMR Structure of Proinsulin », mais la mention « analogue » est juste et prudente.
- 6QZP, 5FLM, 1EHZ, 1KX5 : existent et sont listées dans SCIENCE.md.

**PDB-101.** Les pages motm/14 (« Insulin ») et motm/121 (« Ribosome ») répondent avec le bon titre.

**Champs du français.** La description et les simplifications sont exactes. Les deux langues sont équivalentes, et seule la mention « (in French) » est ajoutée en anglais, à juste titre.

### Cohérence FR/EN

Les textes sont équivalents segment par segment, avec deux écarts :
- b47 : l'anglais est plus fort que le français, et faux (I2) ;
- b02 : l'anglais ajoute « release their insulin », ce qui est sans conséquence.

Les `say` suivent les `text`.

### Ce que je n'ai pas pu vérifier

- Le cadrage « écran étroit » des Shorts (1080 × 1920) n'a pas été rendu. Je n'ai contrôlé que les plages temporelles, sur le cadrage large.
- Je n'ai pas fait un `seek` sur chacun des 56 segments, seulement sur les 12 instants sensibles listés plus haut. Les autres s'appuient sur les observations de la contre-revue n° 2.
- La demi-vie ≈ 3 jours n'est vérifiée que via la revue PMID 33146746, sans la source primaire (Marsh et al. 2007).
- Le texte intégral de PMID 30230185 n'a pas été relu pour le « ≈ 80 % ». Je m'appuie sur SCIENCE.md.
- Les miniatures n'ont pas été générées. J'ai seulement vu l'image à 497 s : l'hexamère occupe le centre, ce qui est compatible avec le concept proposé à t = 500 s.
