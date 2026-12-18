export class StealthAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'sine', gainPeak = 0.1, endFreq = null, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFootstep(sprinting, onRug, onMarble) {
    if (onRug) {
      this.playTone(105, 0.06, 'sine', sprinting ? 0.045 : 0.022, 62);
      return;
    }
    const base = onMarble ? 360 : 190;
    const vol = sprinting ? 0.075 : 0.036;
    this.playTone(base, 0.07, 'triangle', vol, base * 0.45);
  }

  playGuardStep(intensity = 0.5) {
    const vol = 0.02 + intensity * 0.055;
    this.playTone(118, 0.09, 'triangle', vol, 56);
    this.playTone(840, 0.045, 'sine', vol * 0.25, 620, 0.01);
  }

  playChimeThrow() {
    this.playTone(460, 0.09, 'sine', 0.04, 720);
  }

  playChimeClink() {
    this.playTone(1320, 0.48, 'sine', 0.11, 1300);
    this.playTone(1985, 0.36, 'triangle', 0.06, 1960, 0.015);
    this.playTone(2640, 0.28, 'sine', 0.045, 2610, 0.03);
  }

  playSuspicionPulse() {
    this.playTone(210, 0.16, 'sawtooth', 0.06, 265);
    this.playTone(280, 0.18, 'triangle', 0.06, 330, 0.1);
  }

  playAlertSting() {
    this.playTone(440, 0.28, 'sawtooth', 0.095, 290);
    this.playTone(587, 0.32, 'square', 0.065, 390, 0.04);
  }

  playLanternToggle(lit) {
    if (lit) {
      this.playTone(320, 0.12, 'triangle', 0.065, 560);
    } else {
      this.playTone(280, 0.16, 'sine', 0.065, 95);
    }
  }

  playRelicChime() {
    this.playTone(523.25, 0.24, 'triangle', 0.08);
    this.playTone(659.25, 0.28, 'triangle', 0.08, null, 0.07);
    this.playTone(783.99, 0.38, 'sine', 0.09, null, 0.14);
  }

  playExitChime() {
    this.playTone(392.0, 0.3, 'sine', 0.08);
    this.playTone(587.33, 0.36, 'triangle', 0.08, null, 0.08);
    this.playTone(783.99, 0.5, 'sine', 0.09, null, 0.16);
  }

  playVictoryFanfare() {
    this.playTone(440, 0.26, 'triangle', 0.08);
    this.playTone(554.37, 0.3, 'triangle', 0.08, null, 0.09);
    this.playTone(659.25, 0.34, 'sine', 0.09, null, 0.18);
    this.playTone(880, 0.6, 'sine', 0.1, null, 0.27);
  }
}
