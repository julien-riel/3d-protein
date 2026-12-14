// Internationalisation FR/EN.
//
// API :
//   t(clé, params)       texte de la clé dans la langue courante ; {nom} remplacé par params.nom.
//                        Clé absente : la clé elle-même est renvoyée (les tests garantissent la parité).
//   has(clé)             la clé existe-t-elle dans la langue courante ?
//   setAliases(table)    clé → autre clé (mode capture : mentions de temps courtes) ; null pour aucune
//   tIn(langue, clé)     texte de la clé dans une langue donnée (glossaire bilingue)
//   getLang()            'fr' | 'en'
//   setLang(lang)        change de langue : mémorise, met à jour <html lang>, ?lang= et les éléments [data-i18n]
//   onLangChange(fn)     fn(lang) à chaque changement ; renvoie une fonction de désabonnement
//   applyDom(racine)     remplit les éléments marqués data-i18n, data-i18n-aria-label, data-i18n-title
//
// Dictionnaires : tous les fichiers src/i18n/fr/*.js et src/i18n/en/*.js sont chargés et fusionnés
// par langue (ui.js, chapters.js, data.js…). Chaque fichier exporte par défaut un objet imbriqué
// dont les feuilles sont des chaînes ; une clé est le chemin pointé : { ui: { play: '…' } } => 'ui.play'.
// Espaces de noms : ui.* (interface), chapters.* (récit) ; data.js choisit le sien, sans recouvrement.
import { LANGS, mergeDictionaries, moduleDict, createI18n, detectLang } from './core.js';

const modules = import.meta.glob(['./fr/*.js', './en/*.js'], { eager: true });

const sources = { fr: [], en: [] };
for (const [path, mod] of Object.entries(modules)) {
  const m = path.match(/^\.\/(fr|en)\/(.+)\.js$/);
  if (m) sources[m[1]].push({ name: m[2], dict: moduleDict(mod) });
}
const maps = {};
for (const l of LANGS) maps[l] = mergeDictionaries(sources[l]).map;

const STORAGE_KEY = 'insuline.lang';
function readStored() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}

const initial = typeof window === 'undefined' ? 'fr' : detectLang({
  search: location.search, stored: readStored(), languages: navigator.languages ?? [navigator.language],
});
const i18n = createI18n(maps, initial);

// substitutions de clés (mode capture seulement : mentions de temps courtes) ; vide sur le site
let aliases = null;
export const t = (key, params) => i18n.t(aliases?.[key] ?? key, params);
/** Remplace des clés par d'autres pour tout l'affichage (mode capture) ; null : aucune. */
export function setAliases(map) { aliases = map; }
export const has = i18n.has;
export const tIn = i18n.tIn;
/** Texte accordé au nombre n (clés .one / .other), n mis en forme selon la langue. */
export const tn = (key, n, params) => i18n.tn(key, n, params, (x) => formatNumber(x));
export const getLang = i18n.getLang;
export const onLangChange = i18n.onLangChange;

export function setLang(lang) {
  if (!LANGS.includes(lang)) return;
  try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* stockage indisponible */ }
  const url = new URL(location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);
  }
  i18n.setLang(lang);
}

/** Remplit les textes marqués dans le DOM. */
export function applyDom(root = document) {
  document.documentElement.lang = getLang();
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-aria-label]')) el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.setAttribute('title', t(el.dataset.i18nTitle));
}

/** Nombre formaté selon la langue courante (0,5 / 0.5). */
export function formatNumber(n, options) {
  return new Intl.NumberFormat(getLang(), options).format(n);
}

onLangChange(() => applyDom());
