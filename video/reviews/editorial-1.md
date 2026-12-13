## Revue éditoriale des scripts vidéo (insuline 3D)

Je n'ai modifié aucun fichier. Matériel relu : `/Users/julienriel/src/3d-protein/video/narration.fr.json`, `narration.en.json`, `shorts.json` et `youtube.md`. J'ai aussi consulté `docs/SCIENCE.md` pour vérifier les faits.

J'ai regardé l'animation dans mon propre onglet, en mode `?capture=1&format=wide` (interface masquée, comme au rendu). J'ai figé une soixantaine d'instants avec `__capture.frame(t)`, relevé les étiquettes affichées et pris une quinzaine de captures. L'onglet est fermé. Je n'ai touché ni l'onglet 550776676 ni l'onglet 550776891 (apparu en cours de route, pas le mien), et je n'ai pas changé la langue. J'ai tenté un redimensionnement de fenêtre : il n'a eu aucun effet visible.

**Verdict : aucun livrable n'atteint le seuil de 80.** Total pondéré : **68/100**. Le fond est solide, les relances sont bonnes et les images sont belles. Trois défauts font perdre les points :
- l'accroche n'a **aucun enjeu personnel** ;
- entre 0:40 et 2:30, un **tunnel de jargon et de chiffres** ;
- les shorts **finissent sur un appel à l'action** qui casse la boucle.

---

## 1. Notes

Critères : Accroche /20, Rétention /20, Clarté /20, Accord voix/image /15, Titre-miniature-description /15, Langue /10.

| Livrable | Acc. | Rét. | Clar. | Accord | Titre | Langue | **Total** |
|---|---|---|---|---|---|---|---|
| Longue FR | 11 | 13 | 13 | 12 | 10 | 7 | **66** |
| Longue EN | 11 | 13 | 13 | 11 | 10 | 6 | **64** |
| Short ribosome FR | 14 | 14 | 15 | 12 | 10 | 8 | **73** |
| Short ribosome EN | 15 | 14 | 15 | 12 | 10 | 8 | **74** |
| Short origami FR | 12 | 13 | 13 | 12 | 10 | 8 | **68** |
| Short origami EN | 12 | 13 | 13 | 12 | 10 | 7 | **67** |
| Short noyau FR | 16 | 14 | 14 | 12 | 11 | 8 | **75** |
| Short noyau EN | 16 | 14 | 14 | 12 | 11 | 8 | **75** |
| Métadonnées | — | — | — | — | — | — | **68** |

Pour les métadonnées, j'ai adapté la grille : envie de cliquer 30, lisibilité de la miniature 20, mots-clés 20, chapitres 15, utilité de la description 15. Sous-notes : 18, 12, 15, 9, 14.

**Pondération** : chaque longue 25 %, les six shorts 36 % (6 % chacun), métadonnées 14 %. Résultat : 0,25×66 + 0,25×64 + 0,36×72 (moyenne des shorts) + 0,14×68 = **68/100**.

### Justifications

**Longue FR et EN**
- **Accroche (11)** :
  - La première image est une petite boule orange et verte qui occupe environ 15 % du cadre ; on n'y voit pas le zinc.
  - « Voici de l'insuline en réserve » informe sans donner de raison de rester.
  - Le meilleur fait du projet n'est pas dit à voix haute : l'insuline libérée après un repas a surtout été fabriquée avant (environ 80 %, PMID 30230185). Il n'apparaît que dans la description.
  - L'enjeu « diabète » n'arrive qu'à la toute fin.
- **Rétention (13)** :
  - Les relances sont excellentes : « ce n'est qu'un brouillon », « c'est une étiquette d'adresse », « aucun ARNt ne lui correspond ».
  - Mais environ 16 termes tombent entre b05 et b12, dans la fenêtre critique des minutes 1 à 2,5.
  - Il y a une minute sans enjeu ni question entre b17 et b22 (ARNt et initiation).
  - Le récapitulatif de 17 s arrive après le climax.
