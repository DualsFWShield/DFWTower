import { SELL_REFUND_RATE, TOWER_TYPES } from '../core/config.js';

export function normalizeAngle(type, angleDeg) {
  let a = ((angleDeg % 360) + 360) % 360;
  if (type === 'mirror') {
    a = ((a % 180) + 180) % 180;
  }
  return Math.round(a * 2) / 2;
}

export class Tower {
  constructor({ id, type, col, row, angleDeg }) {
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
    this.totalInvested = def.cost;

    // Resonator runtime state
    this.charge = 0; // 0..100
    this.activeHitCount = 0;
    this.hasAmplifiedHit = false;
    this.avgHitMultiplier = 1;
    this.lastDischargeTime = -99;

    // Auto-targeting Laser Turret runtime state
    this.overcharged = false; // Boosted when intersected by an optical beam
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
  }

  get def() {
    return TOWER_TYPES[this.type];
  }

  get isTurret() {
    return this.def.category === 'turret';
  }

  getStats() {
    return this.def.levels[this.level - 1];
  }

  rotate(dir = 1) {
    if (!this.def.rotatable) return false;
    const step = this.def.rotateStep * dir;
    this.angleDeg = normalizeAngle(this.type, this.angleDeg + step);
    return true;
  }

  getUpgradeCost() {
    if (this.level >= 3) return null;
    return this.def.upgradeCosts[this.level - 1];
  }

  canUpgrade() {
    return this.level < 3;
  }

  upgrade() {
    const cost = this.getUpgradeCost();
    if (cost === null) return 0;
    this.level += 1;
    this.totalInvested += cost;
    return cost;
  }

  getSellValue() {
    return Math.round(this.totalInvested * SELL_REFUND_RATE);
  }
}
