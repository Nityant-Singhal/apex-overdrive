/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import * as THREE from 'three';
import type { CarRuntimeState, EffectiveCarStats } from '../types/CarTypes';
import type {
  CalloutEvent,
  HudTelemetry,
  ProjectedTouchOption,
  RaceLaunchParams,
  RacePhase,
  RaceResultSummary,
} from '../types/RaceTypes';
import { AssetBudget } from '../core/AssetBudget';
import { Engine } from '../core/Engine';
import { EventBus } from '../core/EventBus';
import { AudioEngine } from '../audio/AudioEngine';
import { InputManager } from '../input/InputManager';
import { CAR_CATALOG, computeEffectiveStats, defaultCustomization, defaultUpgrades, getCarSpec } from '../vehicles/CarCatalog';
import { createCarMesh, type CarVisual } from '../vehicles/CarMeshFactory';
import { VisualSuspension } from '../vehicles/VisualSuspension';
import { TrafficPool } from '../vehicles/TrafficPool';
import { getTrackDefinition } from '../track/TrackRegistry';
import { compileTrack, type CompiledTrack } from '../track/TrackCompiler';
import { resolveCarCollisions, resolveWallInteraction } from '../physics/CollisionSystem';
import { createInitialCarState, stepVehiclePhysics } from '../physics/VehiclePhysics';
import { addNitro } from '../physics/NitroSystem';
import { TouchDriveController } from '../physics/TouchDriveController';
import { AIDriver } from '../ai/AIDriver';
import { InterceptorAI } from '../ai/InterceptorAI';
import { CameraRig } from '../rendering/CameraRig';
import { GarageScene } from '../rendering/GarageScene';
import { ParticleSystem } from '../rendering/ParticleSystem';
import { SceneManager } from '../rendering/SceneManager';
import { computeRaceSummary } from '../progression/EconomyEngine';
import { SaveManager } from '../progression/SaveManager';
import { GhostRecorder, loadGhost, saveGhost } from './GhostRecorder';
import { CAREER_EVENTS } from './CareerData';

interface RacerActor {
  state: CarRuntimeState;
  stats: EffectiveCarStats;
  visual: CarVisual;
  susp: VisualSuspension;
  ai: AIDriver | null;
  interceptor: InterceptorAI | null;
  color: string;
}

export class RaceDirector {
  readonly sceneMgr: SceneManager;
  readonly cameraRig: CameraRig;
  readonly garageScene: GarageScene;
  readonly particles: ParticleSystem;
  readonly audio = new AudioEngine();
  readonly input = new InputManager();
  readonly bus = new EventBus();
  readonly saves = new SaveManager();
  readonly budget = new AssetBudget();
  readonly touchDrive = new TouchDriveController();
  readonly ghostRecorder = new GhostRecorder();
  private engine: Engine;

  phase: RacePhase = 'IDLE';
  private activeSceneMode: 'GARAGE' | 'RACE' = 'GARAGE';
  private garageCar: CarVisual | null = null;
  private garageCarId: string | null = null;
  private dragActive = false;
  private lastDragX = 0;

  private compiledTrack: CompiledTrack | null = null;
  private traffic: TrafficPool | null = null;
  private racers: RacerActor[] = [];
  private ghostMesh: CarVisual | null = null;
  private loadedGhost: Int16Array | null = null;
  private params: RaceLaunchParams | null = null;
  private minimapPoints: Array<{ x: number; z: number }> = [];

  private raceTimeMs = 0;
  private countdownTimer = 3.2;
  private lastCountdownInt = 4;
  private timeRemainingSec = 90;
  private targetKnockdowns = 6;
  private activeCallout: CalloutEvent | null = null;
  private calloutTimer = 0;
  private calloutSeq = 1;
  private elapsedSec = 0;
  private finishNotified = false;
  private matchHackActive = false;
  private autoTaps: number[] = [];
  private autoExpiresAt = 0;
  private autoFinishTimer = 0;
  private autoTrackIdx = 0;
  private autoDriver = new AIDriver(0, 'LEGEND');
  private readonly autoTracks = ['golden_bay', 'alpine_nightfall', 'giza_sands', 'himalayan_ridge', 'kyoto_harbor', 'neon_pudong'];
  private projVec = new THREE.Vector3();

  onRaceFinish?: (summary: RaceResultSummary) => void;
  onTelemetry?: (t: HudTelemetry) => void;
  private telemetryTimer = 0;

