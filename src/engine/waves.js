import {
  DIFFICULTIES,
  MAX_WAVES,
  PERK_POOL,
  PERK_WAVES,
  SUPER_WAVE_INTERVAL,
  SUPER_WAVE_THEMES,
} from '../core/config.js';
import { getPerkCount } from '../core/state.js';
import { Enemy } from '../entities/enemy.js';

const BOSS_ROTATION = ['boss', 'boss_emp', 'boss_titan', 'boss_overlord'];

export function isSuperWave(waveNumber) {
  return waveNumber > 0 && waveNumber % SUPER_WAVE_INTERVAL === 0;
}

export function getSuperWaveTheme(waveNumber) {
  if (!isSuperWave(waveNumber)) return null;
  const idx = Math.floor(waveNumber / SUPER_WAVE_INTERVAL) - 1;
  return SUPER_WAVE_THEMES[idx % SUPER_WAVE_THEMES.length];
}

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
  const superWave = isSuperWave(waveNumber);
  return {
    activeLanes: new Set(activeList),
    hasBoss: (waveNumber > 0 && waveNumber % 5 === 0) || superWave,
    isSuperWave: superWave,
    superWaveTitle: superWave ? getSuperWaveTheme(waveNumber) : null,
  };
}

export function pickThreePerks(state = null) {
  const candidates = PERK_POOL.filter((p) => {
    if (p.id === 'core_reinforcement' && state) {
      const healCount = getPerkCount(state, 'core_reinforcement');
      const wavesSinceLast = state.wave - (state.lastHealPerkWave ?? -99);
      return healCount < 2 && wavesSinceLast >= 12 && state.coreHp < state.maxCoreHp;
    }
    return true;
  });

  const pool = candidates.slice();
  const chosen = [];
  while (chosen.length < 3 && pool.length > 0) {
    let totalWeight = 0;
    for (let i = 0; i < pool.length; i++) {
      totalWeight += pool[i].weight || 1.0;
    }
    let roll = Math.random() * totalWeight;
    let pickIdx = 0;
    for (let i = 0; i < pool.length; i++) {
      roll -= pool[i].weight || 1.0;
      if (roll <= 0) {
        pickIdx = i;
        break;
      }
    }
    chosen.push(pool.splice(pickIdx, 1)[0]);
  }
  return chosen;
}

