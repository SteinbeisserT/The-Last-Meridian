import eavesdropData from '../../data/eavesdropRewards.json';
import { WORLD_BUNDLE } from '../../data/world';
import { formatGameTime } from '../time';
import type { Condition, Fact, GameState } from '../types';
import type {
  DerivedObjectiveState,
  DerivedQuestState,
  QuestCondition,
  QuestDefinition,
  QuestHint,
  QuestObjective,
  QuestStatus,
} from './types';

export interface FactSourceRef {
  factId: string;
  kind: 'starter' | 'inspectable' | 'event' | 'dialog' | 'eavesdrop' | 'deduction';
  sourceId: string;
  districtId: string;
  locationId: string;
  npcId?: string;
  timeRange?: [number, number];
  requiresFacts?: string[];
  requiresFlags?: string[];
  minTrust?: Record<string, number>;
  requiredPair?: [string, string];
  deductionId?: string;
  label: string;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr ?? 6);
  const m = Number(mStr ?? 0);
  return h * 60 + m;
}

const DISTRICT_BY_LOC = new Map<string, string>(
  WORLD_BUNDLE.locations.map((l) => [l.id, l.districtId]),
);
const LOCATION_BY_ID = new Map(WORLD_BUNDLE.locations.map((l) => [l.id, l]));
const NPC_BY_ID = new Map(WORLD_BUNDLE.npcs.map((n) => [n.id, n]));

function buildFactSourceIndex(): Map<string, FactSourceRef[]> {
  const index = new Map<string, FactSourceRef[]>();
  const add = (factId: string, ref: FactSourceRef) => {
    const list = index.get(factId) ?? [];
    list.push(ref);
    index.set(factId, list);
  };

  for (const starterId of ['F001', 'F002']) {
    add(starterId, {
      factId: starterId,
      kind: 'starter',
      sourceId: `starter_${starterId}`,
      districtId: 'zahnradgassen',
      locationId: 'werkstatt',
      label: 'Atelier „Zur Letzten Stunde“ (06:00)',
    });
  }

  for (const loc of WORLD_BUNDLE.locations) {
    for (const insp of loc.inspectables) {
      for (const fId of insp.effects.grantFacts ?? []) {
        add(fId, {
          factId: fId,
          kind: 'inspectable',
          sourceId: insp.id,
          districtId: loc.districtId,
          locationId: loc.id,
          timeRange: insp.condition?.timeRange,
          requiresFacts: insp.condition?.requiresFacts,
          requiresFlags: insp.condition?.requiresFlags,
          minTrust: insp.condition?.minTrust,
          label: `Untersuchen: ${insp.name} (${loc.name})`,
        });
      }
    }
  }

  for (const ev of WORLD_BUNDLE.events) {
    for (const fId of ev.effects?.grantFacts ?? []) {
      const locId =
        ev.id.includes('brun') ? 'giesserei' : ev.id.includes('masken') || ev.id.includes('prism') ? 'glashalle' : 'zahnradplatz';
      const distId = DISTRICT_BY_LOC.get(locId) ?? 'zahnradgassen';
      add(fId, {
        factId: fId,
        kind: 'event',
        sourceId: ev.id,
        districtId: distId,
        locationId: locId,
        timeRange: ev.triggerTime !== undefined ? [ev.triggerTime, 1080] : undefined,
        label: `Ereignis: ${ev.title}`,
      });
    }
  }

  for (const graph of Object.values(WORLD_BUNDLE.dialogs)) {
    const npc = NPC_BY_ID.get(graph.npcId);
    const defaultSlot = npc?.schedule[0];
    const defaultLocId = defaultSlot?.locationId ?? 'zahnradplatz';
    const defaultDist = DISTRICT_BY_LOC.get(defaultLocId) ?? npc?.districtId ?? 'zahnradgassen';

    for (const node of Object.values(graph.nodes)) {
      const nodeLoc =
        (node.condition?.timeRange && npc
          ? npc.schedule.find(
              (s) =>
                s.endMin > node.condition!.timeRange![0] && s.startMin < node.condition!.timeRange![1],
            )?.locationId
          : undefined) ?? defaultLocId;
      const nodeDist = DISTRICT_BY_LOC.get(nodeLoc) ?? defaultDist;

      for (const fId of node.effects?.grantFacts ?? []) {
        add(fId, {
          factId: fId,
          kind: 'dialog',
          sourceId: `${graph.npcId}:${node.id}`,
          districtId: nodeDist,
          locationId: nodeLoc,
          npcId: graph.npcId,
          timeRange: node.condition?.timeRange,
          requiresFacts: node.condition?.requiresFacts,
          requiresFlags: node.condition?.requiresFlags,
          minTrust: node.condition?.minTrust,
          label: `Gespräch mit ${npc?.name ?? graph.npcId} (${LOCATION_BY_ID.get(nodeLoc)?.name ?? nodeLoc})`,
        });
      }

      for (const ch of node.choices) {
        const mergedReqs = [
          ...(node.condition?.requiresFacts ?? []),
          ...(ch.condition?.requiresFacts ?? []),
        ];
        const mergedTrust = {
          ...(node.condition?.minTrust ?? {}),
          ...(ch.condition?.minTrust ?? {}),
        };
        const tr = ch.condition?.timeRange ?? node.condition?.timeRange;
        for (const fId of ch.effects?.grantFacts ?? []) {
          add(fId, {
            factId: fId,
            kind: 'dialog',
            sourceId: `${graph.npcId}:${ch.id}`,
            districtId: nodeDist,
            locationId: nodeLoc,
            npcId: graph.npcId,
            timeRange: tr,
            requiresFacts: mergedReqs.length > 0 ? mergedReqs : undefined,
            minTrust: Object.keys(mergedTrust).length > 0 ? mergedTrust : undefined,
            label: `Gespräch mit ${npc?.name ?? graph.npcId} (${LOCATION_BY_ID.get(nodeLoc)?.name ?? nodeLoc})`,
          });
        }
      }
    }
  }

  for (const rew of eavesdropData.rewards) {
    const npc = NPC_BY_ID.get(rew.npcId);
    const defaultLocId = npc?.schedule[0]?.locationId ?? 'zahnradplatz';
    const defaultDist = DISTRICT_BY_LOC.get(defaultLocId) ?? npc?.districtId ?? 'zahnradgassen';
    for (const fId of rew.grantFacts) {
      add(fId, {
        factId: fId,
        kind: 'eavesdrop',
        sourceId: `eavesdrop:${rew.npcId}`,
        districtId: defaultDist,
        locationId: defaultLocId,
        npcId: rew.npcId,
        label: `Belauschen: ${npc?.name ?? rew.npcId} (${LOCATION_BY_ID.get(defaultLocId)?.name ?? defaultLocId})`,
      });
    }
  }

  for (const ded of WORLD_BUNDLE.deductions) {
    add(ded.resultFactId, {
      factId: ded.resultFactId,
      kind: 'deduction',
      sourceId: ded.id,
      districtId: 'zahnradgassen',
      locationId: 'werkstatt',
      requiredPair: ded.requiredFacts,
      deductionId: ded.id,
      label: `Gedankenpalast: ${ded.title}`,
    });
  }

  return index;
}

