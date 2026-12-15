import { evaluateCondition } from './conditions';
import {
  CURRENT_SAVE_VERSION,
  exportSaveJson,
  importSaveJson,
  loadGameFromSlot,
  saveGameToSlot,
} from './storage';
import { DAY_END_MINUTES, DAY_START_MINUTES, formatGameTime } from './time';
import type {
  District,
  Effect,
  Ending,
  Fact,
  GameEvent,
  GameSettings,
  GameState,
  Location,
  Npc,
  PlayerIdentity,
} from './types';
import { audioEngine } from '../systems/audioEngine';
import {
  anchorFactInState,
  applyMemoryDecayOnReset,
  attemptDeduction,
  grantFactToState,
} from '../systems/mindPalaceEngine';
import { resolveNpcScheduleSlot } from '../systems/scheduleEngine';
import { WORLD_BUNDLE } from '../data/world';

export type ActiveModal =
  | null
  | 'mind_palace'
  | 'journal'
  | 'map'
  | 'saves'
  | 'settings'
  | 'loop_reset'
  | 'ending'
  | 'debug';

export interface ActiveDialogSession {
  npcId: string;
  graphId: string;
  currentNodeId: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  kind: 'clue' | 'deduction' | 'anchor' | 'event' | 'trust' | 'warning';
}

export interface NearbyFocus {
  kind: 'npc' | 'inspectable' | 'gate';
  id: string;
  label: string;
  sublabel: string;
  canInteract: boolean;
  canEavesdrop?: boolean;
  canFollow?: boolean;
  lockedReason?: string;
}

export interface WorldIndex {
  districtsById: Record<string, District>;
  locationsById: Record<string, Location>;
  npcsById: Record<string, Npc>;
  factsById: Record<string, Fact>;
  eventsById: Record<string, GameEvent>;
  endingsById: Record<string, Ending>;
}

function buildWorldIndex(): WorldIndex {
  const districtsById: Record<string, District> = {};
  const locationsById: Record<string, Location> = {};
  const npcsById: Record<string, Npc> = {};
  const factsById: Record<string, Fact> = {};
  const eventsById: Record<string, GameEvent> = {};
  const endingsById: Record<string, Ending> = {};

  for (const d of WORLD_BUNDLE.districts) districtsById[d.id] = d;
  for (const l of WORLD_BUNDLE.locations) locationsById[l.id] = l;
  for (const n of WORLD_BUNDLE.npcs) npcsById[n.id] = n;
  for (const f of WORLD_BUNDLE.facts) factsById[f.id] = f;
  for (const e of WORLD_BUNDLE.events) eventsById[e.id] = e;
  for (const en of WORLD_BUNDLE.endings) endingsById[en.id] = en;

  return { districtsById, locationsById, npcsById, factsById, eventsById, endingsById };
}

export const WORLD_INDEX = buildWorldIndex();

export function createInitialGameState(
  identity: PlayerIdentity = { name: 'Vesper', gender: 'female' },
  hasStarted = false,
): GameState {
  const initialTrust: Record<string, number> = {};
  for (const npc of WORLD_BUNDLE.npcs) {
    initialTrust[npc.id] = npc.initialTrust;
  }

  let state: GameState = {
    version: CURRENT_SAVE_VERSION,
    run: {
      minutesOfDay: DAY_START_MINUTES,
      currentDistrictId: 'zahnradgassen',
      currentLocationId: 'werkstatt',
      flags: [],
      inspectedToday: [],
      talkedToday: [],
      triggeredEventsToday: [],
      anchorChargesUsedToday: 0,
      anchorChargesMaxPerLoop: 3,
      dailyLog: [
        {
          time: DAY_START_MINUTES,
          text: 'Erwachen in der alten Uhrmacherei. Die gesprungene Taschenuhr tickt gegen die Schläfe.',
        },
      ],
      isPaused: false,
    },
    meta: {
      player: identity,
      hasStarted,
      loopCount: 1,
      knownFacts: {},
      fadedFactIds: [],
      discoveredDeductions: [],
      boardPositions: {},
      npcTrust: initialTrust,
      observedSchedules: {},
      unlockedEndings: [],
      lastResetReport: null,
      activeEndingId: null,
    },
    settings: {
      timeScale: 1,
      fontScale: 1,
      highContrast: false,
      reduceMotion: false,
      masterVolume: 0.45,
      muted: false,
      showScheduleHints: true,
      graphicsQuality: 'auto',
      touchControls: 'auto',
    },
  };

  // Core starter facts
  const starterFactIds = ['fakt_taschenuhr', 'fakt_absturz_1800'];
  for (const fId of starterFactIds) {
    const f = WORLD_INDEX.factsById[fId];
    if (f) state = grantFactToState(state, f);
  }

  return state;
}

