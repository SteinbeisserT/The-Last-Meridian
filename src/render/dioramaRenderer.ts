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
import type { CutsceneCameraState } from '../core/cutscene';
import type { DerivedQuestState } from '../core/quests';
import { gameStore, WORLD_INDEX } from '../core/store';
import { getDreadLevel } from '../core/time';
import type { GameSettings } from '../core/types';
import { InteractionSystem } from '../interaction/interactionSystem';
import { createSkyChronarch, type ChronarchRig } from '../procgen/architecture';
import { createMarionette, getMarionetteSpec, type MarionetteRig } from '../procgen/marionette';
import { createProceduralTextures, type ProceduralTexturePack } from '../procgen/textures';
import { fullscreenManager } from '../systems/fullscreen';
import { WorldMarkersSystem } from '../world/markers/worldMarkers';
import { NavSystem } from '../world/navSystem';
import { PhysicsWorld } from '../world/physicsWorld';
import {
  getActiveDeckY,
  getLayoutForDistrict,
  getSpawnPositionForLocation,
  WORLD_LAYOUT,
  type DistrictDioramaLayout,
} from '../world/worldLayout';
import { buildCityWorldScene, type BuiltCityScene } from '../world/zoneBuilder';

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
  private readonly cityScene: BuiltCityScene;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly envRT: THREE.WebGLRenderTarget;

  private composer: EffectComposer | null = null;
  private dofEffect: DepthOfFieldEffect | null = null;
  private dofPass: EffectPass | null = null;
  private godRaysPass: EffectPass | null = null;
  private appliedQualitySetting: GameSettings['graphicsQuality'] | null = null;
  private activeTier: RenderTier = 'high';
  private adaptiveDownscaled = false;
  private frameTimeSumMs = 0;
  private frameSampleCount = 0;
  private hasCompiledOnce = false;

  private activeDistrictId = '';
  private activeLocationId = '';
  private activeDeckY = 0;
  private currentLayout: DistrictDioramaLayout;
  private physics: PhysicsWorld | null = null;
  private player: PlayerController | null = null;
  private npcManager: NpcAgentManager | null = null;
  private interaction: InteractionSystem | null = null;
  private districtLoadToken = 0;

  private cameraYaw = 0.45;
  private cameraPitch = 0.52;
  private cameraDist = 15.5;
  private readonly camLookAt = new THREE.Vector3(0, 125, 0);
  private readonly camPos = new THREE.Vector3(0, 175, 440);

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
  private cutsceneOverride: CutsceneCameraState | null = null;
  private lastCutsceneStepId: string | null = null;
  private readonly p2FlashbackLight: THREE.PointLight;
  private p2Stage: {
    group: THREE.Group;
    vesper: MarionetteRig;
    lenore: MarionetteRig;
  } | null = null;
  private readonly worldMarkers: WorldMarkersSystem;
  private cachedDerivedQuests: DerivedQuestState[] = [];
  private lastDerivedRefreshSec = -1;
  private activeWalkReqMs = 0;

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
    this.fog = new THREE.FogExp2(0x27303d, 0.0014);
    this.scene.fog = this.fog;
    this.scene.background = this._skyColor.copy(this._noonColor);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 2200);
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
    this.hemiLight = new THREE.HemisphereLight(0xcfe0ff, 0x2b231d, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
    this.sunLight.position.set(30, 50, 26);
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.camera.left = -36;
    this.sunLight.shadow.camera.right = 36;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -36;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xd4a84f, 0.68);
    this.rimLight.position.set(-48, 36, -54);
    this.scene.add(this.rimLight);

    // Pre-register P2 Kielkammer accent light so toggling intensity causes zero shader recompiles
    this.p2FlashbackLight = new THREE.PointLight(0xffb85c, 0, 46, 1.3);
    this.p2FlashbackLight.position.set(125, -37.5, 95);
    this.scene.add(this.p2FlashbackLight);

    // Procedural textures, unified circular Meridian city, and monumental sky Chronarch
    this.textures = createProceduralTextures();
    this.chronarch = createSkyChronarch(WORLD_LAYOUT.chronarch, this.textures);
    this.scene.add(this.chronarch.group);

    this.cityScene = buildCityWorldScene(WORLD_LAYOUT, this.textures);
    this.scene.add(this.cityScene.group);

    this.worldMarkers = new WorldMarkersSystem();
    this.scene.add(this.worldMarkers.group);
    this.cachedDerivedQuests = gameStore.getDerivedQuests();

    const state = gameStore.getState();
    this.applyGraphicsTier(state.settings.graphicsQuality);

    this.currentLayout = getLayoutForDistrict(state.run.currentDistrictId);
    this.activeLocationId = state.run.currentLocationId;
    this.activeDeckY = getActiveDeckY(this.currentLayout, this.activeLocationId);
    void this.loadDistrict(state.run.currentDistrictId, state.run.currentLocationId);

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

    this.composer?.dispose();
    this.composer = null;
    this.dofEffect = null;
    this.dofPass = null;
    this.godRaysPass = null;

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
        resolutionScale: 0.35,
        density: 0.65,
        decay: 0.92,
        weight: 0.2,
        exposure: 0.4,
        samples: 20,
      });
      this.godRaysPass = new EffectPass(this.camera, godRays);
      composer.addPass(this.godRaysPass);

      this.dofEffect = new DepthOfFieldEffect(this.camera, {
        focusDistance: 15,
        focusRange: 28,
        bokehScale: 1.15,
        resolutionScale: 0.42,
      });
      this.dofPass = new EffectPass(this.camera, this.dofEffect);
      composer.addPass(this.dofPass);
    }

    const noise = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT });
    noise.blendMode.opacity.value = 0.06;
    const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.44 });
    const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    composer.addPass(new EffectPass(this.camera, noise, vignette, toneMapping));

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    composer.setSize(width, height);
    this.composer = composer;
  }

  private async loadDistrict(districtId: string, locationId: string): Promise<void> {
    const token = ++this.districtLoadToken;
    const layout = getLayoutForDistrict(districtId);
    const physics = await PhysicsWorld.create(layout, locationId);

    if (this.disposed || token !== this.districtLoadToken) {
      physics.dispose();
      return;
    }

    this.disposeActiveActors();

    this.activeDistrictId = districtId;
    this.activeLocationId = locationId;
    this.activeDeckY = getActiveDeckY(layout, locationId);
    this.currentLayout = layout;
    this.physics = physics;

    const nav = new NavSystem(layout, locationId);

    const player = new PlayerController(layout, this.textures, locationId);
    this.player = player;
    this.scene.add(player.rig.root);

    const spawn = getSpawnPositionForLocation(layout, locationId);
    player.teleport(spawn.x, spawn.z, physics);

    const npcManager = new NpcAgentManager(
      layout,
      this.textures,
      nav,
      gameStore.getState(),
      locationId,
    );
    this.npcManager = npcManager;
    this.scene.add(npcManager.group);

    this.interaction = new InteractionSystem(
      npcManager,
      this.cityScene,
      player,
      districtId,
      this.activeDeckY,
    );

    if (gameStore.getState().meta.hasStarted) {
      this.camLookAt.set(player.position.x, this.activeDeckY + 1.35, player.position.z);
      this.camPos.set(
        player.position.x + Math.sin(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist,
        this.activeDeckY + 1.35 + Math.sin(this.cameraPitch) * this.cameraDist,
        player.position.z + Math.cos(this.cameraYaw) * Math.cos(this.cameraPitch) * this.cameraDist,
      );
    }
  }

  private disposeActiveActors(): void {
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
        this.cameraDist = THREE.MathUtils.clamp(this.cameraDist - delta * 0.06, 7.5, 48);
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
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * 0.0055, -0.68, 1.12);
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
    this.cameraDist = THREE.MathUtils.clamp(this.cameraDist + e.deltaY * 0.015, 7.5, 48);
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

  public setCutsceneOverride(override: CutsceneCameraState | null): void {
    this.cutsceneOverride = override;
    if (!override) {
      this.lastCutsceneStepId = null;
      this.p2FlashbackLight.intensity = 0;
      if (this.p2Stage) {
        this.p2Stage.group.visible = false;
      }
    }
  }

  private ensureP2FlashbackStage(): void {
    if (this.p2Stage) {
      this.p2Stage.group.visible = true;
      return;
    }
    const group = new THREE.Group();
    const lenore = createMarionette(
      getMarionetteSpec('lenore'),
      this.textures.toonGradient,
      this.textures.paperGrain,
      this.textures.contactShadow,
    );
    lenore.root.position.set(122, -43.2, 92);
    lenore.root.rotation.y = 0.45;
    lenore.setExpression('curious');

    const vesper = createMarionette(
      getMarionetteSpec('vesper'),
      this.textures.toonGradient,
      this.textures.paperGrain,
      this.textures.contactShadow,
    );
    vesper.root.position.set(125.4, -44.0, 95.2);
    vesper.root.rotation.y = 0.72;
    vesper.setExpression('stern');

    group.add(lenore.root, vesper.root);
    this.scene.add(group);
    this.p2Stage = { group, vesper, lenore };
  }

  private disposeP2FlashbackStage(): void {
    this.p2FlashbackLight.intensity = 0;
    if (!this.p2Stage) return;
    this.scene.remove(this.p2Stage.group);
    this.p2Stage.vesper.dispose();
    this.p2Stage.lenore.dispose();
    this.p2Stage = null;
  }

  public getPlayerMapPose(): {
    x: number;
    z: number;
    playerYaw: number;
    cameraYaw: number;
  } | null {
    if (!this.player) return null;
    return {
      x: this.player.position.x,
      z: this.player.position.z,
      playerYaw: this.player.getYaw(),
      cameraYaw: this.cameraYaw,
    };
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

    // Adaptive GPU frame budget guard in 'auto' mode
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

    // Warm up shaders once on hardware WebGL, then pause heavy rendering while opaque TitleScreen or P0 covers the canvas
    const isOpaqueBlockedScreen =
      !updatedState.meta.hasStarted ||
      (!updatedState.meta.prologue.completed && updatedState.meta.prologue.currentBeat === 'P0');
    if (isOpaqueBlockedScreen && this.hasCompiledOnce) {
      this.timerId = window.setTimeout(() => {
        if (!this.disposed && !this.isHiddenPaused) {
          this.rafId = requestAnimationFrame(this.tick);
        }
      }, 140);
      return;
    }
    if (!this.hasCompiledOnce && !this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.hasCompiledOnce = true;

    const targetLayout = getLayoutForDistrict(updatedState.run.currentDistrictId);
    const targetDeckY = getActiveDeckY(targetLayout, updatedState.run.currentLocationId);

    // Reload physics, navmesh & NPCs on district OR elevation change (e.g. Zeitratssaal +14m <-> Herzkammer +65m)
    if (
      updatedState.run.currentDistrictId !== this.activeDistrictId ||
      Math.abs(targetDeckY - this.activeDeckY) > 0.5
    ) {
      this.activeLocationId = updatedState.run.currentLocationId;
      void this.loadDistrict(
        updatedState.run.currentDistrictId,
        updatedState.run.currentLocationId,
      );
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
            const spawn = getSpawnPositionForLocation(this.currentLayout, this.activeLocationId);
            this.player.teleport(spawn.x, spawn.z, this.physics);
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

    const effectiveMinutes =
      this.cutsceneOverride?.atmospherePreset === 'dusk_1759'
        ? 1075
        : this.cutsceneOverride?.atmospherePreset === 'whiteout'
          ? 1080
          : updatedState.run.minutesOfDay;
    const dread = getDreadLevel(effectiveMinutes);
    this.updateAtmosphere(
      effectiveMinutes,
      dread,
      updatedState.meta.loopCount,
      updatedState.settings.reduceMotion,
    );

    this.cityScene.update(
      this.elapsedSec,
      dt,
      dread,
      this._skyColor,
      isCatastrophe || this.cutsceneOverride?.atmospherePreset === 'whiteout',
      updatedState.settings.reduceMotion,
    );

    const inPrologueCutscene =
      updatedState.meta.hasStarted &&
      !updatedState.meta.prologue.completed &&
      updatedState.meta.prologue.currentBeat !== 'P4' &&
      updatedState.meta.prologue.currentBeat !== 'done';

    // Stage Year-211 Kielkammer marionettes only during P2
    if (
      inPrologueCutscene &&
      updatedState.meta.prologue.currentBeat === 'P2' &&
      this.cutsceneOverride
    ) {
      this.ensureP2FlashbackStage();
      this.p2FlashbackLight.intensity = 4.2;
      if (this.p2Stage) {
        const animDt = updatedState.settings.reduceMotion ? 0 : dt;
        this.p2Stage.lenore.updateAnimation('sit', animDt, 0.2);
        this.p2Stage.vesper.updateAnimation('talk', animDt, 1.4);
      }
    } else {
      this.p2FlashbackLight.intensity = 0;
      if (this.p2Stage && !inPrologueCutscene) {
        this.disposeP2FlashbackStage();
      } else if (this.p2Stage) {
        this.p2Stage.group.visible = false;
      }
    }

    if (this.player && this.physics && this.npcManager && this.interaction) {
      if (!this.cutsceneOverride && !inPrologueCutscene) {
        // Handle live Auto-Walk target requested from Journal / Tick Hints
        const walkReq = updatedState.run.pendingWalkTarget;
        if (walkReq && walkReq.requestedAtMs !== this.activeWalkReqMs && !blocked) {
          this.activeWalkReqMs = walkReq.requestedAtMs;
          const targetLoc = WORLD_INDEX.locationsById[walkReq.locationId];
          if (targetLoc) {
            const destLayout = getLayoutForDistrict(targetLoc.districtId);
            const destDeckY = getActiveDeckY(destLayout, targetLoc.id);
            const sameTerrace =
              targetLoc.districtId === this.activeDistrictId &&
              Math.abs(destDeckY - this.activeDeckY) < 2;
            if (sameTerrace) {
              const zone = this.currentLayout.zones.find((z) => z.locationId === targetLoc.id);
              const destX = zone ? zone.center[0] : getSpawnPositionForLocation(destLayout, targetLoc.id).x;
              const destZ = zone ? zone.center[1] : getSpawnPositionForLocation(destLayout, targetLoc.id).z;
              this.player.setWalkTarget(new THREE.Vector3(destX, this.activeDeckY, destZ), () => {
                gameStore.syncWalkedLocation(targetLoc.id);
                gameStore.clearPendingWalkTarget();
              });
            } else {
              const matchingGate =
                this.currentLayout.gates.find(
                  (g) => g.targetLocationId === targetLoc.id && Math.abs((g.deckY ?? this.activeDeckY) - this.activeDeckY) < 2,
                ) ??
                this.currentLayout.gates.find(
                  (g) =>
                    WORLD_INDEX.locationsById[g.targetLocationId]?.districtId === targetLoc.districtId &&
                    Math.abs((g.deckY ?? this.activeDeckY) - this.activeDeckY) < 2,
                ) ??
                this.currentLayout.gates[0];
              if (matchingGate) {
                this.player.setWalkTarget(
                  new THREE.Vector3(matchingGate.pos[0], this.activeDeckY, matchingGate.pos[1]),
                  () => {
                    gameStore.travelToLocation(targetLoc.id);
                  },
                );
              } else {
                gameStore.travelToLocation(targetLoc.id);
              }
            }
          }
        } else if (!walkReq) {
          this.activeWalkReqMs = 0;
        }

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

        if (this.elapsedSec - this.lastDerivedRefreshSec > 0.35) {
          this.lastDerivedRefreshSec = this.elapsedSec;
          this.cachedDerivedQuests = gameStore.getDerivedQuests();
        }
        this.worldMarkers.group.visible = true;
        this.worldMarkers.update(
          this.elapsedSec,
          updatedState,
          this.cachedDerivedQuests,
          this.npcManager,
          this.currentLayout,
          this.activeDeckY,
          this.player.position,
          gameStore.getActiveWalkCue(),
        );
      } else {
        this.worldMarkers.group.visible = false;
      }

      this.updateCamera(
        dt,
        updatedState.meta.hasStarted,
        isCatastrophe,
        updatedState.settings.reduceMotion,
      );
    }

    // Dynamically toggle expensive post-processing passes based on camera shot
    const camTargetDist = this.camPos.distanceTo(this.camLookAt);
    const shadowsEnabled = !this.isSoftwareGl && this.activeTier !== 'eco' && camTargetDist < 120;
    this.sunLight.castShadow = shadowsEnabled;
    if (this.dofPass) {
      this.dofPass.enabled = !this.cutsceneOverride && camTargetDist < 42;
    }
    if (this.godRaysPass) {
      this.godRaysPass.enabled = this.cutsceneOverride?.atmospherePreset !== 'sepia_211';
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextFrame();
  };

  private updateAtmosphere(
    minutesOfDay: number,
    dread: number,
    loopCount: number,
    reduceMotion: boolean,
  ): void {
    const t = THREE.MathUtils.clamp((minutesOfDay - 360) / 720, 0, 1);

    if (t < 0.45) {
      const k = t / 0.45;
      this._skyColor.copy(this._dawnColor).lerp(this._noonColor, k);
      this.sunLight.color.copy(this._sunDawn).lerp(this._sunNoon, k);
    } else {
      const k = (t - 0.45) / 0.55;
      this._skyColor.copy(this._noonColor).lerp(this._duskColor, k);
      this.sunLight.color.copy(this._sunNoon).lerp(this._sunDusk, k);
    }

    if (this.cutsceneOverride?.atmospherePreset === 'sepia_211') {
      this._skyColor.set('#2c2116');
      this.fog.density = 0.0022;
      this.sunLight.color.set('#e5b472');
      this.sunLight.intensity = 1.65;
      this.hemiLight.color.set('#d9b88c');
      this.renderer.toneMappingExposure = 0.96;
    } else if (this.cutsceneOverride?.atmospherePreset === 'whiteout') {
      this._skyColor.set('#d8d3c9');
      this.fog.density = 0.0032;
      this.sunLight.color.set('#fff6e8');
      this.sunLight.intensity = 2.6;
      this.hemiLight.color.set('#f5f1e8');
      this.renderer.toneMappingExposure = 1.24;
    } else if (this.cutsceneOverride?.atmospherePreset === 'cold_start') {
      this._skyColor.set('#202836');
      this.fog.density = 0.0016;
      this.sunLight.color.set('#c7d9f0');
      this.sunLight.intensity = 1.75;
      this.hemiLight.color.set('#b8cbe6');
      this.renderer.toneMappingExposure = 0.98;
    } else {
      this.fog.density = 0.0012 + dread * 0.0011;
      this.sunLight.intensity = THREE.MathUtils.lerp(2.25, 1.55, dread);
      this.hemiLight.color.set('#cfe0ff');
      this.renderer.toneMappingExposure = 1.05;
    }

    this.scene.background = this._skyColor;
    this.fog.color.copy(this._skyColor);

    // Follow camLookAt with directional shadow camera so shadows stay crisp across the 190m city
    const sunAngle = THREE.MathUtils.lerp(0.35, Math.PI - 0.35, t);
    const sunOffX = Math.cos(sunAngle) * 48;
    const sunOffY = Math.sin(sunAngle) * 42 + 18;
    const sunOffZ = 22 - t * 34;
    this.sunLight.position.set(
      this.camLookAt.x + sunOffX,
      this.camLookAt.y + sunOffY,
      this.camLookAt.z + sunOffZ,
    );
    this.sunLight.target.position.copy(this.camLookAt);

    this.chronarch.update(minutesOfDay, this.elapsedSec, dread, loopCount, reduceMotion);
  }

  private updateCamera(
    dt: number,
    hasStarted: boolean,
    isCatastrophe: boolean,
    reduceMotion: boolean,
  ): void {
    if (!this.player) return;

    let desiredFov = 46;
    let shouldSnapCut = false;

    if (this.cutsceneOverride) {
      const [cx, cy, cz] = this.cutsceneOverride.cameraPos;
      const [lx, ly, lz] = this.cutsceneOverride.cameraLookAt;
      desiredFov = this.cutsceneOverride.fov ?? 46;

      if (this.cutsceneOverride.stepId !== this.lastCutsceneStepId) {
        const prevStepId = this.lastCutsceneStepId;
        this.lastCutsceneStepId = this.cutsceneOverride.stepId ?? null;
        if (prevStepId === null || this.cutsceneOverride.cutOnEnter) {
          shouldSnapCut = true;
        }
      }

      if (this.cutsceneOverride.allowFreeLook) {
        const dx = lx - cx;
        const dy = ly - cy;
        const dz = lz - cz;
        const dist = Math.max(10, Math.hypot(dx, dy, dz));
        const baseYaw = Math.atan2(dx, dz);
        const yaw = baseYaw + (this.cameraYaw - 0.45) * 0.65;
        const pitch = THREE.MathUtils.clamp(0.35 + (this.cameraPitch - 0.52) * 0.55, -0.35, 0.95);
        this._desiredCamPos.set(cx, cy, cz);
        this._desiredCamTarget.set(
          cx + Math.sin(yaw) * Math.cos(pitch) * dist,
          cy + Math.sin(pitch) * dist,
          cz + Math.cos(yaw) * Math.cos(pitch) * dist,
        );
      } else {
        const dx = cx - lx;
        const dz = cz - lz;
        const yaw = this.cutsceneOverride.orbitYawOffset;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        this._desiredCamPos.set(lx + dx * cosY - dz * sinY, cy, lz + dx * sinY + dz * cosY);
        this._desiredCamTarget.set(lx, ly, lz);
      }
    } else if (!hasStarted) {
      // Wide establishing showcase of the entire circular city, Pendelturm & Sky Chronarch
      const orbitYaw = this.elapsedSec * 0.11;
      this._desiredCamTarget.set(0, 125, 0);
      this._desiredCamPos.set(Math.sin(orbitYaw) * 440, 175, Math.cos(orbitYaw) * 440);
    } else {
      const px = this.player.position.x;
      const py = this.player.deckY;
      const pz = this.player.position.z;
      const shakeX = isCatastrophe && !reduceMotion ? (Math.random() - 0.5) * 0.45 : 0;
      const shakeY = isCatastrophe && !reduceMotion ? (Math.random() - 0.5) * 0.35 : 0;

      const sinPitch = Math.sin(this.cameraPitch);
      const cosPitch = Math.cos(this.cameraPitch);
      const lookLift = sinPitch < -0.05 ? (-sinPitch - 0.05) * this.cameraDist * 2.2 : 0;

      this._desiredCamTarget.set(px + shakeX, py + 1.35 + lookLift + shakeY, pz);
      this._desiredCamPos.set(
        px + Math.sin(this.cameraYaw) * cosPitch * this.cameraDist,
        Math.max(py + 0.65, py + 1.35 + sinPitch * this.cameraDist),
        pz + Math.cos(this.cameraYaw) * cosPitch * this.cameraDist,
      );
    }

    if (shouldSnapCut || reduceMotion) {
      this.camLookAt.copy(this._desiredCamTarget);
      this.camPos.copy(this._desiredCamPos);
      if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
        this.camera.fov = desiredFov;
        this.camera.updateProjectionMatrix();
      }
    } else {
      const dampLambda = this.cutsceneOverride ? 18 : 8;
      this.camLookAt.x = THREE.MathUtils.damp(this.camLookAt.x, this._desiredCamTarget.x, dampLambda, dt);
      this.camLookAt.y = THREE.MathUtils.damp(this.camLookAt.y, this._desiredCamTarget.y, dampLambda, dt);
      this.camLookAt.z = THREE.MathUtils.damp(this.camLookAt.z, this._desiredCamTarget.z, dampLambda, dt);

      const posLambda = this.cutsceneOverride ? 16 : 7;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, this._desiredCamPos.x, posLambda, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, this._desiredCamPos.y, posLambda, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, this._desiredCamPos.z, posLambda, dt);

      const nextFov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 10, dt);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLookAt);

    if (this.dofEffect && this.dofPass?.enabled) {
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

    this.disposeP2FlashbackStage();
    this.disposeActiveActors();
    this.worldMarkers.dispose();
    this.cityScene.dispose();
    this.chronarch.dispose();
    this.textures.dispose();
    this.composer?.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
