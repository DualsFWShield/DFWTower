import {
  EARLY_SEND_BONUS,
  OVERDRIVE_CONFIG,
  REPAIR_PULSE_COOLDOWN,
  THEME_ORDER,
  TOWER_ORDER,
  TOWER_TYPES,
} from './core/config.js';
import { Grid } from './core/grid.js';
import {
  applySavedRunToState,
  clearSavedRun,
  createInitialState,
  loadSavedRun,
  resetState,
  saveRunState,
  saveSettings,
} from './core/state.js';
import { Tower, getDynamicTowerCost, normalizeAngle } from './entities/tower.js';
import { ParticleSystem } from './entities/particles.js';
import { GameLoop } from './engine/gameLoop.js';
import { computeBeams } from './engine/raycaster.js';
import { WaveManager } from './engine/waves.js';
import { SynthAudio } from './audio/synth.js';
import { CanvasRenderer } from './render/canvas.js';
import { HUDController } from './ui/hud.js';
import { InspectorController } from './ui/inspector.js';

const canvas = document.getElementById('game-canvas');
const state = createInitialState();
const grid = new Grid(state.mapId);
const particles = new ParticleSystem();
const waveManager = new WaveManager();
const synth = new SynthAudio();
synth.setMuted(state.muted);
synth.setHapticsEnabled(state.hapticsEnabled);

const renderer = new CanvasRenderer(canvas, grid);

let loop = null;
let hud = null;
let inspector = null;

function showToast(text, duration = 3.5, showReset = false) {
  state.toastText = text;
  state.toastTimer = duration;
  state.toastShowReset = showReset;
  state.hudDirty = true;
}

function updateGhostPreview() {
  const previewCell = state.pendingTouchCell || state.hoverCell;
  if (!previewCell || !state.buildType) {
    state.ghostBeams = [];
    return;
  }
  const { col, row } = previewCell;
  if (!grid.canPlace(col, row, state.towers)) {
    state.ghostBeams = [];
    return;
  }

  const ghostTower = new Tower({
    id: -999,
    type: state.buildType,
    col,
    row,
    angleDeg: state.placementAngle,
  });

  const simTowers = [...state.towers, ghostTower];
  const res = computeBeams(simTowers, grid, { updateResonators: false, state });
  state.ghostBeams = res.beams;
}

function refreshOpticsAndUI() {
  loop.recomputeOptics();
  updateGhostPreview();
  state.hudDirty = true;
  hud.sync(state, particles, grid);
  inspector.sync(state);
}

function placeTowerAt(col, row) {
  if (!state.buildType) return false;
  if (!grid.canPlace(col, row, state.towers)) {
    synth.playError();
    return false;
  }

  const def = TOWER_TYPES[state.buildType];
  const cd = state.buildCooldowns[state.buildType] || 0;
  if (cd > 0) {
    synth.playError();
    const pos = grid.cellToWorld(col, row);
    particles.spawnFloatingText(pos.x, pos.y - 8, `RECHARGE ${cd.toFixed(1)}s`, '#00F0FF');
    return false;
  }

  const cost = getDynamicTowerCost(state.buildType, state.towers);
  if (state.flux < cost) {
    synth.playError();
    const pos = grid.cellToWorld(col, row);
    particles.spawnFloatingText(pos.x, pos.y - 8, 'FLUX INSUFFISANT', '#FF455B');
    return false;
  }

  state.flux -= cost;
  if (def.buildCooldown > 0) {
    state.buildCooldowns[state.buildType] = def.buildCooldown;
  }

  const tower = new Tower({
    id: state.nextTowerId++,
    type: state.buildType,
    col,
    row,
    angleDeg: state.placementAngle,
    purchaseCost: cost,
  });
  state.towers.push(tower);
  state.selectedTowerId = tower.id;
  state.pendingTouchCell = null;

  const pos = grid.cellToWorld(col, row);
  particles.spawnBurst(pos.x, pos.y, '#00F0FF', 12, 0.8);
  synth.playPlace();
  saveRunState(state);
  refreshOpticsAndUI();
  return true;
}

