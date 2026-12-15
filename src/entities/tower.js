import { LEVEL_ARMOR_PEN, SELL_REFUND_RATE, TOWER_TYPES } from '../core/config.js';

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

    // Boss EMP cooldown & buff state (structures are indestructible)
    this.disabledTimer = 0;
    this.damageFlash = 0;
    this.beaconMult = 1;
    this.pulsarBoostTimer = 0;

    // Pulsar runtime state
    this.charge = 0;
    this.resonatorCooldown = 0;
    this.activeHitCount = 0;
    this.hasAmplifiedHit = false;
    this.avgHitMultiplier = 1;
    this.lastDischargeTime = -99;

    // Nexus optical relay runtime state
    this.nexusInputDps = 0;
    this.nexusColor = 'white';
    this.nexusPierce = false;
    this.nexusBeams = [];

    // Tactical Modules runtime state
    this.harvesterTimer = 6.0;
    this.mineCooldown = 0;
    this.mineFlash = 0;

    // Auto-targeting Laser Turret runtime state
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
  }

  get def() {
    return TOWER_TYPES[this.type];
  }

  get isTurret() {
    return this.def.category === 'turret';
  }

  get isModule() {
    return this.def.category === 'module';
  }

  getStats() {
    const idx = Math.max(0, Math.min(this.def.levels.length - 1, this.level - 1));
    return this.def.levels[idx];
  }

  getArmorPen() {
    const idx = Math.max(0, Math.min(LEVEL_ARMOR_PEN.length - 1, this.level - 1));
    return LEVEL_ARMOR_PEN[idx] || 0;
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
    this.level += 1;
    this.totalInvested += cost;
    return cost;
  }

  applyEmp(duration) {
    this.disabledTimer = Math.max(this.disabledTimer, duration);
    this.damageFlash = 0.85;
    this.beamEndX = null;
    this.beamEndY = null;
    this.secBeamEndX = null;
    this.secBeamEndY = null;
    this.nexusBeams = [];
    this.rampTime = 0;
  }

  clearEmp() {
    this.disabledTimer = 0;
  }

  getSellValue() {
    return Math.round(this.totalInvested * SELL_REFUND_RATE);
  }
}