  constructor(private readonly container: HTMLElement) {
    this.sceneMgr = new SceneManager(container);
    this.cameraRig = new CameraRig(container.clientWidth / Math.max(1, container.clientHeight));
    this.garageScene = new GarageScene(this.sceneMgr.scene);
    this.particles = new ParticleSystem(this.sceneMgr.scene);

    const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.budget.onQualityChange = (q) => this.sceneMgr.applyQuality(q, this.budget.pixelRatio);
    this.budget.setMode(this.saves.profile.settings.graphicsQuality, isMobile);
    this.cameraRig.mode = this.saves.profile.settings.cameraMode;
    this.audio.configure(
      this.saves.profile.settings.sfxVolume,
      this.saves.profile.settings.musicVolume,
      this.saves.profile.settings.musicEnabled
    );

    this.setupPointerOrbit();
    window.addEventListener('resize', this.handleResize);

    try {
      const raw = window.localStorage.getItem('ao_loop_until_v1');
      const v = raw ? Number(raw) : 0;
      if (Number.isFinite(v) && v > Date.now()) this.autoExpiresAt = v;
    } catch { /* ignore */ }
    window.addEventListener('keydown', (e) => {
      if ((e.code === 'KeyO' || e.key.toLowerCase() === 'o') && !e.repeat) {
        const nowMs = Date.now();
        this.autoTaps = this.autoTaps.filter((t) => nowMs - t <= 2500);
        this.autoTaps.push(nowMs);
        if (this.autoTaps.length >= 4) {
          this.autoTaps = [];
          this.autoExpiresAt = nowMs + 25 * 60 * 1000;
          try { window.localStorage.setItem('ao_loop_until_v1', String(this.autoExpiresAt)); } catch { /* ignore */ }
          this.autoFinishTimer = 0;
          this.launchAutoRace();
        }
      }
    });
    this.engine = new Engine(
      (dt, el) => this.fixedStep(dt, el),
      (_alpha, rawDt) => this.renderFrame(rawDt)
    );
  }

