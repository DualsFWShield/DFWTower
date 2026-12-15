const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SynthAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.muted = false;
    this.hapticsEnabled = true;

    this._lastChimeAt = 0;
    this._lastKillAt = 0;
    this._lastPulseAt = 0;
    this._lastTeslaAt = 0;
    this._lastSolarAt = 0;
    this._lastRailAt = 0;
    this._lastNovaAt = 0;
    this._lastVortexAt = 0;
    this._lastMineAt = 0;
    this._lastHarvesterAt = 0;
    this._lastHapticAt = 0;
  }

  _ensureContext() {
    if (this.muted) return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.28;
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    this._ensureContext();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.02);
    }
  }

  setHapticsEnabled(enabled) {
    this.hapticsEnabled = Boolean(enabled);
  }

  triggerHaptic(style = 'tick', throttleMs = 0) {
    if (!this.hapticsEnabled) return;
    const now = performance.now();
    if (throttleMs > 0 && now - this._lastHapticAt < throttleMs) return;
    this._lastHapticAt = now;

    try {
      const capLauncher = window.Capacitor?.Plugins?.DFWSLauncher;
      if (capLauncher && typeof capLauncher.haptic === 'function') {
        const patternMap = {
          success: [14, 24, 20],
          warning: [26, 30, 32],
          error: [18, 18, 18],
        };
        const payload = patternMap[style]
          ? { style, pattern: patternMap[style] }
          : { style };
        capLauncher.haptic(payload).catch(() => {});
        return;
      }

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const fallbackMap = {
          tick: 8,
          click: 14,
          double_click: [10, 20, 12],
          heavy_click: 28,
          success: [14, 24, 20],
          warning: [26, 30, 32],
          error: [16, 18, 16],
        };
        navigator.vibrate(fallbackMap[style] || 10);
      }
    } catch {
      // Ignore unsupported devices
    }
  }

  _tone({ freq, endFreq = null, type = 'sine', duration = 0.1, gain = 0.16, delay = 0 }) {
    if (!this._ensureContext()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone({ freq: 920, endFreq: 420, type: 'triangle', duration: 0.045, gain: 0.11 });
    this.triggerHaptic('tick');
  }

  playPlace() {
    this._tone({ freq: 440, endFreq: 660, type: 'triangle', duration: 0.07, gain: 0.15 });
    this._tone({ freq: 880, endFreq: 1320, type: 'sine', duration: 0.09, gain: 0.09, delay: 0.025 });
    this.triggerHaptic('click');
  }

  playRotate() {
    this._tone({ freq: 1180, endFreq: 760, type: 'square', duration: 0.032, gain: 0.065 });
    this.triggerHaptic('tick');
  }

  playUpgrade() {
    this._tone({ freq: 523.25, type: 'triangle', duration: 0.1, gain: 0.13 });
    this._tone({ freq: 659.25, type: 'triangle', duration: 0.11, gain: 0.13, delay: 0.06 });
    this._tone({ freq: 1046.5, type: 'sine', duration: 0.18, gain: 0.14, delay: 0.12 });
    this.triggerHaptic('success');
  }

  playSell() {
    this._tone({ freq: 640, endFreq: 320, type: 'triangle', duration: 0.11, gain: 0.13 });
    this.triggerHaptic('double_click');
  }

  playPrismChime() {
    const nowMs = performance.now();
    if (nowMs - this._lastChimeAt < 120) return;
    this._lastChimeAt = nowMs;

    const baseIdx = Math.floor(Math.random() * 4);
    this._tone({ freq: PENTATONIC[baseIdx], type: 'sine', duration: 0.24, gain: 0.09 });
    this._tone({ freq: PENTATONIC[baseIdx + 2], type: 'sine', duration: 0.28, gain: 0.075, delay: 0.03 });
  }

  playPulseShot(isCrit = false) {
    const nowMs = performance.now();
    if (!isCrit && nowMs - this._lastPulseAt < 90) return;
    this._lastPulseAt = nowMs;
    this._tone({
      freq: isCrit ? 1480 : 1080,
      endFreq: isCrit ? 480 : 380,
      type: 'triangle',
      duration: isCrit ? 0.08 : 0.055,
      gain: isCrit ? 0.11 : 0.075,
    });
  }

  playCryoFreeze() {
    this._tone({ freq: 1560, endFreq: 2150, type: 'sine', duration: 0.14, gain: 0.09 });
    this._tone({ freq: 1046.5, type: 'triangle', duration: 0.12, gain: 0.06, delay: 0.03 });
  }

  playTeslaZap() {
    const nowMs = performance.now();
    if (nowMs - this._lastTeslaAt < 110) return;
    this._lastTeslaAt = nowMs;
    this._tone({ freq: 860, endFreq: 240, type: 'sawtooth', duration: 0.075, gain: 0.075 });
    this._tone({ freq: 1420, endFreq: 680, type: 'square', duration: 0.05, gain: 0.04, delay: 0.015 });
  }

  playSolarLock() {
    const nowMs = performance.now();
    if (nowMs - this._lastSolarAt < 260) return;
    this._lastSolarAt = nowMs;
    this._tone({ freq: 240, endFreq: 290, type: 'sine', duration: 0.14, gain: 0.04 });
  }

  playRailShot() {
    const nowMs = performance.now();
    if (nowMs - this._lastRailAt < 120) return;
    this._lastRailAt = nowMs;
    this._tone({ freq: 1680, endFreq: 210, type: 'sawtooth', duration: 0.16, gain: 0.12 });
    this._tone({ freq: 2400, endFreq: 520, type: 'triangle', duration: 0.11, gain: 0.07, delay: 0.01 });
  }

  playNovaBlast() {
    const nowMs = performance.now();
    if (nowMs - this._lastNovaAt < 130) return;
    this._lastNovaAt = nowMs;
    this._tone({ freq: 195, endFreq: 55, type: 'sawtooth', duration: 0.22, gain: 0.14 });
    this._tone({ freq: 440, endFreq: 140, type: 'triangle', duration: 0.14, gain: 0.08, delay: 0.015 });
  }

  playVortexPulse() {
    const nowMs = performance.now();
    if (nowMs - this._lastVortexAt < 160) return;
    this._lastVortexAt = nowMs;
    this._tone({ freq: 290, endFreq: 130, type: 'sine', duration: 0.24, gain: 0.12 });
    this._tone({ freq: 435, endFreq: 220, type: 'triangle', duration: 0.18, gain: 0.07, delay: 0.02 });
  }

  playMineBlast() {
    const nowMs = performance.now();
    if (nowMs - this._lastMineAt < 120) return;
    this._lastMineAt = nowMs;
    this._tone({ freq: 145, endFreq: 38, type: 'sawtooth', duration: 0.26, gain: 0.18 });
    this._tone({ freq: 520, endFreq: 150, type: 'triangle', duration: 0.14, gain: 0.1, delay: 0.015 });
    this.triggerHaptic('click', 120);
  }

  playHarvesterTick() {
    const nowMs = performance.now();
    if (nowMs - this._lastHarvesterAt < 350) return;
    this._lastHarvesterAt = nowMs;
    this._tone({ freq: 784, endFreq: 1175, type: 'sine', duration: 0.11, gain: 0.065 });
  }

  playSuperWave() {
    this._tone({ freq: 220, endFreq: 440, type: 'sawtooth', duration: 0.28, gain: 0.16 });
    this._tone({ freq: 330, endFreq: 660, type: 'triangle', duration: 0.34, gain: 0.14, delay: 0.1 });
    this._tone({ freq: 523.25, endFreq: 880, type: 'sine', duration: 0.4, gain: 0.14, delay: 0.2 });
    this.triggerHaptic('warning');
  }

  playKill(isBoss = false) {
    const nowMs = performance.now();
    if (!isBoss && nowMs - this._lastKillAt < 75) return;
    this._lastKillAt = nowMs;

    if (isBoss) {
      this._tone({ freq: 140, endFreq: 42, type: 'sawtooth', duration: 0.45, gain: 0.24 });
      this._tone({ freq: 523.25, type: 'sine', duration: 0.35, gain: 0.12, delay: 0.05 });
      this._tone({ freq: 783.99, type: 'sine', duration: 0.4, gain: 0.12, delay: 0.12 });
    } else {
      const f = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      this._tone({ freq: f, endFreq: f * 1.15, type: 'sine', duration: 0.14, gain: 0.085 });
    }
  }

  playResonatorPulse() {
    this._tone({ freq: 155, endFreq: 48, type: 'sine', duration: 0.32, gain: 0.26 });
    this._tone({ freq: 310, endFreq: 96, type: 'triangle', duration: 0.24, gain: 0.12 });
    this.triggerHaptic('click', 140);
  }

  playOverdrive() {
    this._tone({ freq: 220, endFreq: 880, type: 'sawtooth', duration: 0.32, gain: 0.17 });
    this._tone({ freq: 523.25, type: 'sine', duration: 0.42, gain: 0.15, delay: 0.04 });
    this._tone({ freq: 783.99, type: 'sine', duration: 0.48, gain: 0.15, delay: 0.1 });
    this._tone({ freq: 1046.5, type: 'sine', duration: 0.55, gain: 0.15, delay: 0.16 });
    this.triggerHaptic('heavy_click');
  }

  playPerk() {
    this._tone({ freq: 659.25, type: 'sine', duration: 0.18, gain: 0.13 });
    this._tone({ freq: 880.0, type: 'sine', duration: 0.22, gain: 0.14, delay: 0.07 });
    this._tone({ freq: 1318.51, type: 'sine', duration: 0.32, gain: 0.15, delay: 0.14 });
    this.triggerHaptic('success');
  }

  playCoreHit() {
    this._tone({ freq: 110, endFreq: 38, type: 'sawtooth', duration: 0.28, gain: 0.26 });
    this._tone({ freq: 185, endFreq: 70, type: 'square', duration: 0.16, gain: 0.12 });
  }

  playWaveStart() {
    this._tone({ freq: 392.0, type: 'triangle', duration: 0.12, gain: 0.13 });
    this._tone({ freq: 587.33, type: 'sine', duration: 0.2, gain: 0.14, delay: 0.07 });
    this.triggerHaptic('click');
  }

  playError() {
    this._tone({ freq: 180, endFreq: 130, type: 'sawtooth', duration: 0.09, gain: 0.1 });
    this.triggerHaptic('error');
  }

  playEmpHit() {
    this._tone({ freq: 520, endFreq: 90, type: 'sawtooth', duration: 0.18, gain: 0.11 });
    this._tone({ freq: 1200, endFreq: 240, type: 'square', duration: 0.1, gain: 0.05 });
    this.triggerHaptic('warning', 180);
  }

  playTowerDestroyed() {
    this._tone({ freq: 135, endFreq: 34, type: 'sawtooth', duration: 0.34, gain: 0.24 });
    this._tone({ freq: 240, endFreq: 55, type: 'triangle', duration: 0.25, gain: 0.14, delay: 0.04 });
    this.triggerHaptic('heavy_click', 150);
  }

  playRepair() {
    this._tone({ freq: 440, type: 'triangle', duration: 0.09, gain: 0.12 });
    this._tone({ freq: 659.25, type: 'sine', duration: 0.14, gain: 0.13, delay: 0.05 });
    this.triggerHaptic('success');
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone({ freq: f, type: 'sine', duration: 0.36, gain: 0.15, delay: idx * 0.09 });
    });
    this.triggerHaptic('success');
  }
}
