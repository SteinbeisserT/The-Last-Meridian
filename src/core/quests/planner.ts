import { WORLD_BUNDLE } from '../../data/world';
import { resolveNpcScheduleSlot } from '../../systems/scheduleEngine';
import { evaluateCondition } from '../conditions';
import { formatGameTime } from '../time';
import type { Fact, GameState } from '../types';
import {
  getFactSources,
  parseTimeToMinutes,
} from './questEngine';
import { getRecommendedDepartureMinutes, getTravelMinutes } from './travelMatrix';
import type {
  DerivedQuestState,
  NextStepRecommendation,
  TimelineEntry,
} from './types';

const DISTRICT_BY_ID = new Map(WORLD_BUNDLE.districts.map((d) => [d.id, d]));
const LOCATION_BY_ID = new Map(WORLD_BUNDLE.locations.map((l) => [l.id, l]));
const DEDUCTION_BY_ID = new Map(WORLD_BUNDLE.deductions.map((d) => [d.id, d]));
const NPC_BY_ID = new Map(WORLD_BUNDLE.npcs.map((n) => [n.id, n]));

interface ResolvedAction {
  actionLabel: string;
  locationId: string;
  npcId?: string;
  window?: [string, string];
  canDoNow: boolean;
}

function isDistrictUnlockedForPlanner(
  districtId: string,
  state: GameState,
): boolean {
  const dist = DISTRICT_BY_ID.get(districtId);
  if (!dist) return true;
  return evaluateCondition(dist.unlockCondition, state);
}

function resolveFactChain(
  factId: string,
  state: GameState,
  visited: Set<string>,
): ResolvedAction | null {
  if (state.meta.knownFacts[factId]) return null;
  if (visited.has(factId)) return null;
  visited.add(factId);

  const sources = getFactSources(factId);
  if (sources.length === 0) return null;

  // Prefer sources in unlocked districts, whose trust/flag prerequisites are already met, and with fewer missing facts
  const sorted = [...sources].sort((a, b) => {
    const aDistOpen = isDistrictUnlockedForPlanner(a.districtId, state) ? 0 : 1;
    const bDistOpen = isDistrictUnlockedForPlanner(b.districtId, state) ? 0 : 1;
    if (aDistOpen !== bDistOpen) return aDistOpen - bDistOpen;

    const aTrustMet = Object.entries(a.minTrust ?? {}).every(
      ([id, req]) => (state.meta.npcTrust[id] ?? 0) >= req,
    )
      ? 0
      : 1;
    const bTrustMet = Object.entries(b.minTrust ?? {}).every(
      ([id, req]) => (state.meta.npcTrust[id] ?? 0) >= req,
    )
      ? 0
      : 1;
    if (aTrustMet !== bTrustMet) return aTrustMet - bTrustMet;

    const aFlagsMet = (a.requiresFlags ?? []).every((f) => state.run.flags.includes(f)) ? 0 : 1;
    const bFlagsMet = (b.requiresFlags ?? []).every((f) => state.run.flags.includes(f)) ? 0 : 1;
    if (aFlagsMet !== bFlagsMet) return aFlagsMet - bFlagsMet;

    const aMissing =
      (a.requiresFacts ?? []).filter((f) => !state.meta.knownFacts[f]).length +
      (a.requiredPair ? a.requiredPair.filter((f) => !state.meta.knownFacts[f]).length : 0);
    const bMissing =
      (b.requiresFacts ?? []).filter((f) => !state.meta.knownFacts[f]).length +
      (b.requiredPair ? b.requiredPair.filter((f) => !state.meta.knownFacts[f]).length : 0);
    return aMissing - bMissing;
  });

  for (const src of sorted) {
    // 1. If this fact is produced by a Mind Palace deduction:
    if (src.kind === 'deduction' && src.requiredPair) {
      const [fA, fB] = src.requiredPair;
      if (!state.meta.knownFacts[fA]) {
        const subA = resolveFactChain(fA, state, visited);
        if (subA) return subA;
      }
      if (!state.meta.knownFacts[fB]) {
        const subB = resolveFactChain(fB, state, visited);
        if (subB) return subB;
      }
      if (state.meta.knownFacts[fA] && state.meta.knownFacts[fB]) {
        const ded = src.deductionId ? DEDUCTION_BY_ID.get(src.deductionId) : undefined;
        return {
          actionLabel: `Gedankenpalast öffnen und verknüpfen: ${ded?.title ?? src.sourceId}`,
          locationId: state.run.currentLocationId,
          canDoNow: true,
        };
      }
    }

    // 2. Check if the district containing this source is locked; if so, chain into unlockCondition
    const dist = DISTRICT_BY_ID.get(src.districtId);
    if (dist?.unlockCondition && !evaluateCondition(dist.unlockCondition, state)) {
      for (const reqFact of dist.unlockCondition.requiresFacts ?? []) {
        if (!state.meta.knownFacts[reqFact]) {
          const gateStep = resolveFactChain(reqFact, state, visited);
          if (gateStep) return gateStep;
        }
      }
      continue;
    }

    // Skip dialog/source entries whose trust gate is unmet when another path might work
    if (
      src.minTrust &&
      Object.entries(src.minTrust).some(([id, req]) => (state.meta.npcTrust[id] ?? 0) < req)
    ) {
      continue;
    }

    // 3. Check prerequisite facts on the source itself
    const missingPre = (src.requiresFacts ?? []).find((f) => !state.meta.knownFacts[f]);
    if (missingPre) {
      const subStep = resolveFactChain(missingPre, state, visited);
      if (subStep) return subStep;
    }

    // 4. Check location lock (like Herz der Chronarch 15:00..18:00)
    const npcObj = src.npcId ? NPC_BY_ID.get(src.npcId) : undefined;
    const liveLocId = npcObj
      ? (resolveNpcScheduleSlot(npcObj, state)?.locationId ?? src.locationId)
      : src.locationId;
    const liveDistId = LOCATION_BY_ID.get(liveLocId)?.districtId ?? src.districtId;
    if (!isDistrictUnlockedForPlanner(liveDistId, state)) {
      // Fall back to canonical location if live NPC is temporarily in a locked district
      if (!isDistrictUnlockedForPlanner(src.districtId, state)) continue;
    }
    const chosenLocId = isDistrictUnlockedForPlanner(liveDistId, state) ? liveLocId : src.locationId;
    const loc = LOCATION_BY_ID.get(chosenLocId);
    const locTime = loc?.unlockCondition?.timeRange;
    const effRange = src.timeRange ?? locTime;
    const winEnd = effRange ? effRange[1] : 1080;
    const travel = getTravelMinutes(state.run.currentLocationId, chosenLocId);
    if (state.run.minutesOfDay + travel > winEnd) {
      continue;
    }

    return {
      actionLabel: src.label,
      locationId: chosenLocId,
      npcId: src.npcId,
      window: effRange
        ? [formatGameTime(effRange[0]), formatGameTime(effRange[1])]
        : undefined,
      canDoNow: !effRange || state.run.minutesOfDay >= effRange[0],
    };
  }

  return null;
}

