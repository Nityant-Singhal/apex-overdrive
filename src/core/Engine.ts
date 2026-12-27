/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import { TimeScale } from './TimeScale';

export const FIXED_DT = 1 / 60;

export class Engine {
  private rafId: number | null = null;
  private lastMs = 0;
  private accumulator = 0;
  private running = false;
  readonly timeScale = new TimeScale();

  constructor(
    private readonly onFixedUpdate: (dt: number, elapsedSec: number) => void,
    private readonly onRender: (alpha: number, rawDt: number) => void
  ) {}

  private elapsedSec = 0;

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastMs = performance.now();
    this.tick(this.lastMs);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private tick = (nowMs: number): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.tick);

    const rawDt = Math.min(0.05, Math.max(0, (nowMs - this.lastMs) / 1000));
    this.lastMs = nowMs;

    const scaledDt = this.timeScale.update(rawDt);
    this.accumulator += scaledDt;

    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < 4) {
      this.elapsedSec += FIXED_DT;
      this.onFixedUpdate(FIXED_DT, this.elapsedSec);
      this.accumulator -= FIXED_DT;
      steps += 1;
    }
    if (steps === 4) {
      this.accumulator = 0;
    }

    this.onRender(this.accumulator / FIXED_DT, rawDt);
  };
}
