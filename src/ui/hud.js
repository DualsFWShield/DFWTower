import { BEAM_COLORS, GRID_COLS, GRID_ROWS, THEMES, TOWER_TYPES } from '../core/config.js';

export class HUDController {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.elWave = document.getElementById('hud-wave');
    this.elFlux = document.getElementById('hud-flux');
    this.elCore = document.getElementById('hud-core');
    this.elStartBtn = document.getElementById('btn-start-wave');
    this.elStartLabel = document.getElementById('btn-start-wave-label');

    this.elBossBar = document.getElementById('boss-bar');
    this.elBossHpFill = document.getElementById('boss-hp-fill');
    this.elBossShield = document.getElementById('boss-shield-pill');

    this.speedButtons = Array.from(document.querySelectorAll('[data-speed]'));
    this.elPauseBtn = document.getElementById('btn-pause');
    this.elOverdriveBtn = document.getElementById('btn-overdrive');
    this.elOverdriveFill = document.getElementById('overdrive-fill');
    this.elOverdriveLabel = document.getElementById('overdrive-label');
    this.elRecenterBtn = document.getElementById('btn-recenter');
    this.elMuteBtn = document.getElementById('btn-mute');
    this.elAudioOn = document.getElementById('icon-audio-on');
    this.elAudioOff = document.getElementById('icon-audio-off');
    this.elThemeBtn = document.getElementById('btn-theme');
    this.elThemeLabel = document.getElementById('theme-label');

    // Lab Menu
    this.elLabBtn = document.getElementById('btn-lab-menu');
    this.elLabMenu = document.getElementById('lab-menu');
    this.elLabClose = document.getElementById('btn-lab-close');
    this.elLabPause = document.getElementById('btn-lab-pause');
    this.elLabAuto = document.getElementById('btn-lab-auto');
    this.elLabMute = document.getElementById('btn-lab-mute');
    this.elLabTheme = document.getElementById('btn-lab-theme');
    this.elLabRestart = document.getElementById('btn-lab-restart');
    this.mapButtons = Array.from(document.querySelectorAll('[data-map]'));
    this.diffButtons = Array.from(document.querySelectorAll('[data-diff]'));

    // Touch Confirm Bar
    this.elTouchBar = document.getElementById('touch-confirm-bar');
    this.elTouchRotate = document.getElementById('btn-touch-rotate');
    this.elTouchBuild = document.getElementById('btn-touch-build');
    this.elTouchCancel = document.getElementById('btn-touch-cancel');

    this.elTelemetry = document.getElementById('hud-telemetry-text');
    this.elHint = document.getElementById('onboarding-hint');
    this.dockButtons = Array.from(document.querySelectorAll('.dock-item[data-tower]'));

    // Perk Modal
    this.elPerkModal = document.getElementById('perk-modal');
    this.elPerkCards = document.getElementById('perk-cards');
    this._renderedPerkSig = '';

    // End Modal
    this.elModal = document.getElementById('end-modal');
    this.elModalBadge = document.getElementById('modal-badge');
    this.elModalTitle = document.getElementById('modal-title');
    this.elModalSubtitle = document.getElementById('modal-subtitle');
    this.elModalWave = document.getElementById('modal-wave');
    this.elModalKills = document.getElementById('modal-kills');
    this.elModalScore = document.getElementById('modal-score');
    this.elModalHigh = document.getElementById('modal-highscore');
    this.elBtnEndless = document.getElementById('btn-modal-endless');
    this.elBtnRestart = document.getElementById('btn-modal-restart');

