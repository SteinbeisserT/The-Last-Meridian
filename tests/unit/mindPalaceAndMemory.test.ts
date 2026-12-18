import { describe, expect, it } from 'vitest';
import { createInitialGameState, WORLD_INDEX } from '../../src/core/store';
import { WORLD_BUNDLE } from '../../src/data/world';
import {
  anchorFactInState,
  applyMemoryDecayOnReset,
  attemptDeduction,
  grantFactToState,
} from '../../src/systems/mindPalaceEngine';

describe('Mind Palace & Memory Decay', () => {
  it('combines matching clues into a permanent conclusion (S01)', () => {
    let state = createInitialGameState();
    state = grantFactToState(state, WORLD_INDEX.factsById['F004']);
    state = grantFactToState(state, WORLD_INDEX.factsById['F006']);

    const res = attemptDeduction(
      state,
      'F004',
      'F006',
      WORLD_BUNDLE.deductions,
      WORLD_INDEX.factsById,
    );

    expect(res.matchedDeduction?.id).toBe('S01');
    expect(res.nextState.meta.knownFacts['F094']).toBeDefined();
    expect(res.nextState.meta.discoveredDeductions).toContain('S01');
  });

  it('decays unanchored clues across resets while preserving anchored facts', () => {
    let state = createInitialGameState();
    state = grantFactToState(state, WORLD_INDEX.factsById['F004']);
    state = grantFactToState(state, WORLD_INDEX.factsById['F006']);

    // Anchor one of them
    const anchored = anchorFactInState(state, 'F004', WORLD_INDEX.factsById);
    expect(anchored.success).toBe(true);
    state = anchored.nextState;

    // Reset 1: stability drops from 2 -> 1 for unanchored fact
    const r1 = applyMemoryDecayOnReset(state, WORLD_INDEX.factsById);
    expect(r1.nextState.meta.knownFacts['F006']?.stability).toBe(1);
    expect(r1.nextState.meta.knownFacts['F004']?.anchored).toBe(true);

    // Reset 2: unanchored fact fades away!
    const r2 = applyMemoryDecayOnReset(r1.nextState, WORLD_INDEX.factsById);
    expect(r2.fadedFactIds).toContain('F006');
    expect(r2.nextState.meta.knownFacts['F006']).toBeUndefined();
    expect(r2.nextState.meta.knownFacts['F004']).toBeDefined();
    expect(r2.nextState.meta.knownFacts['F001']).toBeDefined();
  });

  it('tracks newFactsCount and trustGainedCount in lastResetReport', () => {
    let state = createInitialGameState();
    state = grantFactToState(state, WORLD_INDEX.factsById['F004']);
    state = grantFactToState(state, WORLD_INDEX.factsById['F006']);
    state.run.trustGainedCount = 3;

    expect(state.run.factsGainedCount).toBe(2);
    const reset = applyMemoryDecayOnReset(state, WORLD_INDEX.factsById);
    expect(reset.nextState.meta.lastResetReport?.newFactsCount).toBe(2);
    expect(reset.nextState.meta.lastResetReport?.trustGainedCount).toBe(3);
  });
});

