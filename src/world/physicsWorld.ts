import RAPIER from '@dimforge/rapier3d-compat';
import {
  getActiveDeckY,
  getDistrictDressing,
  getSpawnPositionForLocation,
  type DistrictDioramaLayout,
} from './worldLayout';

let rapierReadyPromise: Promise<void> | null = null;

export function ensureRapierInit(): Promise<void> {
  if (!rapierReadyPromise) {
    rapierReadyPromise = RAPIER.init();
  }
  return rapierReadyPromise;
}

export class PhysicsWorld {
  public readonly world: RAPIER.World;
  public readonly controller: RAPIER.KinematicCharacterController;
  public readonly playerBody: RAPIER.RigidBody;
  public readonly playerCollider: RAPIER.Collider;
  public readonly deckY: number;

  private constructor(layout: DistrictDioramaLayout, activeLocationId?: string) {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.deckY = getActiveDeckY(layout, activeLocationId);

    // Flat floor slab collider at active deckY spanning the full city & piers
    const groundDesc = RAPIER.ColliderDesc.cuboid(260, 0.5, 260).setTranslation(
      0,
      this.deckY - 0.5,
      0,
    );
    this.world.createCollider(groundDesc);

    const wallH = 3.0;
    const thickness = 0.8;

    const addWallSegment = (x0: number, z0: number, x1: number, z1: number) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) return;
      const midX = (x0 + x1) / 2;
      const midZ = (z0 + z1) / 2;
      const theta = Math.atan2(-dz, dx);
      const half = theta / 2;
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(len / 2 + 0.15, wallH, thickness / 2)
          .setTranslation(midX, this.deckY + wallH, midZ)
          .setRotation({ w: Math.cos(half), x: 0, y: Math.sin(half), z: 0 }),
      );
    };

    const addCircleWalls = (radius: number, segments: number) => {
      for (let i = 0; i < segments; i++) {
        const a0 = (i / segments) * Math.PI * 2;
        const a1 = ((i + 1) / segments) * Math.PI * 2;
        addWallSegment(
          Math.cos(a0) * radius,
          Math.sin(a0) * radius,
          Math.cos(a1) * radius,
          Math.sin(a1) * radius,
        );
      }
    };

    if (layout.sector === 'CENTER') {
      if (this.deckY >= 60) {
        // Herzkammer balcony ring: r = 12..38
        addCircleWalls(11.6, 20);
        addCircleWalls(38.2, 28);
      } else {
        // Zeitratssaal plinth ring around shaft: r = 30..45
        addCircleWalls(30.4, 24);
        addCircleWalls(44.4, 28);
      }
    } else {
      const startRad = ((layout.startAngleDeg ?? 0) * Math.PI) / 180;
      const endRad = ((layout.endAngleDeg ?? 90) * Math.PI) / 180;

      // Inner arc wall around central Pendelturm plinth (r = 45.4)
      const innerSteps = 12;
      for (let i = 0; i < innerSteps; i++) {
        const a0 = startRad + (i / innerSteps) * (endRad - startRad);
        const a1 = startRad + ((i + 1) / innerSteps) * (endRad - startRad);
        addWallSegment(
          Math.cos(a0) * (layout.innerRadius + 0.5),
          Math.sin(a0) * (layout.innerRadius + 0.5),
          Math.cos(a1) * (layout.innerRadius + 0.5),
          Math.sin(a1) * (layout.innerRadius + 0.5),
        );
      }

      // Outer curved balustrade guardrail (skip openings onto piers)
      const outerSteps = 20;
      for (let i = 0; i < outerSteps; i++) {
        const a0 = startRad + (i / outerSteps) * (endRad - startRad);
        const a1 = startRad + ((i + 1) / outerSteps) * (endRad - startRad);
        const x0 = Math.cos(a0) * (layout.outerRadius - 0.8);
        const z0 = Math.sin(a0) * (layout.outerRadius - 0.8);
        const x1 = Math.cos(a1) * (layout.outerRadius - 0.8);
        const z1 = Math.sin(a1) * (layout.outerRadius - 0.8);
        const mx = (x0 + x1) / 2;
        const mz = (z0 + z1) / 2;

        const pierOpening = layout.piers.some(
          (p) =>
            Math.abs(mz - p.z) < p.depth / 2 + 1.2 &&
            mx >= p.x - p.width / 2 - 6 &&
            mx <= p.x + p.width / 2 + 6,
        );
        if (!pierOpening) {
          addWallSegment(x0, z0, x1, z1);
        }
      }

      // Radial cliff boundary walls inset slightly from X=0 and Z=0
      const inset = 1.2;
      if (layout.sector === 'SW') {
        addWallSegment(-inset, layout.innerRadius, -inset, layout.outerRadius);
        addWallSegment(-layout.innerRadius, inset, -layout.outerRadius, inset);
      } else if (layout.sector === 'NW') {
        addWallSegment(-inset, -layout.innerRadius, -inset, -layout.outerRadius);
        addWallSegment(-layout.innerRadius, -inset, -layout.outerRadius, -inset);
      } else if (layout.sector === 'NO') {
        addWallSegment(inset, -layout.innerRadius, inset, -layout.outerRadius);
        addWallSegment(layout.innerRadius, -inset, layout.outerRadius, -inset);
      } else if (layout.sector === 'SO') {
        addWallSegment(inset, layout.innerRadius, inset, layout.outerRadius);
        addWallSegment(layout.innerRadius, inset, layout.outerRadius, inset);
      }

      // Guardrails along walkable piers (Oststeg Kai 3 & Laternensteg)
      for (const pier of layout.piers) {
        const halfW = pier.width / 2;
        const halfD = pier.depth / 2;
        addWallSegment(pier.x - halfW, pier.z - halfD, pier.x + halfW, pier.z - halfD);
        addWallSegment(pier.x - halfW, pier.z + halfD, pier.x + halfW, pier.z + halfD);
        addWallSegment(pier.x + halfW, pier.z - halfD, pier.x + halfW, pier.z + halfD);
      }
    }

    // Building static colliders (+ optional annex)
    for (const b of layout.buildings) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(
          b.width / 2 + 0.25,
          b.height / 2 + 0.5,
          b.depth / 2 + 0.25,
        ).setTranslation(b.x, this.deckY + b.height / 2, b.z),
      );
      if (b.annex) {
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(
            b.annex.width / 2 + 0.25,
            b.annex.height / 2 + 0.5,
            b.annex.depth / 2 + 0.25,
          ).setTranslation(b.x + b.annex.dx, this.deckY + b.annex.height / 2, b.z + b.annex.dz),
        );
      }
    }

    // Plaza fountains
    for (const plaza of layout.plazas) {
      if (plaza.fountain) {
        this.world.createCollider(
          RAPIER.ColliderDesc.cylinder(
            plaza.fountain.height / 2,
            plaza.fountain.radius + 0.25,
          ).setTranslation(plaza.x, this.deckY + plaza.fountain.height / 2, plaza.z),
        );
      }
    }

    // Bench colliders
    for (const bench of layout.benches) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(0.95, 0.6, 0.35).setTranslation(
          bench.pos[0],
          (bench.deckY ?? this.deckY) + 0.6,
          bench.pos[1],
        ),
      );
    }

    // Secondary neighborhood buildings & street prop colliders
    const dressing = getDistrictDressing(layout);
    for (const sb of dressing.secondaryBuildings) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(
          sb.width / 2 + 0.25,
          sb.height / 2 + 0.5,
          sb.depth / 2 + 0.25,
        ).setTranslation(sb.x, this.deckY + sb.height / 2, sb.z),
      );
    }
    for (const prop of dressing.props) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cylinder(1.4, prop.radius).setTranslation(
          prop.x,
          this.deckY + 1.4,
          prop.z,
        ),
      );
    }

    // Kinematic player body + capsule collider
    const spawn = getSpawnPositionForLocation(layout, activeLocationId);
    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
      spawn.x,
      this.deckY + 0.9,
      spawn.z,
    );
    this.playerBody = this.world.createRigidBody(bodyDesc);

    const colliderDesc = RAPIER.ColliderDesc.capsule(0.45, 0.32);
    this.playerCollider = this.world.createCollider(colliderDesc, this.playerBody);

    this.controller = this.world.createCharacterController(0.05);
    this.controller.enableAutostep(0.35, 0.2, true);
    this.controller.setMaxSlopeClimbAngle((45 * Math.PI) / 180);
  }

  public static async create(
    layout: DistrictDioramaLayout,
    activeLocationId?: string,
  ): Promise<PhysicsWorld> {
    await ensureRapierInit();
    return new PhysicsWorld(layout, activeLocationId);
  }

  public movePlayer(dx: number, dy: number, dz: number): { x: number; y: number; z: number } {
    this.controller.computeColliderMovement(this.playerCollider, { x: dx, y: dy, z: dz });
    const corrected = this.controller.computedMovement();
    const current = this.playerBody.translation();
    const nx = current.x + corrected.x;
    const ny = Math.max(this.deckY + 0.82, current.y + corrected.y);
    const nz = current.z + corrected.z;
    this.playerBody.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    this.world.step();
    return { x: nx, y: ny, z: nz };
  }

  public teleportPlayer(x: number, z: number): void {
    this.playerBody.setTranslation({ x, y: this.deckY + 0.9, z }, true);
  }

  public dispose(): void {
    this.controller.free();
    this.world.free();
  }
}
