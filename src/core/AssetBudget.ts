/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

export type ActiveQuality = 'HIGH' | 'MEDIUM' | 'LOW';

export class AssetBudget {
  private samples: number[] = [];
  private maxSamples = 90;
  private lowFpsSeconds = 0;
  private activeQuality: ActiveQuality = 'HIGH';
  private userMode: 'AUTO' | 'HIGH' | 'MEDIUM' | 'LOW' = 'AUTO';

  onQualityChange?: (q: ActiveQuality) => void;

  setMode(mode: 'AUTO' | 'HIGH' | 'MEDIUM' | 'LOW', isMobile: boolean): ActiveQuality {
    this.userMode = mode;
    this.lowFpsSeconds = 0;
    if (mode === 'AUTO') {
      this.activeQuality = isMobile ? 'MEDIUM' : 'HIGH';
    } else {
      this.activeQuality = mode;
    }
    this.onQualityChange?.(this.activeQuality);
    return this.activeQuality;
  }

  get quality(): ActiveQuality {
    return this.activeQuality;
  }

  get fps(): number {
    if (this.samples.length === 0) return 60;
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    return avg > 0.0001 ? Math.round(1 / avg) : 60;
  }

  get pixelRatio(): number {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    if (this.activeQuality === 'HIGH') return Math.min(dpr, 1.5);
    if (this.activeQuality === 'MEDIUM') return Math.min(dpr, 1.15);
    return 0.85;
  }

  get particleDensity(): number {
    if (this.activeQuality === 'HIGH') return 1.0;
    if (this.activeQuality === 'MEDIUM') return 0.65;
    return 0.35;
  }

  recordFrame(dt: number): void {
    if (dt <= 0 || dt > 0.25) return;
    this.samples.push(dt);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
    if (this.userMode !== 'AUTO' || this.samples.length < 45) return;

    if (this.fps < 42) {
      this.lowFpsSeconds += dt;
      if (this.lowFpsSeconds >= 3.0 && this.activeQuality !== 'LOW') {
        this.activeQuality = this.activeQuality === 'HIGH' ? 'MEDIUM' : 'LOW';
        this.lowFpsSeconds = 0;
        this.onQualityChange?.(this.activeQuality);
      }
    } else {
      this.lowFpsSeconds = Math.max(0, this.lowFpsSeconds - dt * 0.5);
    }
  }
}
