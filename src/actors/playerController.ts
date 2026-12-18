import * as THREE from 'three';
import { gameStore } from '../core/store';
import { createMarionette, getMarionetteSpec, type MarionetteRig } from '../procgen/marionette';
import type { ProceduralTexturePack } from '../procgen/textures';
import type { PhysicsWorld } from '../world/physicsWorld';
import {
  getActiveDeckY,
  getSpawnPositionForLocation,
  resolveZoneAtPoint,
  WORLD_LAYOUT,
  type DistrictDioramaLayout,
} from '../world/worldLayout';

export class PlayerController {
  public readonly rig: MarionetteRig;
  public readonly position = new THREE.Vector3();
  public readonly deckY: number;

  private readonly keys = new Set<string>();
  private virtualInput = new THREE.Vector2(0, 0);
  private virtualRun = false;
  private walkTarget: THREE.Vector3 | null = null;
  private onArriveAction: (() => void) | null = null;
  private yaw = 0;

  private readonly _moveVec = new THREE.Vector2();
  private readonly _forward = new THREE.Vector2();
  private readonly _right = new THREE.Vector2();

  constructor(
    layout: DistrictDioramaLayout,
    textures: ProceduralTexturePack,
    activeLocationId?: string,
  ) {
    this.rig = createMarionette(
      getMarionetteSpec('player'),
      textures.toonGradient,
      textures.paperGrain,
      textures.contactShadow,
    );
    this.deckY = getActiveDeckY(layout, activeLocationId);
    const spawn = getSpawnPositionForLocation(layout, activeLocationId);
    this.position.set(spawn.x, this.deckY, spawn.z);
    this.rig.root.position.copy(this.position);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    this.keys.add(e.key.toLowerCase());
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  public setVirtualMove(x: number, z: number, run = false): void {
    this.virtualInput.set(x, z);
    this.virtualRun = run;
    if (Math.abs(x) > 0.05 || Math.abs(z) > 0.05) {
      this.walkTarget = null;
      this.onArriveAction = null;
      gameStore.clearPendingWalkTarget();
    }
  }

  public setWalkTarget(target: THREE.Vector3, onArrive?: () => void): void {
    this.walkTarget = target.clone();
    this.walkTarget.y = this.deckY;
    this.onArriveAction = onArrive ?? null;
  }

  public clearWalkTarget(): void {
    this.walkTarget = null;
    this.onArriveAction = null;
  }

  public getYaw(): number {
    return this.yaw;
  }

  public teleport(x: number, z: number, physics: PhysicsWorld): void {
    physics.teleportPlayer(x, z);
    this.position.set(x, this.deckY, z);
    this.rig.root.position.copy(this.position);
    this.walkTarget = null;
    this.onArriveAction = null;
  }

  public update(
    dt: number,
    cameraYaw: number,
    physics: PhysicsWorld,
    layout: DistrictDioramaLayout,
    canMove: boolean,
    isFalling: boolean,
  ): void {
    if (isFalling) {
      this.rig.updateAnimation('fall', dt, 0);
      return;
    }

    if (!canMove) {
      this.rig.updateAnimation('idle', dt, 0);
      return;
    }

    // Gather keyboard + virtual input
    let ix = this.virtualInput.x;
    let iz = this.virtualInput.y;
    if (this.keys.has('w') || this.keys.has('arrowup')) iz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) iz += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;

    const hasManualInput = Math.abs(ix) > 0.01 || Math.abs(iz) > 0.01;
    if (hasManualInput) {
      this.walkTarget = null;
      this.onArriveAction = null;
      gameStore.clearPendingWalkTarget();
    }

    let isMoving = false;
    let isRunning = this.keys.has('shift') || this.virtualRun;

    if (hasManualInput) {
      // Camera-relative XZ movement: camera looks along (-sin(yaw), -cos(yaw))
      this._forward.set(-Math.sin(cameraYaw), -Math.cos(cameraYaw));
      this._right.set(Math.cos(cameraYaw), -Math.sin(cameraYaw));
      this._moveVec.set(0, 0).addScaledVector(this._right, ix).addScaledVector(this._forward, -iz);

      if (this._moveVec.lengthSq() > 0.0001) {
        this._moveVec.normalize();
        isMoving = true;
      }
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.position.x;
      const dz = this.walkTarget.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.55) {
        const cb = this.onArriveAction;
        this.walkTarget = null;
        this.onArriveAction = null;
        if (cb) cb();
      } else {
        this._moveVec.set(dx / dist, dz / dist);
        isMoving = true;
        isRunning = dist > 10;
      }
    }

    if (isMoving) {
      const speed = isRunning ? WORLD_LAYOUT.player.runSpeed : WORLD_LAYOUT.player.walkSpeed;
      const nextPos = physics.movePlayer(
        this._moveVec.x * speed * dt,
        -0.06,
        this._moveVec.y * speed * dt,
      );
      this.position.set(nextPos.x, this.deckY, nextPos.z);
      this.rig.root.position.copy(this.position);

      const targetYaw = Math.atan2(this._moveVec.x, this._moveVec.y);
      this.yaw = dampAngle(this.yaw, targetYaw, 11, dt);
      this.rig.root.rotation.y = this.yaw;
      this.rig.updateAnimation(isRunning ? 'run' : 'walk', dt, 0);

      const zoneId = resolveZoneAtPoint(layout, this.position.x, this.position.z, this.deckY);
      if (zoneId) {
        gameStore.syncWalkedLocation(zoneId);
      }
    } else {
      this.rig.updateAnimation('idle', dt, 0);
    }
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.rig.dispose();
  }
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
