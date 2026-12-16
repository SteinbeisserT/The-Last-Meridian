import * as THREE from 'three';
import type { WorldLayoutConfig } from '../core/schemas';
import {
  createCableCarSystem,
  createClockFountain,
  createCutterShip,
  createDioramaBuilding,
  createGearGeometry,
  createInspectablePropMesh,
  createKeelAndBuoyancy,
  createPendelturm,
  createStreetLantern,
  createWoodenBench,
  type CableCarRig,
  type KeelAndBuoyancyRig,
  type PendelturmRig,
} from '../procgen/architecture';
import {
  createCargoCluster,
  createCelestialMonument,
  createHarborCrane,
  createMarketStall,
  createOrnamentalTree,
  createPromenadeStrip,
  createSteamMachineryCluster,
} from '../procgen/props';
import type { ProceduralTexturePack } from '../procgen/textures';
import { getDistrictDressing } from './worldLayout';

export interface PropMeshEntry {
  inspectableId: string;
  districtId: string;
  deckY: number;
  mesh: THREE.Group;
}

export interface GateMeshEntry {
  districtId: string;
  deckY: number;
  targetLocationId: string;
  label: string;
  travelMinutes?: number;
  mesh: THREE.Group;
  pos: THREE.Vector3;
}

export interface BuiltCityScene {
  group: THREE.Group;
  propMeshes: Map<string, PropMeshEntry>;
  gateMeshes: GateMeshEntry[];
  pendelturm: PendelturmRig;
  keel: KeelAndBuoyancyRig;
  cableCars: CableCarRig;
  cutter: THREE.Group;
  animatedGears: THREE.Mesh[];
  mistPlanes: THREE.Mesh[];
  update: (
    elapsedSec: number,
    dt: number,
    dread: number,
    skyColor: THREE.Color,
    isCatastrophe: boolean,
    reduceMotion: boolean,
  ) => void;
  dispose: () => void;
}

/**
 * Builds the entire circular 3D diorama of Meridian from layout.json (SPEC-WELT-3D),
 * enriched with neighborhood townhouses, promenade roads, stalls, trees, steam vents,
 * harbor cranes, armillary monuments, and drifting golden dust motes.
 */
