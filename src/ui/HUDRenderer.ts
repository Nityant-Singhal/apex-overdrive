/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { HudTelemetry } from '../types/RaceTypes';
import type { RaceDirector } from '../modes/RaceDirector';
import { CREATOR_ATTRIBUTION } from '../core/CreatorAttribution';

function fmtTime(ms: number): string {
  const s = Math.max(0, ms / 1000);
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const hh = Math.floor((ms % 1000) / 10);
  return `${m}:${String(sec).padStart(2, '0')}.${String(hh).padStart(2, '0')}`;
}

export class HUDRenderer {
  private root: HTMLElement;
  private isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  private lastHtml = '';

  constructor(parent: HTMLElement, private readonly director: RaceDirector, private readonly onPauseClick: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'hud-layer hidden';
    parent.appendChild(this.root);
  }

  show(): void { this.root.classList.remove('hidden'); }
  hide(): void { this.root.classList.add('hidden'); this.root.innerHTML = ''; this.lastHtml = ''; }

  render(t: HudTelemetry): void {
    const speed = t.displayUnit === 'MPH' ? Math.round(t.speedKmh * 0.621371) : t.speedKmh;
    const isSW = t.nitroTier === 'SHOCKWAVE';
    const barColor =
      isSW ? 'linear-gradient(90deg, #d500f9, #ff80ab)'
      : t.nitroTier === 'BLUE' ? 'linear-gradient(90deg, #0091ea, #2ec5ff)'
      : t.nitroTier === 'ORANGE' ? 'linear-gradient(90deg, #ea580c, #f5b841)'
      : 'linear-gradient(90deg, #d4a44e, #ffe08a)';

    const speedlineOpacity =
      isSW ? 0.42 : t.nitroTier !== 'NONE' ? 0.22 : t.speedKmh > 280 ? Math.min(0.18, (t.speedKmh - 280) / 500) : 0;

    const poly = t.minimapPoints.map((p) => `${p.x.toFixed(3)},${p.z.toFixed(3)}`).join(' ');
    const dots = t.racerDots
      .map(
        (d) =>
          `<circle cx="${d.x.toFixed(3)}" cy="${d.z.toFixed(3)}" r="${d.isPlayer ? 0.068 : 0.042}" fill="${
            d.isPlayer ? '#e5b869' : d.color
          }" stroke="${d.isPlayer ? '#fff' : 'none'}" stroke-width="0.02"/>`
      )
      .join('');

    const tdHtml = t.touchDriveOptions
      .map(
        (o, idx) =>
          `<button class="td-badge pointer ${o.selected ? 'selected' : ''}" data-td="${idx}" style="left:${Math.round(
            o.screenX * 100
          )}%">${o.option.label}</button>`
      )
      .join('');

    const calloutTone =
      t.activeCallout?.tone === 'crimson' ? '#f87171'
      : t.activeCallout?.tone === 'cyan' ? '#2ec5ff'
      : t.activeCallout?.tone === 'emerald' ? '#34d399'
      : '#e5b869';

    const showTouch = this.isTouch && t.phase === 'RACING';

    const html = `
      ${speedlineOpacity > 0.01 ? `<div class="speedlines" style="opacity:${speedlineOpacity.toFixed(2)}"></div>` : ''}
      ${isSW ? `<div style="position:fixed;inset:0;box-shadow:inset 0 0 110px rgba(213,0,249,0.45);pointer-events:none;"></div>` : ''}

      <div class="hud-tl">
        <div class="glass skew" style="padding:8px 14px;">
          <div class="unskew">
            <div style="font-size:28px;font-weight:900;line-height:1;">${t.position}<span style="font-size:13px;color:#9aa6b8">/${t.totalCars}</span></div>
            <div style="font-size:9px;letter-spacing:0.22em;color:#e5b869;font-weight:800;">POS • ${t.progressPct}%</div>
          </div>
        </div>
        <div class="glass skew" style="padding:8px 12px;">
          <div class="unskew">
            <div style="font-size:16px;font-weight:900;">LAP ${t.lap}/${t.totalLaps}</div>
            <div style="font-size:11px;color:#2ec5ff;font-weight:700;">${
              t.mode === 'KNOCKDOWN_FRENZY' || t.mode === 'INTERCEPTOR_PURSUIT'
                ? `${t.timeRemainingSec}s LEFT`
                : fmtTime(t.raceTimeMs)
            }</div>
          </div>
        </div>
        ${
          t.mode === 'KNOCKDOWN_FRENZY' || t.knockdowns > 0
            ? `<div class="glass skew" style="padding:8px 12px;border-color:rgba(239,68,68,0.5)">
                 <div class="unskew" style="color:#f87171;font-size:14px;font-weight:900;">KO ${t.knockdowns}${
                t.mode === 'KNOCKDOWN_FRENZY' ? `/${t.targetKnockdowns}` : ''
              }</div>
               </div>`
            : ''
        }
      </div>

      <div class="hud-top-center">
        <div class="nitro-track skew ${t.shockwaveReady || isSW ? 'shockwave-glow' : ''}">
          <div class="nitro-zone" style="left:${t.perfectZoneStart}%;width:${Math.max(
      0,
      t.perfectZoneEnd - t.perfectZoneStart
    )}%;opacity:${t.nitroTier === 'YELLOW' ? 0.95 : 0.35}"></div>
          <div class="nitro-fill" style="width:${t.nitro.toFixed(1)}%;background:${barColor}"></div>
        </div>
        <div style="font-size:10px;font-weight:800;letter-spacing:0.22em;margin-top:4px;color:${
          t.overdriveHackActive ? '#e5b869' : t.shockwaveReady ? '#f0abfc' : '#cbd5e1'
        }">
          ${
            t.overdriveHackActive
              ? '∞ OVERDRIVE MAX • UNLIMITED BOOST'
              : t.shockwaveReady
              ? 'SHOCKWAVE READY — DOUBLE-TAP SHIFT'
              : t.nitroTier !== 'NONE'
              ? `${t.nitroTier} NITRO`
              : `NITRO [SHIFT] • ${t.timeOfDayLabel}`
          }
        </div>
      </div>

      <div class="hud-tr">
        <div class="glass" style="padding:6px;width:96px;height:96px;">
          <svg viewBox="-0.65 -0.65 1.3 1.3" width="100%" height="100%">
            <polygon points="${poly}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.065" stroke-linejoin="round"/>
            ${dots}
          </svg>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <button class="btn glass pointer" id="hud-pause" style="padding:8px 12px;">||</button>
          <button class="btn glass pointer" id="hud-cam" style="padding:6px 10px;font-size:10px;">${t.cameraMode}</button>
        </div>
      </div>

      ${tdHtml ? `<div class="td-ribbon">${tdHtml}</div>` : ''}

      ${t.countdown > 0 ? `<div class="hud-countdown">${t.countdown}</div>` : ''}

      <div class="hud-callout">
        ${t.isOffroad ? `<div style="font-size:12px;color:#fbbf24;letter-spacing:0.2em;margin-bottom:4px;">OFF-TRACK • BLUE NITRO TO IGNORE</div>` : ''}
        ${t.inSlipstream ? `<div style="font-size:12px;color:#2ec5ff;letter-spacing:0.2em;margin-bottom:4px;">SLIPSTREAM +30/S</div>` : ''}
        ${
          t.activeCallout
            ? `<div style="font-size:clamp(22px,4vw,38px);color:${calloutTone};text-shadow:0 4px 20px rgba(0,0,0,0.8)">${
                t.activeCallout.label
              }</div>
               <div style="font-size:12px;letter-spacing:0.2em;color:#f3f5f8;">${
                 t.activeCallout.points ? `+${t.activeCallout.points} PTS ` : ''
               }${t.activeCallout.sublabel ?? ''}</div>`
            : ''
        }
        ${t.isDrifting && t.driftScore > 5 ? `<div style="font-size:13px;color:#e5b869;letter-spacing:0.18em;margin-top:4px;">DRIFT +${t.driftScore}</div>` : ''}
      </div>

      <div class="hud-speed">
        <div class="display-title" style="font-size:clamp(42px,6vw,64px);color:${
          isSW ? '#f0abfc' : t.nitroTier === 'BLUE' ? '#2ec5ff' : '#f3f5f8'
        };text-shadow:0 6px 24px rgba(0,0,0,0.85);">${speed}</div>
        <div style="font-size:11px;font-weight:800;letter-spacing:0.24em;color:#cbd5e1;">${t.displayUnit} • ${t.fps} FPS</div>
      </div>

      <div style="position:absolute;bottom:14px;left:18px;font-size:10px;font-weight:700;letter-spacing:0.2em;color:rgba(243,245,248,0.42);pointer-events:none;text-shadow:0 1px 4px rgba(0,0,0,0.8);">
        ${CREATOR_ATTRIBUTION.credit.toUpperCase()}
      </div>

      ${
        showTouch
          ? `<div class="touch-pads">
               <div style="display:flex;gap:8px;">
                 <button class="touch-btn" id="tp-left">◀</button>
                 <button class="touch-btn" id="tp-right">▶</button>
                 <button class="touch-btn" id="tp-drift">DRIFT / 360</button>
               </div>
               <div style="display:flex;gap:8px;">
                 <button class="touch-btn" id="tp-nitro" style="border-color:#2ec5ff;color:#2ec5ff;">NITRO</button>
               </div>
             </div>`
          : ''
      }
    `;

    if (html === this.lastHtml) return;
    this.lastHtml = html;
    this.root.innerHTML = html;

    this.root.querySelector('#hud-pause')?.addEventListener('click', () => this.onPauseClick());
    this.root.querySelector('#hud-cam')?.addEventListener('click', () => {
      const m = this.director.cameraRig.cycleMode();
      this.director.saves.updateSettings({ cameraMode: m });
    });

    this.root.querySelectorAll('[data-td]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number((el as HTMLElement).dataset.td);
        const cur = this.director.touchDrive.getActiveOptions().selectedIndex;
        if (idx !== cur) this.director.input.triggerRouteSwipe(idx < cur ? -1 : 1);
      });
    });

    const bindHold = (sel: string, down: () => void, up: () => void) => {
      const el = this.root.querySelector(sel);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); down(); });
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
      el.addEventListener('pointercancel', up);
    };

    bindHold('#tp-left', () => { this.director.input.touchSteer = -1; }, () => { this.director.input.touchSteer = 0; });
    bindHold('#tp-right', () => { this.director.input.touchSteer = 1; }, () => { this.director.input.touchSteer = 0; });
    bindHold('#tp-drift', () => this.director.input.triggerTouchBrakeDown(), () => this.director.input.triggerTouchBrakeUp());
    this.root.querySelector('#tp-nitro')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.director.input.triggerTouchNitro();
    });
  }
}
