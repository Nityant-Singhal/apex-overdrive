/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState } from '../types/CarTypes';
import { smoothDamp } from '../core/MathUtils';

export class VisualSuspension {
  pitchOffset = 0;
  rollOffset = 0;
  heaveOffset = 0;
  private prevSpeed = 0;
  private prevGrounded = true;

  update(car: CarRuntimeState, dt: number): { pitch: number; roll: number; heave: number } {
    const accel = (car.speedMps - this.prevSpeed) / Math.max(0.001, dt);
    this.prevSpeed = car.speedMps;

    // Squat under hard accel/nitro, dive under braking
    const targetPitch = Math.max(-0.06, Math.min(0.055, -accel * 0.0022));
    // Lean outward during drifts
    const targetRoll = car.isDrifting ? car.slipAngle * 0.14 : 0;

    // Slam down bounce upon landing from ramps!
    if (!this.prevGrounded && car.isGrounded) {
      this.heaveOffset = -0.22;
    }
    this.prevGrounded = car.isGrounded;

    this.pitchOffset = smoothDamp(this.pitchOffset, targetPitch, 10, dt);
    this.rollOffset = smoothDamp(this.rollOffset, targetRoll, 9, dt);
    this.heaveOffset = smoothDamp(this.heaveOffset, 0, 12, dt);

    return {
      pitch: this.pitchOffset,
      roll: this.rollOffset,
      heave: this.heaveOffset,
    };
  }
}
