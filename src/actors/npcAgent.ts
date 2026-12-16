import * as THREE from 'three';
import type { GameState, Npc } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';
import {
  createMarionette,
  getMarionetteSpec,
  type FaceExpression,
  type MarionetteRig,
  type MarionetteState,
} from '../procgen/marionette';
import type { ProceduralTexturePack } from '../procgen/textures';
import { resolveNpcScheduleSlot } from '../systems/scheduleEngine';
import type { NavSystem } from '../world/navSystem';
import {
  getActiveDeckY,
  getSpawnPositionForLocation,
  type DistrictDioramaLayout,
} from '../world/worldLayout';

export interface NpcAgent {
  id: string;
  isNamed: boolean;
  npc?: Npc;
  rig: MarionetteRig;
  position: THREE.Vector3;
  yaw: number;
  targetLocationId: string;
  targetPos: THREE.Vector3;
  targetYaw: number;
  targetPose: MarionetteState;
  activity: string;
  waypoints: THREE.Vector3[];
  waypointIndex: number;
  phaseOffset: number;
  wanderTimer: number;
}

export class NpcAgentManager {
  public readonly group = new THREE.Group();
  public readonly agents = new Map<string, NpcAgent>();

  private readonly activeDeckY: number;
  private readonly activeLocationId?: string;
  private readonly trackingRing: THREE.Mesh;
  private readonly trackingMat: THREE.MeshBasicMaterial;
  private readonly _steer = new THREE.Vector3();
  private readonly _sep = new THREE.Vector3();
  private lastScheduleSyncMinute = -1;

  constructor(
    private readonly layout: DistrictDioramaLayout,
    private readonly textures: ProceduralTexturePack,
    private readonly nav: NavSystem,
    initialState: GameState,
    activeLocationId?: string,
  ) {
    this.activeLocationId = activeLocationId;
    this.activeDeckY = getActiveDeckY(layout, activeLocationId);

    this.trackingMat = new THREE.MeshBasicMaterial({
      color: 0xf2c35e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.trackingRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.84, 28), this.trackingMat);
    this.trackingRing.rotation.x = -Math.PI / 2;
    this.trackingRing.position.y = this.activeDeckY + 0.05;
    this.trackingRing.visible = false;
    this.group.add(this.trackingRing);

    this.syncNamedNpcs(initialState, true);
    this.spawnAmbientTownsfolk();
  }

  private getActiveLevelZones() {
    return this.layout.zones.filter(
      (z) => Math.abs((z.deckY ?? this.layout.deckY) - this.activeDeckY) < 2,
    );
  }

  private spawnAmbientTownsfolk(): void {
    const count = 3;
    const zones = this.getActiveLevelZones();
    if (zones.length === 0) return;

    for (let i = 0; i < count; i++) {
      const id = `ambient_${this.layout.districtId}_${i}`;
      const startZone = zones[i % zones.length];
      const nextZone = zones[(i + 1) % zones.length];
      const rig = createMarionette(
        getMarionetteSpec(id),
        this.textures.toonGradient,
        this.textures.paperGrain,
        this.textures.contactShadow,
      );
      rig.root.userData.npcId = id;
      const sx = startZone.center[0] + (i - 1) * 1.8;
      const sz = startZone.center[1] + 2.2;
      const pos = new THREE.Vector3(sx, this.activeDeckY, sz);
      rig.root.position.copy(pos);
      this.group.add(rig.root);

      const targetPos = new THREE.Vector3(
        nextZone.center[0] + i * 1.4,
        this.activeDeckY,
        nextZone.center[1] + 2.5,
      );
      this.agents.set(id, {
        id,
        isNamed: false,
        rig,
        position: pos,
        yaw: 0,
        targetLocationId: nextZone.locationId,
        targetPos,
        targetYaw: 0,
        targetPose: 'idle',
        activity: 'Flaniert durch Meridian',
        waypoints: this.nav.findPath(pos, targetPos),
        waypointIndex: 0,
        phaseOffset: 1.7 + i * 2.1,
        wanderTimer: 4 + i * 3,
      });
    }
  }