export function buildCityWorldScene(
  worldLayout: WorldLayoutConfig,
  textures: ProceduralTexturePack,
): BuiltCityScene {
  const group = new THREE.Group();
  const propMeshes = new Map<string, PropMeshEntry>();
  const gateMeshes: GateMeshEntry[] = [];
  const animatedGears: THREE.Mesh[] = [];
  const craneJibs: THREE.Group[] = [];
  const celestialRings: THREE.Mesh[] = [];
  const mistPlanes: THREE.Mesh[] = [];
  const mistMaterials: THREE.MeshBasicMaterial[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // 1. Central Pendelturm (Origin 0,0,0, plinth r=45 Y=-25..+14, shaft r=30 up to +134)
  const pendelturm = createPendelturm(worldLayout.tower, textures);
  group.add(pendelturm.group);

  // Warm perimeter lanterns on Pendelturm Zeitratssaal (+14m) & Herzkammer (+65m) decks
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const plinthLantern = createStreetLantern('#D4A017', textures);
    plinthLantern.position.set(Math.cos(a) * 42.5, 14, Math.sin(a) * 42.5);
    group.add(plinthLantern);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const heartLantern = createStreetLantern('#f2c35e', textures);
    heartLantern.position.set(Math.cos(a) * 35.5, 65, Math.sin(a) * 35.5);
    group.add(heartLantern);
  }

  // 2. Keel Chains (12 chains, Chain #7 / Glied 7 at 37°, 6 Buoyancy Floats, Kielkammer)
  const keel = createKeelAndBuoyancy(
    worldLayout.keel,
    worldLayout.specialStructures.kielkammer,
    textures,
  );
  group.add(keel.group);

  // 3. Kutter "Weiße Witwe" moored off Tiefenkais East Pier
  const cutter = createCutterShip(worldLayout.specialStructures.cutter, textures);
  group.add(cutter);

  // 4. Perimeter Cable Car System
  const cableCars = createCableCarSystem(worldLayout.cableCars, textures);
  group.add(cableCars.group);

  // 5. Build all 5 Districts (4 radial 90° terrace slabs + center Uhrwerk props/gates)
  for (const district of worldLayout.districts) {
    const trimMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(district.accentColor),
        metalness: 0.78,
        roughness: 0.28,
      }),
    );

    if (
      district.sector !== 'CENTER' &&
      district.startAngleDeg !== undefined &&
      district.endAngleDeg !== undefined
    ) {
      const thickness = district.deckY - district.undersideY;
      const startRad = (district.startAngleDeg * Math.PI) / 180;
      const endRad = (district.endAngleDeg * Math.PI) / 180;
      const segments = 36;

      // Shape in (sx, sy) which after rotateX(-PI/2) maps to (x = sx, y = extrudeZ, z = -sy)
      const shape = new THREE.Shape();
      for (let i = 0; i <= segments; i++) {
        const phi = THREE.MathUtils.lerp(endRad, startRad, i / segments);
        const sx = Math.cos(phi) * district.outerRadius;
        const sy = -Math.sin(phi) * district.outerRadius;
        if (i === 0) shape.moveTo(sx, sy);
        else shape.lineTo(sx, sy);
      }
      for (let i = 0; i <= segments; i++) {
        const phi = THREE.MathUtils.lerp(startRad, endRad, i / segments);
        const sx = Math.cos(phi) * district.innerRadius;
        const sy = -Math.sin(phi) * district.innerRadius;
        shape.lineTo(sx, sy);
      }
      shape.closePath();

      const sectorGeo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: false,
          curveSegments: segments,
        }),
      );
      sectorGeo.rotateX(-Math.PI / 2);

      const topDeckMat = track(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(district.floorColor),
          map: textures.terraceCobble,
          roughness: 0.84,
          metalness: 0.14,
        }),
      );
      const cliffWallMat = track(
        new THREE.MeshToonMaterial({
          color: new THREE.Color(district.floorColor).multiplyScalar(0.55),
          gradientMap: textures.toonGradient,
          map: textures.paperGrain,
        }),
      );

      const sectorMesh = new THREE.Mesh(sectorGeo, [topDeckMat, cliffWallMat]);
      sectorMesh.position.y = district.undersideY;
      sectorMesh.receiveShadow = true;
      sectorMesh.castShadow = true;
      sectorMesh.userData.isWalkableFloor = true;
      sectorMesh.userData.districtId = district.districtId;
      sectorMesh.userData.deckY = district.deckY;
      group.add(sectorMesh);

      // Concentric inlaid brass watch-plate rings on the terrace deck
      const inlayMat = track(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(district.accentColor),
          metalness: 0.72,
          roughness: 0.35,
          transparent: true,
          opacity: 0.45,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      for (const ringR of [82, 126, 165]) {
        const arcGeo = track(
          new THREE.RingGeometry(ringR - 0.35, ringR + 0.35, 36, 1, -endRad, endRad - startRad),
        );
        arcGeo.rotateX(-Math.PI / 2);
        const arc = new THREE.Mesh(arcGeo, inlayMat);
        arc.position.y = district.deckY + 0.02;
        group.add(arc);
      }

      // Outer brass perimeter balustrade rail along the 90° cliff edge
      const railGeo = track(
        new THREE.TorusGeometry(district.outerRadius - 0.5, 0.38, 8, 36, endRad - startRad),
      );
      railGeo.rotateX(Math.PI / 2);
      const rail = new THREE.Mesh(railGeo, trimMat);
      rail.position.y = district.deckY + 0.55;
      rail.rotation.y = -startRad;
      group.add(rail);

      // Straight brass cliff curbs along the two radial axis cuts
      for (const ang of [startRad, endRad]) {
        const len = district.outerRadius - district.innerRadius;
        const midR = (district.outerRadius + district.innerRadius) / 2;
        const curb = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.7, 0.45)), trimMat);
        curb.position.set(Math.cos(ang) * midR, district.deckY + 0.35, Math.sin(ang) * midR);
        curb.rotation.y = -ang;
        curb.castShadow = true;
        group.add(curb);
      }

      // Decorative rim gear protruding from beneath the outer edge of each terrace
      const midAng = (startRad + endRad) / 2;
      const rimGear = new THREE.Mesh(track(createGearGeometry(8.5, 3.0, 12, 1.4)), trimMat);
      rimGear.rotation.x = Math.PI / 2;
      rimGear.position.set(
        Math.cos(midAng) * (district.outerRadius + 2.5),
        district.deckY - 2.2,
        Math.sin(midAng) * (district.outerRadius + 2.5),
      );
      animatedGears.push(rimGear);
      group.add(rimGear);
    }

    // Plazas & Clockwork Fountain (e.g. Z06 Marktplatz)
    for (const plaza of district.plazas) {
      const disc = new THREE.Mesh(
        track(new THREE.CylinderGeometry(plaza.radius, plaza.radius, 0.16, 36)),
        track(
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(district.floorColor).lerp(
              new THREE.Color(district.accentColor),
              0.14,
            ),
            map: textures.terraceCobble,
            roughness: 0.76,
            metalness: 0.22,
          }),
        ),
      );
      disc.position.set(plaza.x, district.deckY + 0.05, plaza.z);
      disc.receiveShadow = true;
      disc.userData.isWalkableFloor = true;
      disc.userData.districtId = district.districtId;
      disc.userData.deckY = district.deckY;
      group.add(disc);

      if (plaza.fountain) {
        const fountain = createClockFountain(
          plaza.fountain.radius,
          plaza.fountain.height,
          district.accentColor,
          textures,
        );
        fountain.group.position.set(plaza.x, district.deckY, plaza.z);
        animatedGears.push(fountain.crownGear);
        group.add(fountain.group);
      }
    }

    // Piers (Tiefenkais East Pier & Laternensteg)
    for (const pier of district.piers) {
      const pierMat = track(
        new THREE.MeshToonMaterial({
          color: 0x3b3026,
          gradientMap: textures.toonGradient,
          map: textures.paperGrain,
        }),
      );
      const deck = new THREE.Mesh(
        track(new THREE.BoxGeometry(pier.width, 0.65, pier.depth)),
        pierMat,
      );
      deck.position.set(pier.x, pier.y - 0.32, pier.z);
      deck.receiveShadow = true;
      deck.castShadow = true;
      deck.userData.isWalkableFloor = true;
      deck.userData.districtId = district.districtId;
      deck.userData.deckY = pier.y;
      group.add(deck);

      const beam = new THREE.Mesh(
        track(new THREE.BoxGeometry(pier.width + 0.3, 0.25, pier.depth + 0.3)),
        trimMat,
      );
      beam.position.set(pier.x, pier.y - 0.1, pier.z);
      group.add(beam);

      const pilingH = Math.abs(pier.y - worldLayout.undersideY) + 4;
      const pilingGeo = track(new THREE.CylinderGeometry(0.35, 0.42, pilingH, 8));
      const pilingSteps = Math.max(3, Math.floor(pier.width / 10));
      for (let i = 0; i <= pilingSteps; i++) {
        const px = pier.x - pier.width / 2 + 2 + (i / pilingSteps) * (pier.width - 4);
        for (const pzOffset of [-pier.depth * 0.42, pier.depth * 0.42]) {
          const piling = new THREE.Mesh(pilingGeo, pierMat);
          piling.position.set(px, pier.y - pilingH / 2 - 0.4, pier.z + pzOffset);
          group.add(piling);
        }
      }

      if (pier.lanternCount && pier.lanternCount > 0) {
        for (let i = 0; i < pier.lanternCount; i++) {
          const lx =
            pier.x -
            pier.width * 0.35 +
            (i / Math.max(1, pier.lanternCount - 1)) * (pier.width * 0.72);
          const lantern = createStreetLantern(district.accentColor, textures);
          lantern.position.set(lx, pier.y, pier.z + (i % 2 === 0 ? -1.45 : 1.45));
          group.add(lantern);
        }
      }
    }

    // Landmark Buildings from layout.json
    for (const b of district.buildings) {
      const bGroup = createDioramaBuilding({
        width: b.width,
        height: b.height,
        depth: b.depth,
        wallColor: b.wallColor,
        roofColor: b.roofColor,
        accentColor: district.accentColor,
        style: b.style,
        domeRadius: b.domeRadius,
        annex: b.annex,
        textures,
      });
      bGroup.position.set(b.x, district.deckY + (b.yOffset ?? 0), b.z);
      group.add(bGroup);
    }

    // Rich District Dressing (Roads, Secondary Townhouses, Perimeter Lanterns & Street Props)
    const dressing = getDistrictDressing(district);

    for (const rd of dressing.roads) {
      const strip = createPromenadeStrip(
        rd.ax,
        rd.az,
        rd.bx,
        rd.bz,
        district.deckY,
        rd.width,
        district.accentColor,
        textures,
      );
      group.add(strip);
    }

    for (const sb of dressing.secondaryBuildings) {
      const sbGroup = createDioramaBuilding({
        width: sb.width,
        height: sb.height,
        depth: sb.depth,
        wallColor: sb.wallColor,
        roofColor: sb.roofColor,
        accentColor: district.accentColor,
        style: sb.style,
        textures,
      });
      sbGroup.position.set(sb.x, district.deckY, sb.z);
      group.add(sbGroup);
    }

    for (const [lx, lz] of dressing.promenadeLanterns) {
      const lantern = createStreetLantern(district.accentColor, textures);
      lantern.position.set(lx, district.deckY, lz);
      group.add(lantern);
    }

    for (const prop of dressing.props) {
      let mesh: THREE.Group;
      if (prop.kind === 'stall') {
        mesh = createMarketStall(prop.color, textures);
      } else if (prop.kind === 'tree') {
        mesh = createOrnamentalTree(prop.color, false, textures);
      } else if (prop.kind === 'crystal') {
        mesh = createOrnamentalTree(prop.color, true, textures);
      } else if (prop.kind === 'steam') {
        const steam = createSteamMachineryCluster(prop.color, textures);
        animatedGears.push(steam.flywheel);
        mesh = steam.group;
      } else if (prop.kind === 'crane') {
        const crane = createHarborCrane(district.accentColor, textures);
        craneJibs.push(crane.jibPivot);
        mesh = crane.group;
      } else if (prop.kind === 'celestial') {
        const mon = createCelestialMonument(district.accentColor, textures);
        celestialRings.push(mon.innerRing);
        mesh = mon.group;
      } else {
        mesh = createCargoCluster(textures);
      }
      mesh.position.set(prop.x, district.deckY, prop.z);
      mesh.rotation.y = prop.yaw;
      group.add(mesh);
    }

    // Benches
    for (const bench of district.benches) {
      const bMesh = createWoodenBench(textures);
      bMesh.position.set(bench.pos[0], bench.deckY ?? district.deckY, bench.pos[1]);
      bMesh.rotation.y = bench.yaw;
      group.add(bMesh);
    }

    // Street Lanterns
    for (const [lx, lz] of district.lanterns) {
      const lantern = createStreetLantern(district.accentColor, textures);
      lantern.position.set(lx, district.deckY, lz);
      group.add(lantern);
    }

    // Inspectable Props
    for (const spot of district.inspectableSpots) {
      const spotDeckY = spot.deckY ?? district.deckY;
      const prop = createInspectablePropMesh(spot.inspectableId, textures);
      prop.position.set(spot.pos[0], spotDeckY, spot.pos[1]);
      prop.userData.inspectableId = spot.inspectableId;
      prop.userData.districtId = district.districtId;
      prop.userData.deckY = spotDeckY;
      propMeshes.set(spot.inspectableId, {
        inspectableId: spot.inspectableId,
        districtId: district.districtId,
        deckY: spotDeckY,
        mesh: prop,
      });
      group.add(prop);
    }

    // District Cable Car / Lift Gates
    for (const gate of district.gates) {
      const gateDeckY = gate.deckY ?? district.deckY;
      const arch = new THREE.Group();
      arch.position.set(gate.pos[0], gateDeckY, gate.pos[1]);
      arch.rotation.y = gate.yaw;

      const pillarGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 3.6, 8));
      const pL = new THREE.Mesh(pillarGeo, trimMat);
      pL.position.set(-1.35, 1.8, 0);
      const pR = new THREE.Mesh(pillarGeo, trimMat);
      pR.position.set(1.35, 1.8, 0);
      const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.48, 0.65)), trimMat);
      lintel.position.set(0, 3.65, 0);

      const portalGlow = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.2, 3.1)),
        track(
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(district.accentColor),
            transparent: true,
            opacity: 0.26,
            side: THREE.DoubleSide,
          }),
        ),
      );
      portalGlow.position.set(0, 1.7, 0);

      arch.add(pL, pR, lintel, portalGlow);
      arch.userData.gateTarget = gate.targetLocationId;
      arch.userData.gateDistrictId = district.districtId;
      arch.userData.gateDeckY = gateDeckY;
      group.add(arch);

      gateMeshes.push({
        districtId: district.districtId,
        deckY: gateDeckY,
        targetLocationId: gate.targetLocationId,
        label: gate.label,
        travelMinutes: gate.travelMinutes,
        mesh: arch,
        pos: new THREE.Vector3(gate.pos[0], gateDeckY, gate.pos[1]),
      });
    }
  }

  // 6. Glasviertel Special Structures: Spiegelbrücke (+8m elevated bridge) & Kandelaber-Allee
  const spiegel = worldLayout.specialStructures.spiegelbruecke;
  const glasDeckY =
    worldLayout.districts.find((d) => d.districtId === spiegel.districtId)?.deckY ?? 14;
  {
    const a = new THREE.Vector3(
      spiegel.from[0],
      glasDeckY + spiegel.heightAboveDeck,
      spiegel.from[1],
    );
    const b = new THREE.Vector3(spiegel.to[0], glasDeckY + spiegel.heightAboveDeck, spiegel.to[1]);
    const span = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const angleY = Math.atan2(b.x - a.x, b.z - a.z);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.copy(mid);
    bridgeGroup.rotation.y = angleY;

    const glassDeckMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x7fd4cf,
        emissive: 0x1b4543,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.68,
        roughness: 0.16,
        metalness: 0.3,
      }),
    );
    const bridgeBrassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd4a84f,
        metalness: 0.8,
        roughness: 0.28,
      }),
    );

    const deckMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(spiegel.width, 0.55, span)),
      glassDeckMat,
    );
    deckMesh.castShadow = true;

    const railGeo = track(new THREE.BoxGeometry(0.18, 1.0, span));
    const railL = new THREE.Mesh(railGeo, bridgeBrassMat);
    railL.position.set(-spiegel.width / 2 + 0.1, 0.75, 0);
    const railR = new THREE.Mesh(railGeo, bridgeBrassMat);
    railR.position.set(spiegel.width / 2 - 0.1, 0.75, 0);

    const pierH = spiegel.heightAboveDeck;
    const pierGeo = track(new THREE.CylinderGeometry(0.45, 0.65, pierH, 8));
    for (const pz of [-span * 0.34, 0, span * 0.34]) {
      const pier = new THREE.Mesh(pierGeo, bridgeBrassMat);
      pier.position.set(0, -pierH / 2, pz);
      pier.castShadow = true;
      bridgeGroup.add(pier);
    }

    bridgeGroup.add(deckMesh, railL, railR);
    group.add(bridgeGroup);
  }

  const allee = worldLayout.specialStructures.kandelaberAllee;
  {
    const aDeckY =
      worldLayout.districts.find((d) => d.districtId === allee.districtId)?.deckY ?? 14;
    for (let i = 0; i < allee.pairCount; i++) {
      const t = i / (allee.pairCount - 1);
      const ax = THREE.MathUtils.lerp(allee.start[0], allee.end[0], t);
      const az = THREE.MathUtils.lerp(allee.start[1], allee.end[1], t);
      for (const side of [-1, 1]) {
        const l = createStreetLantern('#3FA7A0', textures);
        l.position.set(ax + side * allee.halfWidth, aDeckY, az);
        group.add(l);
      }
    }
  }

  // 7. Weißmeer Mist Layers at Y=-18m (dense) and Y=-75m (thin) extending past city edge
  const mistSpecs = [
    { y: worldLayout.mistLayers.denseY, opacity: 0.42, radius: 680 },
    { y: worldLayout.mistLayers.thinY, opacity: 0.28, radius: 820 },
  ];
  for (const spec of mistSpecs) {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: 0x262d38,
        transparent: true,
        opacity: spec.opacity,
        depthWrite: false,
      }),
    );
    const plane = new THREE.Mesh(track(new THREE.CircleGeometry(spec.radius, 64)), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = spec.y;
    mistMaterials.push(mat);
    mistPlanes.push(plane);
    group.add(plane);
  }

  // 8. Atmospheric Floating Clockwork Motes across Meridian
  const moteCount = 240;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const ang = ((i * 137.5) % 360) * (Math.PI / 180);
    const r = 36 + ((i * 53) % 150);
    motePos[i * 3] = Math.cos(ang) * r;
    motePos[i * 3 + 1] = -4 + ((i * 19) % 52);
    motePos[i * 3 + 2] = Math.sin(ang) * r;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      color: 0xf4cf7c,
      size: 0.65,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  const update = (
    elapsedSec: number,
    dt: number,
    dread: number,
    skyColor: THREE.Color,
    isCatastrophe: boolean,
    reduceMotion: boolean,
  ) => {
    pendelturm.update(elapsedSec, dread, reduceMotion);
    keel.update(elapsedSec, isCatastrophe, reduceMotion);
    cableCars.update(elapsedSec, reduceMotion);

    for (let i = 0; i < mistMaterials.length; i++) {
      mistMaterials[i].color.copy(skyColor).lerp(new THREE.Color(0xc9d2de), i === 0 ? 0.24 : 0.14);
    }

    if (!reduceMotion) {
      cutter.position.y =
        worldLayout.specialStructures.cutter.y + Math.sin(elapsedSec * 1.1) * 0.45;
      cutter.rotation.z = Math.sin(elapsedSec * 0.85) * 0.035;

      for (let i = 0; i < animatedGears.length; i++) {
        animatedGears[i].rotation.z += dt * (i % 2 === 0 ? 0.35 : -0.28);
      }
      for (let i = 0; i < craneJibs.length; i++) {
        craneJibs[i].rotation.y = Math.sin(elapsedSec * 0.32 + i * 1.7) * 0.25;
      }
      for (let i = 0; i < celestialRings.length; i++) {
        celestialRings[i].rotation.y += dt * 0.45;
      }
      motes.rotation.y = elapsedSec * 0.012;
      motes.position.y = Math.sin(elapsedSec * 0.4) * 1.2;

      for (let i = 0; i < mistPlanes.length; i++) {
        mistPlanes[i].position.x = Math.sin(elapsedSec * 0.08 + i * 2.1) * 14;
        mistPlanes[i].position.z = Math.cos(elapsedSec * 0.06 + i * 1.4) * 10;
      }
      for (const entry of propMeshes.values()) {
        const hero = entry.mesh.userData.propHero as THREE.Object3D | undefined;
        if (hero) {
          hero.rotation.y += dt * 1.1;
          hero.position.y = 1.15 + Math.sin(elapsedSec * 2.4) * 0.06;
        }
      }
    }
  };

  return {
    group,
    propMeshes,
    gateMeshes,
    pendelturm,
    keel,
    cableCars,
    cutter,
    animatedGears,
    mistPlanes,
    update,
    dispose: () => {
      pendelturm.dispose();
      keel.dispose();
      cableCars.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
