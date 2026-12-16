import * as THREE from 'three';
import {
  WorldLayoutSchema,
  type LayoutBuildingConfig,
  type LayoutDistrictConfig,
  type WorldLayoutConfig,
} from '../core/schemas';
import rawLayout from '../data/world/layout.json';

export type { WorldLayoutConfig, LayoutDistrictConfig, LayoutBuildingConfig };
export type DistrictDioramaLayout = LayoutDistrictConfig;

export interface SecondaryBuildingSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  roofColor: string;
  style: LayoutBuildingConfig['style'];
}

export type StreetPropKind =
  'stall' | 'tree' | 'crystal' | 'steam' | 'cargo' | 'crane' | 'celestial';

export interface StreetPropSpec {
  id: string;
  kind: StreetPropKind;
  x: number;
  z: number;
  yaw: number;
  radius: number;
  color: string;
}

export interface RoadSegmentSpec {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  width: number;
}

export interface DistrictDressing {
  secondaryBuildings: SecondaryBuildingSpec[];
  props: StreetPropSpec[];
  roads: RoadSegmentSpec[];
  promenadeLanterns: Array<[number, number]>;
}

export const WORLD_LAYOUT: WorldLayoutConfig = WorldLayoutSchema.parse(rawLayout);

export const DISTRICT_LAYOUTS: Record<string, LayoutDistrictConfig> = Object.fromEntries(
  WORLD_LAYOUT.districts.map((d) => [d.districtId, d]),
);

const dressingCache = new Map<string, DistrictDressing>();

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isBoxClear(
  layout: LayoutDistrictConfig,
  placedBoxes: Array<{ x: number; z: number; hw: number; hd: number }>,
  x: number,
  z: number,
  hw: number,
  hd: number,
  excludeZones: boolean,
): boolean {
  const r = Math.hypot(x, z);
  if (r - Math.max(hw, hd) < layout.innerRadius + 8) return false;
  if (r + Math.max(hw, hd) > layout.outerRadius - 9) return false;

  // Keep setback from cliff axis dividers X=0 and Z=0
  const axisSetback = Math.max(hw, hd) + 5;
  if (Math.abs(x) < axisSetback || Math.abs(z) < axisSetback) return false;

  // Keep Glasviertel Kandelaber-Allee corridor clear
  if (layout.districtId === 'glasviertel') {
    if (x + hw > -99 && x - hw < -81 && z + hd > -92 && z - hd < -10) {
      return false;
    }
  }

  for (const b of layout.buildings) {
    if (Math.abs(x - b.x) < hw + b.width / 2 + 4.5 && Math.abs(z - b.z) < hd + b.depth / 2 + 4.5) {
      return false;
    }
    if (b.annex) {
      if (
        Math.abs(x - (b.x + b.annex.dx)) < hw + b.annex.width / 2 + 4 &&
        Math.abs(z - (b.z + b.annex.dz)) < hd + b.annex.depth / 2 + 4
      ) {
        return false;
      }
    }
  }

  for (const p of layout.plazas) {
    if (Math.hypot(x - p.x, z - p.z) < p.radius + Math.max(hw, hd) + 3.5) {
      return false;
    }
  }

  if (excludeZones) {
    for (const zObj of layout.zones) {
      if (Math.hypot(x - zObj.center[0], z - zObj.center[1]) < zObj.radius + Math.max(hw, hd) + 2) {
        return false;
      }
    }
  }

  // Always stay clear of spawn, NPC spots, inspectables, benches, lanterns, and gates
  if (Math.hypot(x - layout.spawnPos[0], z - layout.spawnPos[1]) < Math.max(hw, hd) + 5.5) {
    return false;
  }
  for (const zObj of layout.zones) {
    for (const spot of zObj.npcSpots) {
      if (Math.hypot(x - spot.pos[0], z - spot.pos[1]) < Math.max(hw, hd) + 4.2) return false;
    }
  }
  for (const insp of layout.inspectableSpots) {
    if (Math.hypot(x - insp.pos[0], z - insp.pos[1]) < Math.max(hw, hd) + 4.2) return false;
  }
  for (const gate of layout.gates) {
    if (Math.hypot(x - gate.pos[0], z - gate.pos[1]) < Math.max(hw, hd) + 5.0) return false;
  }
  for (const bench of layout.benches) {
    if (Math.hypot(x - bench.pos[0], z - bench.pos[1]) < Math.max(hw, hd) + 3.5) return false;
  }

  for (const prev of placedBoxes) {
    if (Math.abs(x - prev.x) < hw + prev.hw + 3.0 && Math.abs(z - prev.z) < hd + prev.hd + 3.0) {
      return false;
    }
  }

  return true;
}

