import { HeadlessSimulator, type BotReport } from './simulator';

function solveAllQuestsUpToHeart(sim: HeadlessSimulator): void {
  // Loop 1: Gather Act 1 (Zahnradgassen), unlock Glasviertel, gather Act 2 at 14:00,
  // unlock Tiefenkais, gather Act 3, unlock Observatorium, gather Act 4, unlock Uhrwerk!
  sim.inspectAllAvailableHere(); // werkstatt
  sim.travelTo('giesserei');
  sim.inspectAllAvailableHere(); // insp_gussform_12 + insp_blasbalg_z03 (flag_brun_gewarnt, F020)
  sim.talkToNpc('brun', { preferredChoiceIds: ['b_ask_zinn', 'b_warn_funken', 'b_ask_lieferung'] });
  sim.travelTo('zahnradplatz');
  sim.inspectAllAvailableHere(); // insp_anschlagbrett (F015)
  sim.talkToNpc('pip', { preferredChoiceIds: ['p_ask_schatten'] });
  sim.talkToNpc('mathilde', { preferredChoiceIds: ['m_ask_ausweg', 'm_ask_ruhe'] });
  sim.talkToNpc('fenn', { preferredChoiceIds: ['f_ask_traum', 'f_aw_probe'] });
  sim.deduceAllPossible(); // S01 -> F094!
  sim.talkToNpc('grau', { preferredChoiceIds: ['g_show_s01', 'g_ask_befehl'] }); // F016 unlocks Glasviertel!

  // Wait for 11:15 if needed so ev_brun_gerettet_automatisch grants F014 + flag_brun_gerettet + brun trust+2
  sim.waitUntil(680);
  sim.talkToNpc('brun', { preferredChoiceIds: ['b_r_buch'] }); // more brun trust

  // Wait for 14:20 for Glasviertel prismen + maskenball + isolator + cato + casimir + roth
  sim.waitUntil(865);
  sim.travelTo('glashalle');
  sim.inspectAllAvailableHere(); // insp_barken_manifest, insp_prismen_licht -> F025, F026, F034, F061
  sim.travelTo('salon_vermilion');
  sim.talkToNpc('isolde', { preferredChoiceIds: ['i_ask_maske', 'i_ask_pell'] }); // F028, F029
  sim.talkToNpc('casimir', { preferredChoiceIds: ['ca_ask_schuldschein'] }); // F027
  sim.talkToNpc('cato', { preferredChoiceIds: ['c_ask_melodie', 'c_ask_ton', 'c_ask_trauer'] }); // F031, F040, F042
  sim.talkToNpc('seraphine', { preferredChoiceIds: ['s_ask_etat', 's_confront_prisma', 's_br_schonen'] });
  sim.inspectAllAvailableHere(); // insp_portraet_aurel, insp_maskenball_gefluester -> F030, F039, F060, F062
  sim.deduceAllPossible(); // S02 -> F095 unlocks Tiefenkais!

  // Tiefenkais
  sim.travelTo('nebeldock');
  sim.inspectAllAvailableHere(); // insp_sprengladung, insp_kielkammer_7 -> F046, F050, F055, F056
  sim.talkToNpc('mags', { preferredChoiceIds: ['mg_ask_erz', 'mg_ask_liste'] }); // mags trust + F046
  sim.talkToNpc('barnabas', { preferredChoiceIds: ['ba_ask_nebel', 'ba_ask_zeichen'] }); // F047
  sim.travelTo('untergrund_taverne');
  sim.inspectAllAvailableHere(); // insp_krankenakte -> F048, F049
  sim.talkToNpc('yara', { preferredChoiceIds: ['y_ask_sekunden'] }); // F048
  sim.talkToNpc('pell', { preferredChoiceIds: ['pl_show_casimir', 'pl_ep_verzeihen'] }); // F081, F091
  sim.deduceAllPossible(); // S03 -> F096 unlocks Observatorium!

  // Observatorium
  sim.travelTo('kuppel');
  sim.inspectAllAvailableHere(); // insp_resonanz_tafel -> F065, F067
  sim.talkToNpc('edda', { preferredChoiceIds: ['e_ask_resonanz'] });
  sim.travelTo('archivturm');
  sim.inspectAllAvailableHere(); // insp_aschmeer_depesche -> F066, F068, F078
  sim.talkToNpc('fenwick', { preferredChoiceIds: ['fw_support'] }); // F072, F090
  sim.talkToNpc('marta', { preferredChoiceIds: ['ma_ask_visionen'] }); // F077, F078 (marta trust +2)
  sim.eavesdrop('marta'); // marta trust / facts
  sim.deduceAllPossible(); // S04 (F097), S05 (F098)

  // Unlock Uhrwerk via Roth or Pip
  sim.travelTo('glashalle');
  sim.talkToNpc('roth', { preferredChoiceIds: ['r_force_siegel'] }); // F032, F041 -> unlocks Uhrwerk!
}

