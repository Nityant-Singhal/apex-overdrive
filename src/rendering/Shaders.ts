/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { PaintFinish } from '../types/SaveTypes';

/**
 * Procedural Car Clearcoat Fresnel Shader (Chapter 10.2) —
 * Showroom reflections with zero expensive cubemap passes!
 */
export function createClearcoatMaterial(baseHex: string, finish: PaintFinish): THREE.ShaderMaterial {
  const roughness = finish === 'MATTE' ? 0.58 : finish === 'GLOSS' ? 0.1 : 0.18;
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseHex) },
      uSkyTop: { value: new THREE.Color('#7ca8d6') },
      uHorizon: { value: new THREE.Color('#f7dfbe') },
      uGround: { value: new THREE.Color('#141a24') },
      uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() },
      uRoughness: { value: roughness },
      uIridescent: { value: finish === 'IRIDESCENT' ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uBaseColor;
      uniform vec3 uSkyTop;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunDir;
      uniform float uRoughness;
      uniform float uIridescent;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        vec3 R = reflect(-V, N);
        float ndl = max(dot(N, uSunDir), 0.0);
        float ndv = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - ndv, 3.2);

        vec3 env = R.y > 0.0
          ? mix(uHorizon, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.65))
          : mix(uHorizon * 0.45, uGround, clamp(-R.y * 2.0, 0.0, 1.0));

        vec3 base = uBaseColor;
        if (uIridescent > 0.5) {
          vec3 shift = mix(vec3(0.18, 0.78, 0.96), vec3(0.85, 0.36, 0.88), fresnel);
          base = mix(base, shift, 0.48 * fresnel);
        }

        vec3 H = normalize(uSunDir + V);
        float specPow = mix(96.0, 14.0, uRoughness);
        float spec = pow(max(dot(N, H), 0.0), specPow) * mix(0.85, 0.18, uRoughness);

        vec3 lit = base * (0.42 + 0.65 * ndl);
        vec3 finalCol = mix(lit, env, clamp(fresnel * mix(0.62, 0.18, uRoughness), 0.0, 0.68)) + vec3(1.0, 0.96, 0.9) * spec;
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/**
 * Animated Nitro Plasma Cone Shader.
 */
export function createNitroPlasmaMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wobble = sin(uv.y * 20.0 - uTime * 36.0) * 0.045 * (1.0 - uv.y);
        p.x += wobble;
        p.y += cos(uv.y * 16.0 - uTime * 30.0) * 0.03 * (1.0 - uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.9, vUv.y);
        vec3 col = mix(uColor, vec3(1.0), fade * 0.45);
        gl_FragColor = vec4(col, fade * 0.85);
      }
    `,
  });
}

/**
 * Animated Shockwave Energy Sphere Shader.
 */
export function createShockwaveMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNorm = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        vec3 p = position * (1.0 + sin(uv.y * 24.0 - uTime * 28.0) * 0.035);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNorm;
      varying vec3 vView;
      void main() {
        float fres = pow(1.0 - max(dot(normalize(vNorm), normalize(vView)), 0.0), 2.1);
        float wave = 0.5 + 0.5 * sin(vUv.y * 26.0 - uTime * 22.0);
        vec3 col = mix(vec3(0.84, 0.0, 0.98), vec3(1.0, 0.85, 0.95), wave * 0.45);
        gl_FragColor = vec4(col, fres * (0.35 + wave * 0.25));
      }
    `,
  });
}
