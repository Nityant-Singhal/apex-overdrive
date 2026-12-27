/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../../types/TrackTypes';

export const GOLDEN_BAY: TrackDefinition = {
  id: 'golden_bay',
  name: 'Golden Bay',
  region: 'San Francisco Bay',
  biome: 'golden_bay',
  lengthMetersHint: 2800,
  laps: 2,
  difficulty: 'ROOKIE',
  description: 'Golden-hour coastal cliffs, crimson suspension bridge spans, downhill street leaps, and waterfront pier shortcuts.',
  palette: {
    skyTop: '#243c63',
    skyBottom: '#e89d65',
    horizonGlow: '#ffd59a',
    fogColor: '#b57b66',
    fogDensity: 0.00058,
    groundColor: '#15476b',
    ambientColor: '#e8eef5',
    ambientIntensity: 1.75,
    sunColor: '#ffe8c2',
    sunIntensity: 2.35,
    sunPos: [340, 180, -240],
    roadTint: '#2a303b',
    shoulderColor: '#c4ab82',
    accentHex: '#2ec5ff',
    chevronHex: '#f5b841',
    weather: 'NONE',
  },
  defaultRoadWidth: 26,
  shoulderWidth: 7,
  nodes: [
    { x: 0, y: 12, z: 0, bridge: true },
    { x: 0, y: 20, z: -300, bridge: true },
    { x: 90, y: 24, z: -600, bankDeg: 6 },
    { x: 320, y: 36, z: -760, bankDeg: 10 },
    { x: 580, y: 14, z: -640, bankDeg: 8 },
    { x: 700, y: 4, z: -360 },
    { x: 560, y: 6, z: -60, surface: 'COBBLE' },
    { x: 360, y: 18, z: 170, bankDeg: -6 },
    { x: 120, y: 10, z: 220 },
  ],
  ramps: [
    { id: 'gb_r1', splineDist: 360, lateralOffset: 6, width: 6.5, length: 15, type: 'BARREL_RIGHT', launchAngleDeg: 22, minEntrySpeedKmh: 95 },
    { id: 'gb_r2', splineDist: 980, lateralOffset: -5.5, width: 7.5, length: 16, type: 'FLAT_LAUNCH', launchAngleDeg: 19, minEntrySpeedKmh: 95 },
    { id: 'gb_r3', splineDist: 1640, lateralOffset: -6, width: 6.5, length: 15, type: 'BARREL_LEFT', launchAngleDeg: 23, minEntrySpeedKmh: 95 },
    { id: 'gb_r4', splineDist: 2280, lateralOffset: 4.5, width: 7.0, length: 14, type: 'FLAT_LAUNCH', launchAngleDeg: 20, minEntrySpeedKmh: 95 },
  ],
  surfaces: [
    { startDist: 180, endDist: 250, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
    { startDist: 1260, endDist: 1440, lateralMin: -13, lateralMax: -6, surface: 'OFFROAD' },
    { startDist: 1900, endDist: 1970, lateralMin: -3.5, lateralMax: 3.5, surface: 'BOOST_PAD' },
    { startDist: 2520, endDist: 2590, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
  ],
  bottles: [
    { id: 'gb_b1', splineDist: 520, lateralOffset: -3, tier: 'YELLOW' },
    { id: 'gb_b2', splineDist: 860, lateralOffset: 4, tier: 'BLUE' },
    { id: 'gb_b3', splineDist: 1360, lateralOffset: -9, tier: 'BLUE' },
    { id: 'gb_b4', splineDist: 1760, lateralOffset: 2, tier: 'YELLOW' },
    { id: 'gb_b5', splineDist: 2150, lateralOffset: -5, tier: 'BLUE' },
  ],
  propClusters: [
    { splineDist: 650, lateralOffset: 10, count: 4, kind: 'CONE' },
    { splineDist: 1180, lateralOffset: -10, count: 5, kind: 'CRATE' },
    { splineDist: 1820, lateralOffset: 9.5, count: 4, kind: 'BARRIER' },
    { splineDist: 2420, lateralOffset: -10, count: 4, kind: 'GLASS' },
  ],
  branches: [
    { id: 'gb_pier', name: 'Waterfront Pier', startDist: 1150, endDist: 1520, lateralShift: -8, elevationShift: 0, surface: 'COBBLE', label: 'PIER SHORTCUT', icon: 'SHORTCUT' },
  ],
  goldTimeMs: 74000,
  silverTimeMs: 84000,
  bronzeTimeMs: 96000,
  baseReward: 6500,
};
