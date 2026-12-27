/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../../types/TrackTypes';

export const NEON_PUDONG: TrackDefinition = {
  id: 'neon_pudong',
  name: 'Neon Pudong',
  region: 'Shanghai Financial Loop',
  biome: 'neon_pudong',
  lengthMetersHint: 2900,
  laps: 2,
  difficulty: 'PRO',
  description: 'Rain-slicked midnight bayshore highway flanked by illuminated glass skyscrapers, glowing sky-tunnels, and glass smash courtyards.',
  palette: {
    skyTop: '#0d1426',
    skyBottom: '#1f2e4d',
    horizonGlow: '#4776a3',
    fogColor: '#18243d',
    fogDensity: 0.00078,
    groundColor: '#111726',
    ambientColor: '#90aed1',
    ambientIntensity: 1.25,
    sunColor: '#c9dcf2',
    sunIntensity: 1.5,
    sunPos: [-220, 280, -200],
    roadTint: '#1f2530',
    shoulderColor: '#333b4a',
    accentHex: '#2ec5ff',
    chevronHex: '#f5b841',
    weather: 'RAIN',
  },
  defaultRoadWidth: 27,
  shoulderWidth: 6.5,
  nodes: [
    { x: 0, y: 6, z: 0, bridge: true },
    { x: 0, y: 12, z: -340, tunnel: true },
    { x: 130, y: 18, z: -660, bankDeg: 7 },
    { x: 420, y: 26, z: -720, bridge: true },
    { x: 680, y: 14, z: -480, bankDeg: 8 },
    { x: 660, y: 6, z: -120 },
    { x: 430, y: 14, z: 140, tunnel: true },
    { x: 200, y: 10, z: 270 },
    { x: 20, y: 6, z: 210 },
  ],
  ramps: [
    { id: 'np_r1', splineDist: 380, lateralOffset: -6, width: 6.8, length: 15, type: 'BARREL_LEFT', launchAngleDeg: 22, minEntrySpeedKmh: 95 },
    { id: 'np_r2', splineDist: 1020, lateralOffset: 5.5, width: 7.5, length: 15, type: 'FLAT_LAUNCH', launchAngleDeg: 20, minEntrySpeedKmh: 95 },
    { id: 'np_r3', splineDist: 1720, lateralOffset: 6.5, width: 6.8, length: 15, type: 'BARREL_RIGHT', launchAngleDeg: 23, minEntrySpeedKmh: 95 },
    { id: 'np_r4', splineDist: 2360, lateralOffset: -4.5, width: 7.0, length: 15, type: 'FLAT_LAUNCH', launchAngleDeg: 19, minEntrySpeedKmh: 95 },
  ],
  surfaces: [
    { startDist: 180, endDist: 250, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
    { startDist: 1340, endDist: 1410, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
    { startDist: 2040, endDist: 2110, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
    { startDist: 2640, endDist: 2710, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
  ],
  bottles: [
    { id: 'np_b1', splineDist: 560, lateralOffset: 3, tier: 'BLUE' },
    { id: 'np_b2', splineDist: 1180, lateralOffset: -4, tier: 'YELLOW' },
    { id: 'np_b3', splineDist: 1560, lateralOffset: 4, tier: 'BLUE' },
    { id: 'np_b4', splineDist: 2190, lateralOffset: -3, tier: 'YELLOW' },
  ],
  propClusters: [
    { splineDist: 780, lateralOffset: 10, count: 5, kind: 'GLASS' },
    { splineDist: 1480, lateralOffset: -10, count: 5, kind: 'GLASS' },
    { splineDist: 1960, lateralOffset: 9.5, count: 5, kind: 'BARRIER' },
    { splineDist: 2520, lateralOffset: -9.5, count: 5, kind: 'GLASS' },
  ],
  branches: [
    { id: 'np_sky', name: 'Upper Deck', startDist: 920, endDist: 1280, lateralShift: 7, elevationShift: 0, surface: 'TARMAC', label: 'UPPER DECK', icon: 'RAMP' },
  ],
  goldTimeMs: 76000,
  silverTimeMs: 86000,
  bronzeTimeMs: 98000,
  baseReward: 14500,
};
