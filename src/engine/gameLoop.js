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
    this._updateBeaconBuffs();
    const res = computeBeams(this.state.towers, this.grid, {
      updateResonators: true,
      state: this.state,
    });
    this.state.beams = res.beams;
    this.state.beamHits = res.hitPoints;

    const specHits = res.hitPoints.filter((hp) => hp.type === 'spectrum').length;
    if (specHits > this._lastHitBeamCount && this.state.elapsedTime > 0.25) {
      this.synth.playPrismChime();
    }
    this._lastHitBeamCount = specHits;
  }

  _updateBeaconBuffs() {
    const state = this.state;
    const grid = this.grid;
    const cs = grid.cellSize;
    const towers = state.towers;
    const moduleBonus = 1 + getPerkCount(state, 'module_overdrive') * 0.25;

    const beacons = [];
    for (let i = 0; i < towers.length; i++) {
      const tw = towers[i];
      tw.beaconMult = 1;
      if (tw.type === 'beacon' && tw.disabledTimer <= 0) {
        const pos = grid.cellToWorld(tw.col, tw.row);
        const st = tw.getStats();
        beacons.push({ x: pos.x, y: pos.y, rPx: st.rangeTiles * cs, bonus: st.buffBonus * moduleBonus });
      }
    }

    if (beacons.length === 0) return;

    for (let i = 0; i < towers.length; i++) {
      const tw = towers[i];
      if (tw.type === 'beacon') continue;
      const pos = grid.cellToWorld(tw.col, tw.row);
      let bestBonus = 0;
      for (let b = 0; b < beacons.length; b++) {
        const bc = beacons[b];
        if (Math.hypot(pos.x - bc.x, pos.y - bc.y) <= bc.rPx) {
          if (bc.bonus > bestBonus) bestBonus = bc.bonus;
        }
      }
      tw.beaconMult = 1 + bestBonus;
    }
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
      // Tick deployment & global cooldowns even between waves (when unpaused)
      this._tickCooldowns(rawDt * state.speed);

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

  _tickCooldowns(dt) {
    const state = this.state;
    let changed = false;

    for (const key in state.buildCooldowns) {
      if (state.buildCooldowns[key] > 0) {
        state.buildCooldowns[key] = Math.max(0, state.buildCooldowns[key] - dt);
        changed = true;
      }
    }
    if (state.overdriveCooldown > 0) {
      state.overdriveCooldown = Math.max(0, state.overdriveCooldown - dt);
      changed = true;
    }
    if (changed) state.hudDirty = true;
  }

  _stepSimulation(dt) {
    const state = this.state;
    const grid = this.grid;

    if (state.overdriveTimer > 0) {
      state.overdriveTimer = Math.max(0, state.overdriveTimer - dt);
      if (state.overdriveTimer === 0) {
        state.overdriveCooldown = OVERDRIVE_CONFIG.cooldown;
        state.hudDirty = true;
      }
    }

    // Tick tower status timers (Boss EMP cooldown, flash pulse, pulsar/mine/boost timers)
    for (let i = 0; i < state.towers.length; i++) {
      const tw = state.towers[i];
      if (tw.disabledTimer > 0) tw.disabledTimer = Math.max(0, tw.disabledTimer - dt);
      if (tw.damageFlash > 0) tw.damageFlash = Math.max(0, tw.damageFlash - dt * 4);
      if (tw.resonatorCooldown > 0) tw.resonatorCooldown = Math.max(0, tw.resonatorCooldown - dt);
      if (tw.pulsarBoostTimer > 0) tw.pulsarBoostTimer = Math.max(0, tw.pulsarBoostTimer - dt);
      if (tw.mineCooldown > 0) tw.mineCooldown = Math.max(0, tw.mineCooldown - dt);
      if (tw.mineFlash > 0) tw.mineFlash = Math.max(0, tw.mineFlash - dt * 3);
    }

    this._updateBeaconBuffs();

    const waveResult = this.waveManager.update(dt, state, grid);
    if (waveResult && waveResult.completed) {
      updateHighScoreIfNeeded(state);
      for (let i = 0; i < state.towers.length; i++) {
        const tw = state.towers[i];
        tw.beamEndX = null;
        tw.beamEndY = null;
        tw.secBeamEndX = null;
        tw.secBeamEndY = null;
        tw.nexusBeams = [];
        tw.pulsarBoostTimer = 0;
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
        this.renderer.addShake(e.isBoss ? 12 : 6);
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

    // 2. Enemy attacks on defenses, Medics, Leech flux drain, and Boss specials
    this._updateEnemyAbilities(dt, pendingSpawns);

    // 3. Recompute optical beams (skipping EMP-disabled towers)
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

    // 4. Continuous optical beam damage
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
            attackKind: 'optical',
            armorPen: beam.armorPen || 0,
            particles: this.particles,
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

    // 5. Pulsar charging & AoE Prismatic Nova shockwaves (+ turret cadence boost)
    const cs = grid.cellSize;
    const resStacks = getPerkCount(state, 'harmonic_overclock');
    const resChargeBonus = 1 + resStacks * 0.4;
    const resKnockBonus = 1 + resStacks * 0.3;

    for (let i = 0; i < state.towers.length; i++) {
      const tw = state.towers[i];
      if (tw.type !== 'pulsar' || tw.disabledTimer > 0 || tw.resonatorCooldown > 0) continue;

      const stats = tw.getStats();
      const canCharge = tw.activeHitCount >= 1;
      if (canCharge) {
        const rateScale =
          (1 + Math.max(0, tw.activeHitCount - 1) * 0.25 + (tw.hasAmplifiedHit ? 0.25 : 0)) *
          resChargeBonus *
          (tw.beaconMult || 1);
        tw.charge = Math.min(100, tw.charge + stats.chargeRate * rateScale * dt);
      } else if (tw.charge > 0) {
        tw.charge = Math.max(0, tw.charge - 14 * dt);
      }

      if (tw.charge >= 100) {
        tw.charge = 0;
        tw.resonatorCooldown = 1.4;
        tw.lastDischargeTime = state.elapsedTime;
        const pos = grid.cellToWorld(tw.col, tw.row);
        const radiusPx = stats.radiusTiles * cs;
        const knockPx = stats.knockbackTiles * cs * resKnockBonus;
        const novaDmg = stats.damage * Math.min(2.5, tw.avgHitMultiplier || 1);

        this.particles.spawnShockwave(pos.x, pos.y, radiusPx, '#00F0FF');
        this.particles.spawnBurst(pos.x, pos.y, '#E879F9', 16, 1.15);
        this.synth.playResonatorPulse();
        this.renderer.addShake(3.0);

        // Grant +25% cadence boost to nearby turrets for 2.5s
        for (let ti = 0; ti < state.towers.length; ti++) {
          const other = state.towers[ti];
          if (!other.isTurret || other.disabledTimer > 0) continue;
          const oPos = grid.cellToWorld(other.col, other.row);
          if (Math.hypot(oPos.x - pos.x, oPos.y - pos.y) <= radiusPx) {
            other.pulsarBoostTimer = Math.max(other.pulsarBoostTimer, 2.5);
          }
        }

        for (let ei = 0; ei < state.enemies.length; ei++) {
          const e = state.enemies[ei];
          if (e.dead || e.reachedCore) continue;
          const dist = Math.hypot(e.x - pos.x, e.y - pos.y);
          if (dist <= radiusPx) {
            e.applyHit(novaDmg, 'cyan', true, 1, 0, {
              state,
              attackKind: 'cryo_ion',
              armorPen: tw.getArmorPen(),
              particles: this.particles,
            });
            if (e.immuneTo !== 'cryo_ion') {
              if (!e.isBoss && e.freezeTimer < 0.45) {
                e.freezeTimer = Math.max(e.freezeTimer, 0.45);
              }
              e.applyKnockback(knockPx);
              e.updatePosition(grid);
            }
            if (e.dead) {
              queueDeath(e);
            }
          }
        }
      }
    }

    // 6. Nexus Multi-Target Optical Relays
    this._updateNexusRelays(dt, queueDeath);

    // 7. Auto-Targeting Laser Turrets (7 types)
    this._updateLaserTurrets(dt, queueDeath);

    // 8. Tactical Modules (Harvester, Stasis Pad, Quantum Mine)
    this._updateModules(dt, queueDeath);

    // 9. Iteratively process all deaths & cascade splashes
    this._processDeathQueue(deathQueue, pendingSpawns, queueDeath);

    // 10. Clean compaction
    this._compactEnemies(state, pendingSpawns);
  }

  _updateNexusRelays(dt, queueDeath) {
    const state = this.state;
    const grid = this.grid;
    const cs = grid.cellSize;
    const enemies = state.enemies;
    const spectrumBonus = getPerkCount(state, 'spectrum_mastery') * 0.18;

    for (let i = 0; i < state.towers.length; i++) {
      const tw = state.towers[i];
      if (tw.type !== 'nexus') continue;
      tw.nexusBeams = [];

      if (tw.disabledTimer > 0 || tw.nexusInputDps <= 0 || enemies.length === 0) continue;

      const pos = grid.cellToWorld(tw.col, tw.row);
      const stats = tw.getStats();
      const rangePx = stats.rangeTiles * cs;
      const targets = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, stats.targets);
      if (targets.length === 0) continue;

      const perTargetDps = tw.nexusInputDps * (stats.efficiency + spectrumBonus) * (tw.beaconMult || 1);
      tw.aimAngle = Math.atan2(targets[0].y - pos.y, targets[0].x - pos.x);
      tw.firingFlash = 0.85;

      const nexusPen = Math.max(tw.getArmorPen(), tw.nexusArmorPen || 0);
      for (let ti = 0; ti < targets.length; ti++) {
        const tg = targets[ti];
        tg.applyHit(perTargetDps * dt, tw.nexusColor, tw.nexusPierce, 1.15, dt, {
          state,
          attackKind: 'optical',
          armorPen: nexusPen,
          particles: this.particles,
        });
        tw.nexusBeams.push({ x: tg.x, y: tg.y, color: tw.nexusColor });
        if (Math.random() < dt * 8) {
          const sparkCol = tw.nexusColor === 'prismatic' ? '#E879F9' : '#00F0FF';
          this.particles.spawnSpark(tg.x, tg.y, sparkCol, 0.6);
        }
        if (tg.dead) queueDeath(tg);
      }
    }
  }

  _updateModules(dt, queueDeath) {
    const state = this.state;
    const grid = this.grid;
    const cs = grid.cellSize;
    const enemies = state.enemies;
    const moduleStacks = getPerkCount(state, 'module_overdrive');
    const moduleBonusMult = 1 + moduleStacks * 0.25;

    for (let i = 0; i < state.towers.length; i++) {
      const tw = state.towers[i];
      if (!tw.isModule || tw.disabledTimer > 0) continue;
      const pos = grid.cellToWorld(tw.col, tw.row);
      const stats = tw.getStats();

      if (tw.type === 'harvester' && state.phase === 'wave') {
        if (state.overdriveTimer <= 0 && state.overdriveCooldown <= 0) {
          state.overdrive = Math.min(100, state.overdrive + stats.odRate * moduleBonusMult * dt);
        }
        tw.harvesterTimer -= dt;
        if (tw.harvesterTimer <= 0) {
          tw.harvesterTimer = 6.0;
          const gain = Math.round(stats.pulseFlux * moduleBonusMult);
          state.flux += gain;
          this.particles.spawnBurst(pos.x, pos.y, '#34D399', 8, 0.75);
          this.particles.spawnFloatingText(pos.x, pos.y - 12, `+${gain}⚡`, '#34D399');
          this.synth.playHarvesterTick();
          state.hudDirty = true;
        }
      } else if (tw.type === 'stasis' && enemies.length > 0) {
        const padR = cs * 0.88;
        for (let ei = 0; ei < enemies.length; ei++) {
          const e = enemies[ei];
          if (e.dead || e.reachedCore) continue;
          if (Math.hypot(e.x - pos.x, e.y - pos.y) <= padR) {
            if (e.immuneTo !== 'cryo_ion') {
              e.cryoSlowTimer = 0.25;
              e.cryoSlowAmount = Math.max(e.cryoSlowAmount, stats.slowFactor);
              if (e.type === 'wraith' || e.type === 'boss_overlord') {
                e.phaseTimer = Math.max(e.phaseTimer, 2.0);
              }
            }
            e.applyHit(stats.dps * dt, 'cyan', false, 1, dt, {
              state,
              attackKind: 'cryo_ion',
              armorPen: tw.getArmorPen(),
              particles: this.particles,
            });
            if (e.dead) queueDeath(e);
          }
        }
      } else if (tw.type === 'mine' && tw.mineCooldown <= 0 && enemies.length > 0) {
        const triggerR = cs * 0.75;
        let triggered = false;
        for (let ei = 0; ei < enemies.length; ei++) {
          const e = enemies[ei];
          if (e.dead || e.reachedCore) continue;
          if (Math.hypot(e.x - pos.x, e.y - pos.y) <= triggerR) {
            triggered = true;
            break;
          }
        }
        if (triggered) {
          const splashR = stats.splashTiles * cs;
          const knockPx = stats.knockbackTiles * cs;
          tw.mineCooldown = stats.rearmTime * Math.max(0.55, 1 - moduleStacks * 0.25);
          tw.mineFlash = 1;

          this.particles.spawnShockwave(pos.x, pos.y, splashR, '#FF2A85');
          this.particles.spawnBurst(pos.x, pos.y, '#FFB800', 16, 1.1);
          this.synth.playMineBlast();
          this.renderer.addShake(2.8);

          for (let ei = 0; ei < enemies.length; ei++) {
            const e = enemies[ei];
            if (e.dead || e.reachedCore) continue;
            if (Math.hypot(e.x - pos.x, e.y - pos.y) <= splashR) {
              e.applyHit(stats.damage, 'magenta', false, 1, 0, {
                state,
                attackKind: 'thermal',
                armorPen: tw.getArmorPen(),
                particles: this.particles,
              });
              if (e.immuneTo !== 'thermal') {
                e.applyKnockback(knockPx);
                e.updatePosition(grid);
              }
              if (e.dead) queueDeath(e);
            }
          }
        }
      }
    }
  }

  _updateEnemyAbilities(dt, pendingSpawns) {
    const state = this.state;
    const grid = this.grid;
    const cs = grid.cellSize;
    const towers = state.towers;

    const findNearestTower = (ex, ey, rangePx, { preferEnabled = false, preferHighestLevel = false } = {}) => {
      let best = null;
      let bestScore = Infinity;
      for (let i = 0; i < towers.length; i++) {
        const tw = towers[i];
        if (preferEnabled && tw.disabledTimer > 0) continue;
        const pos = grid.cellToWorld(tw.col, tw.row);
        const dist = Math.hypot(pos.x - ex, pos.y - ey);
        if (dist > rangePx) continue;
        const score = preferHighestLevel ? dist - tw.level * cs * 0.65 : dist;
        if (score < bestScore) {
          bestScore = score;
          best = { tower: tw, x: pos.x, y: pos.y };
        }
      }
      return best;
    };

    const jamTower = (tw, tx, ty, empDuration) => {
      tw.applyEmp(empDuration);
      this.particles.spawnFloatingText(tx, ty - 14, `IEM ${empDuration.toFixed(1)}s`, '#38BDF8');
      this.synth.playEmpHit();
      state.hudDirty = true;
    };

    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead || e.reachedCore || e.freezeTimer > 0) continue;

      // Leech drains a bit of Flux when passing near towers
      if (e.type === 'leech' && e.leechCooldown <= 0 && towers.length > 0) {
        const near = findNearestTower(e.x, e.y, cs * 2.4);
        if (near) {
          e.leechCooldown = 3.8;
          const drain = Math.min(state.flux, 6);
          if (drain > 0) {
            state.flux -= drain;
            this.particles.spawnBolt(near.x, near.y, e.x, e.y, '#10B981', 2.0, true, 0.18);
            this.particles.spawnFloatingText(e.x, e.y - 12, `-${drain}⚡`, '#34D399');
            state.hudDirty = true;
          }
        }
      }

      // Medic heals nearby enemies
      if (e.type === 'medic') {
        e.medicTimer -= dt;
        if (e.medicTimer <= 0) {
          e.medicTimer = 3.4;
          const healR = cs * 2.5;
          this.particles.spawnShockwave(e.x, e.y, healR, '#34D399');
          for (let j = 0; j < state.enemies.length; j++) {
            const ally = state.enemies[j];
            if (ally.dead || ally.reachedCore) continue;
            if (Math.hypot(ally.x - e.x, ally.y - e.y) <= healR && ally.hp < ally.maxHp) {
              ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.1);
            }
          }
        }
      }

      // ONLY Bosses can trigger brief EMP cooldowns on towers (no tower destruction!)
      if (e.type === 'boss') {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = 6.0;
          const tg = findNearestTower(e.x, e.y, cs * 4.2, { preferEnabled: true });
          if (tg) {
            this.particles.spawnBolt(e.x, e.y, tg.x, tg.y, '#38BDF8', 2.8, true, 0.22);
            jamTower(tg.tower, tg.x, tg.y, 2.4);
          }
        }
      }

      // EMP Leviathan radial EMP pulse (non-destructive)
      if (e.type === 'boss_emp') {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = 7.0;
          const stormR = cs * 3.6;
          this.particles.spawnShockwave(e.x, e.y, stormR, '#06B6D4');
          for (let ti = 0; ti < towers.length; ti++) {
            const tw = towers[ti];
            const pos = grid.cellToWorld(tw.col, tw.row);
            if (Math.hypot(pos.x - e.x, pos.y - e.y) <= stormR) {
              jamTower(tw, pos.x, pos.y, 2.6);
            }
          }
        }
      }

      // Forge Titan twin EMP shockwave (up to 2 highest-level towers) + Swarmer reinforcements
      if (e.type === 'boss_titan') {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = 6.5;
          const stormR = cs * 4.4;
          const candidates = [];
          for (let ti = 0; ti < towers.length; ti++) {
            const tw = towers[ti];
            const pos = grid.cellToWorld(tw.col, tw.row);
            const dist = Math.hypot(pos.x - e.x, pos.y - e.y);
            if (dist <= stormR) {
              candidates.push({ tower: tw, x: pos.x, y: pos.y, score: dist - tw.level * cs * 0.7 });
            }
          }
          candidates.sort((a, b) => a.score - b.score);
          for (let k = 0; k < Math.min(2, candidates.length); k++) {
            const tg = candidates[k];
            this.particles.spawnBolt(e.x, e.y, tg.x, tg.y, '#F97316', 3.2, true, 0.2);
            jamTower(tg.tower, tg.x, tg.y, 2.2);
          }
        }
        e.spawnTimer -= dt;
        if (e.spawnTimer <= 0) {
          e.spawnTimer = 7.5;
          const hpScale = Math.pow(1.088, Math.max(0, state.wave - 4)) * 0.8;
          for (const d of [-cs * 0.3, cs * 0.3]) {
            const add = new Enemy({
              id: state.nextEnemyId++,
              type: 'swarmer',
              laneIndex: e.laneIndex,
              hpScale,
              speedScale: 1.05,
              startDist: Math.max(0, e.distance + d),
            });
            add.updatePosition(grid);
            pendingSpawns.push(add);
          }
          this.particles.spawnFloatingText(e.x, e.y - 16, 'RENFORTS!', '#FED7AA');
        }
      }

      // Singularity Overlord EMP bolt + Splitter spawn
      if (e.type === 'boss_overlord') {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = 5.8;
          const tg = findNearestTower(e.x, e.y, cs * 4.8, {
            preferEnabled: true,
            preferHighestLevel: true,
          });
          if (tg) {
            this.particles.spawnBolt(e.x, e.y, tg.x, tg.y, '#FF2A85', 3.4, true, 0.22);
            jamTower(tg.tower, tg.x, tg.y, 2.5);
          }
        }
        e.spawnTimer -= dt;
        if (e.spawnTimer <= 0) {
          e.spawnTimer = 8.5;
          const hpScale = Math.pow(1.088, Math.max(0, state.wave - 4)) * 0.85;
          const add = new Enemy({
            id: state.nextEnemyId++,
            type: 'splitter',
            laneIndex: e.laneIndex,
            hpScale,
            speedScale: 1,
            startDist: Math.max(0, e.distance),
          });
          add.updatePosition(grid);
          pendingSpawns.push(add);
          this.particles.spawnFloatingText(e.x, e.y - 16, 'INVOCATION!', '#FDA4AF');
        }
      }
    }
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

      tw.beamEndX = null;
      tw.beamEndY = null;
      tw.secBeamEndX = null;
      tw.secBeamEndY = null;

      // Disabled by Boss EMP cooldown -> cannot fire
      if (tw.disabledTimer > 0) {
        tw.targetId = null;
        tw.secondaryTargetId = null;
        tw.rampTime = 0;
        continue;
      }

      if (enemies.length === 0) {
        tw.targetId = null;
        tw.secondaryTargetId = null;
        tw.rampTime = 0;
        continue;
      }

      const pos = grid.cellToWorld(tw.col, tw.row);
      const stats = tw.getStats();
      const rangePx = stats.rangeTiles * cs;
      const buffMult = (tw.beaconMult || 1) * (tw.pulsarBoostTimer > 0 ? 1.25 : 1);

      if (tw.type === 'pulse') {
        const [target] = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 1);
        if (!target) {
          tw.targetId = null;
          continue;
        }
        tw.targetId = target.id;
        tw.aimAngle = Math.atan2(target.y - pos.y, target.x - pos.x);

        if (tw.cooldown <= 0) {
          const rate = stats.fireRate * (tw.overcharged ? 1.35 : 1) * buffMult;
          tw.cooldown = 1 / rate;
          tw.firingFlash = 1;

          const isCrit = Math.random() < stats.critChance;
          const dmg = stats.damage * (isCrit ? 2.0 : 1.0) * buffMult;
          const dealt = target.applyHit(dmg, 'white', false, 1, 0, {
            state,
            isCrit,
            suppressPopup: isCrit,
            attackKind: 'kinetic',
            armorPen: tw.getArmorPen(),
            particles: this.particles,
          });
          if (isCrit && dealt > 0) {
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
          tg.applyHit(stats.dps * buffMult * dt, 'cyan', false, 1, dt, {
            state,
            attackKind: 'cryo_ion',
            armorPen: tw.getArmorPen(),
            particles: this.particles,
          });
          const froze = tg.applyCryoChill(stats.slowFactor, stats.freezeRate * buffMult, dt, this.particles);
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
          tw.cooldown = 1 / (stats.fireRate * buffMult);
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
            currTarget.applyHit(stats.damage * buffMult * falloff, 'white', false, 1, 0, {
              state,
              ionVuln: true,
              antiArmorBonus: 0.5,
              attackKind: 'cryo_ion',
              armorPen: tw.getArmorPen(),
              particles: this.particles,
            });
            this.particles.spawnBolt(currX, currY, currTarget.x, currTarget.y, '#C084FC', 2.4, true, 0.16);
            this.particles.spawnSpark(currTarget.x, currTarget.y, '#E9D5FF', 0.8);
            if (currTarget.dead) queueDeath(currTarget);

            currX = currTarget.x;
            currY = currTarget.y;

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
        target.applyHit(stats.dps * rampMult * buffMult * dt, 'amber', false, rampMult, dt, {
          state,
          solarBurnDps: stats.burnDps * buffMult,
          solarOvercharged: tw.overcharged,
          attackKind: 'thermal',
          armorPen: tw.getArmorPen(),
          particles: this.particles,
        });
        this.synth.playSolarLock();
        if (target.dead) queueDeath(target);
      } else if (tw.type === 'rail') {
        const candidates = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 12);
        if (candidates.length === 0) {
          tw.targetId = null;
          continue;
        }
        let target = candidates[0];
        for (let ci = 1; ci < candidates.length; ci++) {
          if (candidates[ci].hp > target.hp) target = candidates[ci];
        }
        tw.targetId = target.id;
        const dx = target.x - pos.x;
        const dy = target.y - pos.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const dirX = dx / len;
        const dirY = dy / len;
        tw.aimAngle = Math.atan2(dirY, dirX);

        if (tw.cooldown <= 0) {
          tw.cooldown = 1 / (stats.fireRate * buffMult);
          tw.firingFlash = 1;
          const endX = pos.x + dirX * rangePx;
          const endY = pos.y + dirY * rangePx;
          const dmg = stats.damage * (tw.overcharged ? 1.45 : 1) * buffMult;
          const pad = tw.overcharged ? 10 : 6;

          for (let ei = 0; ei < enemies.length; ei++) {
            const e = enemies[ei];
            if (e.dead || e.reachedCore) continue;
            const hit = segmentCircleIntersect(pos.x, pos.y, endX, endY, e.x, e.y, e.radiusRatio * cs + pad);
            if (hit) {
              e.applyHit(dmg, 'white', true, tw.overcharged ? 1.45 : 1, 0, {
                state,
                attackKind: 'kinetic',
                armorPen: tw.getArmorPen(),
                particles: this.particles,
              });
              this.particles.spawnSpark(hit.hx, hit.hy, '#34D399', 0.9);
              if (e.dead) queueDeath(e);
            }
          }

          this.particles.spawnBolt(pos.x, pos.y, endX, endY, '#34D399', tw.overcharged ? 4.8 : 3.6, false, 0.22);
          this.particles.spawnSpark(pos.x + dirX * cs * 0.4, pos.y + dirY * cs * 0.4, '#A7F3D0', 1.0);
          this.synth.playRailShot();
        }
      } else if (tw.type === 'nova') {
        const [target] = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 1);
        if (!target) {
          tw.targetId = null;
          continue;
        }
        tw.targetId = target.id;
        tw.aimAngle = Math.atan2(target.y - pos.y, target.x - pos.x);

        if (tw.cooldown <= 0) {
          tw.cooldown = 1 / (stats.fireRate * buffMult);
          tw.firingFlash = 1;
          const splashR = stats.splashTiles * cs * (tw.overcharged ? 1.35 : 1);
          const dmg = stats.damage * (tw.overcharged ? 1.3 : 1) * buffMult;

          this.particles.spawnBolt(pos.x, pos.y, target.x, target.y, '#FB7185', 2.8, false, 0.14);
          this.particles.spawnShockwave(target.x, target.y, splashR, '#FB7185');
          this.particles.spawnBurst(target.x, target.y, '#FFB800', 12, 1.0);

          for (let ei = 0; ei < enemies.length; ei++) {
            const e = enemies[ei];
            if (e.dead || e.reachedCore) continue;
            if (Math.hypot(e.x - target.x, e.y - target.y) <= splashR) {
              e.applyHit(dmg, 'amber', false, 1, 0, {
                state,
                solarBurnDps: stats.burnDps * buffMult,
                attackKind: 'thermal',
                armorPen: tw.getArmorPen(),
                particles: this.particles,
              });
              if (e.dead) queueDeath(e);
            }
          }
          this.synth.playNovaBlast();
        }
      } else if (tw.type === 'vortex') {
        const inRange = this._findTurretTargets(pos.x, pos.y, rangePx, enemies, 32);
        if (inRange.length === 0) {
          tw.targetId = null;
          continue;
        }
        tw.targetId = inRange[0].id;
        if (tw.cooldown <= 0) {
          tw.cooldown = 1 / (stats.fireRate * buffMult);
          tw.firingFlash = 1;
          const pullPx = stats.pullTiles * cs * (tw.overcharged ? 1.35 : 1);
          this.particles.spawnShockwave(pos.x, pos.y, rangePx, '#E879F9');

          for (let ei = 0; ei < inRange.length; ei++) {
            const e = inRange[ei];
            e.applyHit(stats.damage * buffMult, 'magenta', false, 1, 0, {
              state,
              attackKind: 'cryo_ion',
              armorPen: tw.getArmorPen(),
              particles: this.particles,
            });
            if (e.immuneTo !== 'cryo_ion') {
              if (tw.overcharged) {
                e.slowTimer = Math.max(e.slowTimer, 1.4);
              }
              e.applyKnockback(pullPx);
              e.updatePosition(grid);
            }
            if (e.dead) queueDeath(e);
          }
          this.synth.playVortexPulse();
        }
      }
    }
  }

  _processDeathQueue(deathQueue, pendingSpawns, queueDeath) {
    const state = this.state;
    const diff = DIFFICULTIES[state.difficultyId] || DIFFICULTIES.standard;
    const harvesterMult = 1 + getPerkCount(state, 'photon_harvester') * 0.22;
    const waveTaper = Math.max(0.65, 1 - state.wave * 0.008);
    const thermalStacks = getPerkCount(state, 'thermal_cascade');

    let idx = 0;
    const maxProcessed = 256;

    while (idx < deathQueue.length && idx < maxProcessed) {
      const enemy = deathQueue[idx++];
      const def = enemy.def;

      const isCombo = enemy.lastHitBounced || enemy.lastHitChromatic;
      const comboMult = isCombo ? 1 + COMBO_KILL_BONUS : 1;
      const fluxGain = Math.max(1, Math.round(enemy.reward * harvesterMult * comboMult * waveTaper));

      state.flux += fluxGain;
      state.kills += 1;
      state.score += Math.round(fluxGain * 14 * diff.scoreMult);

      if (state.overdriveTimer <= 0 && state.overdriveCooldown <= 0) {
        state.overdrive = Math.min(100, state.overdrive + OVERDRIVE_CONFIG.chargePerKill);
      }

      updateHighScoreIfNeeded(state);
      state.hudDirty = true;

      const isBoss = enemy.isBoss;
      this.synth.playKill(isBoss);
      this.particles.spawnBurst(enemy.x, enemy.y, def.color, isBoss ? 28 : 12, isBoss ? 1.55 : 1.0);
      if (isBoss) {
        this.renderer.addShake(9);
        this.synth.triggerHaptic('heavy_click');
        this.particles.spawnShockwave(enemy.x, enemy.y, this.grid.cellSize * 2.9, def.color);
      }

      if ((thermalStacks > 0 && enemy.burnTimer > 0) || enemy.killedBySolarOvercharged) {
        const splashR = this.grid.cellSize * 2.1;
        const splashDmg = Math.max(45, 42 * thermalStacks);
        this.particles.spawnShockwave(enemy.x, enemy.y, splashR, '#FFB800');
        for (let i = 0; i < state.enemies.length; i++) {
          const other = state.enemies[i];
          if (other.dead || other.reachedCore || other.id === enemy.id) continue;
          if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= splashR) {
            if (other.immuneTo !== 'thermal') {
              other.burnTimer = Math.max(other.burnTimer, CHROMATIC_EFFECTS.amber.duration * 0.8);
            }
            other.applyHit(splashDmg, 'amber', false, 1, 0, {
              state,
              attackKind: 'thermal',
              particles: this.particles,
            });
            if (other.dead) {
              queueDeath(other);
            }
          }
        }
      }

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
            armorBonus: Math.max(0, enemy.armor - 0.08),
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
