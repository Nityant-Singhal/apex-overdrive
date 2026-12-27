/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState } from '../types/CarTypes';
import type { RampDef } from '../types/TrackTypes';
import { degToRad, lerpAngle, TAU, wrapAngle } from '../core/MathUtils';
import { addNitro } from './NitroSystem';

export interface StuntEvents {
  launched?: 'FLAT' | 'BARREL';
  started360?: boolean;
  barrelRollCompleted?: number;
  flatSpinCompleted?: number;
  landed?: boolean;
  hardLanding?: boolean;
  wreckedOnLanding?: boolean;
}

export function triggerRampLaunch(car: CarRuntimeState, ramp: RampDef): 'FLAT' | 'BARREL' {
  const launchRad = degToRad(ramp.launchAngleDeg);
  const speed = Math.max(car.speedMps, 26);

  car.isGrounded = false;
  car.airTime = 0;
  car.activeRampId = ramp.id;
  car.rampCooldown = 0.95;
  car.pitch = launchRad;
  car.barrelRollAccum = 0;
  car.barrelRollCount = 0;
  car.flatSpinCount = 0;
  car.isFlatSpinning = false;

  if (ramp.type === 'BARREL_LEFT' || ramp.type === 'BARREL_RIGHT') {
    const dir = ramp.type === 'BARREL_LEFT' ? -1 : 1;
    const curveFactor = 0.85;
    car.vel.y = Math.min(15.5, Math.max(10.5, speed * Math.sin(launchRad) * 0.92));
    car.barrelRollRate = dir * (4.8 + 3.4 * curveFactor * (speed / 75.0));
    return 'BARREL';
  }

  car.vel.y = Math.min(13.8, Math.max(9.5, speed * Math.sin(launchRad) * 0.86));
  car.barrelRollRate = 0;
  return 'FLAT';
}

export function trigger360Spin(car: CarRuntimeState, direction: -1 | 1): boolean {
  if (car.wreckTimer > 0 || car.spin360Cooldown > 0 || car.speedMps < 14) return false;

  if (!car.isGrounded) {
    // Airborne Flat Spin off a flat launch ramp!
    car.isFlatSpinning = true;
    car.spin360Direction = direction;
    car.spin360Timer = 2.0; // Continues until landing assist aligns
    car.spin360Accum = 0;
    return true;
  }

  // Ground 360 Spin attack
  car.spin360Timer = 0.58;
  car.spin360Cooldown = 1.03; // 0.58 + 0.45s anti-spam cooldown
  car.spin360Direction = direction;
  car.spin360Accum = 0;
  car.totalSpin360s += 1;
  // Brief 12% speed dip unless nitro active
  if (car.nitroTier === 'NONE') {
    car.speedMps *= 0.88;
  }
  return true;
}

export function stepStuntsAndAir(
  car: CarRuntimeState,
  groundHeight: number,
  isTouchDrive: boolean,
  dt: number
): StuntEvents {
  const ev: StuntEvents = {};

  if (car.spin360Cooldown > 0) car.spin360Cooldown = Math.max(0, car.spin360Cooldown - dt);
  if (car.rampCooldown > 0) car.rampCooldown = Math.max(0, car.rampCooldown - dt);

  // Ground 360 spin progression
  if (car.isGrounded && car.spin360Timer > 0) {
    car.spin360Timer = Math.max(0, car.spin360Timer - dt);
    const t = 1 - car.spin360Timer / 0.58;
    // Cubic ease-in-out
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    car.spin360Accum = eased * TAU * car.spin360Direction;
    if (car.spin360Timer === 0) {
      car.spin360Accum = 0;
    }
  }

  if (car.isGrounded) {
    return ev;
  }

  // Airborne ballistics: heroic heavy-arcade gravity + hard altitude cap so cars stay framed
  car.airTime += dt;
  const gravity = car.vel.y > 0 ? -24.0 : -34.0;
  car.vel.y += gravity * dt;
  car.pos.y += car.vel.y * dt;
  if (car.pos.y > groundHeight + 10.5) {
    car.pos.y = groundHeight + 10.5;
    if (car.vel.y > 0) car.vel.y = 0;
  }

  // Air time nitro refill (+14 / sec)
  addNitro(car, 14.0 * dt);

  // Barrel Roll tracking
  if (Math.abs(car.barrelRollRate) > 0.1) {
    car.barrelRollAccum += Math.abs(car.barrelRollRate) * dt;
    car.roll += car.barrelRollRate * dt;

    const threshold = TAU * (car.barrelRollCount + 1) - 0.55;
    if (car.barrelRollAccum >= threshold) {
      car.barrelRollCount += 1;
      car.totalBarrelRolls += 1;
      addNitro(car, 28);
      ev.barrelRollCompleted = car.barrelRollCount;
    }
  }

  // Airborne Flat Spin tracking
  if (car.isFlatSpinning) {
    const spinRate = degToRad(540);
    const prevRot = Math.floor(Math.abs(car.spin360Accum) / TAU);
    car.spin360Accum += car.spin360Direction * spinRate * dt;
    const newRot = Math.floor(Math.abs(car.spin360Accum) / TAU);
    if (newRot > prevRot) {
      car.flatSpinCount += 1;
      car.totalFlatSpins += 1;
      addNitro(car, 20);
      ev.flatSpinCompleted = car.flatSpinCount;
    }
  }

  // Visual pitch tracks vertical velocity smoothly
  const targetPitch = Math.max(-0.42, Math.min(0.48, car.vel.y * 0.025));
  car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 8);

  // Smart Landing Assist (Chapter 6.2 Rule 3)
  const altitude = car.pos.y - groundHeight;
  if (car.vel.y < 0 && altitude < 5.5) {
    const rollErr = Math.abs(wrapAngle(car.roll));
    if (isTouchDrive || rollErr < degToRad(65)) {
      car.roll = lerpAngle(car.roll, 0, Math.min(1, dt * 10.5));
    }
    if (car.isFlatSpinning && altitude < 2.2) {
      car.spin360Accum = lerpAngle(car.spin360Accum, 0, Math.min(1, dt * 12));
    }
  }

  // Touchdown check
  if (car.pos.y <= groundHeight) {
    const finalRollErr = Math.abs(wrapAngle(car.roll));
    const hardLanding = car.vel.y < -15;
    car.pos.y = groundHeight;
    car.vel.y = 0;
    car.isGrounded = true;
    car.activeRampId = null;

    // Only truly botched inverted landings (>115° in Manual mode) trigger wreck
    if (!isTouchDrive && finalRollErr > degToRad(115) && car.nitroTier !== 'SHOCKWAVE') {
      ev.wreckedOnLanding = true;
    } else {
      ev.landed = true;
      ev.hardLanding = hardLanding;
    }

    car.roll = 0;
    car.pitch = 0;
    car.barrelRollRate = 0;
    car.barrelRollAccum = 0;
    car.isFlatSpinning = false;
    car.spin360Accum = 0;
    car.spin360Timer = 0;
  }

  return ev;
}