export function buildWaveQueue(waveNumber, laneCount = 4, difficultyId = 'standard') {
  const queue = [];
  const activeLanes = getActiveLanesForWave(waveNumber, laneCount);
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.standard;
  const superWave = isSuperWave(waveNumber);
  let cursor = 0.25;

  const pushGroup = (
    count,
    type,
    interval,
    hpScale,
    speedScale = 1,
    laneOffset = 0,
    startAt = null,
    armorBonus = 0
  ) => {
    let t = startAt !== null ? startAt : cursor;
    for (let i = 0; i < count; i++) {
      queue.push({
        spawnAt: t,
        type,
        laneIndex: activeLanes[(i + laneOffset) % activeLanes.length],
        hpScale: hpScale * diff.hpMult,
        speedScale,
        armorBonus,
      });
      t += interval;
    }
    if (startAt === null) cursor = t;
  };

  if (waveNumber === 1) {
    pushGroup(10, 'swarmer', 0.72, 0.68, 1, 0, null, 0);
  } else if (waveNumber === 2) {
    pushGroup(15, 'swarmer', 0.58, 0.8, 1, 0, null, 0);
  } else if (waveNumber === 3) {
    pushGroup(16, 'swarmer', 0.52, 0.94, 1, 0, null, 0);
    pushGroup(4, 'aegis', 1.1, 0.94, 1, 1, 1.8, 0);
  } else if (waveNumber === 4) {
    pushGroup(20, 'swarmer', 0.44, 1.08, 1, 0, null, 0);
    pushGroup(7, 'splitter', 0.85, 1.08, 1, 2, 1.5, 0);
    pushGroup(4, 'aegis', 1.05, 1.05, 1, 1, 2.2, 0);
  } else {
    // Exponential horde growth + escalating per-wave HP & Armor scaling
    const countExp = Math.pow(1.095, Math.max(0, waveNumber - 3));
    const superCountMult = superWave ? 1.65 : 1.0;
    const cadenceMult = Math.pow(1.055, Math.max(0, waveNumber - 4)) * (superWave ? 1.35 : 1.0);
    const iv = (base, min = 0.11) => Math.max(min, base / cadenceMult);

    const hpScale = Math.pow(1.102, waveNumber - 4) * (superWave ? 1.1 : 1.0);
    const armorBonus = Math.min(0.26, (waveNumber - 4) * 0.0085);
    const bossArmorBonus = Math.min(0.3, (waveNumber - 4) * 0.01);
    const speedScale = Math.min(
      1.36,
      (1 + Math.max(0, waveNumber - 6) * 0.01) * (superWave ? 1.12 : 1.0)
    );

    const swarmerCount = Math.min(95, Math.round(9 * countExp * superCountMult));
    const aegisCount = Math.min(36, Math.round(2.6 * countExp * superCountMult));
    const splitterCount = Math.min(32, Math.round(2.4 * countExp * superCountMult));

    pushGroup(swarmerCount, 'swarmer', iv(0.55, 0.11), hpScale, speedScale, waveNumber, 0.25, armorBonus);
    pushGroup(aegisCount, 'aegis', iv(0.95, 0.22), hpScale, speedScale, waveNumber + 1, 1.2, armorBonus);
    pushGroup(splitterCount, 'splitter', iv(0.9, 0.2), hpScale, speedScale, waveNumber + 2, 1.8, armorBonus);

    if (waveNumber >= 6) {
      const wraithCount = Math.min(28, Math.round(2.0 * countExp * superCountMult));
      pushGroup(wraithCount, 'wraith', iv(0.82, 0.2), hpScale, speedScale, waveNumber + 1, 2.5, armorBonus);
    }

    if (waveNumber >= 7) {
      const disruptorCount = Math.min(22, Math.round(1.5 * countExp * superCountMult));
      pushGroup(disruptorCount, 'disruptor', iv(1.0, 0.24), hpScale, speedScale, waveNumber + 2, 3.2, armorBonus);
    }

    if (waveNumber >= 8) {
      const droneCount = Math.min(24, Math.round(1.6 * countExp * superCountMult));
      pushGroup(droneCount, 'mirror_drone', iv(0.92, 0.22), hpScale, speedScale, waveNumber + 3, 3.0, armorBonus);
    }

    if (waveNumber >= 11) {
      const ravagerCount = Math.min(18, Math.round(1.2 * Math.pow(1.09, waveNumber - 10) * superCountMult));
      pushGroup(ravagerCount, 'ravager', iv(1.05, 0.26), hpScale, speedScale, waveNumber, 3.8, armorBonus);
    }

    if (waveNumber >= 14) {
      const leechCount = Math.min(20, Math.round(1.5 * Math.pow(1.09, waveNumber - 13) * superCountMult));
      pushGroup(leechCount, 'leech', iv(0.76, 0.18), hpScale, speedScale, waveNumber + 1, 2.8, armorBonus);
    }

    if (waveNumber >= 16) {
      const medicCount = Math.min(14, Math.round(1.1 * Math.pow(1.085, waveNumber - 15) * superCountMult));
      pushGroup(medicCount, 'medic', iv(1.2, 0.32), hpScale, speedScale, waveNumber + 2, 3.6, armorBonus);
    }

    if (waveNumber >= 22) {
      const juggCount = Math.min(12, Math.round(1.0 * Math.pow(1.09, waveNumber - 21) * superCountMult));
      pushGroup(
        juggCount,
        'juggernaut',
        iv(1.35, 0.38),
        hpScale * 1.15,
        speedScale,
        waveNumber + 3,
        4.6,
        armorBonus
      );
    }

    // Multi-Bosses on Boss Waves (x5) AND Super Waves (x6)
    const isBossWave = waveNumber % 5 === 0;
    if (isBossWave || superWave) {
      let bossCount = 0;
      if (isBossWave) {
        bossCount =
          waveNumber >= 40
            ? 4 + Math.floor((waveNumber - 40) / 10)
            : waveNumber >= 25
              ? 3
              : waveNumber >= 10
                ? 2
                : 1;
      }
      if (superWave) {
        const superBosses =
          waveNumber >= 30
            ? 3 + Math.floor(Math.max(0, waveNumber - 30) / 12)
            : waveNumber >= 12
              ? 2
              : 1;
        bossCount = isBossWave ? Math.max(bossCount, superBosses) + 1 : superBosses;
      }

      const baseBossSlot = Math.max(0, Math.floor(waveNumber / 5) - 1);
      for (let bi = 0; bi < bossCount; bi++) {
        const bossType = BOSS_ROTATION[(baseBossSlot + bi) % BOSS_ROTATION.length];
        queue.push({
          spawnAt: 4.5 + bi * 2.6,
          type: bossType,
          laneIndex: activeLanes[(waveNumber + bi) % activeLanes.length],
          hpScale: hpScale * 1.12 * diff.hpMult,
          speedScale: Math.min(1.18, speedScale),
          armorBonus: bossArmorBonus,
        });
      }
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
        armorBonus: item.armorBonus || 0,
      });
      enemy.updatePosition(grid);
      state.enemies.push(enemy);
    }

    if (this.queue.length === 0 && state.enemies.length === 0) {
      const superWave = isSuperWave(state.wave);
      const baseBonus = (35 + state.wave * 6) * (superWave ? 2 : 1);
      const moduleBonusMult = 1 + getPerkCount(state, 'module_overdrive') * 0.25;
      let harvesterBonus = 0;
      for (let i = 0; i < state.towers.length; i++) {
        const tw = state.towers[i];
        tw.clearEmp();
        tw.mineCooldown = 0;
        if (tw.type === 'harvester') {
          harvesterBonus += Math.round(tw.getStats().waveFlux * moduleBonusMult);
        }
      }

      const bonus = baseBonus + harvesterBonus;
      const diff = DIFFICULTIES[state.difficultyId] || DIFFICULTIES.standard;
      state.flux += bonus;
      state.score += Math.round((bonus * 2 + state.wave * 60) * diff.scoreMult);

      if (superWave && state.overdriveTimer <= 0 && state.overdriveCooldown <= 0) {
        state.overdrive = Math.min(100, state.overdrive + 25);
      }

      if (state.wave >= state.maxWaves && !state.endless) {
        state.phase = 'victory';
        state.hudDirty = true;
        return { completed: true, victory: true, bonus, superWave, harvesterBonus };
      }

      const offerPerk = PERK_WAVES.includes(state.wave) || (state.endless && state.wave % 5 === 0);
      if (offerPerk) {
        state.pendingPerkChoices = pickThreePerks(state);
        state.phase = 'perk';
        state.hudDirty = true;
        return { completed: true, perk: true, bonus, superWave, harvesterBonus };
      }

      state.phase = 'ready';
      state.hudDirty = true;
      return { completed: true, victory: false, bonus, superWave, harvesterBonus };
    }

    return null;
  }
}
