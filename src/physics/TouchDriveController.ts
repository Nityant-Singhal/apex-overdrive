/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState } from '../types/CarTypes';
import type { TouchDriveCluster, TouchDriveOption } from '../types/TrackTypes';
import { clamp } from '../core/MathUtils';

export class TouchDriveController {
  private activeCluster: TouchDriveCluster | null = null;
  private selectedOptionIdx = 0;

  reset(): void {
    this.activeCluster = null;
    this.selectedOptionIdx = 0;
  }

  getActiveOptions(): { options: TouchDriveOption[]; selectedIndex: number } {
    if (!this.activeCluster) return { options: [], selectedIndex: 0 };
    return { options: this.activeCluster.options, selectedIndex: this.selectedOptionIdx };
  }

  computeSteer(
    car: CarRuntimeState,
    clusters: TouchDriveCluster[],
    trackLength: number,
    routeSwipe: -1 | 0 | 1,
    curvatureAhead: number
  ): number {
    // Find nearest upcoming cluster within 165m
    let bestCluster: TouchDriveCluster | null = null;
    let bestDelta = Infinity;
    for (const c of clusters) {
      let d = c.triggerDist - car.splineDist;
      if (d < -trackLength * 0.5) d += trackLength;
      if (d > trackLength * 0.5) d -= trackLength;
      if (d >= -35 && d <= 165 && Math.abs(d) < bestDelta) {
        bestDelta = Math.abs(d);
        bestCluster = c;
      }
    }

    if (bestCluster !== this.activeCluster) {
      this.activeCluster = bestCluster;
      this.selectedOptionIdx = bestCluster ? Math.floor(bestCluster.options.length / 2) : 0;
    }

    if (this.activeCluster && routeSwipe !== 0) {
      this.selectedOptionIdx = clamp(
        this.selectedOptionIdx + routeSwipe,
        0,
        this.activeCluster.options.length - 1
      );
    }

    const targetLat = this.activeCluster
      ? this.activeCluster.options[this.selectedOptionIdx].targetLateral
      : 0;

    // PD lateral tracking controller (capped at 0.85 so manual masters can slightly beat TouchDrive!)
    const kp = 0.22;
    const kd = 0.045;
    const error = targetLat - car.lateralOffset;
    const curveComp = -curvatureAhead * 0.28;
    return clamp(kp * error - kd * car.lateralVel + curveComp, -0.85, 0.85);
  }
}
