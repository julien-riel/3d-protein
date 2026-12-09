# Plan de réalisation

Chaque jalon se termine par : build vert, vérification dans Chrome, revue esthétique et revue scientifique (sous-agents Opus 5.5), corrections, commit. Voir `CONCEPTION.md` §5.

## Phase A — Cadrage

| Jalon | Contenu | Terminé quand |
|---|---|---|
| A1 | Dépôt git, Vite + Three.js, serveur local | http://localhost:5173 répond |
| A2 | Galerie de 8 propositions artistiques (`art-directions/`) | Les 8 vues s'affichent et s'animent |
| A3 | Dossier scientifique (`docs/SCIENCE.md`) | Séquences et faits sourcés ; contre-relecture faite |
| A4 | Conception, plan, `AGENTS.md` | Documents commités |
| A5 | **Choix de la direction artistique** par le commanditaire | `docs/DIRECTION-ARTISTIQUE.md` écrit, avec la grille de revue esthétique |

## Phase B — Socle

| Jalon | Contenu | Terminé quand |
|---|---|---|
| B1 | Moteur : renderer, boucle, post-traitement de la direction retenue, redimensionnement | Une scène de test tourne à 60 i/s |
| B2 | Ligne de temps : chapitres, lecture/pause, vitesse, glissement dans les deux sens | Glisser la barre rejoue exactement le même état |
| B3 | i18n FR/EN, bascule de langue, panneau d'information, survol et clic | Aucun texte en dur ; les deux langues complètes |
| B4 | Données : `insulin.js` généré depuis `SCIENCE.md`, `genetic-code.js`, test de cohérence | La traduction du CDS par le code redonne les 110 acides aminés |
| B5 | Bibliothèque de molécules : ADN, ARN, nucléotides, acides aminés, membrane | Une page « planche de molécules » les montre toutes |

## Phase C — Chapitres

Un jalon par bloc ; chacun est jouable seul dès qu'il est commité.

| Jalon | Chapitres | Points de vigilance scientifique |
|---|---|---|
| C1 | 0 Cellule β, 1 Transcription | Brin matrice lu 3'→5', ARN synthétisé 5'→3', U à la place de T |
| C2 | 2 Maturation, 3 Export | Deux introns, coiffe, poly-A ; l'ADN ne sort pas du noyau |
| C3 | 4 Charge des ARNt, 5 Initiation | Spécificité des synthétases ; balayage jusqu'à AUG ; ARNt initiateur au site P |
| C4 | 6 Élongation | Sites A/P/E ; essais et rejets d'ARNt ; liaison formée par l'ARN ribosomique |
| C5 | 7 Adressage au RE, 8 Terminaison | Peptide signal, SRP, translocon ; facteur de terminaison (pas un ARNt) |
| C6 | 9 Repliement, 10 Maturation finale | Trois ponts disulfure aux bonnes positions ; clivage du peptide C ; structure PDB |

## Phase D — Finition

| Jalon | Contenu |
|---|---|
| D1 | Bandeau de séquence synchronisé, table du code génétique interactive |
| D2 | Mode « ta séquence » |
| D3 | Panneau « simplifications assumées », glossaire bilingue |
| D4 | Accessibilité, mode mouvement réduit, repli sans WebGL, performance |
| D5 | Revue finale complète (esthétique et scientifique) sur l'ensemble du parcours |

## Risques

| Risque | Parade |
|---|---|
| Post-traitement trop coûteux (profondeur de champ) | Qualité adaptative ; budget mesuré dès B1 |
| Glissement arrière de la barre de temps incohérent | État fonction pure du temps, imposé dès B2 et testé |
| Erreur dans la séquence | Table unique issue de `SCIENCE.md`, test automatique en B4 |
| Dérive entre textes français et anglais | Test qui compare les clés des deux dictionnaires |
| Scène illisible à cause de l'encombrement | Revue esthétique à chaque jalon, critère « lisibilité pédagogique » |
