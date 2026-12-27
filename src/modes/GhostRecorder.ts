/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState, NitroTier } from '../types/CarTypes';
import type { GhostFrame } from '../types/RaceTypes';

const DB_NAME = 'apex_overdrive_ghosts_v1';
const STORE_NAME = 'ghosts';
const SAMPLE_INTERVAL = 1 / 15; // 15 Hz quantized capture (~18.9 KB per 90s race!)

const TIERS: NitroTier[] = ['NONE', 'YELLOW', 'ORANGE', 'BLUE', 'SHOCKWAVE'];

/**
 * Packs each frame into 7 Int16 values (14 bytes/frame) as specified in Chapter 13.4.
 */
export class GhostRecorder {
  private values: number[] = [];
  private accum = 0;

  reset(): void {
    this.values = [];
    this.accum = 0;
  }

  sample(car: CarRuntimeState, dt: number): void {
    this.accum += dt;
    if (this.accum < SAMPLE_INTERVAL) return;
    this.accum -= SAMPLE_INTERVAL;

    const tierIdx = Math.max(0, TIERS.indexOf(car.nitroTier));
    const flags =
      (tierIdx & 0x7) |
      (car.isDrifting ? 0x8 : 0) |
      (car.spin360Timer > 0 || car.isFlatSpinning ? 0x10 : 0);

    this.values.push(
      Math.round(car.pos.x * 20),
      Math.round(car.pos.y * 20),
      Math.round(car.pos.z * 20),
      Math.round(car.heading * 5000),
      Math.round(car.pitch * 5000),
      Math.round(car.roll * 5000),
      flags
    );
  }

  exportPacked(): Int16Array {
    return new Int16Array(this.values);
  }

  static interpolate(packed: Int16Array | null, timeSec: number): GhostFrame | null {
    if (!packed || packed.length < 14) return null;
    const totalFrames = Math.floor(packed.length / 7);
    const f = timeSec * 15;
    const i0 = Math.min(totalFrames - 1, Math.floor(f));
    const i1 = Math.min(totalFrames - 1, i0 + 1);
    const t = f - Math.floor(f);

    const read = (idx: number) => {
      const o = idx * 7;
      return {
        x: packed[o] / 20,
        y: packed[o + 1] / 20,
        z: packed[o + 2] / 20,
        h: packed[o + 3] / 5000,
        p: packed[o + 4] / 5000,
        r: packed[o + 5] / 5000,
        flags: packed[o + 6],
      };
    };

    const a = read(i0);
    const b = read(i1);
    const l = (u: number, v: number) => u + (v - u) * t;
    return {
      pos: { x: l(a.x, b.x), y: l(a.y, b.y), z: l(a.z, b.z) },
      heading: l(a.h, b.h),
      pitch: l(a.p, b.p),
      roll: l(a.r, b.r),
      nitroTier: TIERS[a.flags & 0x7] ?? 'NONE',
      isDrifting: (a.flags & 0x8) !== 0,
      isSpinning: (a.flags & 0x10) !== 0,
    };
  }
}

function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function saveGhost(key: string, data: Int16Array): Promise<void> {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data.buffer, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function loadGhost(key: string): Promise<Int16Array | null> {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => {
      if (req.result instanceof ArrayBuffer) {
        resolve(new Int16Array(req.result));
      } else {
        resolve(null);
      }
    };
    req.onerror = () => resolve(null);
  });
}
