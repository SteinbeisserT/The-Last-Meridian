import { evaluateCondition } from './conditions';
import {
  deriveQuestState,
  getDayPlanTimeline,
  getMorningSuggestion,
  getNextSteps,
  getTickHintForQuest,
  worldEventBus,
  type DayPlanItem,
  type DerivedQuestState,
  type GuidanceMode,
  type NextStepRecommendation,
  type PrologueState,
  type QuestStatus,
  type TimelineEntry,
} from './quests';
import {
  CURRENT_SAVE_VERSION,
  exportSaveJson,
  importSaveJson,
  inspectAutosave,
  listValidBackupSlots,
  loadGameFromSlot,
  loadStandaloneSettings,
  saveGameToSlot,
  saveStandaloneSettings,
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
import eavesdropRewardsData from '../data/eavesdropRewards.json';
import { QUEST_BUNDLE } from '../data/quests';
import { WORLD_BUNDLE } from '../data/world';
import { audioEngine } from '../systems/audioEngine';
import {
  anchorFactInState,
  applyMemoryDecayOnReset,
  attemptDeduction,
  grantFactToState,
} from '../systems/mindPalaceEngine';
import { resolveNpcScheduleSlot } from '../systems/scheduleEngine';

export type ActiveModal =
  | null
  | 'mind_palace'
  | 'journal'
  | 'map'
  | 'saves'
  | 'settings'
  | 'loop_reset'
  | 'ending'
  | 'recap'
  | 'pause_watch'
  | 'endings_gallery'
  | 'credits'
  | 'debug';

export interface MainMenuSummary {
  mode: 'fresh' | 'resume' | 'true_end' | 'corrupted';
  day: number;
  act: number;
  minutesOfDay: number;
  locationName: string;
  memoryRatio: number;
  knownFactsCount: number;
  fadedFactsCount: number;
  unlockedEndings: string[];
  backupSlotsCount: number;
}

export type JournalTabId = 'faden' | 'spuren' | 'heute' | 'menschen' | 'enden';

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

export interface ActiveTickHint {
  questId: string;
  questTitle: string;
  level: 1 | 2 | 3;
  text: string;
  subtitle: string;
  targetLocationId?: string;
  targetNpcId?: string;
  requestedAtMs: number;
}

export interface ActiveWalkCue {
  locationId: string;
  npcId?: string;
  expiresAtMs: number;
}

export interface NearbyFocus {
  kind: 'npc' | 'inspectable' | 'gate' | 'chalk';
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

const EAVESDROP_REWARDS_BY_NPC: Record<string, { grantFacts: string[]; description: string }> =
  Object.fromEntries(eavesdropRewardsData.rewards.map((r) => [r.npcId, r]));

export function createInitialGameState(
  identity: PlayerIdentity = { name: 'Elena', gender: 'female' },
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
      observedTargetsToday: [],
      heardNpcsToday: [],
      followedNpcsToday: [],
      decidedToday: [],
      triggeredEventsToday: [],
      anchorChargesUsedToday: 0,
      anchorChargesMaxPerLoop: 3,
      dailyLog: [
        {
          time: DAY_START_MINUTES,
          text: '3. Nebelmond, Jahr 214 – Erwachen in der Dachkammer über dem Atelier „Zur Letzten Stunde“. Tick sitzt auf dem Bettpfosten und pfeift leise.',
        },
        {
          time: DAY_START_MINUTES,
          text: '[Gedächtnis]: „Heute ist der Dritte. Es war schon gestern der Dritte.“ · [Trotz]: „Dann machen wir den Dritten eben richtig.“',
        },
      ],
      isPaused: false,
      morningSuggestionShownToday: false,
      remindedPlanItemIds: [],
      pendingWalkTarget: null,
      factsGainedCount: 0,
      trustGainedCount: 0,
    },
    meta: {
      player: identity,
      hasStarted,
      loopCount: 1,
      sleepInLoops: 0,
      cutterPassengers: [],
      knownFacts: {},
      fadedFactIds: [],
      discoveredDeductions: [],
      boardPositions: {},
      npcTrust: initialTrust,
      observedSchedules: {},
      unlockedEndings: [],
      lastResetReport: null,
      activeEndingId: null,
      guidanceMode: 'standard',
      prologue: {
        completed: true,
        currentBeat: 'done',
        skippedCutscenes: [],
        p2Examined: [],
        tickWound: true,
        noteRead: true,
        recapShownForLoop: 0,
      },
      dayPlanItems: [],
      conscienceChoices: {},
      foundChalkMarks: [],
      heardClockHours: [6],
      unproductiveLoops: 0,
      hadProgressThisLoop: false,
      lastProactiveHintLoop: 0,
      solvedQuestIds: [],
    },
    settings: loadStandaloneSettings({
      timeScale: 1,
      fontScale: 1,
      highContrast: false,
      reduceMotion: false,
      masterVolume: 0.45,
      muted: false,
      showScheduleHints: true,
      graphicsQuality: 'auto',
      touchControls: 'auto',
      showMorningSuggestion: true,
      showWorldMarkers: true,
      showChalkMarks: true,
    }),
  };

  // Core starter facts (F001: Atelier & Tresor, F002: Der 18:00-Schlag des Chronarchen)
  const starterFactIds = ['F001', 'F002'];
  for (const fId of starterFactIds) {
    const f = WORLD_INDEX.factsById[fId];
    if (f) state = grantFactToState(state, f);
  }
  state = {
    ...state,
    run: {
      ...state.run,
      factsGainedCount: 0,
      trustGainedCount: 0,
    },
  };

  return state;
}

type Listener = () => void;

class GameStore {
  private state: GameState = createInitialGameState();
  private listeners = new Set<Listener>();
  private activeModal: ActiveModal = null;
  private activeJournalTab: JournalTabId = 'faden';
  private focusedQuestId: string | null = null;
  private focusedMindPalaceFactId: string | null = null;
  private activeDialog: ActiveDialogSession | null = null;
  private toasts: ToastNotice[] = [];
  private toastSeq = 1;
  private catastrophePending = false;
  private nearbyFocus: NearbyFocus | null = null;
  private trackedNpcId: string | null = null;
  private eavesdroppedToday = new Set<string>();
  private activeTickHint: ActiveTickHint | null = null;
  private tickHintLevelsByQuest: Record<string, 1 | 2 | 3> = {};
  private activeWalkCue: ActiveWalkCue | null = null;
  private lastQuestToastAtMs = 0;
  private knownQuestStatusMap = new Map<string, QuestStatus>();

  constructor() {
    this.syncDocumentAccessibility();
    this.syncQuestStatusBaseline();
  }

  public getState(): GameState {
    return this.state;
  }

  public getActiveModal(): ActiveModal {
    return this.activeModal;
  }

  public getActiveJournalTab(): JournalTabId {
    return this.activeJournalTab;
  }

  public getFocusedQuestId(): string | null {
    return this.focusedQuestId;
  }

  public getFocusedMindPalaceFactId(): string | null {
    return this.focusedMindPalaceFactId;
  }

  public getActiveDialog(): ActiveDialogSession | null {
    return this.activeDialog;
  }

  public getToasts(): ToastNotice[] {
    return this.toasts;
  }

