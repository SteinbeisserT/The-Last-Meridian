import { createPendelturm, createSkyChronarch } from '../../src/procgen/architecture';
import { describe, expect, it } from 'vitest';
import { WORLD_BUNDLE } from '../../src/data/world';
import {
  buildDistrictNavGeometry,
  DISTRICT_LAYOUTS,
  getActiveDeckY,
  getDistrictDressing,
  getLayoutForDistrict,
  resolveZoneAtPoint,
  WORLD_LAYOUT,
} from '../../src/world/worldLayout';

describe('3D diorama world layouts (SPEC-WELT-3D)', () => {
  it('validates global circular city, chronarch, tower, keel, and cable car geometry', () => {
    expect(WORLD_LAYOUT.cityRadius).toBe(190);
    expect(WORLD_LAYOUT.undersideY).toBe(-25);
    expect(WORLD_LAYOUT.chronarch.center).toEqual([0, 430, 0]);
    expect(WORLD_LAYOUT.chronarch.radius).toBe(150);
    expect(WORLD_LAYOUT.chronarch.pendulumLength).toBe(190);
    expect(WORLD_LAYOUT.keel.chainCount).toBe(12);
    expect(WORLD_LAYOUT.keel.brokenChainNumber).toBe(7);
    expect(WORLD_LAYOUT.keel.brokenChainAngleDeg).toBe(37);
    expect(WORLD_LAYOUT.keel.buoyancyCount).toBe(6);
    expect(WORLD_LAYOUT.cableCars.map((c) => c.travelMinutes)).toEqual([12, 15, 40, 15]);

    const stubTex = { isTexture: true, dispose: () => {} };
    const dummyTex = {
      chronarchDial: stubTex,
      toonGradient: stubTex,
      paperGrain: stubTex,
      terraceCobble: stubTex,
      dispose: () => {},
    } as unknown as Parameters<typeof createSkyChronarch>[1];
    const chronarch = createSkyChronarch(WORLD_LAYOUT.chronarch, dummyTex);
    expect(chronarch.pendulumPivot.children.length).toBe(0);
    chronarch.dispose();

    const tower = createPendelturm(WORLD_LAYOUT.tower, dummyTex);
    expect(tower.towerPendulum.children.length).toBeGreaterThanOrEqual(2);
    tower.dispose();
  });

  it('provides a valid terraced 3D layout for every district and location', () => {
    expect(DISTRICT_LAYOUTS.zahnradgassen.deckY).toBe(0);
    expect(DISTRICT_LAYOUTS.glasviertel.deckY).toBe(14);
    expect(DISTRICT_LAYOUTS.observatorium.deckY).toBe(30);
    expect(DISTRICT_LAYOUTS.tiefenkais.deckY).toBe(-8);
    expect(DISTRICT_LAYOUTS.uhrwerk.deckY).toBe(14);
    expect(getActiveDeckY(DISTRICT_LAYOUTS.uhrwerk, 'vorhalle_uhrwerk')).toBe(14);
    expect(getActiveDeckY(DISTRICT_LAYOUTS.uhrwerk, 'herz_chronarch')).toBe(65);

    for (const district of WORLD_BUNDLE.districts) {
      const layout = getLayoutForDistrict(district.id);
      expect(layout.districtId).toBe(district.id);
      expect(layout.outerRadius).toBeGreaterThanOrEqual(45);

      const districtLocations = WORLD_BUNDLE.locations.filter((l) => l.districtId === district.id);
      for (const loc of districtLocations) {
        const zone = layout.zones.find((z) => z.locationId === loc.id);
        expect(zone).toBeDefined();
        expect(zone!.npcSpots.length).toBeGreaterThanOrEqual(2);

        for (const insp of loc.inspectables) {
          const spot = layout.inspectableSpots.find((s) => s.inspectableId === insp.id);
          expect(spot).toBeDefined();
        }
      }
    }
  });

  it('resolves location zones by schematic coordinates, populates dressing, and generates navmesh', () => {
    const layout = DISTRICT_LAYOUTS.zahnradgassen;
    expect(resolveZoneAtPoint(layout, -65, 74)).toBe('werkstatt');
    expect(resolveZoneAtPoint(layout, -95, 85)).toBe('zahnradplatz');
    expect(resolveZoneAtPoint(layout, -124, 96)).toBe('giesserei');

    for (const dist of WORLD_LAYOUT.districts) {
      if (dist.sector !== 'CENTER') {
        const dressing = getDistrictDressing(dist);
        expect(dressing.secondaryBuildings.length).toBeGreaterThanOrEqual(6);
        expect(dressing.props.length).toBeGreaterThanOrEqual(10);
        expect(dressing.roads.length).toBeGreaterThanOrEqual(2);
        for (const p of dressing.props) {
          expect(Math.hypot(p.x - dist.spawnPos[0], p.z - dist.spawnPos[1])).toBeGreaterThan(4);
        }
      }

      const firstLoc = dist.zones[0]?.locationId;
      const navGeo = buildDistrictNavGeometry(dist, firstLoc);
      const posAttr = navGeo.getAttribute('position');
      expect(posAttr.count).toBeGreaterThan(100);
      navGeo.dispose();
    }
  });
});
