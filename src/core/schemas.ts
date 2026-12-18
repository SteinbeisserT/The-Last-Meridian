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
  foreshadows: z.array(z.string().min(1)).optional(),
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
  innerVoice: z
    .object({
      voice: z.enum(['Präzision', 'Mitgefühl', 'Gedächtnis', 'Trotz']),
      text: z.string().min(1),
    })
    .optional(),
  tickCue: z.enum(['kurz', 'lang', 'schnell', 'melodie']).optional(),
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
  category: z.enum(['break', 'repair', 'secret', 'escape', 'sacrifice', 'order', 'true_end']),
  condition: ConditionSchema,
  epilogueParagraphs: z.array(z.string().min(1)).min(1),
  fateSummary: z.string().min(1),
});

export const WorldBundleSchema = z.object({
  districts: z.array(DistrictSchema).min(5),
  locations: z.array(LocationSchema).min(11),
  npcs: z.array(NpcSchema).min(19),
  facts: z.array(FactSchema).min(150),
  deductions: z.array(DeductionSchema).min(60),
  dialogs: z.record(z.string(), DialogGraphSchema),
  events: z.array(GameEventSchema),
  endings: z.array(EndingSchema).min(6),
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
    observedTargetsToday: z.array(z.string()).default([]),
    heardNpcsToday: z.array(z.string()).default([]),
    followedNpcsToday: z.array(z.string()).default([]),
    decidedToday: z.array(z.string()).default([]),
    triggeredEventsToday: z.array(z.string()),
    anchorChargesUsedToday: z.number(),
    anchorChargesMaxPerLoop: z.number(),
    dailyLog: z.array(z.object({ time: z.number(), text: z.string() })),
    isPaused: z.boolean(),
    morningSuggestionShownToday: z.boolean().default(false),
    remindedPlanItemIds: z.array(z.string()).default([]),
    pendingWalkTarget: z
      .object({
        locationId: z.string(),
        label: z.string().optional(),
        requestedAtMs: z.number(),
      })
      .nullable()
      .default(null),
    factsGainedCount: z.number().int().min(0).default(0),
    trustGainedCount: z.number().int().min(0).default(0),
  }),
  meta: z.object({
    player: z.object({
      name: z.string(),
      gender: z.enum(['female', 'male', 'nonbinary']),
    }),
    hasStarted: z.boolean(),
    loopCount: z.number(),
    sleepInLoops: z.number().int().min(0).default(0),
    cutterPassengers: z.array(z.string()).default([]),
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
        newFactsCount: z.number().int().min(0).optional(),
        trustGainedCount: z.number().int().min(0).optional(),
      })
      .nullable(),
    activeEndingId: z.string().nullable(),
    guidanceMode: z.enum(['explorer', 'standard', 'guided']).default('standard'),
    prologue: z
      .object({
        completed: z.boolean(),
        currentBeat: z.enum(['P0', 'P1', 'P2', 'P3', 'P4', 'done']),
        skippedCutscenes: z.array(z.string()),
        p2Choice: z.enum(['truth', 'caution', 'silence']).optional(),
        p2Examined: z.array(z.string()),
        tickWound: z.boolean(),
        noteRead: z.boolean(),
        recapShownForLoop: z.number(),
      })
      .default({
        completed: true,
        currentBeat: 'done',
        skippedCutscenes: [],
        p2Examined: [],
        tickWound: true,
        noteRead: true,
        recapShownForLoop: 0,
      }),
    dayPlanItems: z
      .array(
        z.object({
          id: z.string(),
          timeMin: z.number(),
          locationId: z.string(),
          title: z.string(),
          npcId: z.string().optional(),
          questId: z.string().optional(),
          source: z.enum(['player', 'perfect_day']),
        }),
      )
      .default([]),
    conscienceChoices: z.record(z.string(), z.string()).default({}),
    foundChalkMarks: z.array(z.string()).default([]),
    heardClockHours: z.array(z.number()).default([]),
    unproductiveLoops: z.number().int().min(0).default(0),
    hadProgressThisLoop: z.boolean().default(false),
    lastProactiveHintLoop: z.number().int().min(0).default(0),
    solvedQuestIds: z.array(z.string()).default([]),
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
    showMorningSuggestion: z.boolean().default(true),
    showWorldMarkers: z.boolean().default(true),
    showChalkMarks: z.boolean().default(true),
  }),
});

// 3D World Geometry Layout Schema (data/world/layout.json)
export const LayoutBuildingSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  locationId: z.string().optional(),
  x: z.number(),
  z: z.number(),
  yOffset: z.number().optional(),
  width: z.number().positive(),
  depth: z.number().positive(),
  height: z.number().positive(),
  wallColor: z.string().min(1),
  roofColor: z.string().min(1),
  style: z.enum(['workshop', 'glass', 'dock', 'observatory', 'clockwork', 'station']),
  domeRadius: z.number().positive().optional(),
  annex: z
    .object({
      dx: z.number(),
      dz: z.number(),
      width: z.number().positive(),
      depth: z.number().positive(),
      height: z.number().positive(),
    })
    .optional(),
});

export const LayoutPlazaSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  label: z.string().min(1),
  locationId: z.string().optional(),
  x: z.number(),
  z: z.number(),
  radius: z.number().positive(),
  fountain: z
    .object({
      radius: z.number().positive(),
      height: z.number().positive(),
    })
    .optional(),
});

export const LayoutPierSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  x: z.number(),
  z: z.number(),
  y: z.number(),
  width: z.number().positive(),
  depth: z.number().positive(),
  lanternCount: z.number().int().min(0).optional(),
});

