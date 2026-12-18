import * as THREE from 'three';
import type { NpcAgentManager } from '../../actors/npcAgent';
import type { DerivedQuestState } from '../../core/quests';
import type { ActiveWalkCue } from '../../core/store';
import type { GameState } from '../../core/types';
import { CHALK_CLOCK_MARKS } from '../../data/chalkMarks';
import type { DistrictDioramaLayout } from '../worldLayout';

/**
 * Isolated Three.js layer for in-world diegetic markers (Q-M3):
 * 1. Subtle brass ground rings under NPCs holding an actionable quest (Mode B/C).
 * 2. 12 Frühere chalk clock marks distributed across Meridian's districts (QG03).
 * 3. Tick small brass bird flying ahead when Level-3 Hint or Auto-Walk is active.
 */
export class WorldMarkersSystem {
  public readonly group = new THREE.Group();

  private readonly npcRimMeshes = new Map<string, THREE.Mesh>();
  private readonly chalkMeshes = new Map<
    string,
    { group: THREE.Group; ring: THREE.Mesh; districtId: string; deckY: number }
  >();
  private readonly tickBird: THREE.Group;
  private readonly tickLeftWing: THREE.Mesh;
  private readonly tickRightWing: THREE.Mesh;
  private readonly ringGeo = new THREE.RingGeometry(0.46, 0.58, 24);
  private readonly chalkGeo = new THREE.RingGeometry(0.32, 0.44, 20);
  private readonly birdMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad4e,
    metalness: 0.72,
    roughness: 0.28,
    emissive: 0x3b2a0a,
    emissiveIntensity: 0.45,
  });

  constructor() {
    this.ringGeo.rotateX(-Math.PI / 2);
    this.chalkGeo.rotateX(-Math.PI / 2);

    // Build 12 chalk clock marks
    for (const mark of CHALK_CLOCK_MARKS) {
      const mGroup = new THREE.Group();
      mGroup.position.set(mark.pos[0], mark.deckY + 0.04, mark.pos[1]);

      const mat = new THREE.MeshBasicMaterial({
        color: 0xe8e0cf,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(this.chalkGeo, mat);
      mGroup.add(ring);

      // Clock-hand tick inside chalk circle
      const handAngle = ((mark.hour % 12) / 12) * Math.PI * 2;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.24), mat);
      hand.position.set(Math.sin(handAngle) * 0.12, 0.01, -Math.cos(handAngle) * 0.12);
      hand.rotation.y = -handAngle;
      mGroup.add(hand);

      this.group.add(mGroup);
      this.chalkMeshes.set(mark.id, {
        group: mGroup,
        ring,
        districtId: mark.districtId,
        deckY: mark.deckY,
      });
    }

    // Build Tick the small brass bird for Level 3 / Auto-Walk fly-ahead cue
    this.tickBird = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), this.birdMat);
    body.scale.set(0.85, 0.85, 1.35);
    this.tickBird.add(body);

    const wingGeo = new THREE.BoxGeometry(0.32, 0.03, 0.16);
    this.tickLeftWing = new THREE.Mesh(wingGeo, this.birdMat);
    this.tickLeftWing.position.set(-0.18, 0.04, 0);
    this.tickRightWing = new THREE.Mesh(wingGeo, this.birdMat);
    this.tickRightWing.position.set(0.18, 0.04, 0);
    this.tickBird.add(this.tickLeftWing, this.tickRightWing);
    this.tickBird.visible = false;
    this.group.add(this.tickBird);
  }

  public update(
    elapsedSec: number,
    state: GameState,
    derivedQuests: DerivedQuestState[],
    npcManager: NpcAgentManager,
    layout: DistrictDioramaLayout,
    activeDeckY: number,
    playerPos: THREE.Vector3,
    walkCue: ActiveWalkCue | null,
  ): void {
    const showMarkers = state.meta.guidanceMode !== 'explorer' && state.settings.showWorldMarkers;
    const showChalk = state.settings.showChalkMarks;

    // 1. Subtle quest-relevant NPC rim rings
    const activeQuestNpcIds = new Set<string>();
    if (showMarkers) {
      for (const dq of derivedQuests) {
        if ((dq.status === 'open' || dq.status === 'faded') && dq.canDoToday) {
          if (dq.quest.npcId) activeQuestNpcIds.add(dq.quest.npcId);
          if (dq.nextObjective?.npcId) activeQuestNpcIds.add(dq.nextObjective.npcId);
        }
      }
    }

    for (const [npcId, agent] of npcManager.agents.entries()) {
      if (!agent.isNamed) continue;
      let ring = this.npcRimMeshes.get(npcId);
      if (!ring) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xd4a84f,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
        });
        ring = new THREE.Mesh(this.ringGeo, mat);
        this.group.add(ring);
        this.npcRimMeshes.set(npcId, ring);
      }

      const visible = showMarkers && activeQuestNpcIds.has(npcId) && agent.rig.root.visible;
      ring.visible = visible;
      if (visible) {
        ring.position.set(agent.position.x, activeDeckY + 0.05, agent.position.z);
        const pulse = state.settings.reduceMotion ? 1 : 0.95 + Math.sin(elapsedSec * 3.2) * 0.08;
        ring.scale.setScalar(pulse);
      }
    }

    for (const [npcId, ring] of this.npcRimMeshes.entries()) {
      if (!npcManager.agents.has(npcId)) {
        ring.visible = false;
      }
    }

    // 2. Chalk clock marks on current terrace
    for (const [markId, entry] of this.chalkMeshes.entries()) {
      const onTerrace =
        entry.districtId === state.run.currentDistrictId &&
        Math.abs(entry.deckY - activeDeckY) < 2;
      entry.group.visible = showChalk && onTerrace;
      if (entry.group.visible) {
        const found = state.meta.foundChalkMarks.includes(markId);
        const mat = entry.ring.material as THREE.MeshBasicMaterial;
        mat.color.setHex(found ? 0x7ec4a6 : 0xeae2d0);
        mat.opacity = found ? 0.55 : 0.85;
      }
    }

    // 3. Tick small brass bird flying ahead toward Hint Level 3 or pendingWalkTarget
    const targetLocId = state.run.pendingWalkTarget?.locationId ?? walkCue?.locationId;
    if (showMarkers && targetLocId) {
      const targetZone = layout.zones.find((z) => z.locationId === targetLocId);
      const targetGate = !targetZone
        ? layout.gates.find((g) => g.targetLocationId === targetLocId) ?? layout.gates[0]
        : null;
      const destX = targetZone ? targetZone.center[0] : (targetGate?.pos[0] ?? playerPos.x);
      const destZ = targetZone ? targetZone.center[1] : (targetGate?.pos[1] ?? playerPos.z);

      const dx = destX - playerPos.x;
      const dz = destZ - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.2) {
        const leadDist = Math.min(4.8, dist - 0.8);
        const dirX = dx / dist;
        const dirZ = dz / dist;
        const bobY = state.settings.reduceMotion ? 0 : Math.sin(elapsedSec * 5.2) * 0.14;
        this.tickBird.visible = true;
        this.tickBird.position.set(
          playerPos.x + dirX * leadDist,
          activeDeckY + 2.35 + bobY,
          playerPos.z + dirZ * leadDist,
        );
        this.tickBird.rotation.y = Math.atan2(dirX, dirZ);
        const flap = state.settings.reduceMotion ? 0.2 : Math.sin(elapsedSec * 16) * 0.55;
        this.tickLeftWing.rotation.z = flap;
        this.tickRightWing.rotation.z = -flap;
      } else {
        this.tickBird.visible = false;
      }
    } else {
      this.tickBird.visible = false;
    }
  }

  public dispose(): void {
    this.ringGeo.dispose();
    this.chalkGeo.dispose();
    this.birdMat.dispose();
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}
