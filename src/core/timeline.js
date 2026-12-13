// Ligne de temps : horloge maîtresse, registre de chapitres, lecture/pause/vitesse/glissement.
// Module pur (sans DOM ni WebGL) : il s'importe sous Node pour les tests.
//
// Contrat d'un chapitre (voir aussi src/chapters/index.js) :
//   {
//     id: 'transcription',          // identifiant stable (clés i18n : chapters.<id>.*)
//     duration: 32,                 // secondes à vitesse 1×
//     place: 'nucleus',             // lieu (ambiance), ou [[0, 'golgi'], [0.5, 'granule']] (t de 0 à 1)
//     enter(ctx) {},                // construit la scène (appelé à l'entrée, dans les deux sens)
//     update(t, frame, ctx) {},     // t de 0 à 1 ; l'état affiché ne dépend QUE de t
//     exit(ctx) {},                 // libère tout ce que enter() a créé
//   }
// frame = { seconds, duration, time, index, presence, outgoing } : secondes écoulées dans le chapitre,
// durée, temps global, rang du chapitre, présence à l'écran (0..1, fondu d'un raccord sans voile) et
// vrai pour le chapitre sortant d'un raccord. Aucun dt : rien ne doit s'accumuler d'une image à l'autre.
// Raccord sans voile (option overlap > 0) : entre deux chapitres du même lieu, le sortant reste en
// scène `overlap` secondes après la frontière, figé sur sa dernière image (update(1, { outgoing: true },
// ctx.outgoing ?? ctx)), pendant que l'entrant apparaît en fondu et que la caméra passe d'un plan à l'autre.
// ctx : contexte fourni par l'application (voir src/chapters/index.js).

import { clamp, smoothstep } from './math.js';

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
export const MIN_SPEED = 0.5;
export const MAX_SPEED = 2;

const DEFAULTS = {
  placeBlend: 1.8, // fondu d'ambiance entre deux lieux (s)
  veilIn: 1.0,     // fondu d'entrée d'un chapitre (s)
  veilOut: 0.8,    // fondu de sortie d'un chapitre (s)
  prevThreshold: 2, // « précédent » revient au début du chapitre courant si on y est depuis plus de 2 s
  overlap: 0,      // raccord sans voile entre deux chapitres du même lieu (s) ; 0 = toujours un voile
};

export class Timeline {
  /**
   * @param {Array} chapters  chapitres dans l'ordre du récit
   * @param {object} [options] placeBlend, veilIn, veilOut, prevThreshold (secondes)
   */
  constructor(chapters, options = {}) {
    if (!chapters?.length) throw new Error('Timeline : aucun chapitre');
    this.options = { ...DEFAULTS, ...options };
    this.chapters = chapters;
    this.starts = [];
    let acc = 0;
    for (const c of chapters) {
      if (!(c.duration > 0)) throw new Error(`Timeline : durée invalide pour « ${c.id} »`);
      this.starts.push(acc);
      acc += c.duration;
    }
    this.duration = acc;
    this.time = 0;
    this.playing = false;
    this.speed = 1;
    this._listeners = new Map();
    this._index = 0;
    this._active = -1; // chapitre courant dont enter() a été appelé
    this._live = new Set(); // tous les chapitres en scène (deux pendant un raccord sans voile)
    this.placeSteps = this._buildPlaceSteps();
  }

