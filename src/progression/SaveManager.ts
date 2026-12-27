/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import { CAR_CATALOG, defaultCustomization, defaultUpgrades, getCarSpec, getUpgradeCost } from '../vehicles/CarCatalog';
import type { CarCustomization, PlayerProfile, PlayerSettings } from '../types/SaveTypes';
import type { UpgradeLevels } from '../types/CarTypes';

const SAVE_KEY = 'apex_overdrive_save_v1';

export function createDefaultProfile(): PlayerProfile {
  const starter = CAR_CATALOG[0];
  return {
    schemaVersion: 1,
    playerName: 'APEX PILOT',
    credits: 12000,
    unlockedCarIds: [starter.id],
    selectedCarId: starter.id,
    selectedTrackId: 'golden_bay',
    upgrades: { [starter.id]: defaultUpgrades() },
    customization: { [starter.id]: defaultCustomization(starter) },
    careerFlags: {},
    bestTimes: {},
    hasSeenOnboarding: false,
    totalRaces: 0,
    totalWins: 0,
    totalKnockdowns: 0,
    settings: {
      controlMode: 'MANUAL_KEYS',
      autoAccel: true,
      steerSensitivity: 0.55,
      tiltMaxDeg: 28,
      cameraMode: 'ACTION',
      graphicsQuality: 'AUTO',
      sfxVolume: 0.85,
      musicVolume: 0.35,
      musicEnabled: true,
      stuntSlowMo: true,
      units: 'KMH',
    },
  };
}

export class SaveManager {
  profile: PlayerProfile;

  constructor() {
    this.profile = this.load();
  }

  private load(): PlayerProfile {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SAVE_KEY) : null;
      if (!raw) return createDefaultProfile();
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      if (parsed.schemaVersion !== 1) return createDefaultProfile();
      const def = createDefaultProfile();
      return {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings ?? {}) },
      };
    } catch {
      return createDefaultProfile();
    }
  }

  save(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.profile));
      }
    } catch {
      // ignore quota errors
    }
  }

  buyCar(carId: string): boolean {
    if (this.profile.unlockedCarIds.includes(carId)) return false;
    const spec = CAR_CATALOG.find((c) => c.id === carId);
    if (!spec || this.profile.credits < spec.unlockCost) return false;
    this.profile.credits -= spec.unlockCost;
    this.profile.unlockedCarIds.push(carId);
    this.profile.selectedCarId = carId;
    this.profile.upgrades[carId] = this.profile.upgrades[carId] ?? defaultUpgrades();
    this.profile.customization[carId] = this.profile.customization[carId] ?? defaultCustomization(spec);
    this.save();
    return true;
  }

  selectCar(carId: string): void {
    if (!this.profile.unlockedCarIds.includes(carId)) return;
    this.profile.selectedCarId = carId;
    this.save();
  }

  getUpgrades(carId: string): UpgradeLevels {
    return this.profile.upgrades[carId] ?? defaultUpgrades();
  }

  upgradeStat(carId: string, stat: keyof UpgradeLevels): boolean {
    if (!this.profile.unlockedCarIds.includes(carId)) return false;
    const spec = getCarSpec(carId);
    const cur = this.getUpgrades(carId);
    const lvl = cur[stat];
    if (lvl >= 8) return false;
    const cost = getUpgradeCost(spec, lvl);
    if (this.profile.credits < cost) return false;
    this.profile.credits -= cost;
    this.profile.upgrades[carId] = { ...cur, [stat]: lvl + 1 };
    this.save();
    return true;
  }

  getCustomization(carId: string): CarCustomization {
    return this.profile.customization[carId] ?? defaultCustomization(getCarSpec(carId));
  }

  setCustomization(carId: string, patch: Partial<CarCustomization>): void {
    this.profile.customization[carId] = { ...this.getCustomization(carId), ...patch };
    this.save();
  }

  updateSettings(patch: Partial<PlayerSettings>): void {
    this.profile.settings = { ...this.profile.settings, ...patch };
    this.save();
  }

  exportSaveCode(): string {
    const json = JSON.stringify(this.profile);
    return btoa(unescape(encodeURIComponent(json)));
  }

  importSaveCode(code: string): boolean {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const parsed = JSON.parse(json) as Partial<PlayerProfile>;
      if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.unlockedCarIds)) return false;
      const def = createDefaultProfile();
      this.profile = { ...def, ...parsed, settings: { ...def.settings, ...(parsed.settings ?? {}) } };
      this.save();
      return true;
    } catch {
      return false;
    }
  }

  reset(): void {
    this.profile = createDefaultProfile();
    this.save();
  }
}