/**
 * Generates deterministic secondary neighborhood townhouses, inlaid promenade roads,
 * perimeter lanterns, and street props for a district without altering layout.json.
 */
export function getDistrictDressing(layout: LayoutDistrictConfig): DistrictDressing {
  const cached = dressingCache.get(layout.districtId);
  if (cached) return cached;

  const secondaryBuildings: SecondaryBuildingSpec[] = [];
  const props: StreetPropSpec[] = [];
  const roads: RoadSegmentSpec[] = [];
  const promenadeLanterns: Array<[number, number]> = [];
  const placedBoxes: Array<{ x: number; z: number; hw: number; hd: number }> = [];

  if (layout.sector === 'CENTER') {
    const dressing: DistrictDressing = {
      secondaryBuildings,
      props,
      roads,
      promenadeLanterns,
    };
    dressingCache.set(layout.districtId, dressing);
    return dressing;
  }

  const rand = seededRand(hashStr(layout.districtId));
  const startRad = ((layout.startAngleDeg ?? 0) * Math.PI) / 180;
  const endRad = ((layout.endAngleDeg ?? 90) * Math.PI) / 180;

  // 1. Connecting promenade roads between zones, station gates, and central lift
  const hubZone = layout.zones[0];
  if (hubZone) {
    for (let i = 1; i < layout.zones.length; i++) {
      roads.push({
        ax: hubZone.center[0],
        az: hubZone.center[1],
        bx: layout.zones[i].center[0],
        bz: layout.zones[i].center[1],
        width: 4.4,
      });
    }
    for (const gate of layout.gates) {
      roads.push({
        ax: hubZone.center[0],
        az: hubZone.center[1],
        bx: gate.pos[0],
        bz: gate.pos[1],
        width: 3.8,
      });
    }
  }
  if (layout.districtId === 'tiefenkais') {
    roads.push({ ax: 114, az: 114, bx: 151, bz: 110, width: 3.8 });
    roads.push({ ax: 135, az: 84, bx: 158, bz: 70, width: 3.4 });
  }

  // 2. Perimeter promenade lanterns along inner (r=49) & outer (r=184) rims
  for (const [radius, count] of [
    [50, 5],
    [183, 8],
  ] as const) {
    for (let i = 1; i <= count; i++) {
      const phi = THREE.MathUtils.lerp(startRad, endRad, i / (count + 1));
      const lx = Math.cos(phi) * radius;
      const lz = Math.sin(phi) * radius;
      if (
        !layout.gates.some((g) => Math.hypot(lx - g.pos[0], lz - g.pos[1]) < 4.5) &&
        !layout.buildings.some(
          (b) => Math.abs(lx - b.x) < b.width / 2 + 2 && Math.abs(lz - b.z) < b.depth / 2 + 2,
        )
      ) {
        promenadeLanterns.push([lx, lz]);
      }
    }
  }

  // 3. Secondary neighborhood townhouses (dense Clockwork-Diorama silhouette fill)
  const paletteByDistrict: Record<
    string,
    { walls: string[]; roofs: string[]; style: LayoutBuildingConfig['style']; propColor: string }
  > = {
    zahnradgassen: {
      walls: ['#4a3d31', '#534132', '#3f3b36'],
      roofs: ['#241e1a', '#1d2026'],
      style: 'workshop',
      propColor: '#b87333',
    },
    glasviertel: {
      walls: ['#36485a', '#433852', '#324e58'],
      roofs: ['#1a2430', '#201829'],
      style: 'glass',
      propColor: '#3FA7A0',
    },
    observatorium: {
      walls: ['#373252', '#3b3c58', '#443a5e'],
      roofs: ['#191729', '#1e1b2d'],
      style: 'observatory',
      propColor: '#9d8cd6',
    },
    tiefenkais: {
      walls: ['#32413c', '#42392e', '#354045'],
      roofs: ['#171f1d', '#1c1a17'],
      style: 'dock',
      propColor: '#63a388',
    },
  };
  const pal = paletteByDistrict[layout.districtId] ?? paletteByDistrict.zahnradgassen;

  for (let attempt = 0; attempt < 90 && secondaryBuildings.length < 11; attempt++) {
    const phi = THREE.MathUtils.lerp(startRad + 0.08, endRad - 0.08, rand());
    const radius = 58 + rand() * 116;
    const x = Math.round(Math.cos(phi) * radius);
    const z = Math.round(Math.sin(phi) * radius);
    const width = 8 + Math.floor(rand() * 5);
    const depth = 7 + Math.floor(rand() * 4);
    const height = 7 + Math.floor(rand() * 8);

    if (!isBoxClear(layout, placedBoxes, x, z, width / 2, depth / 2, true)) continue;

    // Avoid overlapping connecting road lines
    const onRoad = roads.some(
      (rd) => pointToSegDist(x, z, rd.ax, rd.az, rd.bx, rd.bz) < Math.max(width, depth) / 2 + 2.6,
    );
    if (onRoad) continue;

    placedBoxes.push({ x, z, hw: width / 2, hd: depth / 2 });
    secondaryBuildings.push({
      id: `sec_${layout.districtId}_${secondaryBuildings.length}`,
      x,
      z,
      width,
      depth,
      height,
      wallColor: pal.walls[secondaryBuildings.length % pal.walls.length],
      roofColor: pal.roofs[secondaryBuildings.length % pal.roofs.length],
      style: pal.style,
    });
  }

  // 4. Curated + scattered street props (market stalls, trees, steam machinery, cargo, cranes, armillary)
  const curatedCandidates: Array<{ kind: StreetPropKind; x: number; z: number; yaw: number }> = [];
  if (layout.districtId === 'zahnradgassen') {
    curatedCandidates.push(
      { kind: 'stall', x: -83, z: 75, yaw: -0.7 },
      { kind: 'stall', x: -107, z: 82, yaw: 1.2 },
      { kind: 'steam', x: -129, z: 102, yaw: 0.4 },
      { kind: 'steam', x: -57, z: 71, yaw: -0.5 },
      { kind: 'cargo', x: -72, z: 68, yaw: 0.3 },
      { kind: 'tree', x: -79, z: 98, yaw: 0 },
      { kind: 'tree', x: -102, z: 66, yaw: 0.8 },
    );
  } else if (layout.districtId === 'glasviertel') {
    curatedCandidates.push(
      { kind: 'crystal', x: -78, z: -48, yaw: 0.2 },
      { kind: 'crystal', x: -102, z: -48, yaw: 0.8 },
      { kind: 'crystal', x: -78, z: -72, yaw: 1.2 },
      { kind: 'crystal', x: -102, z: -72, yaw: 2.0 },
      { kind: 'tree', x: -53, z: -56, yaw: 0 },
      { kind: 'tree', x: -108, z: -98, yaw: 0.5 },
      { kind: 'stall', x: -72, z: -54, yaw: 0.4 },
    );
  } else if (layout.districtId === 'observatorium') {
    curatedCandidates.push(
      { kind: 'celestial', x: 82, z: -64, yaw: 0.3 },
      { kind: 'celestial', x: 112, z: -72, yaw: -0.4 },
      { kind: 'tree', x: 76, z: -84, yaw: 0 },
      { kind: 'tree', x: 120, z: -48, yaw: 0.7 },
      { kind: 'steam', x: 126, z: -76, yaw: 0.2 },
      { kind: 'cargo', x: 147, z: -50, yaw: -0.5 },
    );
  } else if (layout.districtId === 'tiefenkais') {
    curatedCandidates.push(
      { kind: 'crane', x: 148, z: 114, yaw: -1.3 },
      { kind: 'crane', x: 152, z: 76, yaw: -1.1 },
      { kind: 'cargo', x: 128, z: 116, yaw: 0.3 },
      { kind: 'cargo', x: 102, z: 110, yaw: -0.6 },
      { kind: 'cargo', x: 92, z: 96, yaw: 0.9 },
      { kind: 'steam', x: 72, z: 105, yaw: 0.1 },
      { kind: 'stall', x: 95, z: 124, yaw: 2.2 },
    );
  }

  const radiusForKind: Record<StreetPropKind, number> = {
    stall: 1.9,
    tree: 1.35,
    crystal: 1.25,
    steam: 1.5,
    cargo: 1.35,
    crane: 1.75,
    celestial: 1.4,
  };

  for (const cand of curatedCandidates) {
    const rad = radiusForKind[cand.kind];
    if (!isBoxClear(layout, placedBoxes, cand.x, cand.z, rad, rad, false)) continue;
    placedBoxes.push({ x: cand.x, z: cand.z, hw: rad, hd: rad });
    props.push({
      id: `prop_cur_${layout.districtId}_${props.length}`,
      kind: cand.kind,
      x: cand.x,
      z: cand.z,
      yaw: cand.yaw,
      radius: rad,
      color:
        cand.kind === 'tree'
          ? layout.districtId === 'glasviertel'
            ? '#3e736e'
            : '#466144'
          : pal.propColor,
    });
  }

  const scatterKindsByDistrict: Record<string, StreetPropKind[]> = {
    zahnradgassen: ['tree', 'cargo', 'steam', 'stall'],
    glasviertel: ['crystal', 'tree', 'stall'],
    observatorium: ['tree', 'celestial', 'cargo'],
    tiefenkais: ['cargo', 'steam', 'tree'],
  };
  const kinds = scatterKindsByDistrict[layout.districtId] ?? ['tree', 'cargo'];

  for (let attempt = 0; attempt < 95 && props.length < 22; attempt++) {
    const phi = THREE.MathUtils.lerp(startRad + 0.05, endRad - 0.05, rand());
    const r = 52 + rand() * 128;
    const x = Math.round(Math.cos(phi) * r);
    const z = Math.round(Math.sin(phi) * r);
    const kind = kinds[props.length % kinds.length];
    const rad = radiusForKind[kind];

    if (!isBoxClear(layout, placedBoxes, x, z, rad, rad, false)) continue;
    if (roads.some((rd) => pointToSegDist(x, z, rd.ax, rd.az, rd.bx, rd.bz) < rad + 2.2)) {
      continue;
    }

    placedBoxes.push({ x, z, hw: rad, hd: rad });
    props.push({
      id: `prop_sct_${layout.districtId}_${props.length}`,
      kind,
      x,
      z,
      yaw: rand() * Math.PI * 2,
      radius: rad,
      color:
        kind === 'tree'
          ? layout.districtId === 'glasviertel'
            ? '#3b6d68'
            : '#496345'
          : pal.propColor,
    });
  }

  const dressing: DistrictDressing = {
    secondaryBuildings,
    props,
    roads,
    promenadeLanterns,
  };
  dressingCache.set(layout.districtId, dressing);
  return dressing;
}

function pointToSegDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

export function getLayoutForDistrict(districtId: string): LayoutDistrictConfig {
  return DISTRICT_LAYOUTS[districtId] ?? WORLD_LAYOUT.districts[0];
}

export function getActiveDeckY(layout: LayoutDistrictConfig, locationId?: string): number {
  if (locationId) {
    const zone = layout.zones.find((z) => z.locationId === locationId);
    if (zone && zone.deckY !== undefined) {
      return zone.deckY;
    }
  }
  return layout.deckY;
}

export function getSpawnPositionForLocation(
  layout: LayoutDistrictConfig,
  locationId?: string,
): { x: number; y: number; z: number } {
  const deckY = getActiveDeckY(layout, locationId);
  if (locationId) {
    const zone = layout.zones.find((z) => z.locationId === locationId);
    if (zone) {
      const spot = zone.npcSpots[0];
      if (spot) {
        return { x: zone.center[0], y: deckY, z: zone.center[1] + 1.6 };
      }
      return { x: zone.center[0], y: deckY, z: zone.center[1] };
    }
  }
  return { x: layout.spawnPos[0], y: deckY, z: layout.spawnPos[1] };
}

export function isPointInDistrictWalkableArea(
  layout: LayoutDistrictConfig,
  x: number,
  z: number,
  activeLocationId?: string,
  margin = 1.4,
): boolean {
  const r = Math.hypot(x, z);

  if (layout.sector === 'CENTER') {
    const deckY = getActiveDeckY(layout, activeLocationId);
    if (deckY >= 60) {
      return r >= 12 && r <= 38;
    }
    return r >= 30.8 && r <= 44.0;
  }

  for (const pier of layout.piers) {
    if (
      x >= pier.x - pier.width / 2 + 0.4 &&
      x <= pier.x + pier.width / 2 - 0.4 &&
      z >= pier.z - pier.depth / 2 + 0.4 &&
      z <= pier.z + pier.depth / 2 - 0.4
    ) {
      return true;
    }
  }

  if (r < layout.innerRadius + margin || r > layout.outerRadius - margin) {
    return false;
  }

  const axisMargin = 1.6;
  switch (layout.sector) {
    case 'SW':
      return x <= -axisMargin && z >= axisMargin;
    case 'NW':
      return x <= -axisMargin && z <= -axisMargin;
    case 'NO':
      return x >= axisMargin && z <= -axisMargin;
    case 'SO':
      return x >= axisMargin && z >= axisMargin;
    default:
      return false;
  }
}