- **Clarté (13)** :
  - Trop de chiffres pour l'oreille : 1 431, 465, 250, 5,6, 50, 110, 24, 86, B19-A20, B7-A7.
  - Les séquences épelées par la voix (AAUAAA, AUG trois fois) sont pénibles.
  - Appositions en cascade : « la SRP, la saisit ».
  - « A face à T » est ambigu.
  - 465 nt est annoncé juste après l'ajout d'environ 250 A : c'est incohérent.
- **Accord voix/image (12 FR, 11 EN)** :
  - Les repères de synchronisation sont soignés et, dans l'ensemble, justes aux instants vérifiés : lasso vers 101 s, coiffe en tête à 148,5 s, rejets d'ARNt à 226 et 229 s, liaison à 241 s, codon stop à 334 s, couleurs B orange et A verte à 392 s.
  - Mais le rapport durée de la voix / durée de l'image est très déséquilibré par endroits : outro-2 ×1,47 en FR et ×1,55 en EN ; b18 ×1,35 et ×1,42 ; b43 à b45 environ ×0,65.
  - Le récapitulatif parle du ribosome et du RE pendant que l'image plonge dans le noyau.
  - En b32, l'étiquette « Bouchon écarté » apparaît (304,5 s) avant « Peptide signal en boucle » (308 s), alors que la voix dit l'inverse.
- **Titre et miniature (10)** :
  - Le titre est clair et bien référencé, mais fade.
  - La miniature préférée (hexamère) est illisible en petit format.
  - La description est excellente ; sa première ligne est la meilleure accroche du projet.
  - Les titres de chapitres sont en jargon (« Adressage au RE », « Maturation du pré-ARNm »). La bande d'ouverture n'a pas de chapitre à 0:00, alors que YouTube l'exige.
- **Langue (FR 7, EN 6)** :
  - En français, des tics : 7 « voici / voilà / le voilà », le moule « : c'est X » répété, et « Une enzyme, la X, … ».
  - « Il fait couper le lien » est maladroit.
  - En anglais : « serves as the model » est un calque (on dit *template*), « how do you get out », « It has the link to the last tRNA cut », « into the inside of », et « exactly that order », qui exagère.

**Short ribosome**
- Très bonne première image : le ribosome est net, les sites A, P et E sont visibles.
- Trois faits contre-intuitifs.
- Mais il ne dit pas en français que ça se passe « dans vos cellules ».
- Il finit sur un appel à l'action qui tue la relecture en boucle.
- Le titre « Votre ribosome… » suppose qu'on sait ce qu'est un ribosome.

**Short origami**
- L'accroche « L'insuline naît en une seule chaîne » ne fonctionne que si l'on sait que l'insuline a deux chaînes, ce que le public ignore en général.
- B19, A20, B7 et A7 à l'oral, dans un short de 50 s.
- L'anglais mélange *bridges* et *bonds*, que l'incrustation emploie aussi.
- Les images sont superbes : repliement à 392 s, boucle du peptide C à 418 s.

**Short noyau**
- La meilleure accroche : une affirmation suivie d'une question.
- Mais elle est risquée : « votre ADN » inclut l'ADN mitochondrial, qui n'est pas dans le noyau. Les commentaires le relèveront.
- La première image (31 s, une hélice fine sur fond bleu nuit) est faible.
- La chute est bonne, puis gâchée par l'appel à l'action.

---

## 2. Les 20 corrections les plus rentables

### Bloquant

**1. hook-1 : donner un enjeu personnel, en s'appuyant sur un fait sourcé (SCIENCE.md §1, PMID 30230185)**
- FR : « Après un repas, votre pancréas libère de l'insuline. Mais l'essentiel était prêt avant : fabriqué, puis stocké comme ceci. »
  - Incrustation : « Fabriquée AVANT le repas »
- EN : « After a meal, your pancreas releases insulin. But most of it was ready beforehand: made in advance, and stored like this. »
  - Incrustation : « Made BEFORE the meal »