export const LayoutZoneSchema = z.object({
  locationId: z.string().min(1),
  deckY: z.number().optional(),
  center: z.tuple([z.number(), z.number()]),
  radius: z.number().positive(),
  npcSpots: z
    .array(
      z.object({
        pos: z.tuple([z.number(), z.number()]),
        pose: z.enum(['idle', 'work', 'sit', 'talk']),
        lookYaw: z.number(),
      }),
    )
    .min(1),
});

export const LayoutDistrictSchema = z.object({
  districtId: z.string().min(1),
  name: z.string().min(1),
  sector: z.enum(['SW', 'NW', 'NO', 'SO', 'CENTER']),
  deckY: z.number(),
  undersideY: z.number(),
  innerRadius: z.number().min(0),
  outerRadius: z.number().positive(),
  startAngleDeg: z.number().optional(),
  endAngleDeg: z.number().optional(),
  spawnPos: z.tuple([z.number(), z.number()]),
  floorColor: z.string().min(1),
  schematicColor: z.string().min(1),
  accentColor: z.string().min(1),
  buildings: z.array(LayoutBuildingSchema),
  plazas: z.array(LayoutPlazaSchema),
  piers: z.array(LayoutPierSchema),
  zones: z.array(LayoutZoneSchema),
  inspectableSpots: z.array(
    z.object({
      inspectableId: z.string().min(1),
      pos: z.tuple([z.number(), z.number()]),
      deckY: z.number().optional(),
    }),
  ),
  benches: z.array(
    z.object({
      pos: z.tuple([z.number(), z.number()]),
      yaw: z.number(),
      deckY: z.number().optional(),
    }),
  ),
  lanterns: z.array(z.tuple([z.number(), z.number()])),
  gates: z.array(
    z.object({
      targetLocationId: z.string().min(1),
      label: z.string().min(1),
      pos: z.tuple([z.number(), z.number()]),
      yaw: z.number(),
      deckY: z.number().optional(),
      travelMinutes: z.number().int().min(1).optional(),
    }),
  ),
});

export const WorldLayoutSchema = z.object({
  cityRadius: z.number().positive(),
  undersideY: z.number(),
  player: z.object({
    height: z.number().positive(),
    walkSpeed: z.number().positive(),
    runSpeed: z.number().positive(),
  }),
  chronarch: z.object({
    center: z.tuple([z.number(), z.number(), z.number()]),
    radius: z.number().positive(),
    pendulumLength: z.number().positive(),
    pendulumMaxAngleRad: z.number().positive(),
    pendulumPeriodSec: z.number().positive(),
    bobRadius: z.number().positive(),
    chainTopY: z.number(),
  }),
  tower: z.object({
    plinthRadius: z.number().positive(),
    plinthHeight: z.number().positive(),
    shaftRadius: z.number().positive(),
    topY: z.number().positive(),
    roofRadius: z.number().positive(),
    roofHeight: z.number().positive(),
    layers: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        yMin: z.number(),
        yMax: z.number(),
      }),
    ),
  }),
  keel: z.object({
    chainCount: z.number().int().min(1),
    chainRadius: z.number().positive(),
    chainTopY: z.number(),
    cageRingY: z.number(),
    brokenChainNumber: z.number().int().min(1),
    brokenChainAngleDeg: z.number(),
    buoyancyCount: z.number().int().min(1),
    buoyancyRadius: z.number().positive(),
    buoyancyOrbitRadius: z.number().positive(),
    buoyancyY: z.number(),
    buoyancySquashY: z.number().positive(),
  }),
  mistLayers: z.object({
    denseY: z.number(),
    thinY: z.number(),
  }),
  specialStructures: z.object({
    spiegelbruecke: z.object({
      from: z.tuple([z.number(), z.number()]),
      to: z.tuple([z.number(), z.number()]),
      heightAboveDeck: z.number(),
      width: z.number().positive(),
      districtId: z.string().min(1),
    }),
    kandelaberAllee: z.object({
      start: z.tuple([z.number(), z.number()]),
      end: z.tuple([z.number(), z.number()]),
      pairCount: z.number().int().min(2),
      halfWidth: z.number().positive(),
      districtId: z.string().min(1),
    }),
    cutter: z.object({
      code: z.string().min(1),
      name: z.string().min(1),
      x: z.number(),
      y: z.number(),
      z: z.number(),
      length: z.number().positive(),
      width: z.number().positive(),
      height: z.number().positive(),
      capacity: z.number().int().positive(),
    }),
    kielkammer: z.object({
      code: z.string().min(1),
      name: z.string().min(1),
      x: z.number(),
      z: z.number(),
      yMin: z.number(),
      yMax: z.number(),
      width: z.number().positive(),
      depth: z.number().positive(),
      height: z.number().positive(),
    }),
  }),
  cableCars: z.array(
    z.object({
      id: z.string().min(1),
      fromDistrictId: z.string().min(1),
      toDistrictId: z.string().min(1),
      fromStationPos: z.tuple([z.number(), z.number(), z.number()]),
      toStationPos: z.tuple([z.number(), z.number(), z.number()]),
      travelMinutes: z.number().int().positive(),
    }),
  ),
  districts: z.array(LayoutDistrictSchema).length(5),
});

export type WorldLayoutConfig = z.infer<typeof WorldLayoutSchema>;
export type LayoutDistrictConfig = z.infer<typeof LayoutDistrictSchema>;
export type LayoutBuildingConfig = z.infer<typeof LayoutBuildingSchema>;
