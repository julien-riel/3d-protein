// Liste ordonnée des chapitres du récit (docs/CONCEPTION.md §2) : identifiant, durée par défaut, lieu.
// Module pur, importable sous Node (tests). Un fichier de chapitre peut surcharger durée et lieu.
// Lieux : nucleus, pore, cytoplasm, erLumen, golgi, granule (voir src/style/palette.js, PLACES).
export const CHAPTER_MANIFEST = [
  { id: 'betaCell', duration: 24, place: 'cytoplasm' },
  { id: 'transcription', duration: 30, place: 'nucleus' },
  { id: 'processing', duration: 26, place: 'nucleus' },
  { id: 'export', duration: 22, place: 'pore' },
  { id: 'trnaCharging', duration: 28, place: 'cytoplasm' },
  { id: 'initiation', duration: 31, place: 'cytoplasm' },
  { id: 'elongation', duration: 54, place: 'cytoplasm' },
  { id: 'erTargeting', duration: 44, place: 'cytoplasm' },
  // La terminaison a lieu dans le ribosome, côté cytosol contre le RE ; seule la coupure du peptide signal
  // par la signal peptidase se passe côté lumière (docs/SCIENCE.md §3 étapes 5c et 6).
  { id: 'termination', duration: 58, place: [[0, 'cytoplasm'], [0.61, 'erLumen']] },
  { id: 'folding', duration: 45, place: 'erLumen' },
  { id: 'finalMaturation', duration: 97, place: [[0, 'golgi'], [35 / 97, 'granule']] },
];

/** Entrée du manifeste pour un identifiant (copie). */
export function manifestEntry(id) {
  const e = CHAPTER_MANIFEST.find((c) => c.id === id);
  if (!e) throw new Error(`Chapitre inconnu : ${id}`);
  return { ...e };
}
