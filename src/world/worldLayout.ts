import * as THREE from 'three';

export interface BuildingBlueprint {
  id: string;
  label: string;
  locationId: string;
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  wallColor: string;
  roofColor: string;
  style: 'workshop' | 'glass' | 'dock' | 'observatory' | 'clockwork';
}

export interface LocationZoneBlueprint {
  locationId: string;
  center: [number, number];
  radius: number;
  npcSpots: Array<{
    pos: [number, number];
    pose: 'idle' | 'work' | 'sit' | 'talk';
    lookYaw: number;
  }>;
}

export interface InspectableSpotBlueprint {
  inspectableId: string;
  pos: [number, number];
}

export interface DistrictGateBlueprint {
  targetLocationId: string;
  label: string;
  pos: [number, number];
  yaw: number;
}

export interface DistrictDioramaLayout {
  districtId: string;
  halfSize: number;
  spawnPos: [number, number];
  floorColor: string;
  accentColor: string;
  buildings: BuildingBlueprint[];
  zones: LocationZoneBlueprint[];
  inspectableSpots: InspectableSpotBlueprint[];
  benches: Array<{ pos: [number, number]; yaw: number }>;
  lanterns: Array<[number, number]>;
  gates: DistrictGateBlueprint[];
}

export const DISTRICT_LAYOUTS: Record<string, DistrictDioramaLayout> = {
  zahnradgassen: {
    districtId: 'zahnradgassen',
    halfSize: 21,
    spawnPos: [-10, 4],
    floorColor: '#35312c',
    accentColor: '#d4a84f',
    buildings: [
      {
        id: 'b_werkstatt',
        label: 'Uhrmacherei',
        locationId: 'werkstatt',
        x: -11,
        z: -6,
        width: 7,
        height: 4.5,
        depth: 5.5,
        wallColor: '#4c4033',
        roofColor: '#25211d',
        style: 'workshop',
      },
      {
        id: 'b_kontor',
        label: 'Kontor & Archiv',
        locationId: 'zahnradplatz',
        x: 0,
        z: -10,
        width: 6.5,
        height: 5.2,
        depth: 5.5,
        wallColor: '#3f3d38',
        roofColor: '#1f232c',
        style: 'workshop',
      },
      {
        id: 'b_giesserei',
        label: 'Kesselschmiede',
        locationId: 'giesserei',
        x: 11,
        z: -5,
        width: 8,
        height: 5.4,
        depth: 6,
        wallColor: '#543528',
        roofColor: '#221b18',
        style: 'workshop',
      },
    ],
    zones: [
      {
        locationId: 'werkstatt',
        center: [-11, 2],
        radius: 6.8,
        npcSpots: [
          { pos: [-9.2, 0.2], pose: 'work', lookYaw: 0.2 },
          { pos: [-13.2, 2.5], pose: 'idle', lookYaw: 0.8 },
        ],
      },
      {
        locationId: 'zahnradplatz',
        center: [0, 3],
        radius: 7.5,
        npcSpots: [
          { pos: [-2.2, 2.0], pose: 'idle', lookYaw: 0.4 },
          { pos: [2.4, 1.5], pose: 'sit', lookYaw: -0.5 },
          { pos: [0.2, 5.2], pose: 'idle', lookYaw: 3.0 },
          { pos: [-3.5, 4.5], pose: 'work', lookYaw: 1.2 },
        ],
      },
      {
        locationId: 'giesserei',
        center: [11, 3],
        radius: 7.2,
        npcSpots: [
          { pos: [10.4, 0.5], pose: 'work', lookYaw: -0.3 },
          { pos: [13.5, 3.2], pose: 'idle', lookYaw: -1.1 },
        ],
      },
    ],
    inspectableSpots: [
      { inspectableId: 'insp_werktisch_notiz', pos: [-12.8, -1.5] },
      { inspectableId: 'insp_gravur_lupe', pos: [-8.5, -1.4] },
      { inspectableId: 'insp_anschlagbrett', pos: [-0.8, -5.2] },
      { inspectableId: 'insp_gussform_12', pos: [12.5, -0.5] },
    ],
    benches: [
      { pos: [2.4, 1.8], yaw: Math.PI },
      { pos: [-3.2, 7.6], yaw: 0 },
    ],
    lanterns: [
      [-6.5, -1.5],
      [5.8, -1.5],
      [-5.5, 8.5],
      [6.5, 8.5],
      [14.5, 7.0],
    ],
    gates: [
      {
        targetLocationId: 'glashalle',
        label: 'Aufzug ins Glasviertel',
        pos: [0, 17.5],
        yaw: Math.PI,
      },
      {
        targetLocationId: 'nebeldock',
        label: 'Lastenaufzug Tiefenkais',
        pos: [16.5, 11],
        yaw: -Math.PI / 2,
      },
    ],
  },

  glasviertel: {
    districtId: 'glasviertel',
    halfSize: 21,
    spawnPos: [0, 12],
    floorColor: '#293542',
    accentColor: '#7fb3c8',
    buildings: [
      {
        id: 'b_glashalle',
        label: 'Glashalle des Rates',
        locationId: 'glashalle',
        x: -9,
        z: -6,
        width: 8.5,
        height: 6.4,
        depth: 6.5,
        wallColor: '#3b4e63',
        roofColor: '#1d2836',
        style: 'glass',
      },
      {
        id: 'b_salon',
        label: 'Salon der Gräfin',
        locationId: 'salon_vermilion',
        x: 9,
        z: -5,
        width: 8.5,
        height: 5.8,
        depth: 6.5,
        wallColor: '#4f2c3f',
        roofColor: '#231622',
        style: 'glass',
      },
    ],
    zones: [
      {
        locationId: 'glashalle',
        center: [-8.5, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [-9.5, 0.5], pose: 'idle', lookYaw: 0.2 },
          { pos: [-5.5, 2.8], pose: 'work', lookYaw: -0.6 },
          { pos: [-11.5, 4.5], pose: 'idle', lookYaw: 0.9 },
        ],
      },
      {
        locationId: 'salon_vermilion',
        center: [8.5, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [8.0, 0.6], pose: 'idle', lookYaw: -0.2 },
          { pos: [11.4, 2.5], pose: 'talk', lookYaw: -0.8 },
          { pos: [6.0, 4.8], pose: 'sit', lookYaw: 0.5 },
        ],
      },
    ],
    inspectableSpots: [
      { inspectableId: 'insp_barken_manifest', pos: [-11.5, -0.5] },
      { inspectableId: 'insp_sternenglas', pos: [7.2, -0.4] },
      { inspectableId: 'insp_maskenball_gefluester', pos: [12.5, 5.2] },
    ],
    benches: [
      { pos: [6.0, 4.8], yaw: 0 },
      { pos: [0, 3.0], yaw: Math.PI },
    ],
    lanterns: [
      [-4.2, -1.0],
      [4.2, -1.0],
      [-12.5, 8.5],
      [12.5, 8.5],
    ],
    gates: [
      {
        targetLocationId: 'zahnradplatz',
        label: 'Abstieg Zahnradgassen',
        pos: [0, 17.5],
        yaw: Math.PI,
      },
      { targetLocationId: 'kuppel', label: 'Turmbahn Observatorium', pos: [0, -17.0], yaw: 0 },
    ],
  },

  tiefenkais: {
    districtId: 'tiefenkais',
    halfSize: 21,
    spawnPos: [0, 12],
    floorColor: '#222d2a',
    accentColor: '#63a388',
    buildings: [
      {
        id: 'b_dock',
        label: 'Lagerhaus Dock 7',
        locationId: 'nebeldock',
        x: -10,
        z: -6,
        width: 8,
        height: 4.4,
        depth: 6,
        wallColor: '#33453f',
        roofColor: '#19221f',
        style: 'dock',
      },
      {
        id: 'b_taverne',
        label: 'Zur Gesunkenen Boje',
        locationId: 'untergrund_taverne',
        x: 9,
        z: -5,
        width: 8,
        height: 4.8,
        depth: 6,
        wallColor: '#453b2f',
        roofColor: '#1f1c18',
        style: 'dock',
      },
    ],
    zones: [
      {
        locationId: 'nebeldock',
        center: [-9, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [-11.0, 1.5], pose: 'work', lookYaw: 0.4 },
          { pos: [-6.5, 4.5], pose: 'idle', lookYaw: -0.6 },
        ],
      },
      {
        locationId: 'untergrund_taverne',
        center: [9, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [7.5, 1.5], pose: 'work', lookYaw: -0.2 },
          { pos: [11.5, 3.0], pose: 'sit', lookYaw: -0.9 },
        ],
      },
    ],
    inspectableSpots: [
      { inspectableId: 'insp_sprengladung', pos: [-12.5, 0.2] },
      { inspectableId: 'insp_krankenakte', pos: [10.8, -0.5] },
    ],
    benches: [
      { pos: [11.5, 3.0], yaw: 0 },
      { pos: [-2.0, 6.0], yaw: Math.PI },
    ],
    lanterns: [
      [-5.0, 0],
      [4.5, 0],
      [-13.0, 9.0],
      [13.0, 9.0],
    ],
    gates: [
      {
        targetLocationId: 'zahnradplatz',
        label: 'Aufzug Zahnradgassen',
        pos: [0, 17.5],
        yaw: Math.PI,
      },
    ],
  },

  observatorium: {
    districtId: 'observatorium',
    halfSize: 21,
    spawnPos: [0, 12],
    floorColor: '#272438',
    accentColor: '#9d8cd6',
    buildings: [
      {
        id: 'b_kuppel',
        label: 'Astrolabium-Kuppel',
        locationId: 'kuppel',
        x: -9,
        z: -6,
        width: 8,
        height: 5.8,
        depth: 7,
        wallColor: '#3c3657',
        roofColor: '#1d1a2d',
        style: 'observatory',
      },
      {
        id: 'b_archivturm',
        label: 'Turm der Berechnungen',
        locationId: 'archivturm',
        x: 9,
        z: -6,
        width: 7.5,
        height: 6.8,
        depth: 6.5,
        wallColor: '#363a52',
        roofColor: '#1a1d2b',
        style: 'observatory',
      },
    ],
    zones: [
      {
        locationId: 'kuppel',
        center: [-8.5, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [-10.0, 1.0], pose: 'work', lookYaw: 0.4 },
          { pos: [-6.0, 4.0], pose: 'idle', lookYaw: -0.7 },
        ],
      },
      {
        locationId: 'archivturm',
        center: [8.5, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [9.2, 0.8], pose: 'idle', lookYaw: -0.2 },
          { pos: [6.4, 3.5], pose: 'work', lookYaw: 0.8 },
        ],
      },
    ],
    inspectableSpots: [
      { inspectableId: 'insp_resonanz_tafel', pos: [-11.5, 0.5] },
      { inspectableId: 'insp_aschmeer_depesche', pos: [11.5, 0.5] },
    ],
    benches: [{ pos: [0, 5], yaw: Math.PI }],
    lanterns: [
      [-4.5, 0.5],
      [4.5, 0.5],
      [-11.5, 8.5],
      [11.5, 8.5],
    ],
    gates: [
      { targetLocationId: 'glashalle', label: 'Abstieg Glasviertel', pos: [0, 17.5], yaw: Math.PI },
      {
        targetLocationId: 'vorhalle_uhrwerk',
        label: 'Brücke ins Uhrwerk',
        pos: [0, -17.0],
        yaw: 0,
      },
    ],
  },

  uhrwerk: {
    districtId: 'uhrwerk',
    halfSize: 21,
    spawnPos: [0, 13],
    floorColor: '#2d1c19',
    accentColor: '#d96b43',
    buildings: [
      {
        id: 'b_vorhalle',
        label: 'Aufzugspylon',
        locationId: 'vorhalle_uhrwerk',
        x: -10,
        z: -6,
        width: 7,
        height: 6.8,
        depth: 6,
        wallColor: '#4d2b22',
        roofColor: '#241411',
        style: 'clockwork',
      },
      {
        id: 'b_herz',
        label: 'Hemmungskammer',
        locationId: 'herz_chronarch',
        x: 9,
        z: -6,
        width: 8,
        height: 7.4,
        depth: 7,
        wallColor: '#5c3124',
        roofColor: '#28140e',
        style: 'clockwork',
      },
    ],
    zones: [
      {
        locationId: 'vorhalle_uhrwerk',
        center: [-8.5, 3],
        radius: 8.5,
        npcSpots: [
          { pos: [-9.5, 1.5], pose: 'work', lookYaw: 0.4 },
          { pos: [-6.0, 4.5], pose: 'idle', lookYaw: -0.5 },
        ],
      },
      {
        locationId: 'herz_chronarch',
        center: [8.5, 3],
        radius: 9.0,
        npcSpots: [
          { pos: [9.0, 0.8], pose: 'idle', lookYaw: -0.2 },
          { pos: [6.0, 3.8], pose: 'idle', lookYaw: 0.7 },
        ],
      },
    ],
    inspectableSpots: [
      { inspectableId: 'insp_aether_anker', pos: [-11.5, 1.0] },
      { inspectableId: 'insp_hemmungsrad', pos: [9.0, 3.2] },
    ],
    benches: [],
    lanterns: [
      [-4.5, 1.0],
      [4.5, 1.0],
      [0, -10.5],
      [0, 10.5],
    ],
    gates: [
      { targetLocationId: 'kuppel', label: 'Rückweg Observatorium', pos: [0, 17.5], yaw: Math.PI },
    ],
  },
};

