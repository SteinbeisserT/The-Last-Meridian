import { describe, expect, it } from 'vitest';
import { evaluateCondition } from '../../src/core/conditions';
import { createInitialGameState } from '../../src/core/store';
import { WORLD_BUNDLE } from '../../src/data/world';
import { getNpcsAtLocation, resolveNpcScheduleSlot } from '../../src/systems/scheduleEngine';

describe('Schedule Engine & Knowledge Gating', () => {
  it('places NPCs according to time of day and supports dynamic overrides', () => {
    const state = createInitialGameState();
    const martha = WORLD_BUNDLE.npcs.find((n) => n.id === 'martha')!;

    // At 08:00 (480) Martha is in the foundry
    state.run.minutesOfDay = 480;
    expect(resolveNpcScheduleSlot(martha, state)?.locationId).toBe('giesserei');

    // At 12:30 (750) Martha drinks Schwarzbier at Zahnradplatz
    state.run.minutesOfDay = 750;
    expect(resolveNpcScheduleSlot(martha, state)?.locationId).toBe('zahnradplatz');

    // At 14:00 (840) normally in giesserei, unless flag_martha_hilft moves her to werkstatt
    state.run.minutesOfDay = 840;
    expect(resolveNpcScheduleSlot(martha, state)?.locationId).toBe('giesserei');

    state.run.flags.push('flag_martha_hilft');
    expect(resolveNpcScheduleSlot(martha, state)?.locationId).toBe('werkstatt');
  });

  it('evaluates fact gating, time range, and multi-NPC trust thresholds', () => {
    const state = createInitialGameState();

    expect(
      evaluateCondition({ requiresFacts: ['fakt_taschenuhr'], timeRange: [360, 400] }, state),
    ).toBe(true);

    expect(evaluateCondition({ requiresFacts: ['fakt_offene_hemmung_theorie'] }, state)).toBe(
      false,
    );

    state.meta.npcTrust['martha'] = 3;
    state.meta.npcTrust['isolde'] = 3;
    state.meta.npcTrust['clara'] = 3;

    expect(
      evaluateCondition(
        {
          minTrustedCount: {
            npcIds: ['martha', 'isolde', 'clara', 'nadia', 'helena'],
            threshold: 3,
            count: 3,
          },
        },
        state,
      ),
    ).toBe(true);

    const npcsAtWerkstatt = getNpcsAtLocation(WORLD_BUNDLE.npcs, 'werkstatt', state);
    expect(npcsAtWerkstatt.some((entry) => entry.npc.id === 'pip')).toBe(true);
  });
});
