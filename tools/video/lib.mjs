// Outils communs de la chaîne vidéo : navigateur en mode capture, montage (temps vidéo → temps de piste),
// ffmpeg, narration et sous-titres.
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright-core';

export const FFMPEG = process.env.FFMPEG ?? '/opt/homebrew/bin/ffmpeg';
export const FFPROBE = process.env.FFPROBE ?? '/opt/homebrew/bin/ffprobe';

// Formats : taille CSS de la page × facteur d'échelle = image de sortie. Page de 1280 × 720 (et 540 × 960) : les
// textes de l'interface (13 à 16 px) restent lisibles une fois la vidéo vue en petit.
export const FORMATS = {
  wide: { viewport: { width: 1280, height: 720 }, scale: 1.5, out: [1920, 1080] },
  tall: { viewport: { width: 540, height: 960 }, scale: 2, out: [1080, 1920] },
};

// Résolutions (côté court de l'image) : même page CSS, donc même mise en page, avec une échelle de périphérique plus
// grande ; le rendu WebGL suit l'échelle (src/core/engine.js). 2160p : 1280 × 720 × 3 → 3840 × 2160 ; 540 × 960 × 4.
export const RESOLUTIONS = [1080, 1440, 2160];
/** Format à la résolution demandée (1080 : le format tel quel). */
export function formatAt(format, res = 1080) {
  const F = FORMATS[format];
  if (!F) throw new Error(`format inconnu : ${format}`);
  res = Number(res);
  if (!RESOLUTIONS.includes(res)) throw new Error(`résolution inconnue : ${res} (${RESOLUTIONS.join(', ')})`);
  const k = res / 1080;
  return { viewport: F.viewport, scale: F.scale * k, out: F.out.map((x) => Math.round(x * k)), res };
}

/** Arguments --clé valeur / --drapeau de la ligne de commande. */
export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    const k = a.slice(2);
    if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out[k] = argv[++i];
    else out[k] = true;
  }
  return out;
}

export function readJson(file) { return JSON.parse(readFileSync(file, 'utf8')); }

/**
 * Ouvre la page en mode capture dans Chrome sans interface, accéléré par le GPU (Metal sous macOS).
 * Refuse un rendu logiciel (SwiftShader) sauf allowSoftware.
 */
export async function openCapture({ base = 'http://localhost:5173', format = 'wide', lang = 'fr', allowSoftware = false, res = 1080 } = {}) {
  const F = formatAt(format, res);
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force-color-profile=srgb',
      '--hide-scrollbars', '--mute-audio'],
  });
  const context = await browser.newContext({ viewport: F.viewport, deviceScaleFactor: F.scale, reducedMotion: 'no-preference', colorScheme: 'dark' });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  // res : seulement au-delà de 1080p (liseré d'encre à la même échelle ; adresse inchangée en 1080p)
  const url = `${base.replace(/\/$/, '')}/?capture=1&format=${format}&lang=${lang}${F.res === 1080 ? '' : `&res=${F.res}`}`;
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__capture, null, { timeout: 60000 });
  await page.evaluate(() => window.__capture.ready);
  const info = await page.evaluate(() => window.__capture.info());
  if (/swiftshader|llvmpipe|software/i.test(info.renderer) && !allowSoftware) {
    await browser.close();
    throw new Error(`rendu logiciel (${info.renderer}) : GPU indisponible`);
  }
  // la scène 3D doit être rendue à l'échelle de la page (sinon : image WebGL agrandie par le navigateur, floue)
  if (Math.abs(info.size.renderDpr - F.scale) > 1e-6) {
    await browser.close();
    throw new Error(`rendu WebGL au pixel ratio ${info.size.renderDpr} au lieu de ${F.scale} (plafond de src/core/engine.js ?)`);
  }
  // session CDP propre (captures rapides) : ses réglages d'émulation sont à elle, on lui redonne taille et échelle
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { ...F.viewport, deviceScaleFactor: F.scale, mobile: false });
  return {
    browser, page, cdp, info, url, problems,
    /** Rend l'instant `track` de la piste (incrustations au temps `video`) et renvoie l'image PNG (Buffer). */
    async shot(track, video = track, { alpha = false, png = false, pose = null } = {}) {
      await page.evaluate(([a, b, p]) => window.__capture.frame(a, { video: b, ...(p ?? {}) }), [track, video, pose]);
      return grab(cdp, alpha || png, alpha);
    },
    grab: (png = false, alpha = false) => grab(cdp, png, alpha),
    close: () => browser.close(),
  };
}

