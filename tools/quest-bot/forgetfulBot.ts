import { HeadlessSimulator, runStepForRecommendation, type BotReport } from './simulator';

/**
 * ForgetfulBot simulates a player forgetting 35% of unanchored clues after Loop 1
 * and 15% after each subsequent loop, recovering faded facts via Journal/Planner recovery hints
 * and still reaching a valid ending without soft-locks.
 */
export function runForgetfulBot(maxLoops = 10): BotReport {
  const sim = new HeadlessSimulator('Marren');
  const endingsReached = new Set<string>();
  let softLockDetected = false;

  for (let loop = 0; loop < maxLoops; loop += 1) {
    let safety = 0;

    while (!sim.state.meta.activeEndingId && sim.state.run.minutesOfDay < 1075 && safety < 90) {
      safety += 1;
      const recs = sim.getRecommendations(8);
      if (recs.length === 0) {
        // Fairness invariant broken -> soft-lock!
        softLockDetected = true;
        break;
      }

      // Prioritize recovering any faded clues first, just like a forgetful player guided by Tab "Spuren"
      const fadedFirst = [
        ...recs.filter((r) => r.actionLabel.startsWith('Verblasste Spur')),
        ...recs.filter((r) => !r.actionLabel.startsWith('Verblasste Spur')),
      ];

      let progressed = false;
      for (const rec of fadedFirst) {
        const beforeKnown = Object.keys(sim.state.meta.knownFacts).length;
        const beforeFaded = sim.state.meta.fadedFactIds.length;
        const beforeFlags = sim.state.run.flags.length;
        if (runStepForRecommendation(sim, rec, 'ende_neunzehn_uhr')) {
          progressed = true;
          break;
        }
        if (
          Object.keys(sim.state.meta.knownFacts).length > beforeKnown ||
          sim.state.meta.fadedFactIds.length < beforeFaded ||
          sim.state.run.flags.length > beforeFlags
        ) {
          progressed = true;
          break;
        }
      }

      if (!progressed) {
        const checkpoints = [680, 865, 910, 965, 1055, 1075];
        const nextCp = checkpoints.find((m) => m > sim.state.run.minutesOfDay);
        if (nextCp) {
          sim.waitUntil(nextCp);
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
            sim.talkToNpc('vesper', { targetEndingId: 'ende_letzter_schlag' });
          } else if (sim.isLocationAccessible('nebeldock') && sim.state.run.minutesOfDay >= 1050) {
            sim.travelTo('nebeldock');
            sim.talkToNpc('mags', { targetEndingId: 'ende_ueberfahrt' });
          }
        } else {
          break;
        }
      }
    }

    if (sim.state.meta.activeEndingId) {
      endingsReached.add(sim.state.meta.activeEndingId);
      break;
    }

    if (loop < maxLoops - 1) {
      const dropRate = loop === 0 ? 0.35 : 0.15;
      sim.resetLoop({ forgetRate: dropRate, seed: 214 + loop });
    }
  }

  const finalDerived = sim.getDerivedQuests();
  return {
    botName: 'ForgetfulBot',
    loopsPlayed: sim.state.meta.loopCount,
    totalSteps: sim.steps,
    endingsReached: Array.from(endingsReached),
    solvedQuests: finalDerived.filter((d) => d.status === 'solved').map((d) => d.quest.id),
    solvedPerfectDay: finalDerived
      .filter((d) => d.quest.id.startsWith('PT') && d.status === 'solved')
      .map((d) => d.quest.id),
    recoveredFadedCount: sim.recoveredFadedCount,
    softLockDetected: softLockDetected || endingsReached.size === 0,
    timelineLog: sim.log,
  };
}
