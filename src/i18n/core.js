// Cœur de l'internationalisation : fusion des dictionnaires, recherche de clé, interpolation.
// Module pur (sans DOM) : utilisé par src/i18n/index.js et par les tests sous Node.

export const LANGS = ['fr', 'en'];
export const DEFAULT_LANG = 'fr';

/** Aplatit { a: { b: 'x' } } en { 'a.b': 'x' }. Les feuilles doivent être des chaînes. */
export function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

/**
 * Fusionne plusieurs dictionnaires d'une même langue.
 * @param {Array<{name: string, dict: object}>} sources
 * @returns {{ map: Map<string, string>, collisions: string[] }}
 */
export function mergeDictionaries(sources) {
  const map = new Map();
  const origin = new Map();
  const collisions = [];
  for (const { name, dict } of sources) {
    for (const [k, v] of Object.entries(flatten(dict))) {
      if (map.has(k)) collisions.push(`${k} (${origin.get(k)} / ${name})`);
      map.set(k, v);
      origin.set(k, name);
    }
  }
  return { map, collisions };
}

/** Remplace {nom} par params.nom ; notation de séquence (« 3′-UUC-5′ ») jamais coupée en fin de ligne. */
export function interpolate(str, params) {
  if (typeof str !== 'string') return str;
  return keepSequences(params ? str.replace(/\{(\w+)\}/g, (m, k) => (params[k] ?? m)) : str);
}

// « 5′-AUG-3′ » : gluon de mot (U+2060, invisible) de part et d'autre de chaque tiret : le navigateur ne coupe
// plus la notation après un tiret (revue D5, 227 s)
const SEQUENCE_NOTATION = /([35]′)-([A-Za-z…]+)-([35]′)/g;
const WJ = '\u2060';
export const keepSequences = (s) => (s.includes('′-') ? s.replace(SEQUENCE_NOTATION, `$1${WJ}-${WJ}$2${WJ}-${WJ}$3`) : s);

// Typographie française, à l'affichage : espace fine insécable (U+202F) avant ; ? ! et à l'intérieur des guillemets,
// espace insécable (U+00A0) avant le deux-points. Seule une espace déjà présente est remplacée (« 2:1 », 285:7847,
// URL, heures restent tels quels) ; appliquée au modèle avant l'interpolation : paramètres (séquences) intacts.
const SP = '[ \u00A0\u202F]';
const FR_RULES = [
  [new RegExp(`${SP}+([;?!])`, 'g'), '\u202F$1'],
  [new RegExp(`${SP}+:`, 'g'), '\u00A0:'],
  [new RegExp(`«${SP}*`, 'g'), '«\u202F'],
  [new RegExp(`${SP}*»`, 'g'), '\u202F»'],
];
export function frenchTypography(s) {
  if (typeof s !== 'string') return s;
  for (const [re, by] of FR_RULES) s = s.replace(re, by);
  return s;
}
const typeset = (lang, s) => (lang === 'fr' ? frenchTypography(s) : s);

/** Paramètres d'un texte : les nombres passent par `fmt` (format de la langue), le reste est gardé tel quel
 * (une plage « 1–6 » n'est pas un nombre). */
export function formatParams(params, fmt) {
  return Object.fromEntries(Object.entries(params ?? {}).map(([k, v]) => [k, typeof v === 'number' ? fmt(v) : String(v)]));
}

/**
 * Forme du pluriel d'un nombre : 'one' ou 'other'. Français : 0 et 1 au singulier ; anglais : 1 seulement.
 */
export function pluralForm(lang, n) {
  const a = Math.abs(Number(n));
  return (lang === 'fr' ? a < 2 : a === 1) ? 'one' : 'other';
}

/** Contenu d'un module de dictionnaire : export par défaut, sinon réunion des exports nommés. */
export function moduleDict(mod) {
  if (mod?.default && typeof mod.default === 'object') return mod.default;
  const out = {};
  for (const [k, v] of Object.entries(mod ?? {})) if (k !== 'default' && v && typeof v === 'object') Object.assign(out, v);
  return out;
}

/**
 * Langue initiale : ?lang= l'emporte, puis la langue mémorisée, puis celle du navigateur.
 */
export function detectLang({ search = '', stored = null, languages = [] } = {}) {
  const q = new URLSearchParams(search).get('lang');
  if (LANGS.includes(q)) return q;
  if (LANGS.includes(stored)) return stored;
  for (const l of languages) {
    const base = String(l).toLowerCase().slice(0, 2);
    if (LANGS.includes(base)) return base;
  }
  return DEFAULT_LANG;
}

/**
 * Crée une instance i18n.
 * @param {Record<string, Map<string,string>>} maps  une table par langue
 */
export function createI18n(maps, lang = DEFAULT_LANG) {
  let current = LANGS.includes(lang) ? lang : DEFAULT_LANG;
  const listeners = new Set();
  return {
    t(key, params) {
      const own = maps[current]?.get(key);
      const v = own ?? maps[DEFAULT_LANG]?.get(key);
      return v === undefined ? key : interpolate(typeset(own === undefined ? DEFAULT_LANG : current, v), params);
    },
    has(key) { return maps[current]?.has(key) ?? false; },
    /** Texte d'une clé dans une langue donnée (glossaire bilingue), sans changer de langue. */
    tIn(lang, key, params) {
      const v = maps[lang]?.get(key);
      return v === undefined ? key : interpolate(typeset(lang, v), params);
    },
    /** Texte accordé au nombre n : clé `${key}.one` ou `${key}.other` ; {n} reçoit fmt(n) (format de la langue). */
    tn(key, n, params = {}, fmt = String) {
      const k = `${key}.${pluralForm(current, n)}`;
      const own = maps[current]?.get(k);
      const v = own ?? maps[DEFAULT_LANG]?.get(k);
      return v === undefined ? k : interpolate(typeset(own === undefined ? DEFAULT_LANG : current, v), { ...params, n: fmt(n) });
    },
    getLang: () => current,
    setLang(l) {
      if (!LANGS.includes(l) || l === current) return;
      current = l;
      for (const fn of listeners) fn(current);
    },
    onLangChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
