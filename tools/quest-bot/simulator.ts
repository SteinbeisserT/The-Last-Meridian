import { evaluateCondition } from '../../src/core/conditions';
import {
  deriveQuestState,
  getNextSteps,
  getTickHintForQuest,
  getTravelMinutes,
  parseTimeToMinutes,
  type DerivedQuestState,
  type NextStepRecommendation,
} from '../../src/core/quests';
import { createInitialGameState } from '../../src/core/store';
import { formatGameTime } from '../../src/core/time';
import type { DialogChoice, DialogNode, Effect, GameState } from '../../src/core/types';
import eavesdropData from '../../src/data/eavesdropRewards.json';
import { QUEST_BUNDLE } from '../../src/data/quests';
import { WORLD_BUNDLE } from '../../src/data/world';
import {
  anchorFactInState,
  applyMemoryDecayOnReset,
  attemptDeduction,
  grantFactToState,
} from '../../src/systems/mindPalaceEngine';
import { resolveNpcScheduleSlot } from '../../src/systems/scheduleEngine';

const FACTS_BY_ID = Object.fromEntries(WORLD_BUNDLE.facts.map((f) => [f.id, f]));
const DISTRICTS_BY_ID = Object.fromEntries(WORLD_BUNDLE.districts.map((d) => [d.id, d]));
const LOCATIONS_BY_ID = Object.fromEntries(WORLD_BUNDLE.locations.map((l) => [l.id, l]));
const NPCS_BY_ID = Object.fromEntries(WORLD_BUNDLE.npcs.map((n) => [n.id, n]));

export interface BotReport {
  botName: string;
  loopsPlayed: number;
  totalSteps: number;
  endingsReached: string[];
  solvedQuests: string[];
  solvedPerfectDay: string[];
  recoveredFadedCount: number;
  softLockDetected: boolean;
  timelineLog: string[];
}

export class HeadlessSimulator {
  public state: GameState;
  public steps = 0;
  public log: string[] = [];
  public recoveredFadedCount = 0;

  constructor(name = 'Marren') {
    this.state = createInitialGameState({ name, gender: 'female' }, true);
    const f156 = FACTS_BY_ID['F156'];
    let bootState: GameState = {
      ...this.state,
      run: {
        ...this.state.run,
        currentLocationId: 'zahnradplatz',
        flags: Array.from(
          new Set([
            ...this.state.run.flags,
            'flag_prolog_tick_aufgezogen',
            'flag_prolog_zettel_gelesen',
            'flag_prolog_tuer_geoeffnet',
          ]),
        ),
      },
      meta: {
        ...this.state.meta,
        discoveredDeductions: Array.from(new Set([...this.state.meta.discoveredDeductions, 'S00'])),
        prologue: {
          ...this.state.meta.prologue,
          completed: true,
          currentBeat: 'done',
          tickWound: true,
          noteRead: true,
        },
      },
    };
    if (f156) {
      bootState = grantFactToState(bootState, f156);
    }
    this.state = bootState;
    this.checkEvents();
    this.recordLocationObservations();
  }

  public getDerivedQuests(): DerivedQuestState[] {
    return deriveQuestState(this.state, QUEST_BUNDLE, FACTS_BY_ID);
  }

  public getRecommendations(limit = 6): NextStepRecommendation[] {
    return getNextSteps(this.state, this.getDerivedQuests(), FACTS_BY_ID, limit);
  }

  public getTickHint(questId: string, level: 1 | 2 | 3 = 3) {
    const derived = this.getDerivedQuests().find((d) => d.quest.id === questId);
    if (!derived) return null;
    return getTickHintForQuest(derived, level);
  }

  public isLocationAccessible(locationId: string): boolean {
    const loc = LOCATIONS_BY_ID[locationId];
    if (!loc) return false;
    const dist = DISTRICTS_BY_ID[loc.districtId];
    if (!dist) return false;
    return (
      evaluateCondition(dist.unlockCondition, this.state) &&
      evaluateCondition(loc.unlockCondition, this.state)
    );
  }

