/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import type { SurfaceType, Vec3 } from '../types/CarTypes';
import type {
  RampDef,
  SplineStation,
  TouchDriveCluster,
  TouchDriveOption,
  TrackDefinition,
} from '../types/TrackTypes';
import {
  catmullRomScalar,
  clamp,
  degToRad,
  lerp,
  v3Cross,
  v3Normalize,
} from '../core/MathUtils';
import type { TrackQueryAPI } from '../physics/VehiclePhysics';

export class SplineMath implements TrackQueryAPI {
  readonly def: TrackDefinition;
  readonly stations: SplineStation[] = [];
  readonly totalLength: number;
  readonly touchDriveClusters: TouchDriveCluster[] = [];

  constructor(def: TrackDefinition, reverse = false) {
    this.def = def;
    const rawNodes = reverse ? [...def.nodes].reverse() : [...def.nodes];
    const n = rawNodes.length;

    // Dense oversampling first to build uniform arc-length parameterization (4.0m stations)
    const densePts: Array<{ x: number; y: number; z: number; bank: number; width: number; tunnel: boolean; bridge: boolean; surface: SurfaceType; s: number }> = [];
    const subPerSeg = 32;
    let accum = 0;

    for (let i = 0; i < n; i++) {
      const p0 = rawNodes[(i - 1 + n) % n];
      const p1 = rawNodes[i];
      const p2 = rawNodes[(i + 1) % n];
      const p3 = rawNodes[(i + 2) % n];

      for (let j = 0; j < subPerSeg; j++) {
        const t = j / subPerSeg;
        const x = catmullRomScalar(p0.x, p1.x, p2.x, p3.x, t);
        const y = catmullRomScalar(p0.y, p1.y, p2.y, p3.y, t);
        const z = catmullRomScalar(p0.z, p1.z, p2.z, p3.z, t);
        const bank = lerp(p1.bankDeg ?? 0, p2.bankDeg ?? 0, t);
        const width = lerp(p1.roadWidth ?? def.defaultRoadWidth, p2.roadWidth ?? def.defaultRoadWidth, t);
        const tunnel = Boolean(t < 0.5 ? p1.tunnel : p2.tunnel);
        const bridge = Boolean(t < 0.5 ? p1.bridge : p2.bridge);
        const surface: SurfaceType = t < 0.5 ? (p1.surface ?? 'TARMAC') : (p2.surface ?? 'TARMAC');

        if (densePts.length > 0) {
          const prev = densePts[densePts.length - 1];
          accum += Math.hypot(x - prev.x, y - prev.y, z - prev.z);
        }
        densePts.push({ x, y, z, bank, width, tunnel, bridge, surface, s: accum });
      }
    }

    // Close loop distance
    const last = densePts[densePts.length - 1];
    const first = densePts[0];
    this.totalLength = accum + Math.hypot(first.x - last.x, first.y - last.y, first.z - last.z);

    // Resample to uniform ~4.0m stations
    const stationCount = Math.max(120, Math.round(this.totalLength / 4.0));
    const step = this.totalLength / stationCount;
    let dIdx = 0;

    for (let i = 0; i < stationCount; i++) {
      const targetS = i * step;
      while (dIdx < densePts.length - 2 && densePts[dIdx + 1].s < targetS) {
        dIdx += 1;
      }
      const a = densePts[dIdx];
      const b = densePts[(dIdx + 1) % densePts.length];
      const span = b.s > a.s ? b.s - a.s : Math.max(0.01, this.totalLength - a.s);
      const t = clamp((targetS - a.s) / span, 0, 1);

      this.stations.push({
        dist: targetS,
        pos: { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) },
        tangent: { x: 0, y: 0, z: -1 },
        right: { x: 1, y: 0, z: 0 },
        up: { x: 0, y: 1, z: 0 },
        bankRad: degToRad(lerp(a.bank, b.bank, t)),
        roadWidth: lerp(a.width, b.width, t),
        curvature: 0,
        tunnel: a.tunnel,
        bridge: a.bridge,
        surface: a.surface,
      });
    }

    // Compute Frenet-Up-Stabilized orthonormal frames + curvature
    const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
    const count = this.stations.length;
    for (let i = 0; i < count; i++) {
      const prev = this.stations[(i - 1 + count) % count];
      const curr = this.stations[i];
      const next = this.stations[(i + 1) % count];

      v3Normalize(curr.tangent, {
        x: next.pos.x - prev.pos.x,
        y: next.pos.y - prev.pos.y,
        z: next.pos.z - prev.pos.z,
      });
      v3Cross(curr.right, curr.tangent, worldUp);
      v3Normalize(curr.right, curr.right);
      v3Cross(curr.up, curr.right, curr.tangent);
      v3Normalize(curr.up, curr.up);

      // Rotate right/up by bank angle around tangent (Rodrigues rotation)
      if (Math.abs(curr.bankRad) > 0.001) {
        const c = Math.cos(curr.bankRad);
        const s = Math.sin(curr.bankRad);
        const rx = curr.right.x * c + curr.up.x * s;
        const ry = curr.right.y * c + curr.up.y * s;
        const rz = curr.right.z * c + curr.up.z * s;
        const ux = curr.up.x * c - curr.right.x * s;
        const uy = curr.up.y * c - curr.right.y * s;
        const uz = curr.up.z * c - curr.right.z * s;
        curr.right.x = rx; curr.right.y = ry; curr.right.z = rz;
        curr.up.x = ux; curr.up.y = uy; curr.up.z = uz;
      }
    }

    // Compute signed horizontal curvature
    for (let i = 0; i < count; i++) {
      const p = this.stations[(i - 2 + count) % count].tangent;
      const nx = this.stations[(i + 2) % count].tangent;
      const crossY = p.z * nx.x - p.x * nx.z;
      this.stations[i].curvature = clamp(crossY / (step * 4), -0.025, 0.025);
    }

