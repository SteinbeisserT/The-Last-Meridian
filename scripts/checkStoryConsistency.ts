import fs from 'node:fs';
import path from 'node:path';
import {
  FACT_SOURCE_INDEX,
  MelodyLenoreSchema,
  SpoilerGuardSchema,
  deriveQuestState,
  getNextSteps,
  getTravelMinutes,
  parseTimeToMinutes,
} from '../src/core/quests';
import { createInitialGameState, WORLD_INDEX } from '../src/core/store';
import melodyLenoreRaw from '../src/data/audio/melody_lenore.json';
import { ALL_CUTSCENE_LIST, CUTSCENE_SCRIPTS } from '../src/data/cutscenes';
import { QUEST_BUNDLE } from '../src/data/quests';
import spoilerGuardRaw from '../src/data/spoiler_guard.json';
import { WORLD_BUNDLE } from '../src/data/world';

const CANONICAL_NPCS = [
  'brun',
  'pip',
  'mathilde',
  'fenn',
  'grau',
  'seraphine',
  'casimir',
  'isolde',
  'cato',
  'roth',
  'mags',
  'barnabas',
  'yara',
  'pell',
  'edda',
  'fenwick',
  'marta',
  'vesper',
  'lenore',
  'fruehere',
] as const;

const REQUIRED_FACTS: Record<string, RegExp> = {
  F003: /M\./i,
  F045: /Vesper/i,
  F051: /Lenore/i,
  F052: /Herzfeder|Erinnerung/i,
  F053: /Absturz|18:00/i,
  F054: /Ausweg|Dämpfer/i,
  F060: /211|Entlassung/i,
  F061: /Kette|Feder/i,
  F062: /17\. Mond|stimmte/i,
  F063: /1\.213/i,
  F064: /Werkbank-Lied|Melodie/i,
  F065: /Eigenfrequenz|Jubiläumsglocke/i,
};

const errors: string[] = [];

function fail(msg: string): void {
  errors.push(msg);
}

// 1. Counts & canonical NPCs
if (WORLD_BUNDLE.districts.length !== 5) {
  fail(`Erwartet 5 Bezirke, gefunden: ${WORLD_BUNDLE.districts.length}`);
}
if (WORLD_BUNDLE.facts.length < 150) {
  fail(`Erwartet mindestens 150 Fakten, gefunden: ${WORLD_BUNDLE.facts.length}`);
}
if (WORLD_BUNDLE.deductions.length < 60) {
  fail(`Erwartet mindestens 60 Schlussfolgerungen, gefunden: ${WORLD_BUNDLE.deductions.length}`);
}
if (WORLD_BUNDLE.endings.length !== 6) {
  fail(`Erwartet genau 6 Enden, gefunden: ${WORLD_BUNDLE.endings.length}`);
}

const npcMap = new Map(WORLD_BUNDLE.npcs.map((n) => [n.id, n]));
for (const id of CANONICAL_NPCS) {
  if (!npcMap.has(id)) {
    fail(`Kanonischer NPC fehlt in npcs.json: ${id}`);
  }
}

const biblePath = path.resolve('docs/story-bible.md');
if (!fs.existsSync(biblePath)) {
  fail('docs/story-bible.md fehlt.');
} else {
  const bibleText = fs.readFileSync(biblePath, 'utf8');
  for (const id of CANONICAL_NPCS) {
    if (!bibleText.includes(`\`${id}\``)) {
      fail(`Kanonischer NPC fehlt in docs/story-bible.md: ${id}`);
    }
  }
}

// 2. Canonical fact IDs & meanings
const factMap = new Map(WORLD_BUNDLE.facts.map((f) => [f.id, f]));
for (const [fId, pattern] of Object.entries(REQUIRED_FACTS)) {
  const fact = factMap.get(fId);
  if (!fact) {
    fail(`Kanonischer Fakt fehlt: ${fId}`);
  } else if (!pattern.test(`${fact.title} ${fact.summary} ${fact.detail}`)) {
    fail(`Fakt ${fId} passt inhaltlich nicht zum Kanon (${pattern.source}).`);
  }
}

