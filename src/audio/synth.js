// Pentatonic frequencies in Hz (C5, D5, E5, G5, A5, C6, D6, E6)
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SynthAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._lastChimeAt = 0;
    this._lastKillAt = 0;
  }

  _ensureContext() {
    if (this.muted) return false;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.28;
        this.master.connect(this.ctx.destination);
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

  triggerHaptic(style = 'tick') {
    try {
      const capLauncher = window.Capacitor?.Plugins?.DFWSLauncher;
      if (capLauncher && typeof capLauncher.haptic === 'function') {
        capLauncher.haptic({ style }).catch(() => {});
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const ms = style === 'heavy_click' || style === 'warning' ? 28 : style === 'click' ? 14 : 8;
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore haptics errors on unsupported devices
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
    this.triggerHaptic('click');
  }

  playSell() {
    this._tone({ freq: 640, endFreq: 320, type: 'triangle', duration: 0.11, gain: 0.13 });
    this.triggerHaptic('tick');
  }

  playPrismChime() {
    const nowMs = performance.now();
    if (nowMs - this._lastChimeAt < 110) return;
    this._lastChimeAt = nowMs;

    const baseIdx = Math.floor(Math.random() * 4);
    this._tone({ freq: PENTATONIC[baseIdx], type: 'sine', duration: 0.24, gain: 0.09 });
    this._tone({ freq: PENTATONIC[baseIdx + 2], type: 'sine', duration: 0.28, gain: 0.075, delay: 0.03 });
  }

  playKill(isBoss = false) {
    const nowMs = performance.now();
    if (!isBoss && nowMs - this._lastKillAt < 75) return;
    this._lastKillAt = nowMs;

    if (isBoss) {
      this._tone({ freq: 140, endFreq: 42, type: 'sawtooth', duration: 0.45, gain: 0.26 });
      this._tone({ freq: 523.25, type: 'sine', duration: 0.35, gain: 0.12, delay: 0.05 });
      this._tone({ freq: 783.99, type: 'sine', duration: 0.4, gain: 0.12, delay: 0.12 });
    } else {
      const f = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      this._tone({ freq: f, endFreq: f * 1.15, type: 'sine', duration: 0.14, gain: 0.085 });
    }
  }

  playResonatorPulse() {
    this._tone({ freq: 155, endFreq: 48, type: 'sine', duration: 0.32, gain: 0.28 });
    this._tone({ freq: 310, endFreq: 96, type: 'triangle', duration: 0.24, gain: 0.12 });
  }

  playOverdrive() {
    this._tone({ freq: 220, endFreq: 880, type: 'sawtooth', duration: 0.32, gain: 0.18 });
    this._tone({ freq: 523.25, type: 'sine', duration: 0.42, gain: 0.16, delay: 0.04 });
    this._tone({ freq: 783.99, type: 'sine', duration: 0.48, gain: 0.16, delay: 0.1 });
    this._tone({ freq: 1046.5, type: 'sine', duration: 0.55, gain: 0.16, delay: 0.16 });
    this.triggerHaptic('heavy_click');
  }

  playPerk() {
    this._tone({ freq: 659.25, type: 'sine', duration: 0.18, gain: 0.13 });
    this._tone({ freq: 880.0, type: 'sine', duration: 0.22, gain: 0.14, delay: 0.07 });
    this._tone({ freq: 1318.51, type: 'sine', duration: 0.32, gain: 0.15, delay: 0.14 });
  }

  playCoreHit() {
    this._tone({ freq: 110, endFreq: 38, type: 'sawtooth', duration: 0.28, gain: 0.28 });
    this._tone({ freq: 185, endFreq: 70, type: 'square', duration: 0.16, gain: 0.12 });
  }

  playWaveStart() {
    this._tone({ freq: 392.0, type: 'triangle', duration: 0.12, gain: 0.13 });
    this._tone({ freq: 587.33, type: 'sine', duration: 0.2, gain: 0.14, delay: 0.07 });
    this.triggerHaptic('click');
  }

  playError() {
    this._tone({ freq: 180, endFreq: 130, type: 'sawtooth', duration: 0.09, gain: 0.1 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone({ freq: f, type: 'sine', duration: 0.36, gain: 0.15, delay: idx * 0.09 });
    });
  }
}
