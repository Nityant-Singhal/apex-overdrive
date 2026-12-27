/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { CarSpec, NitroTier } from '../types/CarTypes';
import type { CarCustomization } from '../types/SaveTypes';
import { createCarbonTexture } from '../rendering/ProceduralTextures';
import { createClearcoatMaterial, createNitroPlasmaMaterial, createShockwaveMaterial } from '../rendering/Shaders';

export interface CarVisual {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
  spoiler: THREE.Group;
  exhaustOuter: THREE.Mesh[];
  exhaustCore: THREE.Mesh[];
  shockwaveDome: THREE.Mesh;
  underglow: THREE.Mesh;
  caliperMats: THREE.MeshStandardMaterial[];
  taillightMat: THREE.MeshStandardMaterial;
  applyCustomization: (c: CarCustomization) => void;
  updateVisuals: (
    dt: number,
    time: number,
    speedMps: number,
    steer: number,
    slipAngle: number,
    nitroTier: NitroTier,
    braking: boolean,
    invulnTimer: number
  ) => void;
  dispose: () => void;
}

let cachedGlowTex: THREE.CanvasTexture | null = null;
function getGlowTexture(): THREE.CanvasTexture {
  if (cachedGlowTex) return cachedGlowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  cachedGlowTex = new THREE.CanvasTexture(c);
  return cachedGlowTex;
}

/**
 * Procedural Sculpted Hypercar Mesh Factory (Chapter 10.1):
 * ExtrudeGeometry aerodynamic silhouette, tinted canopy, multi-spoke rims,
 * glowing brake calipers, active aero spoiler, dual/quad plasma exhausts, Shockwave sphere.
 */
