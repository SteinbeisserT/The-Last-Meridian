import * as THREE from 'three';
import type { WorldLayoutConfig } from '../core/schemas';
import type { ProceduralTexturePack } from './textures';

export interface ChronarchRig {
  group: THREE.Group;
  sunMesh: THREE.Mesh;
  outerGear: THREE.Mesh;
  pendulumPivot: THREE.Group;
  update: (
    minutesOfDay: number,
    elapsedSec: number,
    dread: number,
    loopCount: number,
    reduceMotion: boolean,
  ) => void;
  dispose: () => void;
}

export interface PendelturmRig {
  group: THREE.Group;
  animatedGears: THREE.Mesh[];
  heartWheel: THREE.Group;
  towerPendulum: THREE.Group;
  update: (elapsedSec: number, dread: number, reduceMotion: boolean) => void;
  dispose: () => void;
}

export interface KeelAndBuoyancyRig {
  group: THREE.Group;
  floats: THREE.Group[];
  chain7Group: THREE.Group;
  update: (elapsedSec: number, isCatastrophe: boolean, reduceMotion: boolean) => void;
  dispose: () => void;
}

export interface CableCarRig {
  group: THREE.Group;
  update: (elapsedSec: number, reduceMotion: boolean) => void;
  dispose: () => void;
}

export function createGearGeometry(
  outerRadius: number,
  innerRadius: number,
  teeth: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const toothBase = outerRadius * 0.86;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.25;
    const a2 = a0 + step * 0.35;
    const a3 = a0 + step * 0.65;
    const a4 = a0 + step * 0.75;

    const p0x = Math.cos(a0) * toothBase;
    const p0y = Math.sin(a0) * toothBase;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * toothBase, Math.sin(a1) * toothBase);
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius);
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius);
    shape.lineTo(Math.cos(a4) * toothBase, Math.sin(a4) * toothBase);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: depth * 0.12,
    bevelThickness: depth * 0.12,
  });
  geo.center();
  return geo;
}

/**
 * Builds the colossal double-sided Sky Chronarch at (0, 430, 0) from layout.json.
 * Features radius 150m double-sided dials, outer gear ring, and suspension chain to Y=900
 * (without any pendulum inside the Chronarch; the city pendulum swings on the central Pendelturm).
 */
