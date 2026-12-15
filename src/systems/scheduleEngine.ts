import { evaluateCondition } from '../core/conditions';
import type { GameState, Npc, ScheduleSlot } from '../core/types';

export interface ActiveNpcSchedule {
  npc: Npc;
  slot: ScheduleSlot;
}

/**
 * Resolves the highest-priority valid schedule slot for an NPC at the current time.
 */
export function resolveNpcScheduleSlot(npc: Npc, state: GameState): ScheduleSlot | null {
  const minute = state.run.minutesOfDay;
  const candidates = npc.schedule.filter((slot) => {
    const inRange = minute >= slot.startMin && minute < slot.endMin;
    // Special case: at exact 1080 (18:00), match slots ending at 1080
    const atEnd = minute === 1080 && slot.endMin === 1080;
    if (!inRange && !atEnd) return false;
    return evaluateCondition(slot.condition, state);
  });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  return candidates[0] ?? null;
}

export function getNpcsAtLocation(
  npcs: Npc[],
  locationId: string,
  state: GameState,
): ActiveNpcSchedule[] {
  const result: ActiveNpcSchedule[] = [];
  for (const npc of npcs) {
    const slot = resolveNpcScheduleSlot(npc, state);
    if (slot && slot.locationId === locationId) {
      result.push({ npc, slot });
    }
  }
  return result;
}