- À l'image : resserrer nettement le cadrage sur l'hexamère (aujourd'hui environ 15 % du cadre) et geler ou ralentir 496,5–502,5 pour couvrir environ 8 s.
- hook-2 suit naturellement : « Fabriquée comment ? Sur des machines d'environ trente nanomètres, un acide aminé après l'autre. » / « Made how? On machines about thirty nanometers wide, one amino acid at a time. »

**2. b13 : 465 nt s'entend comme une longueur queue comprise, ce qui est faux (465 nt hors poly(A), SCIENCE.md §2)**
- FR : « Voilà l'ARN messager mature. Des 1 431 nucléotides du brouillon, il n'en garde que 465, plus sa queue. Prêt à partir. »
  - Incrustation : « 465 nt + queue poly(A) »
- EN : « There it is: the mature messenger RNA. Of the draft's 1,431 nucleotides, it keeps just 465, plus its tail. Ready to go. »
  - Incrustation : « 465 nt + poly(A) tail »

**3. outro-3 : « une forme de diabète » laisse croire au diabète courant, et « empêchent de se replier » exagère**
- FR : « Et quand ce parcours déraille ? Certaines mutations du gène INS perturbent le repliement de la proinsuline : elles causent une forme rare de diabète. La visite interactive est en lien sous la vidéo. Cette vidéo a été réalisée avec Claude. »
- EN : « And when this assembly line breaks down? Some mutations in the INS gene disrupt how proinsulin folds: they cause a rare form of diabetes. The interactive tour is linked below. This video was made with Claude. »

**4. b47 : « exactly that order » est faux**

Dans des îlots humains, l'intermédiaire des-64,65 existe, à 5 % au plus (Sizonenko 1993).
- FR : « Deuxième coupe, même enzyme, entre le peptide C et la chaîne A, et deux acides aminés de plus sont retirés. Chez l'humain, c'est le plus souvent dans cet ordre. »
- EN : « Second cut, same enzyme, between the C-peptide and the A chain, and two more amino acids are trimmed. In humans, it mostly happens in that order. »

### Important

**5. b05 : alléger (le chiffre « II » reste à l'écran, « bulle de transcription » disparaît)**
- FR : « Première étape, la transcription : on copie le gène. Une enzyme, l'ARN polymérase, se pose sur le promoteur, et la double hélice s'ouvre. »
- EN : « Step one, transcription: copying the gene. An enzyme, RNA polymerase, settles onto the promoter, and the double helix opens up. »

**6. b06 (et s3-2) : lever l'ambiguïté de « A face à T » et corriger le calque anglais *model***

L'ordre des paires reste celui des ajouts à l'écran.
- FR : « Un seul brin est lu : le brin matrice. En face de chaque base, la polymérase place sa partenaire. Face à un C, un G. Face à un T, un A. Et face à un A… un U, car l'ARN n'a pas de T. »
- EN : « Only one strand is read: the template strand. Opposite each base, the polymerase places its partner. Opposite C, a G. Opposite T, an A. And opposite A… a U, because RNA has no T. »
- s3-2, version courte :
  - FR : « Par une copie. Une enzyme lit un brin du gène et assemble un ARN, base par base. Petite différence : l'ARN met un U là où l'ADN aurait un T. »
  - EN : « With a copy. An enzyme reads one strand of the gene and builds an RNA, base by base. One twist: RNA uses U where DNA would have T. »

**7. b12 : ne plus épeler AAUAAA (la séquence reste à l'écran)**
- FR (text) : « Près du bout, un signal (AAUAAA) déclenche une coupure. Puis s'ajoute une longue queue d'environ 250 A : la queue poly(A). »
  - Forme prononcée (say) : « Près du bout, un signal déclenche une coupure. Puis s'ajoute une longue queue d'environ deux cent cinquante A : la queue poly A. »
- EN : « Near the end, a signal triggers a cut. Then a long string of about two hundred fifty A's is added: the poly-A tail. »
  - Incrustation : « AAUAAA → poly(A) »

**8. b17 : poser une question pour relancer le passage creux**
- FR : « Mais l'ARN parle en nucléotides, et les protéines en acides aminés. Qui traduit ? Les ARN de transfert, ou ARNt, chacun chargé d'un acide aminé. Ici, une enzyme active la méthionine. »
- EN : « But RNA speaks in nucleotides, and proteins in amino acids. So who translates? Transfer RNAs, or tRNAs, each carrying one amino acid. Here, an enzyme activates methionine. »

**9. b02 : le français ne dit jamais que les granules libèrent l'insuline, et « Ensuite seulement » est trop strict**

Selon SCIENCE.md §1, la reconstitution du stock commence dès la première heure.
- FR : « Quand la glycémie, le sucre du sang, monte, la cellule puise d'abord dans ses réserves : des granules fusionnent avec la membrane et libèrent leur insuline. Puis elle reconstitue son stock. »
  - Le mot « Exocytose » reste à l'écran.
- EN : « When blood glucose — the sugar in your blood — rises, the cell first draws on its reserves: granules fuse with the membrane and release their insulin. Then it restocks. »

**10. b34 : retirer l'aparté sur la voie post-traductionnelle (déjà dans les simplifications de la description)**
- FR : « Cette chaîne en construction, c'est la préproinsuline. Le ribosome lit ses derniers codons. »
- EN : « This growing chain is preproinsulin. The ribosome reads its last codons. »
- Si la revue scientifique exige de garder l'aparté, en faire un carton à l'écran plutôt qu'une phrase.

**11. outro-2 : réduire le récapitulatif à une phrase**

Cela supprime aussi le rapport ×1,5 et le décalage avec la plongée dans le noyau.
- FR : « Résumons : un gène copié, un message lu, une chaîne repliée puis découpée. Et l'insuline attend le prochain repas. »
- EN : « To recap: a gene copied, a message read, a chain folded, then cut. And the insulin waits for your next meal. »

**12. Fins des trois shorts : finir sur la chute, sans appel à l'action parlé**

Le renvoi passe par le lien de vidéo associée du Short et un commentaire épinglé.
- Supprimer s1-7. s1-6 devient la dernière phrase : « 110 acides aminés : la préproinsuline. Et ce n'est pas encore de l'insuline… » / « 110 amino acids: preproinsulin. And it isn't insulin yet… »
- s2-7 :
  - FR : « Une chaîne, trois ponts, deux coupes : voilà l'insuline. »
  - EN : « One chain, three bridges, two cuts: that's insulin. »
- s3-6 :
  - FR : « L'ADN reste à l'abri dans le noyau : c'est la copie qui part. »
  - EN : « The DNA stays safe in the nucleus: it's the copy that leaves. »

**13. Short origami s2-1 et s2-2 : poser le paradoxe, retirer les numéros**
- s2-1 :
  - FR : « L'insuline est faite de deux chaînes. Pourtant, elle naît en une seule. La voici : la proinsuline, dans une cellule du pancréas. »
  - EN : « Insulin is made of two chains. Yet it starts out as one. Here it is: proinsulin, inside a pancreas cell. »
- s2-2 :
  - FR : « Une enzyme, la PDI, aide ses cystéines à se lier deux à deux par leur soufre : un premier pont… puis un deuxième. »
  - EN : « An enzyme, PDI, helps its cysteines pair up through their sulfur: a first bridge… then a second. »
- En anglais, employer *bridge* partout, y compris dans l'incrustation : « Sulfur bridges ».

**14. Short noyau s3-1 : rendre l'accroche exacte et changer la première image**

Ouvrir sur le pore (environ 146–149 s), puis couper vers le gène.
- FR : « Le gène de l'insuline ne sort jamais du noyau. Alors comment ses instructions en sortent-elles ? »
- EN : « The insulin gene never leaves the nucleus. So how do its instructions get out? »

### Mineur

**15. b29 : supprimer le « la… la » confus pour l'oreille**
- FR : « Cette étiquette, le peptide signal, veut dire : direction le réticulum endoplasmique, la porte d'entrée des protéines à sécréter. Une particule vient la saisir : la SRP, pour particule de reconnaissance du signal. »
- EN : « That label, the signal peptide, says: ship me to the endoplasmic reticulum, the way in for proteins the cell will secrete. A particle grabs it: the SRP, short for signal recognition particle. »

**16. b36**
- FR : « Il déclenche la coupure du lien avec le dernier ARNt : la chaîne est libre, 110 acides aminés. Le ribosome se sépare en deux. »
- EN : « It triggers the cut between the chain and the last tRNA: the chain is free, 110 amino acids long. The ribosome splits in two. »

**17. b40 et b41 : les numéros restent à l'écran seulement**
- b40 :
  - FR : « Voici la future chaîne B, en orange, et la future chaîne A, en vert. Un premier pont disulfure, un pont de soufre, les relie ; c'est en général celui-ci qui se forme d'abord. Puis un deuxième. »
  - EN : « Here's the future B chain, in orange, and the future A chain, in green. A first disulfide bond, a sulfur bridge, links them; this one usually forms first. Then a second one. »
- b41 :
  - FR : « Le troisième, plus lent, relie deux points de la chaîne A. Cet ordre est le plus fréquent, pas obligatoire. »
  - EN : « The third, slower one links two spots within the A chain. That's the usual order, not a fixed rule. »

**18. b01 : une promesse chiffrée, qui renvoie à l'accroche**
- FR : « En moins de dix minutes, on va suivre toute cette fabrication, du gène jusqu'à ce stock. Point de départ : une cellule bêta du pancréas. »
- EN : « In under ten minutes, we'll follow the whole production line, from a gene to that stockpile. Our starting point: a beta cell in the pancreas. »

**19. Retouches de langue en anglais, plus b16 en français**
- b14 EN : « But how does it get out of the nucleus? … »
- b33 EN : « Each new amino acid pushes the chain further into the ER, into a space called the lumen. »
- b16 FR : « … c'est une copie du gène qui voyage. » (au lieu de « sa copie »)
- b30 FR : le texte affiché contient « le RE » mais la forme prononcée ne le dit pas. Aligner les deux.

**20. Short ribosome s1-1 et s1-2**
- s1-1 FR : « Cette machine lit des mots de trois lettres. C'est un ribosome, dans une de vos cellules. »
- s1-2 :
  - FR : « Chaque mot, un codon, appelle le bon ARN de transfert. Celui-ci ne colle pas : refusé. Celui-là, si. »
  - EN : « Each word, a codon, calls for the right transfer RNA. This one doesn't fit: rejected. That one does. »
  - « précis » et « one specific » sont inexacts : à cause du flottement (*wobble*), plusieurs ARNt peuvent lire un même codon.

---

## 3. Titres et miniatures retenus

**Longue FR** : « Comment votre corps fabrique l'insuline | Synthèse des protéines en 3D »
- « votre corps » apporte l'enjeu personnel.
- « synthèse des protéines » est la requête des lycéens (programme de SVT).
- Les mots-clés sont en tête, avant la troncature mobile.
- Garder « L'insuline que vous libérez a été fabriquée avant votre repas » comme titre de test, si le test A/B de titres est disponible.

**Longue EN** : « How Your Body Makes Insulin | Protein Synthesis in 3D »

**Miniature des longues : remplacer l'hexamère par le ribosome**
- Image : t ≈ 262 s (ou 241 s), sans étiquettes ni bandeau de séquence.
- Pourquoi : grandes masses vert d'eau et bleues sur le brin d'ARNm, chaîne dans le tunnel. C'est la seule image qui se lit comme une « machine » en 160 px de large. L'hexamère, lui, devient une tache orange.
- Texte : « L'USINE À INSULINE » / « YOUR INSULIN FACTORY », trois mots, blanc très gras, contour sombre, à gauche.
- En variante de test : la cellule entière à 2 s avec « DU GÈNE À L'INSULINE ».

**Shorts**
- Les titres comptent peu dans le flux, mais servent pour la recherche et la page de la chaîne.
- Ribosome :
  - Titres : « Cette machine en vous lit des mots de 3 lettres » / « This Machine in Your Cells Reads 3-Letter Words ».
  - Couverture : t = 241 s (liaison) plutôt que 228 s.
- Origami :
  - Titres : « L'insuline a 2 chaînes… mais naît en une seule » / « Insulin Has Two Chains… But Starts as One ».
  - Couverture : t = 418 s, qui est la plus forte des trois.
- Noyau :
  - Titres : « Ce gène ne sort jamais du noyau. Ses ordres, si. » / « This Gene Never Leaves the Nucleus. Its Message Does. »
  - Couverture : t = 148,5 s, le pore. Elle se lit bien.
- **À vérifier** : le texte prévu pour une couverture doit exister dans une image de la vidéo, au cas où le téléversement d'une couverture personnalisée ne serait pas disponible pour les Shorts. Je ne connais pas l'état actuel de cette fonction.

**Autres points de métadonnées**
- Ajouter un chapitre « 0:00 Introduction » pour la bande d'ouverture.
- Reformuler les chapitres en langage parlant : « Copier le gène », « Le brouillon retouché », « Sortir du noyau », « Les traducteurs (ARNt) », « Le ribosome se met en place », « Lire le code », « L'étiquette d'adresse », « Le mot stop », « Trois ponts de soufre », « Deux coupes : l'insuline ».
- Supprimer « Chapitres : sans objet (Short) ».
- Ajouter #SVT en français.

---

## 4. Coupes et resserrements

**Longue (FR comme EN), environ −35 s au total**, ce qui ramène la vidéo vers 8:50 :

| Segment | Ce qu'on retire | Gain |
|---|---|---|
| b02 | « C'est l'exocytose » | −1,5 s |
| b05 | « II » et « bulle de transcription » | −2,5 s |
| b11 | « Bilan : trois exons, deux introns retirés » (reste à l'écran) | −2,5 s |
| b12 | AAUAAA épelé | −3 s |
| b18 | « au bout de sa forme en L » et le deuxième « A, U, G » épelé ; corrige aussi le rapport ×1,35 | −2 s |
| b20 | « de 5′ vers 3′ » à l'oral (reste à l'écran) | −1,5 s |
| b34 | l'aparté sur l'autre voie d'entrée | −6 s |
| b40 et b41 | les numéros et le caveat allongé | −4,5 s |
| outro-2 | le récapitulatif | −10 s |
| b43 à b45 | aucune coupe dans la voix : accélérer l'image du Golgi (×1,4 à ×1,5) | — |

**Shorts**
- Ribosome : s1-7, −4 s.
- Origami : numéros, −3 s ; s2-7 raccourci, −3 s.
- Noyau : appel à l'action, −3 s. Dans s3-5, passer « Mesurée sur un autre ARN » à l'écran (« ≈ 180 ms, mesuré sur un autre ARNm »), −1,5 s.

---

## 5. Points scientifiques à risque

- « Votre ADN ne sort jamais du noyau » (titre et accroche du short noyau) : faux pour l'ADN mitochondrial. Voir la correction 14.
- « exactly that order » (b47) : voir la correction 4.
- « une forme de diabète » et « empêchent de se replier » (outro-3) : voir la correction 3.
- 465 nt annoncé juste après la queue poly(A) (b13) : voir la correction 2.
- « un ARN de transfert précis » (s1-2) : voir la correction 20.
- « Ensuite seulement » (b02) : voir la correction 9.

Je n'ai pas proposé, faute de certitude, le chiffre « environ 6 000 préproinsulines par seconde par cellule ». Il ferait un excellent moment « waouh » en b27, mais `SCIENCE.md` le cite de seconde main (PMID 30230185, qui renvoie à sa référence 8). Il faut le vérifier dans la source primaire avant de l'utiliser.

Selon `AGENTS.md`, la phrase de l'accroche n° 1 s'appuie sur un fait déjà sourcé dans `SCIENCE.md` (§1), donc elle ne demande pas d'ajout au dossier.

---

## 6. Ce que je n'ai pas pu juger

- **Le cadrage vertical des shorts.** La fenêtre est restée en 1440 × 813 ; le mode `format=tall` n'a donc pas pu prendre ses cadrages pour écran étroit.
- **La voix de synthèse réelle** : prosodie, et prononciation de « ARN T », « T R N As », « Sec61 », « PC1/3 », « mRNP ».
- **Le mouvement entre les instants figés.** Je n'ai pas lu en continu : la synchronisation a été vérifiée sur des images fixes, toutes les 3 à 6 s environ.
- **Les incrustations du montage** (accroche, titres de chapitres, sous-titres), le son et la musique, et le carton de fin.
- **Les étiquettes en anglais à l'écran** (page vue en français uniquement).
- **Les données de recherche YouTube** et la disponibilité du test A/B de titres.
- **L'obligation éventuelle de déclarer un contenu synthétique.** La voix est artificielle mais n'imite pas une personne réelle ; à vérifier dans les règles en vigueur.
