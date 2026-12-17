/**
 * Synthesizes subtle electric golf-cart motor hum, friendly horn chime,
 * and postcard shutter audio using Web Audio API (no external audio files needed).
 */
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.motorOsc = null;
    this.motorGain = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.motorOsc = this.ctx.createOscillator();
    this.motorOsc.type = 'triangle';
    this.motorOsc.frequency.value = 65;

    this.motorGain = this.ctx.createGain();
    this.motorGain.gain.value = 0;

    this.motorOsc.connect(this.motorGain);
    this.motorGain.connect(this.ctx.destination);
    this.motorOsc.start();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.motorGain && this.ctx) {
      this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  updateMotor(speedAbs) {
    if (!this.ctx || !this.motorGain || this.muted) return;
    const now = this.ctx.currentTime;
    const norm = Math.min(1, speedAbs / 12);
    this.motorOsc.frequency.setTargetAtTime(62 + norm * 145, now, 0.08);
    this.motorGain.gain.setTargetAtTime(norm > 0.02 ? 0.015 + norm * 0.032 : 0, now, 0.08);
  }

  playHorn() {
    this.init();
    this.resume();
    if (!this.ctx || this.muted) return;

    const now = this.ctx.currentTime;
    for (const freq of [440, 554.37]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  }

  playShutter() {
    this.init();
    this.resume();
    if (!this.ctx || this.muted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}
