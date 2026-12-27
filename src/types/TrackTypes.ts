/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { SurfaceType, Vec3 } from './CarTypes';

export type TrackBiome =
  | 'golden_bay'
  | 'giza_sands'
  | 'himalayan_ridge'
  | 'neon_pudong'
  | 'kyoto_harbor'
  | 'alpine_nightfall';

export type TimeOfDay = 'DAY' | 'SUNSET' | 'NIGHT' | 'DYNAMIC';

export interface SplineNode {
  x: number;
  y: number;
  z: number;
  bankDeg?: number;
  roadWidth?: number;
  tunnel?: boolean;
  bridge?: boolean;
  surface?: SurfaceType;
}

export interface RampDef {
  id: string;
  splineDist: number;
  lateralOffset: number;
  width: number;
  length: number;
  type: 'FLAT_LAUNCH' | 'BARREL_LEFT' | 'BARREL_RIGHT' | 'SPLIT_JUMP';
  launchAngleDeg: number;
  minEntrySpeedKmh: number;
}

export interface SurfaceZoneDef {
  startDist: number;
  endDist: number;
  lateralMin: number;
  lateralMax: number;
  surface: SurfaceType;
}

export interface BottleDef {
  id: string;
  splineDist: number;
  lateralOffset: number;
  tier: 'YELLOW' | 'BLUE';
}

export interface PropClusterDef {
  splineDist: number;
  lateralOffset: number;
  count: number;
  kind: 'CRATE' | 'CONE' | 'BARRIER' | 'GLASS';
}

export interface BranchDef {
  id: string;
  name: string;
  startDist: number;
  endDist: number;
  lateralShift: number;
  elevationShift: number;
  surface: SurfaceType;
  label: string;
  icon: 'RAMP' | 'BARREL' | 'BLUE_NITRO' | 'SHORTCUT' | 'MAIN_LINE';
}

export interface TrackPalette {
  skyTop: string;
  skyBottom: string;
  horizonGlow: string;
  fogColor: string;
  fogDensity: number;
  groundColor: string;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  roadTint: string;
  shoulderColor: string;
  accentHex: string;
  chevronHex: string;
  weather: 'NONE' | 'SNOW' | 'RAIN' | 'PETALS' | 'DUST' | 'AURORA';
}

export interface TrackDefinition {
  id: string;
  name: string;
  region: string;
  biome: TrackBiome;
  lengthMetersHint: number;
  laps: number;
  difficulty: 'ROOKIE' | 'PRO' | 'MASTER' | 'LEGEND';
  description: string;
  palette: TrackPalette;
  defaultRoadWidth: number;
  shoulderWidth: number;
  nodes: SplineNode[];
  ramps: RampDef[];
  surfaces: SurfaceZoneDef[];
  bottles: BottleDef[];
  propClusters: PropClusterDef[];
  branches: BranchDef[];
  goldTimeMs: number;
  silverTimeMs: number;
  bronzeTimeMs: number;
  baseReward: number;
}

export interface SplineStation {
  dist: number;
  pos: Vec3;
  tangent: Vec3;
  right: Vec3;
  up: Vec3;
  bankRad: number;
  roadWidth: number;
  curvature: number;
  tunnel: boolean;
  bridge: boolean;
  surface: SurfaceType;
}

export interface TouchDriveOption {
  id: string;
  label: string;
  icon: 'RAMP' | 'BARREL' | 'BLUE_NITRO' | 'SHORTCUT' | 'MAIN_LINE';
  targetDist: number;
  targetLateral: number;
  worldPos: Vec3;
}

export interface TouchDriveCluster {
  triggerDist: number;
  endDist: number;
  options: TouchDriveOption[];
}
