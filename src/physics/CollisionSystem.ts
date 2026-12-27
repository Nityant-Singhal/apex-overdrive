/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState, EffectiveCarStats } from '../types/CarTypes';
import { addNitro } from './NitroSystem';
import { triggerWreck, type TrackQueryAPI } from './VehiclePhysics';

export function getCombatTier(car: CarRuntimeState): number {
  if (car.nitroTier === 'SHOCKWAVE') return 5;
  if (car.spin360Timer > 0 || car.isFlatSpinning) return 4;
  if (car.nitroTier === 'ORANGE' || car.nitroTier === 'BLUE') return 3;
  if (car.nitroTier === 'YELLOW') return 2;
  return 1;
}

export interface KnockdownResult {
  attackerId: string;
  victimId: string;
  via360: boolean;
}

export function resolveWallInteraction(
  car: CarRuntimeState,
  track: TrackQueryAPI,
  dt: number
): { scraping: boolean; heavySlam: boolean; wrecked: boolean } {
  if (car.wreckTimer > 0) return { scraping: false, heavySlam: false, wrecked: false };

  const st = track.getStationAt(car.splineDist);
  const maxLat = st.roadWidth * 0.5 + track.getShoulderWidth() - 1.35;
  car.wallScraping = false;
  car.wallScrapeSide = 0;

  if (Math.abs(car.lateralOffset) <= maxLat) {
    return { scraping: false, heavySlam: false, wrecked: false };
  }

  const side: -1 | 1 = car.lateralOffset > 0 ? 1 : -1;
  car.lateralOffset = side * maxLat;
  car.wallScraping = true;
  car.wallScrapeSide = side;

  const incidenceRad = Math.abs(Math.atan2(car.lateralVel, Math.max(10, car.speedMps)));
  const incidenceDeg = (incidenceRad * 180) / Math.PI;

  // Case C: Fatal head-on crash (>= 62° at > 36 m/s, unless Shockwave protects!)
  if (incidenceDeg >= 62 && car.speedMps > 36 && car.nitroTier !== 'SHOCKWAVE') {
    triggerWreck(car);
    return { scraping: false, heavySlam: true, wrecked: true };
  }

  // Case B: Heavy slam (38°..62°)
  if (incidenceDeg >= 38) {
    car.lateralVel = -side * 6.5;
    car.speedMps *= 0.72;
    return { scraping: false, heavySlam: true, wrecked: false };
  }

  // Case A: Shallow Scrape / Classic Wallride (<38°)
  if (Math.sign(car.lateralVel) === side) {
    car.lateralVel = -side * 1.4;
  }
  car.speedMps *= Math.max(0.85, 1 - 0.14 * dt);
  return { scraping: car.speedMps > 14, heavySlam: false, wrecked: false };
}

export function resolveCarCollisions(
  cars: CarRuntimeState[],
  statsMap: Map<string, EffectiveCarStats>,
  track: TrackQueryAPI
): KnockdownResult[] {
  const knockdowns: KnockdownResult[] = [];
  const len = track.totalLength;

  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      if (a.wreckTimer > 0 || b.wreckTimer > 0) continue;
      if (Math.abs(a.pos.y - b.pos.y) > 2.6) continue;

      let dDist = a.splineDist - b.splineDist;
      if (dDist > len * 0.5) dDist -= len;
      if (dDist < -len * 0.5) dDist += len;

      const aExtra = a.spin360Timer > 0 ? 0.85 : 0;
      const bExtra = b.spin360Timer > 0 ? 0.85 : 0;
      const latReach = 2.6 + Math.max(aExtra, bExtra);
      const dLat = a.lateralOffset - b.lateralOffset;

      if (Math.abs(dDist) < 4.8 && Math.abs(dLat) < latReach) {
        let aTier = getCombatTier(a);
        let bTier = getCombatTier(b);

        // Tier 3/2 require speed advantage to score knockdown
        const speedDiffKmh = (a.speedMps - b.speedMps) * 3.6;
        if (aTier === 3 && speedDiffKmh < 25) aTier = 1;
        if (aTier === 2 && speedDiffKmh < 40) aTier = 1;
        if (bTier === 3 && -speedDiffKmh < 25) bTier = 1;
        if (bTier === 2 && -speedDiffKmh < 40) bTier = 1;

        if (aTier > bTier && b.invulnTimer <= 0) {
          triggerWreck(b);
          const via360 = a.spin360Timer > 0 || a.isFlatSpinning;
          a.knockdownsScored += 1;
          addNitro(a, via360 ? 35 : 22);
          knockdowns.push({ attackerId: a.id, victimId: b.id, via360 });
          continue;
        }
        if (bTier > aTier && a.invulnTimer <= 0) {
          triggerWreck(a);
          const via360 = b.spin360Timer > 0 || b.isFlatSpinning;
          b.knockdownsScored += 1;
          addNitro(b, via360 ? 35 : 22);
          knockdowns.push({ attackerId: b.id, victimId: a.id, via360 });
          continue;
        }

        // Equal tier: elastic arcade shoulder check weighted by massKg
        const aMass = statsMap.get(a.id)?.massKg ?? 1400;
        const bMass = statsMap.get(b.id)?.massKg ?? 1400;
        const totalM = aMass + bMass;
        const pushSign = dLat >= 0 ? 1 : -1;
        const overlap = latReach - Math.abs(dLat);
        a.lateralOffset += pushSign * overlap * (bMass / totalM) * 0.9;
        b.lateralOffset -= pushSign * overlap * (aMass / totalM) * 0.9;
        a.lateralVel += pushSign * 7.5 * (bMass / totalM);
        b.lateralVel -= pushSign * 7.5 * (aMass / totalM);
      }
    }
  }

  return knockdowns;
}
