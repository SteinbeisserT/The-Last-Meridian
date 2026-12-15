import RAPIER from '@dimforge/rapier3d-compat';
import type { DistrictDioramaLayout } from './worldLayout';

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

  private constructor(layout: DistrictDioramaLayout) {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

    // Ground slab collider
    const groundDesc = RAPIER.ColliderDesc.cuboid(
      layout.halfSize,
      0.5,
      layout.halfSize,
    ).setTranslation(0, -0.5, 0);
    this.world.createCollider(groundDesc);

    // Perimeter invisible railings so player never falls off the diorama edge
    const h = layout.halfSize;
    const wallH = 2.5;
    const thickness = 0.6;
    const wallSpecs: Array<[number, number, number, number]> = [
      [0, -h - thickness / 2, h + 1, thickness / 2],
      [0, h + thickness / 2, h + 1, thickness / 2],
      [-h - thickness / 2, 0, thickness / 2, h + 1],
      [h + thickness / 2, 0, thickness / 2, h + 1],
    ];
    for (const [wx, wz, hx, hz] of wallSpecs) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx, wallH, hz).setTranslation(wx, wallH, wz),
      );
    }

    // Building static colliders
    for (const b of layout.buildings) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(
          b.width / 2 + 0.2,
          b.height / 2 + 0.5,
          b.depth / 2 + 0.2,
        ).setTranslation(b.x, b.height / 2, b.z),
      );
    }

    // Bench colliders
    for (const bench of layout.benches) {
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(0.95, 0.6, 0.35).setTranslation(bench.pos[0], 0.6, bench.pos[1]),
      );
    }

    // Kinematic player body + capsule collider
    const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
      layout.spawnPos[0],
      0.9,
      layout.spawnPos[1],
    );
    this.playerBody = this.world.createRigidBody(bodyDesc);

    const colliderDesc = RAPIER.ColliderDesc.capsule(0.45, 0.32);
    this.playerCollider = this.world.createCollider(colliderDesc, this.playerBody);

    this.controller = this.world.createCharacterController(0.05);
    this.controller.enableAutostep(0.35, 0.2, true);
    this.controller.setMaxSlopeClimbAngle((45 * Math.PI) / 180);
  }

  public static async create(layout: DistrictDioramaLayout): Promise<PhysicsWorld> {
    await ensureRapierInit();
    return new PhysicsWorld(layout);
  }

  public movePlayer(dx: number, dy: number, dz: number): { x: number; y: number; z: number } {
    this.controller.computeColliderMovement(this.playerCollider, { x: dx, y: dy, z: dz });
    const corrected = this.controller.computedMovement();
    const current = this.playerBody.translation();
    const nx = current.x + corrected.x;
    const ny = Math.max(0.82, current.y + corrected.y);
    const nz = current.z + corrected.z;
    this.playerBody.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    this.world.step();
    return { x: nx, y: ny, z: nz };
  }

  public teleportPlayer(x: number, z: number): void {
    this.playerBody.setTranslation({ x, y: 0.9, z }, true);
  }

  public dispose(): void {
    this.controller.free();
    this.world.free();
  }
}