  public travelTo(locationId: string): boolean {
    if (!this.isLocationAccessible(locationId)) return false;
    const loc = LOCATIONS_BY_ID[locationId];
    if (!loc) return false;

    const travelMin = getTravelMinutes(this.state.run.currentLocationId, locationId);
    this.steps += 1;

    if (locationId === this.state.run.currentLocationId) {
      this.checkEvents();
      this.recordLocationObservations();
      return true;
    }

    const nextMin = Math.min(1080, this.state.run.minutesOfDay + travelMin);
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        currentDistrictId: loc.districtId,
        currentLocationId: loc.id,
        minutesOfDay: nextMin,
      },
    };
    this.log.push(`[${formatGameTime(nextMin)}] Ortswechsel -> ${loc.name} (+${travelMin}m)`);
    this.checkEvents();
    this.recordLocationObservations();
    return true;
  }

  public waitUntil(targetMinutes: number): void {
    const clamped = Math.min(1080, Math.max(this.state.run.minutesOfDay, targetMinutes));
    if (clamped <= this.state.run.minutesOfDay) return;
    this.steps += 1;
    // Step hour-by-hour cleanly so hourly chimes & timed events trigger in order
    let cur = this.state.run.minutesOfDay;
    while (cur < clamped) {
      const nextStep = Math.min(clamped, cur + 15);
      cur = nextStep;
      const hour = Math.floor(cur / 60);
      const heard = new Set(this.state.meta.heardClockHours);
      if (hour >= 6 && hour <= 17) heard.add(hour);
      const nextFlags =
        Array.from(heard).filter((h) => h >= 6 && h <= 17).length >= 12 &&
        !this.state.run.flags.includes('flag_qg02_zwölf_stunden')
          ? [...this.state.run.flags, 'flag_qg02_zwölf_stunden']
          : this.state.run.flags;
      this.state = {
        ...this.state,
        run: { ...this.state.run, minutesOfDay: cur, flags: nextFlags },
        meta: { ...this.state.meta, heardClockHours: Array.from(heard).sort((a, b) => a - b) },
      };
      this.checkEvents();
      this.recordLocationObservations();
    }
  }

  public inspect(inspectableId: string): boolean {
    const loc = LOCATIONS_BY_ID[this.state.run.currentLocationId];
    if (!loc) return false;
    const insp = loc.inspectables.find((i) => i.id === inspectableId);
    if (!insp) return false;
    if (!evaluateCondition(insp.condition, this.state)) return false;

    const already = this.state.run.inspectedToday.includes(insp.id);
    if (!already) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          inspectedToday: [...this.state.run.inspectedToday, insp.id],
        },
      };
    }
    this.steps += 1;
    this.applyEffects(insp.effects);
    this.log.push(`[${formatGameTime(this.state.run.minutesOfDay)}] Untersucht: ${insp.name}`);
    this.deduceAllPossible();
    return true;
  }

  public inspectAllAvailableHere(): number {
    const loc = LOCATIONS_BY_ID[this.state.run.currentLocationId];
    if (!loc) return 0;
    let count = 0;
    for (const insp of loc.inspectables) {
      if (this.state.run.inspectedToday.includes(insp.id)) continue;
      if (this.inspect(insp.id)) count += 1;
    }
    return count;
  }

  public eavesdrop(npcId: string): boolean {
    if (this.state.run.heardNpcsToday.includes(npcId)) return false;
    const reward = eavesdropData.rewards.find((r) => r.npcId === npcId);
    if (!reward) return false;

    this.steps += 1;
    this.state = {
      ...this.state,
      run: {
        ...this.state.run,
        heardNpcsToday: [...this.state.run.heardNpcsToday, npcId],
      },
    };
    let grantedAny = false;
    for (const fId of reward.grantFacts) {
      const fact = FACTS_BY_ID[fId];
      if (!fact) continue;
      if (!this.state.meta.knownFacts[fId]) {
        if (this.state.meta.fadedFactIds.includes(fId)) this.recoveredFadedCount += 1;
        this.state = grantFactToState(this.state, fact);
        grantedAny = true;
      }
    }
    if (grantedAny) {
      this.log.push(`[${formatGameTime(this.state.run.minutesOfDay)}] Belauscht: ${npcId}`);
    }
    this.deduceAllPossible();
    return grantedAny;
  }

  public talkToNpc(
    npcId: string,
    opts?: { preferredChoiceIds?: string[]; targetEndingId?: string },
  ): boolean {
    const npc = NPCS_BY_ID[npcId];
    if (!npc) return false;
    const graph = WORLD_BUNDLE.dialogs[npc.rootDialogId];
    if (!graph) return false;

    // Locate entry node whose condition matches right now
    let entry: DialogNode | undefined;
    for (const entryId of graph.entryNodes) {
      const node = graph.nodes[entryId];
      if (node && evaluateCondition(node.condition, this.state)) {
        entry = node;
        break;
      }
    }
    if (!entry) return false;

    this.steps += 1;
    if (!this.state.run.talkedToday.includes(npcId)) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          talkedToday: [...this.state.run.talkedToday, npcId],
        },
      };
    }

    if (entry.effects) {
      this.applyEffects(entry.effects);
    }

    // Score a path through accessible choices (depth <= 3)
    const runChoices = (node: DialogNode, depth = 0): void => {
      if (depth > 4) return;
      const validChoices = node.choices.filter((ch) => evaluateCondition(ch.condition, this.state));
      if (validChoices.length === 0) return;

      let picked: DialogChoice | undefined;
      if (opts?.preferredChoiceIds?.length) {
        for (const prefId of opts.preferredChoiceIds) {
          const match = validChoices.find((ch) => ch.id === prefId);
          if (match) {
            picked = match;
            break;
          }
        }
      }
      if (!picked && opts?.targetEndingId) {
        picked = validChoices.find((ch) => ch.effects?.triggerEnding === opts.targetEndingId);
      }
      if (!picked) {
        const scored = validChoices
          .map((ch) => {
            let score = 0;
            if (ch.effects?.triggerEnding && opts?.targetEndingId === ch.effects.triggerEnding) {
              score += 500;
            } else if (ch.effects?.triggerEnding) {
              score -= 200; // Do not accidentally trigger unintended ending
            }
            for (const f of ch.effects?.grantFacts ?? []) {
              if (!this.state.meta.knownFacts[f]) score += 35;
              if (this.state.meta.fadedFactIds.includes(f)) score += 45;
            }
            for (const fl of ch.effects?.setFlags ?? []) {
              if (fl === 'flag_lenore_fruehe_wahrheit') {
                score -= 100; // Crisis trap choice
              } else if (!this.state.run.flags.includes(fl)) {
                score += 30;
              }
            }
            for (const d of Object.values(ch.effects?.deltaTrust ?? {})) {
              score += d * 15;
            }
            if (ch.nextNodeId) {
              const nextNode = graph.nodes[ch.nextNodeId];
              if (
                nextNode?.choices.some((sub) => {
                  if (!evaluateCondition(sub.condition, this.state)) return false;
                  return (
                    (sub.effects?.grantFacts ?? []).some((f) => !this.state.meta.knownFacts[f]) ||
                    (sub.effects?.setFlags ?? []).some(
                      (fl) => fl !== 'flag_lenore_fruehe_wahrheit' && !this.state.run.flags.includes(fl),
                    ) ||
                    Object.values(sub.effects?.deltaTrust ?? {}).some((d) => d > 0)
                  );
                })
              ) {
                score += 20;
              }
            }
            return { ch, score };
          })
          .sort((a, b) => b.score - a.score);
        if (scored[0] && scored[0].score > 0) {
          picked = scored[0].ch;
        }
      }

      if (!picked) return;
      if (picked.effects) {
        this.applyEffects(picked.effects);
      }
      if (picked.nextNodeId && graph.nodes[picked.nextNodeId]) {
        const nextNode = graph.nodes[picked.nextNodeId];
        if (nextNode.effects) this.applyEffects(nextNode.effects);
        runChoices(nextNode, depth + 1);
      }
    };

    runChoices(entry, 0);
    this.deduceAllPossible();
    return true;
  }

  public deduceAllPossible(): number {
    let found = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (const ded of WORLD_BUNDLE.deductions) {
        if (this.state.meta.discoveredDeductions.includes(ded.id)) continue;
        const [fA, fB] = ded.requiredFacts;
        if (!this.state.meta.knownFacts[fA] || !this.state.meta.knownFacts[fB]) continue;
        const res = attemptDeduction(this.state, fA, fB, WORLD_BUNDLE.deductions, FACTS_BY_ID);
        if (res.matchedDeduction && !res.alreadyDiscovered) {
          this.state = res.nextState;
          this.log.push(
            `[${formatGameTime(this.state.run.minutesOfDay)}] Schluss ${ded.id}: ${ded.title}`,
          );
          found += 1;
          changed = true;
        }
      }
    }
    return found;
  }

  public anchorHighValueFacts(): number {
    let anchored = 0;
    const candidates = Object.keys(this.state.meta.knownFacts)
      .filter((fId) => {
        const entry = this.state.meta.knownFacts[fId];
        const def = FACTS_BY_ID[fId];
        return entry && !entry.anchored && def?.anchorable;
      })
      .sort((a, b) => {
        const fa = FACTS_BY_ID[a]!;
        const fb = FACTS_BY_ID[b]!;
        // Anchor conclusions (S01..S09) and critical gate facts first!
        const critical = new Set(['F094', 'F095', 'F096', 'F097', 'F098', 'F099', 'F051', 'F054', 'F032', 'F016', 'F027', 'F020', 'F069', 'F065', 'F085']);
        const scoreA =
          (critical.has(a) ? 200 : 0) +
          (fa.isConclusion ? 100 : 0) +
          (fa.decayLoops === 1 ? 30 : 10);
        const scoreB =
          (critical.has(b) ? 200 : 0) +
          (fb.isConclusion ? 100 : 0) +
          (fb.decayLoops === 1 ? 30 : 10);
        return scoreB - scoreA;
      });

    for (const fId of candidates) {
      const res = anchorFactInState(this.state, fId, FACTS_BY_ID, false);
      if (!res.success) break;
      this.state = res.nextState;
      anchored += 1;
    }
    return anchored;
  }

  public sleepInToday(): void {
    const nextSleep = (this.state.meta.sleepInLoops ?? 0) + 1;
    this.steps += 1;
    this.state = {
      ...this.state,
      meta: {
        ...this.state.meta,
        sleepInLoops: nextSleep,
        unlockedEndings:
          nextSleep >= 3
            ? Array.from(new Set([...this.state.meta.unlockedEndings, 'ende_ausschlafen']))
            : this.state.meta.unlockedEndings,
        activeEndingId: nextSleep >= 3 ? 'ende_ausschlafen' : this.state.meta.activeEndingId,
      },
    };
  }

  public resetLoop(options?: { forgetRate?: number; seed?: number }): {
    fadedIds: string[];
  } {
    this.anchorHighValueFacts();
    const decayed = applyMemoryDecayOnReset(this.state, FACTS_BY_ID);
    let nextState = decayed.nextState;
    const fadedIds = [...decayed.fadedFactIds];

    // Optional ForgetfulBot simulated memory drop of unanchored facts
    const forgetRate = options?.forgetRate ?? 0;
    if (forgetRate > 0) {
      const unanchored = Object.keys(nextState.meta.knownFacts).filter((fId) => {
        const k = nextState.meta.knownFacts[fId];
        const def = FACTS_BY_ID[fId];
        return k && !k.anchored && (def?.decayLoops ?? 1) > 0;
      });
      const updatedKnown = { ...nextState.meta.knownFacts };
      const extraFaded = new Set(nextState.meta.fadedFactIds);
      let s = (options?.seed ?? 1337) + nextState.meta.loopCount * 97;
      for (const fId of unanchored) {
        s = (s * 1664525 + 1013904223) % 4294967296;
        const r = s / 4294967296;
        if (r < forgetRate) {
          delete updatedKnown[fId];
          extraFaded.add(fId);
          fadedIds.push(fId);
        }
      }
      nextState = {
        ...nextState,
        meta: {
          ...nextState.meta,
          knownFacts: updatedKnown,
          fadedFactIds: Array.from(extraFaded),
        },
      };
    }

    const nextLoop = nextState.meta.loopCount + 1;
    this.state = {
      ...nextState,
      run: {
        ...nextState.run,
        minutesOfDay: 360,
        currentDistrictId: 'zahnradgassen',
        currentLocationId: 'werkstatt',
        anchorChargesUsedToday: 0,
        flags: [],
        inspectedToday: [],
        talkedToday: [],
        heardNpcsToday: [],
        followedNpcsToday: [],
        observedTargetsToday: [],
        decidedToday: [],
        triggeredEventsToday: [],
        dailyLog: [],
        remindedPlanItemIds: [],
        pendingWalkTarget: null,
        isPaused: false,
      },
      meta: {
        ...nextState.meta,
        loopCount: nextLoop,
        activeEndingId: null,
      },
    };
    this.log.push(`=== SCHLEIFE ${nextLoop} BEGINNT (Verblasst: ${fadedIds.length}) ===`);
    this.checkEvents();
    this.recordLocationObservations();
    return { fadedIds };
  }

  private applyEffects(effects: Effect): void {
    if (effects.grantFacts) {
      for (const fId of effects.grantFacts) {
        const fact = FACTS_BY_ID[fId];
        if (!fact) continue;
        if (!this.state.meta.knownFacts[fId]) {
          if (this.state.meta.fadedFactIds.includes(fId)) this.recoveredFadedCount += 1;
          this.state = grantFactToState(this.state, fact);
        }
      }
    }
    if (effects.anchorFacts) {
      for (const fId of effects.anchorFacts) {
        const res = anchorFactInState(this.state, fId, FACTS_BY_ID, true);
        if (res.success) this.state = res.nextState;
      }
    }
    if (effects.deltaTrust) {
      const nextTrust = { ...this.state.meta.npcTrust };
      for (const [npcId, d] of Object.entries(effects.deltaTrust)) {
        nextTrust[npcId] = (nextTrust[npcId] ?? 0) + d;
      }
      this.state = {
        ...this.state,
        meta: { ...this.state.meta, npcTrust: nextTrust },
      };
    }
    if (effects.setFlags) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          flags: Array.from(new Set([...this.state.run.flags, ...effects.setFlags])),
        },
      };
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
    if (effects.advanceMinutes && effects.advanceMinutes > 0) {
      this.state = {
        ...this.state,
        run: {
          ...this.state.run,
          minutesOfDay: Math.min(1080, this.state.run.minutesOfDay + effects.advanceMinutes),
        },
      };
    }
    if (effects.triggerEnding) {
      this.state = {
        ...this.state,
        meta: {
          ...this.state.meta,
          activeEndingId: effects.triggerEnding,
          unlockedEndings: Array.from(
            new Set([...this.state.meta.unlockedEndings, effects.triggerEnding]),
          ),
        },
      };
      this.log.push(`*** ENDE ERREICHT: ${effects.triggerEnding} ***`);
    }
  }

  private checkEvents(): void {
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
      if (ev.effects) this.applyEffects(ev.effects);
    }
  }

  private recordLocationObservations(): void {
    const locId = this.state.run.currentLocationId;
    const obsTargets = new Set(this.state.run.observedTargetsToday);
    for (const npc of WORLD_BUNDLE.npcs) {
      const slot = resolveNpcScheduleSlot(npc, this.state);
      if (slot && slot.locationId === locId) {
        obsTargets.add(`${npc.id}@${locId}`);
        if (npc.id === 'brun' && locId === 'zahnradplatz' && slot.startMin === 580) {
          obsTargets.add('brun_delivery');
        }
      }
    }
    this.state = {
      ...this.state,
      run: { ...this.state.run, observedTargetsToday: Array.from(obsTargets) },
    };
  }
}

