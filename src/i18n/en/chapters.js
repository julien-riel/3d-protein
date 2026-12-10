// Chapter texts, in English. Same keys as fr/chapters.js.
// Terms follow the glossary (docs/SCIENCE.md §8).
export default {
  chapters: {
    betaCell: {
      title: 'The β cell',
      where: 'β cell, down to the nucleus',
      essential: 'The β cell senses high blood glucose. It releases the insulin it has already stored and restarts production to rebuild its stocks.',
      more: 'In the short term, glucose mainly increases the translation of insulin mRNAs that are already present (about sixfold within an hour, rat islets). Within the first hour it also speeds up transcription of the INS gene (human islets); but the mature mRNA, abundant and long-lived, only increases after about two days (48 h, human islets). Release itself follows a chain: glucose is metabolised, ATP rises, K_ATP channels close, the membrane depolarises, Ca²⁺ enters and triggers exocytosis. The most recent granules are released in preference to older ones (rat islets). A β cell can make about 6,000 preproinsulin molecules per second (value cited by a review). In human β cells, GLUT1 and GLUT3 appear more important than GLUT2, the main transporter in mice. The INS gene lies on the − strand of chromosome 11: it is shown here in its own direction, from 5′ to 3′.',
      beats: {
        cell: { title: 'The β cell', text: 'A β cell from an islet of Langerhans, cut open: the nucleus, the endoplasmic reticulum, the Golgi apparatus and the secretory granules that store insulin.' },
        release: { title: 'Blood glucose rises', text: 'When blood glucose rises, the β cell first releases the insulin it has already stored: granules fuse with the plasma membrane and release their contents (exocytosis).' },
        restock: { title: 'Rebuilding the stocks', text: 'Then it rebuilds its stocks: within the hour it translates more of the insulin mRNAs already present; within a few hours, new granules form near the Golgi apparatus and mature.' },
        nucleus: { title: 'Into the nucleus', text: 'Production starts from a gene, in the nucleus. Within the first hour, glucose also speeds up transcription of the INS gene, even though these new RNAs are only used later. Let’s dive through the nuclear envelope: the DNA itself never leaves the nucleus.' },
        chromatin: { title: 'Chromatin', text: 'In the nucleus, DNA is packaged with proteins: this is chromatin. Its beads, the nucleosomes, are about {d} nm across (textbook value) and each carries {bp} bp of DNA wrapped around its histone core.' },
        gene: { title: 'The INS gene', text: 'Here is the start of the INS gene, on the short arm of chromosome {chr} (band {band}). Just before it lie the promoter and its TATA box: this is where transcription will begin.' },
      },
      labels: {
        gene: 'INS gene',
        newGranules: 'New granules',
      },
    },
    transcription: {
      title: 'Transcription',
      where: 'Nucleus',
      essential: 'Only one DNA strand serves as a template: the template strand. The RNA is built from 5′ to 3′ with A, U, G and C.',
      more: 'The polymerase reads the template strand from 3′ to 5′ and synthesises the RNA from 5′ to 3′, complementary and antiparallel to the template strand. The RNA therefore has the sequence of the coding strand, with U instead of T. In reality, general transcription factors (including TBP, bound to the TATA box, and TFIIH, which opens the DNA) set the polymerase on the promoter. It moves at about 8 to 40 nucleotides per second (measured in mouse cells): the INS gene (1,431 bp) is transcribed in roughly 40 s to 3 min.',
      beats: {
        promoter: { title: 'The promoter', text: 'RNA polymerase II settles on the promoter, at the start of the gene: the TATA box lies near {tata}, and the RNA will start at +1.' },
        open: { title: 'The DNA opens', text: 'The double helix opens over a few base pairs: this is the transcription bubble. Only one strand, the template strand, serves as a model.' },
        pairing: { title: 'One base at a time', text: 'A free nucleotide (NTP) is added when it is complementary to the template-strand base: U opposite A, A opposite T, G opposite C, C opposite G. The RNA grows at its 3′ end.' },
        elongate: { title: 'Elongation', text: 'The polymerase moves toward the 5′ end of the template strand. Behind it, the DNA closes again: only a short RNA–DNA hybrid of {hybrid} bp remains in the active site, and the RNA leaves through a channel.' },
        transcript: { title: 'The transcript', text: 'The nascent RNA has the sequence of the coding strand, with U instead of T: exon 1 ({exon} nt), then the start of intron 1, which begins with {donor}. It is a pre-mRNA, not yet the mature mRNA.' },
      },
      seq: { rna: 'Nascent RNA' },
      labels: { templateRead: 'Template strand · read 3′ → 5′' },
    },
    processing: {
      title: 'Pre-mRNA processing',
      where: 'Nucleus',
      essential: 'The pre-mRNA is modified before it leaves the nucleus. It receives a 5′ cap and a 3′ poly(A) tail, and its introns are removed so that only the exons remain.',
      more: 'The intron is not cut out by isolated “scissors”: the spliceosome excises it as a lariat. Capping, splicing and the poly(A) tail largely happen while the polymerase is still transcribing.',
      beats: {
        cap: { title: 'The 5′ cap', text: 'A cap (a methylated guanosine) is added to the 5′ end of the transcript as soon as it reaches {min} to {max} nucleotides. It protects the RNA, helps its export and will help start translation.' },
        transcribe: { title: 'The complete pre-mRNA', text: 'Pol II transcribes the gene to its end: from the cap to the poly(A) site, the pre-mRNA is {gene} nucleotides long; Pol II keeps going beyond it. It contains the exons and {introns} introns (shortened on screen).' },
        intron1: { title: 'Splicing out intron 1', text: 'The spliceosome recognizes the intron boundaries: {donor} at the start, {acceptor} at the end, and an A, the branch point. This A attacks the start of the intron, which closes into a lariat; then exon 1 is joined to exon 2 and the lariat is released. This intron lies in the 5′UTR: it does not interrupt the coding sequence.' },
        intron2: { title: 'Intron 2', text: 'Same mechanism for intron 2 ({length} nucleotides in reality): it interrupts codon {codon} ({codonRna}), in the C-peptide; it leaves as a lariat, and exon 2 is joined to exon 3. Each intron is removed by its own spliceosome.' },
        cleavage: { title: '3′ cleavage', text: 'The {signal} signal is followed by a cut {after} nucleotides further on: the pre-mRNA is released from Pol II, which goes on transcribing for some distance, then leaves the DNA; the RNA made beyond the site is degraded.' },
        polyA: { title: 'The poly(A) tail', text: 'A poly(A) polymerase adds a long run of A to the 3′ end: the poly(A) tail, about {real} A when added (shortened on screen).' },
        mature: { title: 'The mature mRNA', text: 'The mature mRNA is ready: from the 5′ cap to the 3′ poly(A) tail, it keeps only the joined exons ({length} nucleotides). It is still in the nucleus.' },
      },
      labels: { cleavageSite: 'Cleavage site' },
    },
    export: {
      title: 'Export through the nuclear pore',
      where: 'Nucleus, then nuclear pore',
      essential: 'The DNA never leaves the nucleus: a copy of the gene, the mRNA, leaves it through the nuclear pores.',
      more: 'The mRNA crosses the pore packaged as a compact ribonucleoprotein (mRNP), not bare and stretched. The export receptor NXF1–NXT1 carries it through the pore, independently of Ran-GTP.',
      beats: {
        mrnp: { title: 'A compact particle', text: 'The mature mRNA does not travel naked: it coils up with proteins into a compact ribonucleoprotein, the mRNP. The export receptor NXF1–NXT1 binds to it.' },
        travel: { title: 'Wandering through the nucleus', text: 'The mRNP leaves the gene and diffuses randomly through the nucleoplasm until it meets a pore in the envelope.' },
        dock: { title: 'The pore basket', text: 'The mRNP reaches the nuclear envelope, a double membrane pierced with pores, and docks at the basket of a pore, on the nuclear side. The nuclear pore complex is a ring with {order}-fold symmetry, {min} to {max} nm across.' },
        cross: { title: 'The passage', text: '5′ cap first, the mRNP passes through the pore channel: its export receptor grips the FG filaments that fill it. Measured for β-actin mRNA in mouse cells, the whole passage takes about {total} ms: docking at the basket and release on the cytoplasmic side each take about {dock} ms; crossing the channel itself takes only {min} to {max} ms.' },
        cytoplasm: { title: 'In the cytoplasm', text: 'The mRNA reaches the cytoplasm and NXF1–NXT1 comes off. The mRNA is ready to be translated by ribosomes.' },
      },
      labels: { mrnp: 'mRNP (mRNA and proteins)', nucleusSide: 'Nucleus', cytoplasmSide: 'Cytoplasm' },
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
      essential: 'The ribosome assembles on the mRNA at the first AUG codon: reading starts there, codon by codon (3 nucleotides), from 5′ to 3′.',
      more: 'The small subunit, already carrying the initiator tRNA (Met-tRNAᵢ), binds near the cap and scans the 5′ untranslated region (5′UTR) from 5′ to 3′ up to the first AUG; the large subunit then joins, and the complete (80S) ribosome holds the initiator tRNA in its P site.',
    },
    elongation: {
      title: 'Elongation',
      where: 'Cytoplasm',
      essential: 'Each codon is recognised by the anticodon of a charged tRNA. The protein is built from the N-terminus to the C-terminus, from the first AUG to the stop codon.',
      more: 'The peptide bond is catalyzed by ribosomal RNA: the ribosome is a ribozyme. Many incorrect tRNAs are tried and rejected before the right one is accepted. Around codon 55–65 (an inferred value), the signal peptide emerges from the ribosome: the rest of elongation takes place at the ER.',
    },
    erTargeting: {
      title: 'Targeting to the ER',
      where: 'ER membrane',
      essential: 'Insulin has to leave the cell. The beginning of the protein carries an “address label”, the signal peptide, which brings the ribosome to the ER.',
      more: 'When the signal peptide emerges from the ribosome (around codon 55–65, an inferred value), SRP recognises it and the ribosome docks on the Sec61 translocon; elongation continues up to codon 110 and the chain enters the ER as it grows. This SRP pathway, during translation, is not the only one: some preproinsulin enters the ER after translation, through a pathway that depends on Sec62.',
    },
    termination: {
      title: 'Termination',
      where: 'Cytosolic face of the ER, then ER lumen',
      essential: 'When the stop codon reaches the ribosome, no tRNA recognises it: a protein, the release factor, frees the chain. The chain has crossed the membrane through a protein channel (Sec61), and its address label is then cut off.',
      more: 'The stop codon is recognised by a protein release factor, eRF1. The signal peptide is cut off on the lumen side of the ER by signal peptidase, never by the ribosome: what remains is proinsulin.',
    },
    folding: {
      title: 'Folding',
      where: 'ER lumen',
      essential: 'The chain folds in 3D inside the ER. Disulfide bonds between cysteines lock its shape.',
      more: 'Three disulfide bonds form, B7–A7, B19–A20 and A6–A11, with the help of PDI. No experimental structure of native proinsulin has been determined (it does not crystallise; the NMR structure 2KQP is of an analogue): the folding shown is stylised.',
    },
    finalMaturation: {
      title: 'Final maturation',
      where: 'Golgi and secretory granules',
      essential: 'Proinsulin is packed into granules. There, enzymes cut out the C-peptide and leave the A and B chains joined by their disulfide bonds: this is insulin.',
      more: 'In humans, PC1/3 cuts at both junctions, B/C first and then C/A, and carboxypeptidase E then trims the basic residues. The role of PC2, established in mice, is disputed in humans.',
    },

    // Info cards for the provisional shapes (glossary, SCIENCE.md §8).
    actors: {
      secretoryGranule: {
        name: 'Secretory granule',
        summary: 'Vesicle (~300 nm) where insulin is matured and stored.',
      },
      nucleus: {
        name: 'Nucleus',
        summary: 'Compartment that holds the DNA. The DNA never leaves it; the mRNA, a copy of the gene, leaves through the nuclear pores.',
      },
      rnaPolII: {
        name: 'RNA polymerase II',
        summary: '12-subunit enzyme that transcribes protein-coding genes.',
        more: 'It reads the template strand from 3′ to 5′ and synthesises the RNA from 5′ to 3′.',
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
        summary: 'Small subunit: it binds the mRNA, scans it and finds the AUG codon.',
      },
      ribosome60S: {
        name: 'Ribosome, large subunit (60S)',
        summary: 'Large subunit: it holds the peptidyl transferase centre, made of ribosomal RNA, which forms the peptide bonds.',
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
