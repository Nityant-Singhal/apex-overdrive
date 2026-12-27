/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState, EffectiveCarStats, SurfaceType } from '../types/CarTypes';
import type { InputFrame } from '../types/InputTypes';
import type { RampDef } from '../types/TrackTypes';
import { clamp, wrapAngle } from '../core/MathUtils';
import { addNitro, cancelNitro, NITRO_SPECS, processNitroInput, stepNitroDrain } from './NitroSystem';
import { getSurfaceSpeedMultiplier, SURFACE_PROFILES } from './SurfaceProfiles';
import { stepStuntsAndAir, trigger360Spin, triggerRampLaunch, type StuntEvents } from './StuntSystem';

export interface TrackQueryAPI {
  totalLength: number;
  getStationAt(dist: number): {
    pos: { x: number; y: number; z: number };
    tangent: { x: number; y: number; z: number };
    right: { x: number; y: number; z: number };
    roadWidth: number;
    curvature: number;
  };
  getShoulderWidth(): number;
  getSurfaceAt(dist: number, lateral: number): SurfaceType;
  getRampAt(dist: number, lateral: number): { ramp: RampDef; progress: number } | null;
  wrapDist(dist: number): number;
}

export interface PhysicsStepOutput {
  stunts: StuntEvents;
  triggeredPerfect: boolean;
  triggeredShockwave: boolean;
  hitBoostPad: boolean;
  enteredDrift: boolean;
  crossedLap: boolean;
  finishedRace: boolean;
}

export function createInitialCarState(
  id: string,
  isPlayer: boolean,
  startDist: number,
  startLateral: number,
  track: TrackQueryAPI
): CarRuntimeState {
  const st = track.getStationAt(startDist);
  return {
    id,
    isPlayer,
    pos: {
      x: st.pos.x + st.right.x * startLateral,
      y: st.pos.y,
      z: st.pos.z + st.right.z * startLateral,
    },
    vel: { x: 0, y: 0, z: 0 },
    heading: Math.atan2(st.tangent.x, st.tangent.z),
    pitch: 0,
    roll: 0,
    speedMps: 0,
    splineDist: startDist,
    lateralOffset: startLateral,
    lateralVel: 0,
    activeBranchId: 'main',
    lap: 1,
    maxLapReached: 1,
    totalProgress: startDist,
    isGrounded: true,
    airTime: 0,
    surface: 'TARMAC',
    isDrifting: false,
    driftDirection: 0,
    driftTimer: 0,
    driftScoreAccum: 0,
    slipAngle: 0,
    floatyTimer: 0,
    lastNitroPulseMs: -9999,
    nitro: 55,
    nitroTier: 'NONE',
    nitroActiveTime: 0,
    perfectZoneStart: 30,
    perfectZoneEnd: 46,
    perfectWindowActive: false,
    nitroBrakeCooldown: 0,
    spin360Timer: 0,
    spin360Cooldown: 0,
    spin360Direction: 1,
    spin360Accum: 0,
    isFlatSpinning: false,
    barrelRollRate: 0,
    barrelRollAccum: 0,
    barrelRollCount: 0,
    flatSpinCount: 0,
    activeRampId: null,
    rampCooldown: 0,
    boostPadCooldown: 0,
    wallScraping: false,
    wallScrapeSide: 0,
    wreckTimer: 0,
    invulnTimer: 0,
    knockdownsScored: 0,
    nearMissCount: 0,
    propsSmashed: 0,
    lastValidSplineDist: startDist,
    maxSpeedHitKmh: 0,
    driftDistanceM: 0,
    perfectNitroCount: 0,
    shockwaveCount: 0,
    totalBarrelRolls: 0,
    totalFlatSpins: 0,
    totalSpin360s: 0,
    finished: false,
    finishTimeMs: 0,
    lapStartMs: 0,
    bestLapMs: Infinity,
  };
}

