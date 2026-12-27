/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { ActiveQuality } from '../core/AssetBudget';

export class SceneManager {
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer | null = null;
  readonly supported: boolean;

  constructor(container: HTMLElement) {
    const test = document.createElement('canvas');
    const gl = test.getContext('webgl2') || test.getContext('webgl');
    if (!gl) {
      this.supported = false;
      return;
    }
    this.supported = true;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
  }

  applyQuality(quality: ActiveQuality, pixelRatio: number): void {
    if (!this.renderer) return;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.shadowMap.enabled = quality === 'HIGH';
  }

  resize(w: number, h: number): void {
    this.renderer?.setSize(Math.max(1, w), Math.max(1, h));
  }

  render(camera: THREE.Camera): void {
    this.renderer?.render(this.scene, camera);
  }

  dispose(): void {
    this.renderer?.dispose();
  }
}