export function createSkyChronarch(
  cfg: WorldLayoutConfig['chronarch'],
  textures: ProceduralTexturePack,
): ChronarchRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  group.position.set(cfg.center[0], cfg.center[1], cfg.center[2]);

  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a84f,
      metalness: 0.86,
      roughness: 0.25,
      emissive: 0x3b2a0e,
      emissiveIntensity: 0.28,
      fog: false,
    }),
  );

  const dialMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.chronarchDial,
      roughness: 0.42,
      metalness: 0.35,
      emissive: 0x3a2815,
      emissiveIntensity: 0.65,
      fog: false,
    }),
  );

  // Subtle warm sun halo behind the Chronarch (also serves as GodRays source)
  const sunGeo = track(new THREE.CircleGeometry(cfg.radius * 1.06, 48));
  const sunMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf4cf7c,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.z = 0;
  group.add(sunMesh);

  // Solid brass body rim
  const rimGeo = track(new THREE.TorusGeometry(cfg.radius, 6.2, 16, 72));
  const rimMesh = new THREE.Mesh(rimGeo, brassMat);
  group.add(rimMesh);

  // Double-sided readable dial faces (+Z front and -Z back)
  const faceGeo = track(new THREE.CircleGeometry(cfg.radius - 2, 64));
  const frontDial = new THREE.Mesh(faceGeo, dialMat);
  frontDial.position.z = 4.2;
  const backDial = new THREE.Mesh(faceGeo, dialMat);
  backDial.position.z = -4.2;
  backDial.rotation.y = Math.PI;
  group.add(frontDial, backDial);

  // Outer giant gear ring
  const outerGearGeo = track(createGearGeometry(cfg.radius * 1.18, cfg.radius * 1.02, 24, 5.0));
  const outerGear = new THREE.Mesh(outerGearGeo, brassMat);
  group.add(outerGear);

  // Hour & Minute hands on BOTH sides so time is legible from every district
  const handMatWhite = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4ede0,
      metalness: 0.5,
      roughness: 0.32,
      emissive: 0x3a3228,
      emissiveIntensity: 0.35,
      fog: false,
    }),
  );
  const hourBladeGeo = track(new THREE.BoxGeometry(6.5, cfg.radius * 0.54, 2.2));
  const minBladeGeo = track(new THREE.BoxGeometry(3.8, cfg.radius * 0.78, 1.8));

  const frontHands = new THREE.Group();
  frontHands.position.z = 6.2;
  const frontHour = new THREE.Group();
  const frontHourMesh = new THREE.Mesh(hourBladeGeo, brassMat);
  frontHourMesh.position.y = cfg.radius * 0.25;
  frontHour.add(frontHourMesh);

  const frontMin = new THREE.Group();
  frontMin.position.z = 2.4;
  const frontMinMesh = new THREE.Mesh(minBladeGeo, handMatWhite);
  frontMinMesh.position.y = cfg.radius * 0.36;
  frontMin.add(frontMinMesh);
  frontHands.add(frontHour, frontMin);

  const backHands = new THREE.Group();
  backHands.position.z = -6.2;
  backHands.rotation.y = Math.PI;
  const backHour = new THREE.Group();
  const backHourMesh = new THREE.Mesh(hourBladeGeo, brassMat);
  backHourMesh.position.y = cfg.radius * 0.25;
  backHour.add(backHourMesh);

  const backMin = new THREE.Group();
  backMin.position.z = 2.4;
  const backMinMesh = new THREE.Mesh(minBladeGeo, handMatWhite);
  backMinMesh.position.y = cfg.radius * 0.36;
  backMin.add(backMinMesh);
  backHands.add(backHour, backMin);

  group.add(frontHands, backHands);

  // Pendulum kept off the Sky Chronarch so the celestial dial remains unobstructed;
  // an empty pivot group preserves the ChronarchRig interface.
  const pendulumPivot = new THREE.Group();
  group.add(pendulumPivot);

  // Suspension chain rising from top of Chronarch up into upper sky (Y ≈ 900)
  const chainHeight = Math.max(80, cfg.chainTopY - (cfg.center[1] + cfg.radius));
  const chainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2f333d,
      metalness: 0.72,
      roughness: 0.48,
      fog: false,
    }),
  );
  const chainRod = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 2.6, chainHeight, 8)),
    chainMat,
  );
  chainRod.position.y = cfg.radius + chainHeight / 2;
  group.add(chainRod);

  const update = (
    minutesOfDay: number,
    elapsedSec: number,
    dread: number,
    loopCount: number,
    reduceMotion: boolean,
  ) => {
    const hourAngle = -(((minutesOfDay % 720) / 720) * Math.PI * 2);
    const minuteAngle = -(((minutesOfDay % 60) / 60) * Math.PI * 2);

    // Subtle 12:00 tremor ("Zwölfer-Zittern") + loop detune jitter
    const noonProximity = Math.max(0, 1 - Math.abs(minutesOfDay - 720) / 14);
    const jitter =
      !reduceMotion && (noonProximity > 0.1 || loopCount > 1)
        ? Math.sin(elapsedSec * 24) *
          (noonProximity * 0.045 + Math.min(0.02, (loopCount - 1) * 0.004))
        : 0;

    frontHour.rotation.z = hourAngle + jitter;
    backHour.rotation.z = hourAngle + jitter;
    frontMin.rotation.z = minuteAngle + jitter * 1.4;
    backMin.rotation.z = minuteAngle + jitter * 1.4;

    if (!reduceMotion) {
      outerGear.rotation.z = elapsedSec * (0.035 + dread * 0.07);
    }

    sunMat.color.setHex(dread > 0.35 ? 0xe06443 : 0xf4cf7c);
    dialMat.emissive.setHex(dread > 0.35 ? 0x6b2217 : 0x3a2815);
    dialMat.emissiveIntensity = 0.65 + dread * 0.55;
  };

  return {
    group,
    sunMesh,
    outerGear,
    pendulumPivot,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Builds the central Pendelturm (r=45 plinth Y=-25..+14, r=30 shaft Y=+14..+134, cone roof r=36, h=24).
 */
export function createPendelturm(
  tower: WorldLayoutConfig['tower'],
  textures: ProceduralTexturePack,
): PendelturmRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  const animatedGears: THREE.Mesh[] = [];

  const stoneMat = track(
    new THREE.MeshToonMaterial({
      color: 0x3b2a22,
      gradientMap: textures.toonGradient,
      map: textures.paperGrain,
    }),
  );
  const deckStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x453526,
      map: textures.terraceCobble,
      roughness: 0.78,
      metalness: 0.18,
    }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc99c46,
      metalness: 0.82,
      roughness: 0.28,
    }),
  );
  const glowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf6d388,
      emissive: 0xd99430,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
  );

  // 1. Plinth (Y = -25 to +14, total height 39)
  const plinthHeight = tower.plinthHeight + 25;
  const plinth = new THREE.Mesh(
    track(new THREE.CylinderGeometry(tower.plinthRadius, tower.plinthRadius, plinthHeight, 48)),
    stoneMat,
  );
  plinth.position.y = -25 + plinthHeight / 2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // Walkable Plinth Top Deck (Zeitratssaal level at Y=+14)
  const plinthDeck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(tower.plinthRadius, tower.plinthRadius, 0.4, 48)),
    deckStoneMat,
  );
  plinthDeck.position.y = tower.plinthHeight - 0.18;
  plinthDeck.receiveShadow = true;
  plinthDeck.userData.isWalkableFloor = true;
  group.add(plinthDeck);

  // Brass collar rim around plinth deck
  const plinthRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(tower.plinthRadius, 0.55, 10, 48)),
    brassMat,
  );
  plinthRim.rotation.x = Math.PI / 2;
  plinthRim.position.y = tower.plinthHeight + 0.35;
  group.add(plinthRim);

  // 2. Main Tower Shaft (Y = +14 to +134, segmented around Herzkammer cutaway at +65..+85)
  // Lower shaft: Zahnradkathedrale (+14 to +65)
  const lowerH = 65 - tower.plinthHeight;
  const lowerShaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(tower.shaftRadius, tower.shaftRadius + 1.5, lowerH, 36)),
    stoneMat,
  );
  lowerShaft.position.y = tower.plinthHeight + lowerH / 2;
  lowerShaft.castShadow = true;
  lowerShaft.receiveShadow = true;
  group.add(lowerShaft);

  // Giant protruding gears along the Zahnradkathedrale (+28..+60)
  const gearSpecs: Array<[number, number, number, number]> = [
    [32, 30, 14, 0],
    [45, -28, 12, 1.1],
    [54, 31, 10, 2.2],
  ];
  for (const [gy, gx, r, rotY] of gearSpecs) {
    const g = new THREE.Mesh(track(createGearGeometry(r, r * 0.35, 14, 2.2)), brassMat);
    g.position.set(gx * 0.72, gy, Math.sin(rotY) * 20);
    g.rotation.y = rotY;
    animatedGears.push(g);
    group.add(g);
  }

  // 3. Herzkammer Sanctuary Deck (+65 to +85): Walkable gallery + glowing Escapement Heart
  const heartFloor = new THREE.Mesh(
    track(new THREE.CylinderGeometry(38.5, 38.5, 1.2, 48)),
    deckStoneMat,
  );
  heartFloor.position.y = 64.4;
  heartFloor.receiveShadow = true;
  heartFloor.userData.isWalkableFloor = true;
  group.add(heartFloor);

  const heartRim = new THREE.Mesh(track(new THREE.TorusGeometry(38.5, 0.55, 10, 48)), brassMat);
  heartRim.rotation.x = Math.PI / 2;
  heartRim.position.y = 65.4;
  group.add(heartRim);

  // 8 Colonnade pillars supporting the upper tower from Y=+65 to Y=+85
  const pillarGeo = track(new THREE.CylinderGeometry(1.8, 2.2, 20, 12));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pillar = new THREE.Mesh(pillarGeo, stoneMat);
    pillar.position.set(Math.cos(a) * 28, 75, Math.sin(a) * 28);
    pillar.castShadow = true;
    group.add(pillar);
  }

  // Glowing Escapement Heart centerpiece at Y=+71
  const heartWheel = new THREE.Group();
  heartWheel.position.set(0, 72, 0);
  const hGearA = new THREE.Mesh(track(createGearGeometry(8.5, 3.2, 12, 1.4)), brassMat);
  const hGearB = new THREE.Mesh(track(createGearGeometry(5.6, 1.8, 10, 1.4)), glowMat);
  hGearB.rotation.x = Math.PI / 2;
  heartWheel.add(hGearA, hGearB);
  group.add(heartWheel);

  // 4. Upper Tower: Pendelkammer & Glockenstube (+85 to +134)
  const upperH = tower.topY - 85;
  const upperShaft = new THREE.Mesh(
    track(new THREE.CylinderGeometry(tower.shaftRadius, tower.shaftRadius, upperH, 36)),
    stoneMat,
  );
  upperShaft.position.y = 85 + upperH / 2;
  upperShaft.castShadow = true;
  group.add(upperShaft);

  // Glowing Pendelkammer & Glockenstube window arches
  for (const bandY of [96, 120]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const win = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 10, 1.2)), glowMat);
      win.position.set(
        Math.cos(a) * (tower.shaftRadius + 0.3),
        bandY,
        Math.sin(a) * (tower.shaftRadius + 0.3),
      );
      win.rotation.y = -a + Math.PI / 2;
      group.add(win);
    }
  }

  // Internal/balcony swinging tower pendulum visible at Y=90..110 on the Pendelturm
  const towerPendulum = new THREE.Group();
  towerPendulum.position.set(0, 110, 0);
  const tRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.42, 20, 8)), brassMat);
  tRod.position.set(0, -10, tower.shaftRadius + 2.5);
  const tBob = new THREE.Mesh(track(new THREE.SphereGeometry(4.5, 16, 12)), brassMat);
  tBob.position.set(0, -20, tower.shaftRadius + 2.5);
  towerPendulum.add(tRod, tBob);
  group.add(towerPendulum);

  // 5. Cone Roof (radius 36, height 24 at Y=+134)
  const roof = new THREE.Mesh(
    track(new THREE.ConeGeometry(tower.roofRadius, tower.roofHeight, 36)),
    track(
      new THREE.MeshToonMaterial({
        color: 0x261d17,
        gradientMap: textures.toonGradient,
      }),
    ),
  );
  roof.position.y = tower.topY + tower.roofHeight / 2;
  roof.castShadow = true;
  group.add(roof);

  // Brass finial spire
  const finial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.4, 1.4, 10, 8)), brassMat);
  finial.position.y = tower.topY + tower.roofHeight + 4;
  group.add(finial);

  const update = (elapsedSec: number, dread: number, reduceMotion: boolean) => {
    if (reduceMotion) return;
    for (let i = 0; i < animatedGears.length; i++) {
      animatedGears[i].rotation.z += 0.008 * (i % 2 === 0 ? 1 : -1);
    }
    heartWheel.rotation.y = elapsedSec * (0.45 + dread * 0.65);
    towerPendulum.rotation.z = Math.sin(elapsedSec * 1.25) * 0.28;
  };

  return {
    group,
    animatedGears,
    heartWheel,
    towerPendulum,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Builds the 12 Keel Chains (r=155, Y=-25 down to Torus Cage Ring at Y=-130),
 * Chain #7 at 37° beneath Kai 3 with Kielkammer & Glied 7, and 6 Buoyancy Floats at r=95, Y=-62.
 */
export function createKeelAndBuoyancy(
  keel: WorldLayoutConfig['keel'],
  kielkammer: WorldLayoutConfig['specialStructures']['kielkammer'],
  textures: ProceduralTexturePack,
): KeelAndBuoyancyRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  const floats: THREE.Group[] = [];
  const chain7Group = new THREE.Group();

  const ironMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b404c,
      metalness: 0.72,
      roughness: 0.48,
    }),
  );
  const pewterBrokenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x706c68,
      metalness: 0.45,
      roughness: 0.72,
      emissive: 0x5c2116,
      emissiveIntensity: 0.45,
    }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc99c46,
      metalness: 0.8,
      roughness: 0.3,
    }),
  );
  const floatGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7fb3c8,
      emissive: 0x264b5c,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.56,
      roughness: 0.25,
      metalness: 0.15,
    }),
  );

  // Cage Torus Ring at Y = -130, radius = 155
  const cageRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(keel.chainRadius, 2.5, 14, 72)),
    ironMat,
  );
  cageRing.rotation.x = Math.PI / 2;
  cageRing.position.y = keel.cageRingY;
  group.add(cageRing);

  // 12 Keel Chains spaced 30° apart, with Chain #7 at 37°
  const linkGeo = track(new THREE.TorusGeometry(1.5, 0.42, 8, 16));
  const chainHeight = Math.abs(keel.chainTopY - keel.cageRingY);
  const linkCount = Math.floor(chainHeight / 3.6);

  for (let i = 0; i < keel.chainCount; i++) {
    const chainNum = i + 1;
    const angleDeg =
      keel.brokenChainAngleDeg + (chainNum - keel.brokenChainNumber) * (360 / keel.chainCount);
    const rad = (angleDeg * Math.PI) / 180;
    const cx = Math.cos(rad) * keel.chainRadius;
    const cz = Math.sin(rad) * keel.chainRadius;

    const isChain7 = chainNum === keel.brokenChainNumber;
    const cGroup = isChain7 ? chain7Group : new THREE.Group();
    cGroup.position.set(cx, 0, cz);

    for (let l = 0; l < linkCount; l++) {
      const ly = keel.chainTopY - 1.8 - l * 3.6;
      const isGlied7 = isChain7 && ly <= kielkammer.yMax && ly >= kielkammer.yMin;
      const link = new THREE.Mesh(linkGeo, isGlied7 ? pewterBrokenMat : ironMat);
      link.position.y = ly;
      link.rotation.y = (l % 2) * (Math.PI / 2);
      if (isGlied7) link.scale.setScalar(1.35);
      cGroup.add(link);
    }
    group.add(cGroup);
  }

  // Kielkammer chamber beneath Kai 3 around Chain #7
  const kkMat = track(
    new THREE.MeshToonMaterial({
      color: 0x263136,
      gradientMap: textures.toonGradient,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const kkBox = new THREE.Mesh(
    track(new THREE.BoxGeometry(kielkammer.width, kielkammer.height, kielkammer.depth)),
    kkMat,
  );
  kkBox.position.set(kielkammer.x, (kielkammer.yMin + kielkammer.yMax) / 2, kielkammer.z);
  const kkFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(kielkammer.width + 0.8, 1.2, kielkammer.depth + 0.8)),
    brassMat,
  );
  kkFrame.position.set(kielkammer.x, kielkammer.yMax, kielkammer.z);
  const kkCatwalk = new THREE.Mesh(
    track(new THREE.BoxGeometry(kielkammer.width * 0.72, 0.55, kielkammer.depth * 0.68)),
    ironMat,
  );
  kkCatwalk.position.set(kielkammer.x, -44.28, kielkammer.z);
  const kkCrate = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.75, 1.3)), brassMat);
  kkCrate.position.set(122, -43.62, 92);
  group.add(kkBox, kkFrame, kkCatwalk, kkCrate);

  // 6 Buoyancy Floats (radius 30, vertically squashed 70%, orbit radius 95, Y = -62)
  const floatSphereGeo = track(new THREE.SphereGeometry(keel.buoyancyRadius, 24, 18));
  const floatBandGeo = track(new THREE.TorusGeometry(keel.buoyancyRadius + 0.5, 1.0, 10, 36));

  for (let i = 0; i < keel.buoyancyCount; i++) {
    const a = (i / keel.buoyancyCount) * Math.PI * 2 + Math.PI / 6;
    const fGroup = new THREE.Group();
    fGroup.position.set(
      Math.cos(a) * keel.buoyancyOrbitRadius,
      keel.buoyancyY,
      Math.sin(a) * keel.buoyancyOrbitRadius,
    );

    const bulb = new THREE.Mesh(floatSphereGeo, floatGlassMat);
    bulb.scale.set(1, keel.buoyancySquashY, 1);

    const eqBand = new THREE.Mesh(floatBandGeo, brassMat);
    eqBand.rotation.x = Math.PI / 2;

    fGroup.add(bulb, eqBand);
    floats.push(fGroup);
    group.add(fGroup);
  }

  const update = (elapsedSec: number, isCatastrophe: boolean, reduceMotion: boolean) => {
    if (reduceMotion) return;
    for (let i = 0; i < floats.length; i++) {
      const baseY = keel.buoyancyY;
      if (isCatastrophe) {
        floats[i].position.y -= 0.4;
      } else {
        floats[i].position.y = baseY + Math.sin(elapsedSec * 0.7 + i * 1.1) * 1.1;
      }
    }
    if (isCatastrophe) {
      chain7Group.position.y -= 0.25;
    }
  };

  return {
    group,
    floats,
    chain7Group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Builds T08 Kutter "Weiße Witwe" moored off the East Pier of Tiefenkais.
 */
export function createCutterShip(
  cutter: WorldLayoutConfig['specialStructures']['cutter'],
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(cutter.x, cutter.y, cutter.z);

  const hullMat = new THREE.MeshToonMaterial({
    color: 0x4b3d30,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const sailMat = new THREE.MeshToonMaterial({
    color: 0xd9d2c3,
    gradientMap: textures.toonGradient,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    metalness: 0.78,
    roughness: 0.3,
  });

  // Main hull aligned along X (length 24, width 6, height 8)
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(cutter.length * 0.78, cutter.height * 0.55, cutter.width),
    hullMat,
  );
  hull.position.y = cutter.height * 0.28;
  hull.castShadow = true;

  // Tapered bow pointing +X
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(cutter.width * 0.52, cutter.length * 0.3, 4),
    hullMat,
  );
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.position.set(cutter.length * 0.48, cutter.height * 0.32, 0);

  // Deck cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(cutter.length * 0.32, cutter.height * 0.4, cutter.width * 0.65),
    brassMat,
  );
  cabin.position.set(-cutter.length * 0.16, cutter.height * 0.65, 0);

  // Mast & furled sail
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 13, 8), hullMat);
  mast.position.set(cutter.length * 0.08, cutter.height * 0.5 + 6.5, 0);

  const sail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.5, cutter.width * 0.9), sailMat);
  sail.position.set(cutter.length * 0.08 + 0.5, cutter.height * 0.5 + 7.5, 0);

  group.add(hull, bow, cabin, mast, sail);
  return group;
}