// 3. Deductions uniqueness & S01..S09 foreshadowing >= 3
const seenPairs = new Set<string>();
for (const ded of WORLD_BUNDLE.deductions) {
  const [a, b] = ded.requiredFacts;
  if (!factMap.has(a)) fail(`Deduction ${ded.id}: Unbekannter Fakt ${a}`);
  if (!factMap.has(b)) fail(`Deduction ${ded.id}: Unbekannter Fakt ${b}`);
  if (!factMap.has(ded.resultFactId)) fail(`Deduction ${ded.id}: Unbekanntes Ergebnis ${ded.resultFactId}`);
  const pairKey = [a, b].sort().join('::');
  if (seenPairs.has(pairKey)) {
    fail(`Doppeltes Faktenpaar in Deduction ${ded.id}: ${pairKey}`);
  }
  seenPairs.add(pairKey);

  if (/^S0[1-9]$/.test(ded.id)) {
    const precursors = ded.foreshadows ?? [];
    if (precursors.length < 3) {
      fail(`Twist ${ded.id} hat nur ${precursors.length} Vorläufer (min. 3 erforderlich).`);
    }
    for (const pre of precursors) {
      if (!factMap.has(pre)) fail(`Twist ${ded.id}: Unbekannter Vorläufer ${pre}`);
      if (pre === ded.resultFactId) fail(`Twist ${ded.id}: Zirkulärer Vorläufer ${pre}`);
    }
  }
}

// 4. Schedules cover 360..1080 and reference valid locations/dialogs
const locationIds = new Set(WORLD_BUNDLE.locations.map((l) => l.id));
for (const npc of WORLD_BUNDLE.npcs) {
  if (!WORLD_BUNDLE.dialogs[npc.rootDialogId]) {
    fail(`NPC ${npc.id} verweist auf fehlenden Dialog ${npc.rootDialogId}`);
  }
  for (let t = 360; t < 1080; t += 15) {
    const hasSlot = npc.schedule.some(
      (s) => !s.condition && t >= s.startMin && t < s.endMin,
    );
    if (!hasSlot) {
      fail(`NPC ${npc.id} hat keinen Standard-Zeitplan bei Minute ${t}.`);
    }
  }
  for (const s of npc.schedule) {
    if (!locationIds.has(s.locationId)) {
      fail(`NPC ${npc.id} verweist auf unbekannten Ort ${s.locationId}`);
    }
  }
}

// 5. Base facts F001..F093 reachability + dangling dialog refs
const grantedFacts = new Set<string>(['F001', 'F002']);
for (const loc of WORLD_BUNDLE.locations) {
  for (const insp of loc.inspectables) {
    for (const f of insp.effects.grantFacts ?? []) grantedFacts.add(f);
  }
}
for (const ev of WORLD_BUNDLE.events) {
  for (const f of ev.effects?.grantFacts ?? []) grantedFacts.add(f);
}
for (const graph of Object.values(WORLD_BUNDLE.dialogs)) {
  for (const entryId of graph.entryNodes) {
    if (!graph.nodes[entryId]) {
      fail(`Dialog ${graph.id}: fehlender Einstiegsknoten ${entryId}`);
    }
  }
  for (const node of Object.values(graph.nodes)) {
    for (const f of node.effects?.grantFacts ?? []) grantedFacts.add(f);
    for (const req of node.condition?.requiresFacts ?? []) {
      if (!factMap.has(req)) fail(`Dialog ${graph.id}/${node.id}: unbekannter Fakt ${req}`);
    }
    for (const ch of node.choices) {
      if (ch.nextNodeId && !graph.nodes[ch.nextNodeId]) {
        fail(`Dialog ${graph.id}/${node.id}/${ch.id}: fehlender Zielknoten ${ch.nextNodeId}`);
      }
      for (const f of ch.effects?.grantFacts ?? []) grantedFacts.add(f);
      for (const req of ch.condition?.requiresFacts ?? []) {
        if (!factMap.has(req)) fail(`Dialog ${graph.id}/${ch.id}: unbekannter Fakt ${req}`);
      }
    }
  }
}
for (let i = 1; i <= 93; i += 1) {
  const fId = `F${String(i).padStart(3, '0')}`;
  if (factMap.get(fId)?.isConclusion) continue;
  if (!grantedFacts.has(fId)) {
    fail(`Basis-Fakt ${fId} wird weder über Inspectables, Events noch Dialoge vergeben.`);
  }
}

// 6. Quest catalog consistency, voice, dual-path sources, spoiler guard & topological reachability
const deductionIds = new Set(WORLD_BUNDLE.deductions.map((d) => d.id));
const endingIds = new Set(WORLD_BUNDLE.endings.map((e) => e.id));
const questIds = new Set<string>();
const spoilerGuard = SpoilerGuardSchema.parse(spoilerGuardRaw);

