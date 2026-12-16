import { describe, expect, it } from 'vitest';
import { evaluateCondition } from '../../src/core/conditions';
import { createInitialGameState } from '../../src/core/store';
import { WORLD_BUNDLE } from '../../src/data/world';
import { getNpcsAtLocation, resolveNpcScheduleSlot } from '../../src/systems/scheduleEngine';

describe('Schedule Engine & Knowledge Gating', () => {
  it('places NPCs according to time of day and supports dynamic overrides', () => {
    const state = createInitialGameState();
    const brun = WORLD_BUNDLE.npcs.find((n) => n.id === 'brun')!;

    // At 08:00 (480) Brun is in the foundry
    state.run.minutesOfDay = 480;
    expect(resolveNpcScheduleSlot(brun, state)?.locationId).toBe('giesserei');

    // At 09:40 (580) Brun delivers the Seventh Link at Zahnradplatz
    state.run.minutesOfDay = 580;
    expect(resolveNpcScheduleSlot(brun, state)?.locationId).toBe('zahnradplatz');

    // At 13:30 (810) Brun drinks dark beer at Zahnradplatz
    state.run.minutesOfDay = 810;
    expect(resolveNpcScheduleSlot(brun, state)?.locationId).toBe('zahnradplatz');

    // At 16:00 (960) normally in giesserei, unless flag_brun_gerettet moves her to werkstatt
    state.run.minutesOfDay = 960;
    expect(resolveNpcScheduleSlot(brun, state)?.locationId).toBe('giesserei');

    state.run.flags.push('flag_brun_gerettet');
    expect(resolveNpcScheduleSlot(brun, state)?.locationId).toBe('werkstatt');
  });

  it('evaluates fact gating, time range, and multi-NPC trust thresholds', () => {
    const state = createInitialGameState();

    expect(evaluateCondition({ requiresFacts: ['F001'], timeRange: [360, 400] }, state)).toBe(true);

    expect(evaluateCondition({ requiresFacts: ['F051'] }, state)).toBe(false);

    state.meta.npcTrust['brun'] = 3;
    state.meta.npcTrust['isolde'] = 3;
    state.meta.npcTrust['cato'] = 3;

    expect(
      evaluateCondition(
        {
          minTrustedCount: {
            npcIds: ['brun', 'pip', 'mathilde', 'isolde', 'cato', 'edda', 'lenore'],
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
