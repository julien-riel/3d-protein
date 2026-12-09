# AGENTS.md

Consignes pour tout agent qui travaille dans ce dépôt.

## Le projet

Page web éducative, en 3D animée, qui montre la synthèse de l'insuline humaine, du gène *INS* à l'hormone mature. Public : lycée avancé, avec un niveau « aller plus loin » au clic. Bilingue français/anglais.

À lire avant de coder :

- `docs/CONCEPTION.md` — objectif, chapitres, architecture, principes.
- `docs/PLAN.md` — jalons et critères de fin.
- `docs/SCIENCE.md` — vérité scientifique : séquences, étapes, échelles, glossaire, grille de revue.
- `docs/DIRECTION-ARTISTIQUE.md` — direction retenue et grille de revue esthétique (présent après le jalon A5).

## Commandes

```sh
npm install
npm run dev      # serveur local : http://localhost:5173
npm run build    # doit passer avant tout commit
```

Le serveur de développement tourne généralement déjà sur le port 5173. Ne le tue pas et n'en lance pas un second : vérifie d'abord avec `curl -sI http://localhost:5173`.

## Règles de code

- Three.js et modules ES, sans framework. Imports : `three` et `three/addons/...`.
- Avant d'utiliser un addon ou une API de Three.js, vérifie son existence et sa signature dans `node_modules/three/` (version installée : voir `package.json`). Ne te fie pas à ta mémoire.
- **Le temps commande tout** : un chapitre expose `enter()`, `update(t)` (`t` de 0 à 1) et `exit()`. L'état affiché est une fonction pure de `t`. Pas d'état accumulé d'une image à l'autre, pas de `Math.random()` dans `update` : utilise `src/core/rng.js`.
- **Aucun fait biologique en dur** : séquences, codons, régions et positions viennent de `src/data/`. Tout fait nouveau doit d'abord être ajouté, avec sa source, à `docs/SCIENCE.md`.
- **Aucun texte en dur** : tout texte affiché passe par `t('clé')` et doit exister dans `src/i18n/fr.js` et `src/i18n/en.js`. Les termes viennent du glossaire de `docs/SCIENCE.md`.
- **Aucune couleur ni matériau dans les chapitres** : demande-les à `src/style/` par rôle.
- Objets répétés (nucléotides, acides aminés, décor) : `InstancedMesh`.
- Libère les ressources dans `exit()` (géométries, matériaux, textures).
- Commentaires brefs, en français. Identifiants de code en anglais.

## Rigueur scientifique

- En cas de doute entre un rendu plus beau et un rendu exact, l'exactitude l'emporte ; si une simplification est nécessaire, elle est ajoutée au panneau « simplifications assumées ».
- Erreurs à ne jamais introduire : ADN qui quitte le noyau, T dans un ARN, brin matrice et brin codant confondus, sens 5'→3' faux, ARNt sur le codon stop, insuline sans passage par le réticulum endoplasmique.

## Vérification avant de déclarer un travail terminé

1. `npm run build` passe.
2. La page se charge sans erreur ni avertissement nouveau dans la console du navigateur.
3. Le chapitre modifié se lit en avant, puis en glissant la barre de temps en arrière, avec le même résultat.
4. Les deux langues sont complètes.
5. Dis clairement ce que tu as vérifié visuellement et ce que tu n'as pas pu vérifier.

## Revues

Chaque jalon passe deux revues indépendantes par des sous-agents Opus 5.5 :

- **esthétique** : à partir de captures d'écran, selon la grille de `docs/DIRECTION-ARTISTIQUE.md` ;
- **scientifique** : à partir du code, des textes et des captures, selon la grille de `docs/SCIENCE.md`, en vérifiant contre des sources.

Un réviseur ne modifie pas le code. Il rend une note par critère, puis des constats classés (bloquant, important, mineur), chacun avec le fichier ou la capture concernés et une correction proposée. Le brief d'un réviseur contient le matériel et la grille, jamais l'avis de l'auteur.

## Git

- Un commit par jalon, message en français, préfixé par le numéro du jalon (`B2 : ligne de temps`).
- Ne commite pas `node_modules/` ni `dist/`.
- Seul l'agent principal commite ; les sous-agents laissent leurs changements dans l'arbre de travail.
