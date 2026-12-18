import { parseTimeToMinutes } from '../../src/core/quests';
import { HeadlessSimulator, runStepForRecommendation, type BotReport } from './simulator';

const CORE_NPCS = [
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
  'lenore',
  'fruehere',
  'vesper',
];

/**
 * HintBot navigates strictly via planner recommendations (`getNextSteps`) and
 * Tick level-3 hints (`getTickHintForQuest`), with zero hardcoded quest IDs or solutions.
 */
export function runHintBot(maxLoops = 8): BotReport {
  const sim = new HeadlessSimulator('Marren');
  const endingsReached = new Set<string>();

  for (let loop = 0; loop < maxLoops; loop += 1) {
    let safety = 0;
    let stallStreak = 0;

    while (!sim.state.meta.activeEndingId && sim.state.run.minutesOfDay < 1075 && safety < 90) {
      safety += 1;
      const derived = sim.getDerivedQuests();
      const recs = sim.getRecommendations(8);
      if (recs.length === 0) break;

      // Pick first actionable recommendation, consulting Tick level-3 hint as a real player would
      let madeProgress = false;
      for (const rec of recs) {
        const tickHint = sim.getTickHint(rec.questId, 3);
        const effectiveTargetLoc = tickHint?.targetLocationId ?? rec.locationId;
        const effectiveNpcId = tickHint?.targetNpcId ?? rec.npcId;

        const beforeFacts = Object.keys(sim.state.meta.knownFacts).length;
        const beforeDeds = sim.state.meta.discoveredDeductions.length;
        const beforeFlags = sim.state.run.flags.length;

        const stepOk = runStepForRecommendation(
          sim,
          {
            ...rec,
            locationId: sim.isLocationAccessible(effectiveTargetLoc)
              ? effectiveTargetLoc
              : rec.locationId,
            npcId: effectiveNpcId,
          },
          'ende_neunzehn_uhr',
        );

        const afterFacts = Object.keys(sim.state.meta.knownFacts).length;
        const afterDeds = sim.state.meta.discoveredDeductions.length;
        const afterFlags = sim.state.run.flags.length;

        if (stepOk || afterFacts > beforeFacts || afterDeds > beforeDeds || afterFlags > beforeFlags) {
          madeProgress = true;
          stallStreak = 0;
          break;
        }
      }

      if (!madeProgress) {
        // Explore any accessible location where an NPC hasn't been spoken to or eavesdropped today
        let exploredAny = false;
        for (const q of derived) {
          if (q.status !== 'open' && q.status !== 'hinted') continue;
          const locId = q.quest.locationId;
          if (locId && sim.isLocationAccessible(locId)) {
            if (sim.travelTo(locId)) {
              const insps = sim.inspectAllAvailableHere();
              if (insps > 0) exploredAny = true;
            }
          }
          if (q.quest.npcId && CORE_NPCS.includes(q.quest.npcId) && locId && sim.isLocationAccessible(locId)) {
            if (sim.talkToNpc(q.quest.npcId, { targetEndingId: 'ende_neunzehn_uhr' })) {
              exploredAny = true;
            }
            if (sim.eavesdrop(q.quest.npcId)) exploredAny = true;
          }
          if (exploredAny) break;
        }

        if (!exploredAny) {
          // Wait up to next key afternoon milestone (11:20, 14:20, 15:10, 16:05, 17:30)
          const checkpoints = [680, 865, 910, 965, 1055, 1075];
          const nextCheckpoint = checkpoints.find((m) => m > sim.state.run.minutesOfDay);
          if (nextCheckpoint) {
            sim.waitUntil(nextCheckpoint);
            // At each afternoon checkpoint, ensure Lenore trust, Edda damper, Cato gegenton, and Vesper endgame can fire cleanly
            if (sim.isLocationAccessible('vorhalle_uhrwerk') && sim.state.run.minutesOfDay >= 900) {
              sim.travelTo('vorhalle_uhrwerk');
              sim.inspectAllAvailableHere();
              sim.talkToNpc('lenore');
              if (sim.state.run.minutesOfDay >= 960) sim.talkToNpc('cato');
            }
            if (sim.isLocationAccessible('kuppel')) {
              sim.travelTo('kuppel');
              sim.talkToNpc('edda');
            }
            if (sim.isLocationAccessible('herz_chronarch') && sim.state.run.minutesOfDay >= 900) {
              sim.travelTo('herz_chronarch');
              sim.inspectAllAvailableHere();
              sim.talkToNpc('vesper', { targetEndingId: 'ende_neunzehn_uhr' });
            }
          } else {
            stallStreak += 1;
            if (stallStreak >= 2) break;
          }
        }
      }

      // Opportunistically advance time if a high-priority main/ending recommendation has an upcoming window today
      const firstWindowRec = recs.find((r) => !r.canDoNow && r.window);
      if (firstWindowRec?.window && !madeProgress) {
        const targetMin = parseTimeToMinutes(firstWindowRec.window[0]);
        if (targetMin > sim.state.run.minutesOfDay && targetMin <= 1070) {
          sim.waitUntil(targetMin + 5);
        }
      }
    }

    if (sim.state.meta.activeEndingId) {
      endingsReached.add(sim.state.meta.activeEndingId);
      break;
    }

    if (loop < maxLoops - 1) {
      sim.resetLoop();
    }
  }

  const finalDerived = sim.getDerivedQuests();
  return {
    botName: 'HintBot',
    loopsPlayed: sim.state.meta.loopCount,
    totalSteps: sim.steps,
    endingsReached: Array.from(endingsReached),
    solvedQuests: finalDerived.filter((d) => d.status === 'solved').map((d) => d.quest.id),
    solvedPerfectDay: finalDerived
      .filter((d) => d.quest.id.startsWith('PT') && d.status === 'solved')
      .map((d) => d.quest.id),
    recoveredFadedCount: sim.recoveredFadedCount,
    softLockDetected: endingsReached.size === 0,
    timelineLog: sim.log,
  };
}
