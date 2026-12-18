import { describe, expect, it } from 'vitest';
import {
  advanceCutsceneWaitpoint,
  consumeStepAudioCue,
  createCutscenePlayback,
  skipCutscenePlayback,
  stepCutscenePlayback,
} from '../../src/core/cutscene';
import { gameStore } from '../../src/core/store';
import { ALL_CUTSCENE_LIST, CUTSCENE_SCRIPTS } from '../../src/data/cutscenes';
import spoilerGuardRaw from '../../src/data/spoiler_guard.json';

describe('Cutscene Engine, Playable Prologue & Recap (Q-M2)', () => {
  it('validates all cutscene scripts, short mode compression, waitpoints, and skipping', () => {
    expect(ALL_CUTSCENE_LIST.length).toBeGreaterThanOrEqual(4);

    // Full P1 is 70s, short mode finishes within <= 15s
    let pb = createCutscenePlayback(CUTSCENE_SCRIPTS.prologue_p1, true);
    const { cue } = consumeStepAudioCue(pb);
    expect(cue).toBe('tick_pulse');

    for (let i = 0; i < 30 && !pb.finished; i += 1) {
      pb = stepCutscenePlayback(pb, CUTSCENE_SCRIPTS.prologue_p1, 0.6);
    }
    expect(pb.finished).toBe(true);

    // P1 smoothstep camera interpolation between cameraPos -> cameraEndPos and FOV
    const p1Start = createCutscenePlayback(CUTSCENE_SCRIPTS.prologue_p1, false);
    expect(p1Start.cameraState.cutOnEnter).toBe(true);
    expect(p1Start.cameraState.fov).toBeCloseTo(50, 1);
    const p1Mid = stepCutscenePlayback(p1Start, CUTSCENE_SCRIPTS.prologue_p1, 4.5);
    expect(p1Mid.cameraState.cameraPos[1]).toBeGreaterThan(-90);
    expect(p1Mid.cameraState.cameraPos[1]).toBeLessThan(-28);
    expect(p1Mid.cameraState.fov).toBeCloseTo(48, 0);

    // P2 halts at waitpoint p2_untersuchung until advanced
    let p2 = createCutscenePlayback(CUTSCENE_SCRIPTS.prologue_p2, false);
    p2 = stepCutscenePlayback(p2, CUTSCENE_SCRIPTS.prologue_p2, 20);
    expect(p2.waitingForInput).toBe(true);
    expect(p2.currentStep.id).toBe('p2_untersuchung');

    p2 = advanceCutsceneWaitpoint(p2, CUTSCENE_SCRIPTS.prologue_p2);
    expect(p2.currentStep.id).toBe('p2_entgegnung');

    const skipped = skipCutscenePlayback(p2, CUTSCENE_SCRIPTS.prologue_p2);
    expect(skipped.finished).toBe(true);
  });

  it('progresses cleanly through P0 -> P4, grants F001/F002/S00, and leaves prologue spoiler-free', () => {
    gameStore.startNewGame({ name: 'Marren', gender: 'female' });
    expect(gameStore.getState().meta.prologue.currentBeat).toBe('P0');
    expect(gameStore.getState().meta.prologue.completed).toBe(false);
    expect(gameStore.getState().meta.knownFacts['F001']).toBeUndefined();

    // P0 -> P1 -> P2 -> P3 checkpoint -> P4
    gameStore.advancePrologueBeat('P1');
    gameStore.skipPrologueCutscene('prologue_p1', 'P2');
    gameStore.recordP2Examine('p2_glied');
    gameStore.recordP2Examine('p2_halterung');
    gameStore.recordP2Examine('p2_messuhr');
    gameStore.chooseP2Option('truth');
    gameStore.advancePrologueBeat('P3');
    expect(gameStore.getState().meta.prologue.currentBeat).toBe('P3');
    expect(gameStore.getState().meta.conscienceChoices['prolog_p2']).toBe('truth');

    gameStore.advancePrologueBeat('P4');
    expect(gameStore.getState().meta.prologue.currentBeat).toBe('P4');

    // P4 Actions: wind Tick (F001), read note (F002), combine S00 -> F156, step onto zahnradplatz
    gameStore.windTickPrologue();
    gameStore.readPrologueNote();
    expect(gameStore.getState().meta.knownFacts['F001']).toBeDefined();
    expect(gameStore.getState().meta.knownFacts['F002']).toBeDefined();

    const ded = gameStore.combineMindPalaceFacts('F001', 'F002');
    expect(ded.matched).toBe(true);
    expect(gameStore.getState().meta.knownFacts['F156']).toBeDefined();

    gameStore.completePrologueAtDoor('standard');
    expect(gameStore.getState().meta.prologue.completed).toBe(true);
    expect(gameStore.getState().run.currentLocationId).toBe('zahnradplatz');
    expect(gameStore.getState().run.flags).toContain('flag_prolog_tuer_geoeffnet');

    // Spoiler-free 3-card Recap check
    const recap = gameStore.getRecapCards();
    expect(recap).toHaveLength(3);
    const recapBlob = recap.map((c) => `${c.category} ${c.title} ${c.detail}`).join(' ').toLowerCase();
    for (const term of spoilerGuardRaw.forbiddenInPrologueTerms) {
      expect(recapBlob).not.toContain(term.toLowerCase());
    }
  });
});