const checkConditionRefs = (
  questId: string,
  cond:
    | {
        facts?: string[];
        anyFacts?: string[];
        fadedFacts?: string[];
        deductions?: string[];
        trust?: Record<string, number>;
        trustedCount?: { npcIds: string[] };
        locationId?: string;
        solvedQuests?: string[];
      }
    | undefined,
) => {
  if (!cond) return;
  for (const f of cond.facts ?? []) {
    if (!factMap.has(f)) fail(`Quest ${questId}: unbekannter Fakt ${f}`);
  }
  for (const f of cond.anyFacts ?? []) {
    if (!factMap.has(f)) fail(`Quest ${questId}: unbekannter anyFact ${f}`);
  }
  for (const f of cond.fadedFacts ?? []) {
    if (!factMap.has(f)) fail(`Quest ${questId}: unbekannter fadedFact ${f}`);
  }
  for (const d of cond.deductions ?? []) {
    if (!deductionIds.has(d)) fail(`Quest ${questId}: unbekannte Deduktion ${d}`);
  }
  for (const n of Object.keys(cond.trust ?? {})) {
    if (!npcMap.has(n)) fail(`Quest ${questId}: unbekannter NPC ${n}`);
  }
  for (const n of cond.trustedCount?.npcIds ?? []) {
    if (!npcMap.has(n)) fail(`Quest ${questId}: unbekannter trustedCount NPC ${n}`);
  }
  if (cond.locationId && !locationIds.has(cond.locationId)) {
    fail(`Quest ${questId}: unbekannter Ort ${cond.locationId}`);
  }
};

for (const q of QUEST_BUNDLE) {
  if (questIds.has(q.id)) {
    fail(`Doppelte Quest-ID: ${q.id}`);
  }
  questIds.add(q.id);

  if (q.locationId && !locationIds.has(q.locationId)) {
    fail(`Quest ${q.id}: unbekannter locationId ${q.locationId}`);
  }
  if (q.npcId && !npcMap.has(q.npcId)) {
    fail(`Quest ${q.id}: unbekannter npcId ${q.npcId}`);
  }
  if (q.journalNote.includes('!')) {
    fail(`Quest ${q.id}: journalNote enthält verbotenes Ausrufezeichen („!“).`);
  }

  const levels = q.hints.map((h) => h.level).sort((a, b) => a - b);
  if (levels.join(',') !== '1,2,3') {
    fail(`Quest ${q.id}: muss genau die Hinweisstufen 1, 2, 3 enthalten.`);
  }
  for (const h of q.hints) {
    if (h.targetLocationId && !locationIds.has(h.targetLocationId)) {
      fail(`Quest ${q.id} Hint ${h.level}: unbekannter Ort ${h.targetLocationId}`);
    }
    if (h.targetNpcId && !npcMap.has(h.targetNpcId)) {
      fail(`Quest ${q.id} Hint ${h.level}: unbekannter NPC ${h.targetNpcId}`);
    }
  }

  checkConditionRefs(q.id, q.appearsWhen);
  checkConditionRefs(q.id, q.hintedWhen);
  checkConditionRefs(q.id, q.dormantWhen);
  checkConditionRefs(q.id, q.solvedWhen);
  checkConditionRefs(q.id, q.excludedWhen);

  for (const obj of q.objectives) {
    if (obj.locationId && !locationIds.has(obj.locationId)) {
      fail(`Quest ${q.id}/${obj.id}: unbekannter Ort ${obj.locationId}`);
    }
    if (obj.npcId && !npcMap.has(obj.npcId)) {
      fail(`Quest ${q.id}/${obj.id}: unbekannter NPC ${obj.npcId}`);
    }
    if (obj.grants && !factMap.has(obj.grants)) {
      fail(`Quest ${q.id}/${obj.id}: unbekannter grants-Fakt ${obj.grants}`);
    }
    checkConditionRefs(`${q.id}/${obj.id}`, obj.requires);
  }

  if (q.links?.endingId && !endingIds.has(q.links.endingId)) {
    fail(`Quest ${q.id}: unbekanntes Ende ${q.links.endingId}`);
  }
  for (const relF of q.links?.relatedFacts ?? []) {
    if (!factMap.has(relF)) fail(`Quest ${q.id}: unbekannter relatedFact ${relF}`);
  }

  // Dual-path rule for main quests (QH*): each granted base fact in objectives must have >= 2 distinct sources
  if (q.id.startsWith('QH')) {
    const coreGrantFacts = q.objectives
      .map((o) => o.grants)
      .filter((fId): fId is string => Boolean(fId && !factMap.get(fId)?.isConclusion));
    for (const fId of coreGrantFacts) {
      const refs = FACT_SOURCE_INDEX.get(fId) ?? [];
      const uniqueSources = new Set(refs.map((r) => r.sourceId));
      const hasAltForFact = (q.alternatives ?? []).some((alt) => alt.grants === fId);
      const totalWays = uniqueSources.size + (hasAltForFact ? 1 : 0);
      if (totalWays < 2) {
        fail(`Hauptquest ${q.id}: Kernfakt ${fId} hat nur ${totalWays} Quelle(n) (min. 2 erforderlich).`);
      }
    }
  }

  // Crisis rules (QK*): >= 2 resolution paths & timeWindow reachable
  if (q.id.startsWith('QK')) {
    const paths = (q.alternatives?.length ?? 0) + (q.objectives.length > 0 ? 1 : 0);
    if (paths < 2) {
      fail(`Krise ${q.id} hat weniger als 2 Lösungswege.`);
    }
    if (!q.timeWindow || !q.locationId) {
      fail(`Krise ${q.id} benötigt timeWindow und locationId.`);
    } else {
      const travelMin = getTravelMinutes('werkstatt', q.locationId);
      const endMin = parseTimeToMinutes(q.timeWindow[1]);
      if (360 + travelMin > endMin) {
        fail(`Krise ${q.id} in ${q.locationId} ist ab 06:00 nicht rechtzeitig bis ${q.timeWindow[1]} erreichbar.`);
      }
    }
  }

  // Prologue spoiler guard check
  if (q.id.startsWith('QP')) {
    const blob = `${q.title} ${q.summary} ${q.journalNote} ${q.diegeticHint} ${q.hints.map((h) => h.text).join(' ')}`;
    for (const forbidden of spoilerGuard.forbiddenInPrologueTerms) {
      if (blob.toLowerCase().includes(forbidden.toLowerCase())) {
        fail(`Spoiler-Verstoß im Prolog-Quest ${q.id}: "${forbidden}"`);
      }
    }
  }

  // Ending pre-unlock spoiler guard check
  if (q.id.startsWith('QE')) {
    for (const forbiddenTitle of spoilerGuard.forbiddenInEndingPreUnlockTitles) {
      if (q.title.toLowerCase().includes(forbiddenTitle.toLowerCase())) {
        fail(`Ending-Quest ${q.id} verrät Endtitel im offenen Fragetitel: "${forbiddenTitle}"`);
      }
    }
  }
}