type Listener = () => void;

class GameStore {
  private state: GameState = createInitialGameState();
  private listeners = new Set<Listener>();
  private activeModal: ActiveModal = null;
  private activeDialog: ActiveDialogSession | null = null;
  private toasts: ToastNotice[] = [];
  private toastSeq = 1;
  private catastrophePending = false;
  private nearbyFocus: NearbyFocus | null = null;
  private trackedNpcId: string | null = null;
  private eavesdroppedToday = new Set<string>();

  constructor() {
    this.syncDocumentAccessibility();
  }

  public getState(): GameState {
    return this.state;
  }

  public getActiveModal(): ActiveModal {
    return this.activeModal;
  }

  public getActiveDialog(): ActiveDialogSession | null {
    return this.activeDialog;
  }

  public getToasts(): ToastNotice[] {
    return this.toasts;
  }

  public isCatastrophePending(): boolean {
    return this.catastrophePending;
  }

  public getNearbyFocus(): NearbyFocus | null {
    return this.nearbyFocus;
  }

  public getTrackedNpcId(): string | null {
    return this.trackedNpcId;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.syncDocumentAccessibility();
    audioEngine.updateTime(this.state.run.minutesOfDay);
    audioEngine.setSettings(this.state.settings.masterVolume, this.state.settings.muted);
    for (const listener of this.listeners) {
      listener();
    }
  }

