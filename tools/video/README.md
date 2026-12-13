# Chaîne de rendu vidéo

Rendu déterministe de la visite en vidéo (YouTube 16:9 et shorts 9:16) : la page tourne en **mode capture**, un Chrome sans interface (GPU Metal) la pilote image par image, ffmpeg encode.

Prérequis : serveur de développement lancé (`npm run dev`, http://localhost:5173 ; vérifier avec `curl -sI http://localhost:5173`), Google Chrome installé, `/opt/homebrew/bin/ffmpeg`. Dépendance : `playwright-core` (devDependency, utilise le Chrome du système).

## Mode capture

`http://localhost:5173/?capture=1&format=wide|tall&lang=fr|en`

- Interface de visite masquée ; restent la scène, les étiquettes 3D, le bandeau de séquence, la barre d'échelle et la mention de temps, dans les zones sûres (marges de 5 % ; en 9:16, rien dans les 15 % du haut ni les 25 % du bas). Sujet centré dans le cadre, au-dessus de la bande des sous-titres.
- Qualité maximale fixe, mouvement non réduit, pas de boucle d'animation. `localStorage` n'est pas modifié.
- `window.__capture` : `ready`, `frame(tPiste, { video })`, `setOverlays(liste)`, `info()`, `hash(t)`, `overlayOnly(bool)` (voir `src/ui/capture.js`).
- Taille de la page : 1280 × 720 × 1,5 (→ 1920 × 1080) ; 540 × 960 × 2 (→ 1080 × 1920).

## Commandes

```sh
# 1. vidéo muette depuis un montage
node tools/video/render.mjs montage.json --out video/out/fr.mp4 [--jobs 3] [--only id1,id2] [--force] [--png]
# 2. vidéo finale : narration, musique, sous-titres, son à −14 LUFS
node tools/video/compose.mjs --video video/out/fr.mp4 --narration narration.json --out video/out/fr-final.mp4 \
     [--burn --format wide --lang fr] [--music musique.mp3 --music-db -16]
# contrôle du déterminisme (même instant => même image, DOM compris)
node tools/video/check.mjs --format tall --lang en
```

## Montage (`render.mjs`)

```json
{ "format": "wide", "lang": "fr", "fps": 30, "repo": "github.com/…",
  "segments": [ { "id": "transcription", "from": 52, "to": 60, "duration": 6, "ease": "linear", "hold": 0 } ],
  "overlays":  [ { "type": "chapter", "chapter": "transcription", "start": 2.2, "end": 5.6 } ] }
```

- Segment : parcourt la piste de `from` à `to` (secondes de la piste, 0 à 518) en `duration` secondes de vidéo, puis reste figé `hold` secondes. `ease` : `linear`, `ease-in`, `ease-out`, `ease-in-out`, `hold-end` (arrivée en douceur, à combiner avec `hold`). `from > to` lit la piste à l'envers. Début et fin des chapitres et des étapes : `__capture.info()` ou `check.mjs`.
- Incrustations (temps de la **vidéo**, `fadeIn`/`fadeOut` 0,4 s par défaut) : `hook` (accroche ; `key`/`text`, `subKey`/`sub`, titre du site par défaut), `chapter` (tiers inférieur ; `chapter` = identifiant), `keyword` (`key` de préférence, ex. `data.glossary.codon.term`, ou `text` ; `x`, `y` en parts de l'image), `subtitle` (`text`), `end` (« Fait avec Claude », `repo`, `url` facultatif). Textes fixes : `src/i18n/*/video.js`.
- Reprise : un fichier par segment dans `video/out/segments/<montage>-<format>-<langue>/`, refait seulement si le segment, ses incrustations, sa position dans la vidéo ou le code de la page (`src/`, `index.html`) ont changé ; puis assemblage sans réencodage. `--only id` refait ces segments, `--force` tout.
- Images : JPEG qualité 100 par défaut, `--png` sans perte (≈ 2 fois plus lent). Encodage libx264 CRF 16 (`--crf`), yuv420p, BT.709.

## Narration (`compose.mjs`)

```json
{ "items": [ { "file": "voix/01.wav", "start": 2.5, "text": "Dans le noyau, …" },
             { "start": 13.5, "end": 16.2, "text": "Sans fichier audio : sous-titre seul." } ] }
```

Chemins relatifs au fichier JSON ; `end` = début + durée du fichier si absent ; `start` en secondes de vidéo. Sorties : vidéo finale (AAC 48 kHz 192 kb/s, `+faststart`) et `.srt` à côté (blocs de 2 lignes de 42 caractères, 32 en 9:16). `--burn` incruste les sous-titres : un PNG transparent par bloc rendu par la page (mêmes polices et couleurs), posé par ffmpeg (la vidéo est alors réencodée). Musique : en boucle, à `--music-db` dB, comprimée sous la voix.

## Démonstration

```sh
mkdir -p video/out/demo && cd video/out/demo
ffmpeg -f lavfi -i "sine=frequency=660:duration=0.25" -af apad=pad_dur=3.6 -ar 48000 bip-1.wav
ffmpeg -f lavfi -i "sine=frequency=880:duration=0.25" -af apad=pad_dur=4.8 -ar 48000 bip-2.wav
cd ../../..
node tools/video/render.mjs tools/video/demo/demo-wide.json --out video/out/demo-wide-muette.mp4
node tools/video/compose.mjs --video video/out/demo-wide-muette.mp4 --narration tools/video/demo/narration-demo-wide.json \
     --burn --format wide --lang fr --out video/out/demo-wide.mp4
# idem avec demo-tall.json, narration-demo-tall.json, --format tall
```

## Débit mesuré (Apple M5)

≈ 6 images/s avec une page, 10 à 14 images/s avec 3 ou 4 pages (`--jobs`) : 20 à 45 min pour 9 min de vidéo à 30 i/s. Le grain du film change à chaque image : à CRF 16, compter ≈ 60 à 90 Mb/s (≈ 4 à 6 Go pour 9 min) ; `--crf 20` pour un fichier plus léger.
