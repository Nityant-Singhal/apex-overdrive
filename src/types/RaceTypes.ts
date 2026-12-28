/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { NitroTier, Vec3 } from './CarTypes';
import type { TimeOfDay, TouchDriveOption } from './TrackTypes';

export type RaceMode =
  | 'CLASSIC'
  | 'TIME_ATTACK'
  | 'KNOCKDOWN_FRENZY'
  | 'INTERCEPTOR_PURSUIT'
  | 'SLIPSTREAM';

export type AIDifficulty = 'EASY' | 'NORMAL' | 'PRO' | 'LEGEND';

export type CameraMode = 'ACTION' | 'STEADY' | 'CLOSE' | 'HOOD';

export type RacePhase = 'IDLE' | 'PRE_RACE' | 'COUNTDOWN' | 'RACING' | 'PAUSED' | 'FINISHED';

export interface RaceLaunchParams {
  trackId: string;
  carId: string;
  mode: RaceMode;
  laps: number;
  reverse: boolean;
  difficulty: AIDifficulty;
  timeOfDay: TimeOfDay;
  careerEventId?: string;
}

export interface CalloutEvent {
  id: number;
  label: string;
  sublabel?: string;
  points?: number;
  nitroGain?: number;
  tone: 'gold' | 'cyan' | 'orange' | 'crimson' | 'emerald';
}

export interface ProjectedTouchOption {
  option: TouchDriveOption;
  screenX: number; // 0..1 viewport fraction
  selected: boolean;
}

export interface HudTelemetry {
  phase: RacePhase;
  mode: RaceMode;
  speedKmh: number;
  displayUnit: 'KMH' | 'MPH';
  position: number;
  totalCars: number;
  lap: number;
  totalLaps: number;
  progressPct: number; // 0..100
  raceTimeMs: number;
  timeRemainingSec: number; // Used by Knockdown Frenzy & Interceptor Pursuit
  countdown: number;        // 3..2..1..0
  nitro: number;            // 0..100
  nitroTier: NitroTier;
  perfectZoneStart: number;
  perfectZoneEnd: number;
  perfectWindowActive: boolean;
  shockwaveReady: boolean;
  isDrifting: boolean;
  driftScore: number;
  isOffroad: boolean;
  inSlipstream: boolean;
  wrecked: boolean;
  knockdowns: number;
  targetKnockdowns: number;
  barrelRolls: number;
  flatSpins: number;
  nearMisses: number;
  activeCallout: CalloutEvent | null;
  minimapPoints: Array<{ x: number; z: number }>;
  racerDots: Array<{ x: number; z: number; isPlayer: boolean; isInterceptor?: boolean; color: string }>;
  touchDriveOptions: ProjectedTouchOption[];
  timeOfDayLabel: string;
  cameraMode: CameraMode;
  fps: number;
  overdriveHackActive: boolean;
}

export interface RaceResultSummary {
  trackId: string;
  carId: string;
  mode: RaceMode;
  reverse: boolean;
  careerEventId?: string;
  position: number;
  totalCars: number;
  totalTimeMs: number;
  bestLapMs: number;
  topSpeedKmh: number;
  knockdowns: number;
  barrelRolls: number;
  flatSpins: number;
  spin360s: number;
  perfectNitros: number;
  shockwaves: number;
  nearMisses: number;
  propsSmashed: number;
  driftDistanceM: number;
  baseCredits: number;
  stuntBonusCredits: number;
  flagBonusCredits: number;
  totalCredits: number;
  medal: 'GOLD' | 'SILVER' | 'BRONZE' | 'NONE';
  flagsEarned: [boolean, boolean, boolean];
  isNewBestTime: boolean;
  objectiveMet: boolean;
}

export interface GhostFrame {
  pos: Vec3;
  heading: number;
  pitch: number;
  roll: number;
  nitroTier: NitroTier;
  isDrifting: boolean;
  isSpinning: boolean;
}

export interface CareerEventDef {
  id: string;
  chapter: number;
  chapterName: string;
  title: string;
  trackId: string;
  mode: RaceMode;
  laps: number;
  reverse: boolean;
  difficulty: AIDifficulty;
  requiredClass: 'D' | 'C' | 'B' | 'A' | 'S';
  timeOfDay: TimeOfDay;
  targetKnockdowns?: number;
  flags: [string, string, string];
  rewardCredits: number;
}
