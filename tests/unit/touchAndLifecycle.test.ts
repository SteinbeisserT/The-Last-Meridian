import { describe, expect, it } from 'vitest';
import { migrateSavePayload } from '../../src/core/storage';
import { createInitialGameState, gameStore } from '../../src/core/store';

describe('Touch Settings Migration & Lifecycle Auto-Pause', () => {
  it('migrates v1 saves lacking graphicsQuality and touchControls to auto defaults', () => {
    const fallback = createInitialGameState();
    const legacyV1WithoutTouchFields = {
      ...fallback,
      meta: {
        ...fallback.meta,
        hasStarted: true,
        loopCount: 2,
      },
      settings: {
        timeScale: 1.5,
        fontScale: 1.15,
        highContrast: false,
        reduceMotion: true,
        masterVolume: 0.6,
        muted: false,
        showScheduleHints: false,
      },
    };

    const migrated = migrateSavePayload(legacyV1WithoutTouchFields, fallback);
    expect(migrated).not.toBeNull();
    expect(migrated?.settings.timeScale).toBe(1.5);
    expect(migrated?.settings.reduceMotion).toBe(true);
    expect(migrated?.settings.graphicsQuality).toBe('auto');
    expect(migrated?.settings.touchControls).toBe('auto');
  });

  it('supports graphicsQuality and touchControls updates and lifecycle pause', () => {
    gameStore.startNewGame({ name: 'Vesper', gender: 'female' });
    expect(gameStore.getState().meta.hasStarted).toBe(true);
    expect(gameStore.getState().run.isPaused).toBe(false);

    gameStore.updateSettings({ graphicsQuality: 'eco', touchControls: 'always' });
    expect(gameStore.getState().settings.graphicsQuality).toBe('eco');
    expect(gameStore.getState().settings.touchControls).toBe('always');

    const beforeMin = gameStore.getState().run.minutesOfDay;
    gameStore.pauseForLifecycle();
    expect(gameStore.getState().run.isPaused).toBe(true);

    // Time must not advance while paused for lifecycle
    gameStore.advanceTime(15);
    expect(gameStore.getState().run.minutesOfDay).toBe(beforeMin);

    gameStore.setPaused(false);
    expect(gameStore.getState().run.isPaused).toBe(false);
  });
});
