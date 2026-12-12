// Simplifications assumées de docs/SCIENCE.md §7.1, par numéro : chapitres concernés (le premier sert de groupe ;
// aucun : toute la visite ; 'yourSequence' : mode « Ta séquence ») et source du texte affiché :
// - cheats : entrées de SCALE_CHEATS (src/molecules/scale.js), dont les textes sont déjà ceux de la colonne de
//   gauche (molecules.cheat.<id>, paramètres compris) ;
// - key : texte propre (tools.simpl.items.*) quand aucune entrée de SCALE_CHEATS ne le porte.
// Le panneau global (src/ui/reference-panels.js) y ajoute les autres simplifications des chapitres
// (chapter.cheats), chacune une seule fois. tests/reference-panels.test.js vérifie que chaque numéro de §7.1 est là.

export const YOUR_SEQUENCE_GROUP = 'yourSequence';

export const SIMPLIFICATIONS = Object.freeze([
  { n: 1, chapters: [], key: 'tools.simpl.items.crowding' },
  { n: 2, chapters: ['initiation', 'elongation', 'erTargeting'], cheats: ['noPolysome'] },
  { n: 3, chapters: [], key: 'tools.simpl.items.timeScales' },
  { n: 4, chapters: [], key: 'tools.simpl.items.spaceScales' },
  { n: 5, chapters: ['transcription'], cheats: ['transcriptionFactorsHidden'] },
  { n: 6, chapters: ['processing'], cheats: ['spliceosomeBlock'] },
  { n: 7, chapters: ['export'], cheats: ['mrnpCoil', 'exportPath'] },
  { n: 8, chapters: ['initiation'], cheats: ['initiationStylized'] },
  { n: 9, chapters: ['erTargeting'], key: 'tools.simpl.items.srpOnly' },
  { n: 10, chapters: ['folding'], cheats: ['foldingStylized'] },
  { n: 11, chapters: ['finalMaturation'], cheats: ['maturationStylized'] },
  { n: 12, chapters: ['finalMaturation'], key: 'tools.simpl.items.pcOnly' },
  { n: 13, chapters: ['folding'], cheats: ['proinsulinFold'] },
  { n: 14, chapters: ['betaCell'], cheats: ['exocytosisStylized'] },
  { n: 15, chapters: [], key: 'tools.simpl.items.colors' },
  { n: 16, chapters: [], key: 'tools.simpl.items.waterIons' },
  { n: 17, chapters: ['betaCell'], cheats: ['diveScale'] },
  { n: 18, chapters: ['betaCell', 'transcription'], cheats: ['chromatinStylized'] },
  { n: 19, chapters: ['betaCell'], cheats: ['exocytosisStylized'] },
  { n: 20, chapters: ['transcription'], cheats: ['ntpStylized'] },
  { n: 21, chapters: ['transcription'], cheats: ['transcriptionFactorsHidden'] },
  { n: 22, chapters: ['transcription'], cheats: ['capLater'] },
  { n: 23, chapters: ['transcription'], cheats: ['transcriptShort'] },
  { n: 24, chapters: ['transcription'], cheats: ['polIIStylized'] },
  { n: 25, chapters: ['betaCell'], cheats: ['crossedPore'] },
  { n: 26, chapters: ['processing'], cheats: ['processingOrder'] },
  { n: 27, chapters: ['processing'], cheats: ['spliceosomeBlock'] },
  { n: 28, chapters: ['processing'], cheats: ['cleavageStylized'] },
  { n: 29, chapters: ['export'], cheats: ['mrnpCoil'] },
  { n: 30, chapters: ['export'], cheats: ['exportPath'] },
  { n: 31, chapters: ['trnaCharging'], cheats: ['trnaChargingStylized'] },
  { n: 32, chapters: ['initiation'], cheats: ['initiationStylized'] },
  { n: 33, chapters: ['elongation'], cheats: ['elongationStylized'] },
  { n: 34, chapters: ['elongation'], cheats: ['elongationPace'] },
  { n: 35, chapters: ['erTargeting'], cheats: ['erTargetingStylized'] },
  { n: 36, chapters: ['erTargeting', 'termination'], cheats: ['translocatedLoop'] },
  { n: 37, chapters: ['termination'], cheats: ['terminationStylized'] },
  { n: 38, chapters: ['termination'], cheats: ['signalCleavageTiming'] },
  { n: 39, chapters: ['folding'], cheats: ['foldingStylized'] },
  { n: 40, chapters: ['finalMaturation'], cheats: ['maturationStylized'] },
  { n: 41, chapters: [YOUR_SEQUENCE_GROUP], key: 'tools.simpl.items.yourSequence' },
].map((s) => Object.freeze({ ...s, chapters: Object.freeze(s.chapters), cheats: s.cheats ? Object.freeze(s.cheats) : undefined })));

/**
 * Groupes du panneau global : 'all' (toute la visite), puis les chapitres dans l'ordre du récit, puis « Ta
 * séquence ». Chaque groupe : { id, chapter (rang ou −1), items: [{ cheat | key, chapters (ids), sources (n°) }] }.
 * Un texte n'apparaît qu'une fois, dans le premier chapitre qui le cite ; `chapters` liste tous ceux qu'il concerne.
 * @param {Array<{ id: string, cheats?: string[] }>} chapterList  chapitres dans l'ordre (ids et cheats)
 */
export function simplificationGroups(chapterList) {
  const order = chapterList.map((c) => c.id);
  const items = new Map(); // clé du texte -> item
  const add = (textKey, base, chapters, n) => {
    let it = items.get(textKey);
    if (!it) { it = { ...base, chapters: [], sources: [] }; items.set(textKey, it); }
    for (const c of chapters) if (!it.chapters.includes(c)) it.chapters.push(c);
    if (n != null && !it.sources.includes(n)) it.sources.push(n);
  };
  for (const s of SIMPLIFICATIONS) {
    if (s.key) add(`k:${s.key}`, { key: s.key }, s.chapters, s.n);
    for (const c of s.cheats ?? []) add(`c:${c}`, { cheat: c }, s.chapters, s.n);
  }
  // autres simplifications des chapitres (colonne de gauche)
  chapterList.forEach((c) => { for (const id of c.cheats ?? []) add(`c:${id}`, { cheat: id }, [c.id], null); });
  const rank = (id) => (id === YOUR_SEQUENCE_GROUP ? order.length : order.indexOf(id));
  for (const it of items.values()) it.chapters.sort((a, b) => rank(a) - rank(b));
  const groups = [{ id: 'all', chapter: -1, items: [] }, ...order.map((id, i) => ({ id, chapter: i, items: [] })), { id: YOUR_SEQUENCE_GROUP, chapter: -1, items: [] }];
  const byId = new Map(groups.map((g) => [g.id, g]));
  for (const it of items.values()) {
    const g = it.chapters.length ? byId.get(it.chapters[0]) : byId.get('all');
    g.items.push(it);
  }
  // §7.1 d'abord, dans l'ordre des numéros ; puis les autres, dans l'ordre des chapitres
  for (const g of groups) g.items.sort((a, b) => (a.sources[0] ?? 1e9) - (b.sources[0] ?? 1e9));
  return groups.filter((g) => g.items.length);
}
