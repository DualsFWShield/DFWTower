export const GRID_COLS = 27;
export const GRID_ROWS = 15;
export const CORE_COL = 13;
export const CORE_ROW = 7;

export const MAX_BOUNCES = 12;
export const MAX_ACTIVE_BEAMS = 110;
export const MAX_WAVES = 25;

export const STARTING_FLUX = 450;
export const STARTING_CORE_HP = 25;
export const SELL_REFUND_RATE = 0.75;
export const EARLY_SEND_BONUS = 15;
export const COMBO_KILL_BONUS = 0.2;

export const HIGH_SCORE_KEY = 'dfwtower_high_score_v2';
export const SAVE_RUN_KEY = 'dfwtower_saved_run_v1';
export const SETTINGS_KEY = 'dfwtower_settings_v1';

export const DIFFICULTIES = {
  relaxed: {
    id: 'relaxed',
    label: 'RELAXED',
    desc: '0.75× PV Ennemis • +100 Flux • 30 Core',
    hpMult: 0.75,
    startFluxBonus: 100,
    coreHp: 30,
    scoreMult: 0.85,
  },
  standard: {
    id: 'standard',
    label: 'STANDARD',
    desc: 'Équilibrage standard du laboratoire',
    hpMult: 1.0,
    startFluxBonus: 0,
    coreHp: 25,
    scoreMult: 1.0,
  },
  overclock: {
    id: 'overclock',
    label: 'OVERCLOCK',
    desc: '1.30× PV Ennemis • 20 Core • +25% Score',
    hpMult: 1.3,
    startFluxBonus: 0,
    coreHp: 20,
    scoreMult: 1.25,
  },
};

export const DIFFICULTY_ORDER = ['relaxed', 'standard', 'overclock'];

export const MAPS = {
  convergence: {
    id: 'convergence',
    name: '01 // CONVERGENCE',
    subtitle: '4 conduits symétriques convergents',
    coreCol: 13,
    coreRow: 7,
    paths: [
      [[-1.5, 2], [3, 2], [3, 5], [6, 5], [6, 1], [11, 1], [11, 3], [13, 3], [13, 6.2]],
      [[27.5, 2], [23, 2], [23, 5], [20, 5], [20, 1], [15, 1], [15, 3], [13, 3], [13, 6.2]],
      [[-1.5, 12], [3, 12], [3, 9], [6, 9], [6, 13], [11, 13], [11, 11], [13, 11], [13, 7.8]],
      [[27.5, 12], [23, 12], [23, 9], [20, 9], [20, 13], [15, 13], [15, 11], [13, 11], [13, 7.8]],
    ],
  },
  helix: {
    id: 'helix',
    name: '02 // HELIX LABYRINTH',
    subtitle: 'Double couloir sinueux idéal pour miroirs',
    coreCol: 13,
    coreRow: 7,
    paths: [
      [[-1.5, 2], [4, 2], [4, 12], [9, 12], [9, 2], [13, 2], [13, 6.2]],
      [[27.5, 12], [22, 12], [22, 2], [17, 2], [17, 12], [13, 12], [13, 7.8]],
    ],
  },
  crucible: {
    id: 'crucible',
    name: '03 // PRISM CRUCIBLE',
    subtitle: '4 anneaux en diamant autour du Core',
    coreCol: 13,
    coreRow: 7,
    paths: [
      [[-1.5, 4], [5, 4], [5, 1], [10, 1], [10, 4], [13, 4], [13, 6.2]],
      [[27.5, 4], [21, 4], [21, 1], [16, 1], [16, 4], [13, 4], [13, 6.2]],
      [[-1.5, 10], [5, 10], [5, 13], [10, 13], [10, 10], [13, 10], [13, 7.8]],
      [[27.5, 10], [21, 10], [21, 13], [16, 13], [16, 10], [13, 10], [13, 7.8]],
    ],
  },
};

export const MAP_ORDER = ['convergence', 'helix', 'crucible'];