export const FACT_SOURCE_INDEX = buildFactSourceIndex();

export function getFactSources(factId: string): FactSourceRef[] {
  return FACT_SOURCE_INDEX.get(factId) ?? [];
}

export function formatFactRecoverySource(factId: string): string {
  const sources = getFactSources(factId);
  if (sources.length === 0) return 'Erneute Suche in Meridian';
  const primary = sources[0];
  if (primary.timeRange) {
    return `${primary.label} · ${formatGameTime(primary.timeRange[0])}–${formatGameTime(primary.timeRange[1])}`;
  }
  return primary.label;
}

export function mergeConditionAccess(cond: Condition | undefined): string[] {
  if (!cond) return [];
  return [...(cond.requiresFacts ?? [])];
}

export function evaluateQuestCondition(
  cond: QuestCondition | undefined,
  state: GameState,
  solvedQuests?: Set<string>,
): boolean {
  if (!cond) return true;

  if (cond.facts) {
    for (const fId of cond.facts) {
      if (!state.meta.knownFacts[fId]) return false;
    }
  }

  if (cond.anyFacts && cond.anyFacts.length > 0) {
    const hasAny = cond.anyFacts.some((fId) => Boolean(state.meta.knownFacts[fId]));
    if (!hasAny) return false;
  }

  if (cond.fadedFacts && cond.fadedFacts.length > 0) {
    const hasFaded = cond.fadedFacts.some(
      (fId) => state.meta.fadedFactIds.includes(fId) && !state.meta.knownFacts[fId],
    );
    if (!hasFaded) return false;
  }

  if (cond.deductions) {
    for (const dId of cond.deductions) {
      if (!state.meta.discoveredDeductions.includes(dId)) return false;
    }
  }

  if (cond.flags) {
    for (const flag of cond.flags) {
      if (!state.run.flags.includes(flag)) return false;
    }
  }

  if (cond.forbiddenFlags) {
    for (const flag of cond.forbiddenFlags) {
      if (state.run.flags.includes(flag)) return false;
    }
  }

  if (cond.trust) {
    for (const [npcId, threshold] of Object.entries(cond.trust)) {
      if ((state.meta.npcTrust[npcId] ?? 0) < threshold) return false;
    }
  }

  if (cond.trustedCount) {
    const { npcIds, threshold, count } = cond.trustedCount;
    const matched = npcIds.filter((id) => (state.meta.npcTrust[id] ?? 0) >= threshold).length;
    if (matched < count) return false;
  }

  if (cond.minLoop !== undefined && state.meta.loopCount < cond.minLoop) {
    return false;
  }

  if (cond.sleepInLoops !== undefined && (state.meta.sleepInLoops ?? 0) < cond.sleepInLoops) {
    return false;
  }

  if (cond.timeRange) {
    const start = parseTimeToMinutes(cond.timeRange[0]);
    const end = parseTimeToMinutes(cond.timeRange[1]);
    if (state.run.minutesOfDay < start || state.run.minutesOfDay > end) {
      return false;
    }
  }

  if (cond.locationId && state.run.currentLocationId !== cond.locationId) {
    return false;
  }

  if (cond.solvedQuests && solvedQuests) {
    for (const qId of cond.solvedQuests) {
      if (!solvedQuests.has(qId)) return false;
    }
  }

  if (cond.excludedByChoices) {
    for (const [choiceKey, disallowed] of Object.entries(cond.excludedByChoices)) {
      const picked = state.meta.conscienceChoices[choiceKey];
      if (picked && disallowed.includes(picked)) return false;
    }
  }

  return true;
}