  private syncDocumentAccessibility(): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--font-scale', String(this.state.settings.fontScale));
    root.classList.toggle('high-contrast', this.state.settings.highContrast);
    root.classList.toggle('reduce-motion', this.state.settings.reduceMotion);
  }

  public pushToast(title: string, detail: string, kind: ToastNotice['kind'] = 'clue'): void {
    const id = this.toastSeq++;
    this.toasts = [...this.toasts.slice(-3), { id, title, detail, kind }];
    this.emit();
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        this.dismissToast(id);
      }, 4800);
    }
  }

  public dismissToast(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.emit();
  }

  public startNewGame(identity: PlayerIdentity): void {
    audioEngine.unlockAndStart();
    this.state = createInitialGameState(identity, true);
    this.activeModal = null;
    this.activeDialog = null;
    this.catastrophePending = false;
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public tryResumeAutosave(): boolean {
    const fallback = createInitialGameState();
    const loaded = loadGameFromSlot('autosave', fallback);
    if (!loaded || !loaded.meta.hasStarted) return false;
    audioEngine.unlockAndStart();
    this.state = loaded;
    this.activeModal = null;
    this.activeDialog = null;
    this.emit();
    return true;
  }

  public setModal(modal: ActiveModal): void {
    this.activeModal = modal;
    this.emit();
  }

  public togglePause(): void {
    this.setPaused(!this.state.run.isPaused);
  }

  public setPaused(paused: boolean): void {
    if (this.state.run.isPaused === paused) return;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        isPaused: paused,
      },
    };
    this.emit();
  }

  public pauseForLifecycle(): void {
    if (!this.state.meta.hasStarted || this.state.meta.activeEndingId) return;
    if (!this.state.run.isPaused) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          isPaused: true,
        },
      };
      this.emit();
    }
    this.saveToSlot('autosave', 'Automatischer Spielstand');
  }

  public advanceTime(deltaMinutes: number): void {
    if (
      !this.state.meta.hasStarted ||
      this.state.run.isPaused ||
      this.activeDialog !== null ||
      this.activeModal !== null ||
      this.catastrophePending ||
      this.state.meta.activeEndingId !== null
    ) {
      return;
    }

    this.forceAdvanceTime(deltaMinutes);
  }

  public skipTimeMinutes(minutes: number): void {
    if (this.catastrophePending || this.state.meta.activeEndingId) return;
    this.forceAdvanceTime(minutes);
    this.addDailyLog(`Du wartest eine Weile und beobachtest den Lauf der Uhr.`);
    this.emit();
  }

  private forceAdvanceTime(deltaMinutes: number): void {
    const prevMin = this.state.run.minutesOfDay;
    const nextMin = Math.min(DAY_END_MINUTES, prevMin + deltaMinutes);
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        minutesOfDay: nextMin,
      },
    };

    // Check timed world events
    this.checkTriggeredEvents();

    // Observe NPCs currently at player's location
    this.recordCurrentLocationObservations();

    if (nextMin >= DAY_END_MINUTES && !this.catastrophePending && !this.state.meta.activeEndingId) {
      this.triggerEighteenHundredCatastrophe();
    } else {
      this.emit();
    }
  }

  private checkTriggeredEvents(): void {
    for (const ev of WORLD_BUNDLE.events) {
      if (this.state.run.triggeredEventsToday.includes(ev.id)) continue;
      if (ev.triggerTime !== undefined && this.state.run.minutesOfDay < ev.triggerTime) continue;
      if (!evaluateCondition(ev.condition, this.state)) continue;

      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          triggeredEventsToday: [...this.state.run.triggeredEventsToday, ev.id],
        },
      };

      if (ev.effects) {
        this.applyEffectsInternal(ev.effects);
      }
      this.addDailyLog(`[Ereignis] ${ev.title}: ${ev.description}`);
      this.pushToast(ev.title, ev.description, 'event');
    }
  }

  private recordCurrentLocationObservations(): void {
    const locId = this.state.run.currentLocationId;
    const nextObserved = { ...this.state.meta.observedSchedules };
    let changed = false;

    for (const npc of WORLD_BUNDLE.npcs) {
      const slot = resolveNpcScheduleSlot(npc, this.state);
      if (slot && slot.locationId === locId) {
        const locName = WORLD_INDEX.locationsById[locId]?.name ?? locId;
        const entry = `${formatGameTime(slot.startMin)}–${formatGameTime(slot.endMin)}: ${locName} (${slot.activity})`;
        const list = nextObserved[npc.id] ?? [];
        if (!list.includes(entry)) {
          nextObserved[npc.id] = [...list, entry];
          changed = true;
        }
      }
    }

    if (changed) {
      this.state = {
        ...this.state,
        meta: {
          ...this.state.meta,
          observedSchedules: nextObserved,
        },
      };
    }
  }

  public travelToLocation(locationId: string): boolean {
    const loc = WORLD_INDEX.locationsById[locationId];
    if (!loc) return false;
    const district = WORLD_INDEX.districtsById[loc.districtId];
    if (!district) return false;

    if (!evaluateCondition(district.unlockCondition, this.state)) {
      this.pushToast('Bezirk versperrt', 'Dir fehlt ein Schlüsselhinweis oder Zugang.', 'warning');
      return false;
    }
    if (!evaluateCondition(loc.unlockCondition, this.state)) {
      this.pushToast(
        'Zugang verwehrt',
        'Dieser Ort erfordert eine Erkenntnis oder Schlüssel.',
        'warning',
      );
      return false;
    }

    const switchingDistrict = loc.districtId !== this.state.run.currentDistrictId;
    const travelCost =
      locationId === this.state.run.currentLocationId ? 0 : switchingDistrict ? 15 : 5;

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        currentDistrictId: loc.districtId,
        currentLocationId: loc.id,
      },
    };
    this.activeModal = null;
    this.activeDialog = null;

    if (travelCost > 0) {
      this.forceAdvanceTime(travelCost);
    } else {
      this.recordCurrentLocationObservations();
      this.emit();
    }
    this.addDailyLog(`Ort betreten: ${loc.name} (${district.name}).`);
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    return true;
  }

  /**
   * Silently synchronizes currentLocationId when the player walks on foot across
   * zones within the active 3D district diorama without jumping the clock.
   */
  public syncWalkedLocation(locationId: string): boolean {
    if (locationId === this.state.run.currentLocationId) return true;
    const loc = WORLD_INDEX.locationsById[locationId];
    if (!loc || loc.districtId !== this.state.run.currentDistrictId) return false;
    if (!evaluateCondition(loc.unlockCondition, this.state)) {
      return false;
    }

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        currentLocationId: loc.id,
      },
    };
    this.recordCurrentLocationObservations();
    this.addDailyLog(`Zu Fuß erreicht: ${loc.name}.`);
    this.emit();
    return true;
  }

  public setNearbyFocus(focus: NearbyFocus | null): void {
    const prev = this.nearbyFocus;
    if (
      prev?.kind === focus?.kind &&
      prev?.id === focus?.id &&
      prev?.canInteract === focus?.canInteract &&
      prev?.canEavesdrop === focus?.canEavesdrop &&
      prev?.sublabel === focus?.sublabel
    ) {
      return;
    }
    this.nearbyFocus = focus;
    this.emit();
  }

  public toggleTrackNpc(npcId: string | null): void {
    const next = this.trackedNpcId === npcId ? null : npcId;
    this.trackedNpcId = next;
    if (next) {
      const npc = WORLD_INDEX.npcsById[next];
      if (npc) {
        this.pushToast('Verfolgung aktiv', `Du behältst ${npc.name} im Blick.`, 'clue');
      }
    }
    this.emit();
  }

  public eavesdropOnNpc(npcId: string): void {
    const npc = WORLD_INDEX.npcsById[npcId];
    if (!npc) return;
    const slot = resolveNpcScheduleSlot(npc, this.state);
    const slotKey = `${npcId}:${slot?.startMin ?? 'idle'}:${slot?.locationId ?? ''}`;

    const whisperByNpc: Record<string, string> = {
      martha:
        '„Das weiße Siegel auf dem Bolzen-Auftrag… warum habe ich nicht gefragt, wofür zwölf Tonnen Messing sind?“',
      pip: '„Hast du gesehen? Der Archivar hat heute schon dreimal in der alten Uhrmacherei gewühlt!“',
      jelena:
        '„Sechs versiegelte Briefe fürs Glasviertel und kein einziger trägt ein Rücksendedatum.“',
      bramm:
        '„Hier steht es schwarz auf weiß: Vor zehn Jahren gab es bereits einen Ersten Konstrukteur…“',
      dorn: '„Acht Plätze auf der Albatros. Kein Platz für Geschwätz über Risse im Chronarchen.“',
      isolde:
        '„Diese Augen auf dem Porträt… ich kenne dieses Gesicht, auch wenn Meridian es vergessen hat.“',
      cassian:
        '„Das Torwort ändert sich nie: AUREA-XII. Und der Rat zahlt gut dafür, dass es niemand flüstert.“',
      greta:
        '„Um 17:50 schleicht Ratsherr Dorn zum Landesteg. Ich habe seinen Koffer selbst gewogen.“',
      nadia:
        '„Wenn der Hauptträger bei Dock 7 fällt, hält nichts mehr das Gleichgewicht über dem Abgrund.“',
      tarek:
        '„Die Zünder stehen auf 17:45 – Viertel vor sechs. Fünfzehn Minuten bevor die Uhr zwölf schlägt.“',
      helena:
        '„Immer mehr Arbeiter vergessen die Namen ihrer Familien. Als würde jede Welle etwas wegschleifen.“',
      clara:
        '„Der Absturz ist kein Zufall! Die Gravitationsbremse bekommt um 18:00 einen künstlichen Impuls.“',
      lukas:
        '„Die letzte Depesche vom Festland spricht vom Aschmeer… draußen wartet kein Frieden auf uns.“',
      nullsieben:
        '„Protokoll 319 aktiv. Konstrukteur-Signatur erkannt. Abweichung: 0,04 Sekunden.“',
      gideon:
        '„Noch ein Umlauf. Solange die Unruh zurückspringt, erreicht das Feuer von draußen euch nicht.“',
      seraphina:
        '„Die zwölfte Saite schwingt falsch. Wenn alle drei Stimmen zusammenklingen, öffnet sich ein Spalt.“',
    };

    const quote =
      whisperByNpc[npcId] ??
      `„${slot?.activity ?? 'Murmelt unruhig vor sich hin, während der Zeiger vorrückt.'}“`;

    this.recordCurrentLocationObservations();
    if (!this.eavesdroppedToday.has(slotKey)) {
      this.eavesdroppedToday.add(slotKey);
      this.addDailyLog(`Belauscht (${npc.name}): ${quote}`);
    }
    this.pushToast(`Belauscht: ${npc.name}`, quote, 'clue');
    this.emit();
  }

  public inspectObject(inspectableId: string): void {
    const loc = WORLD_INDEX.locationsById[this.state.run.currentLocationId];
    let item = loc?.inspectables.find((i) => i.id === inspectableId);
    if (!item) {
      for (const candidate of WORLD_BUNDLE.locations) {
        if (candidate.districtId !== this.state.run.currentDistrictId) continue;
        if (!evaluateCondition(candidate.unlockCondition, this.state)) continue;
        const found = candidate.inspectables.find((i) => i.id === inspectableId);
        if (found) {
          item = found;
          break;
        }
      }
    }
    if (!item) return;
    if (!evaluateCondition(item.condition, this.state)) {
      this.pushToast(item.name, 'Dir fehlt noch das nötige Wissen, um dies zu deuten.', 'warning');
      return;
    }
    if (!item.repeatable && this.state.run.inspectedToday.includes(item.id)) {
      this.pushToast(item.name, 'Heute bereits gründlich untersucht.', 'clue');
      return;
    }

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        inspectedToday: item.repeatable
          ? this.state.run.inspectedToday
          : [...this.state.run.inspectedToday, item.id],
      },
    };

    this.applyEffectsInternal(item.effects);
    this.addDailyLog(`Untersucht: ${item.name}.`);
    this.emit();
  }

  public startDialog(npcId: string): void {
    const npc = WORLD_INDEX.npcsById[npcId];
    if (!npc) return;
    const graph = WORLD_BUNDLE.dialogs[npc.rootDialogId];
    if (!graph) return;

    let entryNodeId = graph.entryNodes[0] ?? '';
    for (const candidateId of graph.entryNodes) {
      const node = graph.nodes[candidateId];
      if (node && evaluateCondition(node.condition, this.state)) {
        entryNodeId = candidateId;
        break;
      }
    }

    if (!entryNodeId || !graph.nodes[entryNodeId]) return;

    const entryNode = graph.nodes[entryNodeId];
    if (entryNode.effects) {
      this.applyEffectsInternal(entryNode.effects);
    }

    if (!this.state.run.talkedToday.includes(npcId)) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          talkedToday: [...this.state.run.talkedToday, npcId],
        },
      };
    }

    this.activeDialog = {
      npcId,
      graphId: graph.id,
      currentNodeId: entryNodeId,
    };
    this.recordCurrentLocationObservations();
    this.emit();
  }

  public chooseDialogOption(choiceId: string): void {
    if (!this.activeDialog) return;
    const graph = WORLD_BUNDLE.dialogs[this.activeDialog.graphId];
    const node = graph?.nodes[this.activeDialog.currentNodeId];
    if (!graph || !node) {
      this.activeDialog = null;
      this.emit();
      return;
    }

    const choice = node.choices.find((c) => c.id === choiceId);
    if (!choice) return;
    if (!evaluateCondition(choice.condition, this.state)) return;

    if (choice.effects) {
      this.applyEffectsInternal(choice.effects);
    }

    if (this.state.meta.activeEndingId) {
      this.activeDialog = null;
      this.emit();
      return;
    }

    if (!choice.nextNodeId || !graph.nodes[choice.nextNodeId]) {
      this.activeDialog = null;
      this.saveToSlot('autosave', 'Automatischer Spielstand');
      this.emit();
      return;
    }

    const nextNode = graph.nodes[choice.nextNodeId];
    if (nextNode.effects) {
      this.applyEffectsInternal(nextNode.effects);
    }

    this.activeDialog = {
      ...this.activeDialog,
      currentNodeId: nextNode.id,
    };
    this.emit();
  }

  public closeDialog(): void {
    this.activeDialog = null;
    this.emit();
  }

  private applyEffectsInternal(effects: Effect): void {
    if (effects.grantFacts) {
      for (const factId of effects.grantFacts) {
        const fact = WORLD_INDEX.factsById[factId];
        if (fact && !this.state.meta.knownFacts[factId]) {
          this.state = grantFactToState(this.state, fact);
          audioEngine.playClueChime();
          this.pushToast('Neue Erkenntnis', fact.title, 'clue');
          this.addDailyLog(`Erkenntnis gewonnen: ${fact.title}`);
        }
      }
    }

    if (effects.anchorFacts) {
      for (const factId of effects.anchorFacts) {
        const res = anchorFactInState(this.state, factId, WORLD_INDEX.factsById, true);
        if (res.success) {
          this.state = res.nextState;
          audioEngine.playAnchorSeal();
          const title = WORLD_INDEX.factsById[factId]?.title ?? factId;
          this.pushToast('Erinnerung verankert', title, 'anchor');
        }
      }
    }

    if (effects.deltaTrust) {
      const nextTrust = { ...this.state.meta.npcTrust };
      for (const [npcId, delta] of Object.entries(effects.deltaTrust)) {
        nextTrust[npcId] = (nextTrust[npcId] ?? 0) + delta;
        const npcName = WORLD_INDEX.npcsById[npcId]?.name ?? npcId;
        if (delta > 0) {
          this.pushToast(
            'Vertrauen gewachsen',
            `${npcName} vertraut dir mehr (+${delta}).`,
            'trust',
          );
        } else if (delta < 0) {
          this.pushToast(
            'Vertrauen gesunken',
            `${npcName} ist misstrauischer (${delta}).`,
            'warning',
          );
        }
      }
      this.state = {
        ...this.state,
        meta: {
          ...this.state.meta,
          npcTrust: nextTrust,
        },
      };
    }

    if (effects.setFlags) {
      const merged = Array.from(new Set([...this.state.run.flags, ...effects.setFlags]));
      this.state = {
        ...this.state,
        run: { ...this.state.run, flags: merged },
      };
    }

    if (effects.clearFlags) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          flags: this.state.run.flags.filter((f) => !effects.clearFlags?.includes(f)),
        },
      };
    }

    if (effects.journalNote) {
      this.addDailyLog(effects.journalNote);
    }

    if (effects.advanceMinutes && effects.advanceMinutes > 0) {
      const nextMin = Math.min(
        DAY_END_MINUTES,
        this.state.run.minutesOfDay + effects.advanceMinutes,
      );
      this.state = {
        ...this.state,
        run: { ...this.state.run, minutesOfDay: nextMin },
      };
    }

    if (effects.triggerEnding) {
      this.triggerEnding(effects.triggerEnding);
    }
  }

  public combineMindPalaceFacts(
    factIdA: string,
    factIdB: string,
  ): {
    matched: boolean;
    title?: string;
    insightText?: string;
    alreadyDiscovered?: boolean;
  } {
    const res = attemptDeduction(
      this.state,
      factIdA,
      factIdB,
      WORLD_BUNDLE.deductions,
      WORLD_INDEX.factsById,
    );

    if (!res.matchedDeduction) {
      return { matched: false };
    }

    this.state = res.nextState;
    if (!res.alreadyDiscovered) {
      audioEngine.playDeductionChord();
      this.pushToast('Schlussfolgerung!', res.matchedDeduction.title, 'deduction');
      this.addDailyLog(`Gedankenpalast: ${res.matchedDeduction.title}`);
      this.saveToSlot('autosave', 'Automatischer Spielstand');
    }
    this.emit();
    return {
      matched: true,
      title: res.matchedDeduction.title,
      insightText: res.matchedDeduction.insightText,
      alreadyDiscovered: res.alreadyDiscovered,
    };
  }

  public updateMindPalaceCardPosition(factId: string, x: number, y: number): void {
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        boardPositions: {
          ...this.state.meta.boardPositions,
          [factId]: { x, y },
        },
      },
    };
    this.emit();
  }

  public anchorFact(factId: string): { success: boolean; reason?: string } {
    const res = anchorFactInState(this.state, factId, WORLD_INDEX.factsById, false);
    if (!res.success) {
      if (res.reason) this.pushToast('Verankerung', res.reason, 'warning');
      return { success: false, reason: res.reason };
    }
    this.state = res.nextState;
    audioEngine.playAnchorSeal();
    const title = WORLD_INDEX.factsById[factId]?.title ?? factId;
    this.pushToast('Erinnerung verankert', `${title} überdauert nun jede Schleife.`, 'anchor');
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
    return { success: true };
  }

  public triggerEighteenHundredCatastrophe(): void {
    if (this.catastrophePending || this.state.meta.activeEndingId) return;
    this.catastrophePending = true;
    this.activeDialog = null;
    this.activeModal = null;
    audioEngine.playCatastropheBell();
    this.emit();

    if (typeof window !== 'undefined') {
      window.setTimeout(
        () => {
          this.completeLoopReset();
        },
        this.state.settings.reduceMotion ? 350 : 2800,
      );
    } else {
      this.completeLoopReset();
    }
  }

  public completeLoopReset(): void {
    const decayed = applyMemoryDecayOnReset(this.state, WORLD_INDEX.factsById);
    const nextLoop = decayed.nextState.meta.loopCount + 1;

    this.state = {
      ...decayed.nextState,
      run: {
        minutesOfDay: DAY_START_MINUTES,
        currentDistrictId: 'zahnradgassen',
        currentLocationId: 'werkstatt',
        flags: [],
        inspectedToday: [],
        talkedToday: [],
        triggeredEventsToday: [],
        anchorChargesUsedToday: 0,
        anchorChargesMaxPerLoop: 3,
        dailyLog: [
          {
            time: DAY_START_MINUTES,
            text: `Schleife ${nextLoop}: Erwachen in der Werkstatt um 06:00. Der Chronarch setzt wieder an.`,
          },
        ],
        isPaused: false,
      },
      meta: {
        ...decayed.nextState.meta,
        loopCount: nextLoop,
      },
    };

    this.catastrophePending = false;
    this.nearbyFocus = null;
    this.eavesdroppedToday.clear();
    this.activeModal = 'loop_reset';
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public triggerEnding(endingId: string): void {
    const ending = WORLD_INDEX.endingsById[endingId];
    if (!ending) return;
    if (!evaluateCondition(ending.condition, this.state)) {
      this.pushToast(
        'Voraussetzung fehlt',
        'Dieses Ende ist unter den aktuellen Umständen nicht erreichbar.',
        'warning',
      );
      return;
    }

    const unlocked = Array.from(new Set([...this.state.meta.unlockedEndings, ending.id]));
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        unlockedEndings: unlocked,
        activeEndingId: ending.id,
      },
    };
    this.activeDialog = null;
    this.activeModal = 'ending';
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public continueAfterEnding(): void {
    // Allow replaying another loop while keeping unlocked endings & meta knowledge
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        activeEndingId: null,
      },
    };
    this.completeLoopReset();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.state = {
      ...this.state,
      settings: {
        ...this.state.settings,
        ...partial,
      },
    };
    this.emit();
  }

  public saveToSlot(slotId: string, label: string): boolean {
    const locName = WORLD_INDEX.locationsById[this.state.run.currentLocationId]?.name ?? 'Meridian';
    const ok = saveGameToSlot(slotId, label, this.state, locName);
    if (ok && slotId !== 'autosave') {
      this.pushToast('Spielstand gespeichert', label, 'anchor');
    }
    return ok;
  }

  public loadFromSlot(slotId: string): boolean {
    const loaded = loadGameFromSlot(slotId, createInitialGameState());
    if (!loaded) return false;
    audioEngine.unlockAndStart();
    this.state = loaded;
    this.activeModal = null;
    this.activeDialog = null;
    this.catastrophePending = false;
    this.pushToast('Spielstand geladen', `Schleife ${loaded.meta.loopCount}`, 'anchor');
    this.emit();
    return true;
  }

  public exportCurrentSave(): string {
    return exportSaveJson(this.state);
  }

  public importSave(jsonText: string): boolean {
    const imported = importSaveJson(jsonText, createInitialGameState());
    if (!imported) {
      this.pushToast(
        'Import fehlgeschlagen',
        'Die Speicherdatei ist ungültig oder beschädigt.',
        'warning',
      );
      return false;
    }
    this.state = imported;
    this.activeModal = null;
    this.activeDialog = null;
    this.saveToSlot('autosave', 'Importierter Spielstand');
    this.pushToast('Spielstand importiert', `Schleife ${imported.meta.loopCount}`, 'anchor');
    this.emit();
    return true;
  }

  // Debug helpers (dev-mode / debug overlay)
  public debugGrantAllFacts(): void {
    let next = this.state;
    for (const fact of WORLD_BUNDLE.facts) {
      next = grantFactToState(next, fact);
      const res = anchorFactInState(next, fact.id, WORLD_INDEX.factsById, true);
      next = res.nextState;
    }
    this.state = next;
    this.pushToast('Debug', 'Alle Fakten freigeschaltet und verankert.', 'clue');
    this.emit();
  }

  public debugSetMinutes(minutesOfDay: number): void {
    this.forceAdvanceTime(Math.max(0, minutesOfDay - this.state.run.minutesOfDay));
    if (minutesOfDay < this.state.run.minutesOfDay) {
      this.state = {
        ...this.state,
        run: { ...this.state.run, minutesOfDay: Math.max(DAY_START_MINUTES, minutesOfDay) },
      };
      this.emit();
    }
  }

  public debugBoostAllTrust(amount = 4): void {
    const nextTrust = { ...this.state.meta.npcTrust };
    for (const npc of WORLD_BUNDLE.npcs) {
      nextTrust[npc.id] = (nextTrust[npc.id] ?? 0) + amount;
    }
    this.state = {
      ...this.state,
      meta: { ...this.state.meta, npcTrust: nextTrust },
    };
    this.pushToast('Debug', `Vertrauen aller NPCs um +${amount} erhöht.`, 'trust');
    this.emit();
  }

  public debugSetFlag(flag: string): void {
    if (!this.state.run.flags.includes(flag)) {
      this.state = {
        ...this.state,
        run: { ...this.state.run, flags: [...this.state.run.flags, flag] },
      };
      this.emit();
    }
  }

  private addDailyLog(text: string): void {
    const time = this.state.run.minutesOfDay;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        dailyLog: [...this.state.run.dailyLog.slice(-49), { time, text }],
      },
    };
  }
}

export const gameStore = new GameStore();
