/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

export type CarClass = 'D' | 'C' | 'B' | 'A' | 'S';
export type NitroTier = 'NONE' | 'YELLOW' | 'ORANGE' | 'BLUE' | 'SHOCKWAVE';
export type SurfaceType = 'TARMAC' | 'OFFROAD' | 'COBBLE' | 'WATER' | 'BOOST_PAD';
export type ChassisProfile = 'COUPE' | 'WEDGE' | 'HYPER' | 'TRACK' | 'PROTOTYPE';
export type WingType = 'NONE' | 'ACTIVE_LIP' | 'GT_WING' | 'DUAL_FIN';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CarSpec {
  id: string;
  name: string;
  brand: string;
  archetype: string;
  carClass: CarClass;
  baseRank: number;
  maxRank: number;
  unlockCost: number;
  topSpeedKmh: number;
  maxTopSpeedKmh: number;
  airTopSpeedBonusKmh: number;
  accelRating: number;
  maxAccelRating: number;
  handlingRating: number;
  maxHandlingRating: number;
  nitroRating: number;
  maxNitroRating: number;
  driftSpeedRetention: number;
  massKg: number;
  enginePitchBase: number;
  powerHp: string;
  zeroToHundred: string;
  drivetrain: string;
  downforce: string;
  dimensions: { length: number; width: number; height: number };
  visualStyle: {
    chassisProfile: ChassisProfile;
    primaryColor: string;
    accentColor: string;
    wingType: WingType;
    exhaustCount: 2 | 4;
  };
}

export interface UpgradeLevels {
  speed: number;    // 0..8
  accel: number;    // 0..8
  handling: number; // 0..8
  nitro: number;    // 0..8
}

export interface EffectiveCarStats {
  topSpeedKmh: number;
  airTopSpeedBonusKmh: number;
  accelRating: number;
  handlingRating: number;
  nitroRating: number;
  driftSpeedRetention: number;
  massKg: number;
  rank: number;
}

export interface CarRuntimeState {
  id: string;
  isPlayer: boolean;
  pos: Vec3;
  vel: Vec3;
  heading: number;
  pitch: number;
  roll: number;
  speedMps: number;
  splineDist: number;
  lateralOffset: number;
  lateralVel: number;
  activeBranchId: string;
  lap: number;
  maxLapReached: number;
  totalProgress: number;
  isGrounded: boolean;
  airTime: number;
  surface: SurfaceType;
  isDrifting: boolean;
  driftDirection: -1 | 0 | 1;
  driftTimer: number;
  driftScoreAccum: number;
  slipAngle: number;
  // Punch/floaty drift bonus timer
  floatyTimer: number;
  lastNitroPulseMs: number;
  // Nitro & Stunts
  nitro: number; // 0..100
  nitroTier: NitroTier;
  nitroActiveTime: number;
  perfectZoneStart: number;
  perfectZoneEnd: number;
  perfectWindowActive: boolean;
  nitroBrakeCooldown: number;
  spin360Timer: number;
  spin360Cooldown: number;
  spin360Direction: -1 | 1;
  spin360Accum: number;
  isFlatSpinning: boolean;
  barrelRollRate: number;
  barrelRollAccum: number;
  barrelRollCount: number;
  flatSpinCount: number;
  // Ramp tracking
  activeRampId: string | null;
  rampCooldown: number;
  boostPadCooldown: number;
  // Wall & Combat
  wallScraping: boolean;
  wallScrapeSide: -1 | 0 | 1;
  wreckTimer: number;
  invulnTimer: number;
  knockdownsScored: number;
  nearMissCount: number;
  propsSmashed: number;
  lastValidSplineDist: number;
  // Telemetry stats
  maxSpeedHitKmh: number;
  driftDistanceM: number;
  perfectNitroCount: number;
  shockwaveCount: number;
  totalBarrelRolls: number;
  totalFlatSpins: number;
  totalSpin360s: number;
  finished: boolean;
  finishTimeMs: number;
  lapStartMs: number;
  bestLapMs: number;
}
