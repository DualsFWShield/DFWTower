import {
  BEAM_COLORS,
  CHROMATIC_EFFECTS,
  COMBO_KILL_BONUS,
  DIFFICULTIES,
  OVERDRIVE_CONFIG,
} from '../core/config.js';
import { clearSavedRun, getPerkCount, saveRunState, updateHighScoreIfNeeded } from '../core/state.js';
import { Enemy } from '../entities/enemy.js';
import { computeBeams, segmentCircleIntersect } from './raycaster.js';

export class GameLoop {
  constructor({ state, grid, renderer, particles, waveManager, synth, hud, inspector }) {
    this.state = state;
    this.grid = grid;
    this.renderer = renderer;
    this.particles = particles;
    this.waveManager = waveManager;
    this.synth = synth;
    this.hud = hud;
    this.inspector = inspector;

    this._rafId = null;
    this._lastTime = 0;
    this._hudAccum = 0;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._lastHitBeamCount = 0;
    this._autoWaveTimer = 0;
  }

  start() {
    this._lastTime = performance.now();
    const tick = (now) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - this._lastTime) / 1000));
      this._lastTime = now;
      this._frame(rawDt);
      this._rafId = window.requestAnimationFrame(tick);
    };
    this._rafId = window.requestAnimationFrame(tick);
  }

  stop() {
    if (this._rafId !== null) {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  recomputeOptics() {
    const res = computeBeams(this.state.towers, this.grid, {
      updateResonators: true,
      state: this.state,
    });
    this.state.beams = res.beams;
    this.state.beamHits = res.hitPoints;

    const prismHits = res.hitPoints.filter((hp) => hp.type === 'prism' || hp.type === 'fork').length;
    if (prismHits > this._lastHitBeamCount && this.state.elapsedTime > 0.25) {
      this.synth.playPrismChime();
    }
    this._lastHitBeamCount = prismHits;
  }

  _frame(rawDt) {
    const state = this.state;

    this._fpsFrames += 1;
    this._fpsAccum += rawDt;
    if (this._fpsAccum >= 0.5) {
      state.fps = Math.round(this._fpsFrames / this._fpsAccum);
      this._fpsFrames = 0;
      this._fpsAccum = 0;
      state.hudDirty = true;
    }

    state.elapsedTime += rawDt;
    if (state.coreHitFlash > 0) {
      state.coreHitFlash = Math.max(0, state.coreHitFlash - rawDt * 2.6);
    }
    if (state.toastTimer > 0) {
      state.toastTimer = Math.max(0, state.toastTimer - rawDt);
      if (state.toastTimer === 0) {
        state.toastText = '';
        state.toastShowReset = false;
        state.hudDirty = true;
      }
    }

    this.renderer.updateShake(rawDt);
    this.particles.update(rawDt);

    const canSimulate =
      !state.paused &&
      state.phase !== 'victory' &&
      state.phase !== 'gameover' &&
      state.phase !== 'perk';

    if (canSimulate) {
      if (state.phase === 'ready' && state.autoWave && state.wave > 0) {
        this._autoWaveTimer += rawDt * state.speed;
        if (this._autoWaveTimer >= 1.15) {
          this._autoWaveTimer = 0;
          if (this.waveManager.startNextWave(state, this.grid)) {
            this.synth.playWaveStart();
          }
        }
      } else {
        this._autoWaveTimer = 0;
      }

      const totalSimDt = rawDt * state.speed;
      const steps = Math.max(1, Math.ceil(totalSimDt / 0.025));
      const subDt = totalSimDt / steps;

      for (let s = 0; s < steps; s++) {
        this._stepSimulation(subDt);
        if (state.phase === 'gameover' || state.phase === 'victory' || state.phase === 'perk') break;
      }
    }

    this.renderer.render(state, this.particles);

    this._hudAccum += rawDt;
    if (state.hudDirty || this._hudAccum >= 0.1) {
      this._hudAccum = 0;
      state.hudDirty = false;
      this.hud.sync(state, this.particles, this.grid);
      this.inspector.sync(state);
    }
  }

  _stepSimulation(dt) {
    const state = this.state;
    const grid = this.grid;

    if (state.overdriveTimer > 0) {
      state.overdriveTimer = Math.max(0, state.overdriveTimer - dt);
      if (state.overdriveTimer === 0) state.hudDirty = true;
    }

    const waveResult = this.waveManager.update(dt, state, grid);
    if (waveResult && waveResult.completed) {
      updateHighScoreIfNeeded(state);
      // Clear lingering turret beams between waves
      for (let i = 0; i < state.towers.length; i++) {
        const tw = state.towers[i];
        tw.beamEndX = null;
        tw.beamEndY = null;
        tw.secBeamEndX = null;
        tw.secBeamEndY = null;
        tw.rampTime = 0;
      }
      if (waveResult.victory) {
        this.synth.playVictory();
        clearSavedRun();
      } else if (waveResult.perk) {
        this.synth.playPerk();
        saveRunState(state);
      } else {
        this.synth.playUpgrade();
        saveRunState(state);
      }
      state.hudDirty = true;
    }

    // Safe non-mutating death & spawn queues (eliminates Wave 11 thermal_cascade / splitter index corruption!)
    const deathQueue = [];
    const pendingSpawns = [];
    const queueDeath = (enemy) => {
      if (!enemy.deathHandled) {
        enemy.deathHandled = true;
        deathQueue.push(enemy);
      }
    };

    // 1. Tick all active enemies
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.reachedCore) continue;

      e.tick(dt, grid, this.particles, state);

      if (e.dead) {
        queueDeath(e);
        continue;
      }

      if (e.reachedCore) {
        state.coreHp = Math.max(0, state.coreHp - e.coreDamage);
        state.coreHitFlash = 1;
        this.renderer.addShake(e.type === 'boss' ? 11 : 6);
        this.synth.playCoreHit();
        this.synth.triggerHaptic('warning');
        this.particles.spawnBurst(e.x, e.y, '#FF455B', 14, 1.1);
        this.particles.spawnFloatingText(e.x, e.y - 12, `-${e.coreDamage} CORE`, '#FF455B');
        state.hudDirty = true;

        if (state.coreHp <= 0) {
          state.phase = 'gameover';
          updateHighScoreIfNeeded(state);
          clearSavedRun();
          state.hudDirty = true;
          break;
        }
      }
    }

    if (state.phase === 'gameover') {
      this._compactEnemies(state, pendingSpawns);
      return;
    }

    // 2. Recompute optical beams & update resonator / turret overcharge flags
    const beamResult = computeBeams(state.towers, grid, {
      updateResonators: true,
      state,
    });
    state.beams = beamResult.beams;
    state.beamHits = beamResult.hitPoints;

    if (beamResult.hitPoints.length > 0 && Math.random() < dt * 14) {
      const hp = beamResult.hitPoints[Math.floor(Math.random() * beamResult.hitPoints.length)];
      const hex = BEAM_COLORS[hp.color]?.mid || '#FFFFFF';
      this.particles.spawnSpark(hp.x, hp.y, hex, 0.55);
    }

    // 3. Apply continuous optical beam damage (with per-step spark budget)
    let sparkBudget = 6;
    if (state.enemies.length > 0 && state.beams.length > 0) {
      const cs = grid.cellSize;
      const wideStacks = getPerkCount(state, 'wide_aperture');
      for (let b = 0; b < state.beams.length; b++) {
        const beam = state.beams[b];
        const beamRadiusPad = (beam.widthScale || 1) * (3.6 + wideStacks * 1.1);

        for (let i = 0; i < state.enemies.length; i++) {
          const e = state.enemies[i];
          if (e.dead || e.reachedCore) continue;
          const r = cs * e.radiusRatio + beamRadiusPad;
          const hit = segmentCircleIntersect(beam.x1, beam.y1, beam.x2, beam.y2, e.x, e.y, r);
          if (!hit) continue;

          e.applyHit(beam.dps * dt, beam.color, beam.pierceShield, beam.multiplier, dt, {
            bounces: beam.bounces,
            state,
          });

          if (sparkBudget > 0 && Math.random() < dt * 16) {
            sparkBudget--;
            const hex = BEAM_COLORS[beam.color]?.mid || '#FFFFFF';
            this.particles.spawnSpark(hit.hx, hit.hy, hex, 0.72);
          }

          if (e.dead) {
            queueDeath(e);
          }
        }
      }
    }

    // 4. Resonator charging & AoE shockwaves
    const cs = grid.cellSize;
    const resStacks = getPerkCount(state, 'harmonic_overclock');
    const resChargeBonus = 1 + resStacks * 0.4;
    const resKnockBonus = 1 + resStacks * 0.3;

    for (let i = 0; i < state.towers.length; i++) {
      const tw = state.towers[i];
      if (tw.type !== 'resonator') continue;

      const stats = tw.getStats();
      const canCharge = tw.activeHitCount >= 2 || tw.hasAmplifiedHit;
      if (canCharge) {
        const rateScale =
          (1 + Math.max(0, tw.activeHitCount - 2) * 0.25 + (tw.hasAmplifiedHit ? 0.25 : 0)) *
          resChargeBonus;
        tw.charge = Math.min(100, tw.charge + stats.chargeRate * rateScale * dt);
      } else if (tw.charge > 0) {
        tw.charge = Math.max(0, tw.charge - 14 * dt);
      }

      if (tw.charge >= 100) {
        tw.charge = 0;
        tw.lastDischargeTime = state.elapsedTime;
        const pos = grid.cellToWorld(tw.col, tw.row);
        const radiusPx = stats.radiusTiles * cs;
        const knockPx = stats.knockbackTiles * cs * resKnockBonus;

        this.particles.spawnShockwave(pos.x, pos.y, radiusPx, '#00F0FF');
        this.particles.spawnBurst(pos.x, pos.y, '#00F0FF', 16, 1.15);
        this.synth.playResonatorPulse();
        this.renderer.addShake(3.2);

        for (let ei = 0; ei < state.enemies.length; ei++) {
          const e = state.enemies[ei];
          if (e.dead || e.reachedCore) continue;
          const dist = Math.hypot(e.x - pos.x, e.y - pos.y);
          if (dist <= radiusPx) {
            e.applyHit(stats.damage, 'white', true, 1, 0, { state });
            e.applyKnockback(knockPx);
            e.updatePosition(grid);
            if (e.dead) {
              queueDeath(e);
            }
          }
        }
      }
    }

    // 5. Auto-Targeting Laser Turrets (Pulse, Cryo, Tesla, Solar)
    this._updateLaserTurrets(dt, queueDeath);

    // 6. Iteratively process all queued deaths & cascade splashes (zero recursion, zero mid-loop splice!)
    this._processDeathQueue(deathQueue, pendingSpawns, queueDeath);

    // 7. Single clean compaction pass + append mini_splitter spawns
    this._compactEnemies(state, pendingSpawns);
  }

  _findTurretTargets(x, y, rangePx, enemies, limit = 1, excludeId = null) {
    const found = [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead || e.reachedCore || e.id === excludeId) continue;
      const dist = Math.hypot(e.x - x, e.y - y);
      if (dist <= rangePx) {
        found.push(e);
      }
    }
    // Prioritize highest progress along conduit (closest to Core)
    found.sort((a, b) => b.distance - a.distance);
    return found.slice(0, limit);
  }

  _updateLaserTurrets(dt, queueDeath) {
    const state = this.state;
    const grid = this.grid;
    const cs = grid.cellSize;
    const enemies = state.enemies;

    for (let i = 0; i < state.towers.length; i++) {
      const tw = state.towers[i];
      if (!tw.isTurret) continue;

      if (tw.cooldown > 0) tw.cooldown = Math.max(0, tw.cooldown - dt);
      if (tw.firingFlash > 0) tw.firingFlash = Math.max(0, tw.firingFlash - dt * 6);

      const pos = grid.cellToWorld(tw.col, tw.row);
      const stats = tw.getStats();
      const rangePx = stats.rangeTiles * cs;

      tw.beamEndX = null;
      tw.beamEndY = null;
      tw.secBeamEndX = null;
      tw.secBeamEndY = null;

      if (enemies.length === 0) {
        tw.targetId = null;
        tw.secondaryTargetId = null;
        tw.rampTime = 0;
        continue;
      }

      if (tw.type === 'pulse') {
        const [target] = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 1);
        if (!target) {
          tw.targetId = null;
          continue;
        }
        tw.targetId = target.id;
        tw.aimAngle = Math.atan2(target.y - pos.y, target.x - pos.x);

        if (tw.cooldown <= 0) {
          const rate = stats.fireRate * (tw.overcharged ? 1.35 : 1);
          tw.cooldown = 1 / rate;
          tw.firingFlash = 1;

          const isCrit = Math.random() < stats.critChance;
          const dmg = stats.damage * (isCrit ? 2.0 : 1.0);
          const dealt = target.applyHit(dmg, 'white', false, 1, 0, {
            state,
            isCrit,
            suppressPopup: isCrit,
          });
          if (isCrit) {
            this.particles.spawnFloatingText(target.x, target.y - 14, `CRIT -${Math.round(dealt)}`, '#FFE66D');
          }

          this.particles.spawnBolt(pos.x, pos.y, target.x, target.y, isCrit ? '#FFE66D' : '#60A5FA', isCrit ? 3.2 : 2.3, false, 0.11);
          this.particles.spawnSpark(target.x, target.y, isCrit ? '#FFE66D' : '#93C5FD', 0.85);
          this.synth.playPulseShot(isCrit);

          if (target.dead) queueDeath(target);
        }
      } else if (tw.type === 'cryo') {
        const lockCount = tw.overcharged ? 2 : 1;
        const targets = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, lockCount);
        if (targets.length === 0) {
          tw.targetId = null;
          tw.secondaryTargetId = null;
          continue;
        }

        const primary = targets[0];
        tw.targetId = primary.id;
        tw.aimAngle = Math.atan2(primary.y - pos.y, primary.x - pos.x);
        tw.beamEndX = primary.x;
        tw.beamEndY = primary.y;
        tw.firingFlash = 0.8;

        for (let tIdx = 0; tIdx < targets.length; tIdx++) {
          const tg = targets[tIdx];
          if (tIdx === 1) {
            tw.secondaryTargetId = tg.id;
            tw.secBeamEndX = tg.x;
            tw.secBeamEndY = tg.y;
          }
          tg.applyHit(stats.dps * dt, 'cyan', false, 1, dt, { state });
          const froze = tg.applyCryoChill(stats.slowFactor, stats.freezeRate, dt, this.particles);
          if (froze) {
            this.synth.playCryoFreeze();
            this.particles.spawnBurst(tg.x, tg.y, '#7DD3FC', 10, 0.8);
          }
          if (tg.dead) queueDeath(tg);
        }
      } else if (tw.type === 'tesla') {
        const [first] = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 1);
        if (!first) {
          tw.targetId = null;
          continue;
        }
        tw.targetId = first.id;
        tw.aimAngle = Math.atan2(first.y - pos.y, first.x - pos.x);

        if (tw.cooldown <= 0) {
          tw.cooldown = 1 / stats.fireRate;
          tw.firingFlash = 1;

          const maxJumps = stats.chains + (tw.overcharged ? 2 : 0);
          const jumpR = stats.chainRadius * cs;
          const hitSet = new Set();
          let currX = pos.x;
          let currY = pos.y;
          let currTarget = first;

          for (let j = 0; j < maxJumps && currTarget; j++) {
            hitSet.add(currTarget.id);
            const falloff = Math.pow(0.84, j);
            currTarget.applyHit(stats.damage * falloff, 'white', false, 1, 0, {
              state,
              ionVuln: true,
              antiArmorBonus: 0.5,
            });
            this.particles.spawnBolt(currX, currY, currTarget.x, currTarget.y, '#C084FC', 2.4, true, 0.16);
            this.particles.spawnSpark(currTarget.x, currTarget.y, '#E9D5FF', 0.8);
            if (currTarget.dead) queueDeath(currTarget);

            currX = currTarget.x;
            currY = currTarget.y;

            // Find closest unhit neighbor within chainRadius
            let nextTg = null;
            let bestDist = jumpR;
            for (let ei = 0; ei < enemies.length; ei++) {
              const cand = enemies[ei];
              if (cand.dead || cand.reachedCore || hitSet.has(cand.id)) continue;
              const d = Math.hypot(cand.x - currX, cand.y - currY);
              if (d <= bestDist) {
                bestDist = d;
                nextTg = cand;
              }
            }
            currTarget = nextTg;
          }

          this.synth.playTeslaZap();
        }
      } else if (tw.type === 'solar') {
        // Keep locking onto existing target if still in range, otherwise pick nearest to Core
        let target = tw.targetId !== null
          ? enemies.find((e) => e.id === tw.targetId && !e.dead && !e.reachedCore && Math.hypot(e.x - pos.x, e.y - pos.y) <= rangePx)
          : null;
        if (!target) {
          [target] = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 1);
          tw.rampTime = 0;
        }
        if (!target) {
          tw.targetId = null;
          tw.rampTime = 0;
          continue;
        }

        tw.targetId = target.id;
        tw.rampTime = Math.min(3.0, tw.rampTime + dt);
        tw.aimAngle = Math.atan2(target.y - pos.y, target.x - pos.x);
        tw.beamEndX = target.x;
        tw.beamEndY = target.y;
        tw.firingFlash = 1;

        const rampMult = 1 + (tw.rampTime / 3.0) * (stats.maxRamp - 1);
        target.applyHit(stats.dps * rampMult * dt, 'amber', false, rampMult, dt, {
          state,
          solarBurnDps: stats.burnDps,
          solarOvercharged: tw.overcharged,
        });
        this.synth.playSolarLock();
        if (target.dead) queueDeath(target);
      }
    }
  }

  _processDeathQueue(deathQueue, pendingSpawns, queueDeath) {
    const state = this.state;
    const diff = DIFFICULTIES[state.difficultyId] || DIFFICULTIES.standard;
    const harvesterMult = 1 + getPerkCount(state, 'photon_harvester') * 0.25;
    const thermalStacks = getPerkCount(state, 'thermal_cascade');

    let idx = 0;
    const maxProcessed = 256;

    while (idx < deathQueue.length && idx < maxProcessed) {
      const enemy = deathQueue[idx++];
      const def = enemy.def;

      const isCombo = enemy.lastHitBounced || enemy.lastHitChromatic;
      const comboMult = isCombo ? 1 + COMBO_KILL_BONUS : 1;
      const fluxGain = Math.round(enemy.reward * harvesterMult * comboMult);

      state.flux += fluxGain;
      state.kills += 1;
      state.score += Math.round(fluxGain * 10 * diff.scoreMult);

      if (state.overdriveTimer <= 0) {
        state.overdrive = Math.min(100, state.overdrive + OVERDRIVE_CONFIG.chargePerKill);
      }

      updateHighScoreIfNeeded(state);
      state.hudDirty = true;

      const isBoss = enemy.type === 'boss';
      this.synth.playKill(isBoss);
      this.particles.spawnBurst(enemy.x, enemy.y, def.color, isBoss ? 28 : 12, isBoss ? 1.55 : 1.0);
      if (isBoss) {
        this.renderer.addShake(9);
        this.synth.triggerHaptic('heavy_click');
        this.particles.spawnShockwave(enemy.x, enemy.y, this.grid.cellSize * 2.9, '#FF2A85');
      }

      // Thermal Cascade perk OR Overcharged Solar kill explosion
      if ((thermalStacks > 0 && enemy.burnTimer > 0) || enemy.killedBySolarOvercharged) {
        const splashR = this.grid.cellSize * 2.1;
        const splashDmg = Math.max(42, 36 * thermalStacks);
        this.particles.spawnShockwave(enemy.x, enemy.y, splashR, '#FFB800');
        for (let i = 0; i < state.enemies.length; i++) {
          const other = state.enemies[i];
          if (other.dead || other.reachedCore || other.id === enemy.id) continue;
          if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= splashR) {
            other.burnTimer = Math.max(other.burnTimer, CHROMATIC_EFFECTS.amber.duration * 0.8);
            other.applyHit(splashDmg, 'amber', false, 1, 0, { state });
            if (other.dead) {
              queueDeath(other);
            }
          }
        }
      }

      // Splitter spawns 2 mini-units safely into pendingSpawns
      if (enemy.type === 'splitter') {
        this.particles.spawnFloatingText(enemy.x, enemy.y - 10, 'SPLIT', '#DFC2FF');
        const offsetPx = this.grid.cellSize * 0.28;
        for (const delta of [-offsetPx, offsetPx]) {
          const mini = new Enemy({
            id: state.nextEnemyId++,
            type: 'mini_splitter',
            laneIndex: enemy.laneIndex,
            hpScale: Math.max(0.9, enemy.maxHp / 135),
            speedScale: 1,
            startDist: Math.max(0, enemy.distance + delta),
          });
          mini.updatePosition(this.grid);
          pendingSpawns.push(mini);
        }
      }
    }
  }

  _compactEnemies(state, pendingSpawns) {
    let writeIdx = 0;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (!e.dead && !e.reachedCore) {
        state.enemies[writeIdx++] = e;
      }
    }
    state.enemies.length = writeIdx;
    for (let i = 0; i < pendingSpawns.length; i++) {
      state.enemies.push(pendingSpawns[i]);
    }
  }
}
