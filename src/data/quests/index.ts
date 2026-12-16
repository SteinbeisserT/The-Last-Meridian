import { QuestFileSchema } from '../../core/quests/schemas';
import type { QuestDefinition } from '../../core/quests/types';
import crisesData from './crises.json';
import endingsData from './endings.json';
import mainData from './main.json';
import moralSecretsData from './moral_secrets.json';
import prologData from './prolog.json';
import trustData from './trust.json';

const parsedFiles = [
  QuestFileSchema.parse(prologData),
  QuestFileSchema.parse(mainData),
  QuestFileSchema.parse(crisesData),
  QuestFileSchema.parse(trustData),
  QuestFileSchema.parse(moralSecretsData),
  QuestFileSchema.parse(endingsData),
];

export const QUEST_BUNDLE: QuestDefinition[] = parsedFiles.flatMap((file) => file.quests);

export const QUEST_BY_ID: Record<string, QuestDefinition> = Object.fromEntries(
  QUEST_BUNDLE.map((q) => [q.id, q]),
);
