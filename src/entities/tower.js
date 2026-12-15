import { SELL_REFUND_RATE, TOWER_TYPES } from '../core/config.js';

export function normalizeAngle(type, angleDeg) {
  let a = ((angleDeg % 360) + 360) % 360;
  if (type === 'mirror') {
    a = ((a % 180) + 180) % 180;
  }
  return Math.round(a * 2) / 2;
}

export function getDynamicTowerCost(type, towers) {
  const def = TOWER_TYPES[type];
  if (!def) return 0;
  let count = 0;
  if (Array.isArray(towers)) {
    for (let i = 0; i < towers.length; i++) {
      if (towers[i].type === type) count++;
    }
  }
  const scale = def.costScale || 0;
  return Math.round(def.cost * Math.pow(1 + scale, count));
}

export class Tower {
  constructor({ id, type, col, row, angleDeg, purchaseCost = null }) {
    const def = TOWER_TYPES[type];
    this.id = id;
    this.type = type;
    this.col = col;
    this.row = row;
    this.angleDeg = normalizeAngle(
      type,
      angleDeg !== undefined ? angleDeg : def.defaultAngle
    );
    this.level = 1;
    this.totalInvested = purchaseCost !== null ? purchaseCost : def.cost;

    // Structural integrity & EMP disable state
    this.maxHp = this.computeMaxHp();
    this.hp = this.maxHp;
    this.disabledTimer = 0;
    this.damageFlash = 0;

    // Resonator runtime state
    this.charge = 0;
    this.resonatorCooldown = 0;
    this.activeHitCount = 0;
    this.hasAmplifiedHit = false;
    this.avgHitMultiplier = 1;
    this.lastDischargeTime = -99;

    // Auto-targeting Laser Turret runtime & cooldown/overheat state
    this.overcharged = false;
    this.cooldown = 0;
    this.targetId = null;
    this.secondaryTargetId = null;
    this.aimAngle = 0;
    this.rampTime = 0;
    this.beamEndX = null;
    this.beamEndY = null;
    this.secBeamEndX = null;
    this.secBeamEndY = null;
    this.firingFlash = 0;

    this.heat = 0; // Solar 0..100
    this.overheatTimer = 0;
    this.burstCount = 0; // Tesla 0..4
    this.rechargeTimer = 0;
  }

  get def() {
    return TOWER_TYPES[this.type];
  }

  get isTurret() {
    return this.def.category === 'turret';
  }

  computeMaxHp() {
    const base = this.def.baseHp || 120;
    return Math.round(base * (1 + (this.level - 1) * 0.35));
  }

  getStats() {
    const idx = Math.max(0, Math.min(this.def.levels.length - 1, this.level - 1));
    return this.def.levels[idx];
  }

  rotate(dir = 1) {
    if (!this.def.rotatable) return false;
    const step = this.def.rotateStep * dir;
    this.angleDeg = normalizeAngle(this.type, this.angleDeg + step);
    return true;
  }

  getUpgradeCost() {
    if (this.level >= this.def.levels.length) return null;
    return this.def.upgradeCosts[this.level - 1];
  }

  canUpgrade() {
    return this.level < this.def.levels.length;
  }

  upgrade() {
    const cost = this.getUpgradeCost();
    if (cost === null) return 0;
    const prevMax = this.maxHp;
    this.level += 1;
    this.totalInvested += cost;
    this.maxHp = this.computeMaxHp();
    this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMax) + Math.round(this.maxHp * 0.15));
    return cost;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    this.damageFlash = 1;
    return this.hp <= 0;
  }

  applyEmp(duration) {
    this.disabledTimer = Math.max(this.disabledTimer, duration);
    this.damageFlash = 0.85;
    this.beamEndX = null;
    this.beamEndY = null;
    this.secBeamEndX = null;
    this.secBeamEndY = null;
    this.rampTime = 0;
  }

  getRepairCost() {
    if (this.hp >= this.maxHp && this.disabledTimer <= 0) return 0;
    const missingFrac = Math.max(0.15, (this.maxHp - this.hp) / Math.max(1, this.maxHp));
    return Math.max(10, Math.round(this.def.cost * 0.35 * missingFrac));
  }

  repair() {
    this.hp = this.maxHp;
    this.disabledTimer = 0;
  }

  getSellValue() {
    return Math.round(this.totalInvested * SELL_REFUND_RATE);
  }
}
