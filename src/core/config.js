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

export const DIFFICULTIES = {
  relaxed: {
    id: 'relaxed',
    label: 'RELAXED',
    desc: '0.75× Enemy HP • +100 Flux • 30 Core',
    hpMult: 0.75,
    startFluxBonus: 100,
    coreHp: 30,
    scoreMult: 0.85,
  },
  standard: {
    id: 'standard',
    label: 'STANDARD',
    desc: 'Balanced optical containment',
    hpMult: 1.0,
    startFluxBonus: 0,
    coreHp: 25,
    scoreMult: 1.0,
  },
  overclock: {
    id: 'overclock',
    label: 'OVERCLOCK',
    desc: '1.30× Enemy HP • 20 Core • +25% Score',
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
    subtitle: '4 symmetrical converging conduits',
    coreCol: 13,
    coreRow: 7,
    paths: [
      // Lane 0 (NW)
      [[-1.5, 2], [3, 2], [3, 5], [6, 5], [6, 1], [11, 1], [11, 3], [13, 3], [13, 6.2]],
      // Lane 1 (NE)
      [[27.5, 2], [23, 2], [23, 5], [20, 5], [20, 1], [15, 1], [15, 3], [13, 3], [13, 6.2]],
      // Lane 2 (SW)
      [[-1.5, 12], [3, 12], [3, 9], [6, 9], [6, 13], [11, 13], [11, 11], [13, 11], [13, 7.8]],
      // Lane 3 (SE)
      [[27.5, 12], [23, 12], [23, 9], [20, 9], [20, 13], [15, 13], [15, 11], [13, 11], [13, 7.8]],
    ],
  },
  helix: {
    id: 'helix',
    name: '02 // HELIX LABYRINTH',
    subtitle: 'Twin winding corridors & wide mirror galleries',
    coreCol: 13,
    coreRow: 7,
    paths: [
      // Lane 0 (West Twin-S)
      [[-1.5, 2], [4, 2], [4, 12], [9, 12], [9, 2], [13, 2], [13, 6.2]],
      // Lane 1 (East Twin-S)
      [[27.5, 12], [22, 12], [22, 2], [17, 2], [17, 12], [13, 12], [13, 7.8]],
    ],
  },
  crucible: {
    id: 'crucible',
    name: '03 // PRISM CRUCIBLE',
    subtitle: '4 diamond-ring conduits looping the Core',
    coreCol: 13,
    coreRow: 7,
    paths: [
      // Lane 0 (Top-Left Ring)
      [[-1.5, 4], [5, 4], [5, 1], [10, 1], [10, 4], [13, 4], [13, 6.2]],
      // Lane 1 (Top-Right Ring)
      [[27.5, 4], [21, 4], [21, 1], [16, 1], [16, 4], [13, 4], [13, 6.2]],
      // Lane 2 (Bottom-Left Ring)
      [[-1.5, 10], [5, 10], [5, 13], [10, 13], [10, 10], [13, 10], [13, 7.8]],
      // Lane 3 (Bottom-Right Ring)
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
    label: 'WHITE',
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
    label: 'AMBER',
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
    name: 'Polished Quartz',
    badge: 'OPTICS',
    desc: '+15% extra damage bonus on every Mirror bounce.',
    accent: '#DCEBFF',
  },
  {
    id: 'cryo_dispersion',
    name: 'Cryo Dispersion',
    badge: 'CYAN',
    desc: 'Cyan beams slow enemies to 55% and last +1.0s longer.',
    accent: '#00F0FF',
  },
  {
    id: 'thermal_cascade',
    name: 'Thermal Cascade',
    badge: 'AMBER',
    desc: 'Burning enemies detonate on death, scorching nearby foes.',
    accent: '#FFB800',
  },
  {
    id: 'photon_harvester',
    name: 'Photon Harvester',
    badge: 'FLUX',
    desc: '+25% Flux earned from every enemy elimination.',
    accent: '#34D399',
  },
  {
    id: 'harmonic_overclock',
    name: 'Harmonic Overclock',
    badge: 'PULSE',
    desc: 'Resonators charge +40% faster and push enemies +30% farther.',
    accent: '#00F0FF',
  },
  {
    id: 'wide_aperture',
    name: 'Wide-Aperture Lens',
    badge: 'BEAM',
    desc: '+20% global beam DPS and wider laser collision radius.',
    accent: '#FF2A85',
  },
  {
    id: 'core_reinforcement',
    name: 'Core Reinforcement',
    badge: 'CORE',
    desc: 'Restore +6 Core HP and increase Max Core HP by +4.',
    accent: '#FFEAB0',
  },
  {
    id: 'prism_overcharge',
    name: 'Prism Overcharge',
    badge: 'PRISM',
    desc: '+15% split power retention on Prisms and Beam Forks.',
    accent: '#FF2A85',
  },
];

export const TOWER_TYPES = {
  emitter: {
    key: 'emitter',
    name: 'EMITTER',
    cost: 100,
    upgradeCosts: [110, 180],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    levels: [
      { dps: 42, rangeTiles: 16 },
      { dps: 64, rangeTiles: 22 },
      { dps: 94, rangeTiles: 29 },
    ],
  },
  mirror: {
    key: 'mirror',
    name: 'MIRROR',
    cost: 50,
    upgradeCosts: [70, 115],
    rotateStep: 22.5,
    defaultAngle: 45,
    rotatable: true,
    maxMultiplier: 9.0,
    levels: [
      { bounceBonus: 0.3 },
      { bounceBonus: 0.4 },
      { bounceBonus: 0.55 },
    ],
  },
  prism: {
    key: 'prism',
    name: 'PRISM',
    cost: 140,
    upgradeCosts: [165, 245],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    levels: [
      { splitRatio: 0.65, rangeTiles: 15 },
      { splitRatio: 0.8, rangeTiles: 19 },
      { splitRatio: 1.0, rangeTiles: 24 },
    ],
  },
  fork: {
    key: 'fork',
    name: 'FORK',
    cost: 120,
    upgradeCosts: [140, 210],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    levels: [
      { splitRatio: 0.7, rangeTiles: 14 },
      { splitRatio: 0.85, rangeTiles: 18 },
      { splitRatio: 1.0, rangeTiles: 22 },
    ],
  },
  resonator: {
    key: 'resonator',
    name: 'RESONATOR',
    cost: 180,
    upgradeCosts: [190, 280],
    rotateStep: 0,
    defaultAngle: 0,
    rotatable: false,
    levels: [
      { chargeRate: 52, radiusTiles: 3.3, damage: 90, knockbackTiles: 1.0 },
      { chargeRate: 68, radiusTiles: 4.0, damage: 145, knockbackTiles: 1.3 },
      { chargeRate: 86, radiusTiles: 4.8, damage: 220, knockbackTiles: 1.6 },
    ],
  },
  amp: {
    key: 'amp',
    name: 'AMP',
    cost: 220,
    upgradeCosts: [210, 305],
    rotateStep: 45,
    defaultAngle: 0,
    rotatable: true,
    levels: [
      { mult: 1.65, widthScale: 1.8, pierceShield: true },
      { mult: 1.9, widthScale: 2.0, pierceShield: true },
      { mult: 2.25, widthScale: 2.25, pierceShield: true },
    ],
  },
};

export const TOWER_ORDER = ['emitter', 'mirror', 'prism', 'fork', 'resonator', 'amp'];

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
