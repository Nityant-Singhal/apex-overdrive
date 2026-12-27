/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { CarRuntimeState } from '../types/CarTypes';
import type { TimeOfDay, TrackDefinition } from '../types/TrackTypes';
import { addNitro } from '../physics/NitroSystem';
import { createBuildingTexture, createChevronTexture, createFinishTexture, createRoadMaps } from '../rendering/ProceduralTextures';
import { SplineMath } from './SplineMath';

interface BottleInstance {
  id: string;
  dist: number;
  lateral: number;
  tier: 'YELLOW' | 'BLUE';
  mesh: THREE.Mesh;
  respawnTimer: number;
}

interface PropInstance {
  x: number;
  y: number;
  z: number;
  alive: boolean;
  index: number;
}

export interface CompiledTrack {
  spline: SplineMath;
  group: THREE.Group;
  update: (time: number, dt: number, raceProgress: number) => void;
  checkPickupsAndProps: (player: CarRuntimeState) => { bottle: 'YELLOW' | 'BLUE' | null; propSmashed: boolean };
  getTodLabel: () => string;
  dispose: () => void;
}

export function compileTrack(
  scene: THREE.Scene,
  def: TrackDefinition,
  reverse: boolean,
  timeOfDay: TimeOfDay
): CompiledTrack {
  const spline = new SplineMath(def, reverse);
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const animatedTexs: THREE.CanvasTexture[] = [];
  const bottles: BottleInstance[] = [];
  const props: PropInstance[] = [];

  const rg = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const rm = <T extends THREE.Material>(m: T): T => { mats.push(m); return m; };
  const rt = <T extends THREE.Texture>(t: T): T => { texs.push(t); return t; };

  const pal = def.palette;
  const effTod = timeOfDay === 'DYNAMIC' ? 'DAY' : timeOfDay;

  const skyTopHex = effTod === 'NIGHT' ? '#0a101f' : effTod === 'SUNSET' ? '#263254' : pal.skyTop;
  const skyBotHex = effTod === 'NIGHT' ? '#1c2840' : effTod === 'SUNSET' ? '#e3945f' : pal.skyBottom;
  const horizonHex = effTod === 'NIGHT' ? '#496e99' : effTod === 'SUNSET' ? '#ffd08c' : pal.horizonGlow;
  const fogHex = effTod === 'NIGHT' ? '#152036' : effTod === 'SUNSET' ? '#8c5e58' : pal.fogColor;
  let todLabel = timeOfDay === 'DYNAMIC' ? 'DYNAMIC • DAY' : timeOfDay;

  // Atmospheric Sky Dome
  const skyMat = rm(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(skyTopHex) },
        uBot: { value: new THREE.Color(skyBotHex) },
        uHor: { value: new THREE.Color(horizonHex) },
      },
      vertexShader: `
        varying vec3 vWp;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWp = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uBot;
        uniform vec3 uHor;
        varying vec3 vWp;
        void main() {
          float h = normalize(vWp).y;
          vec3 c = mix(uBot, uTop, smoothstep(-0.04, 0.62, h));
          float glow = exp(-abs(h - 0.02) * 10.5) * 0.34;
          gl_FragColor = vec4(mix(c, uHor, glow), 1.0);
        }
      `,
    })
  );
  group.add(new THREE.Mesh(rg(new THREE.SphereGeometry(2600, 32, 20)), skyMat));

  const fog = new THREE.FogExp2(fogHex, pal.fogDensity);
  scene.fog = fog;
  scene.background = new THREE.Color(skyBotHex);

  const hemi = new THREE.HemisphereLight(
    effTod === 'NIGHT' ? '#8eaad1' : pal.ambientColor,
    fogHex,
    effTod === 'NIGHT' ? 1.15 : pal.ambientIntensity
  );
  group.add(hemi);

  const sun = new THREE.DirectionalLight(
    effTod === 'NIGHT' ? '#c9dcf2' : effTod === 'SUNSET' ? '#ffcb85' : pal.sunColor,
    effTod === 'NIGHT' ? 1.35 : pal.sunIntensity
  );
  sun.position.set(...pal.sunPos);
  group.add(sun);

  // Ground Plane
  const ground = new THREE.Mesh(
    rg(new THREE.PlaneGeometry(5600, 5600)),
    rm(
      new THREE.MeshStandardMaterial({
        color: pal.groundColor,
        roughness: def.biome === 'golden_bay' || def.biome === 'alpine_nightfall' ? 0.25 : 0.92,
        metalness: def.biome === 'golden_bay' || def.biome === 'alpine_nightfall' ? 0.55 : 0.05,
      })
    )
  );
  ground.rotation.x = -Math.PI * 0.5;
  ground.position.y = -20;
  group.add(ground);

  // Road Ribbon + Wide Off-Track Shoulders + Barriers + Tunnels + Corner Chevrons
  const stations = spline.stations;
  const n = stations.length;
  const roadPos: number[] = [];
  const roadNorm: number[] = [];
  const roadUv: number[] = [];
  const roadIdx: number[] = [];
  const shPos: number[] = [];
  const shIdx: number[] = [];
  const railPos: number[] = [];
  const railIdx: number[] = [];
  const chevronMats = rm(new THREE.MeshBasicMaterial({ color: pal.chevronHex }));
  const chevronGeo = rg(new THREE.BoxGeometry(0.25, 1.3, 3.2));

  for (let i = 0; i <= n; i++) {
    const s = stations[i % n];
    const hw = s.roadWidth * 0.5;
    const ow = hw + def.shoulderWidth;

    const lR = { x: s.pos.x - s.right.x * hw, y: s.pos.y - s.right.y * hw, z: s.pos.z - s.right.z * hw };
    const rR = { x: s.pos.x + s.right.x * hw, y: s.pos.y + s.right.y * hw, z: s.pos.z + s.right.z * hw };
    const lO = { x: s.pos.x - s.right.x * ow, y: s.pos.y - s.right.y * ow - 0.04, z: s.pos.z - s.right.z * ow };
    const rO = { x: s.pos.x + s.right.x * ow, y: s.pos.y + s.right.y * ow - 0.04, z: s.pos.z + s.right.z * ow };

    roadPos.push(lR.x, lR.y, lR.z, rR.x, rR.y, rR.z);
    roadNorm.push(s.up.x, s.up.y, s.up.z, s.up.x, s.up.y, s.up.z);
    roadUv.push(0, i / n, 1, i / n);

    shPos.push(lO.x, lO.y, lO.z, lR.x, lR.y - 0.03, lR.z, rR.x, rR.y - 0.03, rR.z, rO.x, rO.y, rO.z);
    railPos.push(lO.x, lO.y, lO.z, lO.x, lO.y + 1.5, lO.z, rO.x, rO.y, rO.z, rO.x, rO.y + 1.5, rO.z);

    if (i < n) {
      const a = i * 2;
      roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      const b = i * 4;
      shIdx.push(b, b + 1, b + 4, b + 1, b + 5, b + 4, b + 2, b + 3, b + 6, b + 3, b + 7, b + 6);
      railIdx.push(b, b + 4, b + 1, b + 1, b + 4, b + 5, b + 2, b + 3, b + 6, b + 3, b + 7, b + 6);

      // Glowing corner chevrons for instant readability!
      if (i % 4 === 0 && Math.abs(s.curvature) > 0.0045) {
        const side = s.curvature > 0 ? -1 : 1;
        const chev = new THREE.Mesh(chevronGeo, chevronMats);
        chev.position.set(
          s.pos.x + s.right.x * side * (ow - 0.3),
          s.pos.y + 1.9,
          s.pos.z + s.right.z * side * (ow - 0.3)
        );
        chev.lookAt(s.pos.x + s.tangent.x * 10, s.pos.y + 1.9, s.pos.z + s.tangent.z * 10);
        group.add(chev);
      }

      // Tunnel arches where tunnel === true
      if (s.tunnel && i % 6 === 0) {
        const arch = new THREE.Mesh(
          rg(new THREE.TorusGeometry(ow + 0.5, 1.35, 8, 18, Math.PI)),
          rm(new THREE.MeshStandardMaterial({ color: '#262f3e', roughness: 0.72, metalness: 0.3 }))
        );
        arch.position.set(s.pos.x, s.pos.y, s.pos.z);
        const bm = new THREE.Matrix4().makeBasis(
          new THREE.Vector3(s.right.x, s.right.y, s.right.z),
          new THREE.Vector3(s.up.x, s.up.y, s.up.z),
          new THREE.Vector3(s.tangent.x, s.tangent.y, s.tangent.z)
        );
        arch.quaternion.setFromRotationMatrix(bm);
        group.add(arch);
      }
    }
  }

  const maps = createRoadMaps(def.biome);
  rt(maps.map); rt(maps.roughnessMap); rt(maps.emissiveMap);

  const roadGeo = rg(new THREE.BufferGeometry());
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNorm, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUv, 2));
  roadGeo.setIndex(roadIdx);
  group.add(
    new THREE.Mesh(
      roadGeo,
      rm(
        new THREE.MeshStandardMaterial({
          map: maps.map,
          color: '#d8dee8',
          roughnessMap: maps.roughnessMap,
          emissiveMap: maps.emissiveMap,
          emissive: '#ffffff',
          emissiveIntensity: effTod === 'NIGHT' ? 0.55 : 0.22,
          roughness: 0.68,
          metalness: 0.14,
        })
      )
    )
  );

  const shGeo = rg(new THREE.BufferGeometry());
  shGeo.setAttribute('position', new THREE.Float32BufferAttribute(shPos, 3));
  shGeo.setIndex(shIdx);
  shGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      shGeo,
      rm(new THREE.MeshStandardMaterial({ color: pal.shoulderColor, roughness: 0.94, side: THREE.DoubleSide }))
    )
  );

  const railGeo = rg(new THREE.BufferGeometry());
  railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3));
  railGeo.setIndex(railIdx);
  railGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      railGeo,
      rm(new THREE.MeshStandardMaterial({ color: '#6b7585', metalness: 0.72, roughness: 0.45, side: THREE.DoubleSide }))
    )
  );

  // Start / Finish Checker Line + Steel Gantry
  const fTex = rt(createFinishTexture());
  const st0 = spline.getStationAt(0);
  const fLine = new THREE.Mesh(
    rg(new THREE.PlaneGeometry(st0.roadWidth, 6.0)),
    rm(new THREE.MeshBasicMaterial({ map: fTex }))
  );
  fLine.position.set(st0.pos.x, st0.pos.y + 0.08, st0.pos.z);
  fLine.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(st0.right.x, st0.right.y, st0.right.z),
      new THREE.Vector3(st0.tangent.x, st0.tangent.y, st0.tangent.z),
      new THREE.Vector3(st0.up.x, st0.up.y, st0.up.z)
    )
  );
  group.add(fLine);

  // Boost Pads & Ramps
  const scale = spline.totalLength / Math.max(1, def.lengthMetersHint);
  const boostTex = rt(createChevronTexture('#2ec5ff', '#0d1d2e'));
  const rampTex = rt(createChevronTexture('#f5b841', '#291f0c'));
  const barrelTex = rt(createChevronTexture('#e86a4a', '#2e140e'));
  animatedTexs.push(boostTex, rampTex, barrelTex);

  for (const z of def.surfaces) {
    if (z.surface !== 'BOOST_PAD') continue;
    const mid = ((z.startDist + z.endDist) * 0.5) * scale;
    const len = (z.endDist - z.startDist) * scale;
    const lat = (z.lateralMin + z.lateralMax) * 0.5;
    const w = z.lateralMax - z.lateralMin;
    const s = spline.getStationAt(mid);
    const pad = new THREE.Mesh(
      rg(new THREE.PlaneGeometry(w, len)),
      rm(new THREE.MeshBasicMaterial({ map: boostTex, transparent: true, opacity: 0.9, side: THREE.DoubleSide }))
    );
    pad.position.set(s.pos.x + s.right.x * lat, s.pos.y + 0.14, s.pos.z + s.right.z * lat);
    pad.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(
        new THREE.Vector3(s.right.x, s.right.y, s.right.z),
        new THREE.Vector3(s.tangent.x, s.tangent.y, s.tangent.z),
        new THREE.Vector3(s.up.x, s.up.y, s.up.z)
      )
    );
    group.add(pad);
  }

  for (const r of def.ramps) {
    const d = (r.splineDist + r.length * 0.5) * scale;
    const s = spline.getStationAt(d);
    const isBarrel = r.type === 'BARREL_LEFT' || r.type === 'BARREL_RIGHT';
    const mesh = new THREE.Mesh(
      rg(new THREE.BoxGeometry(r.width, 0.72, r.length)),
      rm(
        new THREE.MeshStandardMaterial({
          map: isBarrel ? barrelTex : rampTex,
          emissiveMap: isBarrel ? barrelTex : rampTex,
          emissive: isBarrel ? '#e86a4a' : '#f5b841',
          emissiveIntensity: 0.42,
          roughness: 0.35,
        })
      )
    );
    mesh.position.set(s.pos.x + s.right.x * r.lateralOffset, s.pos.y + 1.55, s.pos.z + s.right.z * r.lateralOffset);
    mesh.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(
        new THREE.Vector3(s.right.x, s.right.y, s.right.z),
        new THREE.Vector3(s.up.x, s.up.y, s.up.z),
        new THREE.Vector3(s.tangent.x, s.tangent.y, s.tangent.z)
      )
    );
    mesh.rotateX(-0.15);
    if (isBarrel) mesh.rotateZ(r.type === 'BARREL_LEFT' ? -0.26 : 0.26);
    group.add(mesh);
  }

  // Collectible Nitro Bottles (Yellow +24, Blue +52)
  const bGeo = rg(new THREE.CylinderGeometry(0.45, 0.45, 1.5, 10));
  const yMat = rm(new THREE.MeshStandardMaterial({ color: '#ffd000', emissive: '#ffd000', emissiveIntensity: 1.2 }));
  const blMat = rm(new THREE.MeshStandardMaterial({ color: '#00e5ff', emissive: '#00e5ff', emissiveIntensity: 1.3 }));
  for (const b of def.bottles) {
    const d = b.splineDist * scale;
    const s = spline.getStationAt(d);
    const m = new THREE.Mesh(bGeo, b.tier === 'BLUE' ? blMat : yMat);
    m.position.set(s.pos.x + s.right.x * b.lateralOffset, s.pos.y + 1.2, s.pos.z + s.right.z * b.lateralOffset);
    group.add(m);
    bottles.push({ id: b.id, dist: d, lateral: b.lateralOffset, tier: b.tier, mesh: m, respawnTimer: 0 });
  }

  // Destructible Prop Clusters (Single InstancedMesh draw call!)
  let totalProps = 0;
  for (const c of def.propClusters) totalProps += c.count;
  const pGeo = rg(new THREE.BoxGeometry(1.1, 1.1, 1.1));
  const pMat = rm(new THREE.MeshStandardMaterial({ color: '#e59a3a', roughness: 0.55, metalness: 0.2 }));
  const propInst = new THREE.InstancedMesh(pGeo, pMat, Math.max(1, totalProps));
  const dummy = new THREE.Object3D();
  let pi = 0;
  for (const c of def.propClusters) {
    for (let k = 0; k < c.count; k++) {
      const d = (c.splineDist + k * 2.2) * scale;
      const s = spline.getStationAt(d);
      const lat = c.lateralOffset + (k % 2 === 0 ? 0 : 1.1);
      const px = s.pos.x + s.right.x * lat;
      const py = s.pos.y + 0.55;
      const pz = s.pos.z + s.right.z * lat;
      dummy.position.set(px, py, pz);
      dummy.updateMatrix();
      propInst.setMatrixAt(pi, dummy.matrix);
      props.push({ x: px, y: py, z: pz, alive: true, index: pi });
      pi += 1;
    }
  }
  propInst.instanceMatrix.needsUpdate = true;
  group.add(propInst);

  // Instanced Biome Landmarks (Low draw-call count <= 75!)
  const landmarkCount = 72;
  const lColor =
    def.biome === 'giza_sands' ? '#d4b077'
    : def.biome === 'himalayan_ridge' ? '#8ea0b5'
    : def.biome === 'neon_pudong' ? '#253042'
    : def.biome === 'kyoto_harbor' ? '#e3a1b2'
    : def.biome === 'alpine_nightfall' ? '#243b47'
    : '#d8764c';
  const lGeo =
    def.biome === 'giza_sands' ? rg(new THREE.ConeGeometry(34, 65, 4))
    : def.biome === 'himalayan_ridge' ? rg(new THREE.ConeGeometry(38, 105, 6))
    : def.biome === 'kyoto_harbor' ? rg(new THREE.DodecahedronGeometry(9, 0))
    : rg(new THREE.BoxGeometry(20, 75, 20));
  const isCityBiome = def.biome === 'golden_bay' || def.biome === 'neon_pudong';
  const bldgTex = isCityBiome
    ? rt(createBuildingTexture(def.biome === 'neon_pudong' ? '#243044' : '#334155', '#ffd89c'))
    : null;
  const lMat = rm(
    new THREE.MeshStandardMaterial({
      color: isCityBiome ? '#cbd5e1' : lColor,
      map: bldgTex ?? undefined,
      roughness: isCityBiome ? 0.42 : 0.76,
      metalness: isCityBiome ? 0.55 : 0.08,
    })
  );
  const landMesh = new THREE.InstancedMesh(lGeo, lMat, landmarkCount);
  for (let i = 0; i < landmarkCount; i++) {
    const s = spline.getStationAt((i / landmarkCount) * spline.totalLength);
    const side = i % 2 === 0 ? -1 : 1;
    const distOut = s.roadWidth * 0.5 + def.shoulderWidth + 28 + (i % 5) * 20;
    const sc = 0.65 + (i % 4) * 0.25;
    dummy.position.set(
      s.pos.x + s.right.x * side * distOut,
      s.pos.y + (def.biome === 'kyoto_harbor' ? 8 : 22 * sc) - 14,
      s.pos.z + s.right.z * side * distOut
    );
    dummy.scale.set(sc, sc * (def.biome === 'neon_pudong' ? 1.3 : 1), sc);
    dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
    dummy.updateMatrix();
    landMesh.setMatrixAt(i, dummy.matrix);
  }
  landMesh.instanceMatrix.needsUpdate = true;
  group.add(landMesh);

  scene.add(group);

  return {
    spline,
    group,
    getTodLabel: () => todLabel,
    update: (time, dt, progress) => {
      for (const tex of animatedTexs) tex.offset.y = -(time * 2.2) % 1;
      for (const b of bottles) {
        if (b.respawnTimer > 0) {
          b.respawnTimer -= dt;
          if (b.respawnTimer <= 0) b.mesh.visible = true;
        } else {
          b.mesh.rotation.y = time * 2.6;
        }
      }
      if (timeOfDay === 'DYNAMIC') {
        const p = Math.max(0, Math.min(1, progress));
        if (p < 0.5) {
          const t = p * 2;
          skyMat.uniforms.uTop.value.set(pal.skyTop).lerp(new THREE.Color('#263254'), t);
          skyMat.uniforms.uBot.value.set(pal.skyBottom).lerp(new THREE.Color('#e3945f'), t);
          todLabel = t < 0.5 ? 'DYNAMIC • DAY' : 'DYNAMIC • SUNSET';
        } else {
          const t = (p - 0.5) * 2;
          skyMat.uniforms.uTop.value.set('#263254').lerp(new THREE.Color('#0a101f'), t);
          skyMat.uniforms.uBot.value.set('#e3945f').lerp(new THREE.Color('#1c2840'), t);
          todLabel = t < 0.5 ? 'DYNAMIC • DUSK' : 'DYNAMIC • NIGHT';
        }
      }
    },
    checkPickupsAndProps: (player) => {
      let bottleHit: 'YELLOW' | 'BLUE' | null = null;
      let propSmashed = false;

      for (const b of bottles) {
        if (b.respawnTimer > 0) continue;
        let dd = Math.abs(player.splineDist - b.dist);
        if (dd > spline.totalLength * 0.5) dd = spline.totalLength - dd;
        if (dd < 4.0 && Math.abs(player.lateralOffset - b.lateral) < 2.6 && Math.abs(player.pos.y - spline.getStationAt(b.dist).pos.y) < 3.0) {
          b.respawnTimer = 6.0;
          b.mesh.visible = false;
          addNitro(player, b.tier === 'BLUE' ? 52 : 24);
          bottleHit = b.tier;
        }
      }

      for (const p of props) {
        if (!p.alive) continue;
        const dx = player.pos.x - p.x;
        const dz = player.pos.z - p.z;
        if (dx * dx + dz * dz < 6.0) {
          p.alive = false;
          dummy.position.set(0, -9999, 0);
          dummy.updateMatrix();
          propInst.setMatrixAt(p.index, dummy.matrix);
          propInst.instanceMatrix.needsUpdate = true;
          player.propsSmashed += 1;
          addNitro(player, 5);
          propSmashed = true;
        }
      }

      return { bottle: bottleHit, propSmashed };
    },
    dispose: () => {
      scene.remove(group);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