function selectDockTab(tab) {
  synth.unlock();
  if (tab !== 'optics' && tab !== 'turret') return;
  state.dockTab = tab;
  if (state.buildType && TOWER_TYPES[state.buildType].category !== tab) {
    state.buildType = tab === 'optics' ? 'emitter' : 'pulse';
    state.placementAngle = TOWER_TYPES[state.buildType].defaultAngle;
    state.pendingTouchCell = null;
    updateGhostPreview();
  }
  synth.playClick();
  hud.sync(state, particles, grid);
}

function selectBuildType(type) {
  synth.unlock();
  const def = TOWER_TYPES[type];
  if (!def) return;
  state.dockTab = def.category;
  if (state.buildType === type) {
    state.buildType = null;
    state.pendingTouchCell = null;
    state.ghostBeams = [];
  } else {
    state.buildType = type;
    state.placementAngle = def.defaultAngle;
    state.selectedTowerId = null;
    updateGhostPreview();
  }
  synth.playClick();
  state.hudDirty = true;
  hud.sync(state, particles, grid);
  inspector.sync(state);
}

function rotateCurrent(dir = 1) {
  synth.unlock();
  if (state.selectedTowerId !== null) {
    const tw = state.towers.find((t) => t.id === state.selectedTowerId);
    if (tw && tw.rotate(dir)) {
      synth.playRotate();
      saveRunState(state);
      refreshOpticsAndUI();
      return true;
    }
  }
  if (state.buildType && TOWER_TYPES[state.buildType].rotatable) {
    const step = TOWER_TYPES[state.buildType].rotateStep * dir;
    state.placementAngle = normalizeAngle(state.buildType, state.placementAngle + step);
    synth.playRotate();
    updateGhostPreview();
    return true;
  }
  return false;
}

function upgradeSelected() {
  synth.unlock();
  if (state.selectedTowerId === null) return;
  const tw = state.towers.find((t) => t.id === state.selectedTowerId);
  if (!tw) return;
  const cost = tw.getUpgradeCost();
  if (cost === null || state.flux < cost) {
    synth.playError();
    return;
  }
  state.flux -= tw.upgrade();
  synth.playUpgrade();
  const pos = grid.cellToWorld(tw.col, tw.row);
  particles.spawnBurst(pos.x, pos.y, '#FFB800', 14, 0.9);
  saveRunState(state);
  refreshOpticsAndUI();
}

function repairSelected() {
  synth.unlock();
  if (state.selectedTowerId === null) return;
  const tw = state.towers.find((t) => t.id === state.selectedTowerId);
  if (!tw) return;
  const cost = tw.getRepairCost();
  if (cost <= 0 || state.flux < cost) {
    synth.playError();
    return;
  }
  state.flux -= cost;
  tw.repair();
  const pos = grid.cellToWorld(tw.col, tw.row);
  particles.spawnBurst(pos.x, pos.y, '#34D399', 12, 0.85);
  particles.spawnFloatingText(pos.x, pos.y - 10, 'RÉPARÉ', '#34D399');
  synth.playRepair();
  saveRunState(state);
  refreshOpticsAndUI();
}

function repairAllTowers() {
  synth.unlock();
  if (state.repairCooldown > 0) {
    synth.playError();
    return;
  }
  let totalCost = 0;
  const targets = [];
  for (let i = 0; i < state.towers.length; i++) {
    const c = state.towers[i].getRepairCost();
    if (c > 0) {
      totalCost += c;
      targets.push(state.towers[i]);
    }
  }
  if (targets.length === 0 || state.flux < totalCost) {
    synth.playError();
    return;
  }
  state.flux -= totalCost;
  state.repairCooldown = REPAIR_PULSE_COOLDOWN;
  for (const tw of targets) {
    tw.repair();
    const pos = grid.cellToWorld(tw.col, tw.row);
    particles.spawnBurst(pos.x, pos.y, '#34D399', 10, 0.8);
  }
  synth.playRepair();
  showToast(`Réseau réparé (${targets.length} structures)`, 2.5);
  saveRunState(state);
  refreshOpticsAndUI();
}

