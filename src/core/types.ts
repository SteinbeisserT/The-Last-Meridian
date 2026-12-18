import type { DayPlanItem, GuidanceMode, PrologueState } from './quests/types';

export type GenderOption = 'female' | 'male' | 'nonbinary';

export type FactCategory = 'spur' | 'person' | 'mechanik' | 'geheimnis' | 'schlussfolgerung';

export interface Condition {
  requiresFacts?: string[];
  forbiddenFacts?: string[];
  requiresFlags?: string[];
  forbiddenFlags?: string[];
  minTrust?: Record<string, number>;
  timeRange?: [number, number];
  minLoop?: number;
  minTrustedCount?: {
    npcIds: string[];
    threshold: number;
    count: number;
  };
}

export interface Effect {
  grantFacts?: string[];
  anchorFacts?: string[];
  deltaTrust?: Record<string, number>;
  setFlags?: string[];
  clearFlags?: string[];
  advanceMinutes?: number;
  triggerEvent?: string;
  triggerEnding?: string;
  journalNote?: string;
}

export interface District {
  id: string;
  actNumber: number;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
  skyTint: string;
  unlockCondition?: Condition;
}

export interface Inspectable {
  id: string;
  name: string;
  description: string;
  pos: { x: number; y: number };
  condition?: Condition;
  effects: Effect;
  repeatable?: boolean;
}

export interface AnchorSpot {
  id: string;
  name: string;
  description: string;
  condition?: Condition;
}

export interface Location {
  id: string;
  districtId: string;
  name: string;
  description: string;
  ambientHint: string;
  mapPos: { x: number; y: number };
  unlockCondition?: Condition;
  inspectables: Inspectable[];
  anchorSpot?: AnchorSpot;
}

export interface ScheduleSlot {
  startMin: number;
  endMin: number;
  locationId: string;
  activity: string;
  priority?: number;
  condition?: Condition;
}

export interface Npc {
  id: string;
  name: string;
  role: string;
  districtId: string;
  description: string;
  motivation: string;
  accentColor: string;
  initialTrust: number;
  trustThresholds: {
    friendly: number;
    loyal: number;
  };
  rootDialogId: string;
  schedule: ScheduleSlot[];
}

export interface Fact {
  id: string;
  title: string;
  category: FactCategory;
  summary: string;
  detail: string;
  districtId?: string;
  decayLoops: number; // 0 = never decays
  anchorable: boolean;
  isConclusion?: boolean;
}

export type InnerVoiceName = 'Präzision' | 'Mitgefühl' | 'Gedächtnis' | 'Trotz';
export type TickCue = 'kurz' | 'lang' | 'schnell' | 'melodie';

export interface Deduction {
  id: string;
  title: string;
  requiredFacts: [string, string];
  resultFactId: string;
  insightText: string;
  hintText: string;
  foreshadows?: string[];
}

export interface DialogChoice {
  id: string;
  text: string;
  condition?: Condition;
  lockedHint?: string;
  effects?: Effect;
  nextNodeId: string | null;
}

export interface DialogNode {
  id: string;
  speakerId: string; // npcId | 'narrator' | 'player'
  text: string;
  innerVoice?: {
    voice: InnerVoiceName;
    text: string;
  };
  tickCue?: TickCue;
  condition?: Condition;
  effects?: Effect;
  choices: DialogChoice[];
  nextNodeId?: string | null;
}

export interface DialogGraph {
  id: string;
  npcId: string;
  entryNodes: string[];
  nodes: Record<string, DialogNode>;
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  triggerTime?: number;
  condition?: Condition;
  effects?: Effect;
}

export interface Ending {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  category: 'break' | 'repair' | 'secret' | 'escape' | 'sacrifice' | 'order' | 'true_end';
  condition: Condition;
  epilogueParagraphs: string[];
  fateSummary: string;
}

export interface KnownFactState {
  discoveredLoop: number;
  stability: number;
  anchored: boolean;
}

export interface PlayerIdentity {
  name: string;
  gender: GenderOption;
}

export interface RunState {
  minutesOfDay: number; // 360 (06:00) .. 1080 (18:00)
  currentDistrictId: string;
  currentLocationId: string;
  flags: string[];
  inspectedToday: string[];
  talkedToday: string[];
  observedTargetsToday: string[];
  heardNpcsToday: string[];
  followedNpcsToday: string[];
  decidedToday: string[];
  triggeredEventsToday: string[];
  anchorChargesUsedToday: number;
  anchorChargesMaxPerLoop: number;
  dailyLog: Array<{ time: number; text: string }>;
  isPaused: boolean;
  morningSuggestionShownToday: boolean;
  remindedPlanItemIds: string[];
  pendingWalkTarget: { locationId: string; label?: string; requestedAtMs: number } | null;
  factsGainedCount?: number;
  trustGainedCount?: number;
}

export interface MetaState {
  player: PlayerIdentity;
  hasStarted: boolean;
  loopCount: number;
  sleepInLoops: number;
  cutterPassengers: string[];
  knownFacts: Record<string, KnownFactState>;
  fadedFactIds: string[];
  discoveredDeductions: string[];
  boardPositions: Record<string, { x: number; y: number }>;
  npcTrust: Record<string, number>;
  observedSchedules: Record<string, string[]>; // npcId -> formatted observed slots
  unlockedEndings: string[];
  lastResetReport: {
    loopEnded: number;
    fadedFacts: string[];
    preservedFacts: string[];
    newFactsCount?: number;
    trustGainedCount?: number;
  } | null;
  activeEndingId: string | null;
  guidanceMode: GuidanceMode;
  prologue: PrologueState;
  dayPlanItems: DayPlanItem[];
  conscienceChoices: Record<string, string>;
  foundChalkMarks: string[];
  heardClockHours: number[];
  unproductiveLoops: number;
  hadProgressThisLoop: boolean;
  lastProactiveHintLoop: number;
  solvedQuestIds: string[];
}

export interface GameSettings {
  timeScale: number; // 0.5 | 1 | 1.5 | 2
  fontScale: number; // 0.9 | 1 | 1.15 | 1.3
  highContrast: boolean;
  reduceMotion: boolean;
  masterVolume: number; // 0..1
  muted: boolean;
  showScheduleHints: boolean;
  graphicsQuality: 'auto' | 'high' | 'eco';
  touchControls: 'auto' | 'always' | 'off';
  showMorningSuggestion: boolean;
  showWorldMarkers: boolean;
  showChalkMarks: boolean;
}

export interface GameState {
  version: number;
  run: RunState;
  meta: MetaState;
  settings: GameSettings;
}

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  savedAt: string;
  loopCount: number;
  minutesOfDay: number;
  locationName: string;
  factsCount: number;
}