/**
 * Builds perimeter Cable Car lines & animated gondolas connecting the 4 sector rim stations.
 */
export function createCableCarSystem(
  cableCars: WorldLayoutConfig['cableCars'],
  textures: ProceduralTexturePack,
): CableCarRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  const cableMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a2e38,
      metalness: 0.75,
      roughness: 0.45,
    }),
  );
  const gondolaMat = track(
    new THREE.MeshToonMaterial({
      color: 0x5c3c28,
      gradientMap: textures.toonGradient,
    }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a84f,
      metalness: 0.82,
      roughness: 0.25,
    }),
  );

  const runners: Array<{
    gondola: THREE.Group;
    a: THREE.Vector3;
    b: THREE.Vector3;
    phase: number;
  }> = [];

  cableCars.forEach((line, idx) => {
    const a = new THREE.Vector3(...line.fromStationPos);
    const b = new THREE.Vector3(...line.toStationPos);
    const dist = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);

    const cableGeo = track(new THREE.CylinderGeometry(0.18, 0.18, dist, 6));
    const cable = new THREE.Mesh(cableGeo, cableMat);
    cable.position.copy(mid);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(cable);

    // Animated brass gondola
    const gondola = new THREE.Group();
    const hanger = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6)), cableMat);
    hanger.position.y = -1.6;
    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 2.4, 2.2)), gondolaMat);
    cabin.position.y = -3.8;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.4, 2.6)), brassMat);
    roof.position.y = -2.5;
    gondola.add(hanger, cabin, roof);
    group.add(gondola);

    runners.push({ gondola, a, b, phase: idx * 0.25 });
  });

  const update = (elapsedSec: number, reduceMotion: boolean) => {
    const tBase = reduceMotion ? 0.5 : elapsedSec * 0.045;
    for (const r of runners) {
      const pingPong = 0.5 - 0.5 * Math.cos((tBase + r.phase) * Math.PI * 2);
      r.gondola.position.lerpVectors(r.a, r.b, pingPong);
    }
  };

  return {
    group,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Creates Z06 Marktplatz clockwork fountain (radius 3, height 5).
 */
export function createClockFountain(
  radius: number,
  height: number,
  accentHex: string,
  textures: ProceduralTexturePack,
): { group: THREE.Group; crownGear: THREE.Mesh } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshToonMaterial({
    color: 0x4b4238,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: 0.82,
    roughness: 0.26,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a8c,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.78,
  });

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.35, 0.9, 24),
    stoneMat,
  );
  basin.position.y = 0.45;
  basin.castShadow = true;
  basin.receiveShadow = true;

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.35, radius - 0.35, 0.72, 24),
    waterMat,
  );
  water.position.y = 0.55;

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, height - 1.2, 12), stoneMat);
  column.position.y = 0.8 + (height - 1.2) / 2;
  column.castShadow = true;

  const crownGear = new THREE.Mesh(createGearGeometry(1.45, 0.5, 12, 0.35), brassMat);
  crownGear.position.y = height - 0.35;

  group.add(basin, water, column, crownGear);
  return { group, crownGear };
}

