const TOWER_ICONS = {
  emitter: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#fff"/></svg>`,
  mirror: `<svg viewBox="0 0 24 24" width="18" height="18"><line x1="5" y1="19" x2="19" y2="5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>`,
  prism: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,4 20,19 4,19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
  fork: `<svg viewBox="0 0 24 24" width="18" height="18"><rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="7" y1="7" x2="17" y2="17" stroke="#00f0ff" stroke-width="1.6"/></svg>`,
  resonator: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`,
  amp: `<svg viewBox="0 0 24 24" width="18" height="18"><ellipse cx="9.5" cy="12" rx="3" ry="7.5" fill="none" stroke="#ffb800" stroke-width="1.5"/><ellipse cx="14.5" cy="12" rx="3" ry="7.5" fill="none" stroke="#fff" stroke-width="1.4"/></svg>`,
  pulse: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="10" cy="12" r="6" fill="none" stroke="#60a5fa" stroke-width="1.5"/><line x1="12" y1="10" x2="21" y2="10" stroke="#93c5fd" stroke-width="1.8"/><line x1="12" y1="14" x2="21" y2="14" stroke="#93c5fd" stroke-width="1.8"/></svg>`,
  cryo: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 19,7.5 19,16.5 12,21 5,16.5 5,7.5" fill="none" stroke="#38bdf8" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#bae6fd"/></svg>`,
  tesla: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="7" fill="none" stroke="#c084fc" stroke-width="1.5"/><polyline points="13,6 10,12 14,12 11,18" fill="none" stroke="#e9d5ff" stroke-width="1.7"/></svg>`,
  solar: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#ffb800" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#fcd34d"/></svg>`,
};

export class InspectorController {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.panel = document.getElementById('inspector-panel');
    this.elIcon = document.getElementById('insp-icon');
    this.elName = document.getElementById('insp-name');
    this.elLevel = document.getElementById('insp-level');
    this.elStats = document.getElementById('insp-stats');
    this.elUsage = document.getElementById('insp-usage');
    this.btnClose = document.getElementById('btn-insp-close');
    this.btnRotate = document.getElementById('btn-insp-rotate');
    this.btnUpgrade = document.getElementById('btn-insp-upgrade');
    this.btnRepair = document.getElementById('btn-insp-repair');
    this.btnSell = document.getElementById('btn-insp-sell');