// Image de la page : JPEG qualité 100 par défaut (≈ 75 ms en 1920 × 1080, écart à la capture PNG du même ordre que
// celui du passage en yuv420p), PNG sans perte sur demande (≈ 215 ms) ; PNG à fond transparent (alpha).
async function grab(cdp, png, alpha = false) {
  if (alpha) await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const r = await cdp.send('Page.captureScreenshot', png
    ? { format: 'png', optimizeForSpeed: true, captureBeyondViewport: false }
    : { format: 'jpeg', quality: 100, optimizeForSpeed: true, captureBeyondViewport: false });
  if (alpha) await cdp.send('Emulation.setDefaultBackgroundColorOverride', {});
  return Buffer.from(r.data, 'base64');
}

// Courbes de vitesse d'un segment (p de 0 à 1 → progression de 0 à 1 sur la piste)
const smooth = (p) => p * p * (3 - 2 * p);

/**
 * Profil de vitesse (ease « profile ») : parcourt `R` secondes de piste en `T` secondes de vidéo, vitesse vIn au
 * début et vOut à la fin (secondes de piste par seconde de vidéo), rampes linéaires de `ramp` s vers la vitesse de
 * croisière : vitesse continue d'un segment à l'autre. Renvoie u (s de vidéo) → avance sur la piste.
 */
export function profile(R, T, vIn, vOut, ramp) {
  if (!(T > 0)) return () => R;
  const r = Math.min(ramp, T / 2);
  const vm = (R - (r * (vIn + vOut)) / 2) / (T - r);
  const a = (r * (vIn + vm)) / 2;
  return (u) => {
    if (r > 0 && u < r) return vIn * u + ((vm - vIn) * u * u) / (2 * r);
    if (u <= T - r) return a + vm * (u - r);
    const w = u - (T - r);
    return a + vm * (T - 2 * r) + vm * w + ((vOut - vm) * w * w) / (2 * r);
  };
}
export const EASES = {
  linear: (p) => p,
  'ease-in': (p) => p * p,
  'ease-out': (p) => 1 - (1 - p) * (1 - p),
  'ease-in-out': smooth,
  // arrive en douceur sur `to` (vitesse nulle), prêt pour un gel (hold)
  'hold-end': (p) => 1 - (1 - p) ** 3,
};

/**
 * Montage → plan des images : pour chaque segment, temps vidéo de début, nombre d'images et temps de piste de
 * chaque image. Les bornes d'images sont arrondies sur le temps vidéo cumulé (pas de dérive d'un segment à l'autre).
 */
