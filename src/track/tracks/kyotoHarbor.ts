/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../../types/TrackTypes';

export const KYOTO_HARBOR: TrackDefinition = {
  id: 'kyoto_harbor',
  name: 'Kyoto Harbor',
  region: 'Kansai Docklands',
  biome: 'kyoto_harbor',
  lengthMetersHint: 2600,
  laps: 2,
  difficulty: 'MASTER',
  description: 'Soft twilight cherry-blossom S-curves, drifting sakura petals, industrial dock cranes, and freighter ramp leaps.',
  palette: {
    skyTop: '#2c3457',
    skyBottom: '#d99aa8',
    horizonGlow: '#f7d2da',
    fogColor: '#8d6f82',
    fogDensity: 0.00068,
    groundColor: '#1f2b3a',
    ambientColor: '#ebd4dc',
    ambientIntensity: 1.45,
    sunColor: '#ffe0cc',
    sunIntensity: 2.1,
    sunPos: [260, 140, -220],
    roadTint: '#292d36',
    shoulderColor: '#4e4b52',
    accentHex: '#e88ca5',
    chevronHex: '#f5b841',
    weather: 'PETALS',
  },
  defaultRoadWidth: 25,
  shoulderWidth: 7,
  nodes: [
    { x: 0, y: 4, z: 0 },
    { x: -20, y: 8, z: -260, bankDeg: -6 },
    { x: 110, y: 12, z: -520, bankDeg: 8 },
    { x: 340, y: 16, z: -580, surface: 'COBBLE' },
    { x: 560, y: 10, z: -420, bankDeg: 10 },
    { x: 540, y: 4, z: -120, bridge: true },
    { x: 340, y: 12, z: 90, bankDeg: -8 },
    { x: 160, y: 8, z: 200 },
    { x: 20, y: 4, z: 160 },
  ],
  ramps: [
    { id: 'kh_r1', splineDist: 340, lateralOffset: 5, width: 6.5, length: 14, type: 'BARREL_RIGHT', launchAngleDeg: 22, minEntrySpeedKmh: 95 },
    { id: 'kh_r2', splineDist: 960, lateralOffset: -5, width: 7.2, length: 15, type: 'FLAT_LAUNCH', launchAngleDeg: 20, minEntrySpeedKmh: 95 },
    { id: 'kh_r3', splineDist: 1620, lateralOffset: -5.5, width: 6.5, length: 15, type: 'BARREL_LEFT', launchAngleDeg: 23, minEntrySpeedKmh: 95 },
    { id: 'kh_r4', splineDist: 2120, lateralOffset: 4.5, width: 6.8, length: 14, type: 'FLAT_LAUNCH', launchAngleDeg: 19, minEntrySpeedKmh: 95 },
  ],
  surfaces: [
    { startDist: 160, endDist: 225, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
    { startDist: 1220, endDist: 1380, lateralMin: -12, lateralMax: -5, surface: 'COBBLE' },
    { startDist: 1840, endDist: 1905, lateralMin: -4, lateralMax: 4, surface: 'BOOST_PAD' },
  ],
  bottles: [
    { id: 'kh_b1', splineDist: 490, lateralOffset: -3, tier: 'BLUE' },
    { id: 'kh_b2', splineDist: 1120, lateralOffset: 4, tier: 'YELLOW' },
    { id: 'kh_b3', splineDist: 1460, lateralOffset: -3, tier: 'BLUE' },
    { id: 'kh_b4', splineDist: 2000, lateralOffset: 2, tier: 'BLUE' },
  ],
  propClusters: [
    { splineDist: 620, lateralOffset: 9.5, count: 4, kind: 'CRATE' },
    { splineDist: 1290, lateralOffset: 9.5, count: 4, kind: 'CRATE' },
    { splineDist: 1780, lateralOffset: -9.5, count: 4, kind: 'CONE' },
  ],
  branches: [
    { id: 'kh_dock', name: 'Container Alley', startDist: 1160, endDist: 1480, lateralShift: -7, elevationShift: 0, surface: 'COBBLE', label: 'DOCK ALLEY', icon: 'SHORTCUT' },
  ],
  goldTimeMs: 71000,
  silverTimeMs: 81000,
  bronzeTimeMs: 92000,
  baseReward: 18000,
};
