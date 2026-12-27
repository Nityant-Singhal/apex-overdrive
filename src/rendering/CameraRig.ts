/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { CarRuntimeState } from '../types/CarTypes';
import type { CameraMode } from '../types/RaceTypes';
import { clamp, lerp } from '../core/MathUtils';

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  mode: CameraMode = 'ACTION';
  private curPos = new THREE.Vector3(0, 5, 12);
  private curLook = new THREE.Vector3(0, 1, 0);
  private curFov = 62;
  private shakeTimer = 0;
  private shakeAmp = 0;

  // Scratch vectors (zero GC in 60Hz loop!)
  private tmpForward = new THREE.Vector3();
  private tmpRight = new THREE.Vector3();
  private tmpDesiredPos = new THREE.Vector3();
  private tmpDesiredLook = new THREE.Vector3();

  // Garage orbit
  orbitAngle = 0.72;
  orbitPitch = 0.22;
  orbitDist = 7.4;
  autoOrbit = true;
  garageTargetX = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.25, 2800);
  }

  resize(w: number, h: number): void {
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  cycleMode(): CameraMode {
    const order: CameraMode[] = ['ACTION', 'STEADY', 'CLOSE', 'HOOD'];
    const next = order[(order.indexOf(this.mode) + 1) % order.length];
    this.mode = next;
    return next;
  }

  addShake(amp: number, duration = 0.24): void {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  updateGarage(dt: number): void {
    if (this.autoOrbit) this.orbitAngle += dt * 0.24;
    const tx = this.garageTargetX;
    this.camera.position.set(
      tx + Math.sin(this.orbitAngle) * Math.cos(this.orbitPitch) * this.orbitDist,
      0.95 + Math.sin(this.orbitPitch) * this.orbitDist,
      Math.cos(this.orbitAngle) * Math.cos(this.orbitPitch) * this.orbitDist
    );
    this.camera.lookAt(tx, 0.8, 0);
    if (Math.abs(this.camera.fov - 44) > 0.1) {
      this.camera.fov = lerp(this.camera.fov, 44, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }
  }

  updateRace(dt: number, car: CarRuntimeState, tangent: { x: number; y: number; z: number }): void {
    this.tmpForward.set(tangent.x, tangent.y, tangent.z).normalize();
    this.tmpRight.crossVectors(this.tmpForward, THREE.Object3D.DEFAULT_UP).normalize();

    // Dynamic FOV (62° -> 93° in Shockwave!)
    const speedFactor = clamp(car.speedMps / 110, 0, 1);
    const nitroFov =
      car.nitroTier === 'SHOCKWAVE'
        ? 13
        : car.nitroTier === 'BLUE' || car.nitroTier === 'ORANGE'
        ? 7
        : car.nitroTier === 'YELLOW'
        ? 4
        : 0;
    const targetFov = 62 + 18 * speedFactor + nitroFov + (this.mode === 'HOOD' ? 6 : 0);
    this.curFov = lerp(this.curFov, targetFov, Math.min(1, dt * 7));
    this.camera.fov = this.curFov;
    this.camera.updateProjectionMatrix();

    // Mode offsets
    let backDist = 8.4;
    let upDist = 3.2;
    let lookAhead = 16;
    let swingFactor = 2.6;
    if (this.mode === 'STEADY') {
      backDist = 8.8; upDist = 3.4; swingFactor = 0.6;
    } else if (this.mode === 'CLOSE') {
      backDist = 6.2; upDist = 2.15; lookAhead = 20; swingFactor = 1.6;
    } else if (this.mode === 'HOOD') {
      backDist = -0.35; upDist = 1.38; lookAhead = 34; swingFactor = 0;
    }

    if (!car.isGrounded) {
      backDist += 1.8;
      upDist += 0.9;
    }
    if (car.wreckTimer > 0) {
      backDist += 3.2;
      upDist += 2.6;
    }

    const driftSwing = car.isDrifting ? car.slipAngle * swingFactor : 0;
    this.tmpDesiredPos.set(car.pos.x, car.pos.y, car.pos.z)
      .addScaledVector(this.tmpForward, -backDist)
      .addScaledVector(THREE.Object3D.DEFAULT_UP, upDist)
      .addScaledVector(this.tmpRight, driftSwing);

    this.tmpDesiredLook.set(car.pos.x, car.pos.y + (car.isGrounded ? 1.15 : 0.4), car.pos.z)
      .addScaledVector(this.tmpForward, lookAhead);

    const smooth = this.mode === 'HOOD' ? 28 : 10.5;
    this.curPos.lerp(this.tmpDesiredPos, Math.min(1, dt * smooth));
    this.curLook.lerp(this.tmpDesiredLook, Math.min(1, dt * (smooth + 2)));

    this.camera.position.copy(this.curPos);

    // Subtle speed & impact shake
    let shake = car.nitroTier === 'SHOCKWAVE' ? 0.12 : speedFactor * 0.025;
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      shake += this.shakeAmp;
      if (this.shakeTimer <= 0) this.shakeAmp = 0;
    }
    if (shake > 0.002 && this.mode !== 'HOOD') {
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
    }

    this.camera.lookAt(this.curLook);

    // Subtle horizon roll during drifts in ACTION mode
    if (this.mode === 'ACTION' && car.isDrifting) {
      this.camera.rotateZ(car.slipAngle * -0.09);
    }
  }
}