    this._bindEvents();
  }

  _bindEvents() {
    this.elStartBtn.addEventListener('click', () => this.callbacks.onStartWave());

    this.speedButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const speed = Number.parseInt(btn.dataset.speed, 10);
        this.callbacks.onSetSpeed(speed);
      });
    });

    this.elPauseBtn.addEventListener('click', () => this.callbacks.onTogglePause());
    this.elOverdriveBtn.addEventListener('click', () => this.callbacks.onActivateOverdrive());
    this.elRecenterBtn.addEventListener('click', () => this.callbacks.onRecenterCamera());
    this.elMuteBtn.addEventListener('click', () => this.callbacks.onToggleMute());
    this.elThemeBtn.addEventListener('click', () => this.callbacks.onCycleTheme());

    this.elLabBtn.addEventListener('click', () => this.callbacks.onToggleLabMenu());
    this.elLabClose.addEventListener('click', () => this.callbacks.onToggleLabMenu(false));
    this.elLabPause.addEventListener('click', () => this.callbacks.onTogglePause());
    this.elLabAuto.addEventListener('click', () => this.callbacks.onToggleAutoWave());
    this.elLabMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.elLabTheme.addEventListener('click', () => this.callbacks.onCycleTheme());
    this.elLabRestart.addEventListener('click', () => {
      this.callbacks.onToggleLabMenu(false);
      this.callbacks.onRestart();
    });

    this.mapButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSelectMap(btn.dataset.map);
      });
    });

    this.diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSelectDifficulty(btn.dataset.diff);
      });
    });

    this.elTouchRotate.addEventListener('click', () => this.callbacks.onRotatePending());
    this.elTouchBuild.addEventListener('click', () => this.callbacks.onConfirmTouchBuild());
    this.elTouchCancel.addEventListener('click', () => this.callbacks.onCancelTouchBuild());

    this.dockButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onSelectBuildType(btn.dataset.tower);
      });
    });

    this.elBtnEndless.addEventListener('click', () => this.callbacks.onContinueEndless());
    this.elBtnRestart.addEventListener('click', () => this.callbacks.onRestart());
  }

  sync(state, particles, grid) {
    if (document.documentElement.dataset.theme !== state.theme) {
      document.documentElement.dataset.theme = state.theme;
    }
    const themeDef = THEMES[state.theme] || THEMES.obsidian;
    this.elThemeLabel.textContent = themeDef.name;
    this.elLabTheme.textContent = `THEME: ${themeDef.name}`;

    // Status pill
    const dispWave = Math.max(1, state.wave);
    const waveStr = String(dispWave).padStart(2, '0');
    const maxStr = state.endless ? '∞' : String(state.maxWaves).padStart(2, '0');
    this.elWave.textContent = `${waveStr} / ${maxStr}`;
    this.elFlux.textContent = String(Math.floor(state.flux));
    this.elCore.textContent = `${Math.max(0, state.coreHp)} / ${state.maxCoreHp}`;
    this.elCore.classList.toggle('is-low', state.coreHp <= Math.ceil(state.maxCoreHp * 0.3));

    // Start Wave CTA
    const isWaveActive = state.phase === 'wave';
    const isEnded = state.phase === 'victory' || state.phase === 'gameover' || state.phase === 'perk';
    this.elStartBtn.disabled = isWaveActive || isEnded;
    if (isWaveActive) {
      this.elStartLabel.textContent = `WAVE ${waveStr} ACTIVE`;
    } else if (state.wave === 0) {
      this.elStartLabel.textContent = 'START WAVE';
    } else {
      const nextWaveStr = String(state.wave + 1).padStart(2, '0');
      this.elStartLabel.textContent = `WAVE ${nextWaveStr} (+15⚡)`;
    }

    // Boss Bar
    const boss = state.enemies.find((e) => e.type === 'boss' && !e.dead);
    if (boss) {
      this.elBossBar.classList.remove('is-hidden');
      const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      this.elBossHpFill.style.width = `${pct.toFixed(1)}%`;
      const rc = boss.resistColor || 'cyan';
      this.elBossShield.textContent = `SHIELD: ${rc.toUpperCase()}`;
      this.elBossShield.style.color = BEAM_COLORS[rc]?.mid || '#FFFFFF';
    } else {
      this.elBossBar.classList.add('is-hidden');
    }

    // Overdrive Button
    if (state.overdriveTimer > 0) {
      this.elOverdriveBtn.classList.add('is-active-surge');
      this.elOverdriveBtn.classList.remove('is-ready');
      this.elOverdriveFill.style.width = `${((state.overdriveTimer / 5.5) * 100).toFixed(0)}%`;
      this.elOverdriveLabel.textContent = `SURGE ${state.overdriveTimer.toFixed(1)}s`;
    } else {
      this.elOverdriveBtn.classList.remove('is-active-surge');
      const ready = state.overdrive >= 100;
      this.elOverdriveBtn.classList.toggle('is-ready', ready);
      this.elOverdriveFill.style.width = `${Math.round(state.overdrive)}%`;
      this.elOverdriveLabel.textContent = ready ? '⚡ OVERDRIVE' : `⚡ ${Math.round(state.overdrive)}%`;
    }

    // Speed & Pause
    this.speedButtons.forEach((btn) => {
      const sp = Number.parseInt(btn.dataset.speed, 10);
      btn.classList.toggle('is-active', !state.paused && state.speed === sp);
    });
    this.elPauseBtn.classList.toggle('is-paused', state.paused);
    this.elPauseBtn.textContent = state.paused ? '▶' : '||';
    this.elLabPause.textContent = state.paused ? 'RESUME' : 'PAUSE';
    this.elLabPause.classList.toggle('is-active', state.paused);
    this.elLabAuto.textContent = `AUTO: ${state.autoWave ? 'ON' : 'OFF'}`;
    this.elLabAuto.classList.toggle('is-active', state.autoWave);

    // Mute
    this.elAudioOn.classList.toggle('is-hidden', state.muted);
    this.elAudioOff.classList.toggle('is-hidden', !state.muted);
    this.elLabMute.textContent = `AUDIO: ${state.muted ? 'OFF' : 'ON'}`;

    // Lab Menu Drawer
    this.elLabMenu.classList.toggle('is-hidden', !state.labMenuOpen);
    this.elLabBtn.classList.toggle('is-active', state.labMenuOpen);
    this.mapButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.map === state.mapId));
    this.diffButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.diff === state.difficultyId));

    // Touch Confirmation Bar
    if (state.pendingTouchCell && state.buildType && grid) {
      const def = TOWER_TYPES[state.buildType];
      const valid = grid.canPlace(state.pendingTouchCell.col, state.pendingTouchCell.row, state.towers);
      this.elTouchBar.classList.remove('is-hidden');
      this.elTouchRotate.style.display = def.rotatable ? '' : 'none';
      this.elTouchBuild.textContent = `✓ BUILD • ${def.cost}`;
      this.elTouchBuild.disabled = !valid || state.flux < def.cost;
    } else {
      this.elTouchBar.classList.add('is-hidden');
    }

    // Dock selection & affordability
    this.dockButtons.forEach((btn) => {
      const type = btn.dataset.tower;
      const cost = TOWER_TYPES[type].cost;
      btn.classList.toggle('is-selected', state.buildType === type);
      btn.classList.toggle('is-unaffordable', state.flux < cost);
    });

    if (state.wave > 0 || state.towers.length >= 2) {
      state.showHint = false;
    }
    this.elHint.classList.toggle('is-faded', !state.showHint);

    const pCount = particles ? particles.activeCount : 0;
    this.elTelemetry.textContent = `GRID: ${GRID_COLS}×${GRID_ROWS} • FPS: ${state.fps} • PARTICLES: ${pCount}`;

    // Perk Choice Modal
    if (state.phase === 'perk' && Array.isArray(state.pendingPerkChoices)) {
      this.elPerkModal.classList.remove('is-hidden');
      const sig = state.pendingPerkChoices.map((p) => p.id).join('|') + `:${state.wave}`;
      if (sig !== this._renderedPerkSig) {
        this._renderedPerkSig = sig;
        this.elPerkCards.innerHTML = '';
        for (const perk of state.pendingPerkChoices) {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'perk-card';
          card.innerHTML = `
            <span class="perk-badge" style="color:${perk.accent};border-color:${perk.accent}55">${perk.badge}</span>
            <span class="perk-name">${perk.name}</span>
            <span class="perk-desc">${perk.desc}</span>
          `;
          card.addEventListener('click', () => this.callbacks.onSelectPerk(perk.id));
          this.elPerkCards.appendChild(card);
        }
      }
    } else {
      this.elPerkModal.classList.add('is-hidden');
      this._renderedPerkSig = '';
    }

    // Victory / Defeat Modal
    if (state.phase === 'victory' || state.phase === 'gameover') {
      this.elModal.classList.remove('is-hidden');
      const isVictory = state.phase === 'victory';
      this.elModalBadge.textContent = isVictory ? 'SIMULATION COMPLETE' : 'CONTAINMENT BREACHED';
      this.elModalBadge.classList.toggle('is-defeat', !isVictory);
      this.elModalTitle.textContent = isVictory ? 'CORE SECURED' : 'CORE SHATTERED';
      this.elModalSubtitle.textContent = isVictory
        ? `All ${state.maxWaves} optical containment waves neutralized.`
        : `Optical defenses overwhelmed at Wave ${Math.max(1, state.wave)}.`;
      this.elModalWave.textContent = String(Math.max(1, state.wave));
      this.elModalKills.textContent = String(state.kills);
      this.elModalScore.textContent = String(Math.floor(state.score));
      this.elModalHigh.textContent = String(Math.floor(state.highScore));
      this.elBtnEndless.classList.toggle('is-hidden', !isVictory);
    } else {
      this.elModal.classList.add('is-hidden');
    }
  }
}