function sellSelected() {
  synth.unlock();
  if (state.selectedTowerId === null) return;
  const idx = state.towers.findIndex((t) => t.id === state.selectedTowerId);
  if (idx === -1) return;
  const tw = state.towers[idx];
  const refund = tw.getSellValue();
  state.flux += refund;
  const pos = grid.cellToWorld(tw.col, tw.row);
  particles.spawnBurst(pos.x, pos.y, '#FF455B', 12, 0.8);
  particles.spawnFloatingText(pos.x, pos.y - 10, `+${refund}`, '#FFB800');
  state.towers.splice(idx, 1);
  state.selectedTowerId = null;
  synth.playSell();
  saveRunState(state);
  refreshOpticsAndUI();
}

function startWave() {
  synth.unlock();
  if (state.phase === 'ready' && state.wave > 0) {
    state.flux += EARLY_SEND_BONUS;
  }
  if (waveManager.startNextWave(state, grid)) {
    state.pendingTouchCell = null;
    synth.playWaveStart();
    saveRunState(state);
    state.hudDirty = true;
    hud.sync(state, particles, grid);
  }
}

function activateOverdrive() {
  synth.unlock();
  if (state.overdrive < 100 || state.overdriveTimer > 0 || state.overdriveCooldown > 0) {
    synth.playError();
    return;
  }
  state.overdrive = 0;
  state.overdriveTimer = OVERDRIVE_CONFIG.duration;
  const corePos = grid.cellToWorld(grid.mapDef.coreCol, grid.mapDef.coreRow);
  particles.spawnShockwave(corePos.x, corePos.y, grid.cellSize * 9, '#00F0FF');
  particles.spawnBurst(corePos.x, corePos.y, '#FFB800', 24, 1.35);
  renderer.addShake(4.5);
  synth.playOverdrive();
  showToast('PRISM OVERDRIVE ACTIF • +80% DÉGÂTS', 3.0);
  refreshOpticsAndUI();
}

function selectPerk(perkId) {
  synth.unlock();
  state.perks[perkId] = (state.perks[perkId] || 0) + 1;
  if (perkId === 'core_reinforcement') {
    state.maxCoreHp += 4;
    state.coreHp = Math.min(state.maxCoreHp, state.coreHp + 6);
    for (const tw of state.towers) tw.repair();
  }
  state.pendingPerkChoices = null;
  state.phase = 'ready';
  synth.playUpgrade();
  saveRunState(state);
  refreshOpticsAndUI();
}

function setSpeed(speed) {
  synth.unlock();
  state.speed = speed;
  state.paused = false;
  synth.playClick();
  state.hudDirty = true;
  hud.sync(state, particles, grid);
}

function togglePause() {
  synth.unlock();
  state.paused = !state.paused;
  synth.playClick();
  state.hudDirty = true;
  hud.sync(state, particles, grid);
}

function toggleMute() {
  state.muted = !state.muted;
  synth.setMuted(state.muted);
  saveSettings(state);
  if (!state.muted) {
    synth.unlock();
    synth.playClick();
  }
  state.hudDirty = true;
  hud.sync(state, particles, grid);
}

function toggleHaptics() {
  state.hapticsEnabled = !state.hapticsEnabled;
  synth.setHapticsEnabled(state.hapticsEnabled);
  saveSettings(state);
  if (state.hapticsEnabled) synth.triggerHaptic('click');
  hud.sync(state, particles, grid);
}

function cycleTheme() {
  synth.unlock();
  const idx = THEME_ORDER.indexOf(state.theme);
  state.theme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
  saveSettings(state);
  synth.playClick();
  state.hudDirty = true;
  hud.sync(state, particles, grid);
}

function toggleLabMenu(force) {
  synth.unlock();
  state.labMenuOpen = typeof force === 'boolean' ? force : !state.labMenuOpen;
  synth.playClick();
  hud.sync(state, particles, grid);
}

function toggleCodex(force) {
  synth.unlock();
  state.codexOpen = typeof force === 'boolean' ? force : !state.codexOpen;
  synth.playClick();
  hud.sync(state, particles, grid);
}

