export type WorldEventPayloads = {
  factGranted: { factId: string; source?: string };
  factFaded: { factIds: string[] };
  trustChanged: { npcId: string; trust: number; delta: number };
  flagSet: { flag: string };
  timeTick: { minutesOfDay: number };
  enteredPlace: { districtId: string; locationId: string };
  observed: { targetId: string; locationId: string };
  heardConversation: { npcId: string; locationId: string };
  followedNpc: { npcId: string };
  examined: { inspectableId: string; locationId: string };
  deduced: { deductionId: string; resultFactId: string };
  dialogEnded: { npcId: string };
  loopEnded: { loopEnded: number; nextLoop: number; unproductiveLoops: number };
  questHintRequested: { questId?: string; level: 1 | 2 | 3 };
};

export type WorldEventType = keyof WorldEventPayloads;
type EventHandler<K extends WorldEventType> = (payload: WorldEventPayloads[K]) => void;

class EventBus {
  private readonly listeners = new Map<WorldEventType, Set<EventHandler<WorldEventType>>>();

  public on<K extends WorldEventType>(type: K, handler: EventHandler<K>): () => void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    const wrapped = handler as EventHandler<WorldEventType>;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  public emit<K extends WorldEventType>(type: K, payload: WorldEventPayloads[K]): void {
    const set = this.listeners.get(type);
    if (!set) return;
    for (const handler of set) {
      (handler as EventHandler<K>)(payload);
    }
  }
}

export const worldEventBus = new EventBus();
