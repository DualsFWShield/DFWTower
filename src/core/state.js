import {
  DIFFICULTIES,
  HIGH_SCORE_KEY,
  MAP_ORDER,
  MAX_WAVES,
  SAVE_RUN_KEY,
  SETTINGS_KEY,
  STARTING_FLUX,
  THEME_ORDER,
  TOWER_TYPES,
} from './config.js';
import { Tower } from '../entities/tower.js';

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

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSettings(state) {
  try {
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        theme: state.theme,
        muted: state.muted,
        hapticsEnabled: state.hapticsEnabled,
        autoWave: state.autoWave,
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function serializeRun(state) {
  const resumeWave = state.phase === 'wave' ? Math.max(0, state.wave - 1) : state.wave;
  const resumePhase = state.phase === 'perk' ? 'perk' : 'ready';

  return {
    version: 2,
    mapId: state.mapId,
    difficultyId: state.difficultyId,
    flux: Math.floor(state.flux),
    coreHp: state.coreHp,
    maxCoreHp: state.maxCoreHp,
    wave: resumeWave,
    endless: Boolean(state.endless),
    autoWave: Boolean(state.autoWave),
    phase: resumePhase,
    score: Math.floor(state.score),
    kills: state.kills,
    overdrive: Math.round(state.overdrive),
    perks: state.perks || {},
    lastHealPerkWave: Number.isFinite(state.lastHealPerkWave) ? state.lastHealPerkWave : -99,
    pendingPerkChoices: resumePhase === 'perk' ? state.pendingPerkChoices : null,
    towers: state.towers.map((t) => ({
      type: t.type,
      col: t.col,
      row: t.row,
      angleDeg: t.angleDeg,
      level: t.level,
      totalInvested: t.totalInvested,
    })),
    savedAt: Date.now(),
  };
}

export function saveRunState(state) {
  if (!state || state.phase === 'gameover' || state.phase === 'victory') return false;
  if (state.wave === 0 && state.towers.length === 0) return false;
  try {
    window.localStorage.setItem(SAVE_RUN_KEY, JSON.stringify(serializeRun(state)));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedRun() {
  try {
    const raw = window.localStorage.getItem(SAVE_RUN_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !Array.isArray(data.towers)) return null;
    if (data.coreHp <= 0) return null;
    return data;
  } catch {
    return null;
  }
}

export function clearSavedRun() {
  try {
    window.localStorage.removeItem(SAVE_RUN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function applySavedRunToState(state, saved) {
  if (!saved) return false;
  state.mapId = saved.mapId || MAP_ORDER[0];
  state.difficultyId = DIFFICULTIES[saved.difficultyId] ? saved.difficultyId : 'standard';
  state.flux = Number.isFinite(saved.flux) ? saved.flux : STARTING_FLUX;
  state.coreHp = Number.isFinite(saved.coreHp) ? saved.coreHp : STARTING_CORE_HP_FALLBACK(state.difficultyId);
  state.maxCoreHp = Number.isFinite(saved.maxCoreHp) ? saved.maxCoreHp : state.coreHp;
  state.wave = Number.isFinite(saved.wave) ? saved.wave : 0;
  state.endless = Boolean(saved.endless);
  state.phase = saved.phase === 'perk' && Array.isArray(saved.pendingPerkChoices) ? 'perk' : 'ready';
  state.score = Number.isFinite(saved.score) ? saved.score : 0;
  state.kills = Number.isFinite(saved.kills) ? saved.kills : 0;
  state.overdrive = Number.isFinite(saved.overdrive) ? saved.overdrive : 0;
  state.overdriveTimer = 0;
  state.overdriveCooldown = 0;
  state.buildCooldowns = {};
  state.perks = saved.perks && typeof saved.perks === 'object' ? { ...saved.perks } : {};
  state.lastHealPerkWave = Number.isFinite(saved.lastHealPerkWave) ? saved.lastHealPerkWave : -99;
  state.pendingPerkChoices = state.phase === 'perk' ? saved.pendingPerkChoices : null;

  state.towers = [];
  let maxId = 1;
  for (const rawT of saved.towers) {
    if (!TOWER_TYPES[rawT.type]) continue;
    const tw = new Tower({
      id: maxId++,
      type: rawT.type,
      col: rawT.col,
      row: rawT.row,
      angleDeg: rawT.angleDeg,
    });
    tw.level = Math.max(1, Math.min(5, rawT.level || 1));
    if (Number.isFinite(rawT.totalInvested)) {
      tw.totalInvested = rawT.totalInvested;
    }
    state.towers.push(tw);
  }
  state.nextTowerId = maxId;
  state.hudDirty = true;
  return true;
}

function STARTING_CORE_HP_FALLBACK(diffId) {
  return (DIFFICULTIES[diffId] || DIFFICULTIES.standard).coreHp;
}

export function createInitialState(mapId = MAP_ORDER[0], difficultyId = 'standard') {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.standard;
  const settings = loadSettings();

  return {
    mapId,
    difficultyId: diff.id,
    flux: STARTING_FLUX + diff.startFluxBonus,
    coreHp: diff.coreHp,
    maxCoreHp: diff.coreHp,
    wave: 0,
    maxWaves: MAX_WAVES,
    endless: false,
    autoWave: Boolean(settings.autoWave),
    phase: 'ready',
    speed: 1,
    paused: false,
    theme: THEME_ORDER.includes(settings.theme) ? settings.theme : THEME_ORDER[0],
    muted: Boolean(settings.muted),
    hapticsEnabled: settings.hapticsEnabled !== undefined ? Boolean(settings.hapticsEnabled) : true,

    dockTab: 'optics',
    codexOpen: false,
    codexTab: 'optics',

    towers: [],
    enemies: [],
    beams: [],
    ghostBeams: [],
    beamHits: [],

    buildCooldowns: {},
    overdrive: 0,
    overdriveTimer: 0,
    overdriveCooldown: 0,

    perks: {},
    lastHealPerkWave: -99,
    pendingPerkChoices: null,

    selectedTowerId: null,
    buildType: 'emitter',
    placementAngle: TOWER_TYPES.emitter.defaultAngle,
    hoverCell: null,
    pendingTouchCell: null,

    nextTowerId: 1,
    nextEnemyId: 1,

    score: 0,
    kills: 0,
    highScore: loadHighScore(),

    toastText: '',
    toastTimer: 0,
    toastShowReset: false,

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
  const prevHaptics = state.hapticsEnabled;
  const prevAuto = state.autoWave;
  const prevHigh = state.highScore;
  const fresh = createInitialState(nextMapId, nextDifficultyId);
  Object.assign(state, fresh);
  state.theme = prevTheme;
  state.muted = prevMuted;
  state.hapticsEnabled = prevHaptics;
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