function toggleAutoWave() {
  synth.unlock();
  state.autoWave = !state.autoWave;
  saveSettings(state);
  synth.playClick();
  hud.sync(state, particles, grid);
}

function selectMap(mapId) {
  synth.unlock();
  grid.setMap(mapId);
  restartGame(mapId, state.difficultyId);
}

function selectDifficulty(diffId) {
  synth.unlock();
  restartGame(state.mapId, diffId);
}

function continueEndless() {
  synth.unlock();
  state.endless = true;
  state.phase = 'ready';
  synth.playWaveStart();
  saveRunState(state);
  state.hudDirty = true;
  hud.sync(state, particles, grid);
}

function restartGame(nextMapId = state.mapId, nextDiffId = state.difficultyId) {
  synth.unlock();
  clearSavedRun();
  resetState(state, nextMapId, nextDiffId);
  grid.setMap(state.mapId);
  waveManager.reset();
  particles.clear();
  state.beams = [];
  state.ghostBeams = [];
  state.beamHits = [];
  synth.playClick();
  refreshOpticsAndUI();
}

hud = new HUDController({
  onStartWave: startWave,
  onSetSpeed: setSpeed,
  onTogglePause: togglePause,
  onActivateOverdrive: activateOverdrive,
  onRepairAll: repairAllTowers,
  onToggleCodex: toggleCodex,
  onSelectCodexTab: (tab) => {
    state.codexTab = tab;
    synth.playClick();
    hud.sync(state, particles, grid);
  },
  onRecenterCamera: () => {
    synth.unlock();
    grid.fitCamera();
    synth.playClick();
  },
  onZoomStep: (factor) => {
    synth.unlock();
    grid.zoomAt(grid.viewWidth * 0.5, grid.viewHeight * 0.5, factor);
    synth.playClick();
  },
  onToggleMute: toggleMute,
  onToggleHaptics: toggleHaptics,
  onCycleTheme: cycleTheme,
  onToggleLabMenu: toggleLabMenu,
  onToggleAutoWave: toggleAutoWave,
  onManualSave: () => {
    synth.unlock();
    if (saveRunState(state)) {
      synth.playUpgrade();
      showToast('Partie sauvegardée • Reprenez à tout moment', 2.8);
    } else {
      synth.playError();
      showToast('Posez une tour ou lancez une vague avant de sauvegarder', 2.8);
    }
    state.labMenuOpen = false;
    hud.sync(state, particles, grid);
  },
  onSelectMap: selectMap,
  onSelectDifficulty: selectDifficulty,
  onSelectDockTab: selectDockTab,
  onRotatePending: () => rotateCurrent(1),
  onConfirmTouchBuild: () => {
    if (state.pendingTouchCell) {
      placeTowerAt(state.pendingTouchCell.col, state.pendingTouchCell.row);
    }
  },
  onCancelTouchBuild: () => {
    state.pendingTouchCell = null;
    state.ghostBeams = [];
    synth.playClick();
    hud.sync(state, particles, grid);
  },
  onSelectBuildType: selectBuildType,
  onSelectPerk: selectPerk,
  onContinueEndless: continueEndless,
  onRestart: () => restartGame(),
});

inspector = new InspectorController({
  onCloseInspector: () => {
    state.selectedTowerId = null;
    inspector.sync(state);
  },
  onRotateSelected: () => rotateCurrent(1),
  onUpgradeSelected: upgradeSelected,
  onRepairSelected: repairSelected,
  onSellSelected: sellSelected,
});

loop = new GameLoop({
  state,
  grid,
  renderer,
  particles,
  waveManager,
  synth,
  hud,
  inspector,
});

const activePointers = new Map();
const gesture = {
  panning: false,
  moved: false,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  pinchDist: 0,
  pinchMidX: 0,
  pinchMidY: 0,
};

function getCanvasCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ev.clientX - rect.left,
    y: ev.clientY - rect.top,
  };
}