export function createCarMesh(spec: CarSpec, custom: CarCustomization, isGhost = false): CarVisual {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const rg = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const rm = <T extends THREE.Material>(m: T): T => { mats.push(m); return m; };

  const { length: L, width: W, height: H } = spec.dimensions;
  const halfW = W * 0.5;
  const isProto = spec.visualStyle.chassisProfile === 'PROTOTYPE';
  const isTrack = spec.visualStyle.chassisProfile === 'TRACK';

  const paintShaderMat = rm(
    isGhost
      ? new THREE.MeshBasicMaterial({ color: '#2ec5ff', wireframe: false, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending })
      : createClearcoatMaterial(custom.paint, custom.finish)
  );

  const carbonTex = createCarbonTexture();
  const carbonMat = rm(
    new THREE.MeshStandardMaterial({
      map: carbonTex,
      color: '#181c24',
      roughness: 0.42,
      metalness: 0.55,
      transparent: isGhost,
      opacity: isGhost ? 0.25 : 1,
    })
  );

  const glassMat = rm(
    new THREE.MeshPhysicalMaterial({
      color: '#0a1220',
      roughness: 0.08,
      metalness: 0.9,
      clearcoat: 1.0,
      transparent: true,
      opacity: isGhost ? 0.25 : 0.88,
    })
  );

  const rimMat = rm(new THREE.MeshStandardMaterial({ color: custom.rimColor, metalness: 0.85, roughness: 0.22 }));
  const caliperMat = rm(new THREE.MeshStandardMaterial({ color: custom.caliperColor, emissive: '#ff4500', emissiveIntensity: 0.05 }));
  const tireMat = rm(new THREE.MeshStandardMaterial({ color: '#111419', roughness: 0.88 }));
  const headlightMat = rm(new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#eef7ff', emissiveIntensity: 2.2 }));
  const taillightMat = rm(new THREE.MeshStandardMaterial({ color: '#ff2233', emissive: '#ff1122', emissiveIntensity: 2.0 }));

  // 1. Sculpted Multi-Segment Extruded Side Profile!
  const shape = new THREE.Shape();
  shape.moveTo(-L * 0.48, 0.28);
  shape.lineTo(-L * 0.5, 0.46);          // Low front splitter lip
  shape.lineTo(-L * 0.38, 0.68);         // Nose cone
  shape.quadraticCurveTo(-L * 0.16, 0.86, -L * 0.08, H * 0.92); // Windshield rake
  shape.lineTo(L * 0.14, H * (isProto ? 0.96 : 1.0));           // Roofline
  shape.quadraticCurveTo(L * 0.32, H * 0.82, L * 0.48, 0.78);   // Rear engine deck
  shape.lineTo(L * 0.5, 0.42);           // Diffuser tail
  shape.lineTo(L * 0.42, 0.26);
  shape.closePath();

  const bodyDepth = W * 0.78;
  const extrudeGeo = rg(
    new THREE.ExtrudeGeometry(shape, {
      depth: bodyDepth,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.14,
      bevelThickness: 0.16,
    })
  );
  // Orient so X is lateral, Y is up, -Z is nose forward
  extrudeGeo.translate(0, 0, -bodyDepth * 0.5);
  extrudeGeo.rotateY(-Math.PI * 0.5);

  const mainMesh = new THREE.Mesh(extrudeGeo, paintShaderMat);
  bodyPivot.add(mainMesh);

  // Rear haunches / widebody fender flares
  for (const side of [-1, 1]) {
    const fFender = new THREE.Mesh(rg(new THREE.BoxGeometry(0.32, 0.32, 1.38)), paintShaderMat);
    fFender.position.set(side * (halfW - 0.18), 0.58, -L * 0.28);
    bodyPivot.add(fFender);

    const rFender = new THREE.Mesh(rg(new THREE.BoxGeometry(0.38, 0.38, 1.56)), paintShaderMat);
    rFender.position.set(side * (halfW - 0.16), 0.64, L * 0.26);
    bodyPivot.add(rFender);

    // Carbon side skirt aero blade
    const skirt = new THREE.Mesh(rg(new THREE.BoxGeometry(0.14, 0.12, L * 0.56)), carbonMat);
    skirt.position.set(side * (halfW - 0.06), 0.26, 0);
    bodyPivot.add(skirt);
  }

  // Front carbon splitter & rear diffuser
  const splitter = new THREE.Mesh(rg(new THREE.BoxGeometry(W * 0.96, 0.08, 0.45)), carbonMat);
  splitter.position.set(0, 0.24, -L * 0.49);
  bodyPivot.add(splitter);

  const diffuser = new THREE.Mesh(rg(new THREE.BoxGeometry(W * 0.92, 0.22, 0.42)), carbonMat);
  diffuser.position.set(0, 0.32, L * 0.47);
  bodyPivot.add(diffuser);

  // Livery center racing stripe
  const liveryMat = rm(new THREE.MeshBasicMaterial({ color: custom.rimColor, transparent: true, opacity: custom.livery === 'NONE' ? 0 : 0.85 }));
  const stripe = new THREE.Mesh(rg(new THREE.BoxGeometry(0.28, 0.04, L * 0.82)), liveryMat);
  stripe.position.set(0, 0.84, 0.15);
  bodyPivot.add(stripe);

  // 2. Tinted Glass Cockpit Canopy
  const canopy = new THREE.Mesh(rg(new THREE.BoxGeometry(W * 0.64, 0.34, L * 0.38)), glassMat);
  canopy.position.set(0, H * 0.84, -L * 0.04);
  bodyPivot.add(canopy);

  // Prototype dorsal fin
  if (isProto || spec.visualStyle.wingType === 'DUAL_FIN') {
    const fin = new THREE.Mesh(rg(new THREE.BoxGeometry(0.07, 0.48, 1.45)), rimMat);
    fin.position.set(0, H * 0.95, L * 0.28);
    bodyPivot.add(fin);
  }

  // 3. Signature Headlight DRLs & Full-Width Crimson Taillight Bar
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(rg(new THREE.BoxGeometry(0.46, 0.07, 0.12)), headlightMat);
    hl.position.set(side * (W * 0.33), 0.56, -L * 0.52);
    bodyPivot.add(hl);
  }
  const tailBar = new THREE.Mesh(rg(new THREE.BoxGeometry(W * 0.9, 0.12, 0.12)), taillightMat);
  tailBar.position.set(0, 0.68, L * 0.56);
  bodyPivot.add(tailBar);

  // 4. Active Rear Spoiler
  const spoiler = new THREE.Group();
  spoiler.position.set(0, isTrack ? 1.24 : 1.08, L * 0.48);
  if (spec.visualStyle.wingType !== 'NONE') {
    const wingW = isTrack ? W + 0.28 : W * 0.96;
    const blade = new THREE.Mesh(rg(new THREE.BoxGeometry(wingW, 0.07, 0.42)), carbonMat);
    spoiler.add(blade);
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(rg(new THREE.BoxGeometry(0.07, 0.34, 0.24)), carbonMat);
      strut.position.set(side * (wingW * 0.26), -0.17, 0);
      spoiler.add(strut);
      const endplate = new THREE.Mesh(rg(new THREE.BoxGeometry(0.05, 0.28, 0.52)), rimMat);
      endplate.position.set(side * (wingW * 0.5), 0.02, 0.02);
      spoiler.add(endplate);
    }
  }
  bodyPivot.add(spoiler);

  // 5. Deep-dish Wheels + Front Steer Pivots + Brake Calipers
  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const tireGeo = rg(new THREE.CylinderGeometry(0.4, 0.4, 0.34, 20));
  tireGeo.rotateZ(Math.PI * 0.5);
  const hubGeo = rg(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 10));
  hubGeo.rotateZ(Math.PI * 0.5);
  const calGeo = rg(new THREE.BoxGeometry(0.18, 0.22, 0.2));

  const wPos: Array<[number, number, number, boolean]> = [
    [-halfW + 0.05, 0.4, -L * 0.3, true],
    [halfW - 0.05, 0.4, -L * 0.3, true],
    [-halfW + 0.04, 0.42, L * 0.29, false],
    [halfW - 0.04, 0.42, L * 0.29, false],
  ];

  for (const [wx, wy, wz, isFront] of wPos) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    const spinGroup = new THREE.Group();
    spinGroup.add(new THREE.Mesh(tireGeo, tireMat));
    spinGroup.add(new THREE.Mesh(hubGeo, rimMat));
    steerPivot.add(spinGroup);

    const cal = new THREE.Mesh(calGeo, caliperMat);
    cal.position.set(wx > 0 ? -0.1 : 0.1, 0.05, 0.18);
    steerPivot.add(cal);

    root.add(steerPivot);
    wheels.push(spinGroup);
    if (isFront) frontSteerPivots.push(steerPivot);
  }

  // 6. Feathered Radial Underglow Plane
  const glowMat = rm(
    new THREE.MeshBasicMaterial({
      color: custom.underglow,
      map: getGlowTexture(),
      transparent: true,
      opacity: isGhost ? 0 : 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const underglow = new THREE.Mesh(rg(new THREE.PlaneGeometry(W + 1.9, L + 1.8)), glowMat);
  underglow.rotation.x = -Math.PI * 0.5;
  underglow.position.y = 0.07;
  root.add(underglow);

  // 7. Dual / Quad Animated Plasma Nitro Cones
  const exhaustOuter: THREE.Mesh[] = [];
  const exhaustCore: THREE.Mesh[] = [];
  const plasmaMat = rm(createNitroPlasmaMaterial('#ffd000'));
  const coreMat = rm(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
  const outerConeGeo = rg(new THREE.ConeGeometry(0.22, 2.2, 12));
  outerConeGeo.rotateX(Math.PI * 0.5);
  const coreConeGeo = rg(new THREE.ConeGeometry(0.11, 1.4, 10));
  coreConeGeo.rotateX(Math.PI * 0.5);

  const xs = spec.visualStyle.exhaustCount === 4 ? [-0.52, -0.26, 0.26, 0.52] : [-0.36, 0.36];
  for (const ex of xs) {
    const o = new THREE.Mesh(outerConeGeo, plasmaMat);
    o.position.set(ex, 0.42, L * 0.53 + 0.9);
    o.visible = false;
    bodyPivot.add(o);
    exhaustOuter.push(o);

    const cMesh = new THREE.Mesh(coreConeGeo, coreMat);
    cMesh.position.set(ex, 0.42, L * 0.53 + 0.6);
    cMesh.visible = false;
    bodyPivot.add(cMesh);
    exhaustCore.push(cMesh);
  }

  // 8. Shockwave Plasma Energy Dome
  const swMat = rm(createShockwaveMaterial());
  const shockwaveDome = new THREE.Mesh(rg(new THREE.SphereGeometry(2.9, 20, 14)), swMat);
  shockwaveDome.scale.set(0.95, 0.6, 1.46);
  shockwaveDome.position.set(0, 0.72, 0.1);
  shockwaveDome.visible = false;
  root.add(shockwaveDome);

  return {
    root,
    bodyPivot,
    wheels,
    frontSteerPivots,
    spoiler,
    exhaustOuter,
    exhaustCore,
    shockwaveDome,
    underglow,
    caliperMats: [caliperMat],
    taillightMat,
    applyCustomization: (c: CarCustomization) => {
      if ('uniforms' in paintShaderMat && (paintShaderMat as THREE.ShaderMaterial).uniforms.uBaseColor) {
        (paintShaderMat as THREE.ShaderMaterial).uniforms.uBaseColor.value.set(c.paint);
        const rough = c.finish === 'MATTE' ? 0.58 : c.finish === 'GLOSS' ? 0.1 : 0.18;
        (paintShaderMat as THREE.ShaderMaterial).uniforms.uRoughness.value = rough;
        (paintShaderMat as THREE.ShaderMaterial).uniforms.uIridescent.value = c.finish === 'IRIDESCENT' ? 1.0 : 0.0;
      }
      rimMat.color.set(c.rimColor);
      caliperMat.color.set(c.caliperColor);
      glowMat.color.set(c.underglow);
      liveryMat.color.set(c.rimColor);
      liveryMat.opacity = c.livery === 'NONE' ? 0 : 0.85;
    },
    updateVisuals: (dt, time, speedMps, steer, slipAngle, nitroTier, braking, invulnTimer) => {
      // Wheel spin & visual front steer (with drift counter-steer!)
      const spin = (speedMps / 0.4) * dt;
      for (const w of wheels) w.rotation.x -= spin;
      const steerAngle = Math.abs(slipAngle) > 0.08 ? -slipAngle * 0.65 : -steer * 0.42;
      for (const p of frontSteerPivots) p.rotation.y = steerAngle;

      // Active rear spoiler raises above 180 km/h (50 m/s) or acts as airbrake
      const highSpeed = speedMps > 50;
      const targetWingY = braking ? 1.24 : highSpeed ? 1.16 : isTrack ? 1.24 : 1.08;
      const targetWingTilt = braking ? -0.46 : highSpeed ? 0.06 : 0;
      spoiler.position.y += (targetWingY - spoiler.position.y) * Math.min(1, dt * 10);
      spoiler.rotation.x += (targetWingTilt - spoiler.rotation.x) * Math.min(1, dt * 10);

      // Taillight & brake caliper heat glow
      taillightMat.emissiveIntensity = braking ? 4.2 : 1.9;
      caliperMat.emissiveIntensity = braking ? 1.4 : 0.05;

      // Respawn invulnerability pulse
      root.visible = invulnTimer > 0 ? Math.floor(time * 14) % 2 === 0 : true;

      // Nitro flames
      if (nitroTier !== 'NONE' && !isGhost) {
        const tierHex =
          nitroTier === 'SHOCKWAVE'
            ? '#d500f9'
            : nitroTier === 'BLUE'
            ? '#00e5ff'
            : nitroTier === 'ORANGE'
            ? '#ff5500'
            : '#ffd000';
        plasmaMat.uniforms.uColor.value.set(tierHex);
        plasmaMat.uniforms.uTime.value = time;
        const lenScale = nitroTier === 'SHOCKWAVE' ? 1.95 : nitroTier === 'ORANGE' ? 1.55 : nitroTier === 'BLUE' ? 1.4 : 1.05;
        for (const o of exhaustOuter) {
          o.visible = true;
          o.scale.set(nitroTier === 'SHOCKWAVE' ? 1.55 : 1.0, nitroTier === 'SHOCKWAVE' ? 1.55 : 1.0, lenScale);
          o.position.z = L * 0.53 + 0.85 * lenScale;
        }
        for (const cMesh of exhaustCore) {
          cMesh.visible = true;
          cMesh.scale.set(1, 1, lenScale * 0.85);
          cMesh.position.z = L * 0.53 + 0.55 * lenScale;
        }
      } else {
        for (const o of exhaustOuter) o.visible = false;
        for (const cMesh of exhaustCore) cMesh.visible = false;
      }

      // Shockwave aura dome
      if (nitroTier === 'SHOCKWAVE' && !isGhost) {
        shockwaveDome.visible = true;
        swMat.uniforms.uTime.value = time;
      } else {
        shockwaveDome.visible = false;
      }
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      carbonTex.dispose();
    },
  };
}
