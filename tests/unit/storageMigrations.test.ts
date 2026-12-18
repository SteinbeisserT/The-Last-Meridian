import { describe, expect, it } from 'vitest';
import {
  exportSaveJson,
  importSaveJson,
  inspectAutosave,
  listSaveSlots,
  listValidBackupSlots,
  loadGameFromSlot,
  loadStandaloneSettings,
  migrateSavePayload,
  saveGameToSlot,
  saveStandaloneSettings,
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

  it('detects corrupted autosaves and lists valid backup slots', () => {
    const storage = createMemoryStorage();
    const fallback = createInitialGameState();

    // Fresh storage -> not present, not corrupted
    const fresh = inspectAutosave(fallback, storage);
    expect(fresh.exists).toBe(false);
    expect(fresh.corrupted).toBe(false);

    // Save a valid manual backup slot
    const validState = createInitialGameState({ name: 'Elena', gender: 'female' }, true);
    validState.meta.loopCount = 5;
    saveGameToSlot('slot_1', 'Backup 1', validState, 'Glashalle', storage);

    // Write corrupted JSON into autosave key
    storage.setItem('meridian_save_v1_autosave', '{broken_json');
    const broken = inspectAutosave(fallback, storage);
    expect(broken.exists).toBe(true);
    expect(broken.valid).toBe(false);
    expect(broken.corrupted).toBe(true);

    const backups = listValidBackupSlots(fallback, storage);
    expect(backups).toHaveLength(1);
    expect(backups[0]?.slotId).toBe('slot_1');
  });

  it('persists standalone settings cleanly across menu sessions', () => {
    const storage = createMemoryStorage();
    const defaults = createInitialGameState().settings;
    saveStandaloneSettings({ ...defaults, muted: true, fontScale: 1.15 }, storage);
    const loaded = loadStandaloneSettings(defaults, storage);
    expect(loaded.muted).toBe(true);
    expect(loaded.fontScale).toBe(1.15);
  });
});

