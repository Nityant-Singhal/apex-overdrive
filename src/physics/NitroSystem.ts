/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState, NitroTier } from '../types/CarTypes';
import { clamp } from '../core/MathUtils';

export interface NitroTierSpec {
  drainPerSec: number;
  accelMult: number;
  speedBonusMps: number;
  steerDragFactor: number;
}

export const NITRO_SPECS: Record<NitroTier, NitroTierSpec> = {
  NONE: { drainPerSec: 0, accelMult: 1.0, speedBonusMps: 0, steerDragFactor: 1.0 },
  YELLOW: { drainPerSec: 9.5, accelMult: 1.22, speedBonusMps: 3.9, steerDragFactor: 0.65 },
  BLUE: { drainPerSec: 13.5, accelMult: 1.45, speedBonusMps: 6.7, steerDragFactor: 0.30 },
  ORANGE: { drainPerSec: 21.0, accelMult: 1.65, speedBonusMps: 7.2, steerDragFactor: 0.85 },
  SHOCKWAVE: { drainPerSec: 32.0, accelMult: 2.35, speedBonusMps: 10.6, steerDragFactor: 0.30 },
};

export interface NitroStepResult {
  prevTier: NitroTier;
  nextTier: NitroTier;
  triggeredPerfect: boolean;
  triggeredShockwave: boolean;
  canceled: boolean;
}

export function addNitro(car: CarRuntimeState, amount: number): void {
  car.nitro = clamp(car.nitro + amount, 0, 100);
}

export function setTier(car: CarRuntimeState, next: NitroTier): void {
  if (car.nitroTier !== next) {
    car.nitroTier = next;
    car.nitroActiveTime = 0;
  }
}

export function cancelNitro(car: CarRuntimeState): boolean {
  if (car.nitroTier !== 'NONE') {
    car.nitroTier = 'NONE';
    car.nitroActiveTime = 0;
    car.perfectWindowActive = false;
    return true;
  }
  return false;
}

/**
 * Exact 4-tier Nitro & Shockwave FSM from Master Spec Chapter 5.1.
 */
export function processNitroInput(
  car: CarRuntimeState,
  nitroPressed: boolean,
  nitroDoubleTapped: boolean,
  brakeShortTap: boolean
): NitroStepResult {
  const prevTier = car.nitroTier;
  let triggeredPerfect = false;
  let triggeredShockwave = false;
  let canceled = false;

  if (car.wreckTimer > 0) {
    return { prevTier, nextTier: prevTier, triggeredPerfect, triggeredShockwave, canceled };
  }

  // Nitro-Brake Cancel (only when grounded & already burning)
  if (brakeShortTap && car.isGrounded && car.nitroTier !== 'NONE') {
    canceled = cancelNitro(car);
    return { prevTier, nextTier: car.nitroTier, triggeredPerfect, triggeredShockwave, canceled };
  }

  if (nitroDoubleTapped) {
    if (car.nitro >= 99.5) {
      setTier(car, 'SHOCKWAVE');
      car.perfectWindowActive = false;
      car.shockwaveCount += 1;
      triggeredShockwave = true;
    } else if (car.nitro >= 8) {
      setTier(car, 'ORANGE');
      car.perfectWindowActive = false;
    }
    return { prevTier, nextTier: car.nitroTier, triggeredPerfect, triggeredShockwave, canceled };
  }

  if (nitroPressed) {
    if (car.nitroTier === 'NONE') {
      if (car.nitro >= 8) {
        const n0 = car.nitro;
        setTier(car, 'YELLOW');
        if (n0 >= 25) {
          car.perfectZoneEnd = n0 - 8;
          car.perfectZoneStart = Math.max(4, n0 - 22);
        } else {
          // Small tank still gives a tight fair window
          car.perfectZoneEnd = Math.max(6, n0 - 2);
          car.perfectZoneStart = Math.max(2, n0 - 10);
        }
      }
    } else if (car.nitroTier === 'YELLOW') {
      if (car.nitro >= car.perfectZoneStart && car.nitro <= car.perfectZoneEnd) {
        setTier(car, 'BLUE');
        car.perfectWindowActive = false;
        car.perfectNitroCount += 1;
        triggeredPerfect = true;
      } else {
        setTier(car, 'ORANGE');
        car.perfectWindowActive = false;
      }
    } else if (car.nitroTier === 'ORANGE' || car.nitroTier === 'BLUE') {
      // Pressing while already in Orange/Blue cleanly leaves or lets user re-manage bar
      // (keep active for snappy feel unless Shockwave ready via double tap)
    }
  }

  return { prevTier, nextTier: car.nitroTier, triggeredPerfect, triggeredShockwave, canceled };
}

export function stepNitroDrain(car: CarRuntimeState, nitroRating: number, dt: number): void {
  if (car.nitroTier === 'NONE') {
    car.perfectWindowActive = false;
    return;
  }

  const durationScale = 1.0 - (clamp(nitroRating, 0, 100) / 100) * 0.35;
  const spec = NITRO_SPECS[car.nitroTier];
  car.nitro -= spec.drainPerSec * durationScale * dt;
  car.nitroActiveTime += dt;

  car.perfectWindowActive =
    car.nitroTier === 'YELLOW' &&
    car.nitro >= car.perfectZoneStart &&
    car.nitro <= car.perfectZoneEnd;

  if (car.nitro <= 0) {
    car.nitro = 0;
    car.nitroTier = 'NONE';
    car.nitroActiveTime = 0;
    car.perfectWindowActive = false;
  }
}