  private resolveSpotForLocation(
    locationId: string,
    slotIndex: number,
  ): { pos: THREE.Vector3; pose: MarionetteState; lookYaw: number } {
    const zones = this.getActiveLevelZones();
    const zone = zones.find((z) => z.locationId === locationId) ?? zones[0];
    if (!zone || zone.npcSpots.length === 0) {
      return { pos: new THREE.Vector3(0, this.activeDeckY, 0), pose: 'idle', lookYaw: 0 };
    }
    const spot = zone.npcSpots[slotIndex % zone.npcSpots.length];
    const extraRing = Math.floor(slotIndex / zone.npcSpots.length);
    const offsetX = extraRing > 0 ? Math.cos(slotIndex * 2.1) * 1.3 : 0;
    const offsetZ = extraRing > 0 ? Math.sin(slotIndex * 2.1) * 1.3 : 0;
    return {
      pos: new THREE.Vector3(spot.pos[0] + offsetX, this.activeDeckY, spot.pos[1] + offsetZ),
      pose: spot.pose,
      lookYaw: spot.lookYaw,
    };
  }

  public syncNamedNpcs(state: GameState, immediateSnap = false): void {
    const minuteFloor = Math.floor(state.run.minutesOfDay);
    if (!immediateSnap && minuteFloor === this.lastScheduleSyncMinute) {
      return;
    }
    this.lastScheduleSyncMinute = minuteFloor;

    const spotCounters = new Map<string, number>();
    const activeIds = new Set<string>();
    const levelZones = this.getActiveLevelZones();
    const spawn = getSpawnPositionForLocation(this.layout, this.activeLocationId);

    for (const npc of WORLD_BUNDLE.npcs) {
      const slot = resolveNpcScheduleSlot(npc, state);
      if (!slot) continue;
      const inThisLevel = levelZones.some((z) => z.locationId === slot.locationId);
      if (!inThisLevel) continue;

      activeIds.add(npc.id);
      const count = spotCounters.get(slot.locationId) ?? 0;
      spotCounters.set(slot.locationId, count + 1);
      const spot = this.resolveSpotForLocation(slot.locationId, count);

      const existing = this.agents.get(npc.id);
      if (!existing) {
        const rig = createMarionette(
          getMarionetteSpec(npc.id),
          this.textures.toonGradient,
          this.textures.paperGrain,
          this.textures.contactShadow,
        );
        rig.root.userData.npcId = npc.id;
        rig.setExpression(expressionForTrust(state.meta.npcTrust[npc.id] ?? 0));

        const startPos = immediateSnap
          ? spot.pos.clone()
          : new THREE.Vector3(spawn.x, this.activeDeckY, spawn.z);
        rig.root.position.copy(startPos);
        rig.root.rotation.y = spot.lookYaw;
        this.group.add(rig.root);

        this.agents.set(npc.id, {
          id: npc.id,
          isNamed: true,
          npc,
          rig,
          position: startPos,
          yaw: spot.lookYaw,
          targetLocationId: slot.locationId,
          targetPos: spot.pos,
          targetYaw: spot.lookYaw,
          targetPose: spot.pose,
          activity: slot.activity,
          waypoints: immediateSnap ? [] : this.nav.findPath(startPos, spot.pos),
          waypointIndex: 0,
          phaseOffset: hashString(npc.id) * 0.5,
          wanderTimer: 0,
        });
      } else {
        existing.rig.setExpression(expressionForTrust(state.meta.npcTrust[npc.id] ?? 0));
        existing.activity = slot.activity;
        if (existing.targetLocationId !== slot.locationId) {
          existing.targetLocationId = slot.locationId;
          existing.targetPos.copy(spot.pos);
          existing.targetYaw = spot.lookYaw;
          existing.targetPose = spot.pose;
          existing.waypoints = this.nav.findPath(existing.position, spot.pos);
          existing.waypointIndex = 0;
        }
      }
    }

    // Remove named NPCs whose schedule moved them to another district or elevation
    for (const [id, agent] of this.agents.entries()) {
      if (agent.isNamed && !activeIds.has(id)) {
        this.group.remove(agent.rig.root);
        agent.rig.dispose();
        this.agents.delete(id);
      }
    }
  }

