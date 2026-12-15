import { evaluateCondition } from '../core/conditions';
import { gameStore } from '../core/store';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';
import { getNpcsAtLocation } from '../systems/scheduleEngine';

interface MapModalProps {
  state: GameState;
}

export function MapModal({ state }: MapModalProps) {
  return (
    <div
      class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-title"
    >
      <div class="max-h-[88dvh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-6 shadow-2xl">
        <div class="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 id="map-title" class="font-display text-2xl font-bold text-[#f4ede0]">
              Stadtplan von Meridian
            </h2>
            <p class="text-xs text-[#b5ad9c]">
              Bezirkswechsel dauert 15 Spielminuten · Ortswechsel im selben Bezirk 5 Minuten
            </p>
          </div>
          <button
            type="button"
            onClick={() => gameStore.setModal(null)}
            class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-3.5 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
          >
            Schließen
          </button>
        </div>

        <div class="mt-5 space-y-5">
          {WORLD_BUNDLE.districts.map((district) => {
            const districtUnlocked = evaluateCondition(district.unlockCondition, state);
            const locations = WORLD_BUNDLE.locations.filter((l) => l.districtId === district.id);

            return (
              <section
                key={district.id}
                class="rounded-xl border border-[var(--border-subtle)] bg-[#141823] p-4"
              >
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 class="font-display text-xl font-bold text-[#f4ede0]">{district.name}</h3>
                    <p class="text-xs text-[#a59d8d]">{district.subtitle}</p>
                  </div>
                  {!districtUnlocked && (
                    <span class="text-xs font-medium text-[#d96b43]">Zugang noch versperrt</span>
                  )}
                </div>
                <p class="mt-2 text-sm text-[#c6beae]">{district.description}</p>

                <div class="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {locations.map((loc) => {
                    const locUnlocked =
                      districtUnlocked && evaluateCondition(loc.unlockCondition, state);
                    const isHere = state.run.currentLocationId === loc.id;
                    const npcsHere = getNpcsAtLocation(WORLD_BUNDLE.npcs, loc.id, state);

                    return (
                      <button
                        key={loc.id}
                        type="button"
                        disabled={!locUnlocked || isHere}
                        onClick={() => gameStore.travelToLocation(loc.id)}
                        class={`flex min-h-[76px] flex-col justify-between rounded-lg border p-3.5 text-left transition-colors ${
                          isHere
                            ? 'border-[#d4a84f] bg-[#1e2536] text-[#f4ede0]'
                            : locUnlocked
                              ? 'border-[var(--border-subtle)] bg-[#171c28] text-[#e8e2d5] hover:border-[#d4a84f]'
                              : 'cursor-not-allowed border-[var(--border-subtle)] bg-[#10131a] text-[#706a5e]'
                        }`}
                      >
                        <div class="text-sm font-semibold">{loc.name}</div>
                        <div class="mt-2 flex items-center justify-between text-xs text-[#a59d8d]">
                          <span>
                            {isHere ? 'Aktueller Standort' : locUnlocked ? 'Reisen' : 'Gesperrt'}
                          </span>
                          {state.settings.showScheduleHints && locUnlocked && (
                            <span>{npcsHere.length} vor Ort</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
