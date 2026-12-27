/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { NitroTier, SurfaceType } from '../types/CarTypes';

export interface SurfaceProfile {
  speedMultNormal: number;
  speedMultBlueOrShockwave: number;
  speedMultOrange: number;
  gripMult: number;
  boostImpulseMps: number;
}

export const SURFACE_PROFILES: Record<SurfaceType, SurfaceProfile> = {
  TARMAC: {
    speedMultNormal: 1.0,
    speedMultBlueOrShockwave: 1.0,
    speedMultOrange: 1.0,
    gripMult: 1.0,
    boostImpulseMps: 0,
  },
  BOOST_PAD: {
    speedMultNormal: 1.15,
    speedMultBlueOrShockwave: 1.18,
    speedMultOrange: 1.16,
    gripMult: 1.0,
    boostImpulseMps: 12.0,
  },
  COBBLE: {
    speedMultNormal: 0.94,
    speedMultBlueOrShockwave: 1.0,
    speedMultOrange: 0.97,
    gripMult: 0.92,
    boostImpulseMps: 0,
  },
  WATER: {
    speedMultNormal: 0.86,
    speedMultBlueOrShockwave: 0.98,
    speedMultOrange: 0.98,
    gripMult: 0.85,
    boostImpulseMps: 0,
  },
  OFFROAD: {
    speedMultNormal: 0.76,
    speedMultBlueOrShockwave: 0.96, // Blue Perfect Nitro neutralizes off-road slowdown!
    speedMultOrange: 0.85,
    gripMult: 0.78,
    boostImpulseMps: 0,
  },
};

export function getSurfaceSpeedMultiplier(surface: SurfaceType, tier: NitroTier): number {
  const p = SURFACE_PROFILES[surface];
  if (tier === 'BLUE' || tier === 'SHOCKWAVE') return p.speedMultBlueOrShockwave;
  if (tier === 'ORANGE') return p.speedMultOrange;
  return p.speedMultNormal;
}
