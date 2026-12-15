import * as THREE from 'three';
import {
  createDioramaBuilding,
  createGearGeometry,
  createInspectablePropMesh,
  createStreetLantern,
  createWoodenBench,
} from '../procgen/architecture';
import type { ProceduralTexturePack } from '../procgen/textures';
import { DISTRICT_LAYOUTS, type DistrictDioramaLayout } from './worldLayout';

export interface BuiltDistrictScene {
  group: THREE.Group;
  propMeshes: Map<string, THREE.Group>;
  gateMeshes: Array<{
    targetLocationId: string;
    label: string;
    mesh: THREE.Group;
    pos: THREE.Vector3;
  }>;
  animatedGears: THREE.Mesh[];
  mistPlanes: THREE.Mesh[];
  dispose: () => void;
}

export function buildDistrictScene(
  layout: DistrictDioramaLayout,
  textures: ProceduralTexturePack,
): BuiltDistrictScene {
  const group = new THREE.Group();
  const propMeshes = new Map<string, THREE.Group>();
  const gateMeshes: BuiltDistrictScene['gateMeshes'] = [];
  const animatedGears: THREE.Mesh[] = [];
  const mistPlanes: THREE.Mesh[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // 1. Floating Diorama Platform Base (cobblestone top + tapered rock/brass underside)
  const size = layout.halfSize * 2;
  const floorGeo = track(new THREE.BoxGeometry(size, 1.2, size));
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(layout.floorColor),
      map: textures.cobblestone,
      roughness: 0.82,
      metalness: 0.12,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  floor.userData.isWalkableFloor = true;
  group.add(floor);

  // Tapered underside keel
  const keelGeo = track(new THREE.ConeGeometry(layout.halfSize * 1.18, 13, 6));
  keelGeo.rotateX(Math.PI);
  const keelMat = track(
    new THREE.MeshToonMaterial({
      color: 0x181b22,
      gradientMap: textures.toonGradient,
    }),
  );
  const keel = new THREE.Mesh(keelGeo, keelMat);
  keel.position.y = -7.6;
  group.add(keel);

  // Brass edge curb around the platform
  const trimMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(layout.accentColor),
      metalness: 0.78,
      roughness: 0.28,
    }),
  );
  const h = layout.halfSize;
  const curbSpecs: Array<[number, number, number, number]> = [
    [0, -h, size + 0.5, 0.35],
    [0, h, size + 0.5, 0.35],
    [-h, 0, 0.35, size + 0.5],
    [h, 0, 0.35, size + 0.5],
  ];
  for (const [cx, cz, cw, cd] of curbSpecs) {
    const curb = new THREE.Mesh(track(new THREE.BoxGeometry(cw, 0.65, cd)), trimMat);
    curb.position.set(cx, 0.2, cz);
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  }

  // 2. Decorative Turning Clockwork Gears embedded at platform rim
  for (const [gx, gz, r] of [
    [-h - 1.6, -8, 3.2],
    [h + 1.6, 6, 3.6],
    [-12, h + 1.4, 2.8],
  ] as const) {
    const gear = new THREE.Mesh(track(createGearGeometry(r, r * 0.35, 12, 0.45)), trimMat);
    gear.rotation.x = Math.PI / 2;
    gear.position.set(gx, -0.35, gz);
    animatedGears.push(gear);
    group.add(gear);
  }

  // 3. Buildings
  for (const b of layout.buildings) {
    const bGroup = createDioramaBuilding({
      width: b.width,
      height: b.height,
      depth: b.depth,
      wallColor: b.wallColor,
      roofColor: b.roofColor,
      accentColor: layout.accentColor,
      style: b.style,
      textures,
    });
    bGroup.position.set(b.x, 0, b.z);
    group.add(bGroup);
  }

  // 4. Benches & Street Lanterns
  for (const bench of layout.benches) {
    const bMesh = createWoodenBench(textures);
    bMesh.position.set(bench.pos[0], 0, bench.pos[1]);
    bMesh.rotation.y = bench.yaw;
    group.add(bMesh);
  }

  for (const [lx, lz] of layout.lanterns) {
    const lantern = createStreetLantern(layout.accentColor, textures);
    lantern.position.set(lx, 0, lz);
    group.add(lantern);
  }

  // 5. Interactive Inspectable Props
  for (const spot of layout.inspectableSpots) {
    const prop = createInspectablePropMesh(spot.inspectableId, textures);
    prop.position.set(spot.pos[0], 0, spot.pos[1]);
    prop.userData.inspectableId = spot.inspectableId;
    propMeshes.set(spot.inspectableId, prop);
    group.add(prop);
  }

  // 6. District Gate Portals (walkable arches to adjacent districts)
  for (const gate of layout.gates) {
    const arch = new THREE.Group();
    arch.position.set(gate.pos[0], 0, gate.pos[1]);
    arch.rotation.y = gate.yaw;

    const pillarGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 3.4, 8));
    const pL = new THREE.Mesh(pillarGeo, trimMat);
    pL.position.set(-1.3, 1.7, 0);
    const pR = new THREE.Mesh(pillarGeo, trimMat);
    pR.position.set(1.3, 1.7, 0);
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.45, 0.6)), trimMat);
    lintel.position.set(0, 3.45, 0);

    const portalGlow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.1, 3.0)),
      track(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(layout.accentColor),
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
        }),
      ),
    );
    portalGlow.position.set(0, 1.6, 0);

    arch.add(pL, pR, lintel, portalGlow);
    arch.userData.gateTarget = gate.targetLocationId;
    group.add(arch);
    gateMeshes.push({
      targetLocationId: gate.targetLocationId,
      label: gate.label,
      mesh: arch,
      pos: new THREE.Vector3(gate.pos[0], 0, gate.pos[1]),
    });
  }

  // 7. Distant Silhouettes of the other 4 districts across the fog ocean
  const otherDistricts = Object.values(DISTRICT_LAYOUTS).filter(
    (d) => d.districtId !== layout.districtId,
  );
  otherDistricts.forEach((other, idx) => {
    const angle = (idx / otherDistricts.length) * Math.PI * 1.4 - Math.PI * 0.7;
    const dist = 68 + (idx % 2) * 14;
    const island = new THREE.Group();
    island.position.set(Math.sin(angle) * dist, -4 + idx * 2.5, -Math.cos(angle) * dist - 18);

    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(12, 4, 10, 6)), keelMat);
    island.add(base);

    const spire = new THREE.Mesh(
      track(new THREE.BoxGeometry(5, 8, 5)),
      track(
        new THREE.MeshToonMaterial({
          color: new THREE.Color(other.accentColor).multiplyScalar(0.35),
          gradientMap: textures.toonGradient,
        }),
      ),
    );
    spire.position.y = 8;
    island.add(spire);
    group.add(island);
  });

  // 8. Drifting Mist Planes below the island
  for (let i = 0; i < 3; i++) {
    const mist = new THREE.Mesh(
      track(new THREE.PlaneGeometry(220, 220)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0x262832,
          transparent: true,
          opacity: 0.22 - i * 0.04,
          depthWrite: false,
        }),
      ),
    );
    mist.rotation.x = -Math.PI / 2;
    mist.position.y = -4.5 - i * 3.5;
    mistPlanes.push(mist);
    group.add(mist);
  }

  return {
    group,
    propMeshes,
    gateMeshes,
    animatedGears,
    mistPlanes,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
