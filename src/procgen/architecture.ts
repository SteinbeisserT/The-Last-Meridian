import * as THREE from 'three';
import type { ProceduralTexturePack } from './textures';

export interface ChronarchRig {
  group: THREE.Group;
  sunMesh: THREE.Mesh;
  outerGear: THREE.Mesh;
  hourHand: THREE.Group;
  minuteHand: THREE.Group;
  pendulumPivot: THREE.Group;
  update: (minutesOfDay: number, elapsedSec: number, dread: number, reduceMotion: boolean) => void;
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
 * Builds the monumental Sky Chronarch hanging in the clouds over Meridian.
 */
export function createSkyChronarch(textures: ProceduralTexturePack): ChronarchRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const group = new THREE.Group();
  group.position.set(0, 42, -78);

  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4a84f,
      metalness: 0.85,
      roughness: 0.28,
    }),
  );

  const dialMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.chronarchDial,
      roughness: 0.45,
      metalness: 0.35,
      emissive: 0x3a2815,
      emissiveIntensity: 0.45,
    }),
  );

  // Glowing core behind the Chronarch (also serves as GodRays light source!)
  const sunGeo = track(new THREE.CircleGeometry(17.5, 32));
  const sunMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf4cf7c,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.z = -1.6;
  group.add(sunMesh);

  // Main dial disc
  const dialGeo = track(new THREE.CylinderGeometry(16, 16, 1.2, 48));
  dialGeo.rotateX(Math.PI / 2);
  const dialMesh = new THREE.Mesh(dialGeo, dialMat);
  group.add(dialMesh);

  // Outer giant gear ring
  const outerGearGeo = track(createGearGeometry(20.5, 16.4, 24, 1.0));
  const outerGear = new THREE.Mesh(outerGearGeo, brassMat);
  outerGear.position.z = -0.3;
  group.add(outerGear);

  // Hour & Minute hands
  const hourHand = new THREE.Group();
  hourHand.position.z = 0.9;
  const hourBlade = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 8.8, 0.35)), brassMat);
  hourBlade.position.y = 4.2;
  hourHand.add(hourBlade);
  group.add(hourHand);

  const minuteHand = new THREE.Group();
  minuteHand.position.z = 1.25;
  const minBlade = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.48, 12.6, 0.28)),
    track(new THREE.MeshStandardMaterial({ color: 0xf4ede0, metalness: 0.5, roughness: 0.35 })),
  );
  minBlade.position.y = 6.0;
  minuteHand.add(minBlade);
  group.add(minuteHand);

  // Swinging Pendulum hanging below the Chronarch
  const pendulumPivot = new THREE.Group();
  pendulumPivot.position.set(0, -15.5, -0.5);
  const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 16, 8)), brassMat);
  rod.position.y = -8;
  const bob = new THREE.Mesh(track(new THREE.CylinderGeometry(3.4, 3.4, 1.1, 20)), brassMat);
  bob.rotation.x = Math.PI / 2;
  bob.position.y = -16;
  pendulumPivot.add(rod, bob);
  group.add(pendulumPivot);

  const update = (
    minutesOfDay: number,
    elapsedSec: number,
    dread: number,
    reduceMotion: boolean,
  ) => {
    const hourAngle = -((minutesOfDay / 720) * Math.PI * 2);
    const minuteAngle = -(((minutesOfDay % 60) / 60) * Math.PI * 2);
    hourHand.rotation.z = hourAngle;
    minuteHand.rotation.z = minuteAngle;

    if (!reduceMotion) {
      outerGear.rotation.z = elapsedSec * (0.04 + dread * 0.08);
      pendulumPivot.rotation.z = Math.sin(elapsedSec * (1.2 + dread * 1.4)) * 0.16;
    }

    sunMat.color.setHex(dread > 0.35 ? 0xe06443 : 0xf4cf7c);
    dialMat.emissive.setHex(dread > 0.35 ? 0x5c1f16 : 0x3a2815);
    dialMat.emissiveIntensity = 0.45 + dread * 0.55;
  };

  return {
    group,
    sunMesh,
    outerGear,
    hourHand,
    minuteHand,
    pendulumPivot,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/**
 * Creates a composite 5-part diorama building with walls, pitched/domed roof,
 * doorway frame, warm glowing windows, and optional rooftop chimney/gear.
 */
export function createDioramaBuilding(options: {
  width: number;
  height: number;
  depth: number;
  wallColor: string;
  roofColor: string;
  accentColor: string;
  style: 'workshop' | 'glass' | 'dock' | 'observatory' | 'clockwork';
  textures: ProceduralTexturePack;
}): THREE.Group {
  const group = new THREE.Group();
  const { width, height, depth, wallColor, roofColor, accentColor, style, textures } = options;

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
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.45, depth + 0.4), roofMat);
  plinth.position.y = 0.225;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Main Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = 0.45 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 3. Style-specific roof
  if (style === 'observatory') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(
        Math.min(width, depth) * 0.48,
        16,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.52,
      ),
      brassMat,
    );
    dome.position.y = 0.45 + height;
    dome.castShadow = true;
    group.add(dome);
  } else if (style === 'glass') {
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(Math.min(width, depth) * 0.56, height * 0.55, 6),
      roofMat,
    );
    spire.position.y = 0.45 + height + height * 0.27;
    spire.castShadow = true;
    group.add(spire);
  } else {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(width, depth) * 0.74, 1.9, 4),
      roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.45 + height + 0.95;
    roof.castShadow = true;
    group.add(roof);
  }

  // 4. Doorway & Brass Frame on +Z face
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 0.24), brassMat);
  doorFrame.position.set(0, 1.4, depth / 2 + 0.05);
  group.add(doorFrame);

  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.0, 0.28),
    new THREE.MeshToonMaterial({ color: 0x161820, gradientMap: textures.toonGradient }),
  );
  doorPanel.position.set(0, 1.3, depth / 2 + 0.06);
  group.add(doorPanel);

  // 5. Lit Windows
  for (const sx of [-width * 0.28, width * 0.28]) {
    if (Math.abs(sx) < 0.9) continue;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.95, 0.14), glowMat);
    win.position.set(sx, 0.45 + height * 0.58, depth / 2 + 0.04);
    group.add(win);
  }

  // 6. Roof Chimney or Brass Finial
  if (style === 'workshop' || style === 'dock') {
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.8, 8), roofMat);
    chimney.position.set(width * 0.25, 0.45 + height + 1.2, -depth * 0.2);
    chimney.castShadow = true;
    group.add(chimney);
  } else if (style === 'clockwork') {
    const gear = new THREE.Mesh(createGearGeometry(1.3, 0.4, 10, 0.25), brassMat);
    gear.position.set(0, 0.45 + height + 1.4, depth * 0.3);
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

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.35, 8), postMat);
  base.position.y = 0.175;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 8), postMat);
  pole.position.y = 1.65;
  pole.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glassMat);
  bulb.position.y = 3.25;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 6), capMat);
  hood.position.y = 3.52;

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

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.58), woodMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 0.09), woodMat);
  back.position.set(0, 0.78, -0.24);
  back.castShadow = true;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.52), ironMat);
  legL.position.set(-0.78, 0.24, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.52), ironMat);
  legR.position.set(0.78, 0.24, 0);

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
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.86, 8), woodMat);
  table.position.y = 0.43;
  table.castShadow = true;
  table.receiveShadow = true;
  group.add(table);

  // Distinct prop emblem on top
  const hero = new THREE.Mesh(
    propId.includes('gear') || propId.includes('hemmung') || propId.includes('gussform')
      ? createGearGeometry(0.36, 0.12, 8, 0.14)
      : new THREE.OctahedronGeometry(0.28, 0),
    brassMat,
  );
  hero.position.y = 1.15;
  hero.castShadow = true;
  group.add(hero);

  // Subtle beacon ring on floor
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.72, 24),
    new THREE.MeshBasicMaterial({
      color: 0xd4a84f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  group.userData.propHero = hero;
  group.userData.beaconRing = ring;
  return group;
}
