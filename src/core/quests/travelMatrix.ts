import rawLayout from '../../data/world/layout.json';
import districtsData from '../../data/districtsAndLocations.json';

interface ZoneCoord {
  locationId: string;
  districtId: string;
  x: number;
  z: number;
}

const ZONES: ZoneCoord[] = [];
const ZONE_BY_ID = new Map<string, ZoneCoord>();

for (const d of rawLayout.districts) {
  for (const z of d.zones) {
    const item: ZoneCoord = {
      locationId: z.locationId,
      districtId: d.districtId,
      x: z.center[0],
      z: z.center[1],
    };
    ZONES.push(item);
    ZONE_BY_ID.set(item.locationId, item);
  }
}

// Ring graph of perimeter cable cars + central Pendelturm elevator from Observatorium/Glasviertel
const CABLE_EDGES: Array<{ from: string; to: string; minutes: number }> = [];
for (const c of rawLayout.cableCars) {
  CABLE_EDGES.push({ from: c.fromDistrictId, to: c.toDistrictId, minutes: c.travelMinutes });
  CABLE_EDGES.push({ from: c.toDistrictId, to: c.fromDistrictId, minutes: c.travelMinutes });
}
// Uhrwerk central elevator access (connected to all unlocked inner/outer routes via tower lift)
CABLE_EDGES.push({ from: 'zahnradgassen', to: 'uhrwerk', minutes: 14 });
CABLE_EDGES.push({ from: 'uhrwerk', to: 'zahnradgassen', minutes: 14 });
CABLE_EDGES.push({ from: 'glasviertel', to: 'uhrwerk', minutes: 10 });
CABLE_EDGES.push({ from: 'uhrwerk', to: 'glasviertel', minutes: 10 });
CABLE_EDGES.push({ from: 'observatorium', to: 'uhrwerk', minutes: 8 });
CABLE_EDGES.push({ from: 'uhrwerk', to: 'observatorium', minutes: 8 });
CABLE_EDGES.push({ from: 'tiefenkais', to: 'uhrwerk', minutes: 16 });
CABLE_EDGES.push({ from: 'uhrwerk', to: 'tiefenkais', minutes: 16 });

const DISTRICTS_BY_LOC = new Map<string, string>(
  districtsData.locations.map((l) => [l.id, l.districtId]),
);

export function getDistrictTransitionMinutes(fromDistrictId: string, toDistrictId: string): number {
  if (fromDistrictId === toDistrictId) return 0;

  // Dijkstra over the 5 districts using SPEC-WELT-3D cable-car travel times
  const dist = new Map<string, number>([[fromDistrictId, 0]]);
  const queue = [fromDistrictId];

  while (queue.length > 0) {
    queue.sort((a, b) => (dist.get(a) ?? Infinity) - (dist.get(b) ?? Infinity));
    const cur = queue.shift()!;
    const curCost = dist.get(cur) ?? Infinity;
    if (cur === toDistrictId) return curCost;

    for (const edge of CABLE_EDGES) {
      if (edge.from !== cur) continue;
      const alt = curCost + edge.minutes;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        queue.push(edge.to);
      }
    }
  }
  return 20;
}

/**
 * Returns realistic in-game minutes needed to travel from `fromLocationId` to `toLocationId`
 * combining walking speed (approx 3.5–5 m/s scaled to Meridian's 12h clock: ~1 min per 25 m)
 * and cable-car transit times from SPEC-WELT-3D.
 */
export function getTravelMinutes(fromLocationId: string, toLocationId: string): number {
  if (fromLocationId === toLocationId) return 0;
  const fromZone = ZONE_BY_ID.get(fromLocationId);
  const toZone = ZONE_BY_ID.get(toLocationId);
  const fromDistrict = fromZone?.districtId ?? DISTRICTS_BY_LOC.get(fromLocationId);
  const toDistrict = toZone?.districtId ?? DISTRICTS_BY_LOC.get(toLocationId);

  if (!fromDistrict || !toDistrict) return 10;

  if (fromDistrict === toDistrict) {
    if (!fromZone || !toZone) return 4;
    const meters = Math.hypot(fromZone.x - toZone.x, fromZone.z - toZone.z);
    // Vertical elevator between Zeitratssaal (+14m) and Herzkammer (+65m) takes ~6 min
    const verticalPenalty =
      (fromLocationId === 'vorhalle_uhrwerk' && toLocationId === 'herz_chronarch') ||
      (fromLocationId === 'herz_chronarch' && toLocationId === 'vorhalle_uhrwerk')
        ? 5
        : 0;
    return Math.max(2, Math.round(meters / 28) + 2 + verticalPenalty);
  }

  const cableMinutes = getDistrictTransitionMinutes(fromDistrict, toDistrict);
  // Add short walk to/from station
  return cableMinutes + 4;
}

export function getRecommendedDepartureMinutes(
  targetStartMin: number,
  fromLocationId: string,
  toLocationId: string,
): number {
  const travel = getTravelMinutes(fromLocationId, toLocationId);
  return Math.max(360, targetStartMin - travel - 2);
}

export function listAllLocationTravelTimesFrom(fromLocationId: string): Record<string, number> {
  const res: Record<string, number> = {};
  for (const z of ZONES) {
    res[z.locationId] = getTravelMinutes(fromLocationId, z.locationId);
  }
  return res;
}
