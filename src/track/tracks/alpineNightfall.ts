/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../../types/TrackTypes';

export const ALPINE_NIGHTFALL: TrackDefinition = {
  id: 'alpine_nightfall',
  name: 'Alpine Nightfall',
  region: 'Northern Fjords',
  biome: 'alpine_nightfall',
  lengthMetersHint: 3400,
  laps: 2,
  difficulty: 'LEGEND',
  description: 'Moonlit emerald aurora sky, misty cliffside bridges, ancient stone viaduct leaps, and 450 km/h Shockwave tunnel straights.',
  palette: {
    skyTop: '#0d1b29',
    skyBottom: '#1c4654',
    horizonGlow: '#43b39f',
    fogColor: '#17303d',
    fogDensity: 0.00066,
    groundColor: '#102430',
    ambientColor: '#98d6cf',
    ambientIntensity: 1.32,
    sunColor: '#d0f5ef',
    sunIntensity: 1.65,
    sunPos: [-260, 240, -180],
    roadTint: '#1f2830',
    shoulderColor: '#3a4b54',
    accentHex: '#34d399',
    chevronHex: '#f5b841',
    weather: 'AURORA',
  },
  defaultRoadWidth: 26,
  shoulderWidth: 7.5,
  nodes: [
    { x: 0, y: 18, z: 0, bridge: true },
    { x: 0, y: 26, z: -400, bridge: true },
    { x: 160, y: 38, z: -760, bankDeg: 9 },
    { x: 480, y: 46, z: -840, tunnel: true },
    { x: 800, y: 24, z: -600, bankDeg: 10 },
    { x: 820, y: 10, z: -200 },
    { x: 560, y: 22, z: 160, tunnel: true },
    { x: 260, y: 28, z: 360, bankDeg: -7 },
    { x: 40, y: 18, z: 260 },
  ],
  ramps: [
    { id: 'an_r1', splineDist: 460, lateralOffset: -6, width: 6.8, length: 16, type: 'BARREL_LEFT', launchAngleDeg: 24, minEntrySpeedKmh: 100 },
    { id: 'an_r2', splineDist: 1180, lateralOffset: 6, width: 7.5, length: 16, type: 'BARREL_RIGHT', launchAngleDeg: 24, minEntrySpeedKmh: 100 },
    { id: 'an_r3', splineDist: 1960, lateralOffset: 0, width: 8.5, length: 17, type: 'FLAT_LAUNCH', launchAngleDeg: 21, minEntrySpeedKmh: 100 },
    { id: 'an_r4', splineDist: 2680, lateralOffset: -5.5, width: 6.8, length: 15, type: 'BARREL_LEFT', launchAngleDeg: 23, minEntrySpeedKmh: 100 },
  ],
  surfaces: [
    { startDist: 240, endDist: 320, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
    { startDist: 1540, endDist: 1620, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
    { startDist: 2360, endDist: 2440, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
    { startDist: 3020, endDist: 3100, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
  ],
  bottles: [
    { id: 'an_b1', splineDist: 680, lateralOffset: 3, tier: 'BLUE' },
    { id: 'an_b2', splineDist: 1380, lateralOffset: -4, tier: 'BLUE' },
    { id: 'an_b3', splineDist: 2180, lateralOffset: 4, tier: 'YELLOW' },
    { id: 'an_b4', splineDist: 2880, lateralOffset: 3, tier: 'BLUE' },
  ],
  propClusters: [
    { splineDist: 860, lateralOffset: 10, count: 4, kind: 'BARRIER' },
    { splineDist: 1760, lateralOffset: -10, count: 5, kind: 'GLASS' },
    { splineDist: 2540, lateralOffset: 10, count: 4, kind: 'CONE' },
  ],
  branches: [
    { id: 'an_viaduct', name: 'Viaduct Vault', startDist: 1840, endDist: 2220, lateralShift: 0, elevationShift: 0, surface: 'TARMAC', label: 'VIADUCT JUMP', icon: 'RAMP' },
  ],
  goldTimeMs: 85000,
  silverTimeMs: 96000,
  bronzeTimeMs: 110000,
  baseReward: 24000,
};
