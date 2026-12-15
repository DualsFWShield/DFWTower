import { ATTACK_IMMUNITY_META, CHROMATIC_EFFECTS, ENEMY_TYPES, OVERDRIVE_CONFIG } from '../core/config.js';
import { getPerkCount } from '../core/state.js';

export class Enemy {
  constructor({ id, type, laneIndex, hpScale = 1, speedScale = 1, startDist = 0, armorBonus = 0 }) {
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
    this.armor = Math.min(0.72, (def.armor || 0) + armorBonus);
    this.reward = def.reward;
    this.coreDamage = def.coreDamage;

    // Chromatic & turret status timers (seconds)
    this.slowTimer = 0;
    this.cryoSlowTimer = 0;
    this.cryoSlowAmount = 0;
    this.freezeBuild = 0;
    this.freezeTimer = 0;
    this.freezeCooldown = 0;
    this.vulnTimer = 0;
    this.ionVulnTimer = 0;
    this.burnTimer = 0;
    this.burnDps = 0;

    // Special enemy & boss ability timers
    this.phaseTimer = 2.0 + Math.random() * 1.5;
    this.phaseFlash = 0;
    this.attackTimer = 1.4 + Math.random() * 1.2;
    this.medicTimer = 1.8 + Math.random() * 1.0;
    this.spawnTimer = 4.5;
    this.leechCooldown = 0;

    // Boss 100% Attack Type Immunity
    this.isBoss = Boolean(def.isBoss);
    this.immuneTo = def.immuneTo || null;
    this.immuneFlash = 0;
    this.immunePopupCd = 0;

    // Combo & kill attribution
    this.lastHitBounced = false;
    this.lastHitChromatic = false;
    this.killedBySolarOvercharged = false;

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
    this.deathHandled = false;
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
    const {
      bounces = 0,
      state = null,
      isCrit = false,
      ionVuln = false,
      antiArmorBonus = 0,
      solarBurnDps = 0,
      solarOvercharged = false,
      suppressPopup = false,
      attackKind = null,
      armorPen = 0,
      particles = null,
    } = meta;

    // 100% Boss immunity check (blocks damage & status effects from immune attack kind)
    if (this.immuneTo && attackKind === this.immuneTo) {
      this.immuneFlash = 1;
      if (particles && this.immunePopupCd <= 0) {
        const imMeta = ATTACK_IMMUNITY_META[this.immuneTo];
        particles.spawnFloatingText(this.x, this.y - 16, 'IMMUNISÉ', imMeta?.color || '#FFFFFF');
        this.immunePopupCd = 1.1;
      }
      return 0;
    }

    const cryoStacks = state ? getPerkCount(state, 'cryo_dispersion') : 0;

    if (color === 'prismatic') {
      this.slowTimer = Math.max(this.slowTimer, CHROMATIC_EFFECTS.cyan.duration + cryoStacks * 1.0);
      this.vulnTimer = Math.max(this.vulnTimer, CHROMATIC_EFFECTS.magenta.duration);
      this.burnTimer = Math.max(this.burnTimer, CHROMATIC_EFFECTS.amber.duration);
      const candidateDps =
        solarBurnDps > 0
          ? solarBurnDps
          : CHROMATIC_EFFECTS.amber.baseBurnDps * Math.max(1, beamMultiplier * 0.78);
      this.burnDps = Math.max(this.burnDps, candidateDps);
    } else if (color === 'cyan') {
      this.slowTimer = CHROMATIC_EFFECTS.cyan.duration + cryoStacks * 1.0;
    } else if (color === 'magenta') {
      this.vulnTimer = CHROMATIC_EFFECTS.magenta.duration;
    } else if (color === 'amber') {
      this.burnTimer = CHROMATIC_EFFECTS.amber.duration;
      const candidateDps =
        solarBurnDps > 0
          ? solarBurnDps
          : CHROMATIC_EFFECTS.amber.baseBurnDps * Math.max(1, beamMultiplier * 0.78);
      this.burnDps = Math.max(this.burnDps, candidateDps);
    }

    if (ionVuln) {
      this.ionVulnTimer = 2.2;
    }

    if (bounces >= 1) this.lastHitBounced = true;
    if (color !== 'white') this.lastHitChromatic = true;

    let mult = 1.0;

    if (!pierceShield && this.armor > 0) {
      let effectiveArmor =
        this.vulnTimer > 0
          ? this.type === 'aegis'
            ? CHROMATIC_EFFECTS.magenta.aegisReducedArmor
            : this.armor * 0.35
          : this.armor;
      effectiveArmor *= 1 - Math.min(0.9, armorPen);
      mult *= 1 - effectiveArmor;
    }
    if (antiArmorBonus > 0 && this.armor > 0) {
      mult *= 1 + antiArmorBonus;
    }

    if (this.vulnTimer > 0) {
      mult *= 1 + CHROMATIC_EFFECTS.magenta.vulnBonus;
    }
    if (this.ionVulnTimer > 0) {
      mult *= 1.25;
    }

    // Leech & Disruptor resist un-amplified white beams
    if (this.type === 'leech' && color === 'white' && !pierceShield) {
      mult *= 0.6;
    } else if (this.type === 'disruptor' && color === 'white' && !pierceShield) {
      mult *= 0.75;
    }

    const dealt = rawDamage * mult;
    this.hp -= dealt;
    this.hitFlash = Math.min(1, this.hitFlash + (dt > 0 ? 0.35 : 0.75));
    if (!suppressPopup) {
      this.damagePopupAccum += dealt;
      if (isCrit) {
        this.damagePopupColor = '#FFE66D';
      } else if (color === 'prismatic') {
        this.damagePopupColor = '#E879F9';
      } else if (color !== 'white') {
        this.damagePopupColor = color;
      }
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      if (solarOvercharged) {
        this.killedBySolarOvercharged = true;
      }
    }
    return dealt;
  }

