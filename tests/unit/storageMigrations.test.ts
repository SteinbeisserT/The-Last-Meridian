import { describe, expect, it } from 'vitest';
import {
  exportSaveJson,
  importSaveJson,
  listSaveSlots,
  loadGameFromSlot,
  migrateSavePayload,
  saveGameToSlot,
  type StorageLike,
} from '../../src/core/storage';
import { createInitialGameState } from '../../src/core/store';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('Save Storage & Migrations', () => {
  it('saves, lists, and loads multiple slots', () => {
    const storage = createMemoryStorage();
    const state = createInitialGameState({ name: 'Clara', gender: 'female' }, true);
    state.meta.loopCount = 3;
    state.run.minutesOfDay = 645;

    const saved = saveGameToSlot('slot_1', 'Teststand', state, 'Zahnradplatz', storage);
    expect(saved).toBe(true);

    const slots = listSaveSlots(storage);
    expect(slots).toHaveLength(1);
    expect(slots[0]?.loopCount).toBe(3);

    const loaded = loadGameFromSlot('slot_1', createInitialGameState(), storage);
    expect(loaded?.meta.player.name).toBe('Clara');
    expect(loaded?.meta.loopCount).toBe(3);
    expect(loaded?.run.minutesOfDay).toBe(645);
  });

  it('migrates legacy v0 payloads to v1 and validates JSON import/export', () => {
    const fallback = createInitialGameState();
    const migrated = migrateSavePayload(
      {
        version: 0,
        meta: { loopCount: 4, hasStarted: true },
        run: { minutesOfDay: 500 },
      },
      fallback,
    );

    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(1);
    expect(migrated?.meta.loopCount).toBe(4);
    expect(migrated?.run.minutesOfDay).toBe(500);

    const exported = exportSaveJson(migrated!);
    const reimported = importSaveJson(exported, fallback);
    expect(reimported?.meta.loopCount).toBe(4);

    expect(importSaveJson('{invalid-json', fallback)).toBeNull();
  });
});