export function isPointBlockedByBuilding(
  layout: LayoutDistrictConfig,
  cx: number,
  cz: number,
  margin = 0.85,
): boolean {
  for (const b of layout.buildings) {
    if (
      cx >= b.x - b.width / 2 - margin &&
      cx <= b.x + b.width / 2 + margin &&
      cz >= b.z - b.depth / 2 - margin &&
      cz <= b.z + b.depth / 2 + margin
    ) {
      return true;
    }
    if (b.annex) {
      const ax = b.x + b.annex.dx;
      const az = b.z + b.annex.dz;
      if (
        cx >= ax - b.annex.width / 2 - margin &&
        cx <= ax + b.annex.width / 2 + margin &&
        cz >= az - b.annex.depth / 2 - margin &&
        cz <= az + b.annex.depth / 2 + margin
      ) {
        return true;
      }
    }
  }

  for (const plaza of layout.plazas) {
    if (plaza.fountain) {
      const dist = Math.hypot(cx - plaza.x, cz - plaza.z);
      if (dist <= plaza.fountain.radius + margin) {
        return true;
      }
    }
  }

  const dressing = getDistrictDressing(layout);
  for (const sb of dressing.secondaryBuildings) {
    if (
      cx >= sb.x - sb.width / 2 - margin &&
      cx <= sb.x + sb.width / 2 + margin &&
      cz >= sb.z - sb.depth / 2 - margin &&
      cz <= sb.z + sb.depth / 2 + margin
    ) {
      return true;
    }
  }

  for (const prop of dressing.props) {
    if (Math.hypot(cx - prop.x, cz - prop.z) <= prop.radius + margin * 0.5) {
      return true;
    }
  }

  return false;
}