function resolveForQuest(
  derived: DerivedQuestState,
  state: GameState,
): ResolvedAction | null {
  const q = derived.quest;

  // Faded memory takes immediate priority so the player knows exactly where to re-read it
  if (derived.fadedFactIds.length > 0) {
    const firstFaded = derived.fadedFactIds[0];
    const resolved = resolveFactChain(firstFaded, state, new Set());
    if (resolved) {
      return {
        ...resolved,
        actionLabel: `Verblasste Spur auffrischen: ${resolved.actionLabel}`,
      };
    }
  }

  // First try any incomplete objective
  for (const objState of derived.objectives) {
    if (objState.completed) continue;
    const objDef = q.objectives.find((o) => o.id === objState.objectiveId);
    if (!objDef) continue;

    if (objDef.verb === 'deduce') {
      const ded = DEDUCTION_BY_ID.get(objDef.target);
      if (ded) {
        for (const reqF of ded.requiredFacts) {
          if (!state.meta.knownFacts[reqF]) {
            const sub = resolveFactChain(reqF, state, new Set());
            if (sub) return sub;
          }
        }
        return {
          actionLabel: `Gedankenpalast: ${ded.title}`,
          locationId: state.run.currentLocationId,
          canDoNow: true,
        };
      }
    }

    for (const reqF of objDef.requires?.facts ?? []) {
      if (!state.meta.knownFacts[reqF]) {
        const sub = resolveFactChain(reqF, state, new Set());
        if (sub) return sub;
      }
    }

    if (objDef.grants && !state.meta.knownFacts[objDef.grants]) {
      const sub = resolveFactChain(objDef.grants, state, new Set());
      if (sub) return sub;
    }

    const locId = objDef.locationId ?? q.locationId ?? state.run.currentLocationId;
    const distId = LOCATION_BY_ID.get(locId)?.districtId;
    if (distId && !isDistrictUnlockedForPlanner(distId, state)) {
      const dist = DISTRICT_BY_ID.get(distId);
      for (const reqFact of dist?.unlockCondition?.requiresFacts ?? []) {
        if (!state.meta.knownFacts[reqFact]) {
          const sub = resolveFactChain(reqFact, state, new Set());
          if (sub) return sub;
        }
      }
    }

    const win = objDef.window ?? q.timeWindow;
    const winStart = win ? parseTimeToMinutes(win[0]) : 360;
    const winEnd = win ? parseTimeToMinutes(win[1]) : 1080;
    if (state.run.minutesOfDay <= winEnd) {
      return {
        actionLabel: objDef.label,
        locationId: locId,
        npcId: objDef.npcId ?? q.npcId,
        window: win,
        canDoNow: state.run.minutesOfDay >= winStart,
      };
    }
  }

  // Fallback to solvedWhen requirements
  for (const fId of q.solvedWhen.facts ?? []) {
    if (!state.meta.knownFacts[fId]) {
      const sub = resolveFactChain(fId, state, new Set());
      if (sub) return sub;
    }
  }
  for (const dId of q.solvedWhen.deductions ?? []) {
    if (!state.meta.discoveredDeductions.includes(dId)) {
      const ded = DEDUCTION_BY_ID.get(dId);
      if (ded) {
        for (const reqF of ded.requiredFacts) {
          if (!state.meta.knownFacts[reqF]) {
            const sub = resolveFactChain(reqF, state, new Set());
            if (sub) return sub;
          }
        }
        return {
          actionLabel: `Gedankenpalast: ${ded.title}`,
          locationId: state.run.currentLocationId,
          canDoNow: true,
        };
      }
    }
  }

  return null;
}

