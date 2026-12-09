// Les 20 acides aminés standard : codes, classe physico-chimique, clé i18n du nom.
// Les classes reprennent exactement docs/DIRECTION-ARTISTIQUE.md §2.5 (lentille « chimie ») :
//   hydrophobe (A V L I M F W P G), polaire non chargé (S T N Q Y),
//   basique + (K R H), acide − (D E), cystéine (C).
// Aucune couleur ici : la couleur d'une classe se demande à src/style/ par son identifiant.

/**
 * Identifiants des classes, dans l'ordre de la légende de DIRECTION-ARTISTIQUE.md §2.5.
 * moreKey : texte « aller plus loin » de la classe, ou null (précision sur l'histidine, SCIENCE.md §2.4).
 */
export const AA_CLASSES = Object.freeze([
  Object.freeze({ id: 'hydrophobic', key: 'data.aaClass.hydrophobic', moreKey: null }),
  Object.freeze({ id: 'polar', key: 'data.aaClass.polar', moreKey: null }),
  Object.freeze({ id: 'basic', key: 'data.aaClass.basic', moreKey: 'data.aaClass.basicMore' }),
  Object.freeze({ id: 'acidic', key: 'data.aaClass.acidic', moreKey: null }),
  Object.freeze({ id: 'cysteine', key: 'data.aaClass.cysteine', moreKey: null }),
]);

// [code 1, code 3, classe]
const TABLE = [
  ['A', 'Ala', 'hydrophobic'],
  ['R', 'Arg', 'basic'],
  ['N', 'Asn', 'polar'],
  ['D', 'Asp', 'acidic'],
  ['C', 'Cys', 'cysteine'],
  ['Q', 'Gln', 'polar'],
  ['E', 'Glu', 'acidic'],
  ['G', 'Gly', 'hydrophobic'],
  ['H', 'His', 'basic'],
  ['I', 'Ile', 'hydrophobic'],
  ['L', 'Leu', 'hydrophobic'],
  ['K', 'Lys', 'basic'],
  ['M', 'Met', 'hydrophobic'],
  ['F', 'Phe', 'hydrophobic'],
  ['P', 'Pro', 'hydrophobic'],
  ['S', 'Ser', 'polar'],
  ['T', 'Thr', 'polar'],
  ['W', 'Trp', 'hydrophobic'],
  ['Y', 'Tyr', 'polar'],
  ['V', 'Val', 'hydrophobic'],
];

/** Les 20 acides aminés, par ordre alphabétique du code 3 lettres. */
export const AMINO_ACIDS = Object.freeze(
  TABLE.map(([code1, code3, aaClass]) =>
    Object.freeze({
      code1,
      code3,
      class: aaClass,
      classKey: `data.aaClass.${aaClass}`,
      nameKey: `data.aa.${code3.toLowerCase()}`,
    }),
  ),
);

const BY_CODE1 = new Map(AMINO_ACIDS.map((a) => [a.code1, a]));
const BY_CODE3 = new Map(AMINO_ACIDS.map((a) => [a.code3.toLowerCase(), a]));

/** Clé i18n du libellé « stop » (pas un acide aminé). */
export const STOP_KEY = 'data.aa.stop';

/** Acide aminé par code 1 ou 3 lettres (casse indifférente) ; null si inconnu ou stop. */
export function aminoAcid(code) {
  if (typeof code !== 'string') return null;
  if (code.length === 1) return BY_CODE1.get(code.toUpperCase()) ?? null;
  return BY_CODE3.get(code.toLowerCase()) ?? null;
}

/** Classe physico-chimique d'un acide aminé (identifiant), ou null. */
export function aminoAcidClass(code) {
  return aminoAcid(code)?.class ?? null;
}
