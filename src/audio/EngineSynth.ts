/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

export class EngineSynth {
  private osc1: OscillatorNode;
  private osc2: OscillatorNode;
  private turbo: OscillatorNode;
  private gain: GainNode;
  private turboGain: GainNode;
  private filter: BiquadFilterNode;
  private currentGear = 1;
  private rpm = 0.2;

  constructor(private readonly ctx: AudioContext, dest: AudioNode) {
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 380;

    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 1.8);
    }
    shaper.curve = curve;

    this.gain = ctx.createGain();
    this.gain.gain.value = 0;

    this.turboGain = ctx.createGain();
    this.turboGain.gain.value = 0;

    this.osc1 = ctx.createOscillator();
    this.osc1.type = 'sawtooth';
    this.osc2 = ctx.createOscillator();
    this.osc2.type = 'triangle';
    this.turbo = ctx.createOscillator();
    this.turbo.type = 'sine';

    this.osc1.connect(this.gain);
    this.osc2.connect(this.gain);
    this.turbo.connect(this.turboGain);
    this.gain.connect(shaper);
    this.turboGain.connect(shaper);
    shaper.connect(this.filter);
    this.filter.connect(dest);

    this.osc1.start();
    this.osc2.start();
    this.turbo.start();
  }

  update(active: boolean, speedKmh: number, topSpeedKmh: number, basePitch: number, nitroActive: boolean, vol: number): { upshifted: boolean; gear: number } {
    const now = this.ctx.currentTime;
    if (!active) {
      this.gain.gain.setTargetAtTime(0, now, 0.06);
      this.turboGain.gain.setTargetAtTime(0, now, 0.06);
      return { upshifted: false, gear: 1 };
    }

    const ratio = Math.min(1.25, speedKmh / Math.max(120, topSpeedKmh));
    const gears = [0.18, 0.34, 0.5, 0.67, 0.84, 1.0];
    let gear = 1;
    for (let i = 0; i < gears.length; i++) {
      if (ratio > gears[i]) gear = Math.min(6, i + 2);
    }
    const upshifted = gear > this.currentGear;
    this.currentGear = gear;

    const gMin = gear === 1 ? 0 : gears[gear - 2];
    const gMax = gears[gear - 1];
    const targetRpm = Math.max(0.22, Math.min(1.08, (ratio - gMin) / Math.max(0.1, gMax - gMin)));
    this.rpm += (targetRpm - this.rpm) * (upshifted ? 0.5 : 0.16);

    const freq = basePitch * (0.75 + this.rpm * 2.15 + (nitroActive ? 0.22 : 0));
    this.osc1.frequency.setTargetAtTime(freq, now, 0.03);
    this.osc2.frequency.setTargetAtTime(freq * 0.5, now, 0.03);
    this.turbo.frequency.setTargetAtTime(650 + this.rpm * 1950, now, 0.04);

    this.filter.frequency.setTargetAtTime(280 + this.rpm * 2700 + (nitroActive ? 500 : 0), now, 0.05);
    this.gain.gain.setTargetAtTime(vol * 0.14 * (0.45 + this.rpm * 0.55), now, 0.05);
    this.turboGain.gain.setTargetAtTime(nitroActive ? vol * 0.065 : vol * 0.015, now, 0.06);

    return { upshifted, gear };
  }
}
