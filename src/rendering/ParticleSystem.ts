/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';

const POOL_SIZE = 400;

export class ParticleSystem {
  readonly points: THREE.Points;
  private pos = new Float32Array(POOL_SIZE * 3);
  private col = new Float32Array(POOL_SIZE * 3);
  private vel = new Float32Array(POOL_SIZE * 3);
  private life = new Float32Array(POOL_SIZE);
  private cursor = 0;
  private geo: THREE.BufferGeometry;
  private mat: THREE.PointsMaterial;
  private tex: THREE.CanvasTexture;
  private tmpColor = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));

    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    this.tex = new THREE.CanvasTexture(c);

    this.mat = new THREE.PointsMaterial({
      size: 0.72,
      map: this.tex,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);

    for (let i = 0; i < POOL_SIZE; i++) {
      this.pos[i * 3 + 1] = -9999;
    }
  }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, hex: string, ttl = 0.4, count = 1, spread = 0.7): void {
    this.tmpColor.set(hex);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % POOL_SIZE;
      const i3 = i * 3;
      this.pos[i3] = x + (Math.random() - 0.5) * spread;
      this.pos[i3 + 1] = y + (Math.random() - 0.5) * spread * 0.5;
      this.pos[i3 + 2] = z + (Math.random() - 0.5) * spread;
      this.vel[i3] = vx + (Math.random() - 0.5) * spread * 5;
      this.vel[i3 + 1] = vy + Math.random() * 3.5;
      this.vel[i3 + 2] = vz + (Math.random() - 0.5) * spread * 5;
      this.col[i3] = this.tmpColor.r;
      this.col[i3 + 1] = this.tmpColor.g;
      this.col[i3 + 2] = this.tmpColor.b;
      this.life[i] = ttl;
    }
  }

  burst(x: number, y: number, z: number, hex: string, count = 24): void {
    this.emit(x, y, z, 0, 3.8, 0, hex, 0.65, count, 2.2);
  }

  update(dt: number): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const i3 = i * 3;
      if (this.life[i] <= 0) {
        this.pos[i3 + 1] = -9999;
        continue;
      }
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      this.vel[i3 + 1] -= 4.2 * dt;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.points);
    this.geo.dispose();
    this.mat.dispose();
    this.tex.dispose();
  }
}
