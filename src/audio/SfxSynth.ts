/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { NitroTier } from '../types/CarTypes';

export class SfxSynth {
  private screechGain: GainNode;
  private screechFilter: BiquadFilterNode;
  private nitroGain: GainNode;

  constructor(private readonly ctx: AudioContext, private readonly dest: AudioNode) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

    const src1 = ctx.createBufferSource();
    src1.buffer = buf;
    src1.loop = true;
    this.screechFilter = ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1150;
    this.screechFilter.Q.value = 6.0;
    this.screechGain = ctx.createGain();
    this.screechGain.gain.value = 0;
    src1.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(dest);
    src1.start();

    const src2 = ctx.createBufferSource();
    src2.buffer = buf;
    src2.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 720;
    this.nitroGain = ctx.createGain();
    this.nitroGain.gain.value = 0;
    src2.connect(nf);
    nf.connect(this.nitroGain);
    this.nitroGain.connect(dest);
    src2.start();
  }

  updateContinuous(drifting: boolean, slipAngle: number, speedMps: number, nitroTier: NitroTier, vol: number): void {
    const now = this.ctx.currentTime;
    const sc = drifting ? Math.min(1, Math.abs(slipAngle) / 0.55) * 0.1 * vol : 0;
    this.screechGain.gain.setTargetAtTime(sc, now, 0.04);
    this.screechFilter.frequency.setTargetAtTime(1020 + Math.min(360, speedMps * 4), now, 0.06);

    const ng =
      nitroTier === 'SHOCKWAVE' ? 0.24 * vol
      : nitroTier === 'ORANGE' ? 0.16 * vol
      : nitroTier === 'BLUE' ? 0.12 * vol
      : nitroTier === 'YELLOW' ? 0.09 * vol
      : 0;
    this.nitroGain.gain.setTargetAtTime(ng, now, 0.05);
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, gainVal: number): void {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.dest);
    osc.start(now);
    osc.stop(now + dur);
  }

  playBackfire(vol: number): void { this.tone(180, 55, 0.09, 'sawtooth', 0.08 * vol); }
  playPerfectNitro(vol: number): void {
    this.tone(523.25, 783.99, 0.22, 'sine', 0.2 * vol);
    this.tone(783.99, 1046.5, 0.26, 'triangle', 0.15 * vol);
  }
  playShockwave(vol: number): void {
    this.tone(110, 28, 0.45, 'sawtooth', 0.34 * vol);
    this.tone(320, 880, 0.28, 'triangle', 0.18 * vol);
  }
  playKnockdown(vol: number): void {
    this.tone(95, 25, 0.38, 'square', 0.32 * vol);
    this.tone(680, 180, 0.24, 'sawtooth', 0.2 * vol);
  }
  playBottle(isBlue: boolean, vol: number): void {
    this.tone(isBlue ? 660 : 520, isBlue ? 990 : 780, 0.18, 'sine', 0.18 * vol);
  }
  playStunt(vol: number): void { this.tone(440, 880, 0.16, 'triangle', 0.16 * vol); }
  playNearMiss(vol: number): void { this.tone(760, 240, 0.18, 'sine', 0.14 * vol); }
  playCountdown(go: boolean, vol: number): void {
    if (go) {
      this.tone(880, 1320, 0.32, 'sawtooth', 0.2 * vol);
    } else {
      this.tone(440, 420, 0.12, 'triangle', 0.16 * vol);
    }
  }
  playUiClick(vol: number): void { this.tone(620, 940, 0.05, 'triangle', 0.1 * vol); }
}