function handlePrimaryTap(x, y, pointerType) {
  const cell = grid.screenToCell(x, y);
  if (!cell) {
    state.selectedTowerId = null;
    state.pendingTouchCell = null;
    updateGhostPreview();
    hud.sync(state, particles, grid);
    inspector.sync(state);
    return;
  }

  const existing = grid.getTowerAt(cell.col, cell.row, state.towers);
  if (existing) {
    state.selectedTowerId = existing.id;
    state.buildType = null;
    state.pendingTouchCell = null;
    state.ghostBeams = [];
    synth.playClick();
    hud.sync(state, particles, grid);
    inspector.sync(state);
    return;
  }

  if (state.buildType) {
    if (pointerType === 'touch' || pointerType === 'pen') {
      if (
        state.pendingTouchCell &&
        state.pendingTouchCell.col === cell.col &&
        state.pendingTouchCell.row === cell.row
      ) {
        placeTowerAt(cell.col, cell.row);
      } else {
        state.pendingTouchCell = { col: cell.col, row: cell.row };
        state.selectedTowerId = null;
        synth.playClick();
        updateGhostPreview();
        hud.sync(state, particles, grid);
        inspector.sync(state);
      }
    } else {
      placeTowerAt(cell.col, cell.row);
    }
  } else {
    state.selectedTowerId = null;
    state.pendingTouchCell = null;
    inspector.sync(state);
    hud.sync(state, particles, grid);
  }
}

canvas.addEventListener('pointerdown', (ev) => {
  synth.unlock();
  if (state.labMenuOpen) {
    state.labMenuOpen = false;
    hud.sync(state, particles, grid);
  }
  const pt = getCanvasCoords(ev);
  activePointers.set(ev.pointerId, pt);
  try {
    canvas.setPointerCapture(ev.pointerId);
  } catch {
    // Ignore if unavailable
  }

  if (activePointers.size === 1) {
    gesture.panning = ev.button === 1;
    gesture.moved = false;
    gesture.startX = pt.x;
    gesture.startY = pt.y;
    gesture.lastX = pt.x;
    gesture.lastY = pt.y;
  } else if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    gesture.pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    gesture.pinchMidX = (pts[0].x + pts[1].x) * 0.5;
    gesture.pinchMidY = (pts[0].y + pts[1].y) * 0.5;
    gesture.moved = true;
  }
});

canvas.addEventListener('pointermove', (ev) => {
  const pt = getCanvasCoords(ev);
  if (activePointers.has(ev.pointerId)) {
    activePointers.set(ev.pointerId, pt);
  }

  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const midX = (pts[0].x + pts[1].x) * 0.5;
    const midY = (pts[0].y + pts[1].y) * 0.5;
    grid.panBy(midX - gesture.pinchMidX, midY - gesture.pinchMidY);
    if (gesture.pinchDist > 8 && dist > 8) {
      grid.zoomAt(midX, midY, dist / gesture.pinchDist);
    }
    gesture.pinchDist = dist;
    gesture.pinchMidX = midX;
    gesture.pinchMidY = midY;
    gesture.moved = true;
    return;
  }

  if (activePointers.size === 1 && (ev.pointerType !== 'mouse' || gesture.panning)) {
    const dx = pt.x - gesture.lastX;
    const dy = pt.y - gesture.lastY;
    if (Math.hypot(pt.x - gesture.startX, pt.y - gesture.startY) > 8) {
      gesture.moved = true;
      grid.panBy(dx, dy);
    }
    gesture.lastX = pt.x;
    gesture.lastY = pt.y;
    return;
  }

  if (ev.pointerType === 'mouse') {
    const cell = grid.screenToCell(pt.x, pt.y);
    const prev = state.hoverCell;
    if (
      (!cell && !prev) ||
      (cell && prev && cell.col === prev.col && cell.row === prev.row)
    ) {
      return;
    }
    state.hoverCell = cell;
    updateGhostPreview();
  }
});

