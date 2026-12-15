import {
  DIFFICULTIES,
  HIGH_SCORE_KEY,
  MAP_ORDER,
  MAX_WAVES,
  STARTING_FLUX,
  THEME_ORDER,
  TOWER_TYPES,
} from './config.js';

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    const val = Number.parseInt(raw || '0', 10);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score) {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // Ignore storage errors
  }
}

export function createInitialState(mapId = MAP_ORDER[0], difficultyId = 'standard') {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.standard;
  return {
    mapId,
    difficultyId: diff.id,
    flux: STARTING_FLUX + diff.startFluxBonus,
    coreHp: diff.coreHp,
    maxCoreHp: diff.coreHp,
    wave: 0,
    maxWaves: MAX_WAVES,
    endless: false,
    autoWave: false,
    phase: 'ready', // 'ready' | 'wave' | 'perk' | 'victory' | 'gameover'
    speed: 1,
    paused: false,
    theme: THEME_ORDER[0],
    muted: false,

    towers: [],
    enemies: [],
    beams: [],
    ghostBeams: [],
    beamHits: [],

    // Active Overdrive ability
    overdrive: 0, // 0..100
    overdriveTimer: 0, // > 0 when active

    // Roguelite calibration perks: map perkId -> stack count
    perks: {},
    pendingPerkChoices: null,

    selectedTowerId: null,
    buildType: 'emitter',
    placementAngle: TOWER_TYPES.emitter.defaultAngle,
    hoverCell: null,
    pendingTouchCell: null, // Locked cell for touch confirm bar

    nextTowerId: 1,
    nextEnemyId: 1,

    score: 0,
    kills: 0,
    highScore: loadHighScore(),

    coreHitFlash: 0,
    elapsedTime: 0,
    fps: 60,
    showHint: true,
    labMenuOpen: false,
    hudDirty: true,
  };
}

export function resetState(state, nextMapId = state.mapId, nextDifficultyId = state.difficultyId) {
  const prevTheme = state.theme;
  const prevMuted = state.muted;
  const prevAuto = state.autoWave;
  const prevHigh = state.highScore;
  const fresh = createInitialState(nextMapId, nextDifficultyId);
  Object.assign(state, fresh);
  state.theme = prevTheme;
  state.muted = prevMuted;
  state.autoWave = prevAuto;
  state.highScore = Math.max(prevHigh, fresh.highScore);
  state.hudDirty = true;
}

export function updateHighScoreIfNeeded(state) {
  if (state.score > state.highScore) {
    state.highScore = Math.floor(state.score);
    saveHighScore(state.highScore);
  }
}

export function getPerkCount(state, perkId) {
  return state.perks[perkId] || 0;
}
