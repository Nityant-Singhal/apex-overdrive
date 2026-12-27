/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CameraMode } from './RaceTypes';
import type { ControlMode } from './InputTypes';

export type PaintFinish = 'GLOSS' | 'METALLIC' | 'MATTE' | 'IRIDESCENT';
export type LiveryType = 'NONE' | 'CENTER_STRIPE' | 'SIDE_ACCENT' | 'CARBON_HOOD';

export interface CarCustomization {
  paint: string;
  finish: PaintFinish;
  rimColor: string;
  caliperColor: string;
  underglow: string;
  livery: LiveryType;
}

export interface PlayerSettings {
  controlMode: ControlMode;
  autoAccel: boolean;
  steerSensitivity: number; // 0.1 .. 1.0
  tiltMaxDeg: number;       // 15 .. 45
  cameraMode: CameraMode;
  graphicsQuality: 'AUTO' | 'HIGH' | 'MEDIUM' | 'LOW';
  sfxVolume: number;
  musicVolume: number;
  musicEnabled: boolean;
  stuntSlowMo: boolean;
  units: 'KMH' | 'MPH';
}

export interface PlayerProfile {
  schemaVersion: 1;
  playerName: string;
  credits: number;
  unlockedCarIds: string[];
  selectedCarId: string;
  selectedTrackId: string;
  upgrades: Record<string, { speed: number; accel: number; handling: number; nitro: number }>;
  customization: Record<string, CarCustomization>;
  careerFlags: Record<string, [boolean, boolean, boolean]>;
  bestTimes: Record<string, { timeMs: number; carId: string }>;
  hasSeenOnboarding: boolean;
  totalRaces: number;
  totalWins: number;
  totalKnockdowns: number;
  settings: PlayerSettings;
}
