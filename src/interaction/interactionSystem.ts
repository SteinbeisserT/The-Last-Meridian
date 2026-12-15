import * as THREE from 'three';
import { evaluateCondition } from '../core/conditions';
import { gameStore, WORLD_INDEX, type NearbyFocus } from '../core/store';
import type { GameState, Inspectable } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';
import type { NpcAgent, NpcAgentManager } from '../actors/npcAgent';
import type { PlayerController } from '../actors/playerController';
import type { BuiltDistrictScene } from '../world/zoneBuilder';

const INTERACT_RADIUS = 3.5;
const EAVESDROP_RADIUS = 7.8;

export class InteractionSystem {
  private focusedNpc: NpcAgent | null = null;
  private focusedPropId: string | null = null;
  private focusedGateTarget: string | null = null;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  constructor(
    private readonly npcManager: NpcAgentManager,
    private readonly districtScene: BuiltDistrictScene,
    private readonly player: PlayerController,
  ) {}

  private findInspectableById(id: string): Inspectable | null {
    for (const loc of WORLD_BUNDLE.locations) {
      const found = loc.inspectables.find((i) => i.id === id);
      if (found) return found;
    }
    return null;
  }

  public update(state: GameState, blocked: boolean): string | null {
    // Clear previous outline highlights
    for (const agent of this.npcManager.agents.values()) {
      agent.rig.setHighlighted(false);
    }

    if (blocked) {
      this.focusedNpc = null;
      this.focusedPropId = null;
      this.focusedGateTarget = null;
      gameStore.setNearbyFocus(null);
      return null;
    }

    const pPos = this.player.position;
    let bestScore = Infinity;
    let bestFocus: NearbyFocus | null = null;
    this.focusedNpc = null;
    this.focusedPropId = null;
    this.focusedGateTarget = null;

    // 1. Named NPCs within talk or eavesdrop range
    for (const agent of this.npcManager.agents.values()) {
      if (!agent.isNamed || !agent.npc) continue;
      const dist = pPos.distanceTo(agent.position);
      if (dist <= EAVESDROP_RADIUS && dist < bestScore) {
        bestScore = dist;
        this.focusedNpc = agent;
        this.focusedPropId = null;
        this.focusedGateTarget = null;
        const canTalk = dist <= INTERACT_RADIUS;
        bestFocus = {
          kind: 'npc',
          id: agent.id,
          label: agent.npc.name,
          sublabel: agent.activity,
          canInteract: canTalk,
          canEavesdrop: true,
          canFollow: true,
        };
      }
    }

    // 2. Inspectable props
    for (const [id, mesh] of this.districtScene.propMeshes.entries()) {
      const dist = pPos.distanceTo(mesh.position);
      if (dist <= INTERACT_RADIUS && dist < bestScore) {
        const item = this.findInspectableById(id);
        if (!item) continue;
        const allowed = evaluateCondition(item.condition, state);
        const alreadyDone = !item.repeatable && state.run.inspectedToday.includes(id);

        bestScore = dist;
        this.focusedNpc = null;
        this.focusedPropId = id;
        this.focusedGateTarget = null;
        bestFocus = {
          kind: 'inspectable',
          id,
          label: item.name,
          sublabel: alreadyDone
            ? 'Heute bereits untersucht'
            : allowed
              ? 'Untersuchen'
              : 'Benötigt tieferes Wissen oder andere Uhrzeit',
          canInteract: allowed,
          lockedReason: allowed ? undefined : 'Voraussetzung noch nicht erfüllt',
        };
      }
    }

    // 3. District gate portals
    for (const gate of this.districtScene.gateMeshes) {
      const dist = pPos.distanceTo(gate.pos);
      if (dist <= INTERACT_RADIUS && dist < bestScore) {
        const loc = WORLD_INDEX.locationsById[gate.targetLocationId];
        const distObj = loc ? WORLD_INDEX.districtsById[loc.districtId] : null;
        const districtOk = distObj ? evaluateCondition(distObj.unlockCondition, state) : true;
        const locOk = loc ? evaluateCondition(loc.unlockCondition, state) : true;
        const allowed = districtOk && locOk;

        bestScore = dist;
        this.focusedNpc = null;
        this.focusedPropId = null;
        this.focusedGateTarget = gate.targetLocationId;
        bestFocus = {
          kind: 'gate',
          id: gate.targetLocationId,
          label: gate.label,
          sublabel: allowed ? 'Bezirksübergang betreten' : 'Zugang derzeit versperrt',
          canInteract: allowed,
          lockedReason: allowed ? undefined : 'Dir fehlt ein Zugangshinweis.',
        };
      }
    }

    if (this.focusedNpc) {
      this.focusedNpc.rig.setHighlighted(true);
    }

    gameStore.setNearbyFocus(bestFocus);
    return this.focusedNpc?.id ?? null;
  }

