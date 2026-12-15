import type { Condition, GameState } from './types';

export function hasKnownFact(state: GameState, factId: string): boolean {
  return Boolean(state.meta.knownFacts[factId]);
}

export function evaluateCondition(condition: Condition | undefined, state: GameState): boolean {
  if (!condition) return true;

  if (condition.requiresFacts) {
    for (const factId of condition.requiresFacts) {
      if (!hasKnownFact(state, factId)) return false;
    }
  }

  if (condition.forbiddenFacts) {
    for (const factId of condition.forbiddenFacts) {
      if (hasKnownFact(state, factId)) return false;
    }
  }

  if (condition.requiresFlags) {
    for (const flag of condition.requiresFlags) {
      if (!state.run.flags.includes(flag)) return false;
    }
  }

  if (condition.forbiddenFlags) {
    for (const flag of condition.forbiddenFlags) {
      if (state.run.flags.includes(flag)) return false;
    }
  }

  if (condition.minTrust) {
    for (const [npcId, required] of Object.entries(condition.minTrust)) {
      const current = state.meta.npcTrust[npcId] ?? 0;
      if (current < required) return false;
    }
  }

  if (condition.timeRange) {
    const [start, end] = condition.timeRange;
    if (state.run.minutesOfDay < start || state.run.minutesOfDay > end) {
      return false;
    }
  }

  if (condition.minLoop !== undefined && state.meta.loopCount < condition.minLoop) {
    return false;
  }

  if (condition.minTrustedCount) {
    const { npcIds, threshold, count } = condition.minTrustedCount;
    let matched = 0;
    for (const npcId of npcIds) {
      if ((state.meta.npcTrust[npcId] ?? 0) >= threshold) {
        matched += 1;
      }
    }
    if (matched < count) return false;
  }

  return true;
}