    // Build TouchDrive route option clusters around ramps & blue nitro bottles
    for (const ramp of def.ramps) {
      const d = this.wrapDist(ramp.splineDist * (this.totalLength / Math.max(1, def.lengthMetersHint)));
      const st = this.getStationAt(d);
      const isBarrel = ramp.type === 'BARREL_LEFT' || ramp.type === 'BARREL_RIGHT';
      const options: TouchDriveOption[] = [
        {
          id: `${ramp.id}_main`,
          label: 'MAIN',
          icon: 'MAIN_LINE',
          targetDist: d,
          targetLateral: ramp.lateralOffset > 0 ? -4.5 : 4.5,
          worldPos: {
            x: st.pos.x + st.right.x * (ramp.lateralOffset > 0 ? -4.5 : 4.5),
            y: st.pos.y + 3.2,
            z: st.pos.z + st.right.z * (ramp.lateralOffset > 0 ? -4.5 : 4.5),
          },
        },
        {
          id: `${ramp.id}_ramp`,
          label: isBarrel ? 'BARREL' : 'RAMP',
          icon: isBarrel ? 'BARREL' : 'RAMP',
          targetDist: d,
          targetLateral: ramp.lateralOffset,
          worldPos: {
            x: st.pos.x + st.right.x * ramp.lateralOffset,
            y: st.pos.y + 3.8,
            z: st.pos.z + st.right.z * ramp.lateralOffset,
          },
        },
      ];
      options.sort((a, b) => a.targetLateral - b.targetLateral);
      this.touchDriveClusters.push({
        triggerDist: this.wrapDist(d - 120),
        endDist: this.wrapDist(d + 20),
        options,
      });
    }
  }

  wrapDist(dist: number): number {
    const m = dist % this.totalLength;
    return m < 0 ? m + this.totalLength : m;
  }

  getShoulderWidth(): number {
    return this.def.shoulderWidth;
  }

  getStationAt(dist: number): SplineStation {
    const d = this.wrapDist(dist);
    const count = this.stations.length;
    const fIdx = (d / this.totalLength) * count;
    const i0 = Math.floor(fIdx) % count;
    const i1 = (i0 + 1) % count;
    const a = this.stations[i0];
    const b = this.stations[i1];
    const t = fIdx - Math.floor(fIdx);

    const pos: Vec3 = { x: lerp(a.pos.x, b.pos.x, t), y: lerp(a.pos.y, b.pos.y, t), z: lerp(a.pos.z, b.pos.z, t) };
    const tangent: Vec3 = { x: 0, y: 0, z: -1 };
    const right: Vec3 = { x: 1, y: 0, z: 0 };
    const up: Vec3 = { x: 0, y: 1, z: 0 };
    v3Normalize(tangent, { x: lerp(a.tangent.x, b.tangent.x, t), y: lerp(a.tangent.y, b.tangent.y, t), z: lerp(a.tangent.z, b.tangent.z, t) });
    v3Normalize(right, { x: lerp(a.right.x, b.right.x, t), y: lerp(a.right.y, b.right.y, t), z: lerp(a.right.z, b.right.z, t) });
    v3Normalize(up, { x: lerp(a.up.x, b.up.x, t), y: lerp(a.up.y, b.up.y, t), z: lerp(a.up.z, b.up.z, t) });

    return {
      dist: d,
      pos,
      tangent,
      right,
      up,
      bankRad: lerp(a.bankRad, b.bankRad, t),
      roadWidth: lerp(a.roadWidth, b.roadWidth, t),
      curvature: lerp(a.curvature, b.curvature, t),
      tunnel: a.tunnel,
      bridge: a.bridge,
      surface: a.surface,
    };
  }

  getSurfaceAt(dist: number, lateral: number): SurfaceType {
    const d = this.wrapDist(dist);
    const scale = this.totalLength / Math.max(1, this.def.lengthMetersHint);

    for (const z of this.def.surfaces) {
      const s0 = z.startDist * scale;
      const s1 = z.endDist * scale;
      if (d >= s0 && d <= s1 && lateral >= z.lateralMin && lateral <= z.lateralMax) {
        return z.surface;
      }
    }

    const st = this.getStationAt(d);
    if (Math.abs(lateral) > st.roadWidth * 0.5 + 0.35) {
      return 'OFFROAD';
    }
    return st.surface;
  }

  getRampAt(dist: number, lateral: number): { ramp: RampDef; progress: number } | null {
    const d = this.wrapDist(dist);
    const scale = this.totalLength / Math.max(1, this.def.lengthMetersHint);
    for (const r of this.def.ramps) {
      const start = r.splineDist * scale;
      const end = start + r.length;
      if (d >= start && d <= end && Math.abs(lateral - r.lateralOffset) <= r.width * 0.62) {
        return { ramp: r, progress: (d - start) / r.length };
      }
    }
    return null;
  }

  getMinimapPoints(samples = 80): Array<{ x: number; z: number }> {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const raw: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < samples; i++) {
      const p = this.getStationAt((i / samples) * this.totalLength).pos;
      raw.push({ x: p.x, z: p.z });
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const span = Math.max(1, maxX - minX, maxZ - minZ);
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    return raw.map((p) => ({ x: (p.x - cx) / span, z: (p.z - cz) / span }));
  }

  worldToMinimap(x: number, z: number): { x: number; z: number } {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < this.stations.length; i += 4) {
      const p = this.stations[i].pos;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const span = Math.max(1, maxX - minX, maxZ - minZ);
    return { x: (x - (minX + maxX) * 0.5) / span, z: (z - (minZ + maxZ) * 0.5) / span };
  }
}
