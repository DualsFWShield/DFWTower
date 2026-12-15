import {
  BEAM_COLORS,
  CODEX_EFFECTS,
  CODEX_ENEMIES,
  GRID_COLS,
  GRID_ROWS,
  OPTICS_ORDER,
  THEMES,
  TOWER_TYPES,
  TURRET_ORDER,
} from '../core/config.js';
import { getDynamicTowerCost } from '../entities/tower.js';

export class HUDController {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.elWave = document.getElementById('hud-wave');
    this.elFlux = document.getElementById('hud-flux');
    this.elCore = document.getElementById('hud-core');
    this.elStartBtn = document.getElementById('btn-start-wave');
    this.elStartLabel = document.getElementById('btn-start-wave-label');

    this.elBossBar = document.getElementById('boss-bar');
    this.elBossName = document.getElementById('boss-name');
    this.elBossHpFill = document.getElementById('boss-hp-fill');
    this.elBossShield = document.getElementById('boss-shield-pill');

    this.elToast = document.getElementById('toast-banner');
    this.elToastText = document.getElementById('toast-text');
    this.elToastReset = document.getElementById('btn-toast-reset');

    this.speedButtons = Array.from(document.querySelectorAll('[data-speed]'));
    this.elPauseBtn = document.getElementById('btn-pause');
    this.elOverdriveBtn = document.getElementById('btn-overdrive');
    this.elOverdriveFill = document.getElementById('overdrive-fill');
    this.elOverdriveLabel = document.getElementById('overdrive-label');
    this.elRepairAllBtn = document.getElementById('btn-repair-all');
    this.elCodexBtn = document.getElementById('btn-codex');
    this.elRecenterBtn = document.getElementById('btn-recenter');
    this.elMuteBtn = document.getElementById('btn-mute');
    this.elAudioOn = document.getElementById('icon-audio-on');
    this.elAudioOff = document.getElementById('icon-audio-off');
    this.elThemeBtn = document.getElementById('btn-theme');
    this.elThemeLabel = document.getElementById('theme-label');

    this.elCamIn = document.getElementById('btn-cam-in');
    this.elCamOut = document.getElementById('btn-cam-out');
    this.elCamFit = document.getElementById('btn-cam-fit');

    this.elLabBtn = document.getElementById('btn-lab-menu');
    this.elLabMenu = document.getElementById('lab-menu');
    this.elLabClose = document.getElementById('btn-lab-close');
    this.elLabPause = document.getElementById('btn-lab-pause');
    this.elLabAuto = document.getElementById('btn-lab-auto');
    this.elLabMute = document.getElementById('btn-lab-mute');
    this.elLabHaptics = document.getElementById('btn-lab-haptics');
    this.elLabTheme = document.getElementById('btn-lab-theme');
    this.elLabSave = document.getElementById('btn-lab-save');
    this.elLabCodex = document.getElementById('btn-lab-codex');
    this.elLabRestart = document.getElementById('btn-lab-restart');
    this.mapButtons = Array.from(document.querySelectorAll('[data-map]'));
    this.diffButtons = Array.from(document.querySelectorAll('[data-diff]'));

    this.elTouchBar = document.getElementById('touch-confirm-bar');
    this.elTouchRotate = document.getElementById('btn-touch-rotate');
    this.elTouchBuild = document.getElementById('btn-touch-build');
    this.elTouchCancel = document.getElementById('btn-touch-cancel');

    this.elBuildInfo = document.getElementById('build-info-bar');
    this.elBuildName = document.getElementById('build-info-name');
    this.elBuildRole = document.getElementById('build-info-role');
    this.elBuildDesc = document.getElementById('build-info-desc');
    this.elBuildTip = document.getElementById('build-info-tip');

    this.dockTabButtons = Array.from(document.querySelectorAll('[data-dock-tab]'));
    this.dockButtons = Array.from(document.querySelectorAll('.dock-item[data-tower]'));
    this.elTelemetry = document.getElementById('hud-telemetry-text');

