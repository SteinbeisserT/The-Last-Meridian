import * as THREE from 'three';
import { createGearGeometry } from './architecture';
import type { ProceduralTexturePack } from './textures';

/**
 * Market stall with timber counter, striped awning, brass lantern & cargo crates.
 */
export function createMarketStall(awningHex: string, textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshToonMaterial({
    color: 0x523926,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const awningMat = new THREE.MeshToonMaterial({
    color: new THREE.Color(awningHex),
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const trimMat = new THREE.MeshToonMaterial({
    color: 0xe2d5be,
    gradientMap: textures.toonGradient,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    metalness: 0.78,
    roughness: 0.28,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf7d794,
    emissive: 0xe69f38,
    emissiveIntensity: 1.2,
  });

  // Counter table
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.4), woodMat);
  counter.position.set(0, 0.475, 0);
  counter.castShadow = true;
  counter.receiveShadow = true;

  // 4 corner posts
  const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 2.7, 8);
  for (const [px, pz] of [
    [-1.45, -0.6],
    [1.45, -0.6],
    [-1.45, 0.6],
    [1.45, 0.6],
  ]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 1.35, pz);
    post.castShadow = true;
    group.add(post);
  }

  // Slanted canopy awning
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 2.0), awningMat);
  canopy.position.set(0, 2.7, 0.1);
  canopy.rotation.x = 0.22;
  canopy.castShadow = true;

  // Striped front valance
  const valance = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.34, 0.12), trimMat);
  valance.position.set(0, 2.38, 1.06);

  // Brass hanging lantern
  const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
  lamp.position.set(1.1, 2.15, 0.8);

  // Brass scale / goods on counter
  const scale = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.36, 8), brassMat);
  scale.position.set(-0.6, 1.13, 0.1);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.65), woodMat);
  crate.position.set(0.65, 1.22, -0.1);

  group.add(counter, canopy, valance, lamp, scale, crate);
  return group;
}

/**
 * Stylized brass planter box with clockwork-pruned ornamental tree or crystal shrub.
 */
export function createOrnamentalTree(
  foliageHex: string,
  crystalMode: boolean,
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();

  const potMat = new THREE.MeshToonMaterial({
    color: 0x353b47,
    gradientMap: textures.toonGradient,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    metalness: 0.78,
    roughness: 0.3,
  });
  const trunkMat = new THREE.MeshToonMaterial({
    color: 0x4a3525,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const leafMat = new THREE.MeshToonMaterial({
    color: new THREE.Color(foliageHex),
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.75, 10), potMat);
  pot.position.y = 0.375;
  pot.castShadow = true;
  pot.receiveShadow = true;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 6, 16), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.74;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8), trunkMat);
  trunk.position.y = 1.7;
  trunk.castShadow = true;

  group.add(pot, rim, trunk);

  if (crystalMode) {
    const glassMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(foliageHex),
      emissive: new THREE.Color(foliageHex),
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.85,
    });
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), glassMat);
    spire.scale.set(0.85, 1.5, 0.85);
    spire.position.y = 3.2;
    spire.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.06, 6, 20), brassMat);
    halo.position.y = 3.2;
    halo.rotation.x = 0.6;
    group.add(spire, halo);
  } else {
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), leafMat);
    c1.position.set(0, 3.2, 0);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), leafMat);
    c2.position.set(0.62, 2.75, 0.35);
    c2.castShadow = true;
    const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 1), leafMat);
    c3.position.set(-0.55, 2.85, -0.35);
    c3.castShadow = true;
    group.add(c1, c2, c3);
  }

  return group;
}

/**
 * Steam boiler vent & brass pressure gauge stack with rotating flywheel gear.
 */
export function createSteamMachineryCluster(
  accentHex: string,
  textures: ProceduralTexturePack,
): { group: THREE.Group; flywheel: THREE.Mesh } {
  const group = new THREE.Group();

  const plinthMat = new THREE.MeshToonMaterial({
    color: 0x2f343f,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2f343f,
    metalness: 0.72,
    roughness: 0.42,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: 0.82,
    roughness: 0.26,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf4a261,
    emissive: 0xd96b43,
    emissiveIntensity: 0.9,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 1.8), plinthMat);
  plinth.position.y = 0.175;
  plinth.receiveShadow = true;

  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 2.1, 14), ironMat);
  boiler.position.set(-0.45, 1.35, 0);
  boiler.castShadow = true;

  const copperCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.69, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat,
  );
  copperCap.position.set(-0.45, 2.4, 0);

  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.0, 10), ironMat);
  stack.position.set(0.55, 1.35, -0.25);
  stack.castShadow = true;

  const furnaceSlit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.16), glowMat);
  furnaceSlit.position.set(-0.45, 0.8, 0.68);

  const flywheel = new THREE.Mesh(createGearGeometry(0.75, 0.25, 10, 0.18), copperMat);
  flywheel.position.set(0.55, 1.35, 0.45);

  group.add(plinth, boiler, copperCap, stack, furnaceSlit, flywheel);
  return { group, flywheel };
}

