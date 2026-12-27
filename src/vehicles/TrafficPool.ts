/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { CarRuntimeState } from '../types/CarTypes';
import type { SplineMath } from '../track/SplineMath';
import { triggerWreck } from '../physics/VehiclePhysics';
import { addNitro } from '../physics/NitroSystem';

interface TrafficCar {
  mesh: THREE.Group;
  dist: number;
  lane: number;
  speedMps: number;
  puntedTimer: number;
  puntedVelY: number;
  nearMissAwarded: boolean;
}

export class TrafficPool {
  private cars: TrafficCar[] = [];
  private group = new THREE.Group();
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];

  constructor(scene: THREE.Scene, track: SplineMath, count = 12) {
    const bodyGeo = new THREE.BoxGeometry(1.9, 1.15, 4.2);
    const cabinGeo = new THREE.BoxGeometry(1.6, 0.65, 2.2);
    const tailGeo = new THREE.BoxGeometry(1.6, 0.14, 0.1);
    this.geos.push(bodyGeo, cabinGeo, tailGeo);

    const colors = ['#cbd5e1', '#475569', '#991b1b', '#1e3a5f', '#71717a', '#ca8a04'];
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2, metalness: 0.7 });
    const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    this.mats.push(glassMat, tailMat);

    for (let i = 0; i < count; i++) {
      const m = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.45, metalness: 0.35 });
      this.mats.push(m);
      const g = new THREE.Group();
      const b = new THREE.Mesh(bodyGeo, m);
      b.position.y = 0.62;
      g.add(b);
      const c = new THREE.Mesh(cabinGeo, glassMat);
      c.position.set(0, 1.32, 0.1);
      g.add(c);
      const t = new THREE.Mesh(tailGeo, tailMat);
      t.position.set(0, 0.72, 2.12);
      g.add(t);

      const dist = ((i + 0.5) / count) * track.totalLength;
      const lane = i % 2 === 0 ? -7.2 : 7.2;
      this.group.add(g);
      this.cars.push({
        mesh: g,
        dist,
        lane,
        speedMps: 17 + (i % 4) * 2.5, // ~60-90 km/h
        puntedTimer: 0,
        puntedVelY: 0,
        nearMissAwarded: false,
      });
    }
    scene.add(this.group);
  }

  update(
    dt: number,
    player: CarRuntimeState,
    track: SplineMath
  ): { nearMiss: boolean; trafficHitWreck: boolean; trafficPunted: boolean } {
    let nearMiss = false;
    let trafficHitWreck = false;
    let trafficPunted = false;
    const len = track.totalLength;

    for (const tc of this.cars) {
      if (tc.puntedTimer > 0) {
        tc.puntedTimer -= dt;
        tc.puntedVelY -= 26 * dt;
        tc.mesh.position.y += tc.puntedVelY * dt;
        tc.mesh.rotation.x += 5.5 * dt;
        tc.mesh.rotation.z += 4.2 * dt;
        if (tc.puntedTimer <= 0) {
          tc.mesh.rotation.set(0, 0, 0);
          tc.dist = track.wrapDist(player.splineDist - 120);
          tc.nearMissAwarded = false;
        }
        continue;
      }

      tc.dist = track.wrapDist(tc.dist + tc.speedMps * dt);
      const st = track.getStationAt(tc.dist);
      tc.mesh.position.set(st.pos.x + st.right.x * tc.lane, st.pos.y, st.pos.z + st.right.z * tc.lane);
      tc.mesh.rotation.set(0, Math.atan2(-st.tangent.x, -st.tangent.z), 0);

      // Proximity check vs player
      let dDist = player.splineDist - tc.dist;
      if (dDist > len * 0.5) dDist -= len;
      if (dDist < -len * 0.5) dDist += len;
      const dLat = Math.abs(player.lateralOffset - tc.lane);

      if (Math.abs(dDist) > 16) {
        tc.nearMissAwarded = false;
        continue;
      }

      if (Math.abs(player.pos.y - st.pos.y) > 2.4 || player.wreckTimer > 0) continue;

      // Direct collision
      if (Math.abs(dDist) < 4.2 && dLat < 2.2) {
        if (player.nitroTier === 'SHOCKWAVE' || player.spin360Timer > 0) {
          tc.puntedTimer = 1.6;
          tc.puntedVelY = 16;
          trafficPunted = true;
          addNitro(player, 10);
        } else if (player.speedMps * 3.6 > 150) {
          triggerWreck(player);
          trafficHitWreck = true;
        }
        continue;
      }

      // Near miss (< 1.6m lateral clearance, > 160 km/h)
      if (!tc.nearMissAwarded && Math.abs(dDist) < 3.6 && dLat >= 2.2 && dLat <= 3.9 && player.speedMps * 3.6 > 160) {
        tc.nearMissAwarded = true;
        player.nearMissCount += 1;
        addNitro(player, 12);
        nearMiss = true;
      }
    }

    return { nearMiss, trafficHitWreck, trafficPunted };
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}