    this.elCodexModal = document.getElementById('codex-modal');
    this.elCodexClose = document.getElementById('btn-codex-close');
    this.codexTabButtons = Array.from(document.querySelectorAll('[data-codex-tab]'));
    this.elCodexBody = document.getElementById('codex-body');
    this._lastCodexTab = '';

    this.elPerkModal = document.getElementById('perk-modal');
    this.elPerkCards = document.getElementById('perk-cards');
    this._renderedPerkSig = '';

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
    this.elToastReset.addEventListener('click', () => this.callbacks.onRestart());

    this.speedButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const speed = Number.parseInt(btn.dataset.speed, 10);
        this.callbacks.onSetSpeed(speed);
      });
    });

    this.elPauseBtn.addEventListener('click', () => this.callbacks.onTogglePause());
    this.elOverdriveBtn.addEventListener('click', () => this.callbacks.onActivateOverdrive());
    this.elRepairAllBtn.addEventListener('click', () => this.callbacks.onRepairAll());
    this.elCodexBtn.addEventListener('click', () => this.callbacks.onToggleCodex());
    this.elRecenterBtn.addEventListener('click', () => this.callbacks.onRecenterCamera());
    this.elMuteBtn.addEventListener('click', () => this.callbacks.onToggleMute());
    this.elThemeBtn.addEventListener('click', () => this.callbacks.onCycleTheme());

    this.elCamIn.addEventListener('click', () => this.callbacks.onZoomStep(1.2));
    this.elCamOut.addEventListener('click', () => this.callbacks.onZoomStep(0.83));
    this.elCamFit.addEventListener('click', () => this.callbacks.onRecenterCamera());

    this.elLabBtn.addEventListener('click', () => this.callbacks.onToggleLabMenu());
    this.elLabClose.addEventListener('click', () => this.callbacks.onToggleLabMenu(false));
    this.elLabPause.addEventListener('click', () => this.callbacks.onTogglePause());
    this.elLabAuto.addEventListener('click', () => this.callbacks.onToggleAutoWave());
    this.elLabMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.elLabHaptics.addEventListener('click', () => this.callbacks.onToggleHaptics());
    this.elLabTheme.addEventListener('click', () => this.callbacks.onCycleTheme());
    this.elLabSave.addEventListener('click', () => this.callbacks.onManualSave());
    this.elLabCodex.addEventListener('click', () => {
      this.callbacks.onToggleLabMenu(false);
      this.callbacks.onToggleCodex(true);
    });
    this.elLabRestart.addEventListener('click', () => {
      this.callbacks.onToggleLabMenu(false);
      this.callbacks.onRestart();
    });

    this.mapButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSelectMap(btn.dataset.map));
    });
    this.diffButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSelectDifficulty(btn.dataset.diff));
    });

    this.elTouchRotate.addEventListener('click', () => this.callbacks.onRotatePending());
    this.elTouchBuild.addEventListener('click', () => this.callbacks.onConfirmTouchBuild());
    this.elTouchCancel.addEventListener('click', () => this.callbacks.onCancelTouchBuild());

    this.dockTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSelectDockTab(btn.dataset.dockTab));
    });

    this.dockButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSelectBuildType(btn.dataset.tower));
    });

    this.elCodexClose.addEventListener('click', () => this.callbacks.onToggleCodex(false));
    this.codexTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => this.callbacks.onSelectCodexTab(btn.dataset.codexTab));
    });

    this.elBtnEndless.addEventListener('click', () => this.callbacks.onContinueEndless());
    this.elBtnRestart.addEventListener('click', () => this.callbacks.onRestart());
  }

  _renderCodex(tab) {
    let html = '';
    if (tab === 'optics' || tab === 'turret') {
      const order = tab === 'optics' ? OPTICS_ORDER : TURRET_ORDER;
      html = order
        .map((key) => {
          const def = TOWER_TYPES[key];
          const cdTxt = def.buildCooldown > 0 ? ` • CD ${def.buildCooldown}s` : '';
          return `
            <div class="codex-item">
              <div class="codex-item-head">
                <span>${def.name} <span class="dock-cost">${def.cost}⚡</span></span>
                <span class="codex-item-tag">${def.role}</span>
              </div>
              <div class="codex-item-desc">${def.shortDesc}</div>
              <div class="codex-item-sub"><strong>Usage :</strong> ${def.howToUse}${cdTxt}</div>
              <div class="codex-item-sub"><strong>Synergie :</strong> ${def.synergy}</div>
            </div>
          `;
        })
        .join('');
    } else if (tab === 'effects') {
      html = CODEX_EFFECTS.map(
        (ef) => `
          <div class="codex-item">
            <div class="codex-item-head">
              <span style="color:${ef.color}">${ef.name}</span>
            </div>
            <div class="codex-item-desc">${ef.desc}</div>
          </div>
        `
      ).join('');
    } else if (tab === 'enemies') {
      html = CODEX_ENEMIES.map(
        (en) => `
          <div class="codex-item">
            <div class="codex-item-head">
              <span style="color:${en.color}">${en.name}</span>
            </div>
            <div class="codex-item-desc">${en.desc}</div>
          </div>
        `
      ).join('');
    }
    this.elCodexBody.innerHTML = html;
  }

  sync(state, particles, grid) {
    if (document.documentElement.dataset.theme !== state.theme) {
      document.documentElement.dataset.theme = state.theme;
    }
    const themeDef = THEMES[state.theme] || THEMES.obsidian;
    this.elThemeLabel.textContent = themeDef.name;
    this.elLabTheme.textContent = themeDef.name;

    const dispWave = Math.max(1, state.wave);
    const waveStr = String(dispWave).padStart(2, '0');
    const maxStr = state.endless ? '∞' : String(state.maxWaves).padStart(2, '0');
    this.elWave.textContent = `${waveStr} / ${maxStr}`;
    this.elFlux.textContent = String(Math.floor(state.flux));
    this.elCore.textContent = `${Math.max(0, state.coreHp)} / ${state.maxCoreHp}`;
    this.elCore.classList.toggle('is-low', state.coreHp <= Math.ceil(state.maxCoreHp * 0.3));

    const isWaveActive = state.phase === 'wave';
    const isEnded = state.phase === 'victory' || state.phase === 'gameover' || state.phase === 'perk';
    this.elStartBtn.disabled = isWaveActive || isEnded;
    if (isWaveActive) {
      this.elStartLabel.textContent = `VAGUE ${waveStr}`;
    } else if (state.wave === 0) {
      this.elStartLabel.textContent = 'START WAVE';
    } else {
      const nextWaveStr = String(state.wave + 1).padStart(2, '0');
      this.elStartLabel.textContent = `VAGUE ${nextWaveStr} (+15⚡)`;
    }

    // Boss Telemetry Bar (any of the 4 distinct bosses)
    const boss = state.enemies.find((e) => e.isBoss && !e.dead);
    if (boss) {
      this.elBossBar.classList.remove('is-hidden');
      this.elBossName.textContent = boss.def.name.toUpperCase();
      const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      this.elBossHpFill.style.width = `${pct.toFixed(1)}%`;
      if (boss.hasChromaticShield && boss.resistColor) {
        const rc = boss.resistColor;
        this.elBossShield.textContent = `BOUCLIER: ${rc.toUpperCase()}`;
        this.elBossShield.style.color = BEAM_COLORS[rc]?.mid || '#FFFFFF';
      } else if (boss.type === 'boss_emp') {
        this.elBossShield.textContent = 'TEMPÊTE IEM';
        this.elBossShield.style.color = '#38BDF8';
      } else {
        this.elBossShield.textContent = 'MORTIER SIÈGE';
        this.elBossShield.style.color = '#FB923C';
      }
    } else {
      this.elBossBar.classList.add('is-hidden');
    }

    if (state.toastTimer > 0 && state.toastText) {
      this.elToast.classList.remove('is-hidden');
      this.elToastText.textContent = state.toastText;
      this.elToastReset.classList.toggle('is-hidden', !state.toastShowReset);
    } else {
      this.elToast.classList.add('is-hidden');
    }

    // Overdrive Button + Cooldown
    if (state.overdriveTimer > 0) {
      this.elOverdriveBtn.classList.add('is-active-surge');
      this.elOverdriveBtn.classList.remove('is-ready');
      this.elOverdriveFill.style.width = `${((state.overdriveTimer / 5.5) * 100).toFixed(0)}%`;
      this.elOverdriveLabel.textContent = `SURGE ${state.overdriveTimer.toFixed(1)}s`;
    } else if (state.overdriveCooldown > 0) {
      this.elOverdriveBtn.classList.remove('is-active-surge', 'is-ready');
      this.elOverdriveFill.style.width = '0%';
      this.elOverdriveLabel.textContent = `CD ${Math.ceil(state.overdriveCooldown)}s`;
    } else {
      this.elOverdriveBtn.classList.remove('is-active-surge');
      const ready = state.overdrive >= 100;
      this.elOverdriveBtn.classList.toggle('is-ready', ready);
      this.elOverdriveFill.style.width = `${Math.round(state.overdrive)}%`;
      this.elOverdriveLabel.textContent = ready ? '⚡ OVERDRIVE' : `⚡ ${Math.round(state.overdrive)}%`;
    }

    // Repair All Button (shows when towers are damaged or cooling down)
    let totalRepairCost = 0;
    let damagedCount = 0;
    for (let i = 0; i < state.towers.length; i++) {
      const rc = state.towers[i].getRepairCost();
      if (rc > 0) {
        damagedCount++;
        totalRepairCost += rc;
      }
    }
    if (damagedCount > 0 || state.repairCooldown > 0) {
      this.elRepairAllBtn.classList.remove('is-hidden');
      if (state.repairCooldown > 0) {
        this.elRepairAllBtn.textContent = `🔧 ${state.repairCooldown.toFixed(0)}s`;
        this.elRepairAllBtn.disabled = true;
      } else {
        this.elRepairAllBtn.textContent = `🔧 ${totalRepairCost}⚡`;
        this.elRepairAllBtn.disabled = state.flux < totalRepairCost || damagedCount === 0;
      }
    } else {
      this.elRepairAllBtn.classList.add('is-hidden');
    }

    this.speedButtons.forEach((btn) => {
      const sp = Number.parseInt(btn.dataset.speed, 10);
      btn.classList.toggle('is-active', !state.paused && state.speed === sp);
    });
    this.elPauseBtn.classList.toggle('is-paused', state.paused);
    this.elPauseBtn.textContent = state.paused ? '▶' : '||';
    this.elLabPause.textContent = state.paused ? 'REPRENDRE' : 'PAUSE';
    this.elLabPause.classList.toggle('is-active', state.paused);
    this.elLabAuto.textContent = `AUTO: ${state.autoWave ? 'ON' : 'OFF'}`;
    this.elLabAuto.classList.toggle('is-active', state.autoWave);

    this.elAudioOn.classList.toggle('is-hidden', state.muted);
    this.elAudioOff.classList.toggle('is-hidden', !state.muted);
    this.elLabMute.textContent = `AUDIO: ${state.muted ? 'OFF' : 'ON'}`;
    this.elLabHaptics.textContent = `VIBR: ${state.hapticsEnabled ? 'ON' : 'OFF'}`;
    this.elLabHaptics.classList.toggle('is-active', state.hapticsEnabled);

    this.elLabMenu.classList.toggle('is-hidden', !state.labMenuOpen);
    this.elLabBtn.classList.toggle('is-active', state.labMenuOpen);
    this.mapButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.map === state.mapId));
    this.diffButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.diff === state.difficultyId));

    // Touch Confirmation Bar
    if (state.pendingTouchCell && state.buildType && grid) {
      const def = TOWER_TYPES[state.buildType];
      const cost = getDynamicTowerCost(state.buildType, state.towers);
      const cd = state.buildCooldowns[state.buildType] || 0;
      const valid = grid.canPlace(state.pendingTouchCell.col, state.pendingTouchCell.row, state.towers);
      this.elTouchBar.classList.remove('is-hidden');
      this.elTouchRotate.style.display = def.rotatable ? '' : 'none';
      this.elTouchBuild.textContent = cd > 0 ? `⏳ ${cd.toFixed(1)}s` : `✓ POSER • ${cost}`;
      this.elTouchBuild.disabled = !valid || state.flux < cost || cd > 0;
    } else {
      this.elTouchBar.classList.add('is-hidden');
    }

    // Live Build Info Strip (with dynamic escalated cost)
    if (state.buildType && TOWER_TYPES[state.buildType] && state.selectedTowerId === null) {
      const def = TOWER_TYPES[state.buildType];
      const cost = getDynamicTowerCost(state.buildType, state.towers);
      const cd = state.buildCooldowns[state.buildType] || 0;
      this.elBuildInfo.classList.remove('is-hidden');
      this.elBuildName.textContent = `${def.name} (${cost}⚡${cd > 0 ? ` • ${cd.toFixed(1)}s` : ''})`;
      this.elBuildRole.textContent = def.role;
      this.elBuildDesc.textContent = def.shortDesc;
      this.elBuildTip.textContent = `Usage : ${def.howToUse}`;
    } else {
      this.elBuildInfo.classList.add('is-hidden');
    }

    // 2-Tab Dock with dynamic escalated cost & cooldown overlay
    this.dockTabButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.dockTab === state.dockTab);
    });
    this.dockButtons.forEach((btn) => {
      const type = btn.dataset.tower;
      const cat = btn.dataset.cat;
      const cost = getDynamicTowerCost(type, state.towers);
      const cd = state.buildCooldowns[type] || 0;
      const costEl = btn.querySelector('.dock-cost');
      if (costEl) costEl.textContent = String(cost);

      btn.classList.toggle('is-hidden', cat !== state.dockTab);
      btn.classList.toggle('is-selected', state.buildType === type);
      btn.classList.toggle('is-unaffordable', state.flux < cost);
      btn.classList.toggle('is-cooldown', cd > 0);
      if (cd > 0) {
        btn.setAttribute('data-cd', `${cd.toFixed(1)}s`);
      } else {
        btn.removeAttribute('data-cd');
      }
    });

    // Codex Modal
    this.elCodexModal.classList.toggle('is-hidden', !state.codexOpen);
    if (state.codexOpen) {
      this.codexTabButtons.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.codexTab === state.codexTab);
      });
      if (this._lastCodexTab !== state.codexTab) {
        this._lastCodexTab = state.codexTab;
        this._renderCodex(state.codexTab);
      }
    } else {
      this._lastCodexTab = '';
    }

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
      this.elModalBadge.textContent = isVictory ? 'SIMULATION TERMINÉE' : 'CONTAINMENT BRISÉ';
      this.elModalBadge.classList.toggle('is-defeat', !isVictory);
      this.elModalTitle.textContent = isVictory ? 'CORE SÉCURISÉ' : 'CORE DÉTRUIT';
      this.elModalSubtitle.textContent = isVictory
        ? `Les ${state.maxWaves} vagues optiques ont été neutralisées.`
        : `Défenses submergées à la vague ${Math.max(1, state.wave)}.`;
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
