import type { CutsceneScript } from '../../core/cutscene';
import { CutsceneScriptSchema } from '../../core/quests/schemas';
import catastrophe1800Raw from './catastrophe_1800.json';
import prologueP1Raw from './prologue_p1.json';
import prologueP2Raw from './prologue_p2.json';
import prologueP3Raw from './prologue_p3.json';

export const CUTSCENE_SCRIPTS: Record<string, CutsceneScript> = {
  prologue_p1: CutsceneScriptSchema.parse(prologueP1Raw),
  prologue_p2: CutsceneScriptSchema.parse(prologueP2Raw),
  prologue_p3: CutsceneScriptSchema.parse(prologueP3Raw),
  catastrophe_1800: CutsceneScriptSchema.parse(catastrophe1800Raw),
};

export const ALL_CUTSCENE_LIST: CutsceneScript[] = Object.values(CUTSCENE_SCRIPTS);
