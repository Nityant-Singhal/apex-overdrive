/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { CarRuntimeState } from '../types/CarTypes';
import type { InputFrame } from '../types/InputTypes';
import type { SplineMath } from '../track/SplineMath';
import { clamp } from '../core/MathUtils';

/**
 * Pursuit / Escape Mode aggressive ramming Interceptor AI.
 */
export class InterceptorAI {
  computeInput(self: CarRuntimeState, player: CarRuntimeState, track: SplineMath): InputFrame {
    const len = track.totalLength;
    let deltaDist = player.splineDist - self.splineDist;
    if (deltaDist > len * 0.5) deltaDist -= len;
    if (deltaDist < -len * 0.5) deltaDist += len;

    // Swings laterally to box in and ram player when close
    const close = Math.abs(deltaDist) < 35;
    const targetLat = close ? player.lateralOffset : 0;
    const steer = clamp((targetLat - self.lateralOffset) * 0.24, -1, 1);

    const throttle = deltaDist > 5 ? 1.0 : deltaDist < -25 ? 0.78 : 0.94;
    const nitroPressed = deltaDist > 20 && self.nitro > 40 && self.nitroTier === 'NONE';
    const brakeDoubleTapped =
      close && Math.abs(deltaDist) < 5 && Math.abs(self.lateralOffset - player.lateralOffset) < 2.6 && self.spin360Cooldown <= 0;

    return {
      throttle,
      steer,
      brakeHeld: false,
      brakeDoubleTapped,
      nitroPressed,
      nitroDoubleTapped: false,
      routeSwipe: 0,
      cameraCyclePressed: false,
      pausePressed: false,
      resetPressed: false,
      overdriveHackPressed: false,
    };
  }
}