export const BEAM_COLORS = {
  white: {
    core: '#FFFFFF',
    mid: '#DCEBFF',
    glow: 'rgba(215, 236, 255, 0.88)',
    hex: '#FFFFFF',
    label: 'BLANC',
  },
  cyan: {
    core: '#EEFEFF',
    mid: '#00F0FF',
    glow: 'rgba(0, 240, 255, 0.92)',
    hex: '#00F0FF',
    label: 'CYAN',
  },
  magenta: {
    core: '#FFF0F7',
    mid: '#FF2A85',
    glow: 'rgba(255, 42, 133, 0.92)',
    hex: '#FF2A85',
    label: 'MAGENTA',
  },
  amber: {
    core: '#FFF8E0',
    mid: '#FFB800',
    glow: 'rgba(255, 184, 0, 0.92)',
    hex: '#FFB800',
    label: 'AMBRE',
  },
};

export const CHROMATIC_EFFECTS = {
  cyan: {
    slowFactor: 0.4,
    duration: 1.6,
  },
  magenta: {
    vulnBonus: 0.35,
    duration: 2.1,
    aegisReducedArmor: 0.12,
  },
  amber: {
    baseBurnDps: 28,
    duration: 2.6,
  },
};

export const OVERDRIVE_CONFIG = {
  duration: 5.5,
  dmgMult: 1.8,
  widthMult: 1.55,
  slowFactor: 0.35,
  chargePerKill: 7.5,
};

export const PERK_WAVES = [3, 6, 10, 15, 20];

export const PERK_POOL = [
  {
    id: 'polished_quartz',
    name: 'Quartz Poli',
    badge: 'OPTIQUE',
    desc: '+15% de bonus de dégâts supplémentaire à chaque rebond sur Miroir.',
    accent: '#DCEBFF',
  },
  {
    id: 'cryo_dispersion',
    name: 'Dispersion Cryo',
    badge: 'CYAN',
    desc: 'Les rayons Cyan ralentissent à 55% et durent +1.0s.',
    accent: '#00F0FF',
  },
  {
    id: 'thermal_cascade',
    name: 'Cascade Thermique',
    badge: 'AMBRE',
    desc: 'Les ennemis en feu explosent à leur mort en brûlant la zone.',
    accent: '#FFB800',
  },
  {
    id: 'photon_harvester',
    name: 'Collecteur Photonique',
    badge: 'FLUX',
    desc: '+25% de Flux gagné à chaque élimination.',
    accent: '#34D399',
  },
  {
    id: 'harmonic_overclock',
    name: 'Résonance Harmonique',
    badge: 'ONDE',
    desc: 'Les Résonateurs chargent +40% plus vite et repoussent +30% plus loin.',
    accent: '#00F0FF',
  },
  {
    id: 'wide_aperture',
    name: 'Ouverture Large',
    badge: 'FAISCEAU',
    desc: '+20% de DPS sur tous les faisceaux optiques et largeur accrue.',
    accent: '#FF2A85',
  },
  {
    id: 'core_reinforcement',
    name: 'Blindage du Core',
    badge: 'CORE',
    desc: 'Restaure +6 PV Core et augmente les PV max de +4.',
    accent: '#FFEAB0',
  },
  {
    id: 'prism_overcharge',
    name: 'Surcharge Prismatique',
    badge: 'PRISME',
    desc: '+15% de puissance conservée sur Prisme et Séparateur Fork.',
    accent: '#FF2A85',
  },
];