export function getLayoutForDistrict(districtId: string): DistrictDioramaLayout {
  return DISTRICT_LAYOUTS[districtId] ?? DISTRICT_LAYOUTS.zahnradgassen;
}

export function resolveZoneAtPoint(
  layout: DistrictDioramaLayout,
  x: number,
  z: number,
): string | null {
  let closestId: string | null = null;
  let closestDist = Infinity;
  for (const zone of layout.zones) {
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

/**
 * Generates a clean walkable NavMesh BufferGeometry for three-pathfinding
 * by subdividing the district floor into a grid and omitting cells covered by buildings.
 */
export function buildDistrictNavGeometry(layout: DistrictDioramaLayout): THREE.BufferGeometry {
  const half = layout.halfSize - 1.2;
  const step = 2.0;
  const positions: number[] = [];

  const isBlocked = (cx: number, cz: number): boolean => {
    for (const b of layout.buildings) {
      const margin = 0.65;
      if (
        cx >= b.x - b.width / 2 - margin &&
        cx <= b.x + b.width / 2 + margin &&
        cz >= b.z - b.depth / 2 - margin &&
        cz <= b.z + b.depth / 2 + margin
      ) {
        return true;
      }
    }
    return false;
  };

  for (let x = -half; x < half; x += step) {
    for (let z = -half; z < half; z += step) {
      const cx = x + step * 0.5;
      const cz = z + step * 0.5;
      if (isBlocked(cx, cz)) continue;

      // Two triangles per walkable cell at y = 0
      const x0 = x;
      const x1 = Math.min(half, x + step);
      const z0 = z;
      const z1 = Math.min(half, z + step);

      positions.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}
