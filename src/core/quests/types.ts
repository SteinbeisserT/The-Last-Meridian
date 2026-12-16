export type QuestType =
  | 'prologue'
  | 'main'
  | 'lead'
  | 'crisis'
  | 'trust'
  | 'moral'
  | 'secret'
  | 'ending';

export type QuestStatus =
  | 'hidden'
  | 'hinted'
  | 'open'
  | 'solved'
  | 'missed_today'
  | 'dormant'
  | 'faded'
  | 'excluded';

export type QuestVerb =
  | 'observe'
  | 'ask'
  | 'listen'
  | 'follow'
  | 'examine'
  | 'deduce'
  | 'be_at'
  | 'give'
  | 'decide'
  | 'wait';

export type GuidanceMode = 'explorer' | 'standard' | 'guided';

export interface QuestCondition {
  facts?: string[];
  anyFacts?: string[];
  fadedFacts?: string[];
  deductions?: string[];
  flags?: string[];
  forbiddenFlags?: string[];
  trust?: Record<string, number>;
  trustedCount?: {
    npcIds: string[];
    threshold: number;
    count: number;
  };
  minLoop?: number;
  sleepInLoops?: number;
  timeRange?: [string, string]; // "HH:MM"
  locationId?: string;
  solvedQuests?: string[];
  excludedByChoices?: Record<string, string[]>;
}

export interface QuestObjectiveAlternative {
  via: string; // e.g. "examine:insp_gussform_12" | "ask:brun:b_r_buch" | "listen:brun"
  needs?: string[];
  grants?: string;
  description?: string;
}

export interface QuestObjective {
  id: string;
  label: string;
  verb: QuestVerb;
  target: string; // locationId, npcId, inspectableId, deductionId, flagId, etc.
  locationId?: string;
  npcId?: string;
  window?: [string, string]; // ["09:35", "09:45"]
  requires?: QuestCondition;
  grants?: string; // factId or deductionId
  optional?: boolean;
}

export interface QuestHint {
  level: 1 | 2 | 3;
  text: string;
  targetLocationId?: string;
  targetNpcId?: string;
  suggestedTime?: string;
}

export type QuestReward =
  | { unlock: string }
  | { journalPage: string }
  | { grantFact: string }
  | { setFlag: string };

export interface QuestDefinition {
  id: string;
  type: QuestType;
  act?: number; // 0 = Prolog, 1..5
  title: string;
  summary: string;
  journalNote: string;
  locationId?: string;
  npcId?: string;
  timeWindow?: [string, string];
  appearsWhen?: QuestCondition;
  hintedWhen?: QuestCondition;
  dormantWhen?: QuestCondition;
  solvedWhen: QuestCondition;
  excludedWhen?: QuestCondition;
  objectives: QuestObjective[];
  hints: QuestHint[]; // strictly levels 1, 2, 3
  diegeticHint: string;
  alternatives?: QuestObjectiveAlternative[];
  rewards?: QuestReward[];
  links?: {
    unlocks?: string[];
    relatedFacts?: string[];
    people?: string[];
    endingId?: string;
  };
  repeatable: boolean;
  persistence: 'meta' | 'run';
  fadesOnFactLoss?: string[];
  i18nKey?: string;
}

export interface DerivedObjectiveState {
  objectiveId: string;
  label: string;
  completed: boolean;
  faded: boolean;
  fadedFactId?: string;
  recoverySource?: string;
  availableNow: boolean;
  window?: [string, string];
  locationId?: string;
  npcId?: string;
}

export interface DerivedQuestState {
  quest: QuestDefinition;
  status: QuestStatus;
  canDoToday: boolean;
  objectives: DerivedObjectiveState[];
  completedCount: number;
  totalCount: number;
  fadedFactIds: string[];
  fadedRecoveryHints: Array<{ factId: string; factTitle: string; source: string }>;
  missingRequirements: string[];
  nextObjective: DerivedObjectiveState | null;
}

export interface DayPlanItem {
  id: string;
  timeMin: number;
  locationId: string;
  title: string;
  npcId?: string;
  questId?: string;
  source: 'player' | 'perfect_day';
}

export interface TimelineEntry {
  id: string;
  timeMin: number;
  endMin?: number;
  kind: 'plan' | 'crisis' | 'schedule' | 'perfect_day';
  title: string;
  locationId: string;
  npcId?: string;
  questId?: string;
  travelMinutesFromHere: number;
  recommendedDepartureMin: number;
  canStillReachOnTime: boolean;
  mustLeaveSoon: boolean;
  alreadyPassed: boolean;
}

export interface NextStepRecommendation {
  questId: string;
  questTitle: string;
  objectiveId?: string;
  actionLabel: string;
  locationId: string;
  npcId?: string;
  window?: [string, string];
  travelMinutes: number;
  canDoNow: boolean;
  priority: number;
  hintLevel1: string;
  hintLevel2: string;
  hintLevel3: string;
  diegeticHint: string;
}

export interface PrologueState {
  completed: boolean;
  currentBeat: 'P0' | 'P1' | 'P2' | 'P3' | 'P4' | 'done';
  skippedCutscenes: string[];
  p2Choice?: 'truth' | 'caution' | 'silence';
  p2Examined: string[];
  tickWound: boolean;
  noteRead: boolean;
  recapShownForLoop: number;
}
