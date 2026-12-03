// audio.js — small WebAudio sounds made in code, no audio files.
// A sawtooth engine hum tracks the car's speed, short blips mark the
// countdown and checkpoints, and a rising arpeggio celebrates the finish.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.engineOscillator = null;
    this.engineGain = null;
    this.muted = false;
  }

  ensureStarted() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.engineOscillator = this.context.createOscillator();
    this.engineOscillator.type = 'sawtooth';
    this.engineOscillator.frequency.value = 55;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.engineGain = this.context.createGain();
    this.engineGain.gain.value = 0;
    this.engineOscillator.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.context.destination);
    this.engineOscillator.start();
  }

  setEngine(speedRatio, racing) {
    if (!this.context || !this.engineOscillator || !this.engineGain) return;
    const now = this.context.currentTime;
    const targetFreq = 55 + speedRatio * 165;
    this.engineOscillator.frequency.setTargetAtTime(targetFreq, now, 0.08);
    const targetGain = this.muted || !racing ? 0 : 0.028 + speedRatio * 0.03;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.12);
  }

  blip(frequency, duration = 0.12, type = 'square', volume = 0.06, when = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(this.context.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  countdownBeep(final) {
    this.blip(final ? 880 : 440, final ? 0.3 : 0.12, 'square', 0.07);
  }

  checkpointChime() {
    this.blip(660, 0.1, 'triangle', 0.07);
    this.blip(990, 0.14, 'triangle', 0.07, 0.09);
  }

  lapFanfare() {
    this.blip(523, 0.12, 'triangle', 0.08);
    this.blip(659, 0.12, 'triangle', 0.08, 0.11);
    this.blip(784, 0.2, 'triangle', 0.08, 0.22);
  }

  finishFanfare() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((note, i) => this.blip(note, 0.22, 'triangle', 0.09, i * 0.13));
  }

  scrapeNoise() {
    this.blip(140, 0.08, 'sawtooth', 0.05);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