export function planMontage(m) {
  const fps = m.fps ?? 30;
  let v = 0;
  const segs = [];
  (m.segments ?? []).forEach((s, i) => {
    if (!(s.duration > 0) && !(s.hold > 0)) throw new Error(`segment ${s.id ?? i} : durée nulle`);
    const ease = s.ease === 'profile' ? EASES.linear : EASES[s.ease ?? 'linear'];
    if (!ease) throw new Error(`segment ${s.id ?? i} : courbe inconnue « ${s.ease} » (${Object.keys(EASES).join(', ')})`);
    const dur = s.duration ?? 0, hold = s.hold ?? 0;
    const f0 = Math.round(v * fps), f1 = Math.round((v + dur + hold) * fps);
    const frames = [];
    const along = s.ease === 'profile' ? profile(s.to - s.from, dur, s.vIn ?? 0, s.vOut ?? 0, s.ramp ?? 0.3) : null;
    // cadrage de capture : zoom constant ou [début, fin] (resserrement progressif sur le segment, gel compris)
    // dx, dy, rot (rotation autour du focus, degrés) : constants ou [début, fin], de même
    // lin : dérive à vitesse constante dès la première image (sinon départ et arrivée en douceur)
    const ez = s.lin ? (q) => q : smooth;
    const at = (x, q, d) => (Array.isArray(x) ? x[0] + (x[1] - x[0]) * ez(q) : x ?? d);
    const zoomAt = (q) => at(s.zoom, q, 1);
    for (let f = f0; f < f1; f++) {
      const u = f / fps - v;
      const p = dur > 0 ? Math.min(1, u / dur) : 1;
      const track = along ? s.from + along(Math.min(u, dur)) : s.from + (s.to - s.from) * ease(p);
      const fr = { video: f / fps, track };
      if (s.zoom != null || s.focus != null || s.dx || s.dy || s.rot) {
        // pq : part [début, fin] d'une dérive commune à plusieurs morceaux (kf) : une seule courbe, sans arrêt aux raccords
        const q0 = Math.min(1, u / Math.max(1e-6, dur + hold)), q = s.pq ? s.pq[0] + (s.pq[1] - s.pq[0]) * q0 : q0;
        Object.assign(fr, { zoom: zoomAt(q), focus: s.focus ?? null, dx: at(s.dx, q, 0), dy: at(s.dy, q, 0), ...(s.rot ? { rot: at(s.rot, q, 0) } : {}) });
      }
      // effets propres à la vidéo (capture.js, fx) : mention de temps masquée, voisines estompées, mise en évidence
      // à partir d'un instant de la vidéo (hl.from)
      const hl = s.hl && fr.video >= s.hl.from - 1e-6 ? s.hl.what : null;
      // nolabels : true, ou durée (s) depuis le début du segment
      const nl = s.nolabels === true || (typeof s.nolabels === 'number' && u < s.nolabels);
      if (s.notime || s.noseq || nl || s.iso || hl) fr.fx = { ...(s.notime ? { notime: true } : {}), ...(s.noseq ? { noseq: true } : {}), ...(nl ? { nolabels: true } : {}), ...(s.iso ? { iso: s.iso } : {}), ...(hl ? { hl } : {}) };
      frames.push(fr);
    }
    segs.push({ index: i, id: s.id ?? `s${i + 1}`, spec: s, start: v, end: v + dur + hold, frames });
    v += dur + hold;
  });
  return { fps, duration: v, segments: segs };
}