function executePerfectDayLoopAndTrueEnding(sim: HeadlessSimulator): void {
  // Fresh Perfect Day Loop (06:00 -> 18:00 hitting PT01..PT07 cleanly)
  sim.resetLoop();
  sim.waitUntil(380); // 06:20 triggers ev_morgen_vesper

  // PT01 & PT03 before 11:15
  sim.travelTo('giesserei');
  sim.inspect('insp_blasbalg_z03'); // flag_brun_gewarnt, F020 -> PT03!
  sim.talkToNpc('brun', { preferredChoiceIds: ['b_ask_lieferung', 'b_ask_zinn'] }); // F004 -> PT01!
  sim.waitUntil(680); // 11:20 -> ev_brun_gerettet_automatisch -> flag_brun_gerettet

  // Ensure PT02 & F032 unlocked
  sim.waitUntil(865); // 14:25
  sim.travelTo('glashalle');
  sim.inspectAllAvailableHere(); // F025, F026, F034, F061
  sim.talkToNpc('roth', { preferredChoiceIds: ['r_force_siegel'] }); // F032
  sim.travelTo('salon_vermilion');
  sim.talkToNpc('casimir', { preferredChoiceIds: ['ca_ask_schuldschein'] }); // F027 -> PT02!
  sim.talkToNpc('cato', { preferredChoiceIds: ['c_ask_melodie', 'c_ask_ton'] }); // F042

  // PT04 at Nebeldock
  sim.travelTo('nebeldock');
  sim.talkToNpc('mags', { preferredChoiceIds: ['mg_ask_erz'] }); // F046 + trust 2+ -> PT04!

  // PT05 & PT06 & PT07 (15:00+ Uhrwerk + Kuppel + Zeitratssaal)
  sim.waitUntil(910); // 15:10
  sim.travelTo('vorhalle_uhrwerk');
  sim.inspectAllAvailableHere(); // F069, F070, F071, F082
  // Raise Lenore trust cleanly to >= 5 and give gentle truth (flag_lenore_bitte -> PT05!)
  sim.talkToNpc('lenore', { preferredChoiceIds: ['le_ask_skizze'] }); // +2 trust, F069
  sim.deduceAllPossible(); // S09 -> F051
  sim.talkToNpc('lenore', { preferredChoiceIds: ['le_ask_tagnull', 'le_ask_traeume'] }); // +1 trust
  sim.talkToNpc('lenore', { preferredChoiceIds: ['le_wahrheit_sanft'] }); // +2 trust, flag_lenore_bitte -> PT05!

  // Complete Edda damper (PT06) in Kuppel
  sim.travelTo('kuppel');
  sim.talkToNpc('edda', { preferredChoiceIds: ['e_ask_resonanz'] });
  sim.talkToNpc('edda', { preferredChoiceIds: ['e_solve_daempfer'] }); // flag_daempfer_bereit, F085 -> PT06!

  // Ensure F042 & PT07 in Zeitratssaal (16:00..17:58)
  sim.waitUntil(965); // 16:05
  sim.travelTo('vorhalle_uhrwerk');
  sim.talkToNpc('cato', { preferredChoiceIds: ['c_gegenton_geben'] }); // flag_gegenton_bereit -> PT07!

  // Herz der Chronarch: F053, F079, F084, S08 (F054) & Vesper True Ending
  sim.travelTo('herz_chronarch');
  sim.inspectAllAvailableHere();
  sim.talkToNpc('fruehere', { preferredChoiceIds: ['fr_tagebuch', 'fr_warum_chronarch'] });
  sim.deduceAllPossible();
  sim.talkToNpc('vesper', { targetEndingId: 'ende_neunzehn_uhr' });
}

