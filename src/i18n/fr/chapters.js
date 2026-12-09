// Textes des chapitres, en français. Mêmes clés que en/chapters.js.
// « essential » : phrase tirée de docs/SCIENCE.md (rubriques « À retenir (lycée) ») ;
// « more » : volet « aller plus loin ». Termes conformes au glossaire (SCIENCE.md §8).
// chapters.actors.* : fiches des formes provisoires (nom et définition du glossaire).
export default {
  chapters: {
    betaCell: {
      title: 'La cellule β',
      where: 'Vue d’ensemble de la cellule β',
      essential: 'La cellule β détecte une glycémie élevée. Elle libère l’insuline déjà stockée et relance la fabrication pour reconstituer ses stocks.',
      more: 'À court terme, le glucose augmente surtout la traduction des ARNm d’insuline déjà présents ; la quantité d’ARNm n’augmente qu’à plus long terme. La cellule β humaine exprime surtout GLUT1 et GLUT3, pas GLUT2 comme chez la souris.',
    },
    transcription: {
      title: 'Transcription',
      where: 'Noyau',
      essential: 'Un seul brin d’ADN sert de modèle, le brin matrice. L’ARN est construit de 5′ vers 3′ avec A, U, G et C.',
      more: 'La polymérase lit le brin matrice de 3′ vers 5′ et synthétise l’ARN de 5′ vers 3′, complémentaire et antiparallèle au brin matrice. L’ARN a donc la séquence du brin codant, avec U à la place de T.',
    },
    processing: {
      title: 'Maturation du pré-ARNm',
      where: 'Noyau',
      essential: 'Le pré-ARNm est modifié avant de quitter le noyau. Il reçoit une coiffe en 5′ et une queue poly(A) en 3′, et ses introns sont retirés pour ne garder que les exons.',
      more: 'L’intron n’est pas découpé par des « ciseaux » isolés : il est excisé sous forme de lasso par le splicéosome. Coiffe, épissage et queue poly(A) se font pendant que la polymérase transcrit.',
    },
    export: {
      title: 'Export par le pore nucléaire',
      where: 'Pore nucléaire',
      essential: 'Seul l’ARNm sort du noyau, par les pores nucléaires. L’ADN ne sort jamais.',
      more: 'L’ARNm traverse le pore empaqueté en ribonucléoprotéine compacte (mRNP), pas nu et étiré. Le récepteur d’export NXF1–NXT1 lui fait franchir le pore, indépendamment de Ran-GTP.',
    },
    trnaCharging: {
      title: 'Charge des ARNt',
      where: 'Cytoplasme',
      essential: 'Chaque ARNt porte un acide aminé précis à une extrémité et un anticodon à l’autre. C’est l’enzyme (aminoacyl-ARNt synthétase), et non le ribosome, qui associe le bon acide aminé au bon ARNt.',
      more: 'L’ARNt a une forme en L en 3D, pas une forme en trèfle plate : le trèfle est une représentation 2D des appariements. L’anticodon et l’acide aminé sont aux deux extrémités opposées du L.',
    },
    initiation: {
      title: 'Initiation de la traduction',
      where: 'Cytoplasme',
      essential: 'Le ribosome lit l’ARNm par codons de 3 nucléotides, de 5′ vers 3′.',
      more: 'La petite sous-unité balaie la région non traduite de 5′ vers 3′ jusqu’au premier AUG ; la grande sous-unité s’associe alors, avec l’ARNt initiateur (Met-ARNtᵢ) dans le site P.',
    },
    elongation: {
      title: 'Élongation',
      where: 'Cytoplasme',
      essential: 'Chaque codon est reconnu par l’anticodon d’un ARNt chargé. La protéine se construit de l’extrémité N vers l’extrémité C, du premier AUG jusqu’au codon stop.',
      more: 'La liaison peptidique est catalysée par l’ARN ribosomique : le ribosome est un ribozyme. De nombreux ARNt incorrects sont essayés et rejetés avant que le bon soit accepté.',
    },
    erTargeting: {
      title: 'Adressage au RE',
      where: 'Membrane du RE',
      essential: 'L’insuline doit sortir de la cellule. Le début de la protéine porte une « étiquette d’adresse », le peptide signal, qui conduit le ribosome jusqu’au RE.',
      more: 'La voie de la SRP, pendant la traduction, n’est pas la seule : une partie des préproinsulines entre dans le RE après la traduction, par une voie qui dépend de Sec62.',
    },
    termination: {
      title: 'Terminaison',
      where: 'Réticulum endoplasmique',
      essential: 'Aucun ARNt ne reconnaît le codon stop. La chaîne traverse la membrane par un canal protéique (Sec61), puis l’étiquette est coupée.',
      more: 'Le codon stop est reconnu par un facteur de terminaison protéique, eRF1. Le peptide signal est coupé côté lumière du RE par la signal peptidase, jamais par le ribosome : il reste la proinsuline.',
    },
    folding: {
      title: 'Repliement',
      where: 'Lumière du RE',
      essential: 'La chaîne se replie en 3D dans le RE. Des ponts disulfure entre cystéines verrouillent la forme.',
      more: 'Trois ponts disulfure se forment, B7–A7, B19–A20 et A6–A11, avec l’aide de la PDI. Aucune structure de la proinsuline native n’existe : le repliement montré est stylisé.',
    },
    finalMaturation: {
      title: 'Maturation finale',
      where: 'Golgi et granules de sécrétion',
      essential: 'La proinsuline est emballée dans des granules. Des enzymes y découpent le peptide C et laissent les chaînes A et B reliées par leurs ponts disulfure : c’est l’insuline.',
      more: 'Chez l’humain, PC1/3 coupe aux deux jonctions, B/C d’abord puis C/A, et la carboxypeptidase E retire ensuite les acides aminés basiques. PC2, enzyme du modèle des rongeurs, est contestée chez l’humain.',
    },

    // Fiches des formes provisoires (glossaire, SCIENCE.md §8).
    actors: {
      secretoryGranule: {
        name: 'Granule de sécrétion',
        summary: 'Vésicule (≈ 300 nm) où l’insuline est maturée et stockée.',
      },
      nucleus: {
        name: 'Noyau',
        summary: 'Compartiment qui contient l’ADN. Seul l’ARNm en sort, par les pores nucléaires ; l’ADN ne sort jamais.',
      },
      rnaPolII: {
        name: 'ARN polymérase II',
        summary: 'Enzyme à 12 sous-unités qui transcrit les gènes codant des protéines.',
        more: 'Elle lit le brin matrice de 3′ vers 5′ et synthétise l’ARN de 5′ vers 3′.',
      },
      templateStrand: {
        name: 'Brin matrice',
        summary: 'Brin d’ADN lu par l’ARN polymérase ; l’ARN lui est complémentaire.',
      },
      codingStrand: {
        name: 'Brin codant',
        summary: 'Brin d’ADN de même séquence que l’ARNm (T à la place de U).',
      },
      preMrna: {
        name: 'Pré-ARNm (transcrit primaire)',
        summary: 'ARN tout juste transcrit, contenant encore les introns.',
      },
      mrna: {
        name: 'ARN messager (ARNm)',
        summary: 'Copie d’un gène, maturée, lue par les ribosomes.',
      },
      nuclearPore: {
        name: 'Pore nucléaire',
        summary: 'Grand complexe protéique de l’enveloppe nucléaire, porte d’entrée et de sortie du noyau.',
        more: 'Son nom précis est « complexe du pore nucléaire ». Un ARNm le traverse en environ 180 ms.',
      },
      nuclearEnvelope: {
        name: 'Enveloppe nucléaire',
        summary: 'Double membrane qui entoure le noyau ; les pores nucléaires la traversent.',
      },
      trna: {
        name: 'ARN de transfert (ARNt)',
        summary: 'ARN en forme de L qui apporte un acide aminé au ribosome.',
        more: 'L’anticodon et l’acide aminé sont aux deux extrémités opposées du L.',
      },
      ribosome40S: {
        name: 'Ribosome, petite sous-unité (40S)',
        summary: 'Machine d’ARN et de protéines (sous-unités 40S + 60S = 80S) qui traduit l’ARNm.',
      },
      ribosome60S: {
        name: 'Ribosome, grande sous-unité (60S)',
        summary: 'Machine d’ARN et de protéines (sous-unités 40S + 60S = 80S) qui traduit l’ARNm.',
      },
      srp: {
        name: 'Particule de reconnaissance du signal (SRP)',
        summary: 'Complexe d’ARN et de protéines qui reconnaît le peptide signal et conduit le ribosome au RE.',
      },
      sec61: {
        name: 'Translocon Sec61',
        summary: 'Canal protéique de la membrane du RE par lequel passe la chaîne naissante.',
      },
      erMembrane: {
        name: 'Réticulum endoplasmique rugueux (RER)',
        summary: 'Réseau de membranes couvert de ribosomes, lieu d’entrée des protéines sécrétées.',
      },
      signalPeptide: {
        name: 'Peptide signal',
        summary: 'Séquence N-terminale qui adresse une protéine au réticulum endoplasmique.',
      },
      chainB: {
        name: 'Chaîne B',
        summary: 'L’une des deux chaînes de l’insuline mature (30 acides aminés).',
      },
      chainA: {
        name: 'Chaîne A',
        summary: 'L’une des deux chaînes de l’insuline mature (21 acides aminés).',
      },
      cPeptide: {
        name: 'Peptide C',
        summary: 'Segment de 31 acides aminés excisé de la proinsuline et co-sécrété avec l’insuline.',
        more: 'Il est libéré en quantité équimolaire avec l’insuline : c’est pourquoi il sert de marqueur clinique de la sécrétion.',
      },
      golgi: {
        name: 'Appareil de Golgi',
        summary: 'Empilement de citernes qui modifie et trie les protéines.',
      },
    },
  },
};