/**
 * Creates a composite multi-part diorama building using exact blockout footprints
 * (width x depth x height) plus optional dome (O01) or annex.
 */
export function createDioramaBuilding(options: {
  width: number;
  height: number;
  depth: number;
  wallColor: string;
  roofColor: string;
  accentColor: string;
  style: 'workshop' | 'glass' | 'dock' | 'observatory' | 'clockwork' | 'station';
  domeRadius?: number;
  annex?: { dx: number; dz: number; width: number; depth: number; height: number };
  textures: ProceduralTexturePack;
}): THREE.Group {
  const group = new THREE.Group();
  const {
    width,
    height,
    depth,
    wallColor,
    roofColor,
    accentColor,
    style,
    domeRadius,
    annex,
    textures,
  } = options;

  const wallMat = new THREE.MeshToonMaterial({
    color: new THREE.Color(wallColor),
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const roofMat = new THREE.MeshToonMaterial({
    color: new THREE.Color(roofColor),
    gradientMap: textures.toonGradient,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    metalness: 0.78,
    roughness: 0.28,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf7d794,
    emissive: 0xd99b38,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // 1. Stone/Timber Base Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.5, depth + 0.5), roofMat);
  plinth.position.y = 0.25;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Main Body matching exact footprint
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = 0.5 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 3. Style-specific roof
  if (style === 'observatory' || domeRadius) {
    const r = domeRadius ?? Math.min(width, depth) * 0.46;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      brassMat,
    );
    dome.position.y = 0.5 + height;
    dome.castShadow = true;
    group.add(dome);

    if (domeRadius) {
      // Rooftop terrace rim ("Himmelsblick")
      const terrace = new THREE.Mesh(new THREE.TorusGeometry(r + 0.3, 0.35, 8, 32), roofMat);
      terrace.rotation.x = Math.PI / 2;
      terrace.position.y = 0.65 + height;
      group.add(terrace);
    }
  } else if (style === 'glass') {
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(Math.min(width, depth) * 0.52, height * 0.42, 6),
      roofMat,
    );
    spire.position.y = 0.5 + height + height * 0.21;
    spire.castShadow = true;
    group.add(spire);
  } else if (style === 'station') {
    // Cable car station vaulted canopy + brass gantry
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, 1.4, depth + 1.2), roofMat);
    canopy.position.y = 0.5 + height + 0.7;
    canopy.castShadow = true;
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 4.5, 8), brassMat);
    pylon.position.y = 0.5 + height + 3.4;
    group.add(canopy, pylon);
  } else {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.68, Math.min(4.2, height * 0.32), 4),
      roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.5 + height + Math.min(2.1, height * 0.16);
    roof.castShadow = true;
    group.add(roof);
  }

  // Optional Annex (e.g. Assistant Workshop at O01)
  if (annex) {
    const annexBody = new THREE.Mesh(
      new THREE.BoxGeometry(annex.width, annex.height, annex.depth),
      wallMat,
    );
    annexBody.position.set(annex.dx, 0.5 + annex.height / 2, annex.dz);
    annexBody.castShadow = true;
    annexBody.receiveShadow = true;
    const annexRoof = new THREE.Mesh(
      new THREE.BoxGeometry(annex.width + 0.4, 0.6, annex.depth + 0.4),
      roofMat,
    );
    annexRoof.position.set(annex.dx, 0.5 + annex.height + 0.3, annex.dz);
    group.add(annexBody, annexRoof);
  }

  // 4. Doorway & Brass Frame on +Z face
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 3.0, 0.32), brassMat);
  doorFrame.position.set(0, 1.75, depth / 2 + 0.08);
  group.add(doorFrame);

  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.6, 0.36),
    new THREE.MeshToonMaterial({ color: 0x161820, gradientMap: textures.toonGradient }),
  );
  doorPanel.position.set(0, 1.6, depth / 2 + 0.09);
  group.add(doorPanel);

  // 5. Multi-story lit windows
  const floors = Math.max(1, Math.min(3, Math.floor(height / 4.8)));
  const cols = Math.max(2, Math.min(4, Math.floor(width / 6)));
  for (let f = 0; f < floors; f++) {
    const wy = 3.2 + f * 4.2;
    if (wy > height - 1.2) continue;
    for (let c = 0; c < cols; c++) {
      const wx = -width * 0.34 + (cols === 1 ? 0 : (c / (cols - 1)) * width * 0.68);
      if (f === 0 && Math.abs(wx) < 1.6) continue; // avoid doorway overlap
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.2), glowMat);
      win.position.set(wx, wy, depth / 2 + 0.08);
      group.add(win);
    }
  }

  // 6. Chimney or Clockwork Gear detail
  if (style === 'workshop' || style === 'dock') {
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 3.2, 8), roofMat);
    chimney.position.set(width * 0.28, 0.5 + height + 1.8, -depth * 0.22);
    chimney.castShadow = true;
    group.add(chimney);
  } else if (style === 'clockwork') {
    const gear = new THREE.Mesh(createGearGeometry(2.2, 0.7, 10, 0.35), brassMat);
    gear.position.set(0, 0.5 + height + 1.8, depth * 0.3);
    group.add(gear);
  }

  return group;
}

