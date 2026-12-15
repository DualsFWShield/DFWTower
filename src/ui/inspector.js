const TOWER_ICONS = {
  emitter: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#fff"/></svg>`,
  mirror: `<svg viewBox="0 0 24 24" width="18" height="18"><line x1="5" y1="19" x2="19" y2="5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>`,
  spectrum: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#e879f9" stroke-width="1.6"/><circle cx="12" cy="12" r="2.8" fill="#00f0ff"/></svg>`,
  nexus: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 21,12 12,21 3,12" fill="none" stroke="#00f0ff" stroke-width="1.6"/><circle cx="12" cy="12" r="2.5" fill="#fff"/></svg>`,
  pulsar: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8" fill="none" stroke="#00f0ff" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="#e879f9"/></svg>`,
  amp: `<svg viewBox="0 0 24 24" width="18" height="18"><ellipse cx="9.5" cy="12" rx="3" ry="7.5" fill="none" stroke="#ffb800" stroke-width="1.5"/><ellipse cx="14.5" cy="12" rx="3" ry="7.5" fill="none" stroke="#fff" stroke-width="1.4"/></svg>`,
  pulse: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="10" cy="12" r="6" fill="none" stroke="#60a5fa" stroke-width="1.5"/><line x1="12" y1="10" x2="21" y2="10" stroke="#93c5fd" stroke-width="1.8"/><line x1="12" y1="14" x2="21" y2="14" stroke="#93c5fd" stroke-width="1.8"/></svg>`,
  cryo: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 19,7.5 19,16.5 12,21 5,16.5 5,7.5" fill="none" stroke="#38bdf8" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#bae6fd"/></svg>`,
  tesla: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="7" fill="none" stroke="#c084fc" stroke-width="1.5"/><polyline points="13,6 10,12 14,12 11,18" fill="none" stroke="#e9d5ff" stroke-width="1.7"/></svg>`,
  solar: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#ffb800" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#fcd34d"/></svg>`,
  rail: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="9" cy="12" r="5.5" fill="none" stroke="#34d399" stroke-width="1.5"/><line x1="10" y1="10" x2="22" y2="10" stroke="#6ee7b7" stroke-width="1.6"/><line x1="10" y1="14" x2="22" y2="14" stroke="#6ee7b7" stroke-width="1.6"/></svg>`,
  nova: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 18.5,5.5 21,12 18.5,18.5 12,21 5.5,18.5 3,12 5.5,5.5" fill="none" stroke="#fb7185" stroke-width="1.5"/><circle cx="12" cy="12" r="3.5" fill="#fda4af"/></svg>`,
  vortex: `<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="7" fill="none" stroke="#e879f9" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="2.8" fill="#ff2a85"/></svg>`,
  beacon: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#fbbf24" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#fef3c7"/></svg>`,
  harvester: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="none" stroke="#34d399" stroke-width="1.6"/><polygon points="12,7 17,16 7,16" fill="none" stroke="#6ee7b7" stroke-width="1.4"/></svg>`,
  stasis: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 21,12 12,21 3,12" fill="none" stroke="#38bdf8" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="#bae6fd" stroke-width="1.3"/></svg>`,
  mine: `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="12,3 18.5,5.5 21,12 18.5,18.5 12,21 5.5,18.5 3,12 5.5,5.5" fill="none" stroke="#ff2a85" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#ffb800"/></svg>`,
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
    this.elLevel.textContent = tower.level >= 5 ? 'LVL 5 APEX' : `LVL ${tower.level}`;

    const rows = [];
    if (tower.disabledTimer > 0) {
      rows.push(['STATUT', `<span style="color:#38BDF8">IEM BOSS (${tower.disabledTimer.toFixed(1)}s)</span>`]);
    } else {
      rows.push(['ÉTAT', '<span style="color:#34D399">ACTIF (INDESTRUCTIBLE)</span>']);
    }

    if (tower.type === 'emitter') {
      rows.push(['ÉMISSION', `<strong>${stats.dps} DPS</strong> (BLANC)`]);
      rows.push(['PORTÉE', `<strong>${stats.rangeTiles} CASES</strong>`]);
      rows.push(['AZIMUT', `<strong>${tower.angleDeg}°</strong>`]);
    } else if (tower.type === 'mirror') {
      rows.push(['GAIN REBOND', `<strong>+${Math.round(stats.bounceBonus * 100)}% / REBOND</strong>`]);
      rows.push(['ANGLE', `<strong>${tower.angleDeg}°</strong>`]);
    } else if (tower.type === 'spectrum') {
      rows.push([
        'CONVERSION',
        '<span class="spec-cyan">SLOW</span> + <span class="spec-mag">VULN</span> + <span class="spec-amb">BRÛLURE</span>',
      ]);
      rows.push(['PUISSANCE', `<strong>${Math.round(stats.mult * 100)}%</strong> • ${tower.angleDeg}°`]);
    } else if (tower.type === 'nexus') {
      rows.push(['RELAIS OPTIQUE', `<strong>${stats.targets} CIBLES</strong> • ${stats.rangeTiles}C`]);
      rows.push([
        'FLUX REÇU',
        tower.nexusInputDps > 0
          ? `<span class="spec-cyan">${Math.round(tower.nexusInputDps)} DPS ×${stats.efficiency.toFixed(2)}</span>`
          : 'PASSER UN LASER',
      ]);
    } else if (tower.type === 'pulsar') {
      const charging = tower.activeHitCount >= 1;
      const statusText = tower.resonatorCooldown > 0
        ? `CD ${tower.resonatorCooldown.toFixed(1)}s`
        : charging
          ? '<span class="spec-cyan">EN CHARGE</span>'
          : 'PASSER UN LASER';
      rows.push(['PULSAR', `<strong>${Math.round(tower.charge)}%</strong> • ${statusText}`]);
      rows.push(['NOVA + BOOST', `<strong>${stats.damage} DMG</strong> • +25% TIR`]);
    } else if (tower.type === 'beacon') {
      rows.push(['BUFF ZONE', `<strong>+${Math.round(stats.buffBonus * 100)}%</strong> DÉGÂTS & TIR`]);
      rows.push(['RAYON', `<strong>${stats.rangeTiles} CASES</strong>`]);
    } else if (tower.type === 'harvester') {
      rows.push(['FLUX VAGUE', `<strong>+${stats.waveFlux}⚡</strong> FIN • +${stats.pulseFlux}⚡/6s`]);
      rows.push(['OVERDRIVE', `<span class="spec-cyan">+${stats.odRate}% / SEC</span>`]);
    } else if (tower.type === 'stasis') {
      rows.push(['ZONE CHRONO', `<strong>-${Math.round(stats.slowFactor * 100)}% VITESSE</strong> • ${stats.dps} DPS`]);
      rows.push(['EMPLACEMENT', '<span class="spec-cyan">SUR CONDUIT</span> • ANTI-SAUT']);
    } else if (tower.type === 'mine') {
      rows.push(['EXPLOSION AoE', `<strong>${stats.damage} DMG</strong> • ${stats.splashTiles}C`]);
      rows.push([
        'STATUT',
        tower.mineCooldown > 0
          ? `<span class="spec-amb">RÉARMEMENT ${tower.mineCooldown.toFixed(1)}s</span>`
          : '<span class="spec-mag">ARMÉE (+35% VULN)</span>',
      ]);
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
      rows.push(['ANTI-ARMURE', `<strong>+50%</strong> • ${stats.rangeTiles}C`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-cyan">⚡ +2 REBONDS</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'solar') {
      rows.push(['RAYON SOLAIRE', `<strong>${stats.dps} → ${Math.round(stats.dps * stats.maxRamp)} DPS</strong>`]);
      rows.push(['BRÛLURE', `<span class="spec-amb">${stats.burnDps} DoT</span> • ${stats.rangeTiles}C`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-amb">⚡ EXPLOSION MORT</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'rail') {
      rows.push(['PERFORATION', `<strong>${stats.damage} DMG</strong> • ${stats.fireRate}/s`]);
      rows.push(['PORTÉE SNIPER', `<strong>${stats.rangeTiles} CASES</strong> • PERCE-BOUCLIER`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-cyan">⚡ +45% DÉGÂTS</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'nova') {
      rows.push(['PLASMA AoE', `<strong>${stats.damage} DMG</strong> • RAYON ${stats.splashTiles}C`]);
      rows.push(['BRÛLURE ZONE', `<span class="spec-amb">${stats.burnDps} DoT</span> • ${stats.rangeTiles}C`]);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-amb">⚡ +35% RAYON / +30% DMG</span>' : 'PASSER UN LASER']);
    } else if (tower.type === 'vortex') {
      rows.push(['GRAVITÉ AoE', `<strong>-${stats.pullTiles}C RECUL</strong> • ${stats.rangeTiles}C`]);
      rows.push(['FRAGILISATION', '<span class="spec-mag">+35% TOUS DÉGÂTS</span>']);
      rows.push(['SYNERGIE', tower.overcharged ? '<span class="spec-cyan">⚡ TRACTION + SLOW</span>' : 'PASSER UN LASER']);
    }

    const dealsDamage =
      tower.isTurret || ['emitter', 'nexus', 'pulsar', 'stasis', 'mine'].includes(tower.type);
    if (dealsDamage) {
      const pen = Math.round(tower.getArmorPen() * 100);
      rows.push([
        'PERCE-ARMURE',
        pen > 0 ? `<span class="spec-amb">+${pen}%</span>` : '0% (UPGRADE → +10%)',
      ]);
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

    this.btnSell.textContent = `VENDRE (+${tower.getSellValue()})`;
  }
}
