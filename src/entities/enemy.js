import { CHROMATIC_EFFECTS, ENEMY_TYPES, OVERDRIVE_CONFIG } from '../core/config.js';
import { getPerkCount } from '../core/state.js';

const BOSS_RESIST_ORDER = ['cyan', 'magenta', 'amber'];

export class Enemy {
  constructor({ id, type, laneIndex, hpScale = 1, speedScale = 1, startDist = 0 }) {
    const def = ENEMY_TYPES[type];
    this.id = id;
    this.type = type;
    this.laneIndex = laneIndex;
    this.distance = startDist;

    this.x = 0;
    this.y = 0;
    this.angle = 0;

    this.maxHp = Math.round(def.hp * hpScale);
    this.hp = this.maxHp;
    this.speedTiles = def.speedTiles * speedScale;
    this.radiusRatio = def.radiusRatio;
    this.armor = def.armor;
    this.reward = def.reward;
    this.coreDamage = def.coreDamage;

    // Chromatic status timers (seconds)
    this.slowTimer = 0;
    this.vulnTimer = 0;
    this.burnTimer = 0;
    this.burnDps = 0;

    // Wraith phase dash timer
    this.phaseTimer = 2.0 + Math.random() * 1.5;
    this.phaseFlash = 0;

    // Boss chromatic immunity cycling
    this.resistColor = type === 'boss' ? BOSS_RESIST_ORDER[0] : null;
    this.resistTimer = 0;
    this.resistIndex = 0;

    // Combo tracking for kill bonus
    this.lastHitBounced = false;
    this.lastHitChromatic = false;

    // Motion wake trail
    this.trail = [];
    this._trailAccum = 0;

    // Visual hit & damage number batching
    this.hitFlash = 0;
    this.spinAngle = Math.random() * Math.PI * 2;
    this.damagePopupAccum = 0;
    this.damagePopupTimer = 0;
    this.damagePopupColor = '#FFFFFF';
    this.dead = false;
    this.reachedCore = false;
  }

  get def() {
    return ENEMY_TYPES[this.type];
  }

  updatePosition(grid) {
    const sample = grid.samplePath(this.laneIndex, this.distance);
    this.x = sample.x;
    this.y = sample.y;
    this.angle = sample.angle;
    if (sample.done) {
      this.reachedCore = true;
    }
  }

  applyHit(rawDamage, color, pierceShield = false, beamMultiplier = 1, dt = 0, meta = {}) {
    if (this.dead) return 0;
    const { bounces = 0, state = null } = meta;

    const cryoStacks = state ? getPerkCount(state, 'cryo_dispersion') : 0;

    // Apply chromatic status effects
    if (color === 'cyan') {
      this.slowTimer = CHROMATIC_EFFECTS.cyan.duration + cryoStacks * 1.0;
    } else if (color === 'magenta') {
      this.vulnTimer = CHROMATIC_EFFECTS.magenta.duration;
    } else if (color === 'amber') {
      this.burnTimer = CHROMATIC_EFFECTS.amber.duration;
      const candidateDps = CHROMATIC_EFFECTS.amber.baseBurnDps * Math.max(1, beamMultiplier * 0.78);
      this.burnDps = Math.max(this.burnDps, candidateDps);
    }

    if (bounces >= 1) this.lastHitBounced = true;
    if (color !== 'white') this.lastHitChromatic = true;

    let mult = 1.0;

    // Armor calculation (pierceShield from Amp bypasses armor; Magenta weakens armor)
    if (!pierceShield && this.armor > 0) {
      const effectiveArmor = this.vulnTimer > 0
        ? (this.type === 'aegis' ? CHROMATIC_EFFECTS.magenta.aegisReducedArmor : this.armor * 0.3)
        : this.armor;
      mult *= 1 - effectiveArmor;
    }

    // Vulnerability bonus from Magenta (+35% damage from all sources)
    if (this.vulnTimer > 0) {
      mult *= 1 + CHROMATIC_EFFECTS.magenta.vulnBonus;
    }

    // Boss chromatic immunity (reduces matching chromatic beam by 70% unless Amp-pierced)
    if (this.type === 'boss' && color === this.resistColor && !pierceShield) {
      mult *= 0.3;
    }

    const dealt = rawDamage * mult;
    this.hp -= dealt;
    this.hitFlash = Math.min(1, this.hitFlash + (dt > 0 ? 0.35 : 0.75));
    this.damagePopupAccum += dealt;
    if (color !== 'white') {
      this.damagePopupColor = color;
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
    }
    return dealt;
  }

