// Régions du peptide signal de la préproinsuline (aa 1–24, UniProt P01308), numérotation de la préproinsuline.
// docs/SCIENCE.md §3 étape 6 : région n M1–R6 (Arg6 chargée), région h L7–W17 (LLPLLALLALW, hydrophobe),
// région c G18–A24 (AAA en −3 à −1, coupure après Ala24). Bornes : découpage du dossier (non vérifié).
export const SIGNAL_REGIONS = Object.freeze({
  n: Object.freeze({ from: 1, to: 6 }),
  h: Object.freeze({ from: 7, to: 17 }),
  c: Object.freeze({ from: 18, to: 24 }),
});
