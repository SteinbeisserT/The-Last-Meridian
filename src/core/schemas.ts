import { z } from 'zod';

export const ConditionSchema = z.object({
  requiresFacts: z.array(z.string()).optional(),
  forbiddenFacts: z.array(z.string()).optional(),
  requiresFlags: z.array(z.string()).optional(),
  forbiddenFlags: z.array(z.string()).optional(),
  minTrust: z.record(z.string(), z.number()).optional(),
  timeRange: z.tuple([z.number(), z.number()]).optional(),
  minLoop: z.number().int().min(1).optional(),
  minTrustedCount: z
    .object({
      npcIds: z.array(z.string()),
      threshold: z.number(),
      count: z.number().int().min(1),
    })
    .optional(),
});

export const EffectSchema = z.object({
  grantFacts: z.array(z.string()).optional(),
  anchorFacts: z.array(z.string()).optional(),
  deltaTrust: z.record(z.string(), z.number()).optional(),
  setFlags: z.array(z.string()).optional(),
  clearFlags: z.array(z.string()).optional(),
  advanceMinutes: z.number().int().min(0).optional(),
  triggerEvent: z.string().optional(),
  triggerEnding: z.string().optional(),
  journalNote: z.string().optional(),
});

export const DistrictSchema = z.object({
  id: z.string().min(1),
  actNumber: z.number().int().min(1).max(5),
  name: z.string().min(1),
  subtitle: z.string().min(1),
  description: z.string().min(1),
  accentColor: z.string().min(1),
  skyTint: z.string().min(1),
  unlockCondition: ConditionSchema.optional(),
});

export const InspectableSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  pos: z.object({ x: z.number(), y: z.number() }),
  condition: ConditionSchema.optional(),
  effects: EffectSchema,
  repeatable: z.boolean().optional(),
});

export const AnchorSpotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  condition: ConditionSchema.optional(),
});

export const LocationSchema = z.object({
  id: z.string().min(1),
  districtId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  ambientHint: z.string().min(1),
  mapPos: z.object({ x: z.number(), y: z.number() }),
  unlockCondition: ConditionSchema.optional(),
  inspectables: z.array(InspectableSchema),
  anchorSpot: AnchorSpotSchema.optional(),
});

export const ScheduleSlotSchema = z.object({
  startMin: z.number().int().min(360).max(1080),
  endMin: z.number().int().min(360).max(1080),
  locationId: z.string().min(1),
  activity: z.string().min(1),
  priority: z.number().int().optional(),
  condition: ConditionSchema.optional(),
});

export const NpcSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  districtId: z.string().min(1),
  description: z.string().min(1),
  motivation: z.string().min(1),
  accentColor: z.string().min(1),
  initialTrust: z.number().int(),
  trustThresholds: z.object({
    friendly: z.number().int(),
    loyal: z.number().int(),
  }),
  rootDialogId: z.string().min(1),
  schedule: z.array(ScheduleSlotSchema).min(1),
});

export const FactSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(['spur', 'person', 'mechanik', 'geheimnis', 'schlussfolgerung']),
  summary: z.string().min(1),
  detail: z.string().min(1),
  districtId: z.string().optional(),
  decayLoops: z.number().int().min(0),
  anchorable: z.boolean(),
  isConclusion: z.boolean().optional(),
});

export const DeductionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  requiredFacts: z.tuple([z.string().min(1), z.string().min(1)]),
  resultFactId: z.string().min(1),
  insightText: z.string().min(1),
  hintText: z.string().min(1),
});

export const DialogChoiceSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  condition: ConditionSchema.optional(),
  lockedHint: z.string().optional(),
  effects: EffectSchema.optional(),
  nextNodeId: z.string().nullable(),
});

export const DialogNodeSchema = z.object({
  id: z.string().min(1),
  speakerId: z.string().min(1),
  text: z.string().min(1),
  condition: ConditionSchema.optional(),
  effects: EffectSchema.optional(),
  choices: z.array(DialogChoiceSchema),
  nextNodeId: z.string().nullable().optional(),
});

export const DialogGraphSchema = z.object({
  id: z.string().min(1),
  npcId: z.string().min(1),
  entryNodes: z.array(z.string().min(1)).min(1),
  nodes: z.record(z.string(), DialogNodeSchema),
});

export const GameEventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  triggerTime: z.number().int().min(360).max(1080).optional(),
  condition: ConditionSchema.optional(),
  effects: EffectSchema.optional(),
});

export const EndingSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  category: z.enum(['break', 'repair', 'secret', 'escape', 'sacrifice']),
  condition: ConditionSchema,
  epilogueParagraphs: z.array(z.string().min(1)).min(1),
  fateSummary: z.string().min(1),
});

export const WorldBundleSchema = z.object({
  districts: z.array(DistrictSchema).min(5),
  locations: z.array(LocationSchema).min(5),
  npcs: z.array(NpcSchema).min(15),
  facts: z.array(FactSchema).min(10),
  deductions: z.array(DeductionSchema).min(5),
  dialogs: z.record(z.string(), DialogGraphSchema),
  events: z.array(GameEventSchema),
  endings: z.array(EndingSchema).min(5),
});

// Savegame schema for migrations & import validation
export const SaveGameV1Schema = z.object({
  version: z.literal(1),
  run: z.object({
    minutesOfDay: z.number(),
    currentDistrictId: z.string(),
    currentLocationId: z.string(),
    flags: z.array(z.string()),
    inspectedToday: z.array(z.string()),
    talkedToday: z.array(z.string()),
    triggeredEventsToday: z.array(z.string()),
    anchorChargesUsedToday: z.number(),
    anchorChargesMaxPerLoop: z.number(),
    dailyLog: z.array(z.object({ time: z.number(), text: z.string() })),
    isPaused: z.boolean(),
  }),
  meta: z.object({
    player: z.object({
      name: z.string(),
      gender: z.enum(['female', 'male', 'nonbinary']),
    }),
    hasStarted: z.boolean(),
    loopCount: z.number(),
    knownFacts: z.record(
      z.string(),
      z.object({
        discoveredLoop: z.number(),
        stability: z.number(),
        anchored: z.boolean(),
      }),
    ),
    fadedFactIds: z.array(z.string()),
    discoveredDeductions: z.array(z.string()),
    boardPositions: z.record(z.string(), z.object({ x: z.number(), y: z.number() })),
    npcTrust: z.record(z.string(), z.number()),
    observedSchedules: z.record(z.string(), z.array(z.string())),
    unlockedEndings: z.array(z.string()),
    lastResetReport: z
      .object({
        loopEnded: z.number(),
        fadedFacts: z.array(z.string()),
        preservedFacts: z.array(z.string()),
      })
      .nullable(),
    activeEndingId: z.string().nullable(),
  }),
  settings: z.object({
    timeScale: z.number(),
    fontScale: z.number(),
    highContrast: z.boolean(),
    reduceMotion: z.boolean(),
    masterVolume: z.number(),
    muted: z.boolean(),
    showScheduleHints: z.boolean(),
    graphicsQuality: z.enum(['auto', 'high', 'eco']).default('auto'),
    touchControls: z.enum(['auto', 'always', 'off']).default('auto'),
  }),
});
