export { runForgetfulBot } from './forgetfulBot';
export { runHintBot } from './hintBot';
export { runOptimalBot } from './optimalBot';
export { HeadlessSimulator, type BotReport } from './simulator';

import { runForgetfulBot } from './forgetfulBot';
import { runHintBot } from './hintBot';
import { runOptimalBot } from './optimalBot';

// Direct CLI execution when run via `npx tsx tools/quest-bot/index.ts`
const nodeProcess = (
  globalThis as { process?: { argv?: string[]; exit?: (code: number) => void } }
).process;

const isDirectCli =
  Boolean(nodeProcess) &&
  Array.isArray(nodeProcess?.argv) &&
  nodeProcess.argv.some((arg: string) => arg.endsWith('quest-bot/index.ts'));

if (isDirectCli) {
  const reports = [runOptimalBot(), runHintBot(), runForgetfulBot()];
  for (const r of reports) {
    console.log(
      `[${r.botName}] Loops=${r.loopsPlayed} Steps=${r.totalSteps} Endings=${r.endingsReached.join(',')} Solved=${r.solvedQuests.length} PT=${r.solvedPerfectDay.length}/7 FadedRecovered=${r.recoveredFadedCount} SoftLock=${r.softLockDetected}`,
    );
  }
  if (reports.some((r) => r.softLockDetected)) {
    nodeProcess?.exit?.(1);
  }
}
