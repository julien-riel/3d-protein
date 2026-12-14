// Video overlay texts (capture mode, src/ui/capture.js). Same keys as fr/video.js.
export default {
  video: {
    chapterNumber: 'Chapter {n} of {total}',
    epilogue: 'Epilogue',
    epilogueWhere: 'Exocytosis, then back to the gene',
    // repères de part et d'autre de l'enveloppe nucléaire (short « noyau »)
    nucleusSide: 'Nucleus ↓',
    cytoplasmSide: 'Cytoplasm ↑',
    // repères de lieu et d'objet des shorts (origami, noyau)
    erPlace: 'Endoplasmic reticulum',
    granulePlace: 'Secretory granule',
    mrnaPointer: '← Messenger RNA',
    // mentions de temps de la vidéo, sur une ligne courte (remplacent celles du site en mode capture)
    notes: {
      timeUnquantified: 'Stylized timing',
      elongationPaused: 'Elongation paused',
      ellipsis: 'Greatly sped up',
      acceleratedEnd: 'Sped up: ending condensed',
      acceleratedSplicing: 'Sped up: {min} to {max} s per intron',
      acceleratedTravel: 'Sped up: {min} to {max} min in reality',
      ellipsisCodons: 'Codons {from} to {to} skipped (≈\u00a0{s} s)',
      conversion: 'Sped up: ½ converted in ≈\u00a0{n}\u00a0min',
      maturation: 'Sped up: ≈\u00a0{n}\u00a0h in reality',
    },
    end: {
      title: 'From DNA to\u00a0insulin', // (coupure avant « to », jamais après)
      madeWith: 'Made with Claude',
      source: 'Source code:',
      tour: 'Interactive version:',
      invite: 'Interactive version, in English and French: link in the description',
    },
  },
};
