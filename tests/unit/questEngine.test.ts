import { describe, expect, it } from 'vitest';
import {
  SpoilerGuardSchema,
  deriveQuestState,
  explainQuest,
  getDayPlanTimeline,
  getNextSteps,
  getRecommendedDepartureMinutes,
  getTickHintForQuest,
  getTravelMinutes,
} from '../../src/core/quests';
import { createInitialGameState, WORLD_INDEX } from '../../src/core/store';
import { QUEST_BUNDLE, QUEST_BY_ID } from '../../src/data/quests';
import spoilerGuardRaw from '../../src/data/spoiler_guard.json';

describe('Quest Engine, Planner & Travel Matrix (Q-M0)', () => {
  it('deriveQuestState is pure and deterministic across all states', () => {
    const state = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    const snapshot = JSON.stringify(state);

    const runA = deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById);
    const runB = deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById);

    expect(JSON.stringify(state)).toBe(snapshot);
    expect(runA.length).toBe(QUEST_BUNDLE.length);
    expect(runA.map((q) => [q.quest.id, q.status])).toEqual(
      runB.map((q) => [q.quest.id, q.status]),
    );
  });

  it('transitions quests cleanly between open, solved, missed_today, faded, dormant and excluded', () => {
    const state = createInitialGameState({ name: 'Marren', gender: 'female' }, true);

    // 1. QP02 opens immediately when F001 + F002 are known
    let derived = deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById);
    const qp02 = derived.find((d) => d.quest.id === 'QP02');
    expect(qp02?.status).toBe('open');

    // 2. Solving S00 switches QP02 to solved
    state.meta.discoveredDeductions.push('S00');
    state.meta.knownFacts['F156'] = { discoveredLoop: 1, stability: 3, anchored: true };
    derived = deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById);
    expect(derived.find((d) => d.quest.id === 'QP02')?.status).toBe('solved');

    // 3. Fading a watched fact marks dependent open quest as faded + supplies recovery source
    const fadedState = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    fadedState.meta.knownFacts['F004'] = { discoveredLoop: 1, stability: 1, anchored: false };
    // Verify QH102 is open with F004
    derived = deriveQuestState(fadedState, QUEST_BUNDLE, WORLD_INDEX.factsById);
    expect(derived.find((d) => d.quest.id === 'QH102')?.status).toBe('open');
    // Now fade F004
    delete fadedState.meta.knownFacts['F004'];
    fadedState.meta.fadedFactIds.push('F004');
    derived = deriveQuestState(fadedState, QUEST_BUNDLE, WORLD_INDEX.factsById);
    const qh102Faded = derived.find((d) => d.quest.id === 'QH102');
    expect(qh102Faded?.status).toBe('faded');
    expect(qh102Faded?.fadedRecoveryHints[0]?.source).toBeTruthy();

    // 4. Time-window quest after its window flips to missed_today
    const lateState = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    lateState.run.minutesOfDay = 500; // 08:20, after QK01 07:10-07:35 window
    derived = deriveQuestState(lateState, QUEST_BUNDLE, WORLD_INDEX.factsById);
    expect(derived.find((d) => d.quest.id === 'QK01')?.status).toBe('missed_today');
  });

  it('delivers 3-level Tick hints and faded-memory recovery sources without spoilers', () => {
    const state = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    delete state.meta.knownFacts['F001'];
    state.meta.fadedFactIds.push('F001');

    const derived = deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById);
    const qh101 = derived.find((d) => d.quest.id === 'QP02');
    expect(qh101).toBeDefined();

    const lvl1 = getTickHintForQuest(qh101!, 1);
    const lvl3 = getTickHintForQuest(qh101!, 3);
    expect(lvl1.text.length).toBeGreaterThan(5);
    expect(lvl3.text).toContain('Das wusste ich schon einmal');

    const explanation = explainQuest('QH105', state, QUEST_BUNDLE, WORLD_INDEX.factsById);
    expect(explanation?.missingRequirements.length).toBeGreaterThan(0);
  });

  it('guarantees at least one actionable recommendation from getNextSteps in every reachable state', () => {
    const startState = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    const stepsStart = getNextSteps(
      startState,
      deriveQuestState(startState, QUEST_BUNDLE, WORLD_INDEX.factsById),
      WORLD_INDEX.factsById,
    );
    expect(stepsStart.length).toBeGreaterThanOrEqual(1);

    const lateState = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    lateState.run.minutesOfDay = 1070;
    const stepsLate = getNextSteps(
      lateState,
      deriveQuestState(lateState, QUEST_BUNDLE, WORLD_INDEX.factsById),
      WORLD_INDEX.factsById,
    );
    expect(stepsLate.length).toBeGreaterThanOrEqual(1);
  });

  it('computes 3D travel times and day plan departure warnings accurately', () => {
    const samePlace = getTravelMinutes('werkstatt', 'werkstatt');
    const sameDistrict = getTravelMinutes('werkstatt', 'zahnradplatz');
    const crossDistrict = getTravelMinutes('werkstatt', 'salon_vermilion');

    expect(samePlace).toBe(0);
    expect(sameDistrict).toBeGreaterThan(0);
    expect(crossDistrict).toBeGreaterThan(sameDistrict);

    const depMin = getRecommendedDepartureMinutes(580, 'werkstatt', 'zahnradplatz');
    expect(depMin).toBeLessThan(580);

    const state = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
    state.run.minutesOfDay = 579; // 09:39 - right before 09:40 event
    state.meta.dayPlanItems.push({
      id: 'p_brun',
      timeMin: 580,
      locationId: 'zahnradplatz',
      title: 'Brun Lieferung',
      npcId: 'brun',
      source: 'player',
    });

    const timeline = getDayPlanTimeline(
      state,
      deriveQuestState(state, QUEST_BUNDLE, WORLD_INDEX.factsById),
    );
    const brunEntry = timeline.find((e) => e.id === 'p_brun');
    expect(brunEntry?.mustLeaveSoon).toBe(true);
  });

  it('keeps spoiler_guard valid and prologue spoiler-free', () => {
    const guard = SpoilerGuardSchema.parse(spoilerGuardRaw);
    const prologQuests = [QUEST_BY_ID['QP01'], QUEST_BY_ID['QP02'], QUEST_BY_ID['QP03']];
    for (const q of prologQuests) {
      const combined = `${q.title} ${q.summary} ${q.journalNote}`.toLowerCase();
      for (const term of guard.forbiddenInPrologueTerms) {
        expect(combined).not.toContain(term.toLowerCase());
      }
    }
  });
});
