import { gameStore, WORLD_INDEX } from '../core/store';
import type { GameState } from '../core/types';

interface LoopResetModalProps {
  state: GameState;
}

export function LoopResetModal({ state }: LoopResetModalProps) {
  const report = state.meta.lastResetReport;
  if (!report) return null;

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-title"
    >
      <div class="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#10131b] p-7 shadow-2xl">
        <p class="text-xs tracking-[0.16em] text-[#d96b43] uppercase">
          Schleife {report.loopEnded} beendet · 18:00 Uhr
        </p>
        <h2 id="reset-title" class="font-display mt-2 text-3xl font-bold text-[#f4ede0]">
          Der zwölfte Schlag hallt nach
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-[#c6beae]">
          Das Weißmeer steigt empor, der zwölfte Schlag hallt aus – und mit einem scharfen Stich
          hinter den Augen schlägst du um 06:00 Uhr am 3. Nebelmond im Atelier „Zur Letzten Stunde“
          erneut die Augen auf. Tick sitzt wach auf dem Bettpfosten.
        </p>

        {report.fadedFacts.length > 0 && (
          <div class="mt-5 rounded-lg border border-[#d96b43]/40 bg-[#1a1316] p-4">
            <h3 class="text-sm font-semibold tracking-wider text-[#e38664] uppercase">
              Verblasste Erinnerungen ({report.fadedFacts.length})
            </h3>
            <ul class="mt-2 space-y-1.5 text-sm leading-relaxed text-[#e6d7d1]">
              {report.fadedFacts.map((fid) => (
                <li key={fid}>· {WORLD_INDEX.factsById[fid]?.title ?? fid}</li>
              ))}
            </ul>
          </div>
        )}

        <div class="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4">
          <h3 class="text-sm font-semibold tracking-wider text-[#d4a84f] uppercase">
            Bewahrte Erkenntnisse ({report.preservedFacts.length})
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-[#c6beae]">
            Verankerte Fakten und Schlussfolgerungen begleiten dich in Schleife{' '}
            {state.meta.loopCount}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => gameStore.setModal(null)}
          class="mt-6 min-h-[44px] w-full rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] hover:bg-[#e5ba62]"
        >
          In Schleife {state.meta.loopCount} erwachen (06:00 Uhr)
        </button>
      </div>
    </div>
  );
}