export function runStepForRecommendation(
  sim: HeadlessSimulator,
  rec: NextStepRecommendation,
  targetEndingId?: string,
): boolean {
  if (rec.actionLabel.startsWith('Gedankenpalast')) {
    return sim.deduceAllPossible() > 0;
  }

  if (sim.state.run.currentLocationId !== rec.locationId) {
    if (!sim.travelTo(rec.locationId)) {
      return false;
    }
  }

  if (!rec.canDoNow && rec.window) {
    const startMin = parseTimeToMinutes(rec.window[0]);
    if (startMin > sim.state.run.minutesOfDay && startMin <= 1080) {
      sim.waitUntil(startMin);
    }
  }

  let progressed = false;
  if (sim.inspectAllAvailableHere() > 0) progressed = true;
  if (rec.npcId) {
    const beforeFacts = Object.keys(sim.state.meta.knownFacts).length;
    const beforeFlags = sim.state.run.flags.length;
    const talked = sim.talkToNpc(rec.npcId, { targetEndingId });
    if (
      talked &&
      (Object.keys(sim.state.meta.knownFacts).length > beforeFacts ||
        sim.state.run.flags.length > beforeFlags)
    ) {
      progressed = true;
    } else if (sim.eavesdrop(rec.npcId)) {
      progressed = true;
    }
  }
  if (sim.deduceAllPossible() > 0) progressed = true;
  return progressed;
}