    this.btnClose.addEventListener('click', () => this.callbacks.onCloseInspector());
    this.btnRotate.addEventListener('click', () => this.callbacks.onRotateSelected());
    this.btnUpgrade.addEventListener('click', () => this.callbacks.onUpgradeSelected());
    this.btnRepair.addEventListener('click', () => this.callbacks.onRepairSelected());
    this.btnSell.addEventListener('click', () => this.callbacks.onSellSelected());
  }

  sync(state) {
    const tower = state.selectedTowerId !== null
      ? state.towers.find((t) => t.id === state.selectedTowerId)
      : null;

    if (!tower) {
      this.panel.classList.add('is-hidden');
      return;
    }

    this.panel.classList.remove('is-hidden');
    const def = tower.def;
    const stats = tower.getStats();

    this.elIcon.innerHTML = TOWER_ICONS[tower.type] || '';
    this.elName.textContent = def.name;
    this.elLevel.textContent = tower.level >= 5 ? 'LVL 5 APEX' : `LVL ${tower.level}`;

    const rows = [];
    const hpColor = tower.hp < tower.maxHp * 0.4 ? '#FF455B' : tower.hp < tower.maxHp ? '#FBBF24' : '#34D399';
    rows.push([
      'INTÉGRITÉ',
      `<strong style="color:${hpColor}">${Math.round(tower.hp)} / ${tower.maxHp}</strong>`,
    ]);

    if (tower.disabledTimer > 0) {
      rows.push(['STATUT', `<span style="color:#38BDF8">IEM (${tower.disabledTimer.toFixed(1)}s)</span>`]);
    } else if (tower.overheatTimer > 0) {
      rows.push(['STATUT', `<span style="color:#FB923C">SURCHAUFFE (${tower.overheatTimer.toFixed(1)}s)</span>`]);
    } else if (tower.rechargeTimer > 0) {
      rows.push(['STATUT', `<span style="color:#C084FC">RECHARGE (${tower.rechargeTimer.toFixed(1)}s)</span>`]);
    }

    if (tower.type === 'emitter') {
      rows.push(['ÉMISSION', `<strong>${stats.dps} DPS</strong> (BLANC)`]);
      rows.push(['PORTÉE', `<strong>${stats.rangeTiles} CASES</strong>`]);
      rows.push(['AZIMUT', `<strong>${tower.angleDeg}°</strong>`]);
    } else if (tower.type === 'mirror') {
      rows.push(['GAIN REBOND', `<strong>+${Math.round(stats.bounceBonus * 100)}% / REBOND</strong>`]);
      rows.push(['ANGLE', `<strong>${tower.angleDeg}°</strong>`]);
    } else if (tower.type === 'prism') {
      rows.push([
        'DISPERSION',
        'BLANC → <span class="spec-cyan">CYAN</span> / <span class="spec-mag">MAG</span> / <span class="spec-amb">AMB</span>',
      ]);
      rows.push(['RENDEMENT', `<strong>${Math.round(stats.splitRatio * 100)}%</strong> (${tower.angleDeg}°)`]);
    } else if (tower.type === 'fork') {
      rows.push(['DIVISION', '<span class="spec-cyan">DIRECT + BRANCHE</span>']);
      rows.push(['RENDEMENT', `<strong>${Math.round(stats.splitRatio * 100)}%</strong> (${tower.angleDeg}°)`]);
    } else if (tower.type === 'resonator') {
      const charging = tower.activeHitCount >= 2 || tower.hasAmplifiedHit;
      const statusText = tower.resonatorCooldown > 0
        ? `CD ${tower.resonatorCooldown.toFixed(1)}s`
        : charging
          ? '<span class="spec-cyan">EN CHARGE</span>'
          : 'INACTIF (2+ / AMP)';
      rows.push(['RÉSONANCE', `<strong>${Math.round(tower.charge)}%</strong> • ${statusText}`]);
      rows.push(['ONDE AoE', `<strong>${stats.damage} DMG</strong> • ${stats.radiusTiles}C`]);
    } else if (tower.type === 'amp') {
      rows.push(['AMPLIFIE', `<strong>×${stats.mult.toFixed(2)} DMG</strong>`]);
      rows.push(['PERCE-BOUCLIER', '<span class="spec-amb">ACTIF</span>']);
    } else if (tower.type === 'pulse') {
      rows.push(['SALVES', `<strong>${stats.damage} DMG</strong> • ${stats.fireRate}/s`]);
      rows.push(['CRITIQUE ×2', `<strong>${Math.round(stats.critChance * 100)}%</strong> • ${stats.rangeTiles}C`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-cyan">⚡ SURCHARGÉ (+35%)</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'cryo') {
      rows.push(['FAISCEAU CRYO', `<strong>${stats.dps} DPS</strong> • ${stats.rangeTiles}C`]);
      rows.push(['RALENTI / GEL', `<strong>-${Math.round(stats.slowFactor * 100)}%</strong> + STUN`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-cyan">⚡ DOUBLE VERROU</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'tesla') {
      rows.push(['ARC IONIQUE', `<strong>${stats.damage} DMG</strong> • ${stats.chains} CIBLES`]);
      rows.push(['SALVES', `<strong>${4 - tower.burstCount} / 4</strong> AVANT RECHARGE`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-cyan">⚡ +2 REBONDS</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'solar') {
      rows.push(['RAYON SOLAIRE', `<strong>${stats.dps} → ${Math.round(stats.dps * stats.maxRamp)} DPS</strong>`]);
      rows.push(['CHALEUR', `<span class="spec-amb">${Math.round(tower.heat)}%</span> • ${stats.burnDps} DoT`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-amb">⚡ EXPLOSION MORT</span>' : 'PASSER UN LASER']);
    }

    this.elStats.innerHTML = rows
      .map(([k, v]) => `<div class="insp-row"><span>${k}</span><span>${v}</span></div>`)
      .join('');

    this.elUsage.textContent = `${def.shortDesc} ${def.synergy}`;

    this.btnRotate.disabled = !def.rotatable;
    this.btnRotate.style.display = def.rotatable ? '' : 'none';

    const upgCost = tower.getUpgradeCost();
    if (upgCost === null) {
      this.btnUpgrade.textContent = 'NIVEAU MAX';
      this.btnUpgrade.disabled = true;
    } else {
      this.btnUpgrade.textContent = `AMÉLIORER | ${upgCost}`;
      this.btnUpgrade.disabled = state.flux < upgCost;
    }

    const repairCost = tower.getRepairCost();
    if (repairCost > 0) {
      this.btnRepair.classList.remove('is-hidden');
      this.btnRepair.textContent = `RÉPARER | ${repairCost}⚡`;
      this.btnRepair.disabled = state.flux < repairCost;
    } else {
      this.btnRepair.classList.add('is-hidden');
    }

    this.btnSell.textContent = `VENDRE (+${tower.getSellValue()})`;
  }
}
