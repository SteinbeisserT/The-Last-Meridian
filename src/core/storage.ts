import { SaveGameV1Schema } from './schemas';
import type { GameState, SaveSlotMeta } from './types';

export const CURRENT_SAVE_VERSION = 1;
const STORAGE_PREFIX = 'meridian_save_v1_';
const ACTIVE_SLOT_KEY = 'meridian_active_slot';
const SLOTS_INDEX_KEY = 'meridian_save_slots';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Migrates older or partial save payloads up to CURRENT_SAVE_VERSION.
 */
export function migrateSavePayload(raw: unknown, fallbackState: GameState): GameState | null {
  if (!raw || typeof raw !== 'object') return null;

  const candidate = raw as Record<string, unknown>;
  const version = typeof candidate.version === 'number' ? candidate.version : 0;

  if (version === 0) {
    // Legacy v0 structure migration: preserve knownFacts / player / loopCount if present
    const legacyMeta = (candidate.meta ?? {}) as Record<string, unknown>;
    const legacyRun = (candidate.run ?? {}) as Record<string, unknown>;
    const migrated: GameState = {
      ...fallbackState,
      version: 1,
      meta: {
        ...fallbackState.meta,
        loopCount: typeof legacyMeta.loopCount === 'number' ? legacyMeta.loopCount : 1,
        hasStarted: Boolean(legacyMeta.hasStarted ?? true),
      },
      run: {
        ...fallbackState.run,
        minutesOfDay:
          typeof legacyRun.minutesOfDay === 'number'
            ? legacyRun.minutesOfDay
            : fallbackState.run.minutesOfDay,
      },
    };
    const checked = SaveGameV1Schema.safeParse(migrated);
    return checked.success ? checked.data : null;
  }

  if (version === 1) {
    const checked = SaveGameV1Schema.safeParse(raw);
    return checked.success ? checked.data : null;
  }

  return null;
}

export function listSaveSlots(storage: StorageLike | null = getDefaultStorage()): SaveSlotMeta[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SLOTS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SaveSlotMeta[]) : [];
  } catch {
    return [];
  }
}

export function saveGameToSlot(
  slotId: string,
  label: string,
  state: GameState,
  locationName: string,
  storage: StorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    const payload = JSON.stringify(state);
    storage.setItem(`${STORAGE_PREFIX}${slotId}`, payload);
    storage.setItem(ACTIVE_SLOT_KEY, slotId);

    const slots = listSaveSlots(storage).filter((s) => s.slotId !== slotId);
    slots.unshift({
      slotId,
      label,
      savedAt: new Date().toISOString(),
      loopCount: state.meta.loopCount,
      minutesOfDay: state.run.minutesOfDay,
      locationName,
      factsCount: Object.keys(state.meta.knownFacts).length,
    });
    storage.setItem(SLOTS_INDEX_KEY, JSON.stringify(slots.slice(0, 8)));
    return true;
  } catch {
    return false;
  }
}

export function loadGameFromSlot(
  slotId: string,
  fallbackState: GameState,
  storage: StorageLike | null = getDefaultStorage(),
): GameState | null {
  if (!storage) return null;
  try {
    const rawText = storage.getItem(`${STORAGE_PREFIX}${slotId}`);
    if (!rawText) return null;
    const rawJson = JSON.parse(rawText) as unknown;
    return migrateSavePayload(rawJson, fallbackState);
  } catch {
    return null;
  }
}

export function deleteSaveSlot(
  slotId: string,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  storage.removeItem(`${STORAGE_PREFIX}${slotId}`);
  const slots = listSaveSlots(storage).filter((s) => s.slotId !== slotId);
  storage.setItem(SLOTS_INDEX_KEY, JSON.stringify(slots));
}

export function getLastActiveSlotId(storage: StorageLike | null = getDefaultStorage()): string {
  if (!storage) return 'autosave';
  return storage.getItem(ACTIVE_SLOT_KEY) || 'autosave';
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSaveJson(jsonText: string, fallbackState: GameState): GameState | null {
  try {
    const parsed = JSON.parse(jsonText) as unknown;
    return migrateSavePayload(parsed, fallbackState);
  } catch {
    return null;
  }
}

export interface AutosaveInspection {
  exists: boolean;
  valid: boolean;
  corrupted: boolean;
  state: GameState | null;
  meta: SaveSlotMeta | null;
}

export function inspectAutosave(
  fallbackState: GameState,
  storage: StorageLike | null = getDefaultStorage(),
): AutosaveInspection {
  if (!storage) {
    return { exists: false, valid: false, corrupted: false, state: null, meta: null };
  }
  const slotMeta = listSaveSlots(storage).find((s) => s.slotId === 'autosave') ?? null;
  const rawText = storage.getItem(`${STORAGE_PREFIX}autosave`);
  if (!rawText) {
    if (slotMeta) {
      return { exists: true, valid: false, corrupted: true, state: null, meta: slotMeta };
    }
    return { exists: false, valid: false, corrupted: false, state: null, meta: null };
  }
  try {
    const parsed = JSON.parse(rawText) as unknown;
    const migrated = migrateSavePayload(parsed, fallbackState);
    if (!migrated) {
      return { exists: true, valid: false, corrupted: true, state: null, meta: slotMeta };
    }
    if (!migrated.meta.hasStarted) {
      return { exists: false, valid: false, corrupted: false, state: null, meta: slotMeta };
    }
    return { exists: true, valid: true, corrupted: false, state: migrated, meta: slotMeta };
  } catch {
    return { exists: true, valid: false, corrupted: true, state: null, meta: slotMeta };
  }
}

export function listValidBackupSlots(
  fallbackState: GameState,
  storage: StorageLike | null = getDefaultStorage(),
): SaveSlotMeta[] {
  if (!storage) return [];
  return listSaveSlots(storage).filter((slot) => {
    if (slot.slotId === 'autosave') return false;
    const loaded = loadGameFromSlot(slot.slotId, fallbackState, storage);
    return Boolean(loaded && loaded.meta.hasStarted);
  });
}

const STANDALONE_SETTINGS_KEY = 'meridian_settings_v1';

export function saveStandaloneSettings(
  settings: GameState['settings'],
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STANDALONE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota failures for preferences
  }
}

export function loadStandaloneSettings(
  fallback: GameState['settings'],
  storage: StorageLike | null = getDefaultStorage(),
): GameState['settings'] {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(STANDALONE_SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameState['settings']>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}