export function resolveZoneAtPoint(
  layout: LayoutDistrictConfig,
  x: number,
  z: number,
  activeDeckY?: number,
): string | null {
  let closestId: string | null = null;
  let closestDist = Infinity;
  for (const zone of layout.zones) {
    const zoneY = zone.deckY ?? layout.deckY;
    if (activeDeckY !== undefined && Math.abs(zoneY - activeDeckY) > 2) {
      continue;
    }
    const dx = x - zone.center[0];
    const dz = z - zone.center[1];
    const dist = Math.hypot(dx, dz);
    if (dist <= zone.radius && dist < closestDist) {
      closestDist = dist;
      closestId = zone.locationId;
    }
  }
  return closestId;
}

export function buildDistrictNavGeometry(
  layout: LayoutDistrictConfig,
  activeLocationId?: string,
): THREE.BufferGeometry {
  const deckY = getActiveDeckY(layout, activeLocationId);
  const step = layout.sector === 'CENTER' ? 2.2 : 4.0;
  const positions: number[] = [];

  let minX = -layout.outerRadius;
  let maxX = layout.outerRadius;
  let minZ = -layout.outerRadius;
  let maxZ = layout.outerRadius;

  if (layout.sector === 'SW') {
    minX = -layout.outerRadius;
    maxX = 0;
    minZ = 0;
    maxZ = layout.outerRadius;
  } else if (layout.sector === 'NW') {
    minX = -layout.outerRadius;
    maxX = 0;
    minZ = -layout.outerRadius;
    maxZ = 0;
  } else if (layout.sector === 'NO') {
    minX = 0;
    maxX = layout.outerRadius;
    minZ = -layout.outerRadius;
    maxZ = 0;
  } else if (layout.sector === 'SO') {
    minX = 0;
    maxX = layout.outerRadius + 46;
    minZ = 0;
    maxZ = layout.outerRadius;
  }

  for (let x = minX; x < maxX; x += step) {
    for (let z = minZ; z < maxZ; z += step) {
      const cx = x + step * 0.5;
      const cz = z + step * 0.5;
      if (!isPointInDistrictWalkableArea(layout, cx, cz, activeLocationId, 1.4)) continue;
      if (isPointBlockedByBuilding(layout, cx, cz, 0.9)) continue;

      const x0 = x;
      const x1 = x + step;
      const z0 = z;
      const z1 = z + step;

      positions.push(
        x0,
        deckY,
        z0,
        x0,
        deckY,
        z1,
        x1,
        deckY,
        z1,
        x0,
        deckY,
        z0,
        x1,
        deckY,
        z1,
        x1,
        deckY,
        z0,
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