export function runOptimalBot(): BotReport {
  const sim = new HeadlessSimulator('Aurelia');
  const reachedEndings = new Set<string>();
  const perfectDaySolved = new Set<string>();

  // 1. Gather main story + trust + Perfect Day + True Ending
  solveAllQuestsUpToHeart(sim);
  executePerfectDayLoopAndTrueEnding(sim);

  if (sim.state.meta.activeEndingId) {
    reachedEndings.add(sim.state.meta.activeEndingId);
  }
  const derivedAfterTrue = sim.getDerivedQuests();
  for (const q of derivedAfterTrue) {
    if (q.quest.id.startsWith('PT') && q.status === 'solved') {
      perfectDaySolved.add(q.quest.id);
    }
  }
  const allSolvedQuests = derivedAfterTrue
    .filter((d) => d.status === 'solved')
    .map((d) => d.quest.id);

  // 2. Prove all other 5 endings are reachable cleanly via branching runs:
  // Ending II: ende_letzter_schlag
  {
    const branch = new HeadlessSimulator('Aurelia');
    solveAllQuestsUpToHeart(branch);
    branch.waitUntil(920);
    branch.travelTo('herz_chronarch');
    branch.inspectAllAvailableHere();
    branch.deduceAllPossible();
    branch.talkToNpc('vesper', { preferredChoiceIds: ['v_end_letzter_schlag'] });
    if (branch.state.meta.activeEndingId) reachedEndings.add(branch.state.meta.activeEndingId);
  }

  // Ending III: ende_ewiges_heute
  {
    const branch = new HeadlessSimulator('Aurelia');
    solveAllQuestsUpToHeart(branch);
    // Get F057 + F058 -> S07 (F052)
    branch.travelTo('zahnradplatz');
    branch.talkToNpc('fenn', { preferredChoiceIds: ['f_ask_puls'] });
    branch.travelTo('werkstatt');
    branch.inspect('insp_atelier_tresor');
    branch.deduceAllPossible(); // S07 -> F052
    branch.waitUntil(920);
    branch.travelTo('herz_chronarch');
    branch.inspectAllAvailableHere(); // F079
    branch.talkToNpc('vesper', { preferredChoiceIds: ['v_end_ewiges_heute'] });
    if (branch.state.meta.activeEndingId) reachedEndings.add(branch.state.meta.activeEndingId);
  }

  // Ending IV: ende_ueberfahrt
  {
    const branch = new HeadlessSimulator('Aurelia');
    solveAllQuestsUpToHeart(branch);
    branch.waitUntil(1055); // 17:35 -> Mags ueberfahrt fenster (1050..1080)
    branch.travelTo('nebeldock');
    branch.talkToNpc('mags', { preferredChoiceIds: ['mg_sail_now'] });
    if (branch.state.meta.activeEndingId) reachedEndings.add(branch.state.meta.activeEndingId);
  }

  // Ending V: ende_heiliges_fallen
  {
    const branch = new HeadlessSimulator('Aurelia');
    solveAllQuestsUpToHeart(branch);
    branch.waitUntil(920);
    branch.travelTo('herz_chronarch');
    branch.inspectAllAvailableHere(); // F053, F084
    branch.travelTo('archivturm');
    branch.talkToNpc('marta', { preferredChoiceIds: ['ma_ask_visionen', 'ma_ahnung_call'] }); // trust >= 3
    branch.talkToNpc('marta', { preferredChoiceIds: ['ma_heiliges_fallen'] });
    if (branch.state.meta.activeEndingId) reachedEndings.add(branch.state.meta.activeEndingId);
  }

  // Ending VI: ende_ausschlafen
  {
    const branch = new HeadlessSimulator('Aurelia');
    branch.sleepInToday();
    branch.resetLoop();
    branch.sleepInToday();
    branch.resetLoop();
    branch.sleepInToday();
    if (branch.state.meta.activeEndingId) reachedEndings.add(branch.state.meta.activeEndingId);
  }

  return {
    botName: 'OptimalBot',
    loopsPlayed: sim.state.meta.loopCount,
    totalSteps: sim.steps,
    endingsReached: Array.from(reachedEndings),
    solvedQuests: allSolvedQuests,
    solvedPerfectDay: Array.from(perfectDaySolved).sort(),
    recoveredFadedCount: sim.recoveredFadedCount,
    softLockDetected: reachedEndings.size < 6 || perfectDaySolved.size < 7,
    timelineLog: sim.log,
  };
}
