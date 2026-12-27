/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import { ACCENT_PRESETS, CAR_CATALOG, PAINT_PRESETS, classColor, computeEffectiveStats, getCarSpec, getUpgradeCost } from '../vehicles/CarCatalog';
import { TRACK_REGISTRY, getTrackDefinition } from '../track/TrackRegistry';
import { CAREER_EVENTS } from '../modes/CareerData';
import type { RaceDirector } from '../modes/RaceDirector';
import type { AIDifficulty, RaceLaunchParams, RaceMode, RaceResultSummary } from '../types/RaceTypes';
import type { TimeOfDay } from '../types/TrackTypes';
import type { UpgradeLevels } from '../types/CarTypes';
import type { LiveryType, PaintFinish } from '../types/SaveTypes';
import { HUDRenderer } from './HUDRenderer';
import { CREATOR_ATTRIBUTION } from '../core/CreatorAttribution';

type Screen = 'INTRO' | 'MENU' | 'GARAGE' | 'QUICK_RACE' | 'CAREER' | 'SETTINGS' | 'ONBOARDING' | 'PAUSE' | 'RESULTS';

function fmtMs(ms: number): string {
  const s = Math.max(0, ms / 1000);
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((ms % 1000) / 10)).padStart(2, '0')}`;
}

export class UIManager {
  private layer: HTMLElement;
  private hud: HUDRenderer;
  private rotateGuard: HTMLElement;
  private screen: Screen = 'INTRO';
  private garageIdx = 0;
  private garageTab: 'UPGRADES' | 'SPECS' | 'CUSTOMIZE' = 'UPGRADES';
  private quickMode: RaceMode = 'CLASSIC';
  private quickTod: TimeOfDay = 'SUNSET';
  private quickDiff: AIDifficulty = 'NORMAL';
  private quickReverse = false;
  private quickLaps = 2;
  private careerChapter = 1;
  private lastLaunch: RaceLaunchParams | null = null;
  private lastSummary: RaceResultSummary | null = null;

  constructor(private readonly root: HTMLElement, private readonly director: RaceDirector) {
    this.layer = document.createElement('div');
    this.root.appendChild(this.layer);

    this.rotateGuard = document.createElement('div');
    this.rotateGuard.className = 'rotate-guard';
    this.rotateGuard.innerHTML = `<div><div class="display-title gold" style="font-size:28px;">ROTATE DEVICE</div><p style="color:#cbd5e1;font-size:14px;">APEX OVERDRIVE races best in landscape orientation.</p></div>`;
    this.root.appendChild(this.rotateGuard);

    this.hud = new HUDRenderer(this.root, this.director, () => this.openPause());

    this.director.onTelemetry = (t) => {
      if (t.phase === 'PAUSED' && this.screen !== 'PAUSE') {
        this.openPause();
        return;
      }
      if (t.phase === 'RACING' || t.phase === 'COUNTDOWN') {
        this.hud.show();
        this.hud.render(t);
      }
    };

    this.director.onRaceFinish = (summary) => {
      this.lastSummary = summary;
      this.hud.hide();
      this.rotateGuard.classList.remove('racing-only');
      this.screen = 'RESULTS';
      this.renderScreen();
    };

    this.garageIdx = Math.max(0, CAR_CATALOG.findIndex((c) => c.id === this.director.saves.profile.selectedCarId));
    this.renderScreen();
  }

  private clickSfx(): void {
    this.director.audio.unlock();
    this.director.audio.sfx?.playUiClick(this.director.audio.sfxVol);
  }

  private openPause(): void {
    this.director.setPaused(true);
    this.screen = 'PAUSE';
    this.renderScreen();
  }

  private launch(params: RaceLaunchParams): void {
    this.lastLaunch = params;
    this.layer.innerHTML = '';
    this.screen = 'MENU'; // hidden behind HUD
    this.rotateGuard.classList.add('racing-only');
    this.hud.show();
    void this.director.launchRace(params);
    // Optional Screen Wake Lock on mobile
    try { void (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<unknown> } }).wakeLock?.request('screen'); } catch { /* ignore */ }
  }

  private renderScreen(): void {
    this.hud.hide();
    switch (this.screen) {
      case 'INTRO': return this.renderIntro();
      case 'MENU': return this.renderMenu();
      case 'GARAGE': return this.renderGarage();
      case 'QUICK_RACE': return this.renderQuickRace();
      case 'CAREER': return this.renderCareer();
      case 'SETTINGS': return this.renderSettings();
      case 'ONBOARDING': return this.renderOnboarding();
      case 'PAUSE': return this.renderPause();
      case 'RESULTS': return this.renderResults();
    }
  }

  private renderIntro(): void {
    this.layer.innerHTML = `
      <div class="intro-screen pointer">
        <div class="intro-bar top">
          <span>${CREATOR_ATTRIBUTION.credit.toUpperCase()}</span>
          <button class="btn" id="skip-intro">SKIP</button>
        </div>
        <div class="intro-center">
          <div class="intro-kicker">SUB-100 MB CROSS-PLATFORM WEBGL / PWA</div>
          <h1 class="display-title intro-logo">APEX<br/><span>OVERDRIVE</span></h1>
          <p class="intro-sub">
            12 Hypercars • 6 Global Circuits • 4-Tier Nitro & Shockwave • 360° Knockdowns •
            TouchDrive & Manual • Offline PWA
          </p>
          <button class="btn btn-primary skew" id="enter-btn" style="padding:14px 40px;font-size:14px;">
            <span class="unskew" style="display:inline-block;">ENTER PADDOCK ▶</span>
          </button>
        </div>
        <div class="intro-bar bot">
          <span>WEBGL2 • 60 HZ ARCADE SOLVER</span>
          <span>${CREATOR_ATTRIBUTION.notice.toUpperCase()}</span>
        </div>
      </div>
    `;
    const go = () => {
      this.clickSfx();
      if (!this.director.saves.profile.hasSeenOnboarding) {
        this.screen = 'ONBOARDING';
      } else {
        this.screen = 'MENU';
      }
      this.renderScreen();
    };
    this.layer.querySelector('#enter-btn')?.addEventListener('click', go);
    this.layer.querySelector('#skip-intro')?.addEventListener('click', go);
  }

  private renderMenu(): void {
    const p = this.director.saves.profile;
    const car = getCarSpec(p.selectedCarId);
    const stats = computeEffectiveStats(car, this.director.saves.getUpgrades(car.id));
    const tr = getTrackDefinition(p.selectedTrackId);
    this.director.showGarage(car.id, false);

    this.layer.innerHTML = `
      <div class="menu-shell">
        <div class="topbar pointer">
          <div style="display:flex;gap:8px;align-items:center;">
            <div class="glass pill"><span class="display-title gold">APEX</span><span>|</span><span>${CREATOR_ATTRIBUTION.credit.toUpperCase()}</span></div>
            <div class="glass pill"><span class="gold">${p.totalWins} WINS</span><span>•</span><span>${p.totalKnockdowns} KO</span></div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <div class="glass pill" style="border-color:rgba(229,184,105,0.4)"><span class="gold">CR ${p.credits.toLocaleString()}</span></div>
            <button class="btn glass" id="btn-help">?</button>
            <button class="btn glass" id="btn-settings">SETTINGS</button>
          </div>
        </div>

        <div class="menu-bottom">
          <div>
            <div class="gold" style="font-size:11px;font-weight:800;letter-spacing:0.3em;margin-bottom:6px;">
              ACTIVE: ${tr.name.toUpperCase()} • ${p.settings.controlMode.replace('_', ' ')}
            </div>
            <h1 class="display-title" style="margin:0;font-size:clamp(38px,6vw,64px);">
              APEX <span class="gold">OVERDRIVE</span>
            </h1>
            <div class="glass pill pointer" style="margin-top:14px;">
              <span style="padding:2px 8px;background:${classColor(car.carClass)};color:#0a0e18;font-weight:900;">${car.carClass}</span>
              <span style="font-weight:900;">${car.name}</span>
              <span style="color:#9aa6b8;">RANK ${stats.rank}</span>
            </div>
          </div>

          <div class="menu-actions pointer">
            <button class="btn btn-primary skew" id="btn-quick-go" style="padding:16px 24px;font-size:16px;">
              <span class="unskew" style="display:flex;justify-content:space-between;align-items:center;">
                <span>RACE NOW</span><span>▶</span>
              </span>
            </button>
            <div class="menu-grid">
              <button class="btn glass skew" id="btn-garage"><span class="unskew" style="display:block;">GARAGE (12)</span></button>
              <button class="btn glass skew" id="btn-tracks"><span class="unskew" style="display:block;">MODES & TRACKS</span></button>
            </div>
            <button class="btn glass skew" id="btn-career"><span class="unskew" style="display:block;">CAREER (30 EVENTS)</span></button>
          </div>
        </div>
      </div>
    `;

    this.layer.querySelector('#btn-quick-go')?.addEventListener('click', () => {
      this.clickSfx();
      this.launch({
        trackId: p.selectedTrackId,
        carId: p.selectedCarId,
        mode: this.quickMode,
        laps: tr.laps,
        reverse: this.quickReverse,
        difficulty: this.quickDiff,
        timeOfDay: this.quickTod,
      });
    });
    this.layer.querySelector('#btn-garage')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'GARAGE'; this.renderScreen(); });
    this.layer.querySelector('#btn-tracks')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'QUICK_RACE'; this.renderScreen(); });
    this.layer.querySelector('#btn-career')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'CAREER'; this.renderScreen(); });
    this.layer.querySelector('#btn-settings')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'SETTINGS'; this.renderScreen(); });
    this.layer.querySelector('#btn-help')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'ONBOARDING'; this.renderScreen(); });
  }

  private renderGarage(): void {
    const car = CAR_CATALOG[this.garageIdx];
    const p = this.director.saves.profile;
    const owned = p.unlockedCarIds.includes(car.id);
    const equipped = p.selectedCarId === car.id;
    const up = this.director.saves.getUpgrades(car.id);
    const cust = this.director.saves.getCustomization(car.id);
    const stats = computeEffectiveStats(car, up);

    this.director.showGarage(car.id, true);

    const statRow = (label: string, key: keyof UpgradeLevels, val: number, maxVal: number, disp: string, col: string) => {
      const stage = up[key];
      const cost = getUpgradeCost(car, stage);
      return `
        <div class="stat-row">
          <div class="stat-meta"><span>${label} (LV ${stage}/8)</span><span style="color:${col}">${disp}</span></div>
          <div class="stat-bar"><div class="stat-fill" style="width:${Math.min(100, (val / maxVal) * 100)}%;background:${col}"></div></div>
          <div style="display:flex;justify-content:flex-end;margin-top:4px;">
            ${
              owned && stage < 8
                ? `<button class="btn" data-up="${key}" ${p.credits < cost ? 'disabled' : ''} style="padding:4px 10px;font-size:10px;">UPGRADE • ${cost.toLocaleString()} CR</button>`
                : owned
                ? `<span style="font-size:10px;color:#34d399;font-weight:800;">MAXED</span>`
                : ''
            }
          </div>
        </div>`;
    };

    const tabBody =
      this.garageTab === 'UPGRADES'
        ? statRow('TOP SPEED', 'speed', stats.topSpeedKmh, 500, `${Math.round(stats.topSpeedKmh)} KM/H`, '#2ec5ff') +
          statRow('ACCELERATION', 'accel', stats.accelRating, 100, `${Math.round(stats.accelRating)}`, '#e5b869') +
          statRow('HANDLING', 'handling', stats.handlingRating, 100, `${Math.round(stats.handlingRating)}`, '#34d399') +
          statRow('NITRO', 'nitro', stats.nitroRating, 100, `${Math.round(stats.nitroRating)}`, '#ef4444')
        : this.garageTab === 'SPECS'
        ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
             <div class="glass" style="padding:10px;"><div style="color:#9aa6b8;font-size:10px;">POWER</div><div style="font-weight:900;">${car.powerHp}</div></div>
             <div class="glass" style="padding:10px;"><div style="color:#9aa6b8;font-size:10px;">0–100 KM/H</div><div style="font-weight:900;">${car.zeroToHundred}</div></div>
             <div class="glass" style="padding:10px;"><div style="color:#9aa6b8;font-size:10px;">MASS</div><div style="font-weight:900;">${car.massKg} KG</div></div>
             <div class="glass" style="padding:10px;"><div style="color:#9aa6b8;font-size:10px;">DRIVETRAIN</div><div style="font-weight:900;">${car.drivetrain}</div></div>
             <div class="glass" style="padding:10px;"><div style="color:#9aa6b8;font-size:10px;">AIR BONUS</div><div style="font-weight:900;color:#2ec5ff;">+${car.airTopSpeedBonusKmh} KM/H</div></div>
             <div class="glass" style="padding:10px;"><div style="color:#9aa6b8;font-size:10px;">DOWNFORCE</div><div style="font-weight:900;">${car.downforce}</div></div>
           </div>`
        : `<div style="font-size:11px;font-weight:800;letter-spacing:0.16em;margin-bottom:6px;color:#cbd5e1;">PAINT (16 PRESETS)</div>
           <div class="swatch-grid">${PAINT_PRESETS.map((h) => `<button class="swatch ${cust.paint === h ? 'active' : ''}" data-paint="${h}" style="background:${h}"></button>`).join('')}</div>
           <div style="font-size:11px;font-weight:800;letter-spacing:0.16em;margin:12px 0 6px;color:#cbd5e1;">FINISH</div>
           <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;">
             ${(['GLOSS', 'METALLIC', 'MATTE', 'IRIDESCENT'] as PaintFinish[]).map((f) => `<button class="btn ${cust.finish === f ? 'btn-cyan' : ''}" data-fin="${f}" style="padding:6px 4px;font-size:9px;">${f}</button>`).join('')}
           </div>
           <div style="font-size:11px;font-weight:800;letter-spacing:0.16em;margin:12px 0 6px;color:#cbd5e1;">RIMS & UNDERGLOW</div>
           <div style="display:flex;gap:6px;">${ACCENT_PRESETS.map((h) => `<button class="swatch ${cust.underglow === h ? 'active' : ''}" data-accent="${h}" style="background:${h};flex:1;"></button>`).join('')}</div>
           <div style="font-size:11px;font-weight:800;letter-spacing:0.16em;margin:12px 0 6px;color:#cbd5e1;">LIVERY</div>
           <div style="display:flex;gap:6px;">${(['NONE', 'CENTER_STRIPE'] as LiveryType[]).map((l) => `<button class="btn ${cust.livery === l ? 'btn-cyan' : ''}" data-liv="${l}" style="flex:1;padding:6px;font-size:10px;">${l.replace('_', ' ')}</button>`).join('')}</div>`;

    this.layer.innerHTML = `
      <div class="topbar pointer" style="padding:18px 24px;">
        <button class="btn glass" id="gar-back">◀ MENU</button>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="btn glass" id="gar-prev">◀</button>
          <span class="glass pill">${this.garageIdx + 1}/${CAR_CATALOG.length}</span>
          <button class="btn glass" id="gar-next">▶</button>
        </div>
        <div class="glass pill"><span class="gold">CR ${p.credits.toLocaleString()}</span></div>
      </div>

      <aside class="glass-strong garage-drawer pointer">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="padding:2px 8px;background:${classColor(car.carClass)};color:#0a0e18;font-weight:900;font-size:11px;">CLASS ${car.carClass}</span>
            <span style="font-weight:900;color:#2ec5ff;font-size:13px;">RANK ${stats.rank}</span>
          </div>
          <h2 class="display-title" style="margin:6px 0 2px;font-size:26px;">${car.name}</h2>
          <div style="font-size:11px;color:#9aa6b8;letter-spacing:0.18em;margin-bottom:12px;">${car.brand} • ${car.archetype}</div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:14px;">
            ${(['UPGRADES', 'SPECS', 'CUSTOMIZE'] as const).map((tb) => `<button class="btn ${this.garageTab === tb ? 'btn-primary' : ''}" data-tab="${tb}" style="padding:7px 4px;font-size:10px;">${tb}</button>`).join('')}
          </div>
          ${tabBody}
        </div>

        <div style="margin-top:16px;">
          ${
            !owned
              ? `<button class="btn btn-primary" id="gar-buy" style="width:100%;" ${p.credits < car.unlockCost ? 'disabled' : ''}>UNLOCK • ${car.unlockCost.toLocaleString()} CR</button>`
              : equipped
              ? `<button class="btn btn-primary" id="gar-race" style="width:100%;">EQUIPPED • RACE NOW ▶</button>`
              : `<button class="btn btn-cyan" id="gar-equip" style="width:100%;">EQUIP HYPERCAR</button>`
          }
        </div>
      </aside>
    `;

    this.layer.querySelector('#gar-back')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'MENU'; this.renderScreen(); });
    this.layer.querySelector('#gar-prev')?.addEventListener('click', () => { this.clickSfx(); this.garageIdx = (this.garageIdx - 1 + CAR_CATALOG.length) % CAR_CATALOG.length; this.renderScreen(); });
    this.layer.querySelector('#gar-next')?.addEventListener('click', () => { this.clickSfx(); this.garageIdx = (this.garageIdx + 1) % CAR_CATALOG.length; this.renderScreen(); });
    this.layer.querySelectorAll('[data-tab]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.garageTab = (el as HTMLElement).dataset.tab as typeof this.garageTab; this.renderScreen(); }));
    this.layer.querySelectorAll('[data-up]').forEach((el) => el.addEventListener('click', () => { if (this.director.saves.upgradeStat(car.id, (el as HTMLElement).dataset.up as keyof UpgradeLevels)) { this.clickSfx(); this.renderScreen(); } }));
    this.layer.querySelectorAll('[data-paint]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.director.saves.setCustomization(car.id, { paint: (el as HTMLElement).dataset.paint! }); this.renderScreen(); }));
    this.layer.querySelectorAll('[data-fin]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.director.saves.setCustomization(car.id, { finish: (el as HTMLElement).dataset.fin as PaintFinish }); this.renderScreen(); }));
    this.layer.querySelectorAll('[data-accent]').forEach((el) => el.addEventListener('click', () => { const c = (el as HTMLElement).dataset.accent!; this.clickSfx(); this.director.saves.setCustomization(car.id, { rimColor: c, underglow: c }); this.renderScreen(); }));
    this.layer.querySelectorAll('[data-liv]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.director.saves.setCustomization(car.id, { livery: (el as HTMLElement).dataset.liv as LiveryType }); this.renderScreen(); }));
    this.layer.querySelector('#gar-buy')?.addEventListener('click', () => { if (this.director.saves.buyCar(car.id)) { this.clickSfx(); this.renderScreen(); } });
    this.layer.querySelector('#gar-equip')?.addEventListener('click', () => { this.clickSfx(); this.director.saves.selectCar(car.id); this.renderScreen(); });
    this.layer.querySelector('#gar-race')?.addEventListener('click', () => {
      this.clickSfx();
      const tr = getTrackDefinition(p.selectedTrackId);
      this.launch({ trackId: tr.id, carId: car.id, mode: this.quickMode, laps: tr.laps, reverse: this.quickReverse, difficulty: this.quickDiff, timeOfDay: this.quickTod });
    });
  }

  private renderQuickRace(): void {
    const p = this.director.saves.profile;
    const modes: RaceMode[] = ['CLASSIC', 'TIME_ATTACK', 'KNOCKDOWN_FRENZY', 'INTERCEPTOR_PURSUIT', 'SLIPSTREAM'];
    const tods: TimeOfDay[] = ['DAY', 'SUNSET', 'NIGHT', 'DYNAMIC'];
    const diffs: AIDifficulty[] = ['EASY', 'NORMAL', 'PRO', 'LEGEND'];

    this.layer.innerHTML = `
      <div class="modal-backdrop pointer">
        <div class="glass-strong modal-card" style="width:min(1120px,100%);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <div>
              <div class="gold" style="font-size:10px;font-weight:800;letter-spacing:0.28em;">QUICK RACE • 12 LAYOUTS (NORMAL & REVERSE)</div>
              <h2 class="display-title" style="margin:2px 0;font-size:28px;">CIRCUITS & MODES</h2>
            </div>
            <button class="btn" id="qr-back">◀ BACK</button>
          </div>

          <div class="glass" style="padding:12px;margin-bottom:14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
            <div style="display:flex;flex-wrap:wrap;gap:4px;">${modes.map((m) => `<button class="btn ${this.quickMode === m ? 'btn-primary' : ''}" data-m="${m}" style="padding:6px 10px;font-size:10px;">${m.replace('_', ' ')}</button>`).join('')}</div>
            <div style="display:flex;gap:4px;">${tods.map((t) => `<button class="btn ${this.quickTod === t ? 'btn-cyan' : ''}" data-t="${t}" style="padding:6px 10px;font-size:10px;">${t}</button>`).join('')}</div>
            <div style="display:flex;gap:4px;">${diffs.map((d) => `<button class="btn ${this.quickDiff === d ? 'btn-primary' : ''}" data-d="${d}" style="padding:6px 10px;font-size:10px;">${d}</button>`).join('')}</div>
            <button class="btn ${this.quickReverse ? 'btn-cyan' : ''}" id="qr-rev" style="padding:6px 10px;font-size:10px;">${this.quickReverse ? 'REVERSE ON' : 'NORMAL'}</button>
            <div style="display:flex;gap:4px;">${[1, 2, 3, 5].map((l) => `<button class="btn ${this.quickLaps === l ? 'btn-cyan' : ''}" data-l="${l}" style="padding:6px 9px;font-size:10px;">${l}L</button>`).join('')}</div>
          </div>

          <div class="card-grid">
            ${TRACK_REGISTRY.map((tr) => {
              const key = `${tr.id}_${this.quickReverse ? 'rev' : 'fwd'}`;
              const best = p.bestTimes[key]?.timeMs;
              return `
                <div class="track-card" style="border-top:3px solid ${tr.palette.accentHex}">
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:800;letter-spacing:0.16em;">
                      <span style="color:${tr.palette.accentHex}">${tr.difficulty} • ${tr.region}</span>
                      <span>${(tr.lengthMetersHint / 1000).toFixed(1)} KM</span>
                    </div>
                    <div class="display-title" style="font-size:20px;margin:4px 0;">${tr.name}</div>
                    <p style="font-size:12px;color:#cbd5e1;margin:0;line-height:1.4;">${tr.description}</p>
                  </div>
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:11px;color:#9aa6b8;margin-bottom:8px;">
                      <span>BEST: <strong class="cyan">${best ? fmtMs(best) : '--:--.--'}</strong></span>
                      <span>PRIZE: <strong class="gold">${tr.baseReward.toLocaleString()}</strong></span>
                    </div>
                    <button class="btn btn-primary" data-go="${tr.id}" style="width:100%;">LAUNCH ▶</button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    this.layer.querySelector('#qr-back')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'MENU'; this.renderScreen(); });
    this.layer.querySelectorAll('[data-m]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.quickMode = (el as HTMLElement).dataset.m as RaceMode; this.renderScreen(); }));
    this.layer.querySelectorAll('[data-t]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.quickTod = (el as HTMLElement).dataset.t as TimeOfDay; this.renderScreen(); }));
    this.layer.querySelectorAll('[data-d]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.quickDiff = (el as HTMLElement).dataset.d as AIDifficulty; this.renderScreen(); }));
    this.layer.querySelectorAll('[data-l]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.quickLaps = Number((el as HTMLElement).dataset.l); this.renderScreen(); }));
    this.layer.querySelector('#qr-rev')?.addEventListener('click', () => { this.clickSfx(); this.quickReverse = !this.quickReverse; this.renderScreen(); });
    this.layer.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', () => {
      this.clickSfx();
      const tid = (el as HTMLElement).dataset.go!;
      this.director.saves.profile.selectedTrackId = tid;
      this.director.saves.save();
      this.launch({
        trackId: tid,
        carId: p.selectedCarId,
        mode: this.quickMode,
        laps: this.quickLaps,
        reverse: this.quickReverse,
        difficulty: this.quickDiff,
        timeOfDay: this.quickTod,
      });
    }));
  }

  private renderCareer(): void {
    const p = this.director.saves.profile;
    const events = CAREER_EVENTS.filter((e) => e.chapter === this.careerChapter);
    this.layer.innerHTML = `
      <div class="modal-backdrop pointer">
        <div class="glass-strong modal-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <div>
              <div class="gold" style="font-size:10px;font-weight:800;letter-spacing:0.28em;">OFFLINE CHAMPIONSHIP • 30 EVENTS</div>
              <h2 class="display-title" style="margin:2px 0;font-size:28px;">CAREER MODE</h2>
            </div>
            <button class="btn" id="car-back">◀ BACK</button>
          </div>

          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
            ${[1, 2, 3, 4, 5].map((ch) => `<button class="btn ${this.careerChapter === ch ? 'btn-primary' : ''}" data-ch="${ch}">CH ${ch}</button>`).join('')}
          </div>

          <div class="card-grid">
            ${events.map((ev) => {
              const fl = p.careerFlags[ev.id] ?? [false, false, false];
              const tr = getTrackDefinition(ev.trackId);
              return `
                <div class="track-card">
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:10px;font-weight:800;">
                      <span class="cyan">${ev.mode.replace('_', ' ')}</span>
                      <span class="gold">${fl.filter(Boolean).length}/3 FLAGS</span>
                    </div>
                    <div style="font-size:15px;font-weight:900;margin:4px 0;">${tr.name} ${ev.reverse ? '(REV)' : ''}</div>
                    <ul style="margin:6px 0;padding-left:16px;font-size:11px;color:#cbd5e1;">
                      ${ev.flags.map((f, i) => `<li style="color:${fl[i] ? '#34d399' : '#9aa6b8'}">${f}</li>`).join('')}
                    </ul>
                  </div>
                  <button class="btn btn-primary" data-ev="${ev.id}" style="width:100%;">PLAY • ${ev.rewardCredits.toLocaleString()} CR</button>
                </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    this.layer.querySelector('#car-back')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'MENU'; this.renderScreen(); });
    this.layer.querySelectorAll('[data-ch]').forEach((el) => el.addEventListener('click', () => { this.clickSfx(); this.careerChapter = Number((el as HTMLElement).dataset.ch); this.renderScreen(); }));
    this.layer.querySelectorAll('[data-ev]').forEach((el) => el.addEventListener('click', () => {
      const ev = CAREER_EVENTS.find((c) => c.id === (el as HTMLElement).dataset.ev);
      if (!ev) return;
      this.clickSfx();
      this.launch({
        trackId: ev.trackId,
        carId: p.selectedCarId,
        mode: ev.mode,
        laps: ev.laps,
        reverse: ev.reverse,
        difficulty: ev.difficulty,
        timeOfDay: ev.timeOfDay,
        careerEventId: ev.id,
      });
    }));
  }

  private renderSettings(): void {
    const s = this.director.saves.profile.settings;
    this.layer.innerHTML = `
      <div class="modal-backdrop pointer">
        <div class="glass-strong modal-card" style="max-width:680px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h2 class="display-title" style="margin:0;font-size:26px;">SETTINGS</h2>
            <button class="btn" id="set-close">DONE</button>
          </div>

          <div class="field-row">
            <span>Control Mode</span>
            <select id="s-ctrl" class="btn" style="padding:6px 10px;">
              ${(['MANUAL_KEYS', 'TOUCHDRIVE', 'MANUAL_TOUCH', 'MANUAL_TILT'] as const).map((m) => `<option value="${m}" ${s.controlMode === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <span>Auto-Accelerate</span>
            <button class="btn ${s.autoAccel ? 'btn-cyan' : ''}" id="s-auto">${s.autoAccel ? 'ON' : 'OFF'}</button>
          </div>
          <div class="field-row">
            <span>Camera Mode</span>
            <select id="s-cam" class="btn" style="padding:6px 10px;">
              ${(['ACTION', 'STEADY', 'CLOSE', 'HOOD'] as const).map((c) => `<option value="${c}" ${s.cameraMode === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <span>Graphics Quality</span>
            <select id="s-gfx" class="btn" style="padding:6px 10px;">
              ${(['AUTO', 'HIGH', 'MEDIUM', 'LOW'] as const).map((q) => `<option value="${q}" ${s.graphicsQuality === q ? 'selected' : ''}>${q}</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <span>Speed Units</span>
            <button class="btn" id="s-unit">${s.units}</button>
          </div>
          <div class="field-row">
            <span>Adaptive Music (132 BPM Synth)</span>
            <button class="btn ${s.musicEnabled ? 'btn-cyan' : ''}" id="s-mus">${s.musicEnabled ? 'ON' : 'OFF'}</button>
          </div>
          <div class="field-row">
            <span>SFX Volume (${Math.round(s.sfxVolume * 100)}%)</span>
            <input type="range" id="s-sfx" min="0" max="1" step="0.05" value="${s.sfxVolume}"/>
          </div>
          <div class="field-row">
            <span>Music Volume (${Math.round(s.musicVolume * 100)}%)</span>
            <input type="range" id="s-mvol" min="0" max="1" step="0.05" value="${s.musicVolume}"/>
          </div>
          <div class="field-row">
            <span>Laptop ↔ Mobile Save Transfer</span>
            <div style="display:flex;gap:6px;">
              <button class="btn" id="s-exp">EXPORT CODE</button>
              <button class="btn" id="s-imp">IMPORT CODE</button>
            </div>
          </div>
          <textarea id="s-code" placeholder="Paste or copy save transfer code here..." style="width:100%;height:56px;margin-top:8px;background:rgba(0,0,0,0.4);color:#e2e8f0;border:1px solid rgba(255,255,255,0.16);padding:8px;font-size:11px;"></textarea>
          <div id="s-msg" style="font-size:11px;color:#34d399;margin-top:6px;"></div>
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);text-align:center;font-size:11px;color:#9aa6b8;letter-spacing:0.1em;">
            ${CREATOR_ATTRIBUTION.notice} • <a href="${CREATOR_ATTRIBUTION.repoUrl}" target="_blank" rel="noopener" style="color:#2ec5ff;text-decoration:none;">GitHub</a>
          </div>
        </div>
      </div>
    `;

    const apply = (patch: Partial<typeof s>) => {
      this.director.saves.updateSettings(patch);
      const ns = this.director.saves.profile.settings;
      this.director.audio.configure(ns.sfxVolume, ns.musicVolume, ns.musicEnabled);
      this.director.cameraRig.mode = ns.cameraMode;
      this.director.budget.setMode(ns.graphicsQuality, 'ontouchstart' in window);
      if (ns.controlMode === 'MANUAL_TILT') void this.director.input.tilt.enable(ns.tiltMaxDeg);
      else this.director.input.tilt.disable();
    };

    this.layer.querySelector('#set-close')?.addEventListener('click', () => { this.clickSfx(); this.screen = this.director.phase === 'PAUSED' ? 'PAUSE' : 'MENU'; this.renderScreen(); });
    this.layer.querySelector('#s-ctrl')?.addEventListener('change', (e) => apply({ controlMode: (e.target as HTMLSelectElement).value as typeof s.controlMode }));
    this.layer.querySelector('#s-cam')?.addEventListener('change', (e) => apply({ cameraMode: (e.target as HTMLSelectElement).value as typeof s.cameraMode }));
    this.layer.querySelector('#s-gfx')?.addEventListener('change', (e) => apply({ graphicsQuality: (e.target as HTMLSelectElement).value as typeof s.graphicsQuality }));
    this.layer.querySelector('#s-auto')?.addEventListener('click', () => { apply({ autoAccel: !s.autoAccel }); this.renderScreen(); });
    this.layer.querySelector('#s-unit')?.addEventListener('click', () => { apply({ units: s.units === 'KMH' ? 'MPH' : 'KMH' }); this.renderScreen(); });
    this.layer.querySelector('#s-mus')?.addEventListener('click', () => { apply({ musicEnabled: !s.musicEnabled }); this.renderScreen(); });
    this.layer.querySelector('#s-sfx')?.addEventListener('input', (e) => apply({ sfxVolume: parseFloat((e.target as HTMLInputElement).value) }));
    this.layer.querySelector('#s-mvol')?.addEventListener('input', (e) => apply({ musicVolume: parseFloat((e.target as HTMLInputElement).value) }));
    this.layer.querySelector('#s-exp')?.addEventListener('click', () => {
      (this.layer.querySelector('#s-code') as HTMLTextAreaElement).value = this.director.saves.exportSaveCode();
      (this.layer.querySelector('#s-msg') as HTMLElement).textContent = 'Save code exported! Copy it to transfer across devices.';
    });
    this.layer.querySelector('#s-imp')?.addEventListener('click', () => {
      const val = (this.layer.querySelector('#s-code') as HTMLTextAreaElement).value;
      const ok = this.director.saves.importSaveCode(val);
      (this.layer.querySelector('#s-msg') as HTMLElement).textContent = ok ? 'Save imported successfully!' : 'Invalid save code.';
    });
  }

  private renderOnboarding(): void {
    this.layer.innerHTML = `
      <div class="modal-backdrop pointer">
        <div class="glass-strong modal-card" style="max-width:740px;">
          <div class="gold" style="font-size:10px;font-weight:800;letter-spacing:0.3em;">PILOT BRIEFING</div>
          <h2 class="display-title" style="margin:4px 0 12px;font-size:28px;">HOW TO PLAY</h2>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;">
            <div class="glass" style="padding:12px;"><strong class="cyan">STEER &amp; TOUCHDRIVE</strong><br/>A/D or Arrow keys steer manually. Switch to <strong>TouchDrive</strong> in Settings to tap/swipe split routes effortlessly.</div>
            <div class="glass" style="padding:12px;"><strong class="gold">DRIFT &amp; 360° SPIN</strong><br/>Hold <strong>S / ↓ / Space</strong> in corners to drift &amp; charge nitro. <strong>Double-tap</strong> brake (or <strong>C</strong>) for a 360° Spin attack!</div>
            <div class="glass" style="padding:12px;"><strong class="gold">4-TIER NITRO [SHIFT]</strong><br/>1× Tap = Yellow • Tap in <span class="cyan">Blue Zone</span> = Perfect Nitro • 2× Tap &lt;100% = Orange • 2× Tap at 100% = <strong>SHOCKWAVE!</strong></div>
            <div class="glass" style="padding:12px;"><strong class="crimson">RAMPS &amp; KNOCKDOWNS</strong><br/>Hit curved orange ramps for Barrel Rolls (+28 nitro). Slam rivals in Shockwave or 360° for Knockdowns!</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;">
            <span style="font-size:11px;color:#9aa6b8;">V = Cycle Camera • R = Re-center • Esc/P = Pause</span>
            <button class="btn btn-primary" id="ob-go">LET'S RACE ▶</button>
          </div>
        </div>
      </div>
    `;
    this.layer.querySelector('#ob-go')?.addEventListener('click', () => {
      this.clickSfx();
      this.director.saves.profile.hasSeenOnboarding = true;
      this.director.saves.save();
      this.screen = this.director.phase === 'PAUSED' ? 'PAUSE' : 'MENU';
      this.renderScreen();
    });
  }

  private renderPause(): void {
    this.layer.innerHTML = `
      <div class="modal-backdrop pointer">
        <div class="glass-strong modal-card" style="max-width:360px;text-align:center;">
          <div class="gold" style="font-size:10px;letter-spacing:0.28em;font-weight:800;">RACE SUSPENDED</div>
          <h2 class="display-title" style="font-size:32px;margin:4px 0 18px;">PAUSED</h2>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button class="btn btn-primary" id="p-res">RESUME</button>
            <button class="btn" id="p-rst">RESTART</button>
            <button class="btn" id="p-set">SETTINGS</button>
            <button class="btn" id="p-help">CONTROLS GUIDE</button>
            <button class="btn" id="p-exit" style="color:#f87171;">EXIT TO MENU</button>
          </div>
        </div>
      </div>
    `;
    this.layer.querySelector('#p-res')?.addEventListener('click', () => { this.clickSfx(); this.layer.innerHTML = ''; this.director.setPaused(false); this.hud.show(); });
    this.layer.querySelector('#p-rst')?.addEventListener('click', () => { this.clickSfx(); if (this.lastLaunch) this.launch(this.lastLaunch); });
    this.layer.querySelector('#p-set')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'SETTINGS'; this.renderScreen(); });
    this.layer.querySelector('#p-help')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'ONBOARDING'; this.renderScreen(); });
    this.layer.querySelector('#p-exit')?.addEventListener('click', () => { this.clickSfx(); this.rotateGuard.classList.remove('racing-only'); this.screen = 'MENU'; this.renderScreen(); });
  }

  private renderResults(): void {
    const r = this.lastSummary;
    if (!r) return;
    const tr = getTrackDefinition(r.trackId);
    this.layer.innerHTML = `
      <div class="modal-backdrop pointer">
        <div class="glass-strong modal-card" style="max-width:600px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:12px;">
            <div>
              <div class="gold" style="font-size:10px;font-weight:800;letter-spacing:0.26em;">${tr.name} • ${r.mode.replace('_', ' ')}</div>
              <h2 class="display-title" style="font-size:40px;margin:2px 0;">${r.position === 1 ? '1ST' : r.position === 2 ? '2ND' : r.position === 3 ? '3RD' : `${r.position}TH`} <span style="font-size:18px;color:#9aa6b8;font-style:normal;">${r.medal !== 'NONE' ? `• ${r.medal}` : ''}</span></h2>
            </div>
            <div style="text-align:right;">
              <div class="cyan" style="font-size:18px;font-weight:900;">${fmtMs(r.totalTimeMs)}</div>
              <div style="font-size:11px;color:#9aa6b8;">${r.isNewBestTime ? 'NEW BEST TIME' : `BEST LAP ${fmtMs(r.bestLapMs)}`}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0;text-align:center;">
            <div class="glass" style="padding:10px;"><div style="font-size:18px;font-weight:900;">${r.topSpeedKmh}</div><div style="font-size:9px;color:#9aa6b8;">TOP KM/H</div></div>
            <div class="glass" style="padding:10px;"><div style="font-size:18px;font-weight:900;color:#f87171;">${r.knockdowns}</div><div style="font-size:9px;color:#9aa6b8;">KNOCKDOWNS</div></div>
            <div class="glass" style="padding:10px;"><div style="font-size:18px;font-weight:900;color:#e5b869;">${r.barrelRolls + r.flatSpins}</div><div style="font-size:9px;color:#9aa6b8;">AIR STUNTS</div></div>
            <div class="glass" style="padding:10px;"><div style="font-size:18px;font-weight:900;color:#2ec5ff;">${r.nearMisses}</div><div style="font-size:9px;color:#9aa6b8;">NEAR MISSES</div></div>
            <div class="glass" style="padding:10px;"><div style="font-size:18px;font-weight:900;">${r.propsSmashed}</div><div style="font-size:9px;color:#9aa6b8;">PROPS SMASHED</div></div>
            <div class="glass" style="padding:10px;"><div style="font-size:18px;font-weight:900;">${r.driftDistanceM}m</div><div style="font-size:9px;color:#9aa6b8;">DRIFT DIST</div></div>
          </div>

          <div class="glass" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-color:rgba(229,184,105,0.45);margin-bottom:16px;">
            <div>
              <div class="gold" style="font-size:10px;font-weight:800;letter-spacing:0.2em;">TOTAL PAYOUT</div>
              <div style="font-size:11px;color:#cbd5e1;">Race ${r.baseCredits.toLocaleString()} + Stunts ${r.stuntBonusCredits.toLocaleString()} + Flags ${r.flagBonusCredits.toLocaleString()}</div>
            </div>
            <div class="display-title gold" style="font-size:28px;">+${r.totalCredits.toLocaleString()}</div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <button class="btn btn-primary" id="r-again">RACE AGAIN</button>
            <button class="btn" id="r-gar">GARAGE</button>
            <button class="btn" id="r-menu">MENU</button>
          </div>
          <div style="margin-top:12px;text-align:center;font-size:10px;letter-spacing:0.18em;color:#9aa6b8;">
            ${CREATOR_ATTRIBUTION.notice.toUpperCase()}
          </div>
        </div>
      </div>
    `;

    this.layer.querySelector('#r-again')?.addEventListener('click', () => { this.clickSfx(); if (this.lastLaunch) this.launch(this.lastLaunch); });
    this.layer.querySelector('#r-gar')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'GARAGE'; this.renderScreen(); });
    this.layer.querySelector('#r-menu')?.addEventListener('click', () => { this.clickSfx(); this.screen = 'MENU'; this.renderScreen(); });
  }
}