export function stepVehiclePhysics(
  car: CarRuntimeState,
  stats: EffectiveCarStats,
  input: InputFrame,
  track: TrackQueryAPI,
  totalLaps: number,
  isTouchDrive: boolean,
  nowMs: number,
  raceTimeMs: number,
  dt: number
): PhysicsStepOutput {
  const out: PhysicsStepOutput = {
    stunts: {},
    triggeredPerfect: false,
    triggeredShockwave: false,
    hitBoostPad: false,
    enteredDrift: false,
    crossedLap: false,
    finishedRace: false,
  };

  if (car.invulnTimer > 0) car.invulnTimer = Math.max(0, car.invulnTimer - dt);
  if (car.boostPadCooldown > 0) car.boostPadCooldown = Math.max(0, car.boostPadCooldown - dt);
  if (car.floatyTimer > 0) car.floatyTimer = Math.max(0, car.floatyTimer - dt);

  // Wreck recovery timer (1.35s fast respawn)
  if (car.wreckTimer > 0) {
    car.wreckTimer = Math.max(0, car.wreckTimer - dt);
    car.roll += 7.5 * dt;
    car.pitch += 4.2 * dt;
    car.speedMps = Math.max(0, car.speedMps - 28 * dt);
    if (car.wreckTimer === 0) {
      respawnCar(car, stats, track);
    }
    return out;
  }

  // Track short tap brake for Nitro-Brake Cancel
  const brakeShortTap = input.brakeHeld && car.nitroTier !== 'NONE' && Math.abs(input.steer) < 0.15;

  // 1. Nitro FSM
  const prevNitroTier = car.nitroTier;
  const nRes = processNitroInput(car, input.nitroPressed, input.nitroDoubleTapped, brakeShortTap);
  out.triggeredPerfect = nRes.triggeredPerfect;
  out.triggeredShockwave = nRes.triggeredShockwave;
  if (prevNitroTier === 'NONE' && (nRes.nextTier === 'YELLOW' || nRes.nextTier === 'ORANGE')) {
    car.lastNitroPulseMs = nowMs;
  }
  stepNitroDrain(car, stats.nitroRating, dt);

  // 2. 360 Spin / Airborne Flat Spin trigger
  if (input.brakeDoubleTapped) {
    const dir: -1 | 1 = input.steer < -0.1 ? -1 : 1;
    if (trigger360Spin(car, dir)) {
      out.stunts.started360 = true;
    }
  }

  // 3. Surface & Speed Ceiling Calculation (Chapter 4.2)
  const st = track.getStationAt(car.splineDist);
  car.surface = car.isGrounded ? track.getSurfaceAt(car.splineDist, car.lateralOffset) : 'TARMAC';

  if (car.surface === 'BOOST_PAD' && car.boostPadCooldown <= 0) {
    car.boostPadCooldown = 1.0;
    car.speedMps += SURFACE_PROFILES.BOOST_PAD.boostImpulseMps;
    addNitro(car, 18);
    out.hitBoostPad = true;
  }

  const baseTopMps = stats.topSpeedKmh / 3.6;
  const nitroBonusMps = NITRO_SPECS[car.nitroTier].speedBonusMps;
  const airBonusMps = car.isGrounded ? 0 : stats.airTopSpeedBonusKmh / 3.6;
  const boostPadBonusMps = car.surface === 'BOOST_PAD' ? 6.0 : 0;
  const surfaceMult = getSurfaceSpeedMultiplier(car.surface, car.nitroTier);

  const vMax = (baseTopMps + nitroBonusMps + airBonusMps + boostPadBonusMps) * surfaceMult;

  // 4. Drift State Machine + Floaty/Punch Drift Tech (Chapter 4.4)
  const wantsDrift = car.isGrounded && car.speedMps > 22.0 && input.brakeHeld && Math.abs(input.steer) > 0.1;

  if (wantsDrift) {
    if (!car.isDrifting) {
      car.isDrifting = true;
      car.driftDirection = input.steer < 0 ? -1 : 1;
      car.driftTimer = 0;
      car.driftScoreAccum = 0;
      out.enteredDrift = true;
      // Punch / Floaty Drift bonus if re-entering drift right after brief nitro pulse (<250ms)
      if (nowMs - car.lastNitroPulseMs < 350) {
        car.floatyTimer = 1.2;
      }
      cancelNitro(car);
    }
    car.driftTimer += dt;
    const targetSlip = car.driftDirection * (0.42 + 0.18 * Math.abs(input.steer));
    car.slipAngle += (targetSlip - car.slipAngle) * Math.min(1, dt * 8.5);
    car.driftDistanceM += car.speedMps * dt;
    car.driftScoreAccum += car.speedMps * 0.9 * dt;

    // Continuous Drift Nitro Refill (+16 to +26/s)
    const refillRate = 16.0 + 10.0 * (Math.abs(car.slipAngle) / 0.55) * (car.speedMps / Math.max(1, baseTopMps));
    addNitro(car, refillRate * dt);
  } else if (car.isDrifting && (!input.brakeHeld || input.nitroPressed || car.speedMps < 18)) {
    car.isDrifting = false;
    car.driftDirection = 0;
  }

  if (!car.isDrifting) {
    car.slipAngle += (0 - car.slipAngle) * Math.min(1, dt * 10.5);
  }

  // 5. Longitudinal Acceleration Curve
  const a0 = 9.5 + (stats.accelRating / 100) * 14.5;
  const r = clamp(car.speedMps / Math.max(1, vMax), 0, 1.35);

  if (input.throttle > 0.05 && (!input.brakeHeld || car.isDrifting)) {
    if (car.speedMps < vMax) {
      const aFwd = a0 * (1.25 - 0.85 * Math.pow(r, 1.35)) * NITRO_SPECS[car.nitroTier].accelMult * input.throttle;
      car.speedMps += aFwd * dt;
    } else {
      // Smooth aerodynamic overspeed bleed (preserves air/Shockwave momentum!)
      car.speedMps -= 1.85 * (car.speedMps - vMax) * dt;
    }
  } else if (input.brakeHeld && !car.isDrifting && car.nitroTier === 'NONE') {
    car.speedMps = Math.max(0, car.speedMps - 36 * dt);
  } else if (car.nitroTier !== 'NONE') {
    car.speedMps += a0 * NITRO_SPECS[car.nitroTier].accelMult * 0.75 * dt;
  } else {
    car.speedMps = Math.max(0, car.speedMps - 7.5 * dt);
  }

  // Drift speed retention floor
  if (car.isDrifting) {
    const retention = clamp(stats.driftSpeedRetention + (car.floatyTimer > 0 ? 0.12 : 0), 0.65, 0.96);
    const driftFloor = baseTopMps * retention;
    if (car.speedMps > driftFloor) {
      car.speedMps -= 0.55 * (car.speedMps - driftFloor) * dt;
    }
  }

  // Steering speed-loss-on-steer (Chapter 4.3)
  if (car.isGrounded && !car.isDrifting && Math.abs(input.steer) > 0.15) {
    const dragBase = 0.24 - 0.12 * (stats.handlingRating / 100);
    const steerDrag = Math.abs(input.steer) ** 2 * car.speedMps * dragBase * NITRO_SPECS[car.nitroTier].steerDragFactor;
    car.speedMps = Math.max(0, car.speedMps - steerDrag * dt);
  }

  // Airborne retains 99.5% speed
  if (!car.isGrounded) {
    car.speedMps *= Math.pow(0.995, dt);
  }

  car.maxSpeedHitKmh = Math.max(car.maxSpeedHitKmh, car.speedMps * 3.6);

  // 6. Lateral Steering & Spline-Hybrid Motion
  const prevDist = car.splineDist;
  const steerPower = (car.isDrifting ? 26.0 : 21.5) * (0.76 + (stats.handlingRating / 100) * 0.44);
  const speedSteerScale = clamp(car.speedMps / 18.0, 0.25, 1.0);
  const curveDriftPush = car.isGrounded ? st.curvature * car.speedMps * car.speedMps * 0.011 : 0;

  // Steering right increases lateralOffset along track `right` vector
  const targetLatVel = input.steer * steerPower * speedSteerScale + curveDriftPush;
  const latResp = car.isDrifting ? 6.0 : 10.5;
  car.lateralVel += (targetLatVel - car.lateralVel) * Math.min(1, dt * latResp);
  car.lateralOffset += car.lateralVel * dt;

  // Advance spline arc length
  car.splineDist = track.wrapDist(car.splineDist + car.speedMps * dt);
  const nextSt = track.getStationAt(car.splineDist);

  // 7. Ramp Checks & Airborne Stunts
  let groundY = nextSt.pos.y;
  if (car.isGrounded && car.rampCooldown <= 0) {
    const rampHit = track.getRampAt(car.splineDist, car.lateralOffset);
    if (rampHit) {
      groundY += rampHit.progress * rampHit.ramp.length * Math.sin((rampHit.ramp.launchAngleDeg * Math.PI) / 180) * 0.55;
      car.pitch = (rampHit.ramp.launchAngleDeg * Math.PI) / 180 * 0.7;
      if (rampHit.progress > 0.75 && car.speedMps * 3.6 >= rampHit.ramp.minEntrySpeedKmh) {
        out.stunts.launched = triggerRampLaunch(car, rampHit.ramp);
      }
    } else {
      car.pitch *= 0.85;
    }
  }

  // World position sync
  car.pos.x = nextSt.pos.x + nextSt.right.x * car.lateralOffset;
  car.pos.z = nextSt.pos.z + nextSt.right.z * car.lateralOffset;

  if (car.isGrounded) {
    car.pos.y = groundY;
    car.lastValidSplineDist = car.splineDist;
  } else {
    const airEvents = stepStuntsAndAir(car, nextSt.pos.y, isTouchDrive, dt);
    Object.assign(out.stunts, airEvents);
    if (airEvents.wreckedOnLanding) {
      triggerWreck(car);
    }
  }

  // Heading aligned with spline tangent + subtle steer/drift yaw offset
  const baseHeading = Math.atan2(nextSt.tangent.x, nextSt.tangent.z);
  const headingOffset = clamp(input.steer * 0.14 + car.slipAngle, -0.75, 0.75);
  car.heading = wrapAngle(baseHeading - headingOffset);

  car.vel.x = nextSt.tangent.x * car.speedMps;
  car.vel.z = nextSt.tangent.z * car.speedMps;

  // 8. Wrap-Safe Lap Progression
  const delta = car.splineDist - prevDist;
  const len = track.totalLength;
  if (delta < -len * 0.5) {
    car.lap += 1;
    if (car.lap > car.maxLapReached) {
      car.maxLapReached = car.lap;
      out.crossedLap = true;
      const lapMs = Math.max(1000, raceTimeMs - car.lapStartMs);
      car.bestLapMs = Math.min(car.bestLapMs, lapMs);
      car.lapStartMs = raceTimeMs;
      if (car.maxLapReached > totalLaps && !car.finished) {
        car.finished = true;
        car.finishTimeMs = raceTimeMs;
        out.finishedRace = true;
      }
    }
  } else if (delta > len * 0.5) {
    car.lap = Math.max(1, car.lap - 1);
  }
  car.totalProgress = (car.lap - 1) * len + car.splineDist;

  return out;
}

export function triggerWreck(car: CarRuntimeState): void {
  if (car.wreckTimer > 0 || car.invulnTimer > 0) return;
  car.wreckTimer = 1.35;
  car.nitroTier = 'NONE';
  car.isDrifting = false;
  car.spin360Timer = 0;
  car.isFlatSpinning = false;
  car.barrelRollRate = 0;
  car.vel.y = 6.5;
}

export function respawnCar(car: CarRuntimeState, stats: EffectiveCarStats, track: TrackQueryAPI): void {
  const safeDist = track.wrapDist(car.lastValidSplineDist + 18);
  const st = track.getStationAt(safeDist);
  car.splineDist = safeDist;
  car.lateralOffset = 0;
  car.lateralVel = 0;
  car.pos.x = st.pos.x;
  car.pos.y = st.pos.y;
  car.pos.z = st.pos.z;
  car.vel.y = 0;
  car.heading = Math.atan2(st.tangent.x, st.tangent.z);
  car.pitch = 0;
  car.roll = 0;
  car.isGrounded = true;
  car.speedMps = (stats.topSpeedKmh / 3.6) * 0.62;
  car.invulnTimer = 1.8;
  car.slipAngle = 0;
  car.spin360Accum = 0;
}
