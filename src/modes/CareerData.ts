/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { AIDifficulty, CareerEventDef, RaceMode } from '../types/RaceTypes';
import type { TimeOfDay } from '../types/TrackTypes';

const CHAPTERS: Array<{ num: number; name: string; cls: 'D' | 'C' | 'B' | 'A' | 'S'; diff: AIDifficulty; baseReward: number }> = [
  { num: 1, name: 'Class D Rookie', cls: 'D', diff: 'EASY', baseReward: 6500 },
  { num: 2, name: 'Class C Street', cls: 'C', diff: 'NORMAL', baseReward: 12000 },
  { num: 3, name: 'Class B World Tour', cls: 'B', diff: 'NORMAL', baseReward: 20000 },
  { num: 4, name: 'Class A Midnight', cls: 'A', diff: 'PRO', baseReward: 32000 },
  { num: 5, name: 'Class S Legends', cls: 'S', diff: 'LEGEND', baseReward: 50000 },
];

const TRACK_IDS = ['golden_bay', 'giza_sands', 'himalayan_ridge', 'neon_pudong', 'kyoto_harbor', 'alpine_nightfall'];
const MODES: RaceMode[] = ['CLASSIC', 'TIME_ATTACK', 'KNOCKDOWN_FRENZY', 'INTERCEPTOR_PURSUIT', 'SLIPSTREAM', 'CLASSIC'];
const TODS: TimeOfDay[] = ['SUNSET', 'DAY', 'DYNAMIC', 'NIGHT', 'SUNSET', 'DYNAMIC'];

export const CAREER_EVENTS: CareerEventDef[] = [];

for (const ch of CHAPTERS) {
  for (let i = 0; i < 6; i++) {
    const trackId = TRACK_IDS[(ch.num + i - 1) % TRACK_IDS.length];
    const mode = MODES[i];
    const reverse = i % 2 === 1;
    CAREER_EVENTS.push({
      id: `ch${ch.num}_e${i + 1}`,
      chapter: ch.num,
      chapterName: ch.name,
      title: `${ch.cls}-Series ${i + 1}: ${mode.replace('_', ' ')}`,
      trackId,
      mode,
      laps: mode === 'CLASSIC' && i === 5 ? 2 : mode === 'TIME_ATTACK' ? 1 : 2,
      reverse,
      difficulty: ch.diff,
      requiredClass: ch.cls,
      timeOfDay: TODS[(ch.num + i) % TODS.length],
      targetKnockdowns: mode === 'KNOCKDOWN_FRENZY' ? 4 + ch.num * 2 : undefined,
      flags: [
        mode === 'KNOCKDOWN_FRENZY' ? `Score ${4 + ch.num * 2} Knockdowns` : 'Finish 1st Place',
        'Perform 1+ Barrel Roll or 360°',
        '1+ Knockdown or 2 Near Misses',
      ],
      rewardCredits: Math.round(ch.baseReward * (1 + i * 0.14)),
    });
  }
}