export const TOWER_TYPES = {
  // === OPTICS ===
  emitter: {
    key: 'emitter',
    name: 'EMITTER',
    category: 'optics',
    role: 'SOURCE LASER',
    damageType: 'BLANC CONTINU',
    cost: 100,
    upgradeCosts: [110, 180],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    shortDesc: 'Émet un faisceau laser blanc continu orientable.',
    howToUse: 'Orientez avec [R] ou clic droit vers un couloir, un Miroir ou un Prisme.',
    synergy: 'Alimente tout votre réseau optique (Miroirs, Prismes, Amps, Tourelles).',
    levels: [
      { dps: 42, rangeTiles: 16 },
      { dps: 64, rangeTiles: 22 },
      { dps: 94, rangeTiles: 29 },
    ],
  },
  mirror: {
    key: 'mirror',
    name: 'MIRROR',
    category: 'optics',
    role: 'RÉFLEXION +30%',
    damageType: 'AMPLIFICATION REBOND',
    cost: 50,
    upgradeCosts: [70, 115],
    rotateStep: 22.5,
    defaultAngle: 45,
    rotatable: true,
    maxMultiplier: 9.0,
    shortDesc: 'Renvoie tout rayon et booste ses dégâts (+30%/rebond).',
    howToUse: 'Placez sur le trajet d’un laser et ajustez par pas de 22.5°.',
    synergy: 'Enchaînez plusieurs rebonds (max 12) pour démultiplier les dégâts.',
    levels: [
      { bounceBonus: 0.3 },
      { bounceBonus: 0.4 },
      { bounceBonus: 0.55 },
    ],
  },
  prism: {
    key: 'prism',
    name: 'PRISM',
    category: 'optics',
    role: '3 SPECTRES',
    damageType: 'CYAN / MAGENTA / AMBRE',
    cost: 140,
    upgradeCosts: [165, 245],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    shortDesc: 'Divise un rayon blanc en 3 faisceaux : Cyan, Magenta, Ambre.',
    howToUse: 'Cyan ralentit (40%), Magenta fragilise (+35%), Ambre brûle (DoT).',
    synergy: 'Indispensable contre les armures Aegis et les boucliers des Boss.',
    levels: [
      { splitRatio: 0.65, rangeTiles: 15 },
      { splitRatio: 0.8, rangeTiles: 19 },
      { splitRatio: 1.0, rangeTiles: 24 },
    ],
  },
  fork: {
    key: 'fork',
    name: 'FORK',
    category: 'optics',
    role: 'SÉPARATEUR ×2',
    damageType: 'DIRECT + DÉRIVATION',
    cost: 120,
    upgradeCosts: [140, 210],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    shortDesc: 'Divise tout faisceau en 2 : tout droit + branche orientable.',
    howToUse: 'Placez sur un rayon blanc ou coloré ; pivotez la branche dérivée.',
    synergy: 'Idéal pour alimenter simultanément deux zones ou charger un Résonateur.',
    levels: [
      { splitRatio: 0.7, rangeTiles: 14 },
      { splitRatio: 0.85, rangeTiles: 18 },
      { splitRatio: 1.0, rangeTiles: 22 },
    ],
  },
  resonator: {
    key: 'resonator',
    name: 'RESONATOR',
    category: 'optics',
    role: 'ONDE DE CHOC AoE',
    damageType: 'IMPULSION + RECUL',
    cost: 180,
    upgradeCosts: [190, 280],
    rotateStep: 0,
    defaultAngle: 0,
    rotatable: false,
    shortDesc: 'Se charge sous 2+ faisceaux (ou 1 rayon amplifié) et explose en AoE.',
    howToUse: 'Posez près des virages et croisez au moins 2 rayons à travers.',
    synergy: 'Repousse les ennemis en arrière et perce toutes les armures.',
    levels: [
      { chargeRate: 52, radiusTiles: 3.3, damage: 90, knockbackTiles: 1.0 },
      { chargeRate: 68, radiusTiles: 4.0, damage: 145, knockbackTiles: 1.3 },
      { chargeRate: 86, radiusTiles: 4.8, damage: 220, knockbackTiles: 1.6 },
    ],
  },
  amp: {
    key: 'amp',
    name: 'AMP',
    category: 'optics',
    role: 'LENTILLE PERÇANTE',
    damageType: '×1.65 + PERCE-BOUCLIER',
    cost: 220,
    upgradeCosts: [210, 305],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    shortDesc: 'Élargit le rayon, augmente ses dégâts de +65% et perce les boucliers.',
    howToUse: 'Placez en travers d’un faisceau clé ; le rayon traverse sans dévier.',
    synergy: 'Ignore l’armure des Aegis et les immunités chromatiques des Boss.',
    levels: [
      { mult: 1.65, widthScale: 1.8, pierceShield: true },
      { mult: 1.9, widthScale: 2.0, pierceShield: true },
      { mult: 2.25, widthScale: 2.25, pierceShield: true },
    ],
  },

  // === AUTO-TARGETING LASER TURRETS ===
  pulse: {
    key: 'pulse',
    name: 'PULSE',
    category: 'turret',
    role: 'TIR RAPIDE CRIT',
    damageType: 'CINÉTIQUE / CRIT ×2',
    cost: 130,
    upgradeCosts: [145, 220],
    rotateStep: 0,
    defaultAngle: 0,
    rotatable: false,
    shortDesc: 'Tourelle auto tirant des salves laser rapides avec coups critiques.',
    howToUse: 'Posez près des voies ; cible automatiquement l’ennemi le plus avancé.',
    synergy: 'Surcharge optique (si traversée par un laser) : +35% cadence de tir.',
    levels: [
      { fireRate: 2.2, damage: 24, rangeTiles: 5.2, critChance: 0.22 },
      { fireRate: 2.7, damage: 38, rangeTiles: 6.0, critChance: 0.3 },
      { fireRate: 3.3, damage: 58, rangeTiles: 6.8, critChance: 0.38 },
    ],
  },
  cryo: {
    key: 'cryo',
    name: 'CRYO',
    category: 'turret',
    role: 'GEL & STUN',
    damageType: 'CRYO / IMMOBILISATION',
    cost: 150,
    upgradeCosts: [160, 240],
    rotateStep: 0,
    defaultAngle: 0,
    rotatable: false,
    shortDesc: 'Laser glacial continu : ralentit fortement et fige les ennemis.',
    howToUse: 'Idéale aux coudes pour ralentir les Swarmers et bloquer les Wraiths.',
    synergy: 'Surcharge optique : verrouille 2 cibles simultanément !',
    levels: [
      { dps: 22, rangeTiles: 4.4, slowFactor: 0.55, freezeRate: 48 },
      { dps: 34, rangeTiles: 5.0, slowFactor: 0.62, freezeRate: 62 },
      { dps: 50, rangeTiles: 5.7, slowFactor: 0.7, freezeRate: 78 },
    ],
  },
  tesla: {
    key: 'tesla',
    name: 'TESLA',
    category: 'turret',
    role: 'ARC EN CHAÎNE',
    damageType: 'IONIQUE / ANTI-ARMURE',
    cost: 190,
    upgradeCosts: [200, 290],
    rotateStep: 0,
    defaultAngle: 0,
    rotatable: false,
    shortDesc: 'Décharge ionique en chaîne (+50% vs armure + vulnérabilité).',
    howToUse: 'Efficace contre les essaims groupés et les blindés Aegis/Sentinels.',
    synergy: 'Surcharge optique : +2 rebonds d’arc électrique supplémentaires.',
    levels: [
      { fireRate: 1.05, damage: 34, rangeTiles: 4.5, chains: 3, chainRadius: 2.5 },
      { fireRate: 1.25, damage: 54, rangeTiles: 5.2, chains: 4, chainRadius: 2.8 },
      { fireRate: 1.45, damage: 82, rangeTiles: 5.8, chains: 5, chainRadius: 3.1 },
    ],
  },
  solar: {
    key: 'solar',
    name: 'SOLAR',
    category: 'turret',
    role: 'RAYON RAMP-UP',
    damageType: 'THERMIQUE ×2.5 MAX',
    cost: 240,
    upgradeCosts: [240, 340],
    rotateStep: 0,
    defaultAngle: 0,
    rotatable: false,
    shortDesc: 'Rayon thermique focalisé : dégâts croissants jusqu’à ×2.5 + brûlure.',
    howToUse: 'Placez autour du Core pour faire fondre Aegis et Prism-Boss.',
    synergy: 'Surcharge optique : chaque ennemi éliminé explose en gerbe thermique.',
    levels: [
      { dps: 36, rangeTiles: 4.8, burnDps: 42, maxRamp: 2.5 },
      { dps: 56, rangeTiles: 5.4, burnDps: 65, maxRamp: 2.75 },
      { dps: 84, rangeTiles: 6.2, burnDps: 95, maxRamp: 3.0 },
    ],
  },
};

