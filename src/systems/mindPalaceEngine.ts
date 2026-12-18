import type { Deduction, Fact, GameState } from '../core/types';

export interface LoopDecayResult {
  nextState: GameState;
  fadedFactIds: string[];
  preservedFactIds: string[];
}

export function grantFactToState(state: GameState, fact: Fact): GameState {
  if (state.meta.knownFacts[fact.id]) {
    return state;
  }

  const nextKnown = {
    ...state.meta.knownFacts,
    [fact.id]: {
      discoveredLoop: state.meta.loopCount,
      stability: fact.decayLoops === 0 ? 999 : fact.decayLoops,
      anchored: fact.decayLoops === 0,
    },
  };

  // Assign deterministic non-overlapping board position if new
  const existingCount = Object.keys(state.meta.boardPositions).length;
  const col = existingCount % 4;
  const row = Math.floor(existingCount / 4);
  const nextPos = state.meta.boardPositions[fact.id] ?? {
    x: 40 + col * 304,
    y: 40 + row * 196,
  };

  return {
    ...state,
    run: {
      ...state.run,
      factsGainedCount: (state.run.factsGainedCount ?? 0) + 1,
    },
    meta: {
      ...state.meta,
      knownFacts: nextKnown,
      fadedFactIds: state.meta.fadedFactIds.filter((id) => id !== fact.id),
      boardPositions: {
        ...state.meta.boardPositions,
        [fact.id]: nextPos,
      },
    },
  };
}

export function anchorFactInState(
  state: GameState,
  factId: string,
  factsById: Record<string, Fact>,
  freeAnchor = false,
): { nextState: GameState; success: boolean; reason?: string } {
  const fact = factsById[factId];
  const known = state.meta.knownFacts[factId];
  if (!fact || !known) {
    return { nextState: state, success: false, reason: 'Erkenntnis nicht bekannt.' };
  }
  if (known.anchored) {
    return { nextState: state, success: false, reason: 'Bereits dauerhaft verankert.' };
  }
  if (!fact.anchorable) {
    return { nextState: state, success: false, reason: 'Kann nicht verankert werden.' };
  }
  if (!freeAnchor && state.run.anchorChargesUsedToday >= state.run.anchorChargesMaxPerLoop) {
    return {
      nextState: state,
      success: false,
      reason: 'Alle Anker-Ladungen dieser Schleife aufgebraucht.',
    };
  }

  return {
    success: true,
    nextState: {
      ...state,
      run: {
        ...state.run,
        anchorChargesUsedToday: freeAnchor
          ? state.run.anchorChargesUsedToday
          : state.run.anchorChargesUsedToday + 1,
      },
      meta: {
        ...state.meta,
        knownFacts: {
          ...state.meta.knownFacts,
          [factId]: {
            ...known,
            anchored: true,
            stability: 999,
          },
        },
      },
    },
  };
}

/**
 * Attempts to combine two fact IDs in the Mind Palace.
 */
export function attemptDeduction(
  state: GameState,
  factIdA: string,
  factIdB: string,
  deductions: Deduction[],
  factsById: Record<string, Fact>,
): {
  nextState: GameState;
  matchedDeduction: Deduction | null;
  alreadyDiscovered: boolean;
} {
  if (factIdA === factIdB) {
    return { nextState: state, matchedDeduction: null, alreadyDiscovered: false };
  }

  if (!state.meta.knownFacts[factIdA] || !state.meta.knownFacts[factIdB]) {
    return { nextState: state, matchedDeduction: null, alreadyDiscovered: false };
  }

  const matched = deductions.find((d) => {
    const [r1, r2] = d.requiredFacts;
    return (r1 === factIdA && r2 === factIdB) || (r1 === factIdB && r2 === factIdA);
  });

  if (!matched) {
    return { nextState: state, matchedDeduction: null, alreadyDiscovered: false };
  }

  const alreadyDiscovered = state.meta.discoveredDeductions.includes(matched.id);
  const resultFact = factsById[matched.resultFactId];
  let nextState = state;
  if (resultFact) {
    nextState = grantFactToState(nextState, resultFact);
  }
  if (!alreadyDiscovered) {
    nextState = {
      ...nextState,
      meta: {
        ...nextState.meta,
        discoveredDeductions: [...nextState.meta.discoveredDeductions, matched.id],
      },
    };
  }

  return { nextState, matchedDeduction: matched, alreadyDiscovered };
}

/**
 * Applies memory decay to unanchored facts at the end of a loop (18:00 reset).
 */
export function applyMemoryDecayOnReset(
  state: GameState,
  factsById: Record<string, Fact>,
): LoopDecayResult {
  const nextKnownFacts: GameState['meta']['knownFacts'] = {};
  const fadedFactIds: string[] = [];
  const preservedFactIds: string[] = [];

  for (const [factId, entry] of Object.entries(state.meta.knownFacts)) {
    const def = factsById[factId];
    if (!def) continue;

    if (entry.anchored || def.decayLoops === 0) {
      nextKnownFacts[factId] = entry;
      preservedFactIds.push(factId);
      continue;
    }

    const nextStability = entry.stability - 1;
    if (nextStability <= 0) {
      fadedFactIds.push(factId);
    } else {
      nextKnownFacts[factId] = {
        ...entry,
        stability: nextStability,
      };
      preservedFactIds.push(factId);
    }
  }

  const mergedFaded = Array.from(new Set([...state.meta.fadedFactIds, ...fadedFactIds]));

  const nextState: GameState = {
    ...state,
    meta: {
      ...state.meta,
      knownFacts: nextKnownFacts,
      fadedFactIds: mergedFaded,
      lastResetReport: {
        loopEnded: state.meta.loopCount,
        fadedFacts: fadedFactIds,
        preservedFacts: preservedFactIds,
        newFactsCount: state.run.factsGainedCount ?? 0,
        trustGainedCount: state.run.trustGainedCount ?? 0,
      },
    },
  };

  return { nextState, fadedFactIds, preservedFactIds };
}