/**
 * Harbor cargo cluster (barrels, stacked timber crates, brass bollard & rope coil).
 */
export function createCargoCluster(textures: ProceduralTexturePack): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshToonMaterial({
    color: 0x5c432c,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const darkWoodMat = new THREE.MeshToonMaterial({
    color: 0x412e1f,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc99c46,
    metalness: 0.78,
    roughness: 0.3,
  });

  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), woodMat);
  crate1.position.set(-0.55, 0.55, 0);
  crate1.rotation.y = 0.18;
  crate1.castShadow = true;
  crate1.receiveShadow = true;

  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.95), darkWoodMat);
  crate2.position.set(-0.5, 1.52, 0.05);
  crate2.rotation.y = -0.35;
  crate2.castShadow = true;

  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.96, 12), woodMat);
  barrel1.position.set(0.65, 0.48, 0.35);
  barrel1.castShadow = true;

  const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.35, 0.96, 12), darkWoodMat);
  barrel2.position.set(0.55, 0.48, -0.45);
  barrel2.castShadow = true;

  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.04, 6, 14), brassMat);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(0.65, 0.72, 0.35);

  group.add(crate1, crate2, barrel1, barrel2, hoop);
  return group;
}

/**
 * Tall brass harbor crane for Tiefenkais cargo docks.
 */
export function createHarborCrane(
  accentHex: string,
  textures: ProceduralTexturePack,
): { group: THREE.Group; jibPivot: THREE.Group } {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2c333d,
    metalness: 0.74,
    roughness: 0.42,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: 0.8,
    roughness: 0.28,
  });
  const woodMat = new THREE.MeshToonMaterial({
    color: 0x5c422c,
    gradientMap: textures.toonGradient,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.2, 8), ironMat);
  base.position.y = 0.6;
  base.castShadow = true;

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.55, 6.2, 8), ironMat);
  mast.position.y = 4.2;
  mast.castShadow = true;

  const jibPivot = new THREE.Group();
  jibPivot.position.y = 7.0;

  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 6.2), brassMat);
  boom.position.set(0, 1.1, 2.2);
  boom.rotation.x = -0.35;
  boom.castShadow = true;

  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.2), ironMat);
  counterWeight.position.set(0, 0.2, -1.1);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 6), ironMat);
  cable.position.set(0, 0.2, 4.6);

  const slungCrate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.1), woodMat);
  slungCrate.position.set(0, -1.6, 4.6);
  slungCrate.castShadow = true;

  jibPivot.add(boom, counterWeight, cable, slungCrate);
  group.add(base, mast, jibPivot);
  return { group, jibPivot };
}

/**
 * Brass celestial armillary / telescope plinth for Observatorium courtyards.
 */
export function createCelestialMonument(
  accentHex: string,
  textures: ProceduralTexturePack,
): { group: THREE.Group; innerRing: THREE.Mesh } {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshToonMaterial({
    color: 0x3b3650,
    gradientMap: textures.toonGradient,
    map: textures.paperGrain,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: 0.82,
    roughness: 0.26,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf7c,
    emissive: 0xd4a017,
    emissiveIntensity: 0.85,
  });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 1.4, 8), stoneMat);
  pedestal.position.y = 0.7;
  pedestal.castShadow = true;

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 8, 24), brassMat);
  outerRing.position.y = 2.6;
  outerRing.rotation.z = 0.4;

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.06, 8, 20), brassMat);
  innerRing.position.y = 2.6;
  innerRing.rotation.y = 0.7;

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), coreMat);
  orb.position.y = 2.6;

  group.add(pedestal, outerRing, innerRing, orb);
  return { group, innerRing };
}

/**
 * Creates a curved or straight paved stone & brass-inlaid promenade road strip
 * flush above the sector floor (polygonOffset prevents Z-fighting).
 */
export function createPromenadeStrip(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  deckY: number,
  width: number,
  accentHex: string,
  textures: ProceduralTexturePack,
): THREE.Group {
  const group = new THREE.Group();
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 1) return group;

  const angleY = Math.atan2(dx, dz);
  const mx = (ax + bx) / 2;
  const mz = (az + bz) / 2;

  group.position.set(mx, deckY + 0.025, mz);
  group.rotation.y = angleY;

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x45413b,
    map: textures.terraceCobble,
    roughness: 0.76,
    metalness: 0.16,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const railMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    metalness: 0.78,
    roughness: 0.3,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width, len), roadMat);
  surface.rotation.x = -Math.PI / 2;
  surface.receiveShadow = true;
  surface.userData.isWalkableFloor = true;

  // Twin brass edge inlays / tram rails
  const railGeo = new THREE.BoxGeometry(0.16, 0.05, len);
  const railL = new THREE.Mesh(railGeo, railMat);
  railL.position.set(-width * 0.42, 0.02, 0);
  const railR = new THREE.Mesh(railGeo, railMat);
  railR.position.set(width * 0.42, 0.02, 0);

  group.add(surface, railL, railR);
  return group;
}
