/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import { describe, expect, it } from 'vitest';
import { SplineMath } from '../src/track/SplineMath';
import { GOLDEN_BAY } from '../src/track/tracks/goldenBay';
import { computeEffectiveStats, getCarSpec } from '../src/vehicles/CarCatalog';
import { createInitialCarState, stepVehiclePhysics } from '../src/physics/VehiclePhysics';
import { processNitroInput, stepNitroDrain } from '../src/physics/NitroSystem';
import { stepStuntsAndAir, triggerRampLaunch } from '../src/physics/StuntSystem';
import { getCombatTier, resolveCarCollisions } from '../src/physics/CollisionSystem';
import type { InputFrame } from '../src/types/InputTypes';

const IDLE: InputFrame = {
  throttle: 1,
  steer: 0,
  brakeHeld: false,
  brakeDoubleTapped: false,
  nitroPressed: false,
  nitroDoubleTapped: false,
  routeSwipe: 0,
  cameraCyclePressed: false,
  pausePressed: false,
  resetPressed: false,
  overdriveHackPressed: false,
};

describe('Master Spec Physics Verification (Chapter 16.2)', () => {
  it('1. YELLOW -> BLUE succeeds only inside [perfectZoneStart, perfectZoneEnd]', () => {
    const track = new SplineMath(GOLDEN_BAY);
    const car = createInitialCarState('p', true, 0, 0, track);
    car.nitro = 60;

    // Enter YELLOW
    processNitroInput(car, true, false, false);
    expect(car.nitroTier).toBe('YELLOW');
    expect(car.perfectZoneEnd).toBe(52);
    expect(car.perfectZoneStart).toBe(38);

    // Outside window -> becomes ORANGE
    car.nitro = 58;
    const outRes = processNitroInput(car, true, false, false);
    expect(outRes.triggeredPerfect).toBe(false);
    expect(car.nitroTier).toBe('ORANGE');

    // Reset & tap inside window -> becomes BLUE!
    car.nitroTier = 'NONE';
    car.nitro = 60;
    processNitroInput(car, true, false, false);
    car.nitro = 45;
    stepNitroDrain(car, 70, 0.01);
    const inRes = processNitroInput(car, true, false, false);
    expect(inRes.triggeredPerfect).toBe(true);
    expect(car.nitroTier).toBe('BLUE');
  });

  it('2. SHOCKWAVE triggers only at >= 99.5% and beats base top speed by > 30 km/h', () => {
    const track = new SplineMath(GOLDEN_BAY);
    const spec = getCarSpec('s2_aether_one');
    const stats = computeEffectiveStats(spec, { speed: 0, accel: 0, handling: 0, nitro: 0 });
    const car = createInitialCarState('p', true, 0, 0, track);

    car.nitro = 85;
    processNitroInput(car, false, true, false);
    expect(car.nitroTier).toBe('ORANGE'); // NOT shockwave!

    car.nitroTier = 'NONE';
    car.nitro = 100;
    const swRes = processNitroInput(car, false, true, false);
    expect(swRes.triggeredShockwave).toBe(true);
    expect(car.nitroTier).toBe('SHOCKWAVE');

    car.speedMps = stats.topSpeedKmh / 3.6;
    for (let i = 0; i < 180; i++) {
      car.nitro = 100;
      car.nitroTier = 'SHOCKWAVE';
      stepVehiclePhysics(car, stats, IDLE, track, 2, false, i * 16, i * 16, 1 / 60);
    }
    expect(car.speedMps * 3.6).toBeGreaterThan(stats.topSpeedKmh + 30);
  });

  it('3. OFFROAD drag penalty is neutralized during BLUE Perfect Nitro', () => {
    const track = new SplineMath(GOLDEN_BAY);
    const stats = computeEffectiveStats(getCarSpec('d1_veloce_gt'), { speed: 0, accel: 0, handling: 0, nitro: 0 });

    const offNone = createInitialCarState('a', true, 1300, -10, track);
    const offBlue = createInitialCarState('b', true, 1300, -10, track);
    offNone.speedMps = 65;
    offBlue.speedMps = 65;
    offBlue.nitro = 90;
    offBlue.nitroTier = 'BLUE';

    for (let i = 0; i < 120; i++) {
      stepVehiclePhysics(offNone, stats, IDLE, track, 2, false, i * 16, i * 16, 1 / 60);
      offBlue.nitro = 90;
      offBlue.nitroTier = 'BLUE';
      stepVehiclePhysics(offBlue, stats, IDLE, track, 2, false, i * 16, i * 16, 1 / 60);
    }
    expect(offBlue.speedMps).toBeGreaterThan(offNone.speedMps + 12);
  });

  it('4. Airborne car exceeds ground topSpeedKmh using airTopSpeedBonusKmh', () => {
    const track = new SplineMath(GOLDEN_BAY);
    const stats = computeEffectiveStats(getCarSpec('b1_solaris'), { speed: 0, accel: 0, handling: 0, nitro: 0 });
    const car = createInitialCarState('p', true, 50, 0, track);
    car.speedMps = stats.topSpeedKmh / 3.6;
    car.isGrounded = false;
    car.vel.y = 22;
    car.pos.y = track.getStationAt(50).pos.y + 4;
    car.nitro = 100;
    car.nitroTier = 'SHOCKWAVE';

    for (let i = 0; i < 60; i++) {
      stepVehiclePhysics(car, stats, IDLE, track, 2, false, i * 16, i * 16, 1 / 60);
    }
    expect(car.speedMps * 3.6).toBeGreaterThan(stats.topSpeedKmh + 45);
  });

  it('5. BARREL_RIGHT ramp imparts roll velocity and landing assist snaps upright within ±65°', () => {
    const track = new SplineMath(GOLDEN_BAY);
    const car = createInitialCarState('p', true, 360, 6, track);
    car.speedMps = 75;
    const type = triggerRampLaunch(car, GOLDEN_BAY.ramps[0]);
    expect(type).toBe('BARREL');
    expect(Math.abs(car.barrelRollRate)).toBeGreaterThan(4);

    // Put car descending at +40° tilt within 4m of road
    const gY = track.getStationAt(360).pos.y;
    car.pos.y = gY + 3.5;
    car.vel.y = -10;
    car.barrelRollRate = 0;
    car.roll = (40 * Math.PI) / 180;
    stepStuntsAndAir(car, gY, false, 1 / 60);
    expect(Math.abs(car.roll)).toBeLessThan((40 * Math.PI) / 180);
  });

  it('6. Combat Priority: SHOCKWAVE > 360 SPIN > NORMAL', () => {
    const track = new SplineMath(GOLDEN_BAY);
    const stats = computeEffectiveStats(getCarSpec('c1_corsa_v8'), { speed: 0, accel: 0, handling: 0, nitro: 0 });
    const sw = createInitialCarState('sw', true, 100, 0, track);
    const spin = createInitialCarState('sp', false, 100, 0.5, track);
    const norm = createInitialCarState('nm', false, 100, 0.5, track);
    sw.nitroTier = 'SHOCKWAVE';
    spin.spin360Timer = 0.4;

    expect(getCombatTier(sw)).toBeGreaterThan(getCombatTier(spin));
    expect(getCombatTier(spin)).toBeGreaterThan(getCombatTier(norm));

    const statsMap = new Map([[sw.id, stats], [spin.id, stats]]);
    const kds = resolveCarCollisions([sw, spin], statsMap, track);
    expect(kds.some((k) => k.attackerId === 'sw' && k.victimId === 'sp')).toBe(true);
    expect(spin.wreckTimer).toBeGreaterThan(0);
  });
});
