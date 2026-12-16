import { gameStore, WORLD_INDEX, type ActiveTickHint } from '../core/store';
import type { GameState } from '../core/types';

interface TickHintWidgetProps {
  state: GameState;
  activeHint: ActiveTickHint | null;
}

export function TickHintWidget({ state, activeHint }: TickHintWidgetProps) {
  const modeLabel =
    state.meta.guidanceMode === 'explorer'
      ? 'Entdecker'
      : state.meta.guidanceMode === 'guided'
        ? 'Geführt'
        : 'Standard';

  return (
    <div
      style={{
        bottom: 'max(1rem, var(--safe-bottom))',
        left: '50%',
        transform: 'translateX(-50%)',
      }}
      class="pointer-events-none fixed z-20 flex max-w-md flex-col items-center gap-2 px-3"
    >
      {activeHint && (
        <aside
          role="status"
          aria-live="polite"
          class="pointer-events-auto w-full rounded-xl border border-[var(--border-brass)] bg-[#10141e]/95 p-3.5 shadow-2xl"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-[11px] font-semibold uppercase tracking-wider text-[#d4a84f]">
                {activeHint.subtitle} · Stufe {activeHint.level}/3
              </div>
              <div class="text-xs font-semibold text-[#f4ede0]">{activeHint.questTitle}</div>
            </div>
            <button
              type="button"
              onClick={() => gameStore.dismissTickHint()}
              aria-label="Hinweis schließen"
              class="min-h-[48px] min-w-[48px] -mt-1 -mr-1 rounded-lg text-sm font-bold text-[#b5ad9c] hover:text-[#f4ede0]"
            >
              ×
            </button>
          </div>

          <p class="mt-1.5 text-sm leading-snug text-[#ece4d4]">{activeHint.text}</p>

          <div class="mt-2.5 flex flex-wrap items-center gap-2">
            {activeHint.level < 3 && (
              <button
                type="button"
                onClick={() => gameStore.requestTickHint(activeHint.questId)}
                class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b202e] px-3 py-1.5 text-xs font-medium text-[#f2d388]"
              >
                Tiefer fragen ({activeHint.level + 1}/3)
              </button>
            )}
            {activeHint.targetLocationId && activeHint.level >= 2 && (
              <button
                type="button"
                onClick={() => {
                  const targetLoc = activeHint.targetLocationId!;
                  gameStore.dismissTickHint();
                  gameStore.requestAutoWalkToLocation(targetLoc, activeHint.questTitle);
                }}
                class="min-h-[48px] rounded-lg bg-[#d4a84f] px-3.5 py-1.5 text-xs font-semibold text-[#111319]"
              >
                Hingehen ({WORLD_INDEX.locationsById[activeHint.targetLocationId]?.name ?? activeHint.targetLocationId})
              </button>
            )}
          </div>
        </aside>
      )}

      <button
        type="button"
        onClick={() => gameStore.requestTickHint()}
        title={`Tick, was jetzt? (Taste H · Modus ${modeLabel})`}
        class="pointer-events-auto flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--border-brass)] bg-[#141925]/95 px-4 py-2 text-xs font-semibold text-[#f2d388] shadow-xl hover:bg-[#1e2436]"
      >
        <span aria-hidden="true" class="inline-block h-2.5 w-2.5 rounded-full bg-[#e6be6a]" />
        <span>Tick fragen [H]</span>
      </button>
    </div>
  );
}
