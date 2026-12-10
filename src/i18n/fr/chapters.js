// Textes des chapitres, en français. Mêmes clés que en/chapters.js.
// « essential » : phrase tirée de docs/SCIENCE.md (rubriques « À retenir (lycée) ») ;
// « more » : volet « aller plus loin ». Termes conformes au glossaire (SCIENCE.md §8).
// chapters.actors.* : fiches des formes provisoires (nom et définition du glossaire).
export default {
  chapters: {
    betaCell: {
      title: 'La cellule β',
      where: 'Cellule β, jusqu’au noyau',
      essential: 'La cellule β détecte une glycémie élevée. Elle libère l’insuline déjà stockée et relance la fabrication pour reconstituer ses stocks.',
      more: 'À court terme, le glucose augmente surtout la traduction des ARNm d’insuline déjà présents (environ ×6 en une heure, îlots de rat). Dès la première heure, il accélère aussi la transcription du gène INS (îlots humains) ; mais l’ARNm mature, abondant et durable, n’augmente qu’après environ deux jours (48 h, îlots humains). La libération elle-même suit une chaîne : le glucose est métabolisé, l’ATP augmente, des canaux K_ATP se ferment, la membrane se dépolarise, le Ca²⁺ entre et déclenche l’exocytose. Les granules les plus récents sont libérés de préférence aux plus anciens (îlots de rat). Une cellule β peut fabriquer environ 6 000 molécules de préproinsuline par seconde (valeur citée par une revue). Dans la cellule β humaine, GLUT1 et GLUT3 semblent plus importants que GLUT2, le transporteur principal chez la souris. Le gène INS est porté par le brin − du chromosome 11 : il est montré ici dans son propre sens, de 5′ vers 3′.',
      beats: {
        cell: { title: 'La cellule β', text: 'Une cellule β d’un îlot de Langerhans, vue en coupe : le noyau, le réticulum endoplasmique, l’appareil de Golgi et les granules de sécrétion qui stockent l’insuline.' },
        release: { title: 'La glycémie s’élève', text: 'Quand la glycémie s’élève, la cellule β libère d’abord l’insuline déjà stockée : des granules fusionnent avec la membrane plasmique et déversent leur contenu (exocytose).' },
        restock: { title: 'Reconstituer les stocks', text: 'Puis elle reconstitue ses stocks : dans l’heure, elle traduit davantage les ARNm d’insuline déjà présents ; en quelques heures, de nouveaux granules se forment près de l’appareil de Golgi et mûrissent.' },
        nucleus: { title: 'Vers le noyau', text: 'La fabrication commence par un gène, dans le noyau. Dès la première heure, le glucose accélère aussi la transcription du gène INS, même si ces nouveaux ARN ne servent que plus tard. Plongeons à travers l’enveloppe nucléaire : l’ADN, lui, ne quitte jamais le noyau.' },
        chromatin: { title: 'La chromatine', text: 'Dans le noyau, l’ADN est associé à des protéines : c’est la chromatine. Ses perles, les nucléosomes, mesurent environ {d} nm (valeur de manuel) et portent chacune {bp} pb d’ADN enroulées autour de leur cœur d’histones.' },
        gene: { title: 'Le gène INS', text: 'Voici le début du gène INS, sur le bras court du chromosome {chr} (bande {band}). Juste avant lui, le promoteur et sa boîte TATA : c’est là que la transcription va commencer.' },
      },
      labels: {
        gene: 'Gène INS',
        newGranules: 'Granules neufs',
      },
    },
    transcription: {
      title: 'Transcription',
      where: 'Noyau',
      essential: 'Un seul brin d’ADN sert de modèle, le brin matrice. L’ARN est construit de 5′ vers 3′ avec A, U, G et C.',
      more: 'La polymérase lit le brin matrice de 3′ vers 5′ et synthétise l’ARN de 5′ vers 3′, complémentaire et antiparallèle au brin matrice. L’ARN a donc la séquence du brin codant, avec U à la place de T. En réalité, des facteurs généraux de transcription (dont la TBP, fixée sur la boîte TATA, et TFIIH, qui ouvre l’ADN) installent la polymérase sur le promoteur. Elle avance d’environ 8 à 40 nucléotides par seconde (mesuré dans des cellules de souris) : le gène INS (1 431 pb) est transcrit en 40 s à 3 min environ.',
      beats: {
        promoter: { title: 'Le promoteur', text: 'L’ARN polymérase II se place sur le promoteur, au départ du gène : la boîte TATA est vers {tata}, et l’ARN commencera au +1.' },
        open: { title: 'L’ADN s’ouvre', text: 'La double hélice s’ouvre sur quelques paires de bases : c’est la bulle de transcription. Un seul brin, le brin matrice, sert de modèle.' },
        pairing: { title: 'Une base à la fois', text: 'Un nucléotide libre (NTP) est ajouté s’il est complémentaire de la base du brin matrice : U en face de A, A en face de T, G en face de C, C en face de G. L’ARN s’allonge par son extrémité 3′.' },
        elongate: { title: 'L’élongation', text: 'La polymérase avance vers l’extrémité 5′ du brin matrice. Derrière elle, l’ADN se referme : seul un court hybride ARN-ADN de {hybrid} pb reste dans le site actif, et l’ARN sort par un canal.' },
        transcript: { title: 'Le transcrit', text: 'L’ARN naissant a la séquence du brin codant, avec U à la place de T : l’exon 1 ({exon} nt), puis le début de l’intron 1, qui commence par {donor}. C’est un pré-ARNm, pas encore l’ARNm mature.' },
      },
      seq: { rna: 'ARN naissant' },
      labels: { templateRead: 'Brin matrice · lu 3′ → 5′' },
    },
    processing: {
      title: 'Maturation du pré-ARNm',
      where: 'Noyau',
      essential: 'Le pré-ARNm est modifié avant de quitter le noyau. Il reçoit une coiffe en 5′ et une queue poly(A) en 3′, et ses introns sont retirés pour ne garder que les exons.',
      more: 'L’intron n’est pas découpé par des « ciseaux » isolés : il est excisé sous forme de lasso par le splicéosome. Coiffe, épissage et queue poly(A) se font en grande partie pendant que la polymérase transcrit.',
      beats: {
        cap: { title: 'La coiffe 5′', text: 'Une coiffe (une guanosine méthylée) est posée à l’extrémité 5′ du transcrit dès qu’il atteint {min} à {max} nucléotides. Elle protège l’ARN, aide à son export et servira à démarrer la traduction.' },
        transcribe: { title: 'Le pré-ARNm complet', text: 'La Pol II transcrit le gène jusqu’au bout : de la coiffe au site de poly(A), le pré-ARNm compte {gene} nucléotides ; la Pol II continue au-delà. Il contient les exons et {introns} introns (raccourcis à l’écran).' },
        intron1: { title: 'L’épissage de l’intron 1', text: 'Le splicéosome reconnaît les bornes de l’intron : {donor} au début, {acceptor} à la fin, et un A, le point de branchement. Ce A attaque le début de l’intron, qui se referme en lasso ; puis l’exon 1 se soude à l’exon 2 et le lasso est libéré. Cet intron est dans la 5′UTR : il ne coupe aucune partie codante.' },
        intron2: { title: 'L’intron 2', text: 'Même mécanisme pour l’intron 2 ({length} nucléotides en réalité) : il coupe le codon {codon} ({codonRna}), dans le peptide C ; il part en lasso, et l’exon 2 se soude à l’exon 3. Chaque intron est retiré par son propre splicéosome.' },
        cleavage: { title: 'La coupure en 3′', text: 'Le signal {signal} est suivi d’une coupure {after} nucléotides plus loin : le pré-ARNm se détache de la Pol II, qui continue de transcrire sur une certaine distance, puis quitte l’ADN ; l’ARN produit au-delà du site est dégradé.' },
        polyA: { title: 'La queue poly(A)', text: 'Une poly(A) polymérase ajoute une longue suite de A à l’extrémité 3′ : la queue poly(A), d’environ {real} A à l’ajout (raccourcie à l’écran).' },
        mature: { title: 'L’ARNm mature', text: 'L’ARNm mature est prêt : de la coiffe 5′ à la queue poly(A) 3′, il ne garde que les exons soudés ({length} nucléotides). Il est toujours dans le noyau.' },
      },
      labels: { cleavageSite: 'Site de clivage' },
    },
    export: {
      title: 'Export par le pore nucléaire',
      where: 'Noyau, puis pore nucléaire',
      essential: 'L’ADN ne sort jamais du noyau : c’est une copie du gène, l’ARNm, qui en sort par les pores nucléaires.',
      more: 'L’ARNm traverse le pore empaqueté en ribonucléoprotéine compacte (mRNP), pas nu et étiré. Le récepteur d’export NXF1–NXT1 lui fait franchir le pore, indépendamment de Ran-GTP.',
      beats: {
        mrnp: { title: 'Une particule compacte', text: 'L’ARNm mature ne voyage pas nu : il s’enroule avec des protéines en une ribonucléoprotéine compacte, la mRNP. Le récepteur d’export NXF1–NXT1 s’y fixe.' },
        travel: { title: 'Au hasard dans le noyau', text: 'La mRNP quitte le gène et diffuse au hasard dans le nucléoplasme jusqu’à rencontrer un pore de l’enveloppe.' },
        dock: { title: 'Le panier du pore', text: 'La mRNP atteint l’enveloppe nucléaire, une double membrane percée de pores, et s’accroche au panier d’un pore, côté noyau. Le complexe du pore nucléaire est un anneau à symétrie d’ordre {order}, de {min} à {max} nm de diamètre.' },
        cross: { title: 'La traversée', text: 'Coiffe 5′ en tête, la mRNP traverse le canal du pore : son récepteur d’export s’accroche aux filaments FG qui le remplissent. Mesurée pour l’ARNm de la β-actine dans des cellules de souris, la traversée complète dure environ {total} ms : l’accrochage au panier et le décrochage côté cytoplasme durent chacun environ {dock} ms ; le passage du canal lui-même ne prend que {min} à {max} ms.' },
        cytoplasm: { title: 'Dans le cytoplasme', text: 'L’ARNm arrive dans le cytoplasme et NXF1–NXT1 s’en détache. L’ARNm est prêt à être traduit par les ribosomes.' },
      },
      labels: { mrnp: 'mRNP (ARNm et protéines)', nucleusSide: 'Noyau', cytoplasmSide: 'Cytoplasme' },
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
      essential: 'Le ribosome s’assemble sur l’ARNm au premier codon AUG : la lecture commence là, codon par codon (3 nucléotides), de 5′ vers 3′.',
      more: 'La petite sous-unité, déjà porteuse de l’ARNt initiateur (Met-ARNtᵢ), se fixe près de la coiffe puis balaie la région 5′ non traduite (5′UTR) de 5′ vers 3′ jusqu’au premier AUG ; la grande sous-unité s’associe alors, et le ribosome complet (80S) porte l’ARNt initiateur dans son site P.',
    },
    elongation: {
      title: 'Élongation',
      where: 'Cytoplasme',
      essential: 'Chaque codon est reconnu par l’anticodon d’un ARNt chargé. La protéine se construit de l’extrémité N vers l’extrémité C, du premier AUG jusqu’au codon stop.',
      more: 'La liaison peptidique est catalysée par l’ARN ribosomique : le ribosome est un ribozyme. De nombreux ARNt incorrects sont essayés et rejetés avant que le bon soit accepté. Vers le 55e–65e codon (valeur déduite), le peptide signal sort du ribosome : la suite de l’élongation se déroule contre le RE.',
    },
    erTargeting: {
      title: 'Adressage au RE',
      where: 'Membrane du RE',
      essential: 'L’insuline doit sortir de la cellule. Le début de la protéine porte une « étiquette d’adresse », le peptide signal, qui conduit le ribosome jusqu’au RE.',
      more: 'Quand le peptide signal sort du ribosome (vers le 55e–65e codon, valeur déduite), la SRP le reconnaît et le ribosome s’arrime au translocon Sec61 ; l’élongation se poursuit jusqu’au codon 110 et la chaîne entre dans le RE à mesure qu’elle s’allonge. Cette voie de la SRP, pendant la traduction, n’est pas la seule : une partie des préproinsulines entre dans le RE après la traduction, par une voie qui dépend de Sec62.',
    },
    termination: {
      title: 'Terminaison',
      where: 'Face cytosolique du RE, puis lumière du RE',
      essential: 'Quand le codon stop arrive dans le ribosome, aucun ARNt ne le reconnaît : c’est une protéine, le facteur de terminaison, qui libère la chaîne. Celle-ci a traversé la membrane par un canal protéique (Sec61), puis son étiquette d’adresse est coupée.',
      more: 'Le codon stop est reconnu par un facteur de terminaison protéique, eRF1. Le peptide signal est coupé côté lumière du RE par la signal peptidase, jamais par le ribosome : il reste la proinsuline.',
    },
    folding: {
      title: 'Repliement',
      where: 'Lumière du RE',
      essential: 'La chaîne se replie en 3D dans le RE. Des ponts disulfure entre cystéines verrouillent la forme.',
      more: 'Trois ponts disulfure se forment, B7–A7, B19–A20 et A6–A11, avec l’aide de la PDI. Aucune structure expérimentale de la proinsuline native n’a été déterminée (elle ne cristallise pas ; la structure RMN 2KQP est celle d’un analogue) : le repliement montré est stylisé.',
    },
    finalMaturation: {
      title: 'Maturation finale',
      where: 'Golgi et granules de sécrétion',
      essential: 'La proinsuline est emballée dans des granules. Des enzymes y découpent le peptide C et laissent les chaînes A et B reliées par leurs ponts disulfure : c’est l’insuline.',
      more: 'Chez l’humain, PC1/3 coupe aux deux jonctions, B/C d’abord puis C/A, et la carboxypeptidase E retire ensuite les acides aminés basiques. Le rôle de PC2, établi chez la souris, est contesté chez l’humain.',
    },

    // Fiches des formes provisoires (glossaire, SCIENCE.md §8).
    actors: {
      secretoryGranule: {
        name: 'Granule de sécrétion',
        summary: 'Vésicule (≈ 300 nm) où l’insuline est maturée et stockée.',
      },
      nucleus: {
        name: 'Noyau',
        summary: 'Compartiment qui contient l’ADN. L’ADN n’en sort jamais ; l’ARNm, copie du gène, en sort par les pores nucléaires.',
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
        summary: 'Petite sous-unité : elle se fixe sur l’ARNm, le balaie et y repère le codon AUG.',
      },
      ribosome60S: {
        name: 'Ribosome, grande sous-unité (60S)',
        summary: 'Grande sous-unité : elle porte le centre peptidyl-transférase, fait d’ARN ribosomique, qui forme les liaisons peptidiques.',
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
