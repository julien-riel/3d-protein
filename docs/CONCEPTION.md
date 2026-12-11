# Conception — De l'ADN à l'insuline

## 1. Objectif

Une page web interactive, en 3D animée, qui montre comment une cellule β du pancréas fabrique l'insuline humaine : du gène *INS* jusqu'à l'hormone mature prête à être sécrétée.

- **Public** : lycée avancé. Chaque objet offre un niveau « essentiel » (une phrase) et un niveau « aller plus loin » au clic (niveau licence).
- **Langues** : français et anglais, à parité.
- **Protéine vedette** : insuline humaine (gène *INS*, préproinsuline de 110 acides aminés).
- **Vérité scientifique** : `docs/SCIENCE.md` fait foi. Le code ne contient aucun fait biologique qui n'y figure pas.
- **Direction artistique** : 3D colorée, esprit microscopie, profondeur de champ. La direction précise est choisie parmi les propositions de `art-directions/` puis consignée dans `docs/DIRECTION-ARTISTIQUE.md`.

## 2. Récit : les chapitres

L'insuline est une protéine sécrétée. Son parcours dépasse donc le schéma scolaire « ADN → ARN → protéine » et passe par le réticulum endoplasmique, le Golgi et les granules de sécrétion. C'est ce qui rend l'exemple intéressant.

| N° | Chapitre | Lieu | Ce que l'on voit |
|---|---|---|---|
| 0 | La cellule β | Vue d'ensemble | Le glucose fait d'abord libérer l'insuline déjà stockée dans les granules ; la cellule doit ensuite reconstituer ses stocks. Plongée vers le noyau |
| 1 | Transcription | Noyau | L'ARN polymérase II ouvre l'ADN et copie le brin matrice en pré-ARNm |
| 2 | Maturation | Noyau | Coiffe 5', épissage des deux introns (le second coupe le codon 63, dans le peptide C), queue poly-A |
| 3 | Export | Pore nucléaire | L'ARNm mature traverse le pore vers le cytoplasme |
| 4 | Charge des ARNt | Cytoplasme | Une aminoacyl-ARNt synthétase accroche le bon acide aminé à son ARNt |
| 5 | Initiation | Cytoplasme | La petite sous-unité balaie l'ARNm, trouve AUG, la grande sous-unité s'assemble |
| 6 | Élongation | Cytoplasme | Cycles d'élongation dans le cytosol jusqu'à la sortie du peptide signal (≈ 54–64 codons, valeur déduite, `SCIENCE.md` §3 étape 6) ; sites A, P, E ; les ARNt entrent, la liaison peptidique se forme, le ribosome avance |
| 7 | Adressage au RE | Membrane du RE | Le peptide signal (24 acides aminés) sort, la SRP le reconnaît, le ribosome s'arrime au translocon Sec61 ; l'élongation se poursuit sur le RE jusqu'au codon 110 (109 cycles au total depuis le chapitre 6) ; la chaîne entre dans le RE à mesure qu'elle s'allonge |
| 8 | Terminaison | Face cytosolique du RE, puis lumière du RE | Codon stop UAG, facteur de terminaison eRF1 (une protéine, pas un ARNt), fin de la synthèse ; une fois la chaîne passée côté lumière, la signal peptidase coupe le peptide signal : il reste la proinsuline (86 acides aminés) |
| 9 | Repliement | Lumière du RE | La proinsuline se replie ; trois ponts disulfure se forment (B7–A7, B19–A20, A6–A11) avec l'aide de la PDI. Repliement stylisé : aucune structure expérimentale de la proinsuline native n'a été déterminée (2KQP est un analogue) |
| 10 | Maturation finale | Golgi, granules | PC1/3 coupe aux deux jonctions et la carboxypeptidase E retire les résidus basiques après chaque coupure : le peptide C est détaché ; insuline mature (structure PDB réelle), hexamère avec zinc, stockage, exocytose |

Points où `docs/SCIENCE.md` corrige la vision scolaire, et que le récit doit respecter :

- **Le glucose ne déclenche pas « gène → insuline → sécrétion » en direct.** À court terme, il fait sécréter des granules fabriqués bien avant et accélère la traduction d'ARNm déjà présents. Le récit est donc « libération des stocks, puis reconstitution ».
- **Le gène *INS* est sur le brin moins du chromosome 11.** L'orientation affichée est choisie pour que la transcription se lise de gauche à droite, et le brin matrice est étiqueté sans ambiguïté.
- **L'adressage par la SRP n'est pas la seule voie.** Une partie des préproinsulines entre dans le RE après la traduction. On ne montre que la voie SRP ; l'autre figure au panneau « simplifications assumées » et dans « aller plus loin ».
- **PC2 est contestée chez l'humain.** On montre PC1/3 aux deux jonctions (B/C d'abord, puis C/A), la carboxypeptidase E retirant les deux résidus basiques après chaque coupure ; PC2, modèle établi chez la souris, va dans « aller plus loin ».
- **Le peptide signal est coupé tard, côté lumière du RE, par la signal peptidase** (jamais par le ribosome, jamais pendant les premiers codons). Le moment exact n'a pas été mesuré pour la préproinsuline : c'est une déduction, signalée au panneau des simplifications.
- **Trois numérotations coexistent** (préproinsuline 1–110, proinsuline 1–86, chaînes B1–B30 et A1–A21). Les données stockent les trois ; un affichage n'en utilise qu'une à la fois.
- **Structures** : insuline humaine 1MSO, assemblage 1 (hexamère T6, 12 chaînes, 2 zinc, CC0). 1ZNJ est un hexamère R6 obtenu avec du phénol et 4INS est de l'insuline de porc : ni l'un ni l'autre ne doit être utilisé.

