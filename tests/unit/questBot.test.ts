import { describe, expect, it } from 'vitest';
import { runForgetfulBot, runHintBot, runOptimalBot } from '../../tools/quest-bot';

describe('Quest-Bots Headless End-to-End Simulation (Q-M5)', () => {
  it('OptimalBot reaches all 6 endings and completes all PT01..PT07 Perfect Day steps', () => {
    const report = runOptimalBot();
    expect(report.softLockDetected).toBe(false);
    expect(report.solvedPerfectDay).toEqual([
      'PT01',
      'PT02',
      'PT03',
      'PT04',
      'PT05',
      'PT06',
      'PT07',
    ]);
    expect(report.endingsReached).toEqual(
      expect.arrayContaining([
        'ende_neunzehn_uhr',
        'ende_letzter_schlag',
        'ende_ewiges_heute',
        'ende_ueberfahrt',
        'ende_heiliges_fallen',
        'ende_ausschlafen',
      ]),
    );
  });

  it('HintBot follows only getNextSteps and Tick hints to reach ende_neunzehn_uhr', () => {
    const report = runHintBot(8);
    expect(report.softLockDetected).toBe(false);
    expect(report.endingsReached).toContain('ende_neunzehn_uhr');
    expect(report.solvedQuests.length).toBeGreaterThanOrEqual(40);
  });

  it('ForgetfulBot drops unanchored memories on reset, recovers faded clues without soft-locks, and reaches an ending', () => {
    const report = runForgetfulBot(10);
    expect(report.softLockDetected).toBe(false);
    expect(report.recoveredFadedCount).toBeGreaterThan(0);
    expect(report.endingsReached.length).toBeGreaterThanOrEqual(1);
  });
});
