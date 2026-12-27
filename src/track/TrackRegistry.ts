/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { TrackDefinition } from '../types/TrackTypes';
import { GOLDEN_BAY } from './tracks/goldenBay';
import { GIZA_SANDS } from './tracks/gizaSands';
import { HIMALAYAN_RIDGE } from './tracks/himalayanRidge';
import { NEON_PUDONG } from './tracks/neonPudong';
import { KYOTO_HARBOR } from './tracks/kyotoHarbor';
import { ALPINE_NIGHTFALL } from './tracks/alpineNightfall';

export const TRACK_REGISTRY: TrackDefinition[] = [
  GOLDEN_BAY,
  GIZA_SANDS,
  HIMALAYAN_RIDGE,
  NEON_PUDONG,
  KYOTO_HARBOR,
  ALPINE_NIGHTFALL,
];

export function getTrackDefinition(id: string): TrackDefinition {
  return TRACK_REGISTRY.find((t) => t.id === id) ?? TRACK_REGISTRY[0];
}
