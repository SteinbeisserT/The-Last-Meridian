import * as THREE from 'three';
import { evaluateCondition } from '../core/conditions';
import { gameStore, WORLD_INDEX, type NearbyFocus } from '../core/store';
import type { GameState, Inspectable } from '../core/types';
import { CHALK_CLOCK_MARKS } from '../data/chalkMarks';
import { WORLD_BUNDLE } from '../data/world';
import type { NpcAgent, NpcAgentManager } from '../actors/npcAgent';
import type { PlayerController } from '../actors/playerController';
import type { BuiltCityScene } from '../world/zoneBuilder';

const INTERACT_RADIUS = 3.8;
const EAVESDROP_RADIUS = 8.2;

export class InteractionSystem {
  private focusedNpc: NpcAgent | null = null;
  private focusedPropId: string | null = null;
  private focusedChalkId: string | null = null;
  private focusedGateTarget: string | null = null;
  private focusedGateMinutes: number | undefined = undefined;
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  constructor(
    private readonly npcManager: NpcAgentManager,
    private readonly cityScene: BuiltCityScene,
    private readonly player: PlayerController,
    private readonly activeDistrictId: string,
    private readonly activeDeckY: number,
  ) {}

  private findInspectableById(id: string): Inspectable | null {
    for (const loc of WORLD_BUNDLE.locations) {
      const found = loc.inspectables.find((i) => i.id === id);
      if (found) return found;
    }
    return null;
  }

  private isPropOnActiveTerrace(districtId: string, deckY: number): boolean {
    return districtId === this.activeDistrictId && Math.abs(deckY - this.activeDeckY) < 2;
  }

