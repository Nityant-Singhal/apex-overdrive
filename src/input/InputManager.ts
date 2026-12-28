/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { ControlMode, InputFrame } from '../types/InputTypes';
import { TiltController } from './TiltController';

export class InputManager {
  private keys = new Set<string>();
  private lastBrakeTapMs = -9999;
  private lastNitroTapMs = -9999;
  private queuedBrakeDouble = false;
  private queuedNitroPress = false;
  private queuedNitroDouble = false;
  private queuedRouteSwipe: -1 | 0 | 1 = 0;
  private queuedCam = false;
  private queuedPause = false;
  private queuedReset = false;
  private queuedOverdriveHack = false;
  private smoothedSteer = 0;

  touchActive = false;
  touchSteer = 0;
  touchBrake = false;
  readonly tilt = new TiltController();

  private onKeyDown = (e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    this.touchActive = false;
    this.keys.add(e.code);

    const now = performance.now();
    if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'Space') {
      if (now - this.lastBrakeTapMs < 260) {
        this.queuedBrakeDouble = true;
        this.lastBrakeTapMs = -9999;
      } else {
        this.lastBrakeTapMs = now;
      }
    }
    if (e.code === 'KeyC') {
      this.queuedBrakeDouble = true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyN') {
      if (now - this.lastNitroTapMs < 240) {
        this.queuedNitroDouble = true;
        this.lastNitroTapMs = -9999;
      } else {
        this.queuedNitroPress = true;
        this.lastNitroTapMs = now;
      }
    }
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.queuedRouteSwipe = -1;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.queuedRouteSwipe = 1;
    if (e.code === 'KeyV') this.queuedCam = true;
    if (e.code === 'Escape' || e.code === 'KeyP') this.queuedPause = true;
    if (e.code === 'KeyR') this.queuedReset = true;
    if (e.code === 'KeyO') this.queuedOverdriveHack = true;
  };

  private onKeyUp = (e: KeyboardEvent) => { this.keys.delete(e.code); };
  private onBlur = () => {
    this.keys.clear();
    this.touchBrake = false;
    this.touchSteer = 0;
  };

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  triggerTouchNitro(): void {
    this.touchActive = true;
    const now = performance.now();
    if (now - this.lastNitroTapMs < 240) {
      this.queuedNitroDouble = true;
      this.lastNitroTapMs = -9999;
    } else {
      this.queuedNitroPress = true;
      this.lastNitroTapMs = now;
    }
  }

  triggerTouchBrakeDown(): void {
    this.touchActive = true;
    this.touchBrake = true;
    const now = performance.now();
    if (now - this.lastBrakeTapMs < 260) {
      this.queuedBrakeDouble = true;
      this.lastBrakeTapMs = -9999;
    } else {
      this.lastBrakeTapMs = now;
    }
  }

  triggerTouchBrakeUp(): void {
    this.touchBrake = false;
  }

  triggerRouteSwipe(dir: -1 | 1): void {
    this.touchActive = true;
    this.queuedRouteSwipe = dir;
  }

  sample(mode: ControlMode, autoAccel: boolean, sensitivity: number, dt: number): InputFrame {
    const kLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const kRight = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const kGas = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const kBrake = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('Space');

    let rawSteer = (kRight ? 1 : 0) - (kLeft ? 1 : 0);
    let brakeHeld = kBrake || this.touchBrake;
    let throttle = autoAccel || mode === 'TOUCHDRIVE' ? (brakeHeld ? 0.35 : 1) : kGas ? 1 : 0;

    // Gamepad polling (XInput / Standard)
    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp) continue;
      if (Math.abs(gp.axes[0]) > 0.12) rawSteer = gp.axes[0];
      if (gp.buttons[7]?.value > 0.1) throttle = gp.buttons[7].value;
      if (gp.buttons[6]?.value > 0.25 || gp.buttons[2]?.pressed) brakeHeld = true;
    }

    if (mode === 'MANUAL_TILT') {
      const ts = this.tilt.getSteer();
      if (Math.abs(ts) > 0.01) rawSteer = ts;
    } else if (this.touchSteer !== 0) {
      rawSteer = this.touchSteer;
    }

    const rate = 6.5 + sensitivity * 8.5;
    this.smoothedSteer += (rawSteer - this.smoothedSteer) * Math.min(1, dt * rate);

    const frame: InputFrame = {
      throttle,
      steer: this.smoothedSteer,
      brakeHeld,
      brakeDoubleTapped: this.queuedBrakeDouble,
      nitroPressed: this.queuedNitroPress,
      nitroDoubleTapped: this.queuedNitroDouble,
      routeSwipe: this.queuedRouteSwipe,
      cameraCyclePressed: this.queuedCam,
      pausePressed: this.queuedPause,
      resetPressed: this.queuedReset,
      overdriveHackPressed: this.queuedOverdriveHack,
    };

    this.queuedBrakeDouble = false;
    this.queuedNitroPress = false;
    this.queuedNitroDouble = false;
    this.queuedRouteSwipe = 0;
    this.queuedCam = false;
    this.queuedPause = false;
    this.queuedReset = false;
    this.queuedOverdriveHack = false;

    return frame;
  }

  dispose(): void {
    this.tilt.disable();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}
