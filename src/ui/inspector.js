const TOWER_ICONS = {
  emitter: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#fff"/></svg>`,
  mirror: `<svg viewBox="0 0 24 24" width="18" height="18"><line x1="5" y1="19" x2="19" y2="5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>`,
  prism: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,4 20,19 4,19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
  fork: `<svg viewBox="0 0 24 24" width="18" height="18"><rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="7" y1="7" x2="17" y2="17" stroke="#00f0ff" stroke-width="1.6"/></svg>`,
  resonator: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>`,
  amp: `<svg viewBox="0 0 24 24" width="18" height="18"><ellipse cx="9.5" cy="12" rx="3" ry="7.5" fill="none" stroke="#ffb800" stroke-width="1.5"/><ellipse cx="14.5" cy="12" rx="3" ry="7.5" fill="none" stroke="#fff" stroke-width="1.4"/></svg>`,
};

export class InspectorController {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.panel = document.getElementById('inspector-panel');
    this.elIcon = document.getElementById('insp-icon');
    this.elName = document.getElementById('insp-name');
    this.elLevel = document.getElementById('insp-level');
    this.elStats = document.getElementById('insp-stats');
    this.btnClose = document.getElementById('btn-insp-close');
    this.btnRotate = document.getElementById('btn-insp-rotate');
    this.btnUpgrade = document.getElementById('btn-insp-upgrade');
    this.btnSell = document.getElementById('btn-insp-sell');

    this.btnClose.addEventListener('click', () => this.callbacks.onCloseInspector());
    this.btnRotate.addEventListener('click', () => this.callbacks.onRotateSelected());
    this.btnUpgrade.addEventListener('click', () => this.callbacks.onUpgradeSelected());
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
    this.elLevel.textContent = `LVL ${tower.level}`;

    const rows = [];
    if (tower.type === 'emitter') {
      rows.push(['OUTPUT', `<strong>${stats.dps} DPS</strong> (WHITE)`]);
      rows.push(['RANGE', `<strong>${stats.rangeTiles} TILES</strong>`]);
      rows.push(['AZIMUTH', `<strong>${tower.angleDeg}°</strong>`]);
    } else if (tower.type === 'mirror') {
      rows.push(['REFLECT GAIN', `<strong>+${Math.round(stats.bounceBonus * 100)}% / BOUNCE</strong>`]);
      rows.push(['TILT ANGLE', `<strong>${tower.angleDeg}°</strong>`]);
      rows.push(['CAP', '<strong>12 BOUNCES</strong>']);
    } else if (tower.type === 'prism') {
      rows.push([
        'SPLIT',
        'WHITE → <span class="spec-cyan">CYAN</span> / <span class="spec-mag">MAG</span> / <span class="spec-amb">AMB</span>',
      ]);
      rows.push(['REFRACT', `<strong>-30° / 0° / +30°</strong> (${tower.angleDeg}°)`]);
      rows.push(['EFFICIENCY', `<strong>${Math.round(stats.splitRatio * 100)}% PER BEAM</strong>`]);
    } else if (tower.type === 'fork') {
      rows.push(['SPLIT', '<span class="spec-cyan">STRAIGHT + BRANCH</span>']);
      rows.push(['BRANCH AXIS', `<strong>${tower.angleDeg}°</strong>`]);
      rows.push(['RETENTION', `<strong>${Math.round(stats.splitRatio * 100)}% EACH</strong>`]);
    } else if (tower.type === 'resonator') {
      const charging = tower.activeHitCount >= 2 || tower.hasAmplifiedHit;
      const statusText = charging ? '<span class="spec-cyan">CHARGING</span>' : 'IDLE (NEED 2+ / AMP)';
      rows.push(['RESONANCE', `<strong>${Math.round(tower.charge)}%</strong> • ${statusText}`]);
      rows.push(['SHOCKWAVE', `<strong>${stats.damage} DMG</strong> • ${stats.radiusTiles}T AoE`]);
      rows.push(['KNOCKBACK', `<strong>${stats.knockbackTiles} TILES</strong>`]);
    } else if (tower.type === 'amp') {
      rows.push(['AMPLIFY', `<strong>×${stats.mult.toFixed(2)} DMG</strong>`]);
      rows.push(['SHIELD PIERCE', '<span class="spec-amb">ENABLED</span>']);
      rows.push(['AXIS', `<strong>${tower.angleDeg}°</strong>`]);
    }

    this.elStats.innerHTML = rows
      .map(([k, v]) => `<div class="insp-row"><span>${k}</span><span>${v}</span></div>`)
      .join('');

    this.btnRotate.disabled = !def.rotatable;
    this.btnRotate.style.display = def.rotatable ? '' : 'none';

    const upgCost = tower.getUpgradeCost();
    if (upgCost === null) {
      this.btnUpgrade.textContent = 'MAX LEVEL';
      this.btnUpgrade.disabled = true;
    } else {
      this.btnUpgrade.textContent = `UPGRADE | ${upgCost}`;
      this.btnUpgrade.disabled = state.flux < upgCost;
    }

    this.btnSell.textContent = `SELL (+${tower.getSellValue()})`;
  }
}