export function isInTimeWindow(minutesOfDay: number, window?: [string, string]): boolean {
  if (!window) return true;
  const start = parseTimeToMinutes(window[0]);
  const end = parseTimeToMinutes(window[1]);
  return minutesOfDay >= start && minutesOfDay <= end;
}

export function evaluateObjectiveCompleted(
  obj: QuestObjective,
  state: GameState,
  solvedQuests?: Set<string>,
): boolean {
  if (
    obj.grants &&
    obj.verb !== 'give' &&
    obj.verb !== 'decide' &&
    obj.verb !== 'be_at' &&
    Boolean(state.meta.knownFacts[obj.grants])
  ) {
    return true;
  }

  switch (obj.verb) {
    case 'observe':
      return (
        state.run.observedTargetsToday.includes(obj.target) ||
        (obj.npcId !== undefined &&
          (state.meta.observedSchedules[obj.npcId]?.length ?? 0) > 0 &&
          state.run.talkedToday.includes(obj.npcId))
      );
    case 'ask':
      return (
        state.run.talkedToday.includes(obj.target) &&
        evaluateQuestCondition(obj.requires, state, solvedQuests)
      );
    case 'listen':
      return (
        state.run.heardNpcsToday.includes(obj.target) ||
        state.run.observedTargetsToday.includes(obj.target)
      );
    case 'follow':
      return state.run.followedNpcsToday.includes(obj.target);
    case 'examine':
      return (
        state.run.inspectedToday.includes(obj.target) ||
        state.meta.foundChalkMarks.includes(obj.target) ||
        state.meta.prologue.p2Examined.includes(obj.target) ||
        (obj.target === 'prologue_tick_wind' && state.meta.prologue.tickWound) ||
        (obj.target === 'prologue_note_read' && state.meta.prologue.noteRead)
      );
    case 'deduce':
      return state.meta.discoveredDeductions.includes(obj.target);
    case 'be_at':
      return (
        state.run.currentLocationId === obj.target &&
        isInTimeWindow(state.run.minutesOfDay, obj.window) &&
        evaluateQuestCondition(obj.requires, state, solvedQuests)
      );
    case 'give':
      return state.run.flags.includes(obj.target);
    case 'decide':
      return (
        Boolean(state.meta.conscienceChoices[obj.target]) ||
        state.run.decidedToday.includes(obj.target) ||
        state.run.flags.includes(obj.target)
      );
    case 'wait':
      if (obj.target.startsWith('hour_')) {
        const hour = Number(obj.target.replace('hour_', ''));
        return state.meta.heardClockHours.includes(hour);
      }
      return (
        state.run.flags.includes(obj.target) ||
        (obj.window !== undefined && state.run.minutesOfDay >= parseTimeToMinutes(obj.window[0]))
      );
    default:
      return false;
  }
}