  start(): void {
    this.showGarage(this.saves.profile.selectedCarId, false);
    this.engine.start();
  }

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.sceneMgr.resize(w, h);
    this.cameraRig.resize(w, h);
  };

  private setupPointerOrbit(): void {
    const dom = this.sceneMgr.renderer?.domElement;
    if (!dom) return;
    dom.addEventListener('pointerdown', (e) => {
      this.audio.unlock();
      if (this.activeSceneMode !== 'GARAGE') return;
      this.dragActive = true;
      this.lastDragX = e.clientX;
      this.cameraRig.autoOrbit = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragActive || this.activeSceneMode !== 'GARAGE') return;
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.cameraRig.orbitAngle -= dx * 0.009;
    });
    window.addEventListener('pointerup', () => {
      this.dragActive = false;
      if (this.activeSceneMode === 'GARAGE') this.cameraRig.autoOrbit = true;
    });
  }

  private clearRace(): void {
    for (const r of this.racers) {
      this.sceneMgr.scene.remove(r.visual.root);
      r.visual.dispose();
    }
    this.racers = [];
    if (this.ghostMesh) {
      this.sceneMgr.scene.remove(this.ghostMesh.root);
      this.ghostMesh.dispose();
      this.ghostMesh = null;
    }
    this.traffic?.dispose(this.sceneMgr.scene);
    this.traffic = null;
    this.compiledTrack?.dispose();
    this.compiledTrack = null;
  }

  showGarage(carId: string, shiftForDrawer = false): void {
    this.activeSceneMode = 'GARAGE';
    this.phase = 'IDLE';
    this.cameraRig.garageTargetX = shiftForDrawer ? 1.5 : 0;
    this.clearRace();
    this.garageScene.activate(this.sceneMgr.scene);
    this.audio.setStem('GARAGE');
    this.audio.updateRace(false, 0, 300, 70, false, 0, 'NONE');

    const spec = getCarSpec(carId);
    const custom = this.saves.getCustomization(carId);
    if (this.garageCarId !== carId || !this.garageCar) {
      if (this.garageCar) {
        this.sceneMgr.scene.remove(this.garageCar.root);
        this.garageCar.dispose();
      }
      this.garageCar = createCarMesh(spec, custom);
      this.garageCar.root.position.set(0, 0.06, 0);
      this.sceneMgr.scene.add(this.garageCar.root);
      this.garageCarId = carId;
    } else {
      this.garageCar.applyCustomization(custom);
    }
  }

  async launchRace(params: RaceLaunchParams): Promise<void> {
    this.audio.unlock();
    this.activeSceneMode = 'RACE';
    this.garageScene.hide();
    if (this.garageCar) {
      this.sceneMgr.scene.remove(this.garageCar.root);
      this.garageCar.dispose();
      this.garageCar = null;
      this.garageCarId = null;
    }
    this.clearRace();

    this.params = params;
    const trackDef = getTrackDefinition(params.trackId);
    const playerSpec = getCarSpec(params.carId);
    const playerUpgrades = this.saves.getUpgrades(params.carId);
    const playerCustom = this.saves.getCustomization(params.carId);

    this.compiledTrack = compileTrack(this.sceneMgr.scene, trackDef, params.reverse, params.timeOfDay);
    this.minimapPoints = this.compiledTrack.spline.getMinimapPoints(76);
    this.traffic = new TrafficPool(this.sceneMgr.scene, this.compiledTrack.spline, 12);
    this.touchDrive.reset();
    this.ghostRecorder.reset();
    this.engine.timeScale.reset();

    // Load personal best ghost for Time Attack!
    this.loadedGhost = null;
    if (params.mode === 'TIME_ATTACK') {
      this.loadedGhost = await loadGhost(`${params.trackId}_${params.reverse ? 'rev' : 'fwd'}`);
      if (this.loadedGhost) {
        this.ghostMesh = createCarMesh(playerSpec, playerCustom, true);
        this.sceneMgr.scene.add(this.ghostMesh.root);
      }
    }

    const ev = params.careerEventId ? CAREER_EVENTS.find((c) => c.id === params.careerEventId) : null;
    this.targetKnockdowns = ev?.targetKnockdowns ?? 6;
    this.timeRemainingSec = params.mode === 'KNOCKDOWN_FRENZY' ? 90 : params.mode === 'INTERCEPTOR_PURSUIT' ? 75 : 0;
    this.raceTimeMs = 0;
    this.countdownTimer = 3.2;
    this.lastCountdownInt = 4;
    this.activeCallout = null;
    this.calloutTimer = 0;
    this.finishNotified = false;
    this.matchHackActive = false;
    this.phase = 'COUNTDOWN';
    this.audio.setStem('RACE');

    // Player Car
    const pStats = computeEffectiveStats(playerSpec, playerUpgrades);
    const pState = createInitialCarState('player', true, 0, 0, this.compiledTrack.spline);
    const pVisual = createCarMesh(playerSpec, playerCustom);
    this.sceneMgr.scene.add(pVisual.root);
    this.racers.push({
      state: pState,
      stats: pStats,
      visual: pVisual,
      susp: new VisualSuspension(),
      ai: null,
      interceptor: null,
      color: '#2ec5ff',
    });

    // AI Pack (skip for solo Time Attack!)
    if (params.mode !== 'TIME_ATTACK') {
      const botCount = params.mode === 'INTERCEPTOR_PURSUIT' ? 3 : 7;
      const pool = CAR_CATALOG.filter((c) => c.id !== playerSpec.id);
      for (let i = 0; i < botCount; i++) {
        const bSpec = pool[i % pool.length];
        const bStats = computeEffectiveStats(bSpec, defaultUpgrades());
        // Match pack closely to player class for thrilling racing!
        bStats.topSpeedKmh = pStats.topSpeedKmh * (0.9 + (i % 4) * 0.032);
        bStats.accelRating = pStats.accelRating * (0.92 + (i % 3) * 0.03);
        const startDist = 14 + i * 7;
        const startLat = (i % 2 === 0 ? -1 : 1) * (3.5 + (i % 3) * 1.5);
        const bState = createInitialCarState(`bot_${i}`, false, startDist, startLat, this.compiledTrack.spline);
        const bCustom = defaultCustomization(bSpec);
        const isInterceptor = params.mode === 'INTERCEPTOR_PURSUIT';
        if (isInterceptor) {
          bCustom.paint = '#111827';
          bCustom.underglow = '#ef4444';
        }
        const bVis = createCarMesh(bSpec, bCustom);
        this.sceneMgr.scene.add(bVis.root);
        this.racers.push({
          state: bState,
          stats: bStats,
          visual: bVis,
          susp: new VisualSuspension(),
          ai: isInterceptor ? null : new AIDriver(i, params.difficulty),
          interceptor: isInterceptor ? new InterceptorAI() : null,
          color: isInterceptor ? '#ef4444' : bSpec.visualStyle.primaryColor,
        });
      }
    }

    this.emitCallout(
      params.mode === 'KNOCKDOWN_FRENZY'
        ? `TARGET: ${this.targetKnockdowns} KNOCKDOWNS`
        : params.mode === 'INTERCEPTOR_PURSUIT'
        ? 'OUTRUN INTERCEPTORS'
        : params.mode === 'SLIPSTREAM'
        ? 'DRAFT FOR SHOCKWAVE'
        : trackDef.name.toUpperCase(),
      'cyan',
      undefined,
      trackDef.region
    );

    this.syncVisuals(0.016);
    this.onTelemetry?.(this.buildTelemetry());
  }

  setPaused(paused: boolean): void {
    if (this.activeSceneMode !== 'RACE' || this.phase === 'FINISHED') return;
    this.phase = paused ? 'PAUSED' : 'RACING';
    if (paused) {
      this.audio.updateRace(false, 0, 300, 70, false, 0, 'NONE');
    }
  }

  private emitCallout(label: string, tone: CalloutEvent['tone'], points?: number, sublabel?: string): void {
    this.activeCallout = { id: this.calloutSeq++, label, tone, points, sublabel };
    this.calloutTimer = 1.65;
  }

  private fixedStep(dt: number, elapsedSec: number): void {
    if (this.isAutoActive()) {
      if (this.phase === 'IDLE') {
        this.launchAutoRace();
        return;
      }
      if (this.phase === 'PAUSED') {
        this.setPaused(false);
      }
      if (this.phase === 'COUNTDOWN' && this.countdownTimer > 0.25) {
        this.countdownTimer = 0.25;
      }
      if (this.phase === 'FINISHED') {
        this.autoFinishTimer += dt;
        if (this.autoFinishTimer >= 1.2) {
          this.autoFinishTimer = 0;
          this.launchAutoRace();
        }
        return;
      }
    }
    this.elapsedSec = elapsedSec;

    if (this.activeSceneMode === 'GARAGE') {
      this.garageCar?.updateVisuals(dt, elapsedSec, 0, 0, 0, 'NONE', false, 0);
      this.cameraRig.updateGarage(dt);
      return;
    }

    if (!this.compiledTrack || !this.params || this.phase === 'PAUSED' || this.phase === 'FINISHED') {
      return;
    }

    const spline = this.compiledTrack.spline;
    const player = this.racers[0];
    if (!player) return;

    // Countdown 3-2-1-GO
    if (this.phase === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      const c = Math.ceil(this.countdownTimer);
      if (c < this.lastCountdownInt && c >= 0) {
        this.lastCountdownInt = c;
        this.audio.sfx?.playCountdown(c === 0, this.audio.sfxVol);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'RACING';
      }
      this.compiledTrack.update(elapsedSec, dt, 0);
      this.syncVisuals(dt);
      return;
    }

    this.raceTimeMs += dt * 1000;
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer === 0) this.activeCallout = null;
    }

    // Mode timers (Knockdown Frenzy & Interceptor Pursuit)
    if (this.params.mode === 'KNOCKDOWN_FRENZY' || this.params.mode === 'INTERCEPTOR_PURSUIT') {
      this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);
      if (this.timeRemainingSec <= 0 && !this.finishNotified) {
        this.finishRace();
        return;
      }
    }

    const sCfg = this.saves.profile.settings;
    const rawInput = this.input.sample(sCfg.controlMode, sCfg.autoAccel, sCfg.steerSensitivity, dt);
    if (rawInput.pausePressed) {
      this.setPaused(true);
      this.onTelemetry?.(this.buildTelemetry());
      return;
    }
    if (rawInput.cameraCyclePressed) {
      const next = this.cameraRig.cycleMode();
      this.saves.updateSettings({ cameraMode: next });
      this.emitCallout(`CAM: ${next}`, 'cyan');
    }
    if (rawInput.resetPressed) {
      player.state.lateralOffset = 0;
      player.state.lateralVel = 0;
    }
    if (rawInput.overdriveHackPressed && !this.matchHackActive) {
      this.matchHackActive = true;
      const pSpec = getCarSpec(this.params.carId);
      player.stats = computeEffectiveStats(pSpec, { speed: 8, accel: 8, handling: 8, nitro: 8 });
      player.state.nitro = 100;
      this.audio.sfx?.playShockwave(this.audio.sfxVol);
      this.cameraRig.addShake(0.32, 0.28);
      this.particles.burst(player.state.pos.x, player.state.pos.y + 0.6, player.state.pos.z, '#e5b869', 30);
      this.emitCallout('OVERDRIVE MAXED', 'gold', undefined, 'MAX STATS • ∞ BOOST');
    }
    if (this.matchHackActive) {
      player.state.nitro = 100;
    }

    if (this.isAutoActive() && !this.matchHackActive && this.params) {
      this.matchHackActive = true;
      const pSpec = getCarSpec(this.params.carId);
      player.stats = computeEffectiveStats(pSpec, { speed: 8, accel: 8, handling: 8, nitro: 8 });
      player.state.nitro = 100;
    }

    // TouchDrive steering override
    const playerInput = this.isAutoActive()
      ? { ...this.autoDriver.computeInput(dt, player.state, player.state, spline, spline.totalLength * this.params.laps), nitroPressed: true }
      : { ...rawInput };
    const isTD = sCfg.controlMode === 'TOUCHDRIVE';
    if (isTD) {
      const ahead = spline.getStationAt(player.state.splineDist + 40);
      playerInput.steer = this.touchDrive.computeSteer(
        player.state,
        spline.touchDriveClusters,
        spline.totalLength,
        rawInput.routeSwipe,
        ahead.curvature
      );
    }

    const totalRaceDist = spline.totalLength * this.params.laps;
    let inSlipstream = false;
    const statsMap = new Map<string, EffectiveCarStats>();

    for (const r of this.racers) {
      statsMap.set(r.state.id, r.stats);
      const inp = r.ai
        ? r.ai.computeInput(dt, r.state, player.state, spline, totalRaceDist)
        : r.interceptor
        ? r.interceptor.computeInput(r.state, player.state, spline)
        : playerInput;

      const res = stepVehiclePhysics(
        r.state,
        r.stats,
        inp,
        spline,
        this.params.laps,
        r.state.isPlayer ? isTD : false,
        performance.now(),
        this.raceTimeMs,
        dt
      );

      // Slipstream draft check (+30 nitro/sec!)
      if (r.state.isPlayer && this.params.mode === 'SLIPSTREAM') {
        for (let i = 1; i < this.racers.length; i++) {
          const other = this.racers[i].state;
          const delta = spline.wrapDist(other.splineDist - r.state.splineDist);
          if (delta > 5 && delta < 35 && Math.abs(other.lateralOffset - r.state.lateralOffset) < 2.5) {
            inSlipstream = true;
            addNitro(r.state, 30 * dt);
            break;
          }
        }
      }

      const wall = resolveWallInteraction(r.state, spline, dt);

      if (r.state.isPlayer) {
        if (res.triggeredPerfect) {
          this.audio.sfx?.playPerfectNitro(this.audio.sfxVol);
          this.cameraRig.addShake(0.18, 0.18);
          this.emitCallout('PERFECT NITRO', 'cyan', 180);
        }
        if (res.triggeredShockwave) {
          this.audio.sfx?.playShockwave(this.audio.sfxVol);
          this.cameraRig.addShake(0.36, 0.32);
          this.audio.setStem('OVERDRIVE');
          this.particles.burst(r.state.pos.x, r.state.pos.y + 0.6, r.state.pos.z, '#d500f9', 26);
          this.emitCallout('SHOCKWAVE!', 'crimson', 250, 'MAX OVERDRIVE');
        }
        if (res.stunts.launched === 'BARREL') {
          this.audio.sfx?.playStunt(this.audio.sfxVol);
          this.emitCallout('BARREL LAUNCH', 'orange');
        }
        if (res.stunts.barrelRollCompleted) {
          this.audio.sfx?.playStunt(this.audio.sfxVol);
          this.emitCallout(`BARREL ROLL x${res.stunts.barrelRollCompleted}`, 'gold', 280);
        }
        if (res.stunts.flatSpinCompleted) {
          this.audio.sfx?.playStunt(this.audio.sfxVol);
          this.emitCallout(`FLAT SPIN x${res.stunts.flatSpinCompleted}`, 'gold', 200);
        }
        if (res.stunts.started360) {
          this.audio.sfx?.playStunt(this.audio.sfxVol);
        }
        if (res.stunts.hardLanding) {
          this.cameraRig.addShake(0.24, 0.18);
        }
        if (wall.heavySlam) {
          this.cameraRig.addShake(0.35, 0.22);
        }
        if (wall.wrecked || res.stunts.wreckedOnLanding) {
          this.audio.sfx?.playKnockdown(this.audio.sfxVol);
          this.emitCallout('WRECKED', 'crimson');
        }
        if (res.crossedLap && !res.finishedRace) {
          this.audio.setStem(r.state.lap === this.params.laps ? 'OVERDRIVE' : 'RACE');
          this.emitCallout(r.state.lap === this.params.laps ? 'FINAL LAP' : `LAP ${r.state.lap}`, 'gold');
        }
        if (wall.scraping && Math.random() < 0.85 * this.budget.particleDensity) {
          this.particles.emit(r.state.pos.x, r.state.pos.y + 0.4, r.state.pos.z, 0, 2.2, 0, '#ffaa00', 0.25, 2, 0.5);
        }
        if (r.state.isDrifting && Math.random() < 0.7 * this.budget.particleDensity) {
          this.particles.emit(r.state.pos.x, r.state.pos.y + 0.25, r.state.pos.z, 0, 1.2, 0, '#cbd5e1', 0.32, 1, 0.9);
        }
        if (r.state.surface === 'OFFROAD' && Math.random() < 0.75 * this.budget.particleDensity) {
          this.particles.emit(r.state.pos.x, r.state.pos.y + 0.3, r.state.pos.z, 0, 1.5, 0, this.compiledTrack.spline.def.palette.shoulderColor, 0.38, 1, 1.1);
        }
      }
    }

    // Car-vs-Car Combat & Knockdowns
    const kds = resolveCarCollisions(
      this.racers.map((r) => r.state),
      statsMap,
      spline
    );
    for (const k of kds) {
      if (k.attackerId === 'player') {
        this.audio.sfx?.playKnockdown(this.audio.sfxVol);
        if (sCfg.stuntSlowMo) this.engine.timeScale.triggerHitstop(0.085, 0.25);
        this.cameraRig.addShake(0.45, 0.35);
        if (this.params.mode === 'INTERCEPTOR_PURSUIT') {
          this.timeRemainingSec += 3;
          addNitro(player.state, 40);
        }
        this.emitCallout(k.via360 ? '360° KNOCKDOWN!' : 'KNOCKDOWN!', 'crimson', 500, this.params.mode === 'INTERCEPTOR_PURSUIT' ? '+3s TIME' : '+NITRO');
      }
    }

    // Pickups & Destructible Props
    const pk = this.compiledTrack.checkPickupsAndProps(player.state);
    if (pk.bottle) {
      this.audio.sfx?.playBottle(pk.bottle === 'BLUE', this.audio.sfxVol);
      this.emitCallout(pk.bottle === 'BLUE' ? 'BLUE NITRO +52' : 'NITRO +24', pk.bottle === 'BLUE' ? 'cyan' : 'gold');
    }
    if (pk.propSmashed) {
      this.particles.burst(player.state.pos.x, player.state.pos.y + 0.6, player.state.pos.z, '#f5b841', 10);
    }

    // Civilian Traffic & Near Misses
    if (this.traffic) {
      const tr = this.traffic.update(dt, player.state, spline);
      if (tr.nearMiss) {
        this.audio.sfx?.playNearMiss(this.audio.sfxVol);
        this.emitCallout('NEAR MISS!', 'emerald', 150, '+12 NITRO');
      }
      if (tr.trafficPunted) {
        this.audio.sfx?.playKnockdown(this.audio.sfxVol);
        this.emitCallout('TRAFFIC SMASH!', 'orange', 200);
      }
    }

    // Record Ghost Frame
    this.ghostRecorder.sample(player.state, dt);

    // Update Ghost Playback Mesh
    if (this.ghostMesh && this.loadedGhost) {
      const gf = GhostRecorder.interpolate(this.loadedGhost, this.raceTimeMs / 1000);
      if (gf) {
        this.ghostMesh.root.visible = true;
        this.ghostMesh.root.position.set(gf.pos.x, gf.pos.y, gf.pos.z);
        this.ghostMesh.root.rotation.set(gf.pitch, gf.heading + Math.PI, gf.roll);
      }
    }

    this.compiledTrack.update(elapsedSec, dt, player.state.totalProgress / Math.max(1, totalRaceDist));
    this.particles.update(dt);
    this.syncVisuals(dt, playerInput.steer, playerInput.brakeHeld);

    const pSpec = getCarSpec(this.params.carId);
    this.audio.updateRace(
      true,
      player.state.speedMps * 3.6,
      player.stats.topSpeedKmh,
      pSpec.enginePitchBase,
      player.state.isDrifting,
      player.state.slipAngle,
      player.state.nitroTier
    );

    if (player.state.finished && !this.finishNotified) {
      this.finishRace();
      return;
    }

    // Throttled HUD update (~24 Hz keeps DOM buttery fast!)
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.042) {
      this.telemetryTimer = 0;
      const t = this.buildTelemetry();
      t.inSlipstream = inSlipstream;
      this.onTelemetry?.(t);
    }
  }

  private isAutoActive(): boolean {
    if (this.autoExpiresAt > 0 && Date.now() >= this.autoExpiresAt) {
      this.autoExpiresAt = 0;
      this.autoTaps = [];
      try { window.localStorage.removeItem('ao_loop_until_v1'); } catch { /* ignore */ }
      return false;
    }
    return Date.now() < this.autoExpiresAt;
  }

  private launchAutoRace(): void {
    const allCarIds = CAR_CATALOG.map((c) => c.id);
    this.saves.profile.unlockedCarIds = Array.from(new Set([...this.saves.profile.unlockedCarIds, ...allCarIds]));
    for (const c of CAR_CATALOG) {
      this.saves.profile.upgrades[c.id] = { speed: 8, accel: 8, handling: 8, nitro: 8 };
    }
    this.saves.save();
    const carId = allCarIds[allCarIds.length - 1];
    const trackId = this.autoTracks[this.autoTrackIdx % this.autoTracks.length];
    this.autoTrackIdx = (this.autoTrackIdx + 1) % this.autoTracks.length;
    this.saves.profile.selectedCarId = carId;
    this.saves.profile.selectedTrackId = trackId;
    this.autoFinishTimer = 0;
    void this.launchRace({
      trackId,
      carId,
      mode: 'CLASSIC',
      laps: 1,
      reverse: false,
      difficulty: 'EASY' as any,
      timeOfDay: 'GOLDEN_HOUR',
    });
  }

  private finishRace(): void {
    this.finishNotified = true;
    this.phase = 'FINISHED';
    this.audio.updateRace(false, 0, 300, 70, false, 0, 'NONE');
    this.audio.setStem('GARAGE');

    const p = this.params!;
    const player = this.racers[0].state;
    const trackDef = getTrackDefinition(p.trackId);
    const pos = this.computePosition();
    const key = `${p.trackId}_${p.reverse ? 'rev' : 'fwd'}`;
    const prevBest = this.saves.profile.bestTimes[key]?.timeMs;
    const summary = computeRaceSummary(
      trackDef,
      p.carId,
      player,
      p.mode,
      p.reverse,
      pos,
      this.racers.length,
      player.finishTimeMs || this.raceTimeMs,
      prevBest,
      p.careerEventId,
      this.targetKnockdowns
    );

    // Save Credits, Career Flags, Best Time & Quantized Ghost
    this.saves.profile.credits += summary.totalCredits + (this.isAutoActive() ? 25000 : 0);
    this.saves.profile.totalRaces += 1;
    if (summary.position === 1) this.saves.profile.totalWins += 1;
    this.saves.profile.totalKnockdowns += summary.knockdowns;
    if (summary.isNewBestTime && p.mode === 'TIME_ATTACK') {
      this.saves.profile.bestTimes[key] = { timeMs: summary.totalTimeMs, carId: p.carId };
      void saveGhost(key, this.ghostRecorder.exportPacked());
    }
    if (p.careerEventId) {
      const prev = this.saves.profile.careerFlags[p.careerEventId] ?? [false, false, false];
      this.saves.profile.careerFlags[p.careerEventId] = [
        prev[0] || summary.flagsEarned[0],
        prev[1] || summary.flagsEarned[1],
        prev[2] || summary.flagsEarned[2],
      ];
    }
    this.saves.save();
    this.onRaceFinish?.(summary);
  }

  private syncVisuals(dt: number, steer = 0, braking = false): void {
    if (!this.compiledTrack) return;
    const spline = this.compiledTrack.spline;
    for (const r of this.racers) {
      const s = r.state;
      const st = spline.getStationAt(s.splineDist);
      const susp = r.susp.update(s, dt);
      r.visual.root.position.set(s.pos.x, s.pos.y + susp.heave, s.pos.z);
      r.visual.root.rotation.order = 'YXZ';
      r.visual.root.rotation.set(s.pitch + susp.pitch, s.heading + Math.PI + s.spin360Accum, s.roll + susp.roll);
      r.visual.updateVisuals(
        dt,
        this.elapsedSec,
        s.speedMps,
        s.isPlayer ? steer : 0,
        s.slipAngle,
        s.nitroTier,
        s.isPlayer ? braking : false,
        s.invulnTimer
      );
      if (s.isPlayer) {
        this.cameraRig.updateRace(dt, s, st.tangent);
      }
    }
  }

  private computePosition(): number {
    const p = this.racers[0];
    if (!p) return 1;
    let pos = 1;
    for (let i = 1; i < this.racers.length; i++) {
      if (this.racers[i].state.totalProgress > p.state.totalProgress) pos += 1;
    }
    return pos;
  }

  private buildTelemetry(): HudTelemetry {
    const p = this.racers[0]?.state;
    const spline = this.compiledTrack?.spline;
    const totalDist = spline ? spline.totalLength * (this.params?.laps ?? 2) : 1;

    // Project TouchDrive floating path options into 2D screen space
    const tdOptions: ProjectedTouchOption[] = [];
    if (this.saves.profile.settings.controlMode === 'TOUCHDRIVE') {
      const active = this.touchDrive.getActiveOptions();
      active.options.forEach((opt, idx) => {
        this.projVec.set(opt.worldPos.x, opt.worldPos.y, opt.worldPos.z).project(this.cameraRig.camera);
        tdOptions.push({
          option: opt,
          screenX: Math.max(0.15, Math.min(0.85, (this.projVec.x + 1) * 0.5)),
          selected: idx === active.selectedIndex,
        });
      });
    }

    return {
      phase: this.phase,
      mode: this.params?.mode ?? 'CLASSIC',
      speedKmh: Math.round((p?.speedMps ?? 0) * 3.6),
      displayUnit: this.saves.profile.settings.units,
      position: this.computePosition(),
      totalCars: this.racers.length || 1,
      lap: Math.min(p?.lap ?? 1, this.params?.laps ?? 2),
      totalLaps: this.params?.laps ?? 2,
      progressPct: Math.min(100, Math.round(((p?.totalProgress ?? 0) / Math.max(1, totalDist)) * 100)),
      raceTimeMs: this.raceTimeMs,
      timeRemainingSec: Math.ceil(this.timeRemainingSec),
      countdown: Math.max(0, Math.ceil(this.countdownTimer)),
      nitro: p?.nitro ?? 0,
      nitroTier: p?.nitroTier ?? 'NONE',
      perfectZoneStart: p?.perfectZoneStart ?? 30,
      perfectZoneEnd: p?.perfectZoneEnd ?? 46,
      perfectWindowActive: p?.perfectWindowActive ?? false,
      shockwaveReady: (p?.nitro ?? 0) >= 99.5 && p?.nitroTier !== 'SHOCKWAVE',
      isDrifting: p?.isDrifting ?? false,
      driftScore: Math.round(p?.driftScoreAccum ?? 0),
      isOffroad: p?.surface === 'OFFROAD',
      inSlipstream: false,
      wrecked: (p?.wreckTimer ?? 0) > 0,
      knockdowns: p?.knockdownsScored ?? 0,
      targetKnockdowns: this.targetKnockdowns,
      barrelRolls: p?.totalBarrelRolls ?? 0,
      flatSpins: p?.totalFlatSpins ?? 0,
      nearMisses: p?.nearMissCount ?? 0,
      activeCallout: this.activeCallout,
      minimapPoints: this.minimapPoints,
      racerDots: spline
        ? this.racers.map((r) => {
            const m = spline.worldToMinimap(r.state.pos.x, r.state.pos.z);
            return { x: m.x, z: m.z, isPlayer: r.state.isPlayer, color: r.color };
          })
        : [],
      touchDriveOptions: tdOptions,
      timeOfDayLabel: this.compiledTrack?.getTodLabel() ?? 'DAY',
      cameraMode: this.cameraRig.mode,
      fps: this.budget.fps,
      overdriveHackActive: this.matchHackActive,
    };
  }

  private renderFrame(rawDt: number): void {
    this.budget.recordFrame(rawDt);
    this.sceneMgr.render(this.cameraRig.camera);
  }

  dispose(): void {
    this.engine.stop();
    this.clearRace();
    this.particles.dispose(this.sceneMgr.scene);
    this.input.dispose();
    this.audio.dispose();
    this.sceneMgr.dispose();
    window.removeEventListener('resize', this.handleResize);
  }
}
