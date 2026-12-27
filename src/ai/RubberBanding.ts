/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { AIDifficulty } from '../types/RaceTypes';
import { clamp } from '../core/MathUtils';

export function computeRubberBandScale(
  botTotalProgress: number,
  playerTotalProgress: number,
  totalRaceDist: number,
  difficulty: AIDifficulty
): number {
  // Never cheat unfairly in the final 250m!
  if (totalRaceDist - playerTotalProgress < 250) {
    return 1.0;
  }

  const gapM = botTotalProgress - playerTotalProgress;
  const maxBoost = difficulty === 'LEGEND' ? 1.1 : difficulty === 'PRO' ? 1.08 : 1.05;
  const minSlow = difficulty === 'EASY' ? 0.85 : 0.9;

  if (gapM > 140) {
    return clamp(1.0 - (gapM - 140) / 400, minSlow, 1.0);
  }
  if (gapM < -120) {
    return clamp(1.0 + (-gapM - 120) / 400, 1.0, maxBoost);
  }
  return 1.0;
}
