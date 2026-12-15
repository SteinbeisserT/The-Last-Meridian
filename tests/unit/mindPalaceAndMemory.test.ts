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
  it('combines matching clues into a permanent conclusion', () => {
    let state = createInitialGameState();
    state = grantFactToState(state, WORLD_INDEX.factsById['fakt_bolzen_auftrag']);
    state = grantFactToState(state, WORLD_INDEX.factsById['fakt_bote_glasviertel']);

    const res = attemptDeduction(
      state,
      'fakt_bolzen_auftrag',
      'fakt_bote_glasviertel',
      WORLD_BUNDLE.deductions,
      WORLD_INDEX.factsById,
    );

    expect(res.matchedDeduction?.id).toBe('ded_sabotage_spur');
    expect(res.nextState.meta.knownFacts['fakt_sabotage_netzwerk']).toBeDefined();
    expect(res.nextState.meta.discoveredDeductions).toContain('ded_sabotage_spur');
  });

  it('decays unanchored clues across resets while preserving anchored facts', () => {
    let state = createInitialGameState();
    state = grantFactToState(state, WORLD_INDEX.factsById['fakt_bolzen_auftrag']);
    state = grantFactToState(state, WORLD_INDEX.factsById['fakt_bote_glasviertel']);

    // Anchor one of them
    const anchored = anchorFactInState(state, 'fakt_bolzen_auftrag', WORLD_INDEX.factsById);
    expect(anchored.success).toBe(true);
    state = anchored.nextState;

    // Reset 1: stability drops from 2 -> 1 for unanchored fact
    const r1 = applyMemoryDecayOnReset(state, WORLD_INDEX.factsById);
    expect(r1.nextState.meta.knownFacts['fakt_bote_glasviertel']?.stability).toBe(1);
    expect(r1.nextState.meta.knownFacts['fakt_bolzen_auftrag']?.anchored).toBe(true);

    // Reset 2: unanchored fact fades away!
    const r2 = applyMemoryDecayOnReset(r1.nextState, WORLD_INDEX.factsById);
    expect(r2.fadedFactIds).toContain('fakt_bote_glasviertel');
    expect(r2.nextState.meta.knownFacts['fakt_bote_glasviertel']).toBeUndefined();
    expect(r2.nextState.meta.knownFacts['fakt_bolzen_auftrag']).toBeDefined();
    expect(r2.nextState.meta.knownFacts['fakt_taschenuhr']).toBeDefined();
  });
});