export function createStreetLantern(
  accentHex: string,
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x202531,
    metalness: 0.65,
    roughness: 0.45,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  const capMat = new THREE.MeshToonMaterial({
    color: 0xd4a84f,
    gradientMap: textures.toonGradient,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.4, 8), postMat);
  base.position.y = 0.2;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), postMat);
  pole.position.y = 1.9;
  pole.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glassMat);
  bulb.position.y = 3.7;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 6), capMat);
  hood.position.y = 4.0;

  group.add(base, pole, bulb, hood);
  return group;
}

export function createWoodenBench(textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshToonMaterial({
    color: 0x5c422c,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x242934,
    metalness: 0.7,
    roughness: 0.4,
  });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.62), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.1), woodMat);
  back.position.set(0, 0.8, -0.25);
  back.castShadow = true;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.56), ironMat);
  legL.position.set(-0.84, 0.24, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.56), ironMat);
  legR.position.set(0.84, 0.24, 0);

  group.add(seat, back, legL, legR);
  return group;
}

export function createInspectablePropMesh(
  propId: string,
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    metalness: 0.8,
    roughness: 0.25,
    emissive: 0x6b4d16,
    emissiveIntensity: 0.35,
  });
  const woodMat = new THREE.MeshToonMaterial({
    color: 0x4f3b2b,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });

  // Pedestal / table
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.9, 8), woodMat);
  table.position.y = 0.45;
  table.castShadow = true;
  table.receiveShadow = true;
  group.add(table);

  // Distinct prop emblem on top
  const hero = new THREE.Mesh(
    propId.includes('gear') || propId.includes('hemmung') || propId.includes('gussform')
      ? createGearGeometry(0.4, 0.13, 8, 0.16)
      : new THREE.OctahedronGeometry(0.32, 0),
    brassMat,
  );
  hero.position.y = 1.2;
  hero.castShadow = true;
  group.add(hero);

  // Subtle beacon ring on floor
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xd4a84f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  group.userData.propHero = hero;
  group.userData.beaconRing = ring;
  return group;
}
