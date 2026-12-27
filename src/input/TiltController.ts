/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import { clamp } from '../core/MathUtils';

export class TiltController {
  private active = false;
  private steerVal = 0;
  private maxDeg = 28;
  private deadzoneDeg = 3.5;

  private onOrientation = (e: DeviceOrientationEvent) => {
    if (!this.active || e.beta === null) return;
    const angle = (screen.orientation?.angle ?? 0);
    const raw = angle === 270 || angle === -90 ? -e.beta : e.beta;
    const abs = Math.abs(raw);
    if (abs < this.deadzoneDeg) {
      this.steerVal = 0;
      return;
    }
    const norm = clamp((abs - this.deadzoneDeg) / (this.maxDeg - this.deadzoneDeg), 0, 1);
    this.steerVal = Math.sign(raw) * Math.pow(norm, 1.35);
  };

  async enable(maxDeg = 28): Promise<boolean> {
    this.maxDeg = maxDeg;
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (typeof DOE?.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res !== 'granted') return false;
      } catch {
        return false;
      }
    }
    this.active = true;
    window.addEventListener('deviceorientation', this.onOrientation);
    return true;
  }

  disable(): void {
    this.active = false;
    this.steerVal = 0;
    window.removeEventListener('deviceorientation', this.onOrientation);
  }

  getSteer(): number {
    return this.steerVal;
  }
}