export const OPTICS_ORDER = ['emitter', 'mirror', 'prism', 'fork', 'resonator', 'amp'];
export const TURRET_ORDER = ['pulse', 'cryo', 'tesla', 'solar'];
export const TOWER_ORDER = [...OPTICS_ORDER, ...TURRET_ORDER];

export const CODEX_EFFECTS = [
  {
    name: 'CYAN — Ralentissement Cryo',
    color: '#00F0FF',
    desc: 'Réduit la vitesse de 40% (jusqu’à 70% avec Tourelle Cryo) et empêche le Phase-Wraith de se téléporter.',
  },
  {
    name: 'MAGENTA — Fragilisation',
    color: '#FF2A85',
    desc: 'Augmente tous les dégâts subis de +35% et réduit l’armure des Aegis de 55% à 12%.',
  },
  {
    name: 'AMBRE — Brûlure Thermique',
    color: '#FFB800',
    desc: 'Inflige de lourds dégâts sur la durée (DoT). Déclenche des explosions avec Cascade Thermique ou Solar surchargé.',
  },
  {
    name: 'IONIQUE — Vulnérabilité Arc',
    color: '#A78BFA',
    desc: 'Les arcs Tesla infligent +50% contre les armures/boucliers et rendent la cible +25% plus vulnérable.',
  },
  {
    name: 'GEL SOLIDE — Stun',
    color: '#7DD3FC',
    desc: 'La Tourelle Cryo fige complètement l’ennemi pendant 0.75s une fois la jauge de givre remplie.',
  },
  {
    name: 'SURCHARGE OPTIQUE',
    color: '#FFEAB0',
    desc: 'Faites passer un faisceau optique à travers une Tourelle (Pulse, Cryo, Tesla, Solar) pour activer son bonus spécial !',
  },
];