  // --- Événements : 'time', 'play', 'speed', 'chapter', 'enter', 'exit', 'end' ---
  on(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, new Set());
    this._listeners.get(type).add(fn);
    return () => this._listeners.get(type)?.delete(fn);
  }

  _emit(type, payload) {
    for (const fn of this._listeners.get(type) ?? []) fn(payload, this);
  }

  // --- Lecture ---
  get index() { return this._index; }
  get chapter() { return this.chapters[this._index]; }
  get ended() { return this.time >= this.duration; }

  play() {
    if (this.ended) this.seek(0);
    if (this.playing) return;
    this.playing = true;
    this._emit('play', true);
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    this._emit('play', false);
  }

  toggle() { this.playing ? this.pause() : this.play(); }

  setSpeed(s) {
    const v = clamp(Number(s) || 1, MIN_SPEED, MAX_SPEED);
    if (v === this.speed) return;
    this.speed = v;
    this._emit('speed', v);
  }

  /** Vitesse suivante (+1) ou précédente (-1) dans SPEEDS. */
  stepSpeed(dir) {
    let i = 0;
    SPEEDS.forEach((s, k) => { if (Math.abs(s - this.speed) < Math.abs(SPEEDS[i] - this.speed)) i = k; });
    this.setSpeed(SPEEDS[clamp(i + Math.sign(dir), 0, SPEEDS.length - 1)]);
  }

  /**
   * Avance l'horloge de dt secondes réelles (multipliées par la vitesse) si la lecture est en cours.
   * À la fin, la lecture s'arrête sur la dernière image.
   */
  tick(dt) {
    if (!this.playing || !(dt > 0)) return this.time;
    const next = this.time + dt * this.speed;
    if (next >= this.duration) {
      this._setTime(this.duration);
      this.pause();
      this._emit('end');
    } else {
      this._setTime(next);
    }
    return this.time;
  }

  /** Place l'horloge à un temps global (glissement de la barre, dans les deux sens). */
  seek(time) { this._setTime(clamp(Number(time) || 0, 0, this.duration)); }

  _setTime(time) {
    this.time = time;
    const i = this.locate(time).index;
    if (i !== this._index) {
      this._index = i;
      this._emit('chapter', i);
    }
    this._emit('time', time);
  }

  /** Temps d'entrée « utile » d'un chapitre : juste après le fondu d'entrée (pas d'image voilée). */
  entryTime(i) {
    i = clamp(i, 0, this.chapters.length - 1);
    if (i === 0) return 0;
    // raccord sans voile : à la fin du fondu entrant/sortant (presenceAt), pas à la fin du raccord entier, qui sautait
    // jusqu'à 5,5 s du chapitre (sa première étape ; revue D5 passe 2, « chapitre suivant » à 279,5 s pour 274 s)
    const lead = this.isContinuous(i) ? Math.min(this.options.overlap * 0.55, 1.8) : this.options.veilIn;
    return Math.min(this.starts[i] + lead, this.starts[i] + this.chapters[i].duration * 0.5);
  }

  goTo(i) { this.seek(this.entryTime(i)); }

  next() {
    if (this._index < this.chapters.length - 1) this.goTo(this._index + 1);
    else this.seek(this.duration);
  }

  prev() {
    const into = this.time - this.entryTime(this._index);
    if (into > this.options.prevThreshold || this._index === 0) this.goTo(this._index);
    else this.goTo(this._index - 1);
  }

  // --- Fonctions pures du temps ---

  /**
   * Chapitre et position locale à un temps global.
   * Une frontière appartient au chapitre qui commence ; la fin du film au dernier chapitre (t = 1).
   */
  locate(time) {
    const T = clamp(time, 0, this.duration);
    let i = this.chapters.length - 1;
    while (i > 0 && T < this.starts[i]) i--;
    const chapter = this.chapters[i];
    const seconds = Math.min(T - this.starts[i], chapter.duration);
    return { index: i, chapter, start: this.starts[i], seconds, local: seconds / chapter.duration };
  }

  _placeList(i) {
    const c = this.chapters[i];
    return (Array.isArray(c.place) ? c.place : [[0, c.place]]).filter(([, p]) => p);
  }

  /**
   * Vrai si la frontière qui ouvre le chapitre i se fait sans voile : même lieu des deux côtés
   * (fin du chapitre i - 1, début du chapitre i) et option overlap > 0.
   */
  isContinuous(i) {
    if (!(this.options.overlap > 0) || i <= 0 || i >= this.chapters.length) return false;
    if (this.chapters[i].cut) return false; // le chapitre demande une coupe sous voile (chapitre provisoire)
    const a = this._placeList(i - 1), b = this._placeList(i);
    if (!a.length || !b.length) return false;
    return a[a.length - 1][1] === b[0][1];
  }

  /**
   * Chapitres en scène à un temps donné, le courant en dernier :
   * [{ index, presence (0..1), outgoing, elapsed (s depuis la frontière) }]. Fonction pure.
   * Pendant un raccord sans voile, le sortant s'efface et l'entrant apparaît en 1,8 s au plus (55 % de `overlap`) ;
   * le sortant reste ensuite en scène, invisible, jusqu'à la fin du mouvement de caméra.
   */
  presenceAt(time) {
    const { index: i } = this.locate(time);
    const el = time - this.starts[i];
    const W = this.options.overlap;
    if (this.isContinuous(i) && el < W) {
      const k = smoothstep(0, Math.min(W * 0.55, 1.8), el);
      return [
        { index: i - 1, presence: 1 - k, outgoing: true, elapsed: el },
        { index: i, presence: k, outgoing: false, elapsed: el },
      ];
    }
    return [{ index: i, presence: 1, outgoing: false, elapsed: el }];
  }

  _buildPlaceSteps() {
    const steps = [];
    this.chapters.forEach((c, i) => {
      const list = Array.isArray(c.place) ? c.place : [[0, c.place]];
      for (const [t, place] of list) {
        if (!place) continue;
        const time = this.starts[i] + clamp(t, 0, 1) * c.duration;
        if (steps.length && steps[steps.length - 1].place === place) continue;
        // à une frontière de chapitre, le fondu d'ambiance commence sous le voile de sortie (§4)
        steps.push({ time, place, boundary: i > 0 && clamp(t, 0, 1) === 0 });
      }
    });
    return steps;
  }

  /** Lieu « principal » à un temps donné (le dernier lieu atteint). */
  placeOf(time) {
    let j = 0;
    while (j + 1 < this.placeSteps.length && this.placeSteps[j + 1].time <= time) j++;
    return this.placeSteps[j].place;
  }

  /**
   * Poids des ambiances à un temps donné : { nucleus: 0.3, pore: 0.7 }.
   * Chaque changement de lieu fond l'ambiance en placeBlend secondes, depuis l'état exact
   * où se trouvait le fondu précédent : la fonction est continue et pure. À une frontière de
   * chapitre, le fondu commence veilOut secondes avant la coupe, sous le voile.
   */
  placeWeights(time, blend = this.options.placeBlend) {
    const S = this.placeSteps;
    const lead = this.options.veilOut;
    const at = (j) => S[j].time - (S[j].boundary ? lead : 0);
    let J = 0;
    while (J + 1 < S.length && at(J + 1) <= time) J++;
    let w = { [S[0].place]: 1 };
    for (let j = 1; j <= J; j++) {
      const end = j < J ? at(j + 1) : time;
      const k = blend > 0 ? smoothstep(0, blend, end - at(j)) : 1;
      const nw = {};
      for (const [p, v] of Object.entries(w)) nw[p] = v * (1 - k);
      nw[S[j].place] = (nw[S[j].place] ?? 0) + k;
      w = {};
      for (const [p, v] of Object.entries(nw)) if (v > 1e-6) w[p] = v;
    }
    return w;
  }

  /**
   * Voile (0 à 1) qui masque le changement de scène entre deux chapitres de lieux différents :
   * montée sur les veilOut dernières secondes, descente sur les veilIn premières.
   * Aucun voile aux frontières sans changement de lieu quand overlap > 0 (voir isContinuous).
   */
  veilAt(time, veilIn = this.options.veilIn, veilOut = this.options.veilOut) {
    let v = 0;
    for (let i = 1; i < this.starts.length; i++) {
      if (this.isContinuous(i)) continue; // même lieu : raccord par mouvement de caméra, sans voile
      const s = this.starts[i];
      if (time >= s - veilOut && time < s && veilOut > 0) v = Math.max(v, smoothstep(s - veilOut, s, time));
      else if (time >= s && time <= s + veilIn) v = Math.max(v, veilIn > 0 ? 1 - smoothstep(s, s + veilIn, time) : 0);
    }
    return v;
  }

  // --- Cycle de vie des chapitres ---

  /**
   * Met la scène dans l'état exact du temps courant : sort des chapitres qui ne sont plus en scène,
   * entre dans ceux qui y arrivent (événement 'beforeenter' juste avant enter), puis appelle update.
   * Appelé une fois par image.
   */
  sync(ctx) {
    const loc = this.locate(this.time);
    const present = this.presenceAt(this.time);
    const want = new Set(present.map((p) => p.index));
    for (const i of [...this._live].sort((a, b) => a - b)) {
      if (want.has(i)) continue;
      this.chapters[i].exit?.(ctx);
      this._live.delete(i);
      this._emit('exit', i);
    }
    for (const p of present) {
      if (this._live.has(p.index)) continue;
      this._emit('beforeenter', p.index);
      this.chapters[p.index].enter?.(ctx);
      this._live.add(p.index);
      this._emit('enter', p.index);
    }
    this._active = loc.index;
    for (const p of present) {
      const ch = this.chapters[p.index];
      if (p.outgoing) {
        ch.update?.(1, {
          seconds: ch.duration, duration: ch.duration, time: this.time, index: p.index,
          presence: p.presence, outgoing: true,
        }, ctx?.outgoing ?? ctx);
      } else {
        ch.update?.(loc.local, {
          seconds: loc.seconds, duration: ch.duration, time: this.time, index: p.index,
          presence: p.presence, outgoing: false,
        }, ctx);
      }
    }
    return loc;
  }

  /** Chapitres actuellement en scène (rangs). */
  get live() { return [...this._live]; }

  /** Sort de tous les chapitres en scène (fin de session). */
  release(ctx) {
    for (const i of [...this._live]) {
      this.chapters[i].exit?.(ctx);
      this._emit('exit', i);
    }
    this._live.clear();
    this._active = -1;
  }
}

/** Format mm:ss. */
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds + 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