for (const solvedRef of QUEST_BUNDLE.flatMap((q) => q.solvedWhen.solvedQuests ?? [])) {
  if (!questIds.has(solvedRef)) {
    fail(`Quest verweist auf unbekanntes solvedQuest ${solvedRef}`);
  }
}

// 7. Topological reachability & cycle check across districts -> facts -> deductions -> endings
const reachableFacts = new Set<string>(['F001', 'F002']);
const reachableDistricts = new Set<string>(['zahnradgassen']);
let progressed = true;
while (progressed) {
  progressed = false;

  for (const d of WORLD_BUNDLE.districts) {
    if (reachableDistricts.has(d.id)) continue;
    const reqs = d.unlockCondition?.requiresFacts ?? [];
    if (reqs.every((f) => reachableFacts.has(f))) {
      reachableDistricts.add(d.id);
      progressed = true;
    }
  }

  for (const [fId, refs] of FACT_SOURCE_INDEX.entries()) {
    if (reachableFacts.has(fId)) continue;
    const canObtain = refs.some((ref) => {
      if (ref.kind === 'deduction' && ref.requiredPair) {
        return reachableFacts.has(ref.requiredPair[0]) && reachableFacts.has(ref.requiredPair[1]);
      }
      if (!reachableDistricts.has(ref.districtId)) return false;
      const loc = WORLD_INDEX.locationsById[ref.locationId];
      const locReqs = loc?.unlockCondition?.requiresFacts ?? [];
      if (!locReqs.every((f) => reachableFacts.has(f))) return false;
      return (ref.requiresFacts ?? []).every((f) => reachableFacts.has(f));
    });
    if (canObtain) {
      reachableFacts.add(fId);
      progressed = true;
    }
  }
}

for (const d of WORLD_BUNDLE.districts) {
  if (!reachableDistricts.has(d.id)) {
    fail(`Topologischer Zirkelbezug: Bezirk ${d.id} ist von Startfakten aus nicht erreichbar!`);
  }
}

for (const en of WORLD_BUNDLE.endings) {
  const missing = (en.condition.requiresFacts ?? []).filter((f) => !reachableFacts.has(f));
  if (missing.length > 0) {
    fail(`Ende ${en.id} ist topologisch nicht erreichbar (fehlende Fakten: ${missing.join(', ')}).`);
  }
}