export const CODEX_ENEMIES = [
  {
    name: 'Swarmer',
    color: '#FF3355',
    desc: 'Intercepteur rapide en essaim. Facile à stopper avec un laser balayant la voie, Pulse ou Tesla.',
  },
  {
    name: 'Aegis',
    color: '#E8C56E',
    desc: 'Blindé lourd (55% armure). Utilisez Magenta, Amp (perce-bouclier), Tesla ou Solar.',
  },
  {
    name: 'Splitter',
    color: '#A755FF',
    desc: 'Se divise en 2 mini-unités à sa destruction. Idéal à nettoyer avec Tesla, Cryo ou Résonateur.',
  },
  {
    name: 'Phase-Wraith',
    color: '#38BDF8',
    desc: 'Saute vers l’avant toutes les 4.6s. Le Cyan ou la Tourelle Cryo annule sa téléportation.',
  },
  {
    name: 'Chrome Sentinel',
    color: '#CBD5E1',
    desc: 'Coque chromée (45% résistance). Vulnérable aux dégâts ioniques Tesla, Magenta ou rayons Amp.',
  },
  {
    name: 'Prism-Boss',
    color: '#FF5588',
    desc: 'Toutes les 5 vagues. Alterne un bouclier immunisant à une couleur (Cyan/Magenta/Ambre) : changez de couleur ou percez avec Amp/Solar.',
  },
];

export const ENEMY_TYPES = {
  swarmer: {
    key: 'swarmer',
    name: 'Swarmer',
    hp: 58,
    speedTiles: 2.05,
    radiusRatio: 0.25,
    armor: 0,
    reward: 12,
    coreDamage: 1,
    color: '#FF3355',
    stroke: '#FF9BAE',
    sides: 4,
  },
  aegis: {
    key: 'aegis',
    name: 'Aegis',
    hp: 215,
    speedTiles: 1.02,
    radiusRatio: 0.34,
    armor: 0.55,
    reward: 26,
    coreDamage: 2,
    color: '#E8C56E',
    stroke: '#FFF0B8',
    sides: 8,
  },
  splitter: {
    key: 'splitter',
    name: 'Splitter',
    hp: 135,
    speedTiles: 1.4,
    radiusRatio: 0.31,
    armor: 0.08,
    reward: 20,
    coreDamage: 2,
    color: '#A755FF',
    stroke: '#DFC2FF',
    sides: 4,
  },
  mini_splitter: {
    key: 'mini_splitter',
    name: 'Shard',
    hp: 46,
    speedTiles: 1.92,
    radiusRatio: 0.19,
    armor: 0,
    reward: 7,
    coreDamage: 1,
    color: '#C78BFF',
    stroke: '#EFE0FF',
    sides: 4,
  },
  wraith: {
    key: 'wraith',
    name: 'Phase-Wraith',
    hp: 105,
    speedTiles: 1.68,
    radiusRatio: 0.28,
    armor: 0.05,
    reward: 22,
    coreDamage: 2,
    color: '#38BDF8',
    stroke: '#BAE6FD',
    sides: 3,
  },
  mirror_drone: {
    key: 'mirror_drone',
    name: 'Chrome Sentinel',
    hp: 190,
    speedTiles: 1.24,
    radiusRatio: 0.31,
    armor: 0.45,
    reward: 28,
    coreDamage: 2,
    color: '#CBD5E1',
    stroke: '#FFFFFF',
    sides: 6,
  },
  boss: {
    key: 'boss',
    name: 'Prism-Boss',
    hp: 1200,
    speedTiles: 0.7,
    radiusRatio: 0.45,
    armor: 0.24,
    reward: 140,
    coreDamage: 5,
    color: '#FF5588',
    stroke: '#FFFFFF',
    sides: 6,
  },
};