/**
 * Guarantees at least 1 meaningful actionable recommendation in any reachable non-ending state.
 */
export function getNextSteps(
  state: GameState,
  derivedQuests: DerivedQuestState[],
  factsById: Record<string, Fact>,
  limit = 5,
): NextStepRecommendation[] {
  const recommendations: NextStepRecommendation[] = [];

  const typeWeight: Record<string, number> = {
    prologue: 120,
    main: 100,
    ending: 92,
    crisis: 88,
    lead: 75,
    trust: 60,
    moral: 55,
    secret: 45,
  };

  const candidates = derivedQuests
    .filter((d) => d.status === 'open' || d.status === 'faded' || d.status === 'hinted')
    .sort((a, b) => {
      const wa = (typeWeight[a.quest.type] ?? 30) - (a.quest.act ?? 1) * 4;
      const wb = (typeWeight[b.quest.type] ?? 30) - (b.quest.act ?? 1) * 4;
      return wb - wa;
    });

  for (const d of candidates) {
    const resolved = resolveForQuest(d, state);
    if (!resolved) continue;

    const travel = getTravelMinutes(state.run.currentLocationId, resolved.locationId);
    const h1 = d.quest.hints.find((h) => h.level === 1)?.text ?? d.quest.diegeticHint;
    const h2 = d.quest.hints.find((h) => h.level === 2)?.text ?? h1;
    const h3 = d.quest.hints.find((h) => h.level === 3)?.text ?? resolved.actionLabel;
    const priority =
      (typeWeight[d.quest.type] ?? 40) +
      (resolved.canDoNow ? 20 : 0) +
      (d.status === 'faded' ? 15 : 0) -
      Math.min(20, Math.round(travel / 2));

    recommendations.push({
      questId: d.quest.id,
      questTitle: d.quest.title,
      objectiveId: d.nextObjective?.objectiveId,
      actionLabel: resolved.actionLabel,
      locationId: resolved.locationId,
      npcId: resolved.npcId,
      window: resolved.window,
      travelMinutes: travel,
      canDoNow: resolved.canDoNow,
      priority,
      hintLevel1: h1,
      hintLevel2: h2,
      hintLevel3: h3,
      diegeticHint: d.quest.diegeticHint,
    });
  }

  // Fallback fairness guarantee: find any uncollected reachable fact or upcoming window
  if (recommendations.length === 0) {
    for (const fact of Object.values(factsById)) {
      if (state.meta.knownFacts[fact.id] || fact.isConclusion) continue;
      const resolved = resolveFactChain(fact.id, state, new Set());
      if (resolved) {
        const travel = getTravelMinutes(state.run.currentLocationId, resolved.locationId);
        recommendations.push({
          questId: 'QH101',
          questTitle: 'Offene Spur in Meridian',
          actionLabel: resolved.actionLabel,
          locationId: resolved.locationId,
          npcId: resolved.npcId,
          window: resolved.window,
          travelMinutes: travel,
          canDoNow: resolved.canDoNow,
          priority: 25,
          hintLevel1: 'Schau dich in den Gassen um und sprich mit den Menschen.',
          hintLevel2: `In ${LOCATION_BY_ID.get(resolved.locationId)?.name ?? resolved.locationId} wartet noch etwas.`,
          hintLevel3: resolved.actionLabel,
          diegeticHint: 'Tick neigt den Kopf zur Tür.',
        });
        break;
      }
    }
  }

  // Final loop fallback when all today's reachable clues are exhausted before 18:00
  if (recommendations.length === 0) {
    recommendations.push({
      questId: 'QH504',
      questTitle: 'Auf die nächste Stunde warten',
      actionLabel: 'In der Werkstatt oder am Platz Zeit verstreichen lassen oder einen neuen Tag beginnen',
      locationId: 'werkstatt',
      travelMinutes: getTravelMinutes(state.run.currentLocationId, 'werkstatt'),
      canDoNow: true,
      priority: 10,
      hintLevel1: 'Die Uhr läuft weiter – nutze deine verbleibenden Anker vor 18:00 Uhr.',
      hintLevel2: 'Sichere wichtige Erkenntnisse im Gedankenpalast.',
      hintLevel3: 'Verankere deine Spuren im Atelier oder warte auf die nächste Stunde.',
      diegeticHint: 'Tick schließt für einen Moment die Messinglider.',
    });
  }

  recommendations.sort((a, b) => b.priority - a.priority);
  return recommendations.slice(0, limit);
}