function onPointerEnd(ev) {
  const wasSingle = activePointers.size === 1;
  const pt = getCanvasCoords(ev);
  activePointers.delete(ev.pointerId);

  if (wasSingle && !gesture.moved && ev.button === 0 && ev.type === 'pointerup') {
    handlePrimaryTap(pt.x, pt.y, ev.pointerType);
  }
  gesture.panning = false;
}

canvas.addEventListener('pointerup', onPointerEnd);
canvas.addEventListener('pointercancel', onPointerEnd);

canvas.addEventListener('mouseleave', () => {
  state.hoverCell = null;
  if (!state.pendingTouchCell) {
    state.ghostBeams = [];
  }
});

canvas.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    const { x, y } = getCanvasCoords(ev);
    const factor = ev.deltaY < 0 ? 1.12 : 0.89;
    grid.zoomAt(x, y, factor);
  },
  { passive: false }
);

canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  synth.unlock();
  const { x, y } = getCanvasCoords(ev);
  const cell = grid.screenToCell(x, y);

  if (cell) {
    const existing = grid.getTowerAt(cell.col, cell.row, state.towers);
    if (existing) {
      state.selectedTowerId = existing.id;
      if (existing.rotate(1)) {
        synth.playRotate();
        saveRunState(state);
        refreshOpticsAndUI();
        return;
      }
    }
  }

  if (!rotateCurrent(1) && state.buildType) {
    state.buildType = null;
    state.pendingTouchCell = null;
    state.ghostBeams = [];
    hud.sync(state, particles, grid);
  }
});

window.addEventListener('keydown', (ev) => {
  if (ev.target && ['INPUT', 'TEXTAREA'].includes(ev.target.tagName)) return;

  const key = ev.key.toLowerCase();
  if (key >= '1' && key <= '9') {
    const idx = Number.parseInt(key, 10) - 1;
    if (TOWER_ORDER[idx]) selectBuildType(TOWER_ORDER[idx]);
  } else if (key === '0') {
    if (TOWER_ORDER[9]) selectBuildType(TOWER_ORDER[9]);
  } else if (key === 'r') {
    rotateCurrent(ev.shiftKey ? -1 : 1);
  } else if (key === 'u') {
    upgradeSelected();
  } else if (key === 'e') {
    repairAllTowers();
  } else if (key === 'x' || key === 'delete' || key === 'backspace') {
    sellSelected();
  } else if (key === 'q') {
    activateOverdrive();
  } else if (key === 'f') {
    grid.fitCamera();
    synth.playClick();
  } else if (key === '?' || key === 'h') {
    toggleCodex();
  } else if (ev.code === 'Space') {
    ev.preventDefault();
    togglePause();
  } else if (key === 'enter') {
    startWave();
  } else if (key === 'm') {
    toggleMute();
  } else if (key === 'escape') {
    if (state.codexOpen) {
      state.codexOpen = false;
    } else if (state.labMenuOpen) {
      state.labMenuOpen = false;
    } else if (state.pendingTouchCell) {
      state.pendingTouchCell = null;
      state.ghostBeams = [];
    } else if (state.buildType) {
      state.buildType = null;
      state.ghostBeams = [];
    } else {
      state.selectedTowerId = null;
    }
    hud.sync(state, particles, grid);
    inspector.sync(state);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveRunState(state);
  }
});
window.addEventListener('pagehide', () => saveRunState(state));
window.addEventListener('beforeunload', () => saveRunState(state));

function handleResize() {
  renderer.resize();
  for (let i = 0; i < state.enemies.length; i++) {
    state.enemies[i].updatePosition(grid);
  }
  refreshOpticsAndUI();
}

window.addEventListener('resize', handleResize);

if ('serviceWorker' in navigator && /^https?:/.test(window.location.protocol)) {
  const isCapacitorNative = Boolean(
    window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()
  );
  if (!isCapacitorNative) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

const savedRun = loadSavedRun();
if (savedRun && applySavedRunToState(state, savedRun)) {
  grid.setMap(state.mapId);
  const wDisp = Math.max(1, state.wave + 1);
  showToast(`Session reprise • Prêt pour Vague ${String(wDisp).padStart(2, '0')}`, 5.5, true);
}

handleResize();
loop.start();
