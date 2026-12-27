/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

export type MusicStem = 'GARAGE' | 'RACE' | 'OVERDRIVE';

/**
 * Zero-byte procedural 132 BPM adaptive synthwave step sequencer (Chapter 11.3).
 */
export class MusicSequencer {
  private timer: number | null = null;
  private step = 0;
  private stem: MusicStem = 'GARAGE';
  private volume = 0.25;
  private enabled = true;
  private bassNotes = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49];
  private arpNotes = [220, 261.6, 329.6, 440, 329.6, 261.6, 392, 329.6];

  constructor(private readonly ctx: AudioContext, private readonly dest: AudioNode) {}

  setStem(stem: MusicStem): void { this.stem = stem; }
  setConfig(enabled: boolean, vol: number): void {
    this.enabled = enabled;
    this.volume = vol;
  }

  start(): void {
    if (this.timer !== null) return;
    const stepMs = (60 / 132 / 2) * 1000; // 8th notes at 132 BPM
    this.timer = window.setInterval(() => this.tick(), stepMs);
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (!this.enabled || this.volume <= 0.01 || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const v = this.volume * 0.22;
    const s = this.step++;

    // Driving bassline
    const bOsc = this.ctx.createOscillator();
    const bFilter = this.ctx.createBiquadFilter();
    const bGain = this.ctx.createGain();
    bOsc.type = 'sawtooth';
    bOsc.frequency.value = this.bassNotes[s % this.bassNotes.length];
    bFilter.type = 'lowpass';
    bFilter.frequency.value = this.stem === 'GARAGE' ? 240 : this.stem === 'OVERDRIVE' ? 1100 : 620;
    bGain.gain.setValueAtTime(v * 0.7, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    bOsc.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(this.dest);
    bOsc.start(now);
    bOsc.stop(now + 0.17);

    // Kick drum in RACE / OVERDRIVE
    if (this.stem !== 'GARAGE' && s % 2 === 0) {
      const kOsc = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(135, now);
      kOsc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      kGain.gain.setValueAtTime(v * 1.15, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      kOsc.connect(kGain);
      kGain.connect(this.dest);
      kOsc.start(now);
      kOsc.stop(now + 0.13);
    }

    // Arpeggiated lead synth in RACE / OVERDRIVE
    if (this.stem !== 'GARAGE') {
      const lOsc = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      lOsc.type = 'triangle';
      const mult = this.stem === 'OVERDRIVE' ? 2 : 1;
      lOsc.frequency.value = this.arpNotes[s % this.arpNotes.length] * mult;
      lGain.gain.setValueAtTime(v * 0.35, now);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      lOsc.connect(lGain);
      lGain.connect(this.dest);
      lOsc.start(now);
      lOsc.stop(now + 0.15);
    }
  }
}