export function describeMissingRequirements(
  cond: QuestCondition | undefined,
  state: GameState,
  factsById: Record<string, Fact>,
): string[] {
  if (!cond) return [];
  const missing: string[] = [];

  for (const fId of cond.facts ?? []) {
    if (!state.meta.knownFacts[fId]) {
      const title = factsById[fId]?.title ?? fId;
      missing.push(`Spur fehlt: ${title}`);
    }
  }

  for (const dId of cond.deductions ?? []) {
    if (!state.meta.discoveredDeductions.includes(dId)) {
      missing.push(`Gedankenpalast: Schlussfolgerung ${dId}`);
    }
  }

  for (const [npcId, threshold] of Object.entries(cond.trust ?? {})) {
    const cur = state.meta.npcTrust[npcId] ?? 0;
    if (cur < threshold) {
      const npcName = NPC_BY_ID.get(npcId)?.name ?? npcId;
      missing.push(`${npcName}: Vertrauen ${cur}/${threshold}`);
    }
  }

  if (cond.trustedCount) {
    const { npcIds, threshold, count } = cond.trustedCount;
    const matched = npcIds.filter((id) => (state.meta.npcTrust[id] ?? 0) >= threshold).length;
    if (matched < count) {
      missing.push(`Verbündete mit Vertrauen ${threshold}: ${matched}/${count}`);
    }
  }

  for (const flag of cond.flags ?? []) {
    if (!state.run.flags.includes(flag)) {
      missing.push(`Ausstehende Tat im aktuellen Tag (${flag})`);
    }
  }

  if (cond.timeRange) {
    const start = parseTimeToMinutes(cond.timeRange[0]);
    const end = parseTimeToMinutes(cond.timeRange[1]);
    if (state.run.minutesOfDay < start || state.run.minutesOfDay > end) {
      missing.push(`Zeitfenster ${cond.timeRange[0]}–${cond.timeRange[1]}`);
    }
  }

  return missing;
}

function collectQuestWatchedFactIds(q: QuestDefinition): string[] {
  const set = new Set<string>(q.fadesOnFactLoss ?? []);
  for (const f of q.appearsWhen?.facts ?? []) set.add(f);
  for (const obj of q.objectives) {
    for (const f of obj.requires?.facts ?? []) set.add(f);
  }
  return Array.from(set);
}

/**
 * Pure deterministic projection of all QuestDefinitions against MetaState + RunState.
 */