  public update(
    dt: number,
    elapsedSec: number,
    state: GameState,
    playerPos: THREE.Vector3,
    activeDialogNpcId: string | null,
    focusedNpcId: string | null,
    trackedNpcId: string | null,
    isFalling: boolean,
  ): void {
    this.syncNamedNpcs(state, false);

    let trackedPos: THREE.Vector3 | null = null;
    const zones = this.getActiveLevelZones();

    for (const agent of this.agents.values()) {
      if (isFalling) {
        agent.rig.updateAnimation('fall', dt, agent.phaseOffset);
        continue;
      }

      if (agent.id === trackedNpcId) {
        trackedPos = agent.position;
      }

      // Ambient wander logic
      if (!agent.isNamed && agent.waypointIndex >= agent.waypoints.length) {
        agent.wanderTimer -= dt;
        if (agent.wanderTimer <= 0 && zones.length > 0) {
          const z = zones[Math.floor(Math.random() * zones.length)];
          const dest = new THREE.Vector3(
            z.center[0] + (Math.random() - 0.5) * 6,
            this.activeDeckY,
            z.center[1] + (Math.random() - 0.5) * 6,
          );
          agent.targetPos.copy(dest);
          agent.waypoints = this.nav.findPath(agent.position, dest);
          agent.waypointIndex = 0;
          agent.wanderTimer = 5 + Math.random() * 6;
        }
      }

      const waypoint = agent.waypoints[agent.waypointIndex];
      if (waypoint && agent.id !== activeDialogNpcId) {
        this._steer.subVectors(waypoint, agent.position);
        this._steer.y = 0;
        const dist = this._steer.length();
        if (dist < 0.35) {
          agent.waypointIndex++;
          agent.rig.updateAnimation('walk', dt, agent.phaseOffset);
        } else {
          this._steer.divideScalar(dist);

          // Simple local avoidance against other agents & player
          this._sep.set(0, 0, 0);
          for (const other of this.agents.values()) {
            if (other.id === agent.id) continue;
            const dx = agent.position.x - other.position.x;
            const dz = agent.position.z - other.position.z;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.0001 && dSq < 0.9) {
              const d = Math.sqrt(dSq);
              this._sep.x += (dx / d) * (0.95 - d);
              this._sep.z += (dz / d) * (0.95 - d);
            }
          }
          const pdx = agent.position.x - playerPos.x;
          const pdz = agent.position.z - playerPos.z;
          const pdSq = pdx * pdx + pdz * pdz;
          if (pdSq > 0.0001 && pdSq < 1.1) {
            const pd = Math.sqrt(pdSq);
            this._sep.x += (pdx / pd) * (1.05 - pd);
            this._sep.z += (pdz / pd) * (1.05 - pd);
          }

          this._steer.addScaledVector(this._sep, 0.85).normalize();
          const speed = agent.isNamed ? 2.6 : 1.9;
          agent.position.x += this._steer.x * speed * dt;
          agent.position.y = this.activeDeckY;
          agent.position.z += this._steer.z * speed * dt;
          agent.rig.root.position.copy(agent.position);

          const moveYaw = Math.atan2(this._steer.x, this._steer.z);
          agent.yaw = dampAngle(agent.yaw, moveYaw, 8, dt);
          agent.rig.root.rotation.y = agent.yaw;
          agent.rig.updateAnimation('walk', dt, agent.phaseOffset);
        }
      } else {
        const lookAtPlayer = agent.id === activeDialogNpcId || agent.id === focusedNpcId;
        const desiredYaw = lookAtPlayer
          ? Math.atan2(playerPos.x - agent.position.x, playerPos.z - agent.position.z)
          : agent.targetYaw;
        agent.yaw = dampAngle(agent.yaw, desiredYaw, 7, dt);
        agent.rig.root.rotation.y = agent.yaw;

        const pose: MarionetteState = agent.id === activeDialogNpcId ? 'talk' : agent.targetPose;
        agent.rig.updateAnimation(pose, dt, agent.phaseOffset);
      }
    }

    if (trackedPos) {
      this.trackingRing.visible = true;
      this.trackingRing.position.set(trackedPos.x, this.activeDeckY + 0.05, trackedPos.z);
      const pulse = 1 + Math.sin(elapsedSec * 4) * 0.1;
      this.trackingRing.scale.setScalar(pulse);
    } else {
      this.trackingRing.visible = false;
    }
  }

  public dispose(): void {
    this.trackingRing.geometry.dispose();
    this.trackingMat.dispose();
    for (const agent of this.agents.values()) {
      agent.rig.dispose();
    }
    this.agents.clear();
  }
}

function expressionForTrust(trust: number): FaceExpression {
  if (trust >= 3) return 'happy';
  if (trust <= -1) return 'stern';
  return 'neutral';
}

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 97;
  }
  return h;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
