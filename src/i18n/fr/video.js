// Textes des incrustations de la vidéo (mode capture, src/ui/capture.js). Mêmes clés que en/video.js.
export default {
  video: {
    chapterNumber: 'Chapitre {n} sur {total}',
    epilogue: 'Épilogue',
    epilogueWhere: 'Exocytose, puis retour au gène',
    // repères de part et d'autre de l'enveloppe nucléaire (short « noyau »)
    nucleusSide: 'Noyau ↓',
    cytoplasmSide: 'Cytoplasme ↑',
    // repères de lieu et d'objet des shorts (origami, noyau)
    erPlace: 'Réticulum endoplasmique',
    granulePlace: 'Granule de sécrétion',
    mrnaPointer: '← ARN messager',
    // mentions de temps de la vidéo, sur une ligne courte (remplacent celles du site en mode capture)
    notes: {
      timeUnquantified: 'Temps stylisé',
      elongationPaused: 'Élongation en pause',
      ellipsis: 'Très accéléré',
      acceleratedEnd: 'Accéléré : fin condensée',
      acceleratedSplicing: 'Accéléré : {min} à {max} s par intron',
      acceleratedTravel: 'Accéléré : {min} à {max} min en réalité',
      ellipsisCodons: 'Codons {from} à {to} sautés (≈\u00a0{s} s)',
      conversion: 'Accéléré : ½ convertie en ≈\u00a0{n}\u00a0min',
      maturation: 'Accéléré : ≈\u00a0{n}\u00a0h en réalité',
    },
    end: {
      title: 'De l’ADN à\u00a0l’insuline', // (coupure avant « à », jamais après)
      madeWith: 'Fait avec Claude',
      source: 'Code source :',
      tour: 'Version interactive :',
      invite: 'Version interactive, en français et en anglais : lien dans la description',
    },
  },
};
