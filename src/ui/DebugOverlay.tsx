import { useState } from 'preact/hooks';
import { gameStore } from '../core/store';

export function DebugOverlay() {
  const [open, setOpen] = useState(false);

  const isAllowed =
    import.meta.env.DEV ||
    (typeof window !== 'undefined' && window.location.search.includes('debug=1'));

  if (!isAllowed) return null;

  return (
    <div class="fixed top-20 right-[11.5rem] z-40 sm:right-[12.5rem]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        class="rounded border border-[var(--border-subtle)] bg-[#151922]/90 px-2.5 py-1 text-[11px] font-mono-tabular text-[#b5ad9c] hover:text-[#f4ede0]"
      >
        {open ? 'Debug ×' : 'Debug'}
      </button>

      {open && (
        <div class="mt-2 w-64 space-y-2 rounded-lg border border-[var(--border-brass)] bg-[#0f1219]/95 p-3 text-xs shadow-xl">
          <div class="font-semibold text-[#d4a84f]">Entwickler-Werkzeuge</div>
          <button
            type="button"
            onClick={() => gameStore.skipTimeMinutes(60)}
            class="w-full rounded border border-[var(--border-subtle)] bg-[#171c27] px-2.5 py-1.5 text-left text-[#e8e2d5]"
          >
            +1 Stunde vorspulen
          </button>
          <button
            type="button"
            onClick={() => gameStore.debugSetMinutes(965)}
            class="w-full rounded border border-[var(--border-subtle)] bg-[#171c27] px-2.5 py-1.5 text-left text-[#e8e2d5]"
          >
            Springe zu 16:05 (Finale)
          </button>
          <button
            type="button"
            onClick={() => gameStore.triggerEighteenHundredCatastrophe()}
            class="w-full rounded border border-[var(--border-subtle)] bg-[#171c27] px-2.5 py-1.5 text-left text-[#e8e2d5]"
          >
            18:00-Reset auslösen
          </button>
          <button
            type="button"
            onClick={() => gameStore.debugGrantAllFacts()}
            class="w-full rounded border border-[var(--border-subtle)] bg-[#171c27] px-2.5 py-1.5 text-left text-[#e8e2d5]"
          >
            Alle Fakten freischalten
          </button>
          <button
            type="button"
            onClick={() => gameStore.debugBoostAllTrust(4)}
            class="w-full rounded border border-[var(--border-subtle)] bg-[#171c27] px-2.5 py-1.5 text-left text-[#e8e2d5]"
          >
            Vertrauen aller NPCs +4
          </button>
          <button
            type="button"
            onClick={() => {
              gameStore.debugSetFlag('flag_daempfer_bereit');
              gameStore.debugSetFlag('flag_gegenton_bereit');
            }}
            class="w-full rounded border border-[var(--border-subtle)] bg-[#171c27] px-2.5 py-1.5 text-left text-[#e8e2d5]"
          >
            Flags: Dämpfer & Gegenton bereit
          </button>
        </div>
      )}
    </div>
  );
}