export function deriveQuestState(
  state: GameState,
  quests: QuestDefinition[],
  factsById: Record<string, Fact>,
): DerivedQuestState[] {
  const solvedLookup = new Set<string>(state.meta.solvedQuestIds);

  // Two passes allow `solvedQuests` dependencies to resolve cleanly regardless of declaration order.
  for (let pass = 0; pass < 2; pass += 1) {
    for (const q of quests) {
      if (q.excludedWhen && evaluateQuestCondition(q.excludedWhen, state, solvedLookup)) continue;
      if (evaluateQuestCondition(q.solvedWhen, state, solvedLookup)) {
        solvedLookup.add(q.id);
      }
    }
  }

  return quests.map((q) => {
    const excluded = q.excludedWhen
      ? evaluateQuestCondition(q.excludedWhen, state, solvedLookup)
      : false;
    const isMetaSolved =
      q.persistence === 'meta' && !q.repeatable && solvedLookup.has(q.id);
    const isPrologueDone =
      q.type === 'prologue' && state.meta.prologue.completed && state.meta.loopCount >= 2;
    const isSolved =
      !excluded &&
      (isPrologueDone || isMetaSolved || evaluateQuestCondition(q.solvedWhen, state, solvedLookup));

    const watchedFacts = collectQuestWatchedFactIds(q);
    const fadedFactIds = !isSolved
      ? watchedFacts.filter(
          (fId) => state.meta.fadedFactIds.includes(fId) && !state.meta.knownFacts[fId],
        )
      : [];

    const fadedRecoveryHints = fadedFactIds.map((fId) => ({
      factId: fId,
      factTitle: factsById[fId]?.title ?? fId,
      source: formatFactRecoverySource(fId),
    }));

    const objectives: DerivedObjectiveState[] = q.objectives.map((obj) => {
      const completed = isSolved || evaluateObjectiveCompleted(obj, state, solvedLookup);
      const reqFaded = (obj.requires?.facts ?? []).find(
        (fId) => state.meta.fadedFactIds.includes(fId) && !state.meta.knownFacts[fId],
      );
      const faded = !completed && reqFaded !== undefined;
      const winEnd = obj.window ? parseTimeToMinutes(obj.window[1]) : 1080;
      const availableNow =
        !completed &&
        !faded &&
        state.run.minutesOfDay <= winEnd &&
        evaluateQuestCondition(obj.requires, state, solvedLookup);

      return {
        objectiveId: obj.id,
        label: obj.label,
        completed,
        faded,
        fadedFactId: reqFaded,
        recoverySource: reqFaded ? formatFactRecoverySource(reqFaded) : undefined,
        availableNow,
        window: obj.window,
        locationId: obj.locationId ?? q.locationId,
        npcId: obj.npcId ?? q.npcId,
      };
    });

    let status: QuestStatus = 'hidden';
    if (excluded) {
      status = 'excluded';
    } else if (isSolved) {
      status = 'solved';
    } else if (fadedFactIds.length > 0) {
      status = 'faded';
    } else if (q.dormantWhen && evaluateQuestCondition(q.dormantWhen, state, solvedLookup)) {
      status = 'dormant';
    } else if (!q.appearsWhen || evaluateQuestCondition(q.appearsWhen, state, solvedLookup)) {
      if (q.timeWindow && state.run.minutesOfDay > parseTimeToMinutes(q.timeWindow[1])) {
        status = 'missed_today';
      } else {
        status = 'open';
      }
    } else if (
      (q.hintedWhen && evaluateQuestCondition(q.hintedWhen, state, solvedLookup)) ||
      (q.type === 'ending' && state.meta.hasStarted)
    ) {
      status = 'hinted';
    }

    const nextObjective =
      objectives.find((o) => !o.completed && o.availableNow) ??
      objectives.find((o) => !o.completed) ??
      null;

    const questWinEnd = q.timeWindow ? parseTimeToMinutes(q.timeWindow[1]) : 1080;
    const canDoToday =
      (status === 'open' || status === 'hinted' || status === 'faded') &&
      state.run.minutesOfDay <= questWinEnd;

    const missingRequirements =
      status === 'solved' || status === 'excluded'
        ? []
        : describeMissingRequirements(q.solvedWhen, state, factsById);

    return {
      quest: q,
      status,
      canDoToday,
      objectives,
      completedCount: objectives.filter((o) => o.completed).length,
      totalCount: objectives.length,
      fadedFactIds,
      fadedRecoveryHints,
      missingRequirements,
      nextObjective,
    };
  });
}

export function explainQuest(
  questId: string,
  state: GameState,
  quests: QuestDefinition[],
  factsById: Record<string, Fact>,
): {
  status: QuestStatus;
  missingRequirements: string[];
  fadedRecoveryHints: Array<{ factId: string; factTitle: string; source: string }>;
} | null {
  const derived = deriveQuestState(state, quests, factsById).find((d) => d.quest.id === questId);
  if (!derived) return null;
  return {
    status: derived.status,
    missingRequirements: derived.missingRequirements,
    fadedRecoveryHints: derived.fadedRecoveryHints,
  };
}

export function getTickHintForQuest(
  derived: DerivedQuestState,
  level: 1 | 2 | 3,
): QuestHint & { isFadedRecovery?: boolean } {
  if (derived.status === 'faded' && derived.fadedRecoveryHints.length > 0 && level >= 2) {
    const first = derived.fadedRecoveryHints[0];
    return {
      level,
      text: `Das wusste ich schon einmal („${first.factTitle}“). Quelle: ${first.source}.`,
      targetLocationId: derived.nextObjective?.locationId ?? derived.quest.locationId,
      targetNpcId: derived.nextObjective?.npcId ?? derived.quest.npcId,
    };
  }
  const found =
    derived.quest.hints.find((h) => h.level === level) ?? derived.quest.hints[0];
  return found;
}
