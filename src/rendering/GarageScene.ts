/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';

export class GarageScene {
  readonly group = new THREE.Group();

  constructor(scene: THREE.Scene) {
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(30, 30, 0.2, 64),
      new THREE.MeshStandardMaterial({ color: '#141923', metalness: 0.55, roughness: 0.34 })
    );
    floor.position.y = -0.14;
    this.group.add(floor);

    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.45, 0.22, 64),
      new THREE.MeshStandardMaterial({ color: '#1b2230', metalness: 0.72, roughness: 0.22 })
    );
    turntable.position.y = -0.05;
    this.group.add(turntable);

    const ringGold = new THREE.Mesh(
      new THREE.TorusGeometry(4.32, 0.045, 12, 72),
      new THREE.MeshBasicMaterial({ color: '#e5b869' })
    );
    ringGold.rotation.x = Math.PI * 0.5;
    ringGold.position.y = 0.06;
    this.group.add(ringGold);

    const ringBlue = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.03, 10, 72),
      new THREE.MeshBasicMaterial({ color: '#2ec5ff', transparent: true, opacity: 0.55 })
    );
    ringBlue.rotation.x = Math.PI * 0.5;
    ringBlue.position.y = 0.04;
    this.group.add(ringBlue);

    // Overhead soft studio lightboxes
    for (const z of [-6, 0, 6]) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(14, 0.1, 0.6),
        new THREE.MeshBasicMaterial({ color: z === 0 ? '#f8fafc' : '#cbd5e1' })
      );
      box.position.set(0, 6.4, z);
      this.group.add(box);
    }

    const key = new THREE.DirectionalLight('#fff5e6', 2.5);
    key.position.set(8, 11, 9);
    this.group.add(key);

    const rimCool = new THREE.PointLight('#6ec5ff', 14, 24);
    rimCool.position.set(-7, 3.8, -5);
    this.group.add(rimCool);

    const rimWarm = new THREE.PointLight('#f0cb8d', 11, 22);
    rimWarm.position.set(6.5, 3.2, 4);
    this.group.add(rimWarm);

    this.group.add(new THREE.AmbientLight('#b8c7dc', 1.05));
    this.group.visible = false;
    scene.add(this.group);
  }

  activate(scene: THREE.Scene): void {
    scene.background = new THREE.Color('#0c1018');
    scene.fog = new THREE.FogExp2('#0e131d', 0.025);
    this.group.visible = true;
  }

  hide(): void {
    this.group.visible = false;
  }
}