/** ffmpeg qui reçoit des PNG en flux et encode en H.264 (CRF 16, yuv420p, BT.709). */
// inMatrix : matrice des images reçues en YUV (JPEG : bt601, plage pleine) ; null pour des images RGB (PNG)
export function spawnEncoder(out, { fps = 30, size, crf = 16, preset = 'medium', inMatrix = null, input = ['-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-'] } = {}) {
  const [w, h] = size;
  const inOpts = inMatrix ? `:in_color_matrix=${inMatrix}:in_range=full` : '';
  const args = ['-hide_banner', '-loglevel', 'error', '-y', ...input,
    '-vf', `scale=${w}:${h}:flags=lanczos+accurate_rnd+full_chroma_int${inOpts}:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`,
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-g', String(fps * 2), '-bf', '2',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart', out];
  const p = spawn(FFMPEG, args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => p.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg a échoué (${c}) : ${out}`)))));
  return {
    async write(buf) { if (!p.stdin.write(buf)) await new Promise((r) => p.stdin.once('drain', r)); },
    async end() { p.stdin.end(); await done; },
  };
}

export function run(cmd, args, opts = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (c) => (c === 0 ? res({ out, err }) : rej(new Error(`${cmd} ${args.join(' ')}\n${err.slice(-2000)}`))));
  });
}

/** Durée d'un fichier média (s). */
export function mediaDuration(file) {
  return Number(execFileSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]).toString().trim());
}

/**
 * Narration : [{ file, start, text?, end? }] ou { items: [...] } ; chemins relatifs au fichier JSON ; fin = début +
 * durée du fichier audio si absente.
 */
export function loadNarration(file) {
  const raw = readJson(file);
  const list = Array.isArray(raw) ? raw : raw.items ?? [];
  const dir = dirname(resolve(file));
  return list.map((it, i) => {
    const audio = it.file ? resolve(dir, it.file) : null;
    if (audio && !existsSync(audio)) throw new Error(`narration ${i + 1} : fichier introuvable ${audio}`);
    const end = it.end ?? (audio ? it.start + mediaDuration(audio) : null);
    if (!(end > it.start)) throw new Error(`narration ${i + 1} : fin absente ou avant le début`);
    return { ...it, file: audio, end };
  });
}

/** Coupe une suite de mots en deux lignes équilibrées (une seule si elle tient), ou null si impossible. */
// mots-outils : une ligne ou un bloc ne finit pas sur eux (« one strand of the / DNA »)
const WEAK = new Set(('the a an of to and or in on at by for with from as its their this that these is are '
  + 'le la les l un une des du de d et ou à au aux en par pour sur dans son sa ses leur leurs ce cet cette qui que se s n est grâce jusqu environ about').split(' '));
// mot-outil en fin de ligne : « l’ », « d’une » (élision) ; le possessif anglais (« ribosome’s ») n'en est pas un
const weakEnd = (w) => {
  const x = String(w).toLowerCase().replace(/[’']$/, ''), m = x.match(/^(.*)[’'](.*)$/);
  return WEAK.has(m ? (m[1].length > 2 && m[2] === 's' ? '' : m[2]) : x);
};
function twoLines(words, max) {
  const text = words.join(' ');
  if (text.length <= max) return [text];
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    if (a.length > max || b.length > max) continue;
    // coupure de ligne après une virgule, un deux-points… préférée (« gets edited: / stretches »)
    const score = Math.max(a.length, b.length) + (weakEnd(words[i - 1]) ? 10 : 0) - (/[,;:—–]$/.test(words[i - 1]) ? 4 : 0);
    if (!best || score < best.score) best = { score, lines: [a, b] };
  }
  return best?.lines ?? null;
}

/** Trois lignes sans mot-outil en fin de ligne (Shorts : question entière, groupe non coupé), ou null. */
function threeLines(words, max) {
  let best = null;
  for (let i = 1; i < words.length - 1; i++) for (let j = i + 1; j < words.length; j++) {
    const ls = [words.slice(0, i), words.slice(i, j), words.slice(j)].map((w) => w.join(' '));
    if (ls.some((l) => l.length > max) || weakEnd(words[i - 1]) || weakEnd(words[j - 1])) continue;
    const score = Math.max(...ls.map((l) => l.length)) - (/[,;:—–]$/.test(words[i - 1]) ? 4 : 0) - (/[,;:—–]$/.test(words[j - 1]) ? 4 : 0);
    if (!best || score < best.score) best = { score, lines: ls };
  }
  return best?.lines ?? null;
}
// mot seul après une ponctuation en fin de bloc (« gets edited: stretches ») : début de la proposition suivante
const orphanAt = (words, c) => c >= 2 && !/[,;:—–]$/.test(words[c - 1]) && /[,;:—–]$/.test(words[c - 2]);

/** Phrase → blocs de deux lignes au plus, de longueurs voisines (le moins de blocs possible). */
function blocksOf(sentence, max, strict = false) {
  // strict (Short « noyau », revue 4) : question gardée en un bloc (trois lignes s'il le faut), bloc dont la première
  // ligne finit sur un mot-outil refait sur trois lignes, pas de mot orphelin après une ponctuation en fin de bloc
  const short = strict && max <= 30;
  const out = blocksOf2(sentence, max, short);
  if (!short) return out;
  return out.map((b) => {
    const ls = b.split('\n');
    if (ls.length !== 2 || !weakEnd(ls[0].split(' ').pop())) return b;
    return threeLines(b.replace(/\n/g, ' ').split(' '), max)?.join('\n') ?? b;
  });
}
// Shorts : coupure en blocs par recherche exhaustive (le moins de blocs, puis le moindre coût : coupure sur un
// mot-outil, mot orphelin, coupure hors ponctuation, bloc très court, blocs déséquilibrés)
function bestBlocks(words, max) {
  const n = words.length, fits = (i, j) => twoLines(words.slice(i, j), max);
  let best = null;
  for (let k = 2; k <= Math.min(5, n); k++) {
    const rec = (start, left, cuts) => {
      if (left === 1) {
        if (!fits(start, n)) return;
        const all = [...cuts, n], sizes = [];
        let cost = 0, prev = 0;
        for (const c of all) {
          const len = words.slice(prev, c).join(' ').length;
          sizes.push(len);
          if (len < 18) cost += 2;
          if (c < n) cost += (weakEnd(words[c - 1]) ? 8 : 0) + (orphanAt(words, c) ? 4 : 0) + (/[,;:—–]$/.test(words[c - 1]) ? 0 : 1);
          prev = c;
        }
        cost += (Math.max(...sizes) - Math.min(...sizes)) / 40 + all.length * 1.5;
        if (!best || cost < best.cost) best = { cost, cuts: all };
        return;
      }
      for (let c = start + 1; c <= n - left + 1; c++) if (fits(start, c)) rec(c, left - 1, [...cuts, c]);
    };
    rec(0, k, []);
  }
  if (!best) return null;
  let prev = 0;
  return best.cuts.map((c) => { const l = twoLines(words.slice(prev, c), max).join('\n'); prev = c; return l; });
}
function blocksOf2(sentence, max, short) {
  // ponctuation haute isolée (« : », « ; », « ! », « ? », « » ») : soudée au mot précédent par une espace insécable
  const words = sentence.split(' ').filter(Boolean).reduce((acc, w) => {
    if (acc.length && /^[:;!?»]+[.,…]*$/.test(w)) acc[acc.length - 1] += `\u00a0${w}`; else acc.push(w);
    return acc;
  }, []);
  const one = twoLines(words, max);
  if (short && !one && /\?\s*$/.test(sentence)) { const three = threeLines(words, max); if (three) return [three.join('\n')]; }
  if (short && !one) { const bb = bestBlocks(words, max); if (bb) return bb; }
  // une seule coupure de ligne, sur un mot-outil (« et les / exons ») : deux blocs coupés à une virgule, s'il y en a
  const weakLine = one?.length === 2 && weakEnd(one[0].split(' ').pop());
  if (one && !weakLine) return [one.join('\n')];
  // deux blocs : coupure de préférence après une virgule (ou : ; —), sinon au plus près du milieu
  let best = null;
  const total = words.join(' ').length;
  for (let i = 1; i < words.length; i++) {
    const a = twoLines(words.slice(0, i), max), b = twoLines(words.slice(i), max);
    if (!a || !b) continue;
    const left = words.slice(0, i).join(' ').length;
    const score = Math.abs(left - (total - left)) / total - (/[,;:—–]$/.test(words[i - 1]) ? 0.35 : 0) + (weakEnd(words[i - 1]) ? 0.6 : 0)
      + (short && orphanAt(words, i) ? 0.6 : 0);
    if (!best || score < best.score) best = { score, weak: weakEnd(words[i - 1]), blocks: [a.join('\n'), b.join('\n')] };
  }
  if (one) return best && !best.weak && /[,;:—–]$/.test(best.blocks[0].split(/\s/).pop()) ? best.blocks : [one.join('\n')];
  // deux blocs dont le premier finit sur un mot-outil : trois blocs mieux coupés, s'il y en a
  if (best && !best.weak) return best.blocks;
  for (let k = 3; k <= words.length; k++) {
    // k blocs : coupures aux mots les plus proches des k − 1 parts égales du texte
    const total = words.join(' ').length, cuts = [0];
    let acc = 0, j = 1;
    words.forEach((w, i) => {
      acc += w.length + 1;
      if (j < k && acc >= (total * j) / k && i + 1 < words.length) { cuts.push(i + 1); j++; }
    });
    // coupure juste après un mot-outil : reculée d'un mot
    for (let c = 1; c < cuts.length; c++) if (weakEnd(words[cuts[c] - 1]) && cuts[c] - 1 > cuts[c - 1]) cuts[c]--;
    if (short) for (let c = 1; c < cuts.length; c++) if (orphanAt(words, cuts[c]) && cuts[c] - 1 > cuts[c - 1]) cuts[c]--;
    cuts.push(words.length);
    const blocks = [];
    for (let c = 0; c + 1 < cuts.length; c++) blocks.push(twoLines(words.slice(cuts[c], cuts[c + 1]), max));
    if (blocks.every(Boolean) && (!best || cuts.slice(1, -1).every((c) => !weakEnd(words[c - 1])))) return blocks.map((l) => l.join('\n'));
    if (best && k >= 3) break;
  }
  if (best) return best.blocks;
  return [words.join(' ')];
}

/**
 * Sous-titres : chaque réplique coupée en blocs de deux lignes de `max` caractères au plus (aux fins de phrase,
 * puis en parts égales), temps répartis selon le nombre de caractères.
 */
// groupes de mots jamais coupés en fin de ligne ou de bloc (nom composé, verbe et particule, site E…)
const GLUE = {
  fr: [/\b(ARN) (messagers?|de transfert)\b/gu, /\b(acides?) (aminés?)\b/gu, /\b(réticulum) (endoplasmique)\b/gu,
    /\b(sites?) ([EPA])\b/gu, /\b(codons?) (stop)\b/gu, /\b(peptides?) (C|signal)\b/gu, /\b(chaînes?) ([AB])\b/gu,
    /\b(brin) (matrice|codant)\b/gu, /\b(sucre) (du sang)\b/gu, /\b(endoplasmique) (rugueux)\b/gu, /\b(partent) (en lasso)\b/gu, /\b(premier|deuxième|second|troisième) (pont|coupe)\b/gu, /\b(tout) (le début)\b/gu, /(^|\s)(à) (l’origine)\b/gu],
  en: [/\b(amino) (acids?)\b/gu, /\b(messenger|transfer) (RNA)\b/gu, /\b([EPA]) (site)\b/gu, /\b(stop) (codons?)\b/gu,
    /\b(signal) (peptide)\b/gu, /\b([AB]) (chain)\b/gu, /\b(template|coding) (strand)\b/gu, /\b(endoplasmic) (reticulum)\b/gu,
    /\b(pair) (up)\b/gu, /\b(loop) (off)\b/gu, /\b(steps) (in)\b/gu, /\b(gets) (edited)\b/gu, /\b(sulfur) (atoms)\b/gu,
    /\b(it) (will)\b/gu, /\b(in your) (blood)\b/gu, /\b(help) (of some factors)\b/gu, /\b(rough) (endoplasmic)\b/gu, /\b(first|second|third) (bridge|cut|one)\b/gu, /\b(starts) (out)\b/gu, /\b(breaks) (free)\b/gu, /\b(slips) (through)\b/gu, /\b(the) (help of)\b/gu, /\b(floppy) (loop)\b/gu, /\b(own) (RNA)\b/gu, /\b(won’t) (stay)\b/gu],
};
const glue = (x, lang) => (GLUE[lang] ?? []).reduce((s, re) => s.replace(re, (...m) => {
  const g = m.slice(1, -2).filter((v) => typeof v === 'string');
  // (groupe de plusieurs mots, « de transfert » : toutes ses espaces deviennent insécables)
  return (g.length === 3 ? `${g[0]}${g[1]}\u00a0${g[2]}` : g.join('\u00a0')).replace(/(\S) (?=\S)/g, '$1\u00a0');
}), x);

/** Typographie des sous-titres (le texte lu ne change pas) : apostrophe ’ ; en français, espaces insécables ; partout,
 *  nombre soudé à son unité (« 30 nanomètres », « 465 maillons »), lettre grecque à son nom (« β cell ») et groupes de
 *  mots insécables (GLUE). */
export function subtitleTypography(text, lang = 'fr') {
  let x = text.replace(/(\d)\s+(?=\d{3}(?!\d))/g, '$1\u00a0')   // 1 431
    .replace(/(\d)\s+(?=[\p{L}%])/gu, '$1\u00a0')                 // 30 nanomètres, 110 amino acids
    .replace(/(^|[\s(])(\p{Script=Greek})\s+(?=\p{L})/gu, '$1$2\u00a0'); // β cell
  x = glue(x.replace(/'/g, '’'), lang);
  if (lang === 'fr') {
    x = x
      .replace(/\s*([:;?!])(?=\s|$)/g, '\u202f$1')
      .replace(/«\s*/g, '«\u202f').replace(/\s*»/g, '\u202f»')
      .replace(/\bn°\s+/g, 'n°\u00a0');
  }
  return x;
}

export function cuesFrom(narration, { max = 42, bridge = 0.7, lang = null, strict = false } = {}) {
  const cues = [];
  for (const it of narration) {
    const plain = String(it.text ?? '').replace(/\s+/g, ' ').trim();
    const text = lang ? subtitleTypography(plain, lang) : plain;
    if (!text) continue;
    const blocks = [];
    // phrases : coupure après . ! ? … suivis d'une espace (« 5.6 » reste entier)
    for (const sentence of text.split(/(?<=[.!?][»"”’)]*)\s+(?=\S)|(?<=…[»"”’)]*)\s+(?=[«"“(]?\p{Lu})/u)) blocks.push(...blocksOf(sentence.trim(), max, strict));
    // blocs courts consécutifs (une ligne chacun) : regroupés s'ils tiennent sur deux lignes
    const merged = [];
    for (const b of blocks) {
      const prev = merged[merged.length - 1];
      if (prev && !prev.includes('\n') && !b.includes('\n')) merged[merged.length - 1] = `${prev}\n${b}`;
      else merged.push(b);
    }
    const total = merged.reduce((n, b) => n + b.length, 0);
    let t0 = it.start;
    for (const b of merged) {
      const t1 = t0 + (it.end - it.start) * (b.length / total);
      cues.push({ start: t0, end: t1, text: b });
      t0 = t1;
    }
  }
  // courte respiration entre deux répliques : le bloc reste affiché jusqu'au suivant (pas de clignotement)
  cues.sort((a, b) => a.start - b.start);
  for (let i = 0; i + 1 < cues.length; i++) if (cues[i + 1].start - cues[i].end < bridge) cues[i].end = Math.max(cues[i].end, cues[i + 1].start);
  // bloc de moins de 1 s : prolongé sur la pause qui suit (jamais sur le bloc suivant)
  for (let i = 0; i < cues.length; i++) if (cues[i].end - cues[i].start < 1) cues[i].end = Math.min(cues[i].start + 1, cues[i + 1]?.start ?? Infinity);
  // strict : 1,2 s au moins, en avançant le début sur la pause qui précède s'il le faut
  if (strict && max <= 30) for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (c.end - c.start < 1.2) c.end = Math.min(c.start + 1.2, cues[i + 1]?.start ?? Infinity);
    if (c.end - c.start < 1.2) c.start = Math.max(c.end - 1.2, cues[i - 1]?.end ?? 0);
    // (bloc précédent prolongé sur la pause : il la rend, s'il garde 1,5 s)
    const p = cues[i - 1];
    if (c.end - c.start < 1.2 && p && p.end - p.start > 1.5 + (1.2 - (c.end - c.start))) { c.start = c.end - 1.2; p.end = c.start; }
  }
  return cues;
}

const srtTime = (s) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n, k = 2) => String(n).padStart(k, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
export function toSrt(cues) {
  return cues.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join('\n');
}
