/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

export type ControlMode = 'TOUCHDRIVE' | 'MANUAL_KEYS' | 'MANUAL_TOUCH' | 'MANUAL_TILT';

export interface InputFrame {
  throttle: number;           // 0..1
  steer: number;              // -1..+1
  brakeHeld: boolean;
  brakeDoubleTapped: boolean; // True for 1 physics tick
  nitroPressed: boolean;      // Rising edge
  nitroDoubleTapped: boolean; // Rising edge double-tap
  routeSwipe: -1 | 0 | 1;     // TouchDrive split-route choice
  cameraCyclePressed: boolean;
  pausePressed: boolean;
  resetPressed: boolean;
  overdriveHackPressed: boolean;
}

export interface KeyBindings {
  gas: string[];
  brake: string[];
  left: string[];
  right: string[];
  nitro: string[];
  spin360: string[];
  camera: string[];
  pause: string[];
  reset: string[];
}
