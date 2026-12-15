import { WorldBundleSchema } from '../core/schemas';
import type {
  Deduction,
  DialogGraph,
  District,
  Ending,
  Fact,
  GameEvent,
  Location,
  Npc,
} from '../core/types';
import districtsData from './districtsAndLocations.json';
import dialogsPart1 from './dialogs_part1.json';
import dialogsPart2 from './dialogs_part2.json';
import eventsAndEndingsData from './eventsAndEndings.json';
import factsAndDeductionsData from './factsAndDeductions.json';
import npcsData from './npcs.json';

export interface WorldBundle {
  districts: District[];
  locations: Location[];
  npcs: Npc[];
  facts: Fact[];
  deductions: Deduction[];
  dialogs: Record<string, DialogGraph>;
  events: GameEvent[];
  endings: Ending[];
}

const rawBundle = {
  districts: districtsData.districts,
  locations: districtsData.locations,
  npcs: npcsData.npcs,
  facts: factsAndDeductionsData.facts,
  deductions: factsAndDeductionsData.deductions,
  dialogs: {
    ...dialogsPart1.dialogs,
    ...dialogsPart2.dialogs,
  },
  events: eventsAndEndingsData.events,
  endings: eventsAndEndingsData.endings,
};

export const WORLD_BUNDLE: WorldBundle = WorldBundleSchema.parse(rawBundle) as WorldBundle;
