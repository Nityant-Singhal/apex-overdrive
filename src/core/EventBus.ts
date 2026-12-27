/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { NitroTier } from '../types/CarTypes';
import type { CalloutEvent } from '../types/RaceTypes';

export interface CoreEventMap {
  callout: CalloutEvent;
  nitroTierChange: { isPlayer: boolean; prev: NitroTier; next: NitroTier };
  perfectNitro: { isPlayer: boolean };
  shockwaveStart: { isPlayer: boolean };
  knockdown: { attackerId: string; victimId: string; via360: boolean; playerAttacked: boolean; playerWrecked: boolean };
  wreck: { carId: string; isPlayer: boolean };
  rampLaunch: { carId: string; isPlayer: boolean; isBarrel: boolean };
  barrelRoll: { carId: string; isPlayer: boolean; count: number };
  flatSpin: { carId: string; isPlayer: boolean; count: number };
  spin360: { carId: string; isPlayer: boolean };
  landing: { carId: string; isPlayer: boolean; hard: boolean };
  bottlePickup: { carId: string; isPlayer: boolean; tier: 'YELLOW' | 'BLUE' };
  propSmash: { carId: string; isPlayer: boolean };
  nearMiss: { isPlayer: boolean };
  wallScrape: { isPlayer: boolean; intensity: number };
  gearShift: { gear: number };
  countdown: { value: number };
  lapComplete: { lap: number; totalLaps: number; isFinalLap: boolean };
  uiClick: void;
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private map = new Map<keyof CoreEventMap, Set<Handler<never>>>();

  on<K extends keyof CoreEventMap>(event: K, fn: Handler<CoreEventMap[K]>): () => void {
    let set = this.map.get(event);
    if (!set) {
      set = new Set();
      this.map.set(event, set);
    }
    set.add(fn as Handler<never>);
    return () => set?.delete(fn as Handler<never>);
  }

  emit<K extends keyof CoreEventMap>(event: K, payload: CoreEventMap[K]): void {
    const set = this.map.get(event);
    if (!set) return;
    for (const fn of set) {
      (fn as Handler<CoreEventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.map.clear();
  }
}
