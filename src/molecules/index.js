/**
 * Bibliothèque de molécules 3D (jalon B5) : constructeurs procéduraux réutilisables par les chapitres.
 *
 * Chaque constructeur prend `style` (src/style/index.js) et des options, et renvoie au minimum :
 *   { group, update(state), pickKey, pickables: [[objet, clé | (instanceId) => clé]], dispose() }
 *   - group     THREE.Group à ajouter à ctx.root ; sa transformation appartient au chapitre
 *               (l'agitation brownienne est appliquée à un groupe intérieur) ;
 *   - update    FONCTION PURE de l'état passé : même état ⇒ même image (lecture dans les deux sens) ;
 *               state.time (s) et state.motion (0 en mouvement réduit) pilotent l'agitation déterministe ;
 *   - pickables à inscrire : for (const [o, k] of mol.pickables) ctx.picking.register(o, k) ;
 *               les clés (molecules.items.*) ont un nom et un résumé dans src/i18n/{fr,en}/molecules.js ;
 *   - dispose   libère géométries (partagées : compteur de références) et matériaux, détache le groupe.
 *
 * Aucun matériau ni couleur n'est créé ici (rôles de src/style/, emprunts listés dans roles.js) ;
 * aucun fait biologique en dur (src/data/). Échelle : scale.js (SCENE_UNITS_PER_NM, SIZES, SCALE_CHEATS).
 * La documentation de chaque constructeur est en tête de son fichier.
 */
export {
  SCENE_UNITS_PER_NM, nm, toNm, SIZES, MOLECULE_SIZE_FACT, SCALE_CHEATS,
  NT_SPACING, CODON_SPACING, AA_SPACING, AA_RADIUS, DNA, PURINE_RADIUS_NM, PYRIMIDINE_RATIO, TRANSCRIPT_SHOWN_NT, BETA_CELL_DRAW, CLEAVAGE_DOWNSTREAM_NT, EXPORT_SLOW, EXPORT_PASS_SLOW,
  SCAN_SLOW, INIT_MRNA_NT, ELONGATION_ELLIPSIS,
} from './scale.js';
export { MISSING_ROLES, AA_CLASS_ROLE, AA_SHAPE, REGION_ROLE, BASE_ROLE, resolveRole, instanceColor, DENSE, AA_FINISH, aminoAcidOptions } from './roles.js';
export { Path, straightPath, wavyPath, serpentinePath, releaseGeometry, TubeStrip } from './util.js';
export { createDna, dnaLayout, backbonePoint, bubbleProfile, strandDirection } from './dna.js';
export { createRna, preMrnaModel, nascentTranscript, matureMrnaModel, rnaBonds, spliceShortening, branchIndex, BRANCH_MIN } from './rna.js';
export { createPolII, polIIGeometries, preparePolIIGeometries, polIILayout, transcriptPath, HYBRID_BP, CAP_AT_NT } from './polymerase.js';
export {
  createTranscriptionComplex, transcriptionComplexSteps, transcriptionDnaSequence, dnaStateFor, TRANSCRIPTION_PATH, TRANSCRIPTION_CENTER,
} from './transcription.js';
export { createChromatin } from './chromatin.js';
export {
  createRibosome, ribosomeLayout, ribosomeGeometries, prepareRibosomeGeometry, subunitPose, ANTICODON_LIFT,
  TUNNEL_CAPACITY, emergedResidues, aSiteDelivery, peptidylAttach, trnaElbowAt,
} from './ribosome.js';
export { createTrna, trnaLayout, trnaPose, nonCognateCodon, createSynthetase } from './trna.js';
export { createAminoAcid, createPolypeptide, foldedProinsulin, residueRole, maturationState, A_CHAIN_BEAD } from './protein.js';
export {
  elongationCycle, boundElongation, ELONGATION_STEPS, REJECTION_STEPS,
  splicingPhase, boundSplice, SPLICING_STEPS,
  maturationPhase, boundMaturation, MATURATION_STEPS, CLEAVAGE_AFTER, DISULFIDE_ORDER, staggeredBridges,
} from './phases.js';
export {
  createFactor, FACTOR_KINDS, FACTOR_INFO, factorGeometry,
  createCapComplex, createInitiationFactors, createEef1a, createErf1, createSrp, createSec61,
  createSignalPeptidase, createPdi, createPc13, createCpe,
  createEef2, createErf3, createSpliceosome, createNxf1, createSrpReceptor, prepareFactorGeometry, TRNA_ARM, SEC61_GATE_RODS, sec61Rod,
} from './factors.js';
export { createNuclearPore, createNuclearEnvelope, nuclearEnvelopeSteps, createErMembrane, prepareErMembraneGeometry, createGolgi, prepareGolgiGeometry, createGranule, createBetaCell } from './membranes.js';
export { createInsulin, insulinTrace, hexamerTrace } from './insulin-mature.js';
