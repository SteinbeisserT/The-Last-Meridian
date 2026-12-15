import { gameStore, WORLD_INDEX } from '../core/store';
import { renderTemplateText } from '../core/template';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';

interface EndingModalProps {
  state: GameState;
}

export function EndingModal({ state }: EndingModalProps) {
  const endingId = state.meta.activeEndingId;
  const ending = endingId ? WORLD_INDEX.endingsById[endingId] : null;
  if (!ending) return null;

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-title"
    >
      <div class="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#10131b] p-8 shadow-2xl">
        <p class="text-xs tracking-[0.18em] text-[#d4a84f] uppercase">{ending.code}</p>
        <h2
          id="ending-title"
          class="font-display mt-2 text-3xl font-bold text-[#f4ede0] md:text-4xl"
        >
          {ending.title}
        </h2>
        <p class="mt-1 text-sm text-[#b5ad9c]">{ending.subtitle}</p>

        <div class="mt-6 space-y-4 text-base leading-relaxed text-[#ece6d8]">
          {ending.epilogueParagraphs.map((para, idx) => (
            <p key={idx}>{renderTemplateText(para, state.meta.player)}</p>
          ))}
        </div>

        <div class="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4 text-xs text-[#b5ad9c]">
          Entdeckte Enden: {state.meta.unlockedEndings.length} von {WORLD_BUNDLE.endings.length} ·
          Erreicht in Schleife {state.meta.loopCount}
        </div>

        <div class="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => gameStore.continueAfterEnding()}
            class="min-h-[44px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] hover:bg-[#e5ba62]"
          >
            Neue Schleife starten (Wissen behalten)
          </button>
        </div>
      </div>
    </div>
  );
}
