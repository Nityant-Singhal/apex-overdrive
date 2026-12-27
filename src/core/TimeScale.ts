/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

export class TimeScale {
  private currentScale = 1;
  private holdTimer = 0;

  get scale(): number {
    return this.currentScale;
  }

  triggerHitstop(durationSec = 0.085, scale = 0.25): void {
    this.currentScale = Math.min(this.currentScale, scale);
    this.holdTimer = Math.max(this.holdTimer, durationSec);
  }

  update(rawDt: number): number {
    if (this.holdTimer > 0) {
      this.holdTimer -= rawDt;
      if (this.holdTimer <= 0) {
        this.currentScale = 1;
      }
    } else if (this.currentScale < 1) {
      this.currentScale = Math.min(1, this.currentScale + rawDt * 4.5);
    }
    return rawDt * this.currentScale;
  }

  reset(): void {
    this.currentScale = 1;
    this.holdTimer = 0;
  }
}