  public update(state: GameState, blocked: boolean): string | null {
    for (const agent of this.npcManager.agents.values()) {
      agent.rig.setHighlighted(false);
    }

    if (blocked) {
      this.focusedNpc = null;
      this.focusedPropId = null;
      this.focusedChalkId = null;
      this.focusedGateTarget = null;
      this.focusedGateMinutes = undefined;
      gameStore.setNearbyFocus(null);
      return null;
    }

    const pPos = this.player.position;
    let bestScore = Infinity;
    let bestFocus: NearbyFocus | null = null;
    this.focusedNpc = null;
    this.focusedPropId = null;
    this.focusedChalkId = null;
    this.focusedGateTarget = null;
    this.focusedGateMinutes = undefined;

    // 1. Named NPCs within talk or eavesdrop range
    for (const agent of this.npcManager.agents.values()) {
      if (!agent.isNamed || !agent.npc) continue;
      const dist = pPos.distanceTo(agent.position);
      if (dist <= EAVESDROP_RADIUS && dist < bestScore) {
        bestScore = dist;
        this.focusedNpc = agent;
        this.focusedPropId = null;
        this.focusedGateTarget = null;
        this.focusedGateMinutes = undefined;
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

    // 2. Inspectable props on active terrace
    for (const [id, entry] of this.cityScene.propMeshes.entries()) {
      if (!this.isPropOnActiveTerrace(entry.districtId, entry.deckY)) continue;
      const dist = pPos.distanceTo(entry.mesh.position);
      if (dist <= INTERACT_RADIUS && dist < bestScore) {
        const item = this.findInspectableById(id);
        if (!item) continue;
        const allowed = evaluateCondition(item.condition, state);
        const alreadyDone = !item.repeatable && state.run.inspectedToday.includes(id);

        bestScore = dist;
        this.focusedNpc = null;
        this.focusedPropId = id;
        this.focusedGateTarget = null;
        this.focusedGateMinutes = undefined;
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

    // 3. District gate / cable car portals on active terrace
    for (const gate of this.cityScene.gateMeshes) {
      if (!this.isPropOnActiveTerrace(gate.districtId, gate.deckY)) continue;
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
        this.focusedChalkId = null;
        this.focusedGateTarget = gate.targetLocationId;
        this.focusedGateMinutes = gate.travelMinutes;
        bestFocus = {
          kind: 'gate',
          id: gate.targetLocationId,
          label: gate.label,
          sublabel: allowed
            ? gate.travelMinutes
              ? `Übergang betreten (${gate.travelMinutes} Min.)`
              : 'Bezirksübergang betreten'
            : 'Zugang derzeit versperrt',
          canInteract: allowed,
          lockedReason: allowed ? undefined : 'Dir fehlt ein Zugangshinweis.',
        };
      }
    }

    // 4. Chalk clock marks of the Frühere (QG03)
    if (state.settings.showChalkMarks) {
      for (const mark of CHALK_CLOCK_MARKS) {
        if (!this.isPropOnActiveTerrace(mark.districtId, mark.deckY)) continue;
        const dist = Math.hypot(pPos.x - mark.pos[0], pPos.z - mark.pos[1]);
        if (dist <= INTERACT_RADIUS && dist < bestScore) {
          const collected = state.meta.foundChalkMarks.includes(mark.id);
          bestScore = dist;
          this.focusedNpc = null;
          this.focusedPropId = null;
          this.focusedChalkId = mark.id;
          this.focusedGateTarget = null;
          this.focusedGateMinutes = undefined;
          bestFocus = {
            kind: 'chalk',
            id: mark.id,
            label: mark.label,
            sublabel: collected ? mark.note : 'Kreidezeichen der Früheren lesen',
            canInteract: true,
          };
        }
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

    if (this.focusedChalkId) {
      gameStore.recordFoundChalkMark(this.focusedChalkId);
      return;
    }

    if (this.focusedGateTarget) {
      gameStore.travelToLocation(this.focusedGateTarget, this.focusedGateMinutes);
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

    const targets: THREE.Object3D[] = [];
    for (const agent of this.npcManager.agents.values()) {
      if (agent.isNamed) targets.push(agent.rig.root);
    }
    for (const entry of this.cityScene.propMeshes.values()) {
      if (this.isPropOnActiveTerrace(entry.districtId, entry.deckY)) {
        targets.push(entry.mesh);
      }
    }
    for (const gate of this.cityScene.gateMeshes) {
      if (this.isPropOnActiveTerrace(gate.districtId, gate.deckY)) {
        targets.push(gate.mesh);
      }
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
          const propEntry = this.cityScene.propMeshes.get(propId);
          if (propEntry && this.isPropOnActiveTerrace(propEntry.districtId, propEntry.deckY)) {
            if (this.player.position.distanceTo(propEntry.mesh.position) <= INTERACT_RADIUS) {
              gameStore.inspectObject(propId);
            } else {
              this.player.setWalkTarget(propEntry.mesh.position, () =>
                gameStore.inspectObject(propId),
              );
            }
          }
          return;
        }
        const gateTarget = cur.userData.gateTarget as string | undefined;
        if (gateTarget) {
          const gate = this.cityScene.gateMeshes.find(
            (g) =>
              g.targetLocationId === gateTarget &&
              this.isPropOnActiveTerrace(g.districtId, g.deckY),
          );
          if (gate) {
            if (this.player.position.distanceTo(gate.pos) <= INTERACT_RADIUS) {
              gameStore.travelToLocation(gateTarget, gate.travelMinutes);
            } else {
              this.player.setWalkTarget(gate.pos, () =>
                gameStore.travelToLocation(gateTarget, gate.travelMinutes),
              );
            }
          }
          return;
        }
        cur = cur.parent;
      }
    }

    // Click-to-walk on the active terrace floor at player's elevation
    const floorHits = this.raycaster.intersectObjects(this.cityScene.group.children, true);
    for (const hit of floorHits) {
      if (
        hit.object.userData.isWalkableFloor &&
        Math.abs(hit.point.y - this.player.position.y) < 1.5
      ) {
        this.player.setWalkTarget(hit.point);
        return;
      }
    }
  }
}