  public getActiveTickHint(): ActiveTickHint | null {
    return this.activeTickHint;
  }

  public getActiveWalkCue(): ActiveWalkCue | null {
    if (this.activeWalkCue && Date.now() > this.activeWalkCue.expiresAtMs) {
      this.activeWalkCue = null;
    }
    return this.activeWalkCue;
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

  public getDerivedQuests(): DerivedQuestState[] {
    return deriveQuestState(this.state, QUEST_BUNDLE, WORLD_INDEX.factsById);
  }

  public getNextQuestSteps(limit = 5): NextStepRecommendation[] {
    return getNextSteps(this.state, this.getDerivedQuests(), WORLD_INDEX.factsById, limit);
  }

  public getDayPlan(): TimelineEntry[] {
    return getDayPlanTimeline(this.state, this.getDerivedQuests());
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.reconcileQuestProgression();
    this.syncDocumentAccessibility();
    audioEngine.updateTime(this.state.run.minutesOfDay);
    audioEngine.setSettings(this.state.settings.masterVolume, this.state.settings.muted);
    const trueEndSilent =
      !this.state.meta.hasStarted &&
      this.getMainMenuSummary().mode === 'true_end';
    audioEngine.setClockTickEnabled(!trueEndSilent);
    for (const listener of this.listeners) {
      listener();
    }
  }

  private syncQuestStatusBaseline(): void {
    const derived = this.getDerivedQuests();
    this.knownQuestStatusMap.clear();
    for (const d of derived) {
      this.knownQuestStatusMap.set(d.quest.id, d.status);
    }
  }

  private reconcileQuestProgression(): void {
    const derived = this.getDerivedQuests();
    const solvedMetaIds = new Set(this.state.meta.solvedQuestIds);
    let solvedChanged = false;
    let newlyOpenedTitle: string | null = null;
    let newlySolvedTitle: string | null = null;

    for (const d of derived) {
      const prevStatus = this.knownQuestStatusMap.get(d.quest.id);
      if (d.status === 'solved' && d.quest.persistence === 'meta' && !solvedMetaIds.has(d.quest.id)) {
        solvedMetaIds.add(d.quest.id);
        solvedChanged = true;
      }

      if (this.state.meta.hasStarted && prevStatus && prevStatus !== d.status) {
        if (d.status === 'open' && (prevStatus === 'hidden' || prevStatus === 'dormant' || prevStatus === 'hinted')) {
          if (!newlyOpenedTitle && d.quest.type !== 'ending') {
            newlyOpenedTitle = d.quest.title;
          }
          this.addDailyLog(`Neue Spur im Journal: ${d.quest.title}`);
        } else if (d.status === 'solved' && prevStatus !== 'solved' && d.quest.type !== 'ending') {
          if (!newlySolvedTitle) {
            newlySolvedTitle = d.quest.title;
          }
        }
      }
      this.knownQuestStatusMap.set(d.quest.id, d.status);
    }

    if (solvedChanged) {
      this.state = {
        ...this.state,
        meta: {
          ...this.state.meta,
          solvedQuestIds: Array.from(solvedMetaIds),
          hadProgressThisLoop: true,
        },
      };
    }

    const now = Date.now();
    if (this.state.meta.hasStarted && now - this.lastQuestToastAtMs >= 5000) {
      if (newlySolvedTitle) {
        this.lastQuestToastAtMs = now;
        audioEngine.playTickWhistle('kurz');
        this.pushToastWithoutEmit('Frage geklärt', newlySolvedTitle, 'deduction');
      } else if (newlyOpenedTitle) {
        this.lastQuestToastAtMs = now;
        audioEngine.playTickWhistle('kurz');
        this.pushToastWithoutEmit('Neue Spur im Journal', newlyOpenedTitle, 'clue');
      }
    }
  }

  private pushToastWithoutEmit(
    title: string,
    detail: string,
    kind: ToastNotice['kind'] = 'clue',
  ): void {
    const id = this.toastSeq++;
    this.toasts = [...this.toasts.slice(-3), { id, title, detail, kind }];
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        this.dismissToast(id);
      }, 4800);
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
    this.pushToastWithoutEmit(title, detail, kind);
    this.emit();
  }

  public dismissToast(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    for (const listener of this.listeners) {
      listener();
    }
  }

  public startNewGame(identity: PlayerIdentity): void {
    audioEngine.unlockAndStart();
    audioEngine.setClockTickEnabled(true);
    const preservedSettings = { ...this.state.settings };
    const preservedEndings = [...this.state.meta.unlockedEndings];
    const initial = createInitialGameState(identity, true);
    this.state = {
      ...initial,
      settings: preservedSettings,
      meta: {
        ...initial.meta,
        knownFacts: {},
        unlockedEndings: preservedEndings,
        prologue: {
          completed: false,
          currentBeat: 'P0',
          skippedCutscenes: [],
          p2Examined: [],
          tickWound: false,
          noteRead: false,
          recapShownForLoop: 1,
        },
      },
    };
    this.activeModal = null;
    this.activeDialog = null;
    this.catastrophePending = false;
    this.activeTickHint = null;
    this.tickHintLevelsByQuest = {};
    this.syncQuestStatusBaseline();
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public tryResumeAutosave(): boolean {
    const fallback = createInitialGameState();
    const inspection = inspectAutosave(fallback);
    if (!inspection.valid || !inspection.state) return false;
    const loaded = inspection.state;
    audioEngine.unlockAndStart();
    audioEngine.setClockTickEnabled(true);
    this.state = {
      ...loaded,
      settings: {
        ...loaded.settings,
        ...this.state.settings,
      },
    };
    this.activeDialog = null;
    this.activeTickHint = null;
    this.syncQuestStatusBaseline();
    if (
      loaded.meta.prologue.completed &&
      loaded.meta.prologue.recapShownForLoop < loaded.meta.loopCount
    ) {
      this.activeModal = 'recap';
    } else {
      this.activeModal = null;
    }
    this.emit();
    return true;
  }

  public getMainMenuSummary(): MainMenuSummary {
    const fallback = createInitialGameState();
    const inspection = inspectAutosave(fallback);
    const backupSlots = listValidBackupSlots(fallback);

    if (inspection.corrupted) {
      return {
        mode: 'corrupted',
        day: inspection.meta?.loopCount ?? 1,
        act: 1,
        minutesOfDay: inspection.meta?.minutesOfDay ?? DAY_START_MINUTES,
        locationName: inspection.meta?.locationName ?? 'Unbekannter Ort',
        memoryRatio: 0.25,
        knownFactsCount: inspection.meta?.factsCount ?? 0,
        fadedFactsCount: 0,
        unlockedEndings: this.state.meta.unlockedEndings,
        backupSlotsCount: backupSlots.length,
      };
    }

    if (!inspection.valid || !inspection.state) {
      const hasTrueEnd = this.state.meta.unlockedEndings.includes('ende_neunzehn_uhr');
      return {
        mode: hasTrueEnd ? 'true_end' : 'fresh',
        day: 1,
        act: hasTrueEnd ? 5 : 1,
        minutesOfDay: hasTrueEnd ? 1081 : DAY_START_MINUTES,
        locationName: hasTrueEnd ? 'Pendelturm · 18:01 Uhr' : 'Atelier „Zur Letzten Stunde“',
        memoryRatio: 1,
        knownFactsCount: 0,
        fadedFactsCount: 0,
        unlockedEndings: this.state.meta.unlockedEndings,
        backupSlotsCount: backupSlots.length,
      };
    }

    const saved = inspection.state;
    const isTrueEnd = saved.meta.unlockedEndings.includes('ende_neunzehn_uhr');
    const knownCount = Object.keys(saved.meta.knownFacts).length;
    const fadedCount = saved.meta.fadedFactIds.length;
    const totalMemory = knownCount + fadedCount;
    const memoryRatio =
      totalMemory > 0 ? Math.max(0.08, Math.min(1, knownCount / totalMemory)) : 1;

    const derived = deriveQuestState(saved, QUEST_BUNDLE, WORLD_INDEX.factsById);
    let act = 1;
    for (const d of derived) {
      if (d.quest.type === 'main' && (d.status === 'open' || d.status === 'faded' || d.status === 'solved')) {
        act = Math.max(act, d.quest.act ?? 1);
      }
    }

    const locName = WORLD_INDEX.locationsById[saved.run.currentLocationId]?.name ?? 'Meridian';

    return {
      mode: isTrueEnd ? 'true_end' : 'resume',
      day: saved.meta.loopCount,
      act,
      minutesOfDay: isTrueEnd ? 1081 : saved.run.minutesOfDay,
      locationName: locName,
      memoryRatio,
      knownFactsCount: knownCount,
      fadedFactsCount: fadedCount,
      unlockedEndings: Array.from(
        new Set([...this.state.meta.unlockedEndings, ...saved.meta.unlockedEndings]),
      ),
      backupSlotsCount: backupSlots.length,
    };
  }

  public setModal(modal: ActiveModal): void {
    this.activeModal = modal;
    if (modal !== 'mind_palace') {
      this.focusedMindPalaceFactId = null;
    }
    this.emit();
  }

  public openPauseWatch(): void {
    if (!this.state.meta.hasStarted || this.catastrophePending || this.state.meta.activeEndingId) {
      return;
    }
    audioEngine.playPocketWatchOpen();
    this.activeModal = 'pause_watch';
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        isPaused: true,
      },
    };
    this.emit();
  }

  public closePauseWatch(): void {
    if (this.activeModal === 'pause_watch') {
      this.activeModal = null;
    }
    if (this.state.run.isPaused) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          isPaused: false,
        },
      };
    }
    this.emit();
  }

  public returnToTitleMenu(): void {
    if (this.state.meta.hasStarted && !this.catastrophePending) {
      this.saveToSlot('autosave', 'Automatischer Spielstand');
    }
    this.activeModal = null;
    this.activeDialog = null;
    this.activeTickHint = null;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        isPaused: false,
      },
      meta: {
        ...this.state.meta,
        hasStarted: false,
      },
    };
    this.emit();
  }

  public setJournalTab(tab: JournalTabId): void {
    this.activeJournalTab = tab;
    this.emit();
  }

  public openJournal(tab: JournalTabId = 'faden', questId?: string): void {
    this.activeJournalTab = tab;
    this.focusedQuestId = questId ?? null;
    this.activeModal = 'journal';
    this.emit();
  }

  public openMindPalaceWithFact(factId: string): void {
    this.focusedMindPalaceFactId = factId;
    this.activeModal = 'mind_palace';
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
      !this.state.meta.prologue.completed ||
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

    // Track full hour chimes (06..17) for secret QG02
    const prevHour = Math.floor(prevMin / 60);
    const nextHour = Math.floor(nextMin / 60);
    let heardHours = this.state.meta.heardClockHours;
    let flags = this.state.run.flags;
    if (nextHour > prevHour) {
      const updated = new Set(heardHours);
      for (let h = prevHour + 1; h <= Math.min(17, nextHour); h += 1) {
        if (h >= 6) updated.add(h);
      }
      heardHours = Array.from(updated).sort((a, b) => a - b);
      if (heardHours.filter((h) => h >= 6 && h <= 17).length >= 12 && !flags.includes('flag_qg02_zwölf_stunden')) {
        flags = [...flags, 'flag_qg02_zwölf_stunden'];
      }
    }

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        minutesOfDay: nextMin,
        flags,
      },
      meta: {
        ...this.state.meta,
        heardClockHours: heardHours,
      },
    };

    worldEventBus.emit('timeTick', { minutesOfDay: nextMin });

    this.checkTriggeredEvents();
    this.checkPlanReminders();
    this.recordCurrentLocationObservations();

    if (nextMin >= DAY_END_MINUTES && !this.catastrophePending && !this.state.meta.activeEndingId) {
      this.triggerEighteenHundredCatastrophe();
    } else {
      this.emit();
    }
  }

  private checkPlanReminders(): void {
    if (!this.state.meta.hasStarted || this.state.meta.guidanceMode === 'explorer') return;
    const timeline = this.getDayPlan();
    const min = this.state.run.minutesOfDay;
    const reminded = new Set(this.state.run.remindedPlanItemIds);
    let changed = false;

    for (const entry of timeline) {
      if (entry.kind !== 'plan' && entry.kind !== 'perfect_day') continue;
      if (reminded.has(entry.id)) continue;
      if (min >= entry.recommendedDepartureMin - 5 && min <= entry.timeMin) {
        reminded.add(entry.id);
        changed = true;
        const locName = WORLD_INDEX.locationsById[entry.locationId]?.name ?? entry.locationId;
        audioEngine.playTickWhistle('schnell');
        this.pushToastWithoutEmit(
          'Tick: [schnelles Pfeifen]',
          `${entry.title} · Aufbruch nach ${locName} (${formatGameTime(entry.timeMin)}).`,
          'event',
        );
        this.addDailyLog(
          `Tick erinnert: ${entry.title} in ${locName} (${formatGameTime(entry.timeMin)}).`,
        );
      }
    }

    if (changed) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          remindedPlanItemIds: Array.from(reminded),
        },
      };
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
      this.pushToastWithoutEmit(ev.title, ev.description, 'event');
    }
  }

  private recordCurrentLocationObservations(): void {
    const locId = this.state.run.currentLocationId;
    const nextObserved = { ...this.state.meta.observedSchedules };
    const nextObservedTargets = new Set(this.state.run.observedTargetsToday);
    let schedulesChanged = false;
    let targetsChanged = false;

    for (const npc of WORLD_BUNDLE.npcs) {
      const slot = resolveNpcScheduleSlot(npc, this.state);
      if (slot && slot.locationId === locId) {
        const locName = WORLD_INDEX.locationsById[locId]?.name ?? locId;
        const entry = `${formatGameTime(slot.startMin)}–${formatGameTime(slot.endMin)}: ${locName} (${slot.activity})`;
        const list = nextObserved[npc.id] ?? [];
        if (!list.includes(entry)) {
          nextObserved[npc.id] = [...list, entry];
          schedulesChanged = true;
        }
        const obsKey = `${npc.id}@${locId}`;
        if (!nextObservedTargets.has(obsKey)) {
          nextObservedTargets.add(obsKey);
          targetsChanged = true;
          worldEventBus.emit('observed', { targetId: obsKey, locationId: locId });
        }
        if (npc.id === 'brun' && locId === 'zahnradplatz' && slot.startMin === 580 && !nextObservedTargets.has('brun_delivery')) {
          nextObservedTargets.add('brun_delivery');
          targetsChanged = true;
          worldEventBus.emit('observed', { targetId: 'brun_delivery', locationId: locId });
        }
        if (npc.id === 'seraphine' && locId === 'salon_vermilion' && !nextObservedTargets.has('seraphine_salon')) {
          nextObservedTargets.add('seraphine_salon');
          targetsChanged = true;
          worldEventBus.emit('observed', { targetId: 'seraphine_salon', locationId: locId });
        }
      }
    }

    if (schedulesChanged || targetsChanged) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          observedTargetsToday: targetsChanged
            ? Array.from(nextObservedTargets)
            : this.state.run.observedTargetsToday,
        },
        meta: {
          ...this.state.meta,
          observedSchedules: schedulesChanged ? nextObserved : this.state.meta.observedSchedules,
        },
      };
    }
  }

  public travelToLocation(locationId: string, customTravelMinutes?: number): boolean {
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
      locationId === this.state.run.currentLocationId
        ? 0
        : (customTravelMinutes ?? (switchingDistrict ? 15 : 5));

    const nextFlags =
      locationId === 'zahnradplatz' && !this.state.run.flags.includes('flag_prolog_tuer_geoeffnet')
        ? [...this.state.run.flags, 'flag_prolog_tuer_geoeffnet']
        : this.state.run.flags;

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        currentDistrictId: loc.districtId,
        currentLocationId: loc.id,
        flags: nextFlags,
        pendingWalkTarget: null,
      },
    };
    this.activeModal = null;
    this.activeDialog = null;

    worldEventBus.emit('enteredPlace', { districtId: loc.districtId, locationId: loc.id });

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

    const nextFlags =
      locationId === 'zahnradplatz' && !this.state.run.flags.includes('flag_prolog_tuer_geoeffnet')
        ? [...this.state.run.flags, 'flag_prolog_tuer_geoeffnet']
        : this.state.run.flags;

    const reachedTarget = this.state.run.pendingWalkTarget?.locationId === loc.id;

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        currentLocationId: loc.id,
        flags: nextFlags,
        pendingWalkTarget: reachedTarget ? null : this.state.run.pendingWalkTarget,
      },
    };
    worldEventBus.emit('enteredPlace', { districtId: loc.districtId, locationId: loc.id });
    this.recordCurrentLocationObservations();
    this.addDailyLog(`Zu Fuß erreicht: ${loc.name}.`);
    this.emit();
    return true;
  }

  public requestAutoWalkToLocation(locationId: string, label?: string): void {
    const loc = WORLD_INDEX.locationsById[locationId];
    if (!loc) return;
    const dist = WORLD_INDEX.districtsById[loc.districtId];
    if (dist && !evaluateCondition(dist.unlockCondition, this.state)) {
      this.pushToast('Weg versperrt', `${dist.name} ist noch nicht freigeschaltet.`, 'warning');
      return;
    }
    if (!evaluateCondition(loc.unlockCondition, this.state)) {
      this.pushToast('Zugang versperrt', `${loc.name} erfordert zuerst eine Spur oder einen Schlüssel.`, 'warning');
      return;
    }

    this.activeModal = null;
    this.activeDialog = null;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        pendingWalkTarget: {
          locationId,
          label: label ?? loc.name,
          requestedAtMs: Date.now(),
        },
      },
    };
    this.pushToast('Tick weist den Weg', `Marren macht sich auf den Weg nach: ${loc.name}.`, 'clue');
  }

  public clearPendingWalkTarget(): void {
    if (!this.state.run.pendingWalkTarget) return;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        pendingWalkTarget: null,
      },
    };
    this.emit();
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
      if (!this.state.run.followedNpcsToday.includes(next)) {
        this.state = {
          ...this.state,
          run: {
            ...this.state.run,
            followedNpcsToday: [...this.state.run.followedNpcsToday, next],
          },
        };
      }
      worldEventBus.emit('followedNpc', { npcId: next });
      if (npc) {
        this.pushToast('Verfolgung aktiv', `Du behältst ${npc.name} im Blick.`, 'clue');
        return;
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
      brun: '„Punkt neun Uhr vierzig. Kein reines Eisen im Budget – nur dieses spröde Grauzinn für das Siebte Glied.“',
      pip: '„Einer in grauer Livree mit rotem Wachssiegel! Erst vor Morgengrauen beim Brunnen!“',
      mathilde:
        '„Der Hintergang unter dem Dampfrohr bleibt heute entriegelt. Für den Notfall – frag mich nicht warum.“',
      fenn: '„Etwas Warmes verlässt sie jede Nacht… schon wieder derselbe Traum vom Fallen.“',
      grau: '„Ich verwalte das hier nur. Aber zwölf Tonnen ohne Wiegezettel – das stinkt bis in die Wache.“',
      seraphine:
        '„Die Jubiläumsglocke überstrahlt jeden Riss im Haushalt. Kein Wort über die Wartungskasse.“',
      casimir:
        '„Dreihundert Kronen bei Pell… und meine liebe Tante zählt goldene Löffel, während die Ketten knirschen.“',
      isolde:
        '„Rabenfrau-Maske, Hinterzimmer, Passwort Dritter Takt. Manche Geheimnisse kosten genau ein anderes.“',
      cato: '„Wieder ein Achtelkomma tiefer als gestern… und warum pfeift ihr kleiner Vogel Lenores Melodie?“',
      roth: '„Nicht meine Zuständigkeit! Solange das Siegel im Schrank bleibt, fällt mir nichts zur Last.“',
      mags: '„Zwölf Seelen trägt die Weiße Witwe. Bei dreizehn saufen wir gemeinsam ab – Namen vor Titel.“',
      barnabas:
        '„Der Nebel atmet auf Schlag der Turmuhr. Südost öffnet um siebzehn Uhr fünfzig für acht Minuten.“',
      yara: '„Dreiundvierzigtausendzweihundert Sekunden. Abweichung null. Keine Laune des Himmels – eine Maschine!“',
      pell: '„Einer im feinen Mantel kauft vergessene Namen auf – und bezahlt mit leeren Phiolen.“',
      edda: '„Glocke, Glied, Ton – die Eigenfrequenz trifft genau auf Punkt sechs! Warum stimmte Vesper dagegen?“',
      fenwick:
        '„Zwölf Uhr pünktlich die Abschrift für den Vorsitzenden… ich schreibe nur auf, weiter nichts!“',
      marta:
        '„Die Stunde richtet nicht, sie erinnert. Warum sehe ich im Gebet einen einzelnen Vogel nach oben steigen?“',
      vesper:
        '„Noch einen Tag, meine Kleine. Solange die Splitterfeder hält, bleibt sie an ihrer Werkbank.“',
      lenore:
        '„Papa hält mich wie unter Glas… aber meine Dämpfer-Skizze braucht nur noch den letzten Wert!“',
      fruehere:
        '„Wenn du das liest, hast du mich schon wieder vergessen. Das ist in Ordnung. Schau hinter die zwölfte Rippe.“',
    };

    const quote =
      whisperByNpc[npcId] ??
      `„${slot?.activity ?? 'Murmelt unruhig vor sich hin, während der Zeiger vorrückt.'}“`;

    if (!this.state.run.heardNpcsToday.includes(npcId)) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          heardNpcsToday: [...this.state.run.heardNpcsToday, npcId],
        },
      };
    }

    // Grant one uncollected secondary clue fact from eavesdropRewards.json
    const rewardEntry = EAVESDROP_REWARDS_BY_NPC[npcId];
    if (rewardEntry) {
      const nextFactId = rewardEntry.grantFacts.find((fId) => !this.state.meta.knownFacts[fId]);
      if (nextFactId) {
        const fact = WORLD_INDEX.factsById[nextFactId];
        if (fact) {
          this.state = {
            ...grantFactToState(this.state, fact),
            meta: {
              ...this.state.meta,
              knownFacts: grantFactToState(this.state, fact).meta.knownFacts,
              hadProgressThisLoop: true,
            },
          };
          audioEngine.playClueChime();
          this.addDailyLog(`Belauscht (${npc.name}) → Spur: ${fact.title}`);
          worldEventBus.emit('factGranted', { factId: fact.id, source: `eavesdrop:${npcId}` });
        }
      }
    }

    this.recordCurrentLocationObservations();
    if (!this.eavesdroppedToday.has(slotKey)) {
      this.eavesdroppedToday.add(slotKey);
      this.addDailyLog(`Belauscht (${npc.name}): ${quote}`);
    }
    worldEventBus.emit('heardConversation', {
      npcId,
      locationId: this.state.run.currentLocationId,
    });
    this.pushToast(`Belauscht: ${npc.name}`, quote, 'clue');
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

    this.applyEffectsInternal(item.effects, `inspectable:${item.id}`);
    worldEventBus.emit('examined', {
      inspectableId: item.id,
      locationId: this.state.run.currentLocationId,
    });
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
      this.applyEffectsInternal(entryNode.effects, `dialog:${npcId}`);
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

    const npcId = this.activeDialog.npcId;

    if (choice.effects) {
      this.applyEffectsInternal(choice.effects, `dialog:${npcId}`);
    }

    if (this.state.meta.activeEndingId) {
      this.activeDialog = null;
      worldEventBus.emit('dialogEnded', { npcId });
      this.emit();
      return;
    }

    if (!choice.nextNodeId || !graph.nodes[choice.nextNodeId]) {
      this.activeDialog = null;
      worldEventBus.emit('dialogEnded', { npcId });
      this.saveToSlot('autosave', 'Automatischer Spielstand');
      this.emit();
      return;
    }

    const nextNode = graph.nodes[choice.nextNodeId];
    if (nextNode.effects) {
      this.applyEffectsInternal(nextNode.effects, `dialog:${npcId}`);
    }

    this.activeDialog = {
      ...this.activeDialog,
      currentNodeId: nextNode.id,
    };
    this.emit();
  }

  public closeDialog(): void {
    const npcId = this.activeDialog?.npcId;
    this.activeDialog = null;
    if (npcId) {
      worldEventBus.emit('dialogEnded', { npcId });
    }
    this.emit();
  }

  private applyEffectsInternal(effects: Effect, source?: string): void {
    if (effects.grantFacts) {
      for (const factId of effects.grantFacts) {
        const fact = WORLD_INDEX.factsById[factId];
        if (fact && !this.state.meta.knownFacts[factId]) {
          const next = grantFactToState(this.state, fact);
          this.state = {
            ...next,
            meta: {
              ...next.meta,
              hadProgressThisLoop: true,
            },
          };
          audioEngine.playClueChime();
          this.pushToastWithoutEmit('Neue Erkenntnis', fact.title, 'clue');
          this.addDailyLog(`Erkenntnis gewonnen: ${fact.title}`);
          worldEventBus.emit('factGranted', { factId, source });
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
          this.pushToastWithoutEmit('Erinnerung verankert', title, 'anchor');
        }
      }
    }

    if (effects.deltaTrust) {
      const nextTrust = { ...this.state.meta.npcTrust };
      let positiveGain = false;
      let trustGainDelta = 0;
      for (const [npcId, delta] of Object.entries(effects.deltaTrust)) {
        nextTrust[npcId] = (nextTrust[npcId] ?? 0) + delta;
        const npcName = WORLD_INDEX.npcsById[npcId]?.name ?? npcId;
        if (delta > 0) {
          positiveGain = true;
          trustGainDelta += delta;
          this.pushToastWithoutEmit(
            'Vertrauen gewachsen',
            `${npcName} vertraut dir mehr (+${delta}).`,
            'trust',
          );
        } else if (delta < 0) {
          this.pushToastWithoutEmit(
            'Vertrauen gesunken',
            `${npcName} ist misstrauischer (${delta}).`,
            'warning',
          );
        }
        worldEventBus.emit('trustChanged', {
          npcId,
          trust: nextTrust[npcId],
          delta,
        });
      }
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          trustGainedCount: (this.state.run.trustGainedCount ?? 0) + trustGainDelta,
        },
        meta: {
          ...this.state.meta,
          npcTrust: nextTrust,
          hadProgressThisLoop: this.state.meta.hadProgressThisLoop || positiveGain,
        },
      };
    }

    if (effects.setFlags) {
      const merged = Array.from(new Set([...this.state.run.flags, ...effects.setFlags]));
      const nextConscience = { ...this.state.meta.conscienceChoices };
      const decidedSet = new Set(this.state.run.decidedToday);
      const flagToConscience: Record<string, { key: string; value: string; decidedKey?: string }> = {
        flag_qm02_pell_verziehen: { key: 'qm02_pell', value: 'verziehen' },
        flag_qm02_pell_entlarvt: { key: 'qm02_pell', value: 'entlarvt' },
        flag_qm03_seraphine_geschont: { key: 'qm03_seraphine', value: 'geschont' },
        flag_qm03_seraphine_erpresst: { key: 'qm03_seraphine', value: 'erpresst' },
        flag_qm04_fenwick_verziehen: { key: 'qm04_fenwick', value: 'verziehen' },
        flag_qm04_fenwick_streng: { key: 'qm04_fenwick', value: 'streng' },
        flag_qm05_fenn_beistand: { key: 'qm05_fenn', value: 'beistand' },
        flag_qm05_fenn_eilig: { key: 'qm05_fenn', value: 'eilig' },
        flag_neunzehn_vergebung: {
          key: 'qm06_vesper',
          value: 'vergebung',
          decidedKey: 'qm06_vesper_urteil',
        },
        flag_neunzehn_abrechnung: {
          key: 'qm06_vesper',
          value: 'abrechnung',
          decidedKey: 'qm06_vesper_urteil',
        },
        flag_neunzehn_opfer: {
          key: 'qm06_vesper',
          value: 'opfer',
          decidedKey: 'qm06_vesper_urteil',
        },
      };
      for (const flag of effects.setFlags) {
        const mapped = flagToConscience[flag];
        if (mapped) {
          nextConscience[mapped.key] = mapped.value;
          decidedSet.add(mapped.key);
          if (mapped.decidedKey) decidedSet.add(mapped.decidedKey);
        }
      }
      this.state = {
        ...this.state,
        run: { ...this.state.run, flags: merged, decidedToday: Array.from(decidedSet) },
        meta: { ...this.state.meta, conscienceChoices: nextConscience },
      };
      for (const flag of effects.setFlags) {
        worldEventBus.emit('flagSet', { flag });
      }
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

    this.state = {
      ...res.nextState,
      meta: {
        ...res.nextState.meta,
        hadProgressThisLoop: res.alreadyDiscovered
          ? res.nextState.meta.hadProgressThisLoop
          : true,
      },
    };
    if (!res.alreadyDiscovered) {
      audioEngine.playDeductionChord();
      this.pushToastWithoutEmit('Schlussfolgerung!', res.matchedDeduction.title, 'deduction');
      this.addDailyLog(`Gedankenpalast: ${res.matchedDeduction.title}`);
      worldEventBus.emit('deduced', {
        deductionId: res.matchedDeduction.id,
        resultFactId: res.matchedDeduction.resultFactId,
      });
      worldEventBus.emit('factGranted', {
        factId: res.matchedDeduction.resultFactId,
        source: `deduction:${res.matchedDeduction.id}`,
      });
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
    return { success: true };
  }

  // ---- Quest Guidance, Tick Hints & Day Plan CRUD ----

  public requestTickHint(explicitQuestId?: string): ActiveTickHint | null {
    const derived = this.getDerivedQuests();
    let targetDerived = explicitQuestId
      ? derived.find((d) => d.quest.id === explicitQuestId)
      : undefined;

    if (!targetDerived || targetDerived.status === 'solved' || targetDerived.status === 'excluded') {
      const nextStep = this.getNextQuestSteps(1)[0];
      targetDerived = nextStep
        ? derived.find((d) => d.quest.id === nextStep.questId)
        : derived.find((d) => d.status === 'open' || d.status === 'faded');
    }

    if (!targetDerived) {
      const fallbackText =
        this.state.meta.guidanceMode === 'explorer'
          ? 'Tick schaut aufmerksam über die Dächer von Meridian.'
          : 'Tick neigt den Kopf zur Tür. Sprich in den Gassen mit den Leuten oder prüfe deinen Gedankenpalast.';
      this.activeTickHint = {
        questId: 'QH101',
        questTitle: 'Meridian beobachten',
        level: 1,
        text: fallbackText,
        subtitle: 'Tick: [kurzes Pfeifen]',
        requestedAtMs: Date.now(),
      };
      audioEngine.playTickWhistle('kurz');
      worldEventBus.emit('questHintRequested', { level: 1 });
      this.emit();
      return this.activeTickHint;
    }

    const qId = targetDerived.quest.id;
    const prevLevel = this.tickHintLevelsByQuest[qId] ?? 0;
    const nextLevel = ((prevLevel % 3) + 1) as 1 | 2 | 3;
    this.tickHintLevelsByQuest[qId] = nextLevel;

    const hint = getTickHintForQuest(targetDerived, nextLevel);
    const cueType = nextLevel === 1 ? 'kurz' : nextLevel === 2 ? 'lang' : 'schnell';
    const subtitle =
      nextLevel === 1
        ? 'Tick: [kurzes Pfeifen]'
        : nextLevel === 2
          ? 'Tick: [langes Pfeifen]'
          : 'Tick: [schnelles Pfeifen]';

    audioEngine.playTickWhistle(cueType);

    if (nextLevel === 3 && hint.targetLocationId) {
      this.activeWalkCue = {
        locationId: hint.targetLocationId,
        npcId: hint.targetNpcId,
        expiresAtMs: Date.now() + 9000,
      };
    }

    this.activeTickHint = {
      questId: qId,
      questTitle: targetDerived.quest.title,
      level: nextLevel,
      text: hint.text,
      subtitle,
      targetLocationId: hint.targetLocationId,
      targetNpcId: hint.targetNpcId,
      requestedAtMs: Date.now(),
    };

    worldEventBus.emit('questHintRequested', { questId: qId, level: nextLevel });
    this.emit();
    return this.activeTickHint;
  }

  public dismissTickHint(): void {
    this.activeTickHint = null;
    this.emit();
  }

  public setGuidanceMode(mode: GuidanceMode): void {
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        guidanceMode: mode,
      },
    };
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public addDayPlanItem(input: Omit<DayPlanItem, 'id'>): DayPlanItem {
    const id = `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const item: DayPlanItem = { ...input, id };
    const filtered = this.state.meta.dayPlanItems.filter(
      (existing) =>
        !(existing.timeMin === item.timeMin && existing.locationId === item.locationId && existing.title === item.title),
    );
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        dayPlanItems: [...filtered, item],
      },
    };
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
    return item;
  }

  public removeDayPlanItem(id: string): void {
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        dayPlanItems: this.state.meta.dayPlanItems.filter((item) => item.id !== id),
      },
    };
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public setConscienceChoice(key: string, value: string): void {
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        decidedToday: Array.from(new Set([...this.state.run.decidedToday, key])),
      },
      meta: {
        ...this.state.meta,
        conscienceChoices: {
          ...this.state.meta.conscienceChoices,
          [key]: value,
        },
        hadProgressThisLoop: true,
      },
    };
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public recordFoundChalkMark(markId: string): void {
    if (this.state.meta.foundChalkMarks.includes(markId)) {
      this.pushToast('Kreide-Uhr der Früheren', 'Dieses Zeichen hast du bereits notiert.', 'clue');
      return;
    }
    const nextMarks = [...this.state.meta.foundChalkMarks, markId];
    const nextFlags =
      nextMarks.length >= 12 && !this.state.run.flags.includes('flag_qg03_kreide_komplett')
        ? [...this.state.run.flags, 'flag_qg03_kreide_komplett']
        : this.state.run.flags;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        flags: nextFlags,
      },
      meta: {
        ...this.state.meta,
        foundChalkMarks: nextMarks,
        hadProgressThisLoop: true,
      },
    };
    audioEngine.playClueChime();
    this.addDailyLog(`Kreide-Uhr der Früheren gefunden (${nextMarks.length}/12).`);
    this.pushToast(
      'Kreide-Uhr entdeckt',
      `${nextMarks.length} von 12 Zeichen der Früheren gesammelt.`,
      'clue',
    );
  }

  public recordHeardClockHour(hour: number): void {
    if (this.state.meta.heardClockHours.includes(hour)) return;
    const nextHours = [...this.state.meta.heardClockHours, hour].sort((a, b) => a - b);
    const nextFlags =
      nextHours.filter((h) => h >= 6 && h <= 17).length >= 12 &&
      !this.state.run.flags.includes('flag_qg02_zwölf_stunden')
        ? [...this.state.run.flags, 'flag_qg02_zwölf_stunden']
        : this.state.run.flags;
    this.state = {
      ...this.state,
      run: { ...this.state.run, flags: nextFlags },
      meta: { ...this.state.meta, heardClockHours: nextHours },
    };
    this.emit();
  }

  public setPrologueState(partial: Partial<PrologueState>): void {
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          ...partial,
        },
      },
    };
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public advancePrologueBeat(nextBeat: PrologueState['currentBeat']): void {
    const completed = nextBeat === 'done' ? true : this.state.meta.prologue.completed;
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          currentBeat: nextBeat,
          completed,
        },
      },
    };
    if (nextBeat === 'P3') {
      // Checkpoint 1 after flashback P2
      this.addDailyLog('Erinnerungslücke Jahr 211: In der Kielkammer bricht das Bild bei Vesper ab.');
      this.saveToSlot('autosave', 'Kontrollpunkt: Nach Jahr-211-Rückblende');
    } else if (nextBeat === 'done') {
      this.maybeTriggerMorningSuggestion();
      this.saveToSlot('autosave', 'Kontrollpunkt: Beginn auf dem Marktplatz');
    } else {
      this.saveToSlot('autosave', 'Automatischer Spielstand');
    }
    this.emit();
  }

  public skipPrologueCutscene(cutsceneId: string, nextBeat: PrologueState['currentBeat']): void {
    const skipped = Array.from(
      new Set([...this.state.meta.prologue.skippedCutscenes, cutsceneId]),
    );
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          skippedCutscenes: skipped,
        },
      },
    };
    this.advancePrologueBeat(nextBeat);
  }

  public recordP2Examine(itemId: string): void {
    if (this.state.meta.prologue.p2Examined.includes(itemId)) return;
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          p2Examined: [...this.state.meta.prologue.p2Examined, itemId],
        },
      },
    };
    audioEngine.playClueChime();
    worldEventBus.emit('examined', { inspectableId: itemId, locationId: 'werkstatt' });
    this.emit();
  }

  public chooseP2Option(choice: 'truth' | 'caution' | 'silence'): void {
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          p2Choice: choice,
        },
        conscienceChoices: {
          ...this.state.meta.conscienceChoices,
          prolog_p2: choice,
        },
      },
    };
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public windTickPrologue(): void {
    if (this.state.meta.prologue.tickWound) return;
    let nextState = this.state;
    const f001 = WORLD_INDEX.factsById['F001'];
    if (f001 && !nextState.meta.knownFacts['F001']) {
      nextState = grantFactToState(nextState, f001);
    }
    const nextFlags = nextState.run.flags.includes('flag_prolog_tick_aufgezogen')
      ? nextState.run.flags
      : [...nextState.run.flags, 'flag_prolog_tick_aufgezogen'];
    this.state = {
      ...nextState,
      run: { ...nextState.run, flags: nextFlags },
      meta: {
        ...nextState.meta,
        prologue: { ...nextState.meta.prologue, tickWound: true },
        hadProgressThisLoop: true,
      },
    };
    audioEngine.playTickWhistle('kurz');
    this.addDailyLog('Tick auf dem Bettpfosten aufgezogen – unter dem rechten Flügel steckt ein Zettel.');
    worldEventBus.emit('examined', { inspectableId: 'prologue_tick_wind', locationId: 'werkstatt' });
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public readPrologueNote(): void {
    if (this.state.meta.prologue.noteRead) return;
    let nextState = this.state;
    const f002 = WORLD_INDEX.factsById['F002'];
    if (f002 && !nextState.meta.knownFacts['F002']) {
      nextState = grantFactToState(nextState, f002);
    }
    const nextFlags = nextState.run.flags.includes('flag_prolog_zettel_gelesen')
      ? nextState.run.flags
      : [...nextState.run.flags, 'flag_prolog_zettel_gelesen'];
    this.state = {
      ...nextState,
      run: { ...nextState.run, flags: nextFlags },
      meta: {
        ...nextState.meta,
        prologue: { ...nextState.meta.prologue, noteRead: true },
        hadProgressThisLoop: true,
      },
    };
    audioEngine.playClueChime();
    this.addDailyLog('Zettel gelesen: „Um Punkt 18:00 Uhr stürzt Meridian. Finde die Ursache. Vergiss nicht wieder.“');
    worldEventBus.emit('examined', { inspectableId: 'prologue_note_read', locationId: 'werkstatt' });
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public completePrologueAtDoor(selectedMode?: GuidanceMode): void {
    if (selectedMode) {
      this.setGuidanceMode(selectedMode);
    }
    const nextFlags = this.state.run.flags.includes('flag_prolog_tuer_geoeffnet')
      ? this.state.run.flags
      : [...this.state.run.flags, 'flag_prolog_tuer_geoeffnet'];
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        currentDistrictId: 'zahnradgassen',
        currentLocationId: 'zahnradplatz',
        flags: nextFlags,
      },
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          completed: true,
          currentBeat: 'done',
          tickWound: true,
          noteRead: true,
        },
      },
    };
    worldEventBus.emit('enteredPlace', { districtId: 'zahnradgassen', locationId: 'zahnradplatz' });
    this.recordCurrentLocationObservations();
    this.addDailyLog('Die Ateliertür öffnet sich auf den Marktplatz der Räder.');
    this.maybeTriggerMorningSuggestion();
    this.saveToSlot('autosave', 'Kontrollpunkt: Erster Schritt in die Stadt');
    this.emit();
  }

  public dismissRecapModal(): void {
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        prologue: {
          ...this.state.meta.prologue,
          recapShownForLoop: this.state.meta.loopCount,
        },
      },
    };
    this.activeModal = null;
    this.saveToSlot('autosave', 'Automatischer Spielstand');
    this.emit();
  }

  public getRecapCards(): Array<{ category: string; title: string; detail: string }> {
    const knownEntries = Object.keys(this.state.meta.knownFacts);
    const anchoredCount = Object.values(this.state.meta.knownFacts).filter((k) => k.anchored).length;
    const derived = this.getDerivedQuests();
    const solvedQuests = derived.filter((d) => d.status === 'solved' && d.quest.type !== 'ending');
    const latestSolved = solvedQuests.slice(-2).map((q) => q.quest.title);
    const activeLead = derived.find(
      (d) => (d.status === 'open' || d.status === 'faded') && d.quest.type !== 'ending',
    );
    const trustedCount = WORLD_BUNDLE.npcs.filter(
      (n) => (this.state.meta.npcTrust[n.id] ?? 0) >= n.trustThresholds.friendly,
    ).length;

    const latestFactTitles = knownEntries
      .slice(-3)
      .map((fId) => WORLD_INDEX.factsById[fId]?.title)
      .filter(Boolean);

    return [
      {
        category: `Schleife ${this.state.meta.loopCount}`,
        title: 'Was du bereits sicher weißt',
        detail:
          latestFactTitles.length > 0
            ? `${knownEntries.length} Erkenntnisse gesichert (${anchoredCount} dauerhaft verankert), darunter: ${latestFactTitles.join(' · ')}.`
            : 'Du stehst noch ganz am Anfang deiner Aufzeichnungen in Meridian.',
      },
      {
        category: 'Geklärte Fragen',
        title:
          latestSolved.length > 0
            ? `${solvedQuests.length} Fragen beantwortet`
            : 'Erste Fäden in der Hand',
        detail:
          latestSolved.length > 0
            ? `Zuletzt geklärt: ${latestSolved.join(' · ')}. Vertraute Stimmen in der Stadt: ${trustedCount}.`
            : 'Tick und dein Notizbuch halten deine ersten Spuren fest, sobald du die Gassen betrittst.',
      },
      {
        category: 'Nächster Faden',
        title: activeLead ? activeLead.quest.title : 'Die Stadt beobachten',
        detail: activeLead
          ? activeLead.quest.summary
          : 'Sprich auf den Plätzen von Meridian mit den Menschen und prüfe deinen Gedankenpalast.',
      },
    ];
  }

  private maybeTriggerMorningSuggestion(): void {
    if (
      !this.state.meta.hasStarted ||
      !this.state.meta.prologue.completed ||
      !this.state.settings.showMorningSuggestion ||
      this.state.run.morningSuggestionShownToday ||
      this.state.meta.guidanceMode === 'explorer'
    ) {
      return;
    }

    const suggestion = getMorningSuggestion(
      this.state,
      this.getDerivedQuests(),
      WORLD_INDEX.factsById,
    );
    if (!suggestion) return;

    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        morningSuggestionShownToday: true,
      },
    };
    audioEngine.playTickWhistle('kurz');
    this.pushToastWithoutEmit('Tick am Morgen', suggestion, 'clue');
    this.addDailyLog(`Tick am Morgen: ${suggestion}`);

    // Productivity rule: after 2 unproductive loops without new fact, trust, or solved quest
    if (
      this.state.meta.unproductiveLoops >= 2 &&
      this.state.meta.lastProactiveHintLoop < this.state.meta.loopCount
    ) {
      this.state = {
        ...this.state,
        meta: {
          ...this.state.meta,
          lastProactiveHintLoop: this.state.meta.loopCount,
        },
      };
      if (this.state.meta.guidanceMode === 'guided') {
        this.requestTickHint();
      } else {
        this.pushToastWithoutEmit(
          'Tick neigt den Kopf',
          'Zwei ruhige Tage ohne neue Spur – drücke [H] oder tippe auf Tick, wenn du einen Anstoß möchtest.',
          'clue',
        );
      }
    }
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

  public toggleCutterPassenger(npcId: string): void {
    const current = this.state.meta.cutterPassengers;
    let next: string[];
    if (current.includes(npcId)) {
      next = current.filter((id) => id !== npcId);
    } else if (current.length < 12) {
      next = [...current, npcId];
    } else {
      this.pushToast(
        'Kutter voll (12 Plätze)',
        'Mehr als zwölf Seelen trägt die „Weiße Witwe“ nicht über das Weißmeer.',
        'warning',
      );
      return;
    }
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        decidedToday: Array.from(new Set([...this.state.run.decidedToday, 'qm01_passagiere'])),
      },
      meta: {
        ...this.state.meta,
        cutterPassengers: next,
        conscienceChoices: {
          ...this.state.meta.conscienceChoices,
          qm01_kutter: `${next.length}/12`,
        },
      },
    };
    this.emit();
  }

  public sleepInToday(): void {
    if (this.catastrophePending || this.state.meta.activeEndingId) return;
    const nextSleepCount = (this.state.meta.sleepInLoops ?? 0) + 1;
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        sleepInLoops: nextSleepCount,
        hadProgressThisLoop: true,
      },
    };
    this.addDailyLog(
      `Du ziehst die Decke höher. Tick pfeift leise auf dem Pfosten, während draußen der 3. Nebelmond verstreicht.`,
    );

    if (nextSleepCount >= 3) {
      this.triggerEnding('ende_ausschlafen');
      return;
    }

    this.pushToast(
      'Ausgeschlafen',
      `Schleife ${nextSleepCount} von 3 ruhig verschlafen. „Dann eben morgen.“`,
      'clue',
    );
    this.triggerEighteenHundredCatastrophe();
  }

  public completeLoopReset(): void {
    const prevLoop = this.state.meta.loopCount;
    const nextUnproductive = this.state.meta.hadProgressThisLoop
      ? 0
      : this.state.meta.unproductiveLoops + 1;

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
        observedTargetsToday: [],
        heardNpcsToday: [],
        followedNpcsToday: [],
        decidedToday: [],
        triggeredEventsToday: [],
        anchorChargesUsedToday: 0,
        anchorChargesMaxPerLoop: 3,
        dailyLog: [
          {
            time: DAY_START_MINUTES,
            text: `Schleife ${nextLoop} (3. Nebelmond, Jahr 214): Erwachen in der Dachkammer. Tick sitzt still auf dem Bettpfosten.`,
          },
        ],
        isPaused: false,
        morningSuggestionShownToday: false,
        remindedPlanItemIds: [],
        pendingWalkTarget: null,
        factsGainedCount: 0,
        trustGainedCount: 0,
      },
      meta: {
        ...decayed.nextState.meta,
        loopCount: nextLoop,
        unproductiveLoops: nextUnproductive,
        hadProgressThisLoop: false,
      },
    };

    this.catastrophePending = false;
    this.nearbyFocus = null;
    this.activeTickHint = null;
    this.eavesdroppedToday.clear();
    if (decayed.fadedFactIds.length > 0) {
      worldEventBus.emit('factFaded', { factIds: decayed.fadedFactIds });
    }
    worldEventBus.emit('loopEnded', {
      loopEnded: prevLoop,
      nextLoop,
      unproductiveLoops: nextUnproductive,
    });
    this.maybeTriggerMorningSuggestion();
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
        hadProgressThisLoop: true,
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
    const nextSettings = {
      ...this.state.settings,
      ...partial,
    };
    saveStandaloneSettings(nextSettings);
    this.state = {
      ...this.state,
      settings: nextSettings,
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
    this.state = {
      ...loaded,
      meta: {
        ...loaded.meta,
        hasStarted: true,
      },
    };
    this.activeModal = null;
    this.activeDialog = null;
    this.catastrophePending = false;
    this.activeTickHint = null;
    this.syncQuestStatusBaseline();
    this.pushToast('Spielstand geladen', `Schleife ${loaded.meta.loopCount}`, 'anchor');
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
    audioEngine.unlockAndStart();
    this.state = {
      ...imported,
      meta: {
        ...imported.meta,
        hasStarted: true,
      },
    };
    this.activeModal = null;
    this.activeDialog = null;
    this.activeTickHint = null;
    this.syncQuestStatusBaseline();
    this.saveToSlot('autosave', 'Importierter Spielstand');
    this.pushToast('Spielstand importiert', `Schleife ${imported.meta.loopCount}`, 'anchor');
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
    this.state = {
      ...next,
      meta: {
        ...next.meta,
        hadProgressThisLoop: true,
      },
    };
    this.pushToast('Debug', 'Alle Fakten freigeschaltet und verankert.', 'clue');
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
      meta: {
        ...this.state.meta,
        npcTrust: nextTrust,
        hadProgressThisLoop: true,
      },
    };
    this.pushToast('Debug', `Vertrauen aller NPCs um +${amount} erhöht.`, 'trust');
  }

  public debugSetFlag(flag: string): void {
    if (!this.state.run.flags.includes(flag)) {
      this.state = {
        ...this.state,
        run: { ...this.state.run, flags: [...this.state.run.flags, flag] },
      };
      worldEventBus.emit('flagSet', { flag });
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