## 3. Expérience

- **Lecture guidée** : lecture/pause, vitesse (0,5× à 2×), chapitre précédent/suivant, barre de temps que l'on peut faire glisser dans les deux sens.
- **Caméra** : guidée par défaut ; l'utilisateur peut tourner et zoomer à tout moment, puis « reprendre la visite ».
- **Survol et clic** : chaque molécule a un nom, un rôle en une phrase et un volet « aller plus loin ».
- **Bandeau de séquence** : pendant la transcription et la traduction, un bandeau 2D montre la séquence réelle de l'insuline, le codon en cours et l'acide aminé ajouté, synchronisé avec la 3D.
- **Table du code génétique** : affichable, le codon courant y est mis en évidence.
- **Mode « ta séquence »** (dernier jalon) : l'utilisateur saisit de l'ADN et le voit transcrit puis traduit.
- **Simplifications assumées** : un panneau liste ce que l'animation triche (échelles, vitesses, molécules omises).
- **Langue** : bascule FR/EN visible en permanence, mémorisée, initialisée selon le navigateur, surchargée par `?lang=fr|en`.

## 4. Architecture technique

Vite + Three.js, modules ES, sans framework.

```
index.html
src/
  main.js              point d'entrée : assemble moteur, chapitres, interface
  core/
    engine.js          renderer, boucle, redimensionnement, post-traitement
    timeline.js        horloge maîtresse, chapitres, lecture/pause/vitesse/glissement
    camera-rig.js      trajectoires guidées + contrôle libre
    picking.js         survol et clic sur les molécules
    rng.js             bruit et aléatoire déterministes (graine fixe)
  style/               matériaux, palette, éclairage, post-traitement de la direction retenue
  molecules/           constructeurs procéduraux : ADN, ARN, polymérase, ribosome, ARNt, etc.
  chapters/            un module par chapitre
  data/
    insulin.js         séquences et régions, générées depuis docs/SCIENCE.md
    genetic-code.js    table du code génétique
  i18n/
    fr/  en/           tous les textes affichés (ui.js, chapters.js, data.js)
    index.js           t(clé), changement de langue
  ui/                  barre de temps, panneau d'information, bandeau de séquence, bascule de langue
docs/                  conception, plan, science, direction artistique, revues
art-directions/        galerie des propositions artistiques (hors site final)
```

### Principes

1. **Le temps commande tout.** Chaque chapitre expose `enter()`, `update(t)` avec `t` entre 0 et 1, et `exit()`. L'état de la scène est une fonction pure de `t` : pas d'état accumulé image après image. C'est ce qui permet de faire glisser la barre de temps dans les deux sens. L'agitation brownienne vient d'un bruit déterministe fonction du temps.
2. **La science vient des données.** Les codons, les acides aminés, les régions (peptide signal, chaîne B, peptide C, chaîne A) et les ponts disulfure sont lus dans `src/data/insulin.js`. Aucun codon n'est écrit en dur dans un chapitre.
3. **Aucun texte en dur.** Tout texte affiché passe par `t('clé')` et existe en français et en anglais.
4. **Le style est isolé.** Les chapitres demandent des matériaux par rôle (`style.material('mrna')`), ils ne créent pas leurs couleurs. Changer de direction artistique ne touche pas aux chapitres.
5. **Géométrie procédurale et instanciée.** `InstancedMesh` pour les nucléotides, les acides aminés et le décor. Aucun modèle externe, sauf la structure finale de l'insuline (coordonnées PDB réduites, embarquées).

### Performance et accessibilité

- Cible : 60 images par seconde sur un portable récent ; rapport de pixels plafonné à 2 ; qualité du post-traitement réduite automatiquement si le débit chute.
- `prefers-reduced-motion` : pas de lecture automatique, dérive de caméra coupée.
- Toute l'interface est utilisable au clavier (espace, flèches, tabulation) ; contrastes AA ; le contenu de chaque chapitre est lisible en texte sans la 3D.

## 5. Processus de qualité

À chaque jalon :

1. `npm run build` passe ; la page s'ouvre sans erreur dans la console de Chrome.
2. Captures d'écran prises dans Chrome aux moments clés du jalon.
3. **Revue esthétique** par des sous-agents Opus 5.5, selon la grille de `docs/DIRECTION-ARTISTIQUE.md`, à partir des captures.
4. **Revue de rigueur scientifique** par d'autres sous-agents Opus 5.5, selon la grille de `docs/SCIENCE.md`, à partir du code, des textes et des captures.
5. Les réviseurs reçoivent le matériel et la grille, pas l'avis de l'auteur. Les corrections bloquantes sont appliquées avant le commit du jalon ; les autres sont notées dans `docs/REVUES.md`.
6. Un commit git par jalon ; le serveur local reste disponible sur http://localhost:5173.
