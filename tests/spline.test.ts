/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import { describe, expect, it } from 'vitest';
import { TRACK_REGISTRY } from '../src/track/TrackRegistry';
import { SplineMath } from '../src/track/SplineMath';

describe('SplineMath Across All 6 Global Tracks (Chapter 16.2)', () => {
  for (const def of TRACK_REGISTRY) {
    it(`validates closed loop continuity & valid Frenet frames on ${def.name}`, () => {
      const spline = new SplineMath(def);
      expect(spline.totalLength).toBeGreaterThan(1500);
      expect(spline.stations.length).toBeGreaterThan(300);

      const first = spline.getStationAt(0);
      const last = spline.getStationAt(spline.totalLength);
      const gap = Math.hypot(
        first.pos.x - last.pos.x,
        first.pos.y - last.pos.y,
        first.pos.z - last.pos.z
      );
      expect(gap).toBeLessThan(0.5);

      for (const st of spline.stations) {
        expect(Number.isFinite(st.pos.x)).toBe(true);
        expect(Number.isFinite(st.tangent.x)).toBe(true);
        expect(Number.isFinite(st.right.x)).toBe(true);
        expect(Number.isFinite(st.up.x)).toBe(true);
      }
      for (const br of def.branches) {
        expect(br.startDist).toBeLessThan(br.endDist);
        expect(br.endDist).toBeLessThan(def.lengthMetersHint);
      }
    });
  }
});
