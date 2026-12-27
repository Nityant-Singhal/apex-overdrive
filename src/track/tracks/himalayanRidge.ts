/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../../types/TrackTypes';

export const HIMALAYAN_RIDGE: TrackDefinition = {
  id: 'himalayan_ridge',
  name: 'Himalayan Ridge',
  region: 'High Peaks Pass',
  biome: 'himalayan_ridge',
  lengthMetersHint: 3300,
  laps: 2,
  difficulty: 'PRO',
  description: 'Glacial peaks, drifting snowfall, carved ice-cave tunnels, and dramatic barrel-roll chasm leaps over frozen rivers.',
  palette: {
    skyTop: '#244c7a',
    skyBottom: '#c7dff2',
    horizonGlow: '#eef7ff',
    fogColor: '#a7c6de',
    fogDensity: 0.00062,
    groundColor: '#cfdce8',
    ambientColor: '#e2f1ff',
    ambientIntensity: 1.7,
    sunColor: '#fffdf2',
    sunIntensity: 2.35,
    sunPos: [200, 380, 120],
    roadTint: '#2b323d',
    shoulderColor: '#dce6f0',
    accentHex: '#48c9f5',
    chevronHex: '#f5b841',
    weather: 'SNOW',
  },
  defaultRoadWidth: 25,
  shoulderWidth: 8,
  nodes: [
    { x: 0, y: 20, z: 0 },
    { x: -30, y: 38, z: -380, bankDeg: 8 },
    { x: 180, y: 58, z: -720, tunnel: true },
    { x: 480, y: 48, z: -800, bankDeg: 10 },
    { x: 780, y: 24, z: -560, bridge: true },
    { x: 760, y: 8, z: -180, surface: 'WATER' },
    { x: 520, y: 26, z: 140, bankDeg: -8 },
    { x: 240, y: 32, z: 320 },
    { x: 40, y: 18, z: 240 },
  ],
  ramps: [
    { id: 'hm_r1', splineDist: 440, lateralOffset: 5.5, width: 6.5, length: 16, type: 'BARREL_RIGHT', launchAngleDeg: 24, minEntrySpeedKmh: 95 },
    { id: 'hm_r2', splineDist: 1120, lateralOffset: -5.5, width: 6.8, length: 16, type: 'BARREL_LEFT', launchAngleDeg: 24, minEntrySpeedKmh: 95 },
    { id: 'hm_r3', splineDist: 1880, lateralOffset: 0, width: 8.5, length: 17, type: 'FLAT_LAUNCH', launchAngleDeg: 21, minEntrySpeedKmh: 95 },
    { id: 'hm_r4', splineDist: 2620, lateralOffset: 5.5, width: 6.8, length: 15, type: 'BARREL_RIGHT', launchAngleDeg: 22, minEntrySpeedKmh: 95 },
  ],
  surfaces: [
    { startDist: 260, endDist: 330, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
    { startDist: 1480, endDist: 1680, lateralMin: -12, lateralMax: 12, surface: 'WATER' },
    { startDist: 2320, endDist: 2390, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
    { startDist: 2950, endDist: 3020, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
  ],
  bottles: [
    { id: 'hm_b1', splineDist: 640, lateralOffset: -4, tier: 'BLUE' },
    { id: 'hm_b2', splineDist: 1320, lateralOffset: 4, tier: 'YELLOW' },
    { id: 'hm_b3', splineDist: 1580, lateralOffset: -3, tier: 'BLUE' },
    { id: 'hm_b4', splineDist: 2180, lateralOffset: 5, tier: 'YELLOW' },
    { id: 'hm_b5', splineDist: 2820, lateralOffset: -4, tier: 'BLUE' },
  ],
  propClusters: [
    { splineDist: 860, lateralOffset: 9.5, count: 4, kind: 'CONE' },
    { splineDist: 1740, lateralOffset: -9.5, count: 4, kind: 'BARRIER' },
    { splineDist: 2480, lateralOffset: 9.5, count: 4, kind: 'GLASS' },
  ],
  branches: [
    { id: 'hm_ice', name: 'Ice Cave', startDist: 700, endDist: 1050, lateralShift: -7, elevationShift: 0, surface: 'TARMAC', label: 'ICE CAVE', icon: 'SHORTCUT' },
  ],
  goldTimeMs: 84000,
  silverTimeMs: 95000,
  bronzeTimeMs: 108000,
  baseReward: 12000,
};
