import { z } from 'zod';

const TimeStrSchema = z.string().regex(/^\d{2}:\d{2}$/, 'Zeitformat HH:MM erwartet');

export const QuestConditionSchema = z.object({
  facts: z.array(z.string().min(1)).optional(),
  anyFacts: z.array(z.string().min(1)).optional(),
  fadedFacts: z.array(z.string().min(1)).optional(),
  deductions: z.array(z.string().min(1)).optional(),
  flags: z.array(z.string().min(1)).optional(),
  forbiddenFlags: z.array(z.string().min(1)).optional(),
  trust: z.record(z.string(), z.number()).optional(),
  trustedCount: z
    .object({
      npcIds: z.array(z.string().min(1)),
      threshold: z.number(),
      count: z.number().int().min(1),
    })
    .optional(),
  minLoop: z.number().int().min(1).optional(),
  sleepInLoops: z.number().int().min(0).optional(),
  timeRange: z.tuple([TimeStrSchema, TimeStrSchema]).optional(),
  locationId: z.string().min(1).optional(),
  solvedQuests: z.array(z.string().min(1)).optional(),
  excludedByChoices: z.record(z.string(), z.array(z.string())).optional(),
});

export const QuestObjectiveAlternativeSchema = z.object({
  via: z.string().min(1),
  needs: z.array(z.string()).optional(),
  grants: z.string().optional(),
  description: z.string().optional(),
});

export const QuestObjectiveSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  verb: z.enum([
    'observe',
    'ask',
    'listen',
    'follow',
    'examine',
    'deduce',
    'be_at',
    'give',
    'decide',
    'wait',
  ]),
  target: z.string().min(1),
  locationId: z.string().optional(),
  npcId: z.string().optional(),
  window: z.tuple([TimeStrSchema, TimeStrSchema]).optional(),
  requires: QuestConditionSchema.optional(),
  grants: z.string().optional(),
  optional: z.boolean().optional(),
});

export const QuestHintSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  text: z.string().min(1),
  targetLocationId: z.string().optional(),
  targetNpcId: z.string().optional(),
  suggestedTime: TimeStrSchema.optional(),
});

export const QuestRewardSchema = z.union([
  z.object({ unlock: z.string().min(1) }),
  z.object({ journalPage: z.string().min(1) }),
  z.object({ grantFact: z.string().min(1) }),
  z.object({ setFlag: z.string().min(1) }),
]);

export const QuestDefinitionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['prologue', 'main', 'lead', 'crisis', 'trust', 'moral', 'secret', 'ending']),
  act: z.number().int().min(0).max(5).optional(),
  title: z.string().min(1),
  summary: z.string().min(1),
  journalNote: z.string().min(1),
  locationId: z.string().optional(),
  npcId: z.string().optional(),
  timeWindow: z.tuple([TimeStrSchema, TimeStrSchema]).optional(),
  appearsWhen: QuestConditionSchema.optional(),
  hintedWhen: QuestConditionSchema.optional(),
  dormantWhen: QuestConditionSchema.optional(),
  solvedWhen: QuestConditionSchema,
  excludedWhen: QuestConditionSchema.optional(),
  objectives: z.array(QuestObjectiveSchema).min(1),
  hints: z.array(QuestHintSchema).length(3),
  diegeticHint: z.string().min(1),
  alternatives: z.array(QuestObjectiveAlternativeSchema).optional(),
  rewards: z.array(QuestRewardSchema).optional(),
  links: z
    .object({
      unlocks: z.array(z.string()).optional(),
      relatedFacts: z.array(z.string()).optional(),
      people: z.array(z.string()).optional(),
      endingId: z.string().optional(),
    })
    .optional(),
  repeatable: z.boolean(),
  persistence: z.enum(['meta', 'run']),
  fadesOnFactLoss: z.array(z.string()).optional(),
  i18nKey: z.string().optional(),
});

export const QuestFileSchema = z.object({
  quests: z.array(QuestDefinitionSchema),
});

export const SpoilerGuardSchema = z.object({
  forbiddenInPrologueTerms: z.array(z.string().min(1)),
  forbiddenInEndingPreUnlockTitles: z.array(z.string().min(1)),
  allowedPrologueReveals: z.array(z.string().min(1)),
});

export const MelodyLenoreSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  tempoBpm: z.number().positive(),
  notes: z.array(
    z.object({
      pitch: z.string().min(1),
      freqHz: z.number().positive(),
      beats: z.number().positive(),
      bar: z.number().int().min(1),
    }),
  ),
});

export const CutsceneStepSchema = z.object({
  id: z.string().min(1),
  durationSec: z.number().min(0),
  cameraPos: z.tuple([z.number(), z.number(), z.number()]).optional(),
  cameraEndPos: z.tuple([z.number(), z.number(), z.number()]).optional(),
  cameraLookAt: z.tuple([z.number(), z.number(), z.number()]).optional(),
  cameraEndLookAt: z.tuple([z.number(), z.number(), z.number()]).optional(),
  cameraOrbitDeltaYaw: z.number().optional(),
  fov: z.number().min(20).max(90).optional(),
  endFov: z.number().min(20).max(90).optional(),
  cutOnEnter: z.boolean().optional(),
  titleCard: z.string().optional(),
  subtitle: z.string().optional(),
  speaker: z.string().optional(),
  audioCue: z.enum(['tick_pulse', 'melody_full', 'melody_fragment', 'bell_1800', 'tinnitus', 'silence']).optional(),
  actorPose: z
    .object({
      actorId: z.string(),
      pose: z.enum(['idle', 'walk', 'work', 'sit', 'talk', 'fall']),
      pos: z.tuple([z.number(), z.number(), z.number()]).optional(),
    })
    .optional(),
  atmospherePreset: z.enum(['normal', 'sepia_211', 'dusk_1759', 'whiteout', 'cold_start']).optional(),
  waitForInput: z.boolean().optional(),
  lockInput: z.boolean().optional(),
});

export const CutsceneScriptSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  skippable: z.boolean(),
  shortVersionDurationSec: z.number().optional(),
  steps: z.array(CutsceneStepSchema).min(1),
});
