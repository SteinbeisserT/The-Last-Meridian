import { describe, expect, it } from 'vitest';
import { WORLD_BUNDLE } from '../../src/data/world';
import {
  buildDistrictNavGeometry,
  DISTRICT_LAYOUTS,
  getLayoutForDistrict,
  resolveZoneAtPoint,
} from '../../src/world/worldLayout';

describe('3D diorama world layouts', () => {
  it('provides a valid 3D layout for every district and location', () => {
    for (const district of WORLD_BUNDLE.districts) {
      const layout = getLayoutForDistrict(district.id);
      expect(layout.districtId).toBe(district.id);
      expect(layout.halfSize).toBeGreaterThanOrEqual(15);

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

  it('resolves location zones by coordinates and generates non-empty navmesh geometry', () => {
    const layout = DISTRICT_LAYOUTS.zahnradgassen;
    expect(resolveZoneAtPoint(layout, -11, 2)).toBe('werkstatt');
    expect(resolveZoneAtPoint(layout, 0, 3)).toBe('zahnradplatz');
    expect(resolveZoneAtPoint(layout, 11, 3)).toBe('giesserei');

    const navGeo = buildDistrictNavGeometry(layout);
    const posAttr = navGeo.getAttribute('position');
    expect(posAttr.count).toBeGreaterThan(100);
    navGeo.dispose();
  });
});
