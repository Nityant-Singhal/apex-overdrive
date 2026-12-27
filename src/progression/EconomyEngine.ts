/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState } from '../types/CarTypes';
import type { RaceMode, RaceResultSummary } from '../types/RaceTypes';
import type { TrackDefinition } from '../types/TrackTypes';

export function computeRaceSummary(
  track: TrackDefinition,
  carId: string,
  player: CarRuntimeState,
  mode: RaceMode,
  reverse: boolean,
  position: number,
  totalCars: number,
  totalTimeMs: number,
  prevBestMs: number | undefined,
  careerEventId?: string,
  targetKnockdowns = 6
): RaceResultSummary {
  const medal: RaceResultSummary['medal'] =
    mode === 'TIME_ATTACK'
      ? totalTimeMs <= track.goldTimeMs
        ? 'GOLD'
        : totalTimeMs <= track.silverTimeMs
        ? 'SILVER'
        : totalTimeMs <= track.bronzeTimeMs
        ? 'BRONZE'
        : 'NONE'
      : position === 1
      ? 'GOLD'
      : position === 2
      ? 'SILVER'
      : position === 3
      ? 'BRONZE'
      : 'NONE';

  const posMult =
    mode === 'KNOCKDOWN_FRENZY'
      ? player.knockdownsScored >= targetKnockdowns ? 1.25 : 0.55
      : position === 1 ? 1.0 : position === 2 ? 0.72 : position === 3 ? 0.52 : 0.34;

  const baseCredits = Math.round(track.baseReward * posMult);
  const stuntBonusCredits = Math.round(
    player.totalBarrelRolls * 450 +
      player.totalFlatSpins * 320 +
      player.knockdownsScored * 600 +
      player.nearMissCount * 160 +
      player.propsSmashed * 45 +
      player.perfectNitroCount * 120 +
      player.shockwaveCount * 220
  );

  const f1 = position === 1 || (mode === 'KNOCKDOWN_FRENZY' && player.knockdownsScored >= targetKnockdowns);
  const f2 = player.totalBarrelRolls >= 1 || player.totalSpin360s >= 1;
  const f3 = player.knockdownsScored >= 1 || player.nearMissCount >= 2 || totalTimeMs <= track.silverTimeMs;
  const flagsEarned: [boolean, boolean, boolean] = [f1, f2, f3];
  const flagBonusCredits = flagsEarned.filter(Boolean).length * 750;

  return {
    trackId: track.id,
    carId,
    mode,
    reverse,
    careerEventId,
    position,
    totalCars,
    totalTimeMs: Math.round(totalTimeMs),
    bestLapMs: Math.round(player.bestLapMs === Infinity ? totalTimeMs : player.bestLapMs),
    topSpeedKmh: Math.round(player.maxSpeedHitKmh),
    knockdowns: player.knockdownsScored,
    barrelRolls: player.totalBarrelRolls,
    flatSpins: player.totalFlatSpins,
    spin360s: player.totalSpin360s,
    perfectNitros: player.perfectNitroCount,
    shockwaves: player.shockwaveCount,
    nearMisses: player.nearMissCount,
    propsSmashed: player.propsSmashed,
    driftDistanceM: Math.round(player.driftDistanceM),
    baseCredits,
    stuntBonusCredits,
    flagBonusCredits,
    totalCredits: baseCredits + stuntBonusCredits + flagBonusCredits,
    medal,
    flagsEarned,
    isNewBestTime: prevBestMs === undefined || totalTimeMs < prevBestMs,
    objectiveMet: f1,
  };
}