export const THEMES = {
  obsidian: {
    name: 'OBSIDIAN',
    bg: '#07090E',
    vignette: 'rgba(2, 4, 8, 0.76)',
    gridMajor: 'rgba(255, 255, 255, 0.048)',
    gridSub: 'rgba(255, 255, 255, 0.018)',
    gridDot: 'rgba(255, 255, 255, 0.15)',
    rulerText: 'rgba(255, 255, 255, 0.24)',
    conduitOuter: 'rgba(170, 200, 240, 0.12)',
    conduitFill: '#0C1018',
    conduitInner: 'rgba(0, 240, 255, 0.09)',
    chevron: 'rgba(255, 255, 255, 0.2)',
    coreGlow: 'rgba(255, 214, 130, 0.44)',
    coreStroke: '#FFEAB0',
    coreInner: '#FFFFFF',
    towerBase: '#121722',
    towerStroke: '#9BB0CE',
    validHover: 'rgba(0, 240, 255, 0.22)',
    invalidHover: 'rgba(255, 69, 91, 0.26)',
  },
  blueprint: {
    name: 'BLUEPRINT',
    bg: '#061325',
    vignette: 'rgba(3, 10, 22, 0.72)',
    gridMajor: 'rgba(110, 190, 255, 0.095)',
    gridSub: 'rgba(110, 190, 255, 0.035)',
    gridDot: 'rgba(145, 210, 255, 0.25)',
    rulerText: 'rgba(145, 210, 255, 0.38)',
    conduitOuter: 'rgba(120, 200, 255, 0.24)',
    conduitFill: '#091D38',
    conduitInner: 'rgba(120, 215, 255, 0.14)',
    chevron: 'rgba(120, 215, 255, 0.28)',
    coreGlow: 'rgba(85, 225, 255, 0.46)',
    coreStroke: '#9CEEFF',
    coreInner: '#FFFFFF',
    towerBase: '#0C2546',
    towerStroke: '#9ED2FF',
    validHover: 'rgba(59, 244, 255, 0.26)',
    invalidHover: 'rgba(255, 93, 115, 0.28)',
  },
  monochrome: {
    name: 'MONO',
    bg: '#090909',
    vignette: 'rgba(0, 0, 0, 0.75)',
    gridMajor: 'rgba(255, 255, 255, 0.055)',
    gridSub: 'rgba(255, 255, 255, 0.022)',
    gridDot: 'rgba(255, 255, 255, 0.16)',
    rulerText: 'rgba(255, 255, 255, 0.26)',
    conduitOuter: 'rgba(255, 255, 255, 0.14)',
    conduitFill: '#121212',
    conduitInner: 'rgba(255, 255, 255, 0.08)',
    chevron: 'rgba(255, 255, 255, 0.22)',
    coreGlow: 'rgba(255, 255, 255, 0.36)',
    coreStroke: '#F2F2F2',
    coreInner: '#FFFFFF',
    towerBase: '#181818',
    towerStroke: '#C8C8C8',
    validHover: 'rgba(255, 255, 255, 0.2)',
    invalidHover: 'rgba(255, 107, 107, 0.26)',
  },
};

export const THEME_ORDER = ['obsidian', 'blueprint', 'monochrome'];