// 8. Fairness check via planner.getNextSteps on key game states
const stateInitial = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
const derivedInitial = deriveQuestState(stateInitial, QUEST_BUNDLE, WORLD_INDEX.factsById);
if (getNextSteps(stateInitial, derivedInitial, WORLD_INDEX.factsById).length < 1) {
  fail('Fairness-Fehler: getNextSteps liefert beim Spielstart keinen Schritt.');
}

const stateFaded = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
delete stateFaded.meta.knownFacts['F001'];
stateFaded.meta.fadedFactIds.push('F001');
if (
  getNextSteps(
    stateFaded,
    deriveQuestState(stateFaded, QUEST_BUNDLE, WORLD_INDEX.factsById),
    WORLD_INDEX.factsById,
  ).length < 1
) {
  fail('Fairness-Fehler: getNextSteps liefert bei verblasstem Fakt keinen Schritt.');
}

const stateLate = createInitialGameState({ name: 'Marren', gender: 'female' }, true);
stateLate.run.minutesOfDay = 1020; // 17:00
if (
  getNextSteps(
    stateLate,
    deriveQuestState(stateLate, QUEST_BUNDLE, WORLD_INDEX.factsById),
    WORLD_INDEX.factsById,
  ).length < 1
) {
  fail('Fairness-Fehler: getNextSteps liefert um 17:00 Uhr keinen Schritt.');
}

// 9. Cutscene & Melody schema + prologue cutscene spoiler guard check
MelodyLenoreSchema.parse(melodyLenoreRaw);
if (ALL_CUTSCENE_LIST.length < 4) {
  fail(`Erwartet mindestens 4 Cutscene-Skripte, gefunden: ${ALL_CUTSCENE_LIST.length}`);
}
for (const csId of ['prologue_p1', 'prologue_p2', 'prologue_p3']) {
  const cs = CUTSCENE_SCRIPTS[csId];
  if (!cs) {
    fail(`Prolog-Cutscene fehlt: ${csId}`);
    continue;
  }
  const csText = `${cs.title} ${cs.steps.map((s) => `${s.titleCard ?? ''} ${s.speaker ?? ''} ${s.subtitle ?? ''}`).join(' ')}`.toLowerCase();
  for (const forbidden of spoilerGuard.forbiddenInPrologueTerms) {
    if (csText.includes(forbidden.toLowerCase())) {
      fail(`Spoiler-Verstoß in Cutscene ${csId}: "${forbidden}"`);
    }
  }
}

// 10. Modern slang / tone guard across all story, cutscene & quest files
const dataFiles = [
  'src/data/factsAndDeductions.json',
  'src/data/npcs.json',
  'src/data/districtsAndLocations.json',
  'src/data/eventsAndEndings.json',
  'src/data/dialogs_part1.json',
  'src/data/dialogs_part2.json',
  'src/data/eavesdropRewards.json',
  'src/data/spoiler_guard.json',
  'src/data/cutscenes/prologue_p1.json',
  'src/data/cutscenes/prologue_p2.json',
  'src/data/cutscenes/prologue_p3.json',
  'src/data/cutscenes/catastrophe_1800.json',
  'src/data/quests/prolog.json',
  'src/data/quests/main.json',
  'src/data/quests/crises.json',
  'src/data/quests/trust.json',
  'src/data/quests/moral_secrets.json',
  'src/data/quests/endings.json',
];
const forbiddenTone = /\b(okay|stress|team|cool|super|nice)\b/i;
for (const rel of dataFiles) {
  const txt = fs.readFileSync(path.resolve(rel), 'utf8');
  const m = forbiddenTone.exec(txt);
  if (m) {
    fail(`Unpassender moderner Begriff "${m[0]}" in ${rel}`);
  }
}

if (errors.length > 0) {
  console.error(`Story-Konsistenzprüfung fehlgeschlagen (${errors.length} Fehler):`);
  for (const err of errors) {
    console.error(`- ${err}`);
  }
  process.exit(1);
}

console.log(
  `Story-Konsistenz OK: ${WORLD_BUNDLE.npcs.length} NPCs, ${WORLD_BUNDLE.facts.length} Fakten, ${WORLD_BUNDLE.deductions.length} Schlussfolgerungen, ${QUEST_BUNDLE.length} Quests, ${WORLD_BUNDLE.endings.length} Enden (alle topologisch erreichbar).`,
);
