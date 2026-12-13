# De l'ADN à l'insuline

Visite 3D animée de la synthèse de l'insuline humaine, du gène *INS* à l'hormone stockée : transcription, maturation de l'ARN, export, traduction, adressage au réticulum endoplasmique, repliement, maturation finale. Bilingue français/anglais.

**Version en ligne : https://julien-riel.github.io/3d-protein/**

*An animated 3D tour of how human insulin is made, from the INS gene to the stored hormone. French and English.*

## Lancer en local

```sh
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Documentation

- `docs/CONCEPTION.md` : objectif, chapitres, architecture.
- `docs/SCIENCE.md` : faits, séquences, sources et simplifications assumées.
- `docs/DIRECTION-ARTISTIQUE.md` : direction visuelle et grille de revue.
- `docs/PLAN.md` : jalons, revues et points restés ouverts.
- `tools/video/README.md` : chaîne de rendu des vidéos.

## Comment c'est fait

Le code (Three.js, sans framework), les textes et les revues scientifiques et esthétiques ont été réalisés avec Claude (Anthropic), par des agents constructeurs et réviseurs. Contenu éducatif : ce n'est pas un avis médical. Les sources sont listées dans `docs/SCIENCE.md`.
