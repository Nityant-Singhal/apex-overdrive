/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../../types/TrackTypes';

export const GIZA_SANDS: TrackDefinition = {
  id: 'giza_sands',
  name: 'Giza Sands',
  region: 'Cairo Plateau',
  biome: 'giza_sands',
  lengthMetersHint: 3000,
  laps: 2,
  difficulty: 'ROOKIE',
  description: 'Blazing amber desert sunlight, colossal pyramid silhouettes, temple colonnade tunnels, and sandy Blue-Nitro bypasses.',
  palette: {
    skyTop: '#2c68a3',
    skyBottom: '#f0cfa0',
    horizonGlow: '#ffe7be',
    fogColor: '#cfa97a',
    fogDensity: 0.00055,
    groundColor: '#c99c61',
    ambientColor: '#ffebc9',
    ambientIntensity: 1.65,
    sunColor: '#fff2cc',
    sunIntensity: 2.7,
    sunPos: [280, 320, -140],
    roadTint: '#36302a',
    shoulderColor: '#d1a366',
    accentHex: '#f5b841',
    chevronHex: '#2ec5ff',
    weather: 'DUST',
  },
  defaultRoadWidth: 26,
  shoulderWidth: 9.5,
  nodes: [
    { x: 0, y: 2, z: 0 },
    { x: 40, y: 6, z: -340 },
    { x: 200, y: 16, z: -640, bankDeg: 6 },
    { x: 480, y: 22, z: -720, tunnel: true },
    { x: 740, y: 8, z: -500, bankDeg: 8 },
    { x: 760, y: 2, z: -180 },
    { x: 520, y: 10, z: 120, surface: 'OFFROAD' },
    { x: 260, y: 14, z: 260, bankDeg: -6 },
    { x: 60, y: 4, z: 200 },
  ],
  ramps: [
    { id: 'gz_r1', splineDist: 420, lateralOffset: -6, width: 7, length: 15, type: 'BARREL_LEFT', launchAngleDeg: 22, minEntrySpeedKmh: 95 },
    { id: 'gz_r2', splineDist: 1080, lateralOffset: 5.5, width: 8, length: 16, type: 'FLAT_LAUNCH', launchAngleDeg: 20, minEntrySpeedKmh: 95 },
    { id: 'gz_r3', splineDist: 1750, lateralOffset: 6.5, width: 6.8, length: 15, type: 'BARREL_RIGHT', launchAngleDeg: 23, minEntrySpeedKmh: 95 },
    { id: 'gz_r4', splineDist: 2380, lateralOffset: -4, width: 7.5, length: 15, type: 'FLAT_LAUNCH', launchAngleDeg: 18, minEntrySpeedKmh: 95 },
  ],
  surfaces: [
    { startDist: 220, endDist: 290, lateralMin: -4.5, lateralMax: 4.5, surface: 'BOOST_PAD' },
    { startDist: 820, endDist: 1020, lateralMin: 5, lateralMax: 14, surface: 'OFFROAD' },
    { startDist: 1980, endDist: 2220, lateralMin: -12, lateralMax: 12, surface: 'OFFROAD' },
    { startDist: 2660, endDist: 2730, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
  ],
  bottles: [
    { id: 'gz_b1', splineDist: 620, lateralOffset: 3, tier: 'YELLOW' },
    { id: 'gz_b2', splineDist: 920, lateralOffset: 9, tier: 'BLUE' },
    { id: 'gz_b3', splineDist: 1520, lateralOffset: -4, tier: 'BLUE' },
    { id: 'gz_b4', splineDist: 2100, lateralOffset: 0, tier: 'BLUE' },
    { id: 'gz_b5', splineDist: 2560, lateralOffset: 5, tier: 'YELLOW' },
  ],
  propClusters: [
    { splineDist: 700, lateralOffset: -10, count: 5, kind: 'CRATE' },
    { splineDist: 1380, lateralOffset: 10, count: 4, kind: 'BARRIER' },
    { splineDist: 2050, lateralOffset: -9, count: 5, kind: 'CRATE' },
  ],
  branches: [
    { id: 'gz_ruins', name: 'Oasis Ruins', startDist: 780, endDist: 1120, lateralShift: 8, elevationShift: 0, surface: 'OFFROAD', label: 'RUINS BYPASS', icon: 'BLUE_NITRO' },
  ],
  goldTimeMs: 78000,
  silverTimeMs: 89000,
  bronzeTimeMs: 102000,
  baseReward: 8500,
};
