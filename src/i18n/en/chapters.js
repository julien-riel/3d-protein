// Chapter texts, in English. Same keys as fr/chapters.js.
// Terms follow the glossary (docs/SCIENCE.md §8).
export default {
  chapters: {
    betaCell: {
      title: 'The beta cell',
      where: 'Overview of the beta cell',
      essential: 'The beta cell senses high blood glucose. It releases the insulin it has already stored and restarts production to rebuild its stocks.',
      more: 'In the short term, glucose mainly increases the translation of insulin mRNAs that are already present; the amount of mRNA only rises later. Human beta cells mainly express GLUT1 and GLUT3, not GLUT2 as in mice.',
    },
    transcription: {
      title: 'Transcription',
      where: 'Nucleus',
      essential: 'Only one DNA strand serves as a template: the template strand. The RNA is built from 5′ to 3′ with A, U, G and C.',
      more: 'The polymerase reads the template strand from 3′ to 5′ and synthesizes the RNA from 5′ to 3′, complementary and antiparallel to the template strand. The RNA therefore has the sequence of the coding strand, with U instead of T.',
    },
    processing: {
      title: 'Pre-mRNA processing',
      where: 'Nucleus',
      essential: 'The pre-mRNA is modified before it leaves the nucleus. It receives a 5′ cap and a 3′ poly(A) tail, and its introns are removed so that only the exons remain.',
      more: 'The intron is not cut out by isolated “scissors”: the spliceosome excises it as a lariat. Capping, splicing and the poly(A) tail happen while the polymerase is still transcribing.',
    },
    export: {
      title: 'Export through the nuclear pore',
      where: 'Nuclear pore',
      essential: 'Only the mRNA leaves the nucleus, through the nuclear pores. The DNA never leaves.',
      more: 'The mRNA crosses the pore packaged as a compact ribonucleoprotein (mRNP), not bare and stretched. The export receptor NXF1–NXT1 carries it through the pore, independently of Ran-GTP.',
    },
    trnaCharging: {
      title: 'tRNA charging',
      where: 'Cytoplasm',
      essential: 'Each tRNA carries a specific amino acid at one end and an anticodon at the other. It is the enzyme (aminoacyl-tRNA synthetase), not the ribosome, that pairs the right amino acid with the right tRNA.',
      more: 'In 3D, the tRNA is L-shaped, not a flat cloverleaf: the cloverleaf is a 2D drawing of its base pairs. The anticodon and the amino acid sit at the two opposite ends of the L.',
    },
    initiation: {
      title: 'Translation initiation',
      where: 'Cytoplasm',
      essential: 'The ribosome reads the mRNA in codons of 3 nucleotides, from 5′ to 3′.',
      more: 'The small subunit scans the untranslated region from 5′ to 3′ up to the first AUG; the large subunit then joins, with the initiator tRNA (Met-tRNAᵢ) in the P site.',
    },
    elongation: {
      title: 'Elongation',
      where: 'Cytoplasm',
      essential: 'Each codon is recognized by the anticodon of a charged tRNA. The protein is built from the N-terminus to the C-terminus, from the first AUG to the stop codon.',
      more: 'The peptide bond is catalyzed by ribosomal RNA: the ribosome is a ribozyme. Many incorrect tRNAs are tried and rejected before the right one is accepted.',
    },
    erTargeting: {
      title: 'Targeting to the ER',
      where: 'ER membrane',
      essential: 'Insulin has to leave the cell. The beginning of the protein carries an “address label”, the signal peptide, which brings the ribosome to the ER.',
      more: 'The SRP pathway, during translation, is not the only one: some preproinsulin enters the ER after translation, through a pathway that depends on Sec62.',
    },
    termination: {
      title: 'Termination',
      where: 'Endoplasmic reticulum',
      essential: 'No tRNA recognizes the stop codon. The chain crosses the membrane through a protein channel (Sec61), then the label is cut off.',
      more: 'The stop codon is recognized by a protein release factor, eRF1. The signal peptide is cut off on the lumen side of the ER by signal peptidase, never by the ribosome: what remains is proinsulin.',
    },
    folding: {
      title: 'Folding',
      where: 'ER lumen',
      essential: 'The chain folds in 3D inside the ER. Disulfide bonds between cysteines lock its shape.',
      more: 'Three disulfide bonds form, B7–A7, B19–A20 and A6–A11, with the help of PDI. No structure of native proinsulin exists: the folding shown is stylized.',
    },
    finalMaturation: {
      title: 'Final maturation',
      where: 'Golgi and secretory granules',
      essential: 'Proinsulin is packed into granules. There, enzymes cut out the C-peptide and leave the A and B chains joined by their disulfide bonds: this is insulin.',
      more: 'In humans, PC1/3 cuts at both junctions, B/C first and then C/A, and carboxypeptidase E then trims the basic residues. PC2, the enzyme of the rodent model, is disputed in humans.',
    },

    // Info cards for the provisional shapes (glossary, SCIENCE.md §8).
    actors: {
      secretoryGranule: {
        name: 'Secretory granule',
        summary: 'Vesicle (~300 nm) where insulin is matured and stored.',
      },
      nucleus: {
        name: 'Nucleus',
        summary: 'Compartment that holds the DNA. Only the mRNA leaves it, through the nuclear pores; the DNA never leaves.',
      },
      rnaPolII: {
        name: 'RNA polymerase II',
        summary: '12-subunit enzyme that transcribes protein-coding genes.',
        more: 'It reads the template strand from 3′ to 5′ and synthesizes the RNA from 5′ to 3′.',
      },
      templateStrand: {
        name: 'Template strand',
        summary: 'DNA strand read by RNA polymerase; the RNA is complementary to it.',
      },
      codingStrand: {
        name: 'Coding strand',
        summary: 'DNA strand with the same sequence as the mRNA (T instead of U).',
      },
      preMrna: {
        name: 'Pre-mRNA (primary transcript)',
        summary: 'Newly transcribed RNA that still contains introns.',
      },
      mrna: {
        name: 'Messenger RNA (mRNA)',
        summary: 'Processed copy of a gene, read by ribosomes.',
      },
      nuclearPore: {
        name: 'Nuclear pore complex (NPC)',
        summary: 'Large protein complex in the nuclear envelope that gates nuclear traffic.',
        more: 'An mRNA crosses it in about 180 ms in total.',
      },
      nuclearEnvelope: {
        name: 'Nuclear envelope',
        summary: 'Double membrane around the nucleus, crossed by the nuclear pores.',
      },
      trna: {
        name: 'Transfer RNA (tRNA)',
        summary: 'L-shaped RNA that delivers an amino acid to the ribosome.',
        more: 'The anticodon and the amino acid sit at the two opposite ends of the L.',
      },
      ribosome40S: {
        name: 'Ribosome, small subunit (40S)',
        summary: 'RNA–protein machine (40S + 60S = 80S subunits) that translates mRNA.',
      },
      ribosome60S: {
        name: 'Ribosome, large subunit (60S)',
        summary: 'RNA–protein machine (40S + 60S = 80S subunits) that translates mRNA.',
      },
      srp: {
        name: 'Signal recognition particle (SRP)',
        summary: 'RNA–protein complex that binds the signal peptide and brings the ribosome to the ER.',
      },
      sec61: {
        name: 'Sec61 translocon',
        summary: 'ER membrane channel through which the nascent chain passes.',
      },
      erMembrane: {
        name: 'Rough endoplasmic reticulum (RER)',
        summary: 'Ribosome-studded membrane network where secretory proteins enter.',
      },
      signalPeptide: {
        name: 'Signal peptide',
        summary: 'N-terminal sequence targeting a protein to the endoplasmic reticulum.',
      },
      chainB: {
        name: 'B chain',
        summary: 'One of the two chains of mature insulin (30 amino acids).',
      },
      chainA: {
        name: 'A chain',
        summary: 'One of the two chains of mature insulin (21 amino acids).',
      },
      cPeptide: {
        name: 'C-peptide',
        summary: '31-amino-acid segment excised from proinsulin and co-secreted with insulin.',
        more: 'It is released in equimolar amounts with insulin, which is why it serves as a clinical marker of secretion.',
      },
      golgi: {
        name: 'Golgi apparatus',
        summary: 'Stack of cisternae that modifies and sorts proteins.',
      },
    },
  },
};
