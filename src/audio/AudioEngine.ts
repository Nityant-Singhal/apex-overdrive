/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { NitroTier } from '../types/CarTypes';
import { EngineSynth } from './EngineSynth';
import { MusicSequencer, type MusicStem } from './MusicSequencer';
import { SfxSynth } from './SfxSynth';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engine: EngineSynth | null = null;
  sfx: SfxSynth | null = null;
  music: MusicSequencer | null = null;
  sfxVol = 0.85;
  musicVol = 0.35;
  musicEnabled = true;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);
      this.engine = new EngineSynth(this.ctx, this.masterGain);
      this.sfx = new SfxSynth(this.ctx, this.masterGain);
      this.music = new MusicSequencer(this.ctx, this.masterGain);
      this.music.setConfig(this.musicEnabled, this.musicVol);
      this.music.start();
    } catch {
      // Safe no-op in headless/restricted contexts
    }
  }

  configure(sfxVol: number, musicVol: number, musicEnabled: boolean): void {
    this.sfxVol = sfxVol;
    this.musicVol = musicVol;
    this.musicEnabled = musicEnabled;
    this.music?.setConfig(musicEnabled, musicVol);
  }

  setStem(stem: MusicStem): void {
    this.music?.setStem(stem);
  }

  updateRace(active: boolean, speedKmh: number, topKmh: number, basePitch: number, drifting: boolean, slipAngle: number, nitroTier: NitroTier): void {
    if (!this.engine || !this.sfx) return;
    const res = this.engine.update(active, speedKmh, topKmh, basePitch, nitroTier !== 'NONE', this.sfxVol);
    if (res.upshifted && active) this.sfx.playBackfire(this.sfxVol);
    this.sfx.updateContinuous(active && drifting, slipAngle, speedKmh / 3.6, active ? nitroTier : 'NONE', this.sfxVol);
  }

  dispose(): void {
    this.music?.stop();
    try { void this.ctx?.close(); } catch { /* ignore */ }
    this.ctx = null;
  }
}
