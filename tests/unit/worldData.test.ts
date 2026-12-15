import { describe, expect, it } from 'vitest';
import { WORLD_BUNDLE } from '../../src/data/world';

describe('World Data Integrity', () => {
  it('contains 5 districts, >= 15 named NPCs, and >= 5 endings', () => {
    expect(WORLD_BUNDLE.districts.length).toBe(5);
    expect(WORLD_BUNDLE.npcs.length).toBeGreaterThanOrEqual(15);
    expect(WORLD_BUNDLE.endings.length).toBeGreaterThanOrEqual(5);
  });

  it('resolves all NPC schedules, dialogs, and deductions cleanly', () => {
    const locationIds = new Set(WORLD_BUNDLE.locations.map((l) => l.id));
    const factIds = new Set(WORLD_BUNDLE.facts.map((f) => f.id));

    for (const npc of WORLD_BUNDLE.npcs) {
      expect(WORLD_BUNDLE.dialogs[npc.rootDialogId]).toBeDefined();
      for (const slot of npc.schedule) {
        expect(locationIds.has(slot.locationId)).toBe(true);
        expect(slot.startMin).toBeLessThan(slot.endMin);
      }
    }

    for (const graph of Object.values(WORLD_BUNDLE.dialogs)) {
      for (const entryId of graph.entryNodes) {
        expect(graph.nodes[entryId]).toBeDefined();
      }
      for (const node of Object.values(graph.nodes)) {
        for (const choice of node.choices) {
          if (choice.nextNodeId) {
            expect(graph.nodes[choice.nextNodeId]).toBeDefined();
          }
        }
      }
    }

    for (const ded of WORLD_BUNDLE.deductions) {
      expect(factIds.has(ded.requiredFacts[0])).toBe(true);
      expect(factIds.has(ded.requiredFacts[1])).toBe(true);
      expect(factIds.has(ded.resultFactId)).toBe(true);
    }
  });
});
