// The 8 art directions. Same scene, different treatment:
// palette, materials per role, lights, fog, motion and post-processing.
import * as THREE from 'three';
import { opticalMaterial, semMatcap, toonRamp, studioEnvironment } from './materials.js';

// Roles: riboLarge, riboSmall, trna, mrna, peptide, bgMol, particle.
const isMain = (role) => role !== 'bgMol' && role !== 'particle';

export const STYLES = [
  // 1 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'confocal',
    name: 'Fluorescence confocale',
    nameEn: 'Confocal fluorescence',
    intent: "Chaque espèce moléculaire est un canal fluorescent qui brille sur le noir. Le plan focal découpe une tranche optique : ce qui en sort s'éteint et se dissout en halo. Spectaculaire, très « image de labo ».",
    swatches: ['#000000', '#ff2fb4', '#9a3dff', '#2ff0ff', '#7dff4a', '#ffd23a'],
    hud: 'confocal',
    palette: {
      bgTop: '#020208', bgBottom: '#000000', bgGlow: '#05030c', bgGlowSize: 0.7,
      riboLarge: '#ff2fb4', riboSmall: '#9a3dff', trna: ['#2ff0ff', '#2ff0ff', '#2ff0ff'],
      bases: ['#3dff6a', '#3d8bff', '#ffd23a', '#ff4b3a'],
      aa: ['#ff9a3a', '#7dff4a', '#3a9aff', '#ff3a5a', '#fff23a'],
      bgMol: ['#9a3dff', '#ff2fb4', '#2ff0ff', '#3dff6a'], particle: ['#7dff4a', '#2ff0ff'], particleGain: 1.4,
      polysomeDim: 0.7,
    },
    fog: () => new THREE.FogExp2('#000000', 0.035),
    material: (role) => opticalMaterial('GLOW', {
      core: role === 'bgMol' ? 0.04 : role.startsWith('ribo') ? 0.05 : 0.16,
      rim: role === 'particle' ? 1.0 : role.startsWith('ribo') ? 0.95 : 1.4,
      rimPow: role.startsWith('ribo') ? 2.6 : 1.8,
    }),
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.15,
    post: {
      depthPrepass: true,
      dof: { aperture: 0.06, range: 0.8, maxBlur: 0.02 },
      section: { amount: 0.75, width: 3.2 },
      bloom: { strength: 0.7, radius: 0.5, threshold: 0.18 },
      grade: { grain: 0.05, chroma: 0.25, vignette: 0.35, contrast: 1.08 },
    },
    cost: 'Moyen',
  },

  // 2 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'sem',
    name: 'MEB colorisé',
    nameEn: 'False-colour SEM',
    intent: "Relief gris argenté de microscope électronique à balayage, bords surexposés, grain de détecteur, puis mise en couleur « à la main » des seuls acteurs de la traduction. Profondeur de champ volontairement grande, comme un vrai MEB.",
    swatches: ['#1b1b1b', '#8a8a8a', '#e0a35c', '#4fb8ad', '#d77fa0', '#c9d97a'],
    hud: 'sem',
    palette: {
      bgTop: '#2a2a2a', bgBottom: '#121212', bgGlow: '#141414', bgGlowSize: 0.5,
      riboLarge: '#e8aa62', riboSmall: '#d48e4a', trna: ['#55c4b8', '#55c4b8', '#55c4b8'],
      bases: ['#c9e27a', '#86b6e8', '#e89ab8', '#f1d36b'],
      aa: ['#e8806a', '#f0b0c0', '#8ab8f0', '#c070e0', '#f4e070'],
      bgMol: ['#9a9a9a', '#8a8a8a', '#a8a8a8', '#7a7a7a'], particle: '#b0b0b0', flatCrowd: false,
      polysomeDim: 0.75,
    },
    fog: () => new THREE.FogExp2('#0e0e0e', 0.04),
    material: (role) => new THREE.MeshMatcapMaterial({ matcap: semMatcap() }),
    toneMapping: THREE.NoToneMapping, exposure: 1,
    post: {
      dof: { aperture: 0.01, range: 3, maxBlur: 0.008 },
      grade: { grain: 0.16, scan: 1, contrast: 1.12, vignette: 0.25, sat: 0.92 },
    },
    cost: 'Faible',
  },

  // 3 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'goodsell',
    name: 'Aquarelle scientifique',
    nameEn: 'Goodsell-style watercolour',
    intent: "Hommage à David Goodsell : aplats de couleurs franches, contour à l'encre, papier grainé. La profondeur passe par la désaturation atmosphérique plutôt que par le flou. Le plus lisible pour expliquer.",
    swatches: ['#f2e2c0', '#e98fb0', '#c46aa0', '#f2c14e', '#81b29a', '#6fa8dc'],
    palette: {
      bgTop: '#f6e9cc', bgBottom: '#ecd3a4', bgGlow: '#000000',
      riboLarge: '#ec93b3', riboSmall: '#d97aa5', trna: ['#9b5fc0', '#9b5fc0', '#9b5fc0'],
      bases: ['#f2c14e', '#e07a5f', '#81b29a', '#3d85c6'],
      aa: ['#7fb3d5', '#93c47d', '#5f8fdc', '#e06666', '#f6b26b'],
      bgMol: ['#a9cbe8', '#b9d9a6', '#d3bb94', '#9fb7ef', '#c7d99a'], particle: '#ead3a6', flatCrowd: true,
      polysomeDim: 0.95,
    },
    fog: () => new THREE.Fog('#f1dfb8', 10, 38),
    material: () => new THREE.MeshToonMaterial({ gradientMap: toonRamp() }),
    lights: (group) => {
      group.add(new THREE.AmbientLight('#fff4e0', 0.95));
      const key = new THREE.DirectionalLight('#ffffff', 2.1);
      key.position.set(-2, 7, 6);
      group.add(key);
    },
    toneMapping: THREE.NoToneMapping, exposure: 1,
    post: {
      dof: { aperture: 0.012, range: 3, maxBlur: 0.01 },
      grade: { outline: 0.9, outlineWidth: 1.25, outlineColor: '#3a2618', paper: 0.9, wobble: 0.0018, vignette: 0.12, vigColor: '#c9a878', sat: 1.05 },
    },
    cost: 'Faible',
  },

  // 4 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'jelly',
    name: 'Gelée bioluminescente',
    nameEn: 'Bioluminescent jelly',
    intent: "Les molécules deviennent des gelées translucides éclairées de l'intérieur, comme des cténophores dans l'océan profond. Neige marine en suspension, reflets humides, halo doux : poétique et immersif.",
    swatches: ['#03192a', '#0b4a5e', '#46e0c8', '#2fa8e8', '#ff7ac8', '#ffe066'],
    palette: {
      bgTop: '#0a4256', bgBottom: '#020d1a', bgGlow: '#0b3448', bgGlowSize: 0.55,
      riboLarge: '#46e0c8', riboSmall: '#2f9ee8', trna: ['#ff7ac8', '#ff7ac8', '#ff7ac8'],
      bases: ['#ffe066', '#7cff6b', '#ff8f5a', '#b48cff'],
      aa: ['#ffb25a', '#9dff7a', '#6ab8ff', '#ff6a8a', '#fff27a'],
      bgMol: ['#2a8fa8', '#3b6fb6', '#2aa88f', '#5a5fc0'], particle: '#c8f4ff', particleGain: 1.3,
      polysomeDim: 0.8,
    },
    fog: () => new THREE.FogExp2('#04263a', 0.05),
    material: (role) => opticalMaterial('JELLY', {
      core: role === 'particle' ? 0.2 : 0.75,
      rim: role === 'particle' ? 2.5 : 1.6, rimPow: 2.4,
      opacity: role.startsWith('ribo') ? 0.42 : role === 'bgMol' ? 0.35 : 0.6,
      spec: isMain(role) ? 1.3 : 0.5, back: 0.9, wrap: 0.6,
    }),
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.25,
    post: {
      dof: { aperture: 0.045, range: 1, maxBlur: 0.02 },
      bloom: { strength: 0.75, radius: 0.7, threshold: 0.55 },
      grade: { chroma: 0.25, vignette: 0.5, vigColor: '#010812', grain: 0.025 },
    },
    cost: 'Moyen',
  },

  // 5 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'macro',
    name: 'Macro-photo, bokeh',
    nameEn: 'Macro photography',
    intent: "Comme un objectif macro à pleine ouverture : surfaces brillantes et humides, lumière chaude rasante et contre-jour froid, mise au point au millimètre et gros disques de bokeh dans le fond. Le plus « photographique ».",
    swatches: ['#1a0f0a', '#d9483b', '#f08a3e', '#2bb3a3', '#ffd23f', '#fff1d6'],
    palette: {
      bgTop: '#2a1a12', bgBottom: '#0d0705', bgGlow: '#3a2010', bgGlowSize: 0.6,
      riboLarge: '#d9483b', riboSmall: '#f08a3e', trna: ['#22b3a3', '#22b3a3', '#22b3a3'],
      bases: ['#ffd23f', '#ee4266', '#3bceac', '#6a4cff'],
      aa: ['#ffb347', '#a8e063', '#4fa3ff', '#ff4f6d', '#fff07a'],
      bgMol: ['#8a5a44', '#6b5048', '#5b6b73', '#a0705a'], particle: ['#fff1d6', '#ffd9a0', '#ffc080'], particleGain: 5,
      polysomeDim: 0.9,
    },
    fog: () => new THREE.FogExp2('#1c100a', 0.03),
    material: (role, ctx) => {
      if (role === 'particle') return new THREE.MeshBasicMaterial();
      return new THREE.MeshPhysicalMaterial({
        roughness: role === 'bgMol' ? 0.5 : 0.32, clearcoat: 1, clearcoatRoughness: 0.08,
        envMap: studioEnvironment(ctx.renderer), envMapIntensity: 0.55,
      });
    },
    lights: (group) => {
      group.add(new THREE.HemisphereLight('#ffe2c0', '#20120c', 0.5));
      const key = new THREE.DirectionalLight('#ffd2a0', 3.2);
      key.position.set(6, 7, 5);
      const rim = new THREE.DirectionalLight('#8fc7ff', 2.6);
      rim.position.set(-6, 2, -6);
      group.add(key, rim);
    },
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.0,
    post: {
      dof: { aperture: 0.1, range: 0.35, maxBlur: 0.026 },
      bloom: { strength: 0.35, radius: 0.4, threshold: 1.1 },
      grade: { vignette: 0.6, vigColor: '#000000', chroma: 0.55, grain: 0.03, gain: '#fff4e6', contrast: 1.05 },
    },
    cost: 'Élevé',
  },

  // 6 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'glass',
    name: 'Verre iridescent',
    nameEn: 'Iridescent glass',
    intent: "Molécules soufflées dans du verre teinté à couche mince : reflets nacrés qui changent avec l'angle, sur un fond gris lilas laiteux. Élégant et « design », mais moins lisible pour distinguer les espèces.",
    swatches: ['#c4c8de', '#6f7394', '#5f7cff', '#a35cff', '#17b890', '#ffb057'],
    palette: {
      bgTop: '#c4c8de', bgBottom: '#6f7394', bgGlow: '#e8e6f6', bgGlowSize: 0.5,
      riboLarge: '#5f7cff', riboSmall: '#a35cff', trna: ['#17b890', '#17b890', '#17b890'],
      bases: ['#ffb057', '#7ed957', '#4fc3ff', '#ff70c0'],
      aa: ['#ffb057', '#9be15d', '#5aa8ff', '#ff6b8b', '#ffe35a'],
      bgMol: ['#aab2e8', '#c0a8e8', '#98ccd8', '#d8b8d8'], particle: '#ffffff', particleGain: 1.2,
      polysomeDim: 1,
    },
    fog: () => new THREE.Fog('#a9acc8', 14, 48),
    material: (role, ctx) => new THREE.MeshPhysicalMaterial({
      roughness: 0.06, metalness: 0.0, transparent: true,
      opacity: role.startsWith('ribo') ? 0.72 : role === 'bgMol' ? 0.55 : 0.88,
      iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 720,
      envMap: studioEnvironment(ctx.renderer), envMapIntensity: 0.9,
      specularIntensity: 1, clearcoat: 0.6, clearcoatRoughness: 0.05,
    }),
    lights: (group) => {
      group.add(new THREE.AmbientLight('#ffffff', 0.6));
      const key = new THREE.DirectionalLight('#ffffff', 1.8);
      key.position.set(-4, 8, 6);
      group.add(key);
    },
    toneMapping: THREE.NeutralToneMapping, exposure: 0.95,
    post: {
      dof: { aperture: 0.05, range: 0.9, maxBlur: 0.02 },
      bloom: { strength: 0.25, radius: 0.5, threshold: 0.92 },
      grade: { chroma: 0.45, vignette: 0.3, vigColor: '#3c3f5c', sat: 1.12, contrast: 1.06 },
    },
    cost: 'Élevé',
  },

  // 7 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'clay',
    name: 'Pâte à modeler',
    nameEn: 'Claymation',
    intent: "Une maquette en pâte à modeler animée image par image (12 i/s) : couleurs de jouet, matière mate et veloutée, ombres douces, flou de maquette. Chaleureux et drôle, accessible aux plus jeunes.",
    swatches: ['#e7d5b8', '#f2a03d', '#f7c548', '#3fa7d6', '#e94f37', '#44bba4'],
    palette: {
      bgTop: '#efe0c6', bgBottom: '#c9ae8a', bgGlow: '#fff3dc', bgGlowSize: 0.5,
      riboLarge: '#f29a3a', riboSmall: '#f6c443', trna: ['#3fa7d6', '#3fa7d6', '#3fa7d6'],
      bases: ['#e94f37', '#3f6fd8', '#44bba4', '#f6f1e0'],
      aa: ['#8cc152', '#f6bb42', '#5d9cec', '#e9573f', '#ffffff'],
      bgMol: ['#c8b292', '#b9a3c9', '#9fbfcf', '#d6a6a0', '#b8c99a'], particle: '#f3ead8', flatCrowd: true,
      polysomeDim: 0.95,
    },
    fog: () => new THREE.Fog('#e3cfae', 14, 46),
    material: () => new THREE.MeshPhysicalMaterial({
      roughness: 0.82, sheen: 0.7, sheenRoughness: 0.6, sheenColor: new THREE.Color('#fff1e0'),
    }),
    shadows: true,
    lights: (group) => {
      group.add(new THREE.HemisphereLight('#fff4e2', '#6f86a8', 1.3));
      const key = new THREE.DirectionalLight('#fff0dc', 2.4);
      key.position.set(5, 9, 7);
      key.target.position.set(-0.3, 1.2, 0);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.radius = 5;
      key.shadow.bias = -0.0008;
      key.shadow.normalBias = 0.02;
      Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
      group.add(key, key.target);
    },
    motion: { stepFps: 12, brownian: 1.3 },
    toneMapping: THREE.NeutralToneMapping, exposure: 1.0,
    post: {
      dof: { aperture: 0.06, range: 1.4, maxBlur: 0.02 },
      grade: { vignette: 0.35, vigColor: '#5a4630', grain: 0.02, sat: 1.08, contrast: 1.04 },
    },
    cost: 'Moyen+ (ombres)',
  },

  // 8 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'histology',
    name: 'Lame histologique',
    nameEn: 'Bright-field histology',
    intent: "Fond clair de microscope optique vu à l'oculaire : colorants qui absorbent la lumière, hématoxyline violette pour les acides nucléiques (ARN), éosine rose pour les protéines. Plan focal très fin, diaphragme de champ circulaire.",
    swatches: ['#fbf3f2', '#5a3f9e', '#3d4fb0', '#c2408a', '#e88aa6', '#f0b8c0'],
    hud: 'histology',
    palette: {
      bgTop: '#fdf8f4', bgBottom: '#f6e8e6', bgGlow: '#fffdf6', bgGlowSize: 0.5,
      riboLarge: '#6a4fb0', riboSmall: '#7d5cc4', trna: ['#3d4fb0', '#3d4fb0', '#3d4fb0'],
      bases: ['#5a2f8e', '#2f5fb0', '#b0308a', '#2f8a9a'],
      aa: ['#e06a8a', '#f09ab0', '#d0407a', '#f07060', '#f0a040'],
      bgMol: ['#f2b8c8', '#eaa6c0', '#f4c4c8', '#d8b0d8'], particle: '#6a3f8e',
      polysomeDim: 1,
    },
    fog: () => new THREE.FogExp2('#ffffff', 0.032),
    material: (role) => opticalMaterial('ABSORB', {
      core: 0.6, opacity: role === 'bgMol' ? 0.4 : role.startsWith('ribo') ? 0.62 : 0.95,
      rim: role === 'bgMol' ? 0.1 : 0.25,
    }),
    toneMapping: THREE.NoToneMapping, exposure: 1,
    post: {
      depthPrepass: true,
      dof: { aperture: 0.075, range: 0.55, maxBlur: 0.022 },
      grade: { fieldStop: 0.56, stopColor: '#060505', chroma: 0.55, vignette: 0.0, grain: 0.018, gain: '#fff6e8', contrast: 1.05 },
    },
    cost: 'Moyen',
  },
  // ── Synthèses (suite au choix du commanditaire : 4 > 3 > 2) ─────────────────────
  // 9 ──────────────────────────────────────────────────────────────────────────
  {
    id: 'synth-soft',
    group: 'synthese',
    name: 'Synthèse douce',
    nameEn: 'Soft synthesis',
    intent: "La gelée bioluminescente reste maîtresse : translucidité, lumière interne, océan profond. On y glisse un liseré d'encre fin sur les seuls acteurs du plan focal (3), un micro-relief granuleux qui accroche la lumière (2) et un décor désaturé qui laisse la couleur aux acteurs de la traduction.",
    swatches: ['#03192a', '#46e0c8', '#2fa8e8', '#ff7ac8', '#ffe066', '#4b5d6e'],
    palette: {
      bgTop: '#0a4256', bgBottom: '#020d1a', bgGlow: '#0b3448', bgGlowSize: 0.55,
      riboLarge: '#46e0c8', riboSmall: '#2f9ee8', trna: ['#ff7ac8', '#ff7ac8', '#ff7ac8'],
      bases: ['#ffe066', '#7cff6b', '#ff8f5a', '#b48cff'],
      aa: ['#ffb25a', '#9dff7a', '#6ab8ff', '#ff6a8a', '#fff27a'],
      bgMol: ['#3e6472', '#4b5d6e', '#43665f', '#535a72'], particle: '#b8d8e0', particleGain: 1.1,
      polysomeDim: 0.8,
    },
    decorLast: true,
    fog: () => new THREE.FogExp2('#04263a', 0.05),
    material: (role) => isMain(role)
      ? opticalMaterial('JELLY', {
        core: 0.75, rim: 1.6, rimPow: 2.4, opacity: role.startsWith('ribo') ? 0.46 : 0.64,
        spec: 0.85, back: 0.9, wrap: 0.6, micro: 0.011, microFreq: 11, semEdge: 0.25,
      })
      : opticalMaterial('JELLY', {
        core: role === 'particle' ? 0.2 : 0.7, rim: role === 'particle' ? 2.5 : 1.3, rimPow: 2.4,
        opacity: role === 'bgMol' ? 0.33 : 0.6, spec: 0.45, back: 0.8, wrap: 0.6,
      }),
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.25,
    post: {
      dof: { aperture: 0.045, range: 1, maxBlur: 0.02 },
      bloom: { strength: 0.7, radius: 0.7, threshold: 0.55 },
      grade: {
        outline: 0.7, outlineWidth: 1.5, outlineColor: '#03111b', outlineMasked: 1, outlineFocusW: 3.5,
        chroma: 0.25, vignette: 0.5, vigColor: '#010812', grain: 0.032,
      },
    },
    cost: 'Moyen',
  },

  // 10 ─────────────────────────────────────────────────────────────────────────
  {
    id: 'synth-bold',
    group: 'synthese',
    name: 'Synthèse marquée',
    nameEn: 'Bold synthesis',
    intent: "Même base gelée, mais les apports sont assumés : contours d'encre francs et lumière en aplats sur les acteurs (3), grain de surface et bords éclairés façon MEB (2), décor presque monochrome. Plus graphique et plus lisible, toujours de la famille de la gelée.",
    swatches: ['#020d1a', '#1d4656', '#46e0c8', '#2f9ee8', '#ff7ac8', '#ffe066'],
    palette: {
      bgTop: '#0b3e50', bgBottom: '#020b16', bgGlow: '#0a3040', bgGlowSize: 0.55,
      riboLarge: '#46e0c8', riboSmall: '#2f9ee8', trna: ['#ff7ac8', '#ff7ac8', '#ff7ac8'],
      bases: ['#ffe066', '#7cff6b', '#ff8f5a', '#b48cff'],
      aa: ['#ffb25a', '#9dff7a', '#6ab8ff', '#ff6a8a', '#fff27a'],
      bgMol: ['#1d4656', '#214d5e', '#1a4150', '#24505f'], particle: '#6fa3b3', particleGain: 0.9,
      polysomeDim: 0.75,
    },
    decorLast: true,
    fog: () => new THREE.FogExp2('#03202f', 0.055),
    material: (role) => isMain(role)
      ? opticalMaterial('JELLY', {
        core: 0.95, rim: 1.05, rimPow: 2.8, opacity: role.startsWith('ribo') ? 0.64 : 0.82,
        spec: 0.7, back: 0.55, wrap: 0.5, steps: 3, micro: 0.02, microFreq: 15, semEdge: 0.38,
      })
      : opticalMaterial('JELLY', {
        core: role === 'particle' ? 0.2 : 0.6, rim: role === 'particle' ? 2.0 : 1.1, rimPow: 2.4,
        opacity: role === 'bgMol' ? 0.3 : 0.55, spec: 0.2, back: 0.6, wrap: 0.6,
      }),
    toneMapping: THREE.ACESFilmicToneMapping, exposure: 1.2,
    post: {
      dof: { aperture: 0.04, range: 1.1, maxBlur: 0.02 },
      bloom: { strength: 0.5, radius: 0.6, threshold: 0.7 },
      grade: {
        outline: 0.95, outlineWidth: 2.1, outlineColor: '#020a10', outlineMasked: 1, outlineFocusW: 4.5,
        chroma: 0.15, vignette: 0.55, vigColor: '#010812', grain: 0.06, contrast: 1.06,
      },
    },
    cost: 'Moyen',
  },
];
