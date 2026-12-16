# Chaîne de rendu vidéo

Rendu déterministe de la visite en vidéo (YouTube 16:9 et shorts 9:16). La page tourne en **mode capture**, un Chrome sans interface (GPU Metal) la pilote image par image, et ffmpeg encode. Voix de synthèse locale par ecurie.

Prérequis :

- serveur de développement lancé (`npm run dev`, http://localhost:5173 ; vérifier avec `curl -sI http://localhost:5173`) ;
- Google Chrome installé ;
- `/opt/homebrew/bin/ffmpeg` ;
- pour la voix, ecurie dans `~/src/ecurie` (`ECURIE_DIR` sinon), utilisé en lecture seule.

Dépendance : `playwright-core` (devDependency, qui utilise le Chrome du système).

## Chaîne complète

```sh
# 1. voix, phrase par phrase, en série (cache : une phrase inchangée n'est jamais refaite)
node tools/video/tts.mjs --lang fr                      # vidéo longue (video/narration.fr.json)
node tools/video/tts.mjs --lang en --short short-ribosome
# 2. plan : montage, narration horodatée, chapitres YouTube, rapport
node tools/video/plan.mjs --lang fr                     # → video/out/plan/long-fr.*
node tools/video/plan.mjs --lang en --short short-ribosome   # 9:16, sous-titres incrustés
# 3. vidéo muette, puis vidéo finale (son à −14 LUFS, .srt à côté)
node tools/video/render.mjs video/out/plan/long-fr.json --out video/out/long-fr-muette.mp4
node tools/video/compose.mjs --video video/out/long-fr-muette.mp4 --narration video/out/plan/long-fr.narration.json \
     --out video/out/long-fr.mp4 [--bed]
# miniatures et couvertures
node tools/video/thumb.mjs --t 262 --text "L'USINE À INSULINE" --lang fr [--format tall] [--variant b]
# contrôle du déterminisme (même instant => même image, DOM compris)
node tools/video/check.mjs --format tall --lang en
```

## Production (`production.mjs`, `describe.mjs`, `qc.mjs`)

```sh
node tools/video/production.mjs [--only insuline-fr,short-ribosome-en] [--skip-render] [--plan-only] [--no-repo] [--res 2160]
                                [--final video/out/autre-dossier] [--until 66]
node tools/video/qc.mjs [--only noms]
```

- **Les huit vidéos.** `production.mjs` fait, pour chacune, plan → rendu → assemblage dans `video/out/final/` :
  - longues : `insuline-fr`, `insuline-en` ;
  - shorts : `short-ribosome-*`, `short-origami-*`, `short-noyau-*`.
- **Cadrages de production.** Ils sont inscrits dans le script, sans toucher au scénario :
  - hook-1 : ×1,2 sur le zinc, sujet remonté ;
  - longues : paires de bases calées sur la voix (`kf`, une liste par langue), lente poussée dans le réticulum (b38, b39) ;
  - shorts : plages de piste recadrées (`from`, `to`) pour que l'action commence dans la première seconde, dérive de caméra dans les plans lents, cadrage sur les deux chaînes pendant les coupes, mots-clés déplacés hors du sujet (`kw`, `kwy`).
- **Rythme des shorts.** `--pause-segment 0.45`, `--pause-chapter 0.5`, `--lead 0.1`, `--tail 0.3`.
- **Rythme des longues.** Voix dès 0,15 s (`--lead 0.15`), demi-seconde après une question (`--pause-question 0.5`).
- **Ouverture des longues (v2).** Le ribosome en gros plan dès la première image (hook-1), la chaîne qui sort du tunnel puis le premier pont (hook-2, plans calés par langue), la plongée vers le noyau (hook-3), la chromatine et la double hélice (hook-4), puis le carton de titre.
- **Aperçu et dossier de livraison.** `--until 66` : seulement les segments qui commencent avant 66 s, sans carton de fin ni description, sous d'autres noms (`<nom>-66s`) ; `--final dossier` : livraison ailleurs que dans `video/out/final*` (les masters publiés n'y sont pas touchés).
- **Livraison.**
  - Longues : CRF 19, plafond 22 Mb/s, moins de 2 Go.
  - Shorts : CRF 20, plafond 11 Mb/s, moins de 100 Mo et moins de 60 s.
  - Rendu intermédiaire en CRF 16.
  - `.srt` pour toutes, `.chapters.txt` pour les longues, et `insuline-fr-bed.mp4`, `insuline-en-bed.mp4` (avec nappe) : le choix voix seule ou nappe revient à l'auteur.
  - À la fin, `describe.mjs` écrit `video/out/final/<nom>.description.txt` à partir de `video/youtube.md`, avec les chapitres réels, et `<nom>.pinned.txt` pour le commentaire épinglé (« ### Commentaire épinglé » / « ### Pinned comment »). Il vérifie les plafonds de YouTube : 5 000 caractères pour la description, 10 000 pour le commentaire. `{{DEPOT}}` et `{{SITE}}` y sont remplacés par les adresses publiques (`--depot`, `--site`) ; `{{VIDEO_LONGUE}}` reste à remplir (`--video-longue` une fois la longue en ligne).
- **Carton de fin.** 13 s sur les longues, en colonne à gauche : le reste du cadre est libre pour les éléments de fin de YouTube. Une nappe très discrète (`compose.mjs --tail-bed 13`) évite le silence numérique. Il contient « Fait avec Claude », l'adresse de la version interactive (`--site`, par défaut https://julien-riel.github.io/3d-protein/ ; `--no-site` : simple invitation, sans adresse) et celle du dépôt (`--repo` ; `--no-repo` la masque).
- **`qc.mjs`** produit `video/out/final/qc.md` et des planches-contact `video/out/final/qc/<nom>-NN.jpg` (une image toutes les 20 s des longues, toutes les 5 s des shorts). Il contrôle :
  - format : taille, 30 i/s, AAC 48 kHz ;
  - durée et poids ;
  - niveau (−14 LUFS ± 0,5) et crête vraie (≤ −1 dBTP) ;
  - synchronisation : début de chaque phrase mesuré dans la piste son, comparé à son bloc `.srt`, ± 100 ms ;
  - images noires, et images figées de plus de 2 s hors gels et cartons voulus.

## Voix (`tts.mjs`)

- **Unité de synthèse : la phrase.** Ce sont les `parts` du segment s'il en donne, sinon les phrases de `say`, à défaut de `text`, avec 400 caractères au plus par appel. Des points de suspension suivis d'une minuscule ne coupent pas la phrase. Les jobs ecurie passent un par un ; un verrou (`video/out/voice/.tts.lock`) empêche deux `tts.mjs` simultanés.
  - FR : `voxtral-4b-tts@6bit-mlx`, voix `fr_female`, ≈ 5 à 7 s par phrase.
  - EN : `kokoro-82m@bf16`, voix `af_heart`, ≈ 3 s.
  - Options : `--voice`, `--variant`, `--speed`.
- **Cache par empreinte** (texte prononcé, modèle, voix, vitesse) : `video/out/voice/<lang>/phrases/<empreinte>.wav`, avec un `.json` qui garde la graine, la transcription et les écarts.
- **Silence retiré** en tête et en queue (fenêtres de 10 ms, −50 dBFS, 60 ms gardées). Aucune normalisation par phrase : un seul gain, au mixage.
- **Contrôle de justesse.** Chaque nouvelle phrase est retranscrite par `moss-transcribe@bf16` (speech-to-text d'ecurie) et comparée mot à mot, après normalisation : casse, ponctuation, nombres en lettres, sigles épelés recollés.
  - Une prise est refaite avec la graine suivante (`--tries 3`, 5 en production), et la meilleure est gardée, tant qu'elle trahit une amorce parasite (mots ajoutés en tête ou en queue, ou plus de 0,8 s de son non transcrit ; c'est le défaut connu de voxtral) ou un mot ajouté, manquant ou faux.
  - Ne comptent pas comme écarts : les homophones que la transcription ne peut pas départager (-er/-é, est/et, ils/il, pluriels muets) ; les confusions manifestes du transcripteur sur « l'ARN », signalées à part.
  - Relancer avec un `--tries` plus grand reprend les phrases encore douteuses là où elles en étaient.
  - Kokoro étant déterministe, une prise identique arrête les essais.
  - Une amorce qui subsiste est coupée à 0,15 s de la parole transcrite.
- **Échec d'ecurie :** un nouvel essai, puis arrêt avec le message d'ecurie.
- **Sorties :**
  - `video/out/voice/<lang>/<id>.wav` : le segment, pour l'écoute ;
  - `index.json` : durées mesurées par ffprobe, texte, empreintes, phrases ;
  - `check.md` : WER, écarts, nombres et sigles à vérifier, puis la liste des phrases à écouter, avec leur fichier.

  Un écart peut venir de la transcription autant que de la voix : écoutez avant de corriger `say`.
- **Options :** `--only b05,b06`, `--limit 3`, `--force`, `--no-check`.

## Plan (`plan.mjs`)

Le plan lit les segments du scénariste : `{id, chapter, from, to, text, say?, onScreen?, chapterTitle?, parts?, shot?, pause?, gaps?, …}`. Pour un short, il prend `shorts.json` avec `--short id`, puis les segments et le `hook` de la langue. Les champs facultatifs peuvent manquer. Il lit aussi l'index de voix, et refuse une voix périmée.

- **Créneau d'un segment.** Il vaut la voix (phrases séparées de `--pause-sentence 0.25` s, ou `--pause-question` s après une phrase qui finit par « ? ») plus une pause : `--pause-segment 0.6` s, ou `--pause-chapter 1.2` s au changement de chapitre. Le premier segment commence après `--lead 0.4` s. Après la dernière phrase de l'ouverture, la pause vaut `--hook-pause 0.3` s.
- **Rythme voulu par le scénario.** `pause` (s) remplace la pause après le segment ; `gaps` (`[s, …]`) donne le blanc après chaque phrase. Sert à varier les respirations (ouverture : réplique enchaînée, temps après une question).
- **Aperçu.** `--until s` : seulement les segments qui commencent avant `s` secondes de vidéo, sans carton de fin.
- **Vitesse de la piste** = plage / créneau, avec des bornes :
  - au-delà de `--slow 1.7` × la plage, la piste est parcourue à 1/1,7, puis l'image gèle en fin de segment ;
  - au-delà de `--max-speed 1.8`, la vitesse est plafonnée, et le créneau s'allonge d'une respiration sans voix ;
  - en dessous de `--fast 0.6` × la plage, le segment est signalé « accéléré ».
- **Raccords.** Quand la piste continue, la vitesse de raccord est la moyenne des deux vitesses de croisière, atteinte par des rampes de `--ramp 0.3` s : pas de saut. Elle vaut 0 après un gel ou vers un plan fixe. Une coupe garde la vitesse propre de chaque segment.
- **`shot`**, dans le segment ou par `--shot "hook-1:zoom=2/1.2,focus=zinc;b05:hold=44.5"` :
  - `hold: t` donne un plan fixe sur l'instant t de la piste ;
  - `zoom` est un facteur de focale, ou `[début, fin]` pour un resserrement qui se relâche. C'est utile quand la caméra du chapitre pousse déjà : l'hexamère d'ouverture n'occupe que ≈ 15 % du cadre à 496,5 s ;
  - `focus` est un rôle (ex. `zinc`) amené au centre de la zone libre ;
  - `focus=chainA+chainB` vise le milieu de plusieurs rôles ; `focus=x/y/z` vise un point de la scène ;
  - `dx` et `dy` décalent le cadre (parts de l'image ; `dy` positif remonte le sujet) ; `a/b` les fait glisser pendant le segment, en douceur, ou à vitesse constante dès la première image avec `lin=1` ; une dérive se poursuit d'un morceau à l'autre d'un même segment coupé par `kf` ;
  - `rot=a/b` tourne la caméra autour du sujet (degrés, axe vertical ; pivot : le `focus`, sinon le point visé par le chapitre). Sert à animer un plan presque fixe ou à démasquer une étiquette ;
  - `from` et `to` remplacent la plage de piste du segment ;
  - `fz=t,fzd=d` gèle l'image `d` s à l'instant `t` de la piste, au milieu du segment ;
  - `kf=p@v+p@v…` : images clés. La piste passe à l'instant `p` à `v` s du début du segment. Le segment est coupé en morceaux (`b06`, `b06~2`, …), avec des vitesses de raccord moyennées. Sert à faire coïncider une image et un mot ;
  - mot-clé : `kws=n` l'attache à la phrase n, `kwd=s` le retarde, `kw=low` le pose au-dessus des sous-titres, `kw=off` le retire, `kwy=0.5` fixe sa hauteur (part de l'image) ;
  - `seq=a-b@d+c-e@d+f-g` : plusieurs plans sous une même voix, coupés franc, chacun à vitesse constante ; `@d` fixe la durée (s), le dernier morceau sans durée prend le reste ; `*z` donne au morceau son propre zoom (`509.5-513.5*1.35/1`) et `!dy` son propre décalage vertical (`416-417@0.7*0.7!-0.1`) ;
  - effets du mode capture, sans effet sur le site : `notime=1` masque la mention de temps (« Accéléré… », « Temps stylisé… ») ; `iso=chainBOther[@0.85]` estompe les rôles donnés (et les ignore pour `focus`) ; `hl=cys` met en évidence les six cystéines (plus grosses, teintées), à partir de la phrase `hls=n` plus `hld=s` ;
  - `tags=clé@x/y+…` : petits repères fixes (`video.<clé>`, centre en part de l'image) pendant tout le segment, ou `d` s avec `clé@x/y/d`, par exemple `tags=cytoplasmSide@0.2/0.13+nucleusSide@0.2/0.34` ; un même repère au même endroit sur deux segments qui se suivent reste affiché sans clignoter ;
  - `nolabels=1` masque les étiquettes posées sur la scène et leurs traits (mode capture) ; `nlu=s`, seulement les s premières secondes du segment (titre encore à l'écran) ;
  - `slow=k` : ralenti maximal propre au plan (la piste passe jusqu'à k fois moins vite, au lieu de geler l'image) ;
  - un même segment peut apparaître deux fois dans `--shot` (cadrage commun, puis calage propre à la langue) : les options se fusionnent ;
  - le mode capture applique ce cadrage : la barre d'échelle suit le zoom.
- **`--skip a-b,c-d`** : plages de piste sautées par une coupe franche (voiles et fondus au noir des changements de scène du site, qui donnent des images vides). Le segment qui contient une plage est coupé en deux (`bNN~saut`), sa durée répartie au prorata ; un segment qui y commence ou y finit est raccourci.
- **Incrustations.**
  - Accroche du short (`hookOnScreen`, sinon `hook`) en grand dès la première image, ou seulement avec la phrase n de la première réplique (`--hook-sentence n`, pour qu'un seul texte se lise à la fois) ; `--hook-until n` la garde jusqu'à la fin de la phrase n ; sur la vidéo longue, le mot-clé du premier segment apparaît dès 0 s.
  - `chapterTitle` en tiers inférieur pendant 3 s. Il n'apparaît pas sur l'ouverture `hook-*` : c'est alors seulement un chapitre YouTube.
  - `onScreen` pendant la phrase qui le contient.
  - En mode capture, les mentions de temps prennent une forme courte d'une ligne (`video.notes.*`, par alias de clés : le site garde les siennes).
  - Carton de titre (`--title-card 1.5`) après l'ouverture ; son titre déborde de `--title-over 1` s sur le segment suivant. Carton de fin (`--end 13`) sur la vidéo longue ; image tenue `--tail 0.8` s sur un short, avec le cadrage et les effets de la fin du dernier plan.
  - Un `chapterTitle` qui commence par « Épilogue : » / « Epilogue: » donne un carton sans numéro : « Épilogue », le titre, puis le lieu.
- **Sous-titres** : blocs de deux lignes tirés de `text`, jamais de `say`, qui commencent à l'instant de leur phrase et durent 1 s au moins. La typographie est corrigée à l'affichage, sans toucher au texte : en français, apostrophe ’, espace fine insécable avant « : ; ? ! » ; dans les deux langues, espace insécable entre un nombre et son unité.
  - Vidéo longue : pas d'incrustation, le `.srt` (fait par `compose.mjs`) s'envoie à YouTube.
  - Short (`--burn`, par défaut avec `--short`) : sous-titres rendus par la page, en grand, deux lignes de 24 caractères au plus (`--sub-chars`). Le bandeau de séquence devient plus compact et reste à 24 px au moins du sous-titre.
  - `--sub-strict` (plan.mjs et compose.mjs ; Short « noyau ») : une question reste en un bloc (trois lignes s'il le faut), pas de mot-outil en fin de ligne quand trois lignes l'évitent, pas de mot orphelin après une ponctuation en fin de bloc, blocs de 1,2 s au moins.
  - Mots-clés et titres sont toujours incrustés.
- **Sorties :**
  - `video/out/plan/<nom>.json` : le montage ;
  - `<nom>.narration.json` : une entrée par phrase ;
  - `<nom>.report.md` : durée totale, vitesse par segment, segments gelés et accélérés ;
  - `video/out/<nom>.chapters.txt` : `0:00 Introduction`, … Le premier chapitre est à 0:00, et un chapitre de moins de 10 s est fusionné au précédent.

## Mode capture

`http://localhost:5173/?capture=1&format=wide|tall&lang=fr|en`

- **Ce qui reste à l'écran.** L'interface de visite est masquée. Restent la scène, les étiquettes 3D, le bandeau de séquence, la barre d'échelle et la mention de temps, dans les zones sûres : marges de 5 %, et en 9:16 rien dans les 15 % du haut ni dans les 25 % du bas.
- **Placement des mots-clés.** En 9:16, le mot-clé est centré sous l'encadré d'échelle. En 16:9, il est en haut à gauche, sur la ligne de l'échelle.
- **Rendu.** Qualité maximale fixe, mouvement non réduit, pas de boucle d'animation. `localStorage` n'est pas modifié.
- **`window.__capture`** (voir `src/ui/capture.js`) :
  - `ready` ;
  - `frame(tPiste, { video, zoom, focus, dx, dy })` ;
  - `setOverlays(liste)` ;
  - `setMode({ burn, thumb })` ;
  - `placeTitle(i, instants)` ;
  - `info()`, `hash(t)`, `overlayOnly(bool)`.
- **Titres de chapitre.** `render.mjs` les pose là où aucune étiquette 3D n'est dessous pendant leur durée : en bas à gauche, en haut à gauche (en premier si le bandeau est affiché), puis en bas à droite. S'il n'y a de place nulle part, le titre est retiré avec un avertissement.
- **Taille de la page** : 1280 × 720 × 1,5 (→ 1920 × 1080) ; 540 × 960 × 2 (→ 1080 × 1920).
- **Résolution (`--res 1440|2160`** de `render.mjs`, `production.mjs`, `qc.mjs`). Même page CSS, donc même mise en page, à une échelle plus grande : 1280 × 720 × 3 → 3840 × 2160 ; 540 × 960 × 4 → 2160 × 3840.
  - La scène 3D est rendue à cette échelle (`openCapture` refuse un rendu WebGL au mauvais pixel ratio).
  - Le liseré d'encre est élargi d'autant (`&res=2160` dans l'adresse).
  - Les segments vont dans `video/out/segments/<montage>-<format>-<langue>-2160p/`, les vidéos muettes dans `video/out/<nom>-2160p-muette.mp4`, la livraison dans `video/out/final-2160p/`.
  - Livraison en 2160p : CRF 19, plafonné à 50 Mb/s pour les longues et à 30 Mb/s pour les shorts.
  - Différences connues avec le 1080p : grain plus fin (un grain par pixel de l'image), grands flous de profondeur ≈ 17 % plus petits (rayon plafonné en pixels dans `post.js`).

## Montage (`render.mjs`)

```json
{ "format": "wide", "lang": "fr", "fps": 30, "repo": "github.com/…", "mode": { "burn": false },
  "segments": [ { "id": "b05", "from": 38, "to": 49, "duration": 10.7, "ease": "profile", "vIn": 0.9, "vOut": 0.92,
                  "ramp": 0.3, "hold": 0, "zoom": [2, 1.2], "focus": "zinc" } ],
  "overlays":  [ { "type": "chapter", "chapter": "transcription", "text": "Copier le gène", "start": 2.2, "end": 5.2 } ] }
```

- **Segment.** Il parcourt la piste de `from` à `to` (secondes de la piste, 0 à 518) en `duration` secondes de vidéo, puis reste figé `hold` secondes. `from > to` lit la piste à l'envers.
- **`ease`** :
  - `profile` : vitesse `vIn` → croisière → `vOut`, rampes de `ramp` s ; c'est ce qu'écrit `plan.mjs` ;
  - `linear`, `ease-in`, `ease-out`, `ease-in-out` ;
  - `hold-end` : arrivée en douceur, à combiner avec `hold`.
- **Incrustations** (temps de la **vidéo**, `fadeIn`/`fadeOut` 0,4 s par défaut) :
  - `hook` : carton de titre ;
  - `chapter` : `chapter` est l'identifiant (numéro, lieu), `text` le titre, `pos` facultatif ;
  - `keyword` : `key` ou `text`, `big`, `x`, `y` ;
  - `subtitle` : `text` ;
  - `end` : « Fait avec Claude », `repo`, `url` ;
  - `thumb` : texte de miniature.

  Les textes fixes sont dans `src/i18n/*/video.js`.
- **Reprise.** Chaque segment a son fichier dans `video/out/segments/<montage>-<format>-<langue>/`. Il n'est refait que si changent : le segment, ses incrustations, sa position, le mode, ou le code de la page (`src/`, `index.html`). Un segment dont seul le rang a changé (plan ajouté avant lui) est repris par son empreinte (`by-sig/`, liens physiques). L'assemblage se fait ensuite sans réencodage.
- **Images.** JPEG qualité 100 par défaut, `--png` sans perte. Encodage libx264, CRF 16, yuv420p, BT.709.

## Mixage (`compose.mjs`)

- **Placement des voix.** Chaque phrase est posée à son instant (`narration.json`), dont les chemins sont relatifs au fichier.
- **Son.** Normalisation en deux passes à −14 LUFS (pic −1,5 dBTP), puis AAC 48 kHz 192 kb/s, `+faststart`.
- **`.srt`** écrit à côté de la vidéo : 42 caractères par ligne (24 en 9:16). Une pause de moins de 0,7 s entre deux blocs ne fait pas clignoter le sous-titre.
- **Musique.**
  - `--music fichier --music-db -16` : en boucle, comprimée sous la voix.
  - La piste audio porte la langue (`fra`, `eng`) d'après `--lang`.
  - `--tail-bed S [--tail-bed-db -30]` : nappe très discrète sur les S dernières secondes (carton de fin), en fondu, pour éviter le silence numérique.
  - `--bed` (désactivé par défaut) : nappe calculée par ffmpeg, sans fichier ni droits. C'est un accord tenu grave et très doux (la, mi, la, do, mi), aux battements lents, passé au passe-bas avec un écho diffus. Elle est réglée à `--bed-db -26` et baisse encore sous la voix. Elle dure toute la vidéo (la voix est complétée de silence pour le compresseur) ; avec `--tail-bed`, la queue de nappe s'y ajoute en fondu sur le carton de fin.
- **`--burn`** (incrustation après coup, par PNG) reste disponible. Mieux vaut `plan.mjs --burn`.
- **Effets sonores** (`--sfx effets.wav [--sfx-db -14]`) : mixés à niveau fixe avant la normalisation commune (voir `sfx.mjs`).

## Effets sonores (`sfx.mjs`)

```sh
node tools/video/sfx.mjs video/out/plan/<nom>.json     # → video/out/plan/<nom>.sfx.wav et <nom>.sfx.json
```

- **Quand.** Aux interactions moléculaires, d'après les horloges pures des chapitres (`src/chapters`) : arrimage d'un ARNt au site A et liaison peptidique (cycles d'élongation), apparition d'un pont disulfure (repliement), coupes de PC1/3 et départs des résidus retirés par la CPE (maturation finale). Les instants de chapitre sont ramenés sur la piste (début des chapitres lu dans `window.__capture.info()`), puis sur la vidéo par le montage : seulement là où la piste avance (ni gel, ni lecture à rebours) ; deux sons à moins de 90 ms : le second est retiré.
- **Quoi.** Sons calculés en JavaScript, sans fichier ni droits : « toc » grave (ARNt), « tic » cristallin (liaison), deux notes liées (pont), clic de bruit filtré (coupe), petit « pop » (CPE). Bruit à graine fixe : même montage, même fichier.
- **Niveau.** Crêtes ≈ −12 dBFS dans le fichier, abaissées de 14 dB au mixage (`compose.mjs --sfx-db`) : après normalisation, sonie momentanée des effets ≤ −24 LUFS, contre −14 LUFS en moyenne pour la voix.
- Non branché dans `production.mjs` : à écouter d'abord (variante `-sfx` de l'aperçu).

## Miniatures (`thumb.mjs`)

- **Image.** Instant `--t` de la piste, scène seule : ni étiquettes, ni bandeau, ni échelle.
- **Cadrage.** `--zoom` (1,25 par défaut), `--dx` (−0,14 en 16:9 : le sujet passe à droite du texte), `--dy`, `--focus`.
- **Texte.** 2 à 4 mots en capitales très grasses à gauche (police système du projet), avec un contour sombre. Les lignes sont équilibrées, ou coupées aux `|`.
- **Variantes.** `a` : dernière ligne en accent ; `b` : jaune, première ligne en blanc.
- **Sorties** dans `video/out/thumbs/` :
  - `<nom>.png` de moins de 2 Mo (palette de 256 couleurs si le grain l'exige) ;
  - `<nom>.jpg` ;
  - `<nom>-160.png`, un aperçu à 160 px de large pour juger la lisibilité.
- **Formats.** 1280 × 720, ou `--format tall` pour une couverture de short en 1080 × 1920.

## Démonstration

```sh
node tools/video/tts.mjs --lang fr --only hook-1,b05,b06
node tools/video/tts.mjs --lang en --short short-ribosome --limit 3
node tools/video/plan.mjs --lang fr --only hook-1,b05,b06 --name demo-wide --shot "hook-1:zoom=2/1.2,focus=zinc"
node tools/video/plan.mjs --lang en --short short-ribosome --limit 3 --name demo-tall
node tools/video/render.mjs video/out/plan/demo-wide.json --out video/out/demo-wide-muette.mp4
node tools/video/compose.mjs --video video/out/demo-wide-muette.mp4 --narration video/out/plan/demo-wide.narration.json \
     --out video/out/demo-wide.mp4 --bed
# idem avec demo-tall (--format tall pour le .srt)
```

## Débit mesuré (Apple M5)

- **Rendu.** ≈ 6 images/s avec une page, 11 à 17 images/s avec 3 pages (`--jobs`) : ≈ 16 à 30 min pour 9 min de vidéo à 30 i/s.
- **Poids.** Le grain du film change à chaque image : à CRF 16, compter ≈ 60 à 90 Mb/s ; `--crf 20` donne un fichier plus léger.
- **2160p.** ≈ 4,7 images/s : le GPU est saturé, et plusieurs pages (`--jobs`) n'y gagnent rien. Compter ≈ 1 h pour 9 min de vidéo. Le grain fait monter l'intermédiaire CRF 16 vers ≈ 290 Mb/s.
- **Rechargement.** Une modification de `src/` pendant un rendu fait recharger la page par Vite, et le rendu s'arrête (« Not attached to an active page ») : ne pas rendre pendant qu'on modifie le site.
- **Voix.** Voix FR complète (≈ 170 phrases) : ≈ 20 à 35 min, contrôle et reprises compris. Voix EN : ≈ 10 min.
