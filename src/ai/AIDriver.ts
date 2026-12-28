/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState } from '../types/CarTypes';
import type { InputFrame } from '../types/InputTypes';
import type { AIDifficulty } from '../types/RaceTypes';
import type { SplineMath } from '../track/SplineMath';
import { clamp } from '../core/MathUtils';
import { computeRubberBandScale } from './RubberBanding';

export type BotArchetype = 'APEX_PRO' | 'STUNT_JUNKIE' | 'BRAWLER' | 'PACE_SETTER';

export class AIDriver {
  readonly archetype: BotArchetype;
  private targetLane: number;
  private laneTimer: number;
  private nitroCooldown = 2.0;

  constructor(index: number, private readonly difficulty: AIDifficulty) {
    const types: BotArchetype[] = ['APEX_PRO', 'STUNT_JUNKIE', 'BRAWLER', 'PACE_SETTER'];
    this.archetype = types[index % types.length];
    const startLanes = [-6.5, -2.5, 2.5, 6.5, -4.5, 4.5, 0];
    this.targetLane = startLanes[index % startLanes.length];
    this.laneTimer = 1.4 + index * 0.65;
  }

  computeInput(
    dt: number,
    self: CarRuntimeState,
    player: CarRuntimeState,
    track: SplineMath,
    totalRaceDist: number
  ): InputFrame {
    this.laneTimer -= dt;
    if (this.laneTimer <= 0) {
      this.laneTimer = 2.4 + Math.random() * 2.4;
      this.targetLane = (Math.random() * 2 - 1) * (track.def.defaultRoadWidth * 0.34);
    }

    const curr = track.getStationAt(self.splineDist);
    const ahead = track.getStationAt(self.splineDist + 48);

    // Stunt junkies seek ramps proactively
    if (this.archetype === 'STUNT_JUNKIE') {
      const ramp = track.def.ramps.find((r) => {
        const rd = r.splineDist * (track.totalLength / Math.max(1, track.def.lengthMetersHint));
        const delta = track.wrapDist(rd - self.splineDist);
        return delta > 20 && delta < 110;
      });
      if (ramp) this.targetLane = ramp.lateralOffset;
    }

    const steer = clamp((this.targetLane - self.lateralOffset) * 0.14 - ahead.curvature * 24, -1, 1);

    const diffBase =
      this.difficulty === 'LEGEND'
        ? 0.99
        : this.difficulty === 'PRO'
        ? 0.95
        : this.difficulty === 'NORMAL'
        ? 0.9
        : 0.84;

    const rb = computeRubberBandScale(self.totalProgress, player.totalProgress, totalRaceDist, this.difficulty);
    const throttle = clamp(diffBase * rb, 0.72, 1.0);

    const sharpCorner = Math.abs(curr.curvature) > 0.0045;
    const brakeHeld = sharpCorner && self.speedMps > 48;

    this.nitroCooldown -= dt;
    const nitroPressed =
      !sharpCorner && self.nitro > 45 && self.nitroTier === 'NONE' && this.nitroCooldown <= 0;
    const nitroDoubleTapped =
      !sharpCorner && self.nitro >= 99.5 && self.nitroTier === 'NONE' && this.nitroCooldown <= 0;

    if (nitroPressed || nitroDoubleTapped) {
      this.nitroCooldown = 4.2 + Math.random() * 3.0;
    }

    // Brawlers attempt 360 spin if player pulls right beside them
    let brakeDoubleTapped = false;
    if (
      this.archetype === 'BRAWLER' &&
      self.spin360Cooldown <= 0 &&
      Math.abs(self.splineDist - player.splineDist) < 4.5 &&
      Math.abs(self.lateralOffset - player.lateralOffset) < 2.3 &&
      Math.random() < 0.015
    ) {
      brakeDoubleTapped = true;
    }

    return {
      throttle,
      steer,
      brakeHeld,
      brakeDoubleTapped,
      nitroPressed,
      nitroDoubleTapped,
      routeSwipe: 0,
      cameraCyclePressed: false,
      pausePressed: false,
      resetPressed: false,
      overdriveHackPressed: false,
    };
  }
}