  applyKnockback(distPx) {
    const scale = this.type === 'boss' ? 0.5 : 1.0;
    this.distance = Math.max(0, this.distance - distPx * scale);
    if (this.type === 'wraith') {
      this.phaseTimer = Math.max(this.phaseTimer, 2.5);
    }
  }

  tick(dt, grid, particles, state = null) {
    if (this.dead || this.reachedCore) return;

    this.spinAngle += dt * (this.type === 'boss' ? 0.9 : 1.75);
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    }
    if (this.phaseFlash > 0) {
      this.phaseFlash = Math.max(0, this.phaseFlash - dt * 3.0);
    }

    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.vulnTimer > 0) this.vulnTimer = Math.max(0, this.vulnTimer - dt);

    if (this.burnTimer > 0) {
      this.burnTimer = Math.max(0, this.burnTimer - dt);
      const burnDmg = this.burnDps * dt * (this.vulnTimer > 0 ? 1 + CHROMATIC_EFFECTS.magenta.vulnBonus : 1);
      this.hp -= burnDmg;
      this.damagePopupAccum += burnDmg;
      if (Math.random() < dt * 11) {
        particles.spawnSpark(this.x, this.y, '#FFB800', 0.65);
      }
      if (this.hp <= 0) {
        this.hp = 0;
        this.dead = true;
        return;
      }
    }

    // Wraith periodic short phase blink (blocked while slowed by Cyan)
    if (this.type === 'wraith' && this.slowTimer <= 0) {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phaseTimer = 4.6;
        this.phaseFlash = 1;
        this.distance += grid.cellSize * 1.15;
        particles.spawnBurst(this.x, this.y, '#38BDF8', 7, 0.7);
      }
    }

    if (this.type === 'boss') {
      this.resistTimer += dt;
      if (this.resistTimer >= 6.0) {
        this.resistTimer -= 6.0;
        this.resistIndex = (this.resistIndex + 1) % BOSS_RESIST_ORDER.length;
        this.resistColor = BOSS_RESIST_ORDER[this.resistIndex];
      }
    }

    // Batched floating damage numbers
    this.damagePopupTimer += dt;
    if (this.damagePopupTimer >= 0.32 && this.damagePopupAccum >= 1) {
      const val = Math.round(this.damagePopupAccum);
      particles.spawnFloatingText(
        this.x + (Math.random() - 0.5) * 12,
        this.y - grid.cellSize * 0.34,
        `-${val}`,
        this.damagePopupColor
      );
      this.damagePopupAccum = 0;
      this.damagePopupTimer = 0;
    }

    const cryoBonus = state && getPerkCount(state, 'cryo_dispersion') > 0 ? 0.15 : 0;
    let slowMult = this.slowTimer > 0 ? Math.max(0.32, 1 - (CHROMATIC_EFFECTS.cyan.slowFactor + cryoBonus)) : 1;
    if (state && state.overdriveTimer > 0) {
      slowMult *= 1 - OVERDRIVE_CONFIG.slowFactor;
    }

    const speedPx = this.speedTiles * grid.cellSize * slowMult;
    this.distance += speedPx * dt;
    this.updatePosition(grid);

    // Sample motion trail
    this._trailAccum += dt;
    if (this._trailAccum >= 0.045) {
      this._trailAccum = 0;
      this.trail.unshift({ x: this.x, y: this.y });
      if (this.trail.length > 7) this.trail.pop();
    }
  }
}
