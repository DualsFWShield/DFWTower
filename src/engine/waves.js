import { DIFFICULTIES, MAX_WAVES, PERK_POOL, PERK_WAVES } from '../core/config.js';
import { Enemy } from '../entities/enemy.js';

const BOSS_ROTATION = ['boss', 'boss_emp', 'boss_titan', 'boss_overlord'];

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
    pushGroup(7, 'swarmer', 1.0, 0.78);
  } else if (waveNumber === 2) {
    pushGroup(10, 'swarmer', 0.85, 0.88);
  } else if (waveNumber === 3) {
    pushGroup(8, 'swarmer', 0.75, 0.96);
    cursor += 0.5;
    pushGroup(3, 'aegis', 1.4, 0.95, 1, 1);
  } else if (waveNumber === 4) {
    pushGroup(9, 'swarmer', 0.68, 1.02);
    pushGroup(4, 'splitter', 1.15, 1.02, 1, 2);
  } else {
    // True exponential curve for 40-wave campaign & Endless
    const expScale = Math.pow(1.135, waveNumber - 4);
    const speedScale = Math.min(1.42, 1 + Math.max(0, waveNumber - 8) * 0.012);

    const swarmerCount = Math.min(28, 7 + Math.floor(waveNumber * 0.65));
    const aegisCount = Math.min(14, 2 + Math.floor(waveNumber * 0.32));
    const splitterCount = Math.min(12, 2 + Math.floor(waveNumber * 0.28));

    pushGroup(swarmerCount, 'swarmer', Math.max(0.28, 0.7 - waveNumber * 0.011), expScale, speedScale, waveNumber);
    cursor += 0.4;
    pushGroup(aegisCount, 'aegis', Math.max(0.62, 1.2 - waveNumber * 0.012), expScale, speedScale, waveNumber + 1);
    cursor += 0.3;
    pushGroup(splitterCount, 'splitter', Math.max(0.58, 1.12 - waveNumber * 0.011), expScale, speedScale, waveNumber + 2);

    if (waveNumber >= 6) {
      const wraithCount = Math.min(10, 1 + Math.floor((waveNumber - 4) * 0.3));
      cursor += 0.3;
      pushGroup(wraithCount, 'wraith', 0.88, expScale, speedScale, waveNumber + 1);
    }

    if (waveNumber >= 7) {
      const disruptorCount = Math.min(8, 1 + Math.floor((waveNumber - 5) * 0.22));
      cursor += 0.35;
      pushGroup(disruptorCount, 'disruptor', 1.1, expScale, speedScale, waveNumber + 2);
    }

    if (waveNumber >= 8) {
      const droneCount = Math.min(10, 1 + Math.floor((waveNumber - 6) * 0.25));
      cursor += 0.3;
      pushGroup(droneCount, 'mirror_drone', 0.95, expScale, speedScale, waveNumber + 3);
    }

    if (waveNumber >= 11) {
      const ravagerCount = Math.min(8, 1 + Math.floor((waveNumber - 9) * 0.22));
      cursor += 0.35;
      pushGroup(ravagerCount, 'ravager', 1.15, expScale, speedScale, waveNumber);
    }

    if (waveNumber >= 14) {
      const leechCount = Math.min(9, 1 + Math.floor((waveNumber - 12) * 0.24));
      cursor += 0.3;
      pushGroup(leechCount, 'leech', 0.82, expScale, speedScale, waveNumber + 1);
    }

    if (waveNumber >= 16) {
      const medicCount = Math.min(6, 1 + Math.floor((waveNumber - 14) * 0.16));
      cursor += 0.3;
      pushGroup(medicCount, 'medic', 1.25, expScale, speedScale, waveNumber + 2);
    }

    if (waveNumber >= 22) {
      const juggCount = Math.min(6, 1 + Math.floor((waveNumber - 20) * 0.2));
      cursor += 0.4;
      pushGroup(juggCount, 'juggernaut', 1.5, expScale, speedScale, waveNumber + 3);
    }

    if (waveNumber % 5 === 0) {
      const bossSlot = (Math.floor(waveNumber / 5) - 1) % BOSS_ROTATION.length;
      const bossType = BOSS_ROTATION[bossSlot];
      const bossCount = waveNumber > MAX_WAVES ? 1 + Math.floor((waveNumber - MAX_WAVES) / 15) : 1;
      cursor += 0.85;
      pushGroup(bossCount, bossType, 2.5, expScale * 1.15, Math.min(1.16, speedScale), waveNumber);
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

    if (this.queue.length === 0 && state.enemies.length === 0) {
      const bonus = 25 + state.wave * 4;
      const diff = DIFFICULTIES[state.difficultyId] || DIFFICULTIES.standard;
      state.flux += bonus;
      state.score += Math.round((bonus * 2 + state.wave * 60) * diff.scoreMult);

      // Post-wave 20% structural recovery + EMP clear
      for (let i = 0; i < state.towers.length; i++) {
        const tw = state.towers[i];
        tw.disabledTimer = 0;
        tw.overheatTimer = 0;
        tw.rechargeTimer = 0;
        tw.heat = 0;
        if (tw.hp < tw.maxHp) {
          tw.hp = Math.min(tw.maxHp, tw.hp + Math.round(tw.maxHp * 0.2));
        }
      }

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
