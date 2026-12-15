import {
  BlendFunction,
  BloomEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  GodRaysEffect,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { NpcAgentManager } from '../actors/npcAgent';
import { PlayerController } from '../actors/playerController';
import { gameStore } from '../core/store';
import { getDreadLevel } from '../core/time';
import type { GameSettings } from '../core/types';
import { InteractionSystem } from '../interaction/interactionSystem';
import { createSkyChronarch, type ChronarchRig } from '../procgen/architecture';
import { createProceduralTextures, type ProceduralTexturePack } from '../procgen/textures';
import { fullscreenManager } from '../systems/fullscreen';
import { NavSystem } from '../world/navSystem';
import { PhysicsWorld } from '../world/physicsWorld';
import { getLayoutForDistrict, type DistrictDioramaLayout } from '../world/worldLayout';
import { buildDistrictScene, type BuiltDistrictScene } from '../world/zoneBuilder';

interface TrackedPointer {
  x: number;
  y: number;
  startX: number;
  startY: number;
  pointerType: string;
  button: number;
}

type RenderTier = 'high' | 'mobile' | 'eco';

export class DioramaRenderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly isTouchHardware: boolean;
  private readonly textures: ProceduralTexturePack;
  private readonly chronarch: ChronarchRig;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly envRT: THREE.WebGLRenderTarget;

  private composer: EffectComposer | null = null;
  private dofEffect: DepthOfFieldEffect | null = null;
  private appliedQualitySetting: GameSettings['graphicsQuality'] | null = null;
  private activeTier: RenderTier = 'high';
  private adaptiveDownscaled = false;
  private frameTimeSumMs = 0;
  private frameSampleCount = 0;

  private activeDistrictId = '';
  private activeLocationId = '';
  private currentLayout: DistrictDioramaLayout;
  private districtScene: BuiltDistrictScene | null = null;
  private physics: PhysicsWorld | null = null;
  private player: PlayerController | null = null;
  private npcManager: NpcAgentManager | null = null;
  private interaction: InteractionSystem | null = null;
  private districtLoadToken = 0;

  private cameraYaw = 0.25;
  private cameraPitch = 0.56;
  private cameraDist = 14.5;
  private readonly camLookAt = new THREE.Vector3(0, 1.3, 0);
  private readonly camPos = new THREE.Vector3(0, 10, 14);

  // Multi-touch & mouse pointer tracking
  private readonly activePointers = new Map<number, TrackedPointer>();
  private pointerMoved = false;
  private pinchActive = false;
  private lastPinchDistance = 0;

  private rafId = 0;
  private timerId: number | null = null;
  private disposed = false;
  private isHiddenPaused = false;
  private lastTimeMs = performance.now();
  private elapsedSec = 0;

  private readonly _skyColor = new THREE.Color();
  private readonly _dawnColor = new THREE.Color('#30242c');
  private readonly _noonColor = new THREE.Color('#27303d');
  private readonly _duskColor = new THREE.Color('#3d1c19');
  private readonly _sunDawn = new THREE.Color('#ffbe88');
  private readonly _sunNoon = new THREE.Color('#fff1d6');
  private readonly _sunDusk = new THREE.Color('#ff7a4d');
  private readonly _desiredCamTarget = new THREE.Vector3();
  private readonly _desiredCamPos = new THREE.Vector3();

  constructor(private readonly container: HTMLElement) {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.isTouchHardware = fullscreenManager.isTouchDevice();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isTouchHardware,
      powerPreference: 'high-performance',
    });

    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const glName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(glName);

    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMappingExposure = 1.05;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.tabIndex = -1;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x27303d, 0.0085);
    this.scene.fog = this.fog;
    this.scene.background = this._skyColor.copy(this._noonColor);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.25, 280);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLookAt);

    // Procedural IBL environment so brass hinges & clockwork metals reflect warmly
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xcfe0ff, 0x2b231d, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    this.sunLight.position.set(18, 28, 16);
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    this.sunLight.shadow.camera.left = -24;
    this.sunLight.shadow.camera.right = 24;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -24;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xd4a84f, 0.65);
    this.rimLight.position.set(-18, 12, -26);
    this.scene.add(this.rimLight);

    // Procedural texture pack & monumental sky Chronarch
    this.textures = createProceduralTextures();
    this.chronarch = createSkyChronarch(this.textures);
    this.scene.add(this.chronarch.group);

    const state = gameStore.getState();
    this.applyGraphicsTier(state.settings.graphicsQuality);

    this.currentLayout = getLayoutForDistrict(state.run.currentDistrictId);
    this.activeLocationId = state.run.currentLocationId;
    void this.loadDistrict(state.run.currentDistrictId);

    this.bindEvents();
    this.scheduleNextFrame();
  }

  private resolveTargetTier(setting: GameSettings['graphicsQuality']): RenderTier {
    if (this.isSoftwareGl || setting === 'eco' || this.adaptiveDownscaled) {
      return 'eco';
    }
    if (setting === 'high') {
      return 'high';
    }
    return this.isTouchHardware ? 'mobile' : 'high';
  }

  private applyGraphicsTier(setting: GameSettings['graphicsQuality']): void {
    this.appliedQualitySetting = setting;
    const tier = this.resolveTargetTier(setting);
    this.activeTier = tier;

    const rawDpr = window.devicePixelRatio || 1;
    const dpr =
      tier === 'eco' ? 1 : tier === 'mobile' ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2);
    this.renderer.setPixelRatio(dpr);

    const shadowsOn = !this.isSoftwareGl && tier !== 'eco';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.sunLight.castShadow = shadowsOn;

    // Rebuild postprocessing pipeline cleanly for the selected tier
    this.composer?.dispose();
    this.composer = null;
    this.dofEffect = null;

    if (this.isSoftwareGl || tier === 'eco') {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      return;
    }

    this.renderer.toneMapping = THREE.NoToneMapping;
    const composer = new EffectComposer(this.renderer, {
      frameBufferType: THREE.HalfFloatType,
    });
    composer.addPass(new RenderPass(this.scene, this.camera));

    const bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.85,
      intensity: 0.42,
    });
    composer.addPass(new EffectPass(this.camera, bloom));

    if (tier === 'high') {
      const godRays = new GodRaysEffect(this.camera, this.chronarch.sunMesh, {
        resolutionScale: 0.45,
        density: 0.72,
        decay: 0.92,
        weight: 0.24,
        exposure: 0.45,
        samples: 36,
      });
      composer.addPass(new EffectPass(this.camera, godRays));

      this.dofEffect = new DepthOfFieldEffect(this.camera, {
        focusDistance: 14,
        focusRange: 22,
        bokehScale: 1.4,
        resolutionScale: 0.5,
      });
      composer.addPass(new EffectPass(this.camera, this.dofEffect));
    }

    const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT });
    noise.blendMode.opacity.value = 0.08;
    const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.5 });
    const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    composer.addPass(new EffectPass(this.camera, noise, vignette, toneMapping));

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    composer.setSize(width, height);
    this.composer = composer;
  }

  private async loadDistrict(districtId: string): Promise<void> {
    const token = ++this.districtLoadToken;
    const layout = getLayoutForDistrict(districtId);
    const physics = await PhysicsWorld.create(layout);

    if (this.disposed || token !== this.districtLoadToken) {
      physics.dispose();
      return;
    }

    this.disposeActiveDistrict();

    this.activeDistrictId = districtId;
    this.currentLayout = layout;
    this.physics = physics;

    const districtScene = buildDistrictScene(layout, this.textures);
    this.districtScene = districtScene;
    this.scene.add(districtScene.group);

    const nav = new NavSystem(layout);

    const player = new PlayerController(layout, this.textures);
    this.player = player;
    this.scene.add(player.rig.root);

    const startZone = layout.zones.find(
      (z) => z.locationId === gameStore.getState().run.currentLocationId,
    );
    if (startZone) {
      player.teleport(startZone.center[0], startZone.center[1] + 2.2, physics);
    }

    const npcManager = new NpcAgentManager(layout, this.textures, nav, gameStore.getState());
    this.npcManager = npcManager;
    this.scene.add(npcManager.group);

    this.interaction = new InteractionSystem(npcManager, districtScene, player);

    this.camLookAt.set(player.position.x, 1.35, player.position.z);
    this.camPos.set(
      player.position.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist,
      1.35 + Math.sin(this.cameraPitch) * this.cameraDist,
      player.position.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist,
    );
  }

  private disposeActiveDistrict(): void {
    if (this.npcManager) {
      this.scene.remove(this.npcManager.group);
      this.npcManager.dispose();
      this.npcManager = null;
    }
    if (this.player) {
      this.scene.remove(this.player.rig.root);
      this.player.dispose();
      this.player = null;
    }
    if (this.districtScene) {
      this.scene.remove(this.districtScene.group);
      this.districtScene.dispose();
      this.districtScene = null;
    }
    if (this.physics) {
      this.physics.dispose();
      this.physics = null;
    }
    this.interaction = null;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerCancel);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onActionKeyDown);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pagehide', this.onPageHide);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.isHiddenPaused = true;
      cancelAnimationFrame(this.rafId);
      if (this.timerId !== null) clearTimeout(this.timerId);
      gameStore.pauseForLifecycle();
    } else if (this.isHiddenPaused && !this.disposed) {
      this.isHiddenPaused = false;
      this.lastTimeMs = performance.now();
      this.activePointers.clear();
      this.pinchActive = false;
      this.scheduleNextFrame();
    }
  };

  private onPageHide = (): void => {
    gameStore.pauseForLifecycle();
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onContextRestored = (): void => {
    this.onResize();
  };

  private getPinchDistance(): number {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    if (this.activePointers.size === 0) {
      this.pointerMoved = false;
      this.pinchActive = false;
    }
    this.activePointers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      pointerType: e.pointerType,
      button: e.button,
    });
    if (this.activePointers.size === 2) {
      this.pinchActive = true;
      this.pointerMoved = true;
      this.lastPinchDistance = this.getPinchDistance();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const tracked = this.activePointers.get(e.pointerId);
    if (!tracked) return;

    const dx = e.clientX - tracked.x;
    const dy = e.clientY - tracked.y;
    tracked.x = e.clientX;
    tracked.y = e.clientY;

    // 2-finger pinch-to-zoom on iPad / touch screens
    if (this.activePointers.size >= 2) {
      const dist = this.getPinchDistance();
      if (this.lastPinchDistance > 0) {
        const delta = dist - this.lastPinchDistance;
        this.cameraDist = THREE.MathUtils.clamp(this.cameraDist - delta * 0.045, 7.5, 24);
      }
      this.lastPinchDistance = dist;
      this.pinchActive = true;
      this.pointerMoved = true;
      return;
    }

    const threshold = tracked.pointerType === 'touch' ? 9 : 6;
    if (Math.hypot(e.clientX - tracked.startX, e.clientY - tracked.startY) > threshold) {
      this.pointerMoved = true;
    }

    if (this.pointerMoved && !this.pinchActive) {
      this.cameraYaw -= dx * 0.0065;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0055, 0.25, 1.05);
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const tracked = this.activePointers.get(e.pointerId);
    if (!tracked) return;
    this.activePointers.delete(e.pointerId);

    if (this.activePointers.size < 2) {
      this.lastPinchDistance = 0;
    }

    const state = gameStore.getState();
    const blocked =
      !state.meta.hasStarted ||
      gameStore.getActiveModal() !== null ||
      gameStore.getActiveDialog() !== null ||
      gameStore.isCatastrophePending();

    if (
      !blocked &&
      !this.pointerMoved &&
      !this.pinchActive &&
      this.activePointers.size === 0 &&
      (tracked.pointerType !== 'mouse' || tracked.button === 0) &&
      this.interaction
    ) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.interaction.handleCanvasClick(e.clientX, e.clientY, rect, this.camera);
    }

    if (this.activePointers.size === 0) {
      this.pinchActive = false;
    }
  };

  private onPointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size === 0) {
      this.pinchActive = false;
      this.lastPinchDistance = 0;
    }
  };

  private onWheel = (e: WheelEvent): void => {
    this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.01, 7.5, 24);
  };

  private onActionKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const state = gameStore.getState();
    if (
      !state.meta.hasStarted ||
      gameStore.getActiveModal() !== null ||
      gameStore.getActiveDialog() !== null ||
      gameStore.isCatastrophePending()
    ) {
      return;
    }

    const key = e.key.toLowerCase();
    if (key === 'e') {
      this.interaction?.triggerPrimaryInteract();
    } else if (key === 'l') {
      this.interaction?.triggerEavesdrop();
    } else if (key === 'f') {
      this.interaction?.triggerFollow();
    }
  };

  public onResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
  };

  public setVirtualMove(x: number, z: number, run = false): void {
    this.player?.setVirtualMove(x, z, run);
  }

  public triggerPrimaryInteract(): void {
    this.interaction?.triggerPrimaryInteract();
  }

  public triggerEavesdrop(): void {
    this.interaction?.triggerEavesdrop();
  }

  public triggerFollow(): void {
    this.interaction?.triggerFollow();
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.isHiddenPaused) return;
    const gl = this.renderer.getContext();
    if (
      this.isSoftwareGl &&
      typeof WebGL2RenderingContext !== 'undefined' &&
      gl instanceof WebGL2RenderingContext
    ) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed || this.isHiddenPaused) return;
        if (sync && gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) {
          this.timerId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          this.timerId = window.setTimeout(() => {
            this.rafId = requestAnimationFrame(this.tick);
          }, 80);
        }
      };
      this.timerId = window.setTimeout(poll, 16);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed || this.isHiddenPaused) return;
    const now = performance.now();
    const rawDeltaMs = now - this.lastTimeMs;
    const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
    this.lastTimeMs = now;
    this.elapsedSec += dt;

    const state = gameStore.getState();

    // React to settings changes for graphics quality
    if (state.settings.graphicsQuality !== this.appliedQualitySetting) {
      this.adaptiveDownscaled = false;
      this.applyGraphicsTier(state.settings.graphicsQuality);
    }

    // Adaptive GPU frame budget guard in 'auto' mode (steps down if < ~32 FPS consistently)
    if (
      !this.isSoftwareGl &&
      state.settings.graphicsQuality === 'auto' &&
      !this.adaptiveDownscaled &&
      this.activeTier !== 'eco'
    ) {
      this.frameTimeSumMs += Math.min(rawDeltaMs, 100);
      this.frameSampleCount++;
      if (this.frameSampleCount >= 90) {
        const avgMs = this.frameTimeSumMs / this.frameSampleCount;
        this.frameTimeSumMs = 0;
        this.frameSampleCount = 0;
        if (avgMs > 31) {
          this.adaptiveDownscaled = true;
          this.applyGraphicsTier('auto');
        }
      }
    }

    // Advance day clock (~15 min real time for 12h = 0.8 game minutes / sec)
    if (state.meta.hasStarted) {
      gameStore.advanceTime(dt * 0.8 * state.settings.timeScale);
    }

    const updatedState = gameStore.getState();

    // Detect district change
    if (updatedState.run.currentDistrictId !== this.activeDistrictId) {
      this.activeLocationId = updatedState.run.currentLocationId;
      void this.loadDistrict(updatedState.run.currentDistrictId);
    } else if (updatedState.run.currentLocationId !== this.activeLocationId) {
      this.activeLocationId = updatedState.run.currentLocationId;
      if (this.player && this.physics) {
        const targetZone = this.currentLayout.zones.find(
          (z) => z.locationId === this.activeLocationId,
        );
        if (targetZone) {
          const dist = Math.hypot(
            this.player.position.x - targetZone.center[0],
            this.player.position.z - targetZone.center[1],
          );
          if (dist > targetZone.radius + 1.5) {
            this.player.teleport(targetZone.center[0], targetZone.center[1] + 2.0, this.physics);
          }
        }
      }
    }

    const activeModal = gameStore.getActiveModal();
    const activeDialog = gameStore.getActiveDialog();
    const isCatastrophe = gameStore.isCatastrophePending();
    const blocked =
      !updatedState.meta.hasStarted ||
      activeModal !== null ||
      activeDialog !== null ||
      isCatastrophe;

    this.updateAtmosphere(updatedState.run.minutesOfDay, updatedState.settings.reduceMotion);

    if (this.districtScene) {
      for (let i = 0; i < this.districtScene.animatedGears.length; i++) {
        const g = this.districtScene.animatedGears[i];
        if (!updatedState.settings.reduceMotion) {
          g.rotation.z += dt * (i % 2 === 0 ? 0.35 : -0.28);
        }
      }
      for (let i = 0; i < this.districtScene.mistPlanes.length; i++) {
        const m = this.districtScene.mistPlanes[i];
        if (!updatedState.settings.reduceMotion) {
          m.position.x = Math.sin(this.elapsedSec * 0.12 + i * 2) * 5;
        }
      }
      for (const prop of this.districtScene.propMeshes.values()) {
        const hero = prop.userData.propHero as THREE.Object3D | undefined;
        if (hero && !updatedState.settings.reduceMotion) {
          hero.rotation.y += dt * 1.1;
          hero.position.y = 1.15 + Math.sin(this.elapsedSec * 2.4) * 0.06;
        }
      }
    }

    if (this.player && this.physics && this.npcManager && this.interaction) {
      this.player.update(
        dt,
        this.cameraYaw,
        this.physics,
        this.currentLayout,
        !blocked,
        isCatastrophe,
      );

      const focusedNpcId = this.interaction.update(updatedState, blocked);
      this.npcManager.update(
        dt,
        this.elapsedSec,
        updatedState,
        this.player.position,
        activeDialog?.npcId ?? null,
        focusedNpcId,
        gameStore.getTrackedNpcId(),
        isCatastrophe,
      );

      this.updateCamera(
        dt,
        updatedState.meta.hasStarted,
        isCatastrophe,
        updatedState.settings.reduceMotion,
      );
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextFrame();
  };

  private updateAtmosphere(minutesOfDay: number, reduceMotion: boolean): void {
    const t = THREE.MathUtils.clamp((minutesOfDay - 360) / 720, 0, 1);
    const dread = getDreadLevel(minutesOfDay);

    if (t < 0.45) {
      const k = t / 0.45;
      this._skyColor.copy(this._dawnColor).lerp(this._noonColor, k);
      this.sunLight.color.copy(this._sunDawn).lerp(this._sunNoon, k);
    } else {
      const k = (t - 0.45) / 0.55;
      this._skyColor.copy(this._noonColor).lerp(this._duskColor, k);
      this.sunLight.color.copy(this._sunNoon).lerp(this._sunDusk, k);
    }

    this.scene.background = this._skyColor;
    this.fog.color.copy(this._skyColor);
    this.fog.density = 0.008 + dread * 0.006;

    const sunAngle = THREE.MathUtils.lerp(0.35, Math.PI - 0.35, t);
    this.sunLight.position.set(Math.cos(sunAngle) * 32, Math.sin(sunAngle) * 28 + 8, 14 - t * 24);
    this.sunLight.intensity = THREE.MathUtils.lerp(2.2, 1.5, dread);

    this.chronarch.update(minutesOfDay, this.elapsedSec, dread, reduceMotion);
  }

  private updateCamera(
    dt: number,
    hasStarted: boolean,
    isCatastrophe: boolean,
    reduceMotion: boolean,
  ): void {
    if (!this.player) return;

    if (!hasStarted) {
      const orbitYaw = this.elapsedSec * 0.14;
      this._desiredCamTarget.set(0, 6.5, -18);
      this._desiredCamPos.set(Math.sin(orbitYaw) * 24, 10, Math.cos(orbitYaw) * 24);
    } else {
      const px = this.player.position.x;
      const pz = this.player.position.z;
      const shakeX = isCatastrophe && !reduceMotion ? (Math.random() - 0.5) * 0.45 : 0;
      const shakeY = isCatastrophe && !reduceMotion ? (Math.random() - 0.5) * 0.35 : 0;

      this._desiredCamTarget.set(px + shakeX, 1.35 + shakeY, pz);
      this._desiredCamPos.set(
        px + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist,
        1.35 + Math.sin(this.cameraPitch) * this.cameraDist,
        pz + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist,
      );
    }

    this.camLookAt.x = THREE.MathUtils.damp(this.camLookAt.x, this._desiredCamTarget.x, 8, dt);
    this.camLookAt.y = THREE.MathUtils.damp(this.camLookAt.y, this._desiredCamTarget.y, 8, dt);
    this.camLookAt.z = THREE.MathUtils.damp(this.camLookAt.z, this._desiredCamTarget.z, 8, dt);

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, this._desiredCamPos.x, 7, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, this._desiredCamPos.y, 7, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, this._desiredCamPos.z, 7, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLookAt);

    if (this.dofEffect) {
      this.dofEffect.target = this.camLookAt;
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    if (this.timerId !== null) clearTimeout(this.timerId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onActionKeyDown);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('pagehide', this.onPageHide);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.disposeActiveDistrict();
    this.chronarch.dispose();
    this.textures.dispose();
    this.composer?.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
