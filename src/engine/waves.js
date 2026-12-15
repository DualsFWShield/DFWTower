import { DIFFICULTIES, MAX_WAVES, PERK_POOL, PERK_WAVES } from '../core/config.js';
import { Enemy } from '../entities/enemy.js';

export function getActiveLanesForWave(waveNumber, laneCount) {
  const count = Math.max(1, laneCount);
  if (waveNumber <= 1) return [0];
  if (waveNumber === 2) return count >= 2 ? [0, 1] : [0];
  if (waveNumber <= 4) {
    const n = Math.min(count, 3);
    return Array.from({ length: n }, (_, i) => i);
  }
  return Array.from({ length: count }, (_, i) => i);
}

export function getWavePreview(waveNumber, laneCount) {
  const activeList = getActiveLanesForWave(waveNumber, laneCount);
  return {
    activeLanes: new Set(activeList),
    hasBoss: waveNumber > 0 && waveNumber % 5 === 0,
  };
}

export function pickThreePerks() {
  const pool = PERK_POOL.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export function buildWaveQueue(waveNumber, laneCount = 4, difficultyId = 'standard') {
  const queue = [];
  const activeLanes = getActiveLanesForWave(waveNumber, laneCount);
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.standard;
  let cursor = 0.25;

  const pushGroup = (count, type, interval, hpScale, speedScale = 1, laneOffset = 0) => {
    for (let i = 0; i < count; i++) {
      queue.push({
        spawnAt: cursor,
        type,
        laneIndex: activeLanes[(i + laneOffset) % activeLanes.length],
        hpScale: hpScale * diff.hpMult,
        speedScale,
      });
      cursor += interval;
    }
  };

  if (waveNumber === 1) {
    // Gentle single-lane introduction
    pushGroup(7, 'swarmer', 1.05, 0.72);
  } else if (waveNumber === 2) {
    pushGroup(10, 'swarmer', 0.88, 0.82);
  } else if (waveNumber === 3) {
    pushGroup(8, 'swarmer', 0.78, 0.88);
    cursor += 0.6;
    pushGroup(2, 'aegis', 1.5, 0.85, 1, 1);
  } else if (waveNumber === 4) {
    pushGroup(9, 'swarmer', 0.7, 0.94);
    pushGroup(3, 'splitter', 1.25, 0.9, 1, 2);
  } else {
    const hpScale = 0.92 + (waveNumber - 1) * 0.14 + Math.max(0, waveNumber - 14) * 0.08;
    const speedScale = Math.min(1.36, 1 + Math.max(0, waveNumber - 10) * 0.013);
    const swarmerCount = Math.min(26, 7 + Math.floor(waveNumber * 0.75));
    const aegisCount = Math.min(12, 2 + Math.floor(waveNumber * 0.36));
    const splitterCount = Math.min(12, 2 + Math.floor(waveNumber * 0.32));

    pushGroup(swarmerCount, 'swarmer', Math.max(0.34, 0.74 - waveNumber * 0.014), hpScale, speedScale, waveNumber);
    cursor += 0.45;
    pushGroup(aegisCount, 'aegis', Math.max(0.78, 1.28 - waveNumber * 0.015), hpScale, speedScale, waveNumber + 1);
    cursor += 0.35;
    pushGroup(splitterCount, 'splitter', Math.max(0.68, 1.18 - waveNumber * 0.014), hpScale, speedScale, waveNumber + 2);

    if (waveNumber >= 6) {
      const wraithCount = Math.min(10, 1 + Math.floor((waveNumber - 4) * 0.35));
      cursor += 0.35;
      pushGroup(wraithCount, 'wraith', 0.95, hpScale, speedScale, waveNumber + 1);
    }

    if (waveNumber >= 8) {
      const droneCount = Math.min(8, 1 + Math.floor((waveNumber - 6) * 0.3));
      cursor += 0.35;
      pushGroup(droneCount, 'mirror_drone', 1.05, hpScale, speedScale, waveNumber + 3);
    }

    if (waveNumber % 5 === 0) {
      const bossCount = waveNumber > MAX_WAVES ? 1 + Math.floor((waveNumber - MAX_WAVES) / 10) : 1;
      cursor += 0.85;
      pushGroup(bossCount, 'boss', 2.2, hpScale * 1.08, Math.min(1.18, speedScale), waveNumber);
    }
  }

  queue.sort((a, b) => a.spawnAt - b.spawnAt);
  return queue;
}

export class WaveManager {
  constructor() {
    this.queue = [];
    this.waveTimer = 0;
  }

  reset() {
    this.queue = [];
    this.waveTimer = 0;
  }

  startNextWave(state, grid) {
    if (state.phase === 'wave' || state.phase === 'gameover' || state.phase === 'perk') return false;
    if (state.phase === 'victory' && !state.endless) return false;

    state.wave += 1;
    state.phase = 'wave';
    this.queue = buildWaveQueue(state.wave, grid.lanes.length, state.difficultyId);
    this.waveTimer = 0;
    state.hudDirty = true;
    return true;
  }

  update(dt, state, grid) {
    if (state.phase !== 'wave') return null;

    this.waveTimer += dt;
    while (this.queue.length > 0 && this.queue[0].spawnAt <= this.waveTimer) {
      const item = this.queue.shift();
      const enemy = new Enemy({
        id: state.nextEnemyId++,
        type: item.type,
        laneIndex: item.laneIndex,
        hpScale: item.hpScale,
        speedScale: item.speedScale,
      });
      enemy.updatePosition(grid);
      state.enemies.push(enemy);
    }

    // Check wave completion
    if (this.queue.length === 0 && state.enemies.length === 0) {
      const bonus = 35 + state.wave * 7;
      const diff = DIFFICULTIES[state.difficultyId] || DIFFICULTIES.standard;
      state.flux += bonus;
      state.score += Math.round((bonus * 2 + state.wave * 55) * diff.scoreMult);

      if (state.wave >= state.maxWaves && !state.endless) {
        state.phase = 'victory';
        state.hudDirty = true;
        return { completed: true, victory: true, bonus };
      }

      const offerPerk = PERK_WAVES.includes(state.wave) || (state.endless && state.wave % 5 === 0);
      if (offerPerk) {
        state.pendingPerkChoices = pickThreePerks();
        state.phase = 'perk';
        state.hudDirty = true;
        return { completed: true, perk: true, bonus };
      }

      state.phase = 'ready';
      state.hudDirty = true;
      return { completed: true, victory: false, bonus };
    }

    return null;
  }
}