  applyCryoChill(slowAmount, freezeGain, dt, particles) {
    if (this.dead || this.immuneTo === 'cryo_ion') return false;
    this.cryoSlowTimer = 0.35;
    this.cryoSlowAmount = Math.max(this.cryoSlowAmount, slowAmount);

    let frozeNow = false;
    if (this.freezeTimer <= 0 && this.freezeCooldown <= 0) {
      const resist = this.isBoss ? 0.42 : this.type === 'juggernaut' ? 0.55 : 1.0;
      this.freezeBuild += freezeGain * dt * resist;
      if (this.freezeBuild >= 100) {
        this.freezeBuild = 0;
        this.freezeTimer = this.isBoss ? 0.45 : 0.78;
        this.freezeCooldown = 2.6;
        frozeNow = true;
        particles.spawnFloatingText(this.x, this.y - 14, 'GELÉ', '#7DD3FC');
      }
    }
    return frozeNow;
  }

  applyKnockback(distPx) {
    const scale = this.isBoss ? 0.35 : this.type === 'juggernaut' ? 0.25 : 1.0;
    this.distance = Math.max(0, this.distance - distPx * scale);
    if (this.type === 'wraith' || this.type === 'boss_overlord') {
      this.phaseTimer = Math.max(this.phaseTimer, 2.5);
    }
  }

  tick(dt, grid, particles, state = null) {
    if (this.dead || this.reachedCore) return;

    const isFrozen = this.freezeTimer > 0;
    if (!isFrozen) {
      this.spinAngle += dt * (this.isBoss ? 0.9 : 1.75);
    }
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 4.5);
    if (this.phaseFlash > 0) this.phaseFlash = Math.max(0, this.phaseFlash - dt * 3.0);
    if (this.immuneFlash > 0) this.immuneFlash = Math.max(0, this.immuneFlash - dt * 3.2);
    if (this.immunePopupCd > 0) this.immunePopupCd = Math.max(0, this.immunePopupCd - dt);

    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.cryoSlowTimer > 0) {
      this.cryoSlowTimer = Math.max(0, this.cryoSlowTimer - dt);
      if (this.cryoSlowTimer === 0) this.cryoSlowAmount = 0;
    }
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    if (this.freezeCooldown > 0) this.freezeCooldown = Math.max(0, this.freezeCooldown - dt);
    if (this.vulnTimer > 0) this.vulnTimer = Math.max(0, this.vulnTimer - dt);
    if (this.ionVulnTimer > 0) this.ionVulnTimer = Math.max(0, this.ionVulnTimer - dt);
    if (this.leechCooldown > 0) this.leechCooldown = Math.max(0, this.leechCooldown - dt);

    if (this.burnTimer > 0) {
      if (this.immuneTo === 'thermal') {
        this.burnTimer = 0;
      } else {
        this.burnTimer = Math.max(0, this.burnTimer - dt);
        const vulnMult =
          (this.vulnTimer > 0 ? 1 + CHROMATIC_EFFECTS.magenta.vulnBonus : 1) *
          (this.ionVulnTimer > 0 ? 1.25 : 1);
        const burnDmg = this.burnDps * dt * vulnMult;
        this.hp -= burnDmg;
        this.damagePopupAccum += burnDmg;
        if (Math.random() < dt * 7) {
          particles.spawnSpark(this.x, this.y, '#FFB800', 0.65);
        }
        if (this.hp <= 0) {
          this.hp = 0;
          this.dead = true;
          return;
        }
      }
    }

    // Wraith / Singularity Overlord phase blink (blocked while chilled/frozen)
    if (
      (this.type === 'wraith' || this.type === 'boss_overlord') &&
      this.slowTimer <= 0 &&
      this.cryoSlowTimer <= 0 &&
      !isFrozen
    ) {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phaseTimer = this.type === 'boss_overlord' ? 5.8 : 4.6;
        this.phaseFlash = 1;
        this.distance += grid.cellSize * (this.type === 'boss_overlord' ? 0.85 : 1.15);
        particles.spawnBurst(this.x, this.y, '#38BDF8', 7, 0.7);
      }
    }

    this.damagePopupTimer += dt;
    if (this.damagePopupTimer >= 0.34 && this.damagePopupAccum >= 1) {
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

    if (isFrozen) {
      this.updatePosition(grid);
      return;
    }

    const cryoPerkBonus = state && getPerkCount(state, 'cryo_dispersion') > 0 ? 0.15 : 0;
    const beamSlow = this.slowTimer > 0 ? CHROMATIC_EFFECTS.cyan.slowFactor + cryoPerkBonus : 0;
    const turretSlow = this.cryoSlowTimer > 0 ? this.cryoSlowAmount : 0;
    const effectiveSlow = Math.min(0.75, Math.max(beamSlow, turretSlow));

    let slowMult = 1 - effectiveSlow;
    if (state && state.overdriveTimer > 0) {
      slowMult *= 1 - OVERDRIVE_CONFIG.slowFactor;
    }

    const rageMult = this.type === 'ravager' && this.hp < this.maxHp * 0.5 ? 1.28 : 1;
    const speedPx = this.speedTiles * rageMult * grid.cellSize * slowMult;
    this.distance += speedPx * dt;
    this.updatePosition(grid);

    this._trailAccum += dt;
    if (this._trailAccum >= 0.05) {
      this._trailAccum = 0;
      this.trail.unshift({ x: this.x, y: this.y });
      if (this.trail.length > 7) this.trail.pop();
    }
  }
}
