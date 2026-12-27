/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { TrackBiome } from '../types/TrackTypes';

export interface RoadMaps {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export function createRoadMaps(biome: TrackBiome): RoadMaps {
  const size = 512;

  const dc = document.createElement('canvas');
  dc.width = size;
  dc.height = size;
  const ctx = dc.getContext('2d')!;

  const base =
    biome === 'giza_sands' ? '#36302a' : biome === 'himalayan_ridge' ? '#2c3440' : '#262c36';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Fine mineral grain
  for (let i = 0; i < 9000; i++) {
    const v = 38 + Math.random() * 26;
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.16)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Twin darker rubberized tire tracks
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(size * 0.18, 0, size * 0.13, size);
  ctx.fillRect(size * 0.69, 0, size * 0.13, size);

  // Authentic motorsport rumble curbs (eye-comfortable!)
  const curbA = biome === 'golden_bay' ? '#2c6fb0' : biome === 'alpine_nightfall' ? '#1f7a5c' : '#b83232';
  const curbB = '#e2e7ee';
  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? curbA : curbB;
    ctx.fillRect(0, y, 22, 64);
    ctx.fillRect(size - 22, y, 22, 64);
  }

  // Clean outer white shoulder lines & lane dashes
  ctx.fillStyle = 'rgba(235,240,248,0.78)';
  ctx.fillRect(24, 0, 5, size);
  ctx.fillRect(size - 29, 0, 5, size);

  ctx.fillStyle = 'rgba(230,236,245,0.62)';
  for (let y = 0; y < size; y += 128) {
    ctx.fillRect(size * 0.34 - 2, y + 18, 4, 68);
    ctx.fillRect(size * 0.66 - 2, y + 18, 4, 68);
  }

  // Subtle cat-eye reflective studs
  const ec = document.createElement('canvas');
  ec.width = size;
  ec.height = size;
  const ectx = ec.getContext('2d')!;
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, size, size);
  ectx.fillStyle = biome === 'neon_pudong' ? '#56b8ff' : '#d8b46a';
  for (let y = 0; y < size; y += 128) {
    ectx.fillRect(25, y + 40, 3, 12);
    ectx.fillRect(size - 28, y + 40, 3, 12);
    ectx.fillRect(size * 0.5 - 2, y + 32, 4, 14);
  }

  // Roughness map (wet glossy puddles for Neon Pudong!)
  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d')!;
  rctx.fillStyle = biome === 'neon_pudong' ? '#606060' : '#9c9c9c';
  rctx.fillRect(0, 0, size, size);
  if (biome === 'neon_pudong') {
    for (let i = 0; i < 36; i++) {
      const rx = Math.random() * size;
      const ry = Math.random() * size;
      const rad = 20 + Math.random() * 48;
      const g = rctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
      g.addColorStop(0, '#181818');
      g.addColorStop(1, 'rgba(96,96,96,0)');
      rctx.fillStyle = g;
      rctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
    }
  }

  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 56);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: wrap(dc, true),
    roughnessMap: wrap(rc, false),
    emissiveMap: wrap(ec, true),
  };
}

let cachedCarbon: THREE.CanvasTexture | null = null;
export function createCarbonTexture(): THREE.CanvasTexture {
  if (cachedCarbon) return cachedCarbon.clone();
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = ((x / 8) + (y / 8)) % 2 === 0 ? '#1f242e' : '#12151a';
      ctx.fillRect(x, y, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCarbon = tex;
  return tex;
}

export function createChevronTexture(color: string, bg = '#121824'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = color;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 60; y < 512; y += 110) {
    ctx.beginPath();
    ctx.moveTo(42, y + 58);
    ctx.lineTo(128, y);
    ctx.lineTo(214, y + 58);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFinishTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const sq = 32;
  for (let y = 0; y < 128; y += sq) {
    for (let x = 0; x < 512; x += sq) {
      ctx.fillStyle = ((x / sq) + (y / sq)) % 2 === 0 ? '#eef2f6' : '#181e28';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingTexture(baseHex: string, windowLitHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 256);

  // Clean modern architectural facade grid
  for (let y = 10; y < 246; y += 18) {
    for (let x = 10; x < 118; x += 18) {
      const lit = Math.sin(x * 12.7 + y * 31.3) > 0.15;
      ctx.fillStyle = lit ? windowLitHex : 'rgba(10,16,28,0.65)';
      ctx.fillRect(x, y, 11, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