  public triggerPrimaryInteract(): void {
    if (this.focusedNpc) {
      const dist = this.player.position.distanceTo(this.focusedNpc.position);
      if (dist <= INTERACT_RADIUS) {
        gameStore.startDialog(this.focusedNpc.id);
      } else {
        const npcId = this.focusedNpc.id;
        this.player.setWalkTarget(this.focusedNpc.position, () => {
          gameStore.startDialog(npcId);
        });
      }
      return;
    }

    if (this.focusedPropId) {
      gameStore.inspectObject(this.focusedPropId);
      return;
    }

    if (this.focusedGateTarget) {
      gameStore.travelToLocation(this.focusedGateTarget);
    }
  }

  public triggerEavesdrop(): void {
    if (this.focusedNpc) {
      gameStore.eavesdropOnNpc(this.focusedNpc.id);
    }
  }

  public triggerFollow(): void {
    if (this.focusedNpc) {
      gameStore.toggleTrackNpc(this.focusedNpc.id);
    } else if (gameStore.getTrackedNpcId()) {
      gameStore.toggleTrackNpc(null);
    }
  }

  public handleCanvasClick(
    clientX: number,
    clientY: number,
    rect: DOMRect,
    camera: THREE.Camera,
  ): void {
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, camera);

    // Check interactable targets (NPCs, props, gates) first
    const targets: THREE.Object3D[] = [];
    for (const agent of this.npcManager.agents.values()) {
      if (agent.isNamed) targets.push(agent.rig.root);
    }
    for (const prop of this.districtScene.propMeshes.values()) {
      targets.push(prop);
    }
    for (const gate of this.districtScene.gateMeshes) {
      targets.push(gate.mesh);
    }

    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      let cur: THREE.Object3D | null = hits[0].object;
      while (cur) {
        const npcId = cur.userData.npcId as string | undefined;
        if (npcId) {
          const agent = this.npcManager.agents.get(npcId);
          if (agent) {
            if (this.player.position.distanceTo(agent.position) <= INTERACT_RADIUS) {
              gameStore.startDialog(npcId);
            } else {
              this.player.setWalkTarget(agent.position, () => gameStore.startDialog(npcId));
            }
          }
          return;
        }
        const propId = cur.userData.inspectableId as string | undefined;
        if (propId) {
          const propMesh = this.districtScene.propMeshes.get(propId);
          if (propMesh) {
            if (this.player.position.distanceTo(propMesh.position) <= INTERACT_RADIUS) {
              gameStore.inspectObject(propId);
            } else {
              this.player.setWalkTarget(propMesh.position, () => gameStore.inspectObject(propId));
            }
          }
          return;
        }
        const gateTarget = cur.userData.gateTarget as string | undefined;
        if (gateTarget) {
          const gate = this.districtScene.gateMeshes.find((g) => g.targetLocationId === gateTarget);
          if (gate) {
            if (this.player.position.distanceTo(gate.pos) <= INTERACT_RADIUS) {
              gameStore.travelToLocation(gateTarget);
            } else {
              this.player.setWalkTarget(gate.pos, () => gameStore.travelToLocation(gateTarget));
            }
          }
          return;
        }
        cur = cur.parent;
      }
    }

    // Otherwise click-to-walk on the diorama cobblestone floor
    const floorHits = this.raycaster.intersectObjects(this.districtScene.group.children, true);
    for (const hit of floorHits) {
      if (hit.object.userData.isWalkableFloor) {
        this.player.setWalkTarget(hit.point);
        return;
      }
    }
  }
}
