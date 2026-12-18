import { gameStore } from '../core/store';
import type { GameState } from '../core/types';

interface RecapModalProps {
  state: GameState;
}

export function RecapModal({ state }: RecapModalProps) {
  const cards = gameStore.getRecapCards();

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recap-title"
    >
      <div class="w-full max-w-3xl rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-6 shadow-2xl md:p-8">
        <p class="text-xs tracking-[0.18em] text-[#d4a84f] uppercase">
          Schleife {state.meta.loopCount} · Rückschau ohne Verrat
        </p>
        <h2 id="recap-title" class="font-display mt-1 text-2xl font-bold text-[#f4ede0] md:text-3xl">
          Was bisher geschah
        </h2>
        <p class="mt-2 text-sm text-[#c6beae]">
          Deine eigenen Aufzeichnungen fassen zusammen, was du bisher gesichert hast – alles Weitere
          liegt noch in den Gassen von Meridian vor dir.
        </p>

        <div class="mt-6 grid gap-4 md:grid-cols-3">
          {cards.map((card) => (
            <article
              key={card.title}
              class="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[#151922] p-4"
            >
              <div>
                <span class="text-[11px] font-semibold tracking-wider text-[#d4a84f] uppercase">
                  {card.category}
                </span>
                <h3 class="font-display mt-1.5 text-lg font-bold text-[#f4ede0]">{card.title}</h3>
                <p class="mt-2 text-sm leading-relaxed text-[#cfc7b6]">{card.detail}</p>
              </div>
            </article>
          ))}
        </div>

        <div class="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => gameStore.dismissRecapModal()}
            class="min-h-[48px] rounded-lg bg-[#d4a84f] px-6 py-2.5 text-sm font-semibold text-[#111319] hover:bg-[#e3b962]"
          >
            Weiter in Meridian
          </button>
        </div>
      </div>
    </div>
  );
}