/**
 * Picks a single morning suggestion ("Heute vielleicht: …") at 06:00.
 */
export function getMorningSuggestion(
  state: GameState,
  derivedQuests: DerivedQuestState[],
  factsById: Record<string, Fact>,
): string | null {
  const steps = getNextSteps(state, derivedQuests, factsById, 8);
  const timed = steps.find((s) => s.window !== undefined) ?? steps[0];
  if (!timed) return null;
  const locName = LOCATION_BY_ID.get(timed.locationId)?.name ?? timed.locationId;
  const timeSuffix = timed.window ? ` um ${timed.window[0]}` : '';
  return `Heute vielleicht: ${timed.questTitle} (${locName}${timeSuffix})`;
}

/**
 * Merges player DayPlanItems, known crises, observed schedules, and Perfect Day steps
 * into a unified chronological timeline for Tab "Heute".
 */
export function getDayPlanTimeline(
  state: GameState,
  derivedQuests: DerivedQuestState[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  const seenKeys = new Set<string>();

  const buildEntry = (
    id: string,
    timeMin: number,
    endMin: number | undefined,
    kind: TimelineEntry['kind'],
    title: string,
    locationId: string,
    npcId?: string,
    questId?: string,
  ): TimelineEntry => {
    const travel = getTravelMinutes(state.run.currentLocationId, locationId);
    const recDep = getRecommendedDepartureMinutes(timeMin, state.run.currentLocationId, locationId);
    const deadline = endMin ?? timeMin + 5;
    const alreadyPassed = state.run.minutesOfDay > deadline;
    const canStillReachOnTime = !alreadyPassed && state.run.minutesOfDay + travel <= deadline;
    const mustLeaveSoon =
      !alreadyPassed && canStillReachOnTime && state.run.minutesOfDay >= recDep && travel > 0;

    return {
      id,
      timeMin,
      endMin,
      kind,
      title,
      locationId,
      npcId,
      questId,
      travelMinutesFromHere: travel,
      recommendedDepartureMin: recDep,
      canStillReachOnTime,
      mustLeaveSoon,
      alreadyPassed,
    };
  };

  // 1. Player custom Vorhaben & pinned Perfect Day items
  for (const item of state.meta.dayPlanItems) {
    seenKeys.add(`${item.timeMin}:${item.locationId}:${item.questId ?? item.title}`);
    entries.push(
      buildEntry(
        item.id,
        item.timeMin,
        undefined,
        item.source === 'perfect_day' ? 'perfect_day' : 'plan',
        item.title,
        item.locationId,
        item.npcId,
        item.questId,
      ),
    );
  }

  // 2. Known timed crises & Perfect Day steps (only if open/hinted/faded, never spoilers)
  for (const d of derivedQuests) {
    if (d.status === 'hidden' || d.status === 'excluded') continue;
    if (d.quest.type !== 'crisis' && !d.quest.id.startsWith('PT')) continue;
    const win = d.quest.timeWindow ?? d.objectives[0]?.window;
    if (!win) continue;
    const tStart = parseTimeToMinutes(win[0]);
    const tEnd = parseTimeToMinutes(win[1]);
    const locId = d.quest.locationId ?? d.objectives[0]?.locationId ?? 'zahnradplatz';
    const key = `${tStart}:${locId}:${d.quest.id}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    entries.push(
      buildEntry(
        `quest_${d.quest.id}`,
        tStart,
        tEnd,
        d.quest.id.startsWith('PT') ? 'perfect_day' : 'crisis',
        d.quest.title,
        locId,
        d.quest.npcId,
        d.quest.id,
      ),
    );
  }

  entries.sort((a, b) => a.timeMin - b.timeMin);
  return entries;
}
