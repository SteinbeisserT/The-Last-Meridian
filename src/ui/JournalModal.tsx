import { useState } from 'preact/hooks';
import { gameStore, WORLD_INDEX } from '../core/store';
import { formatGameTime } from '../core/time';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';
import { resolveNpcScheduleSlot } from '../systems/scheduleEngine';

interface JournalModalProps {
  state: GameState;
}

export function JournalModal({ state }: JournalModalProps) {
  const [tab, setTab] = useState<'chronik' | 'personen' | 'fahrplan' | 'fakten'>('chronik');

  return (
    <div
      class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-title"
    >
      <div class="flex max-h-[88dvh] w-full max-w-4xl flex-col rounded-xl border border-[var(--border-brass)] bg-[#0f1219] shadow-2xl">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
          <h2 id="journal-title" class="font-display text-2xl font-bold text-[#f4ede0]">
            Detektiv-Journal
          </h2>

          <div class="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'chronik', label: 'Tageschronik' },
                { id: 'personen', label: 'Personen & Zeitpläne' },
                { id: 'fahrplan', label: 'Fahrplan-Tafel' },
                { id: 'fakten', label: 'Erinnerungen' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                class={`min-h-[44px] sm:min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#d4a84f] text-[#111319]'
                    : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => gameStore.setModal(null)}
              class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-1.5 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
            >
              Schließen
            </button>
          </div>
        </div>

        <div class="flex-1 overflow-y-auto p-6">
          {tab === 'chronik' && (
            <div class="space-y-3">
              {state.run.dailyLog
                .slice()
                .reverse()
                .map((entry, idx) => (
                  <div
                    key={`${entry.time}-${idx}`}
                    class="flex items-baseline gap-4 border-b border-[var(--border-subtle)] pb-2.5 text-sm"
                  >
                    <span class="font-mono-tabular shrink-0 text-xs text-[#d4a84f]">
                      {formatGameTime(entry.time)}
                    </span>
                    <span class="text-[#e8e2d5]">{entry.text}</span>
                  </div>
                ))}
            </div>
          )}

          {tab === 'personen' && (
            <div class="grid gap-4 md:grid-cols-2">
              {WORLD_BUNDLE.npcs.map((npc) => {
                const trust = state.meta.npcTrust[npc.id] ?? 0;
                const observed = state.meta.observedSchedules[npc.id] ?? [];
                const districtName = WORLD_INDEX.districtsById[npc.districtId]?.name ?? '';
                return (
                  <article
                    key={npc.id}
                    class="rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4"
                  >
                    <div class="flex items-baseline justify-between gap-2">
                      <h3 class="font-semibold text-[#f4ede0]">{npc.name}</h3>
                      <span class="font-mono-tabular text-xs text-[#d4a84f]">
                        Vertrauen: {trust}
                      </span>
                    </div>
                    <div class="text-xs text-[#a59d8d]">
                      {npc.role} · {districtName}
                    </div>
                    <p class="mt-2 text-xs leading-relaxed text-[#c6beae]">{npc.description}</p>
                    <div class="mt-3 border-t border-[var(--border-subtle)] pt-2">
                      <div class="text-[11px] font-semibold text-[#b5ad9c]">
                        Beobachteter Tagesablauf:
                      </div>
                      {observed.length === 0 ? (
                        <div class="mt-1 text-xs text-[#7c7568]">Noch nicht angetroffen.</div>
                      ) : (
                        <ul class="mt-1 space-y-1 text-xs text-[#d4cbb8]">
                          {observed.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {tab === 'fahrplan' && (
            <div class="space-y-4">
              <p class="text-xs text-[#b5ad9c]">
                Aktuelle Bewegungen in Meridian um{' '}
                <span class="font-mono-tabular text-[#d4a84f]">
                  {formatGameTime(state.run.minutesOfDay)} Uhr
                </span>
                . Klicke auf „Verfolgen“, um eine Person in der 3D-Welt zu markieren.
              </p>
              <div class="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
                <table class="w-full text-left text-xs">
                  <thead class="border-b border-[var(--border-subtle)] bg-[#141823] text-[#b5ad9c]">
                    <tr>
                      <th class="px-3 py-2.5">Person</th>
                      <th class="px-3 py-2.5">Aktueller Ort</th>
                      <th class="px-3 py-2.5">Tätigkeit</th>
                      <th class="px-3 py-2.5 text-right">Aktion</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--border-subtle)]">
                    {WORLD_BUNDLE.npcs.map((npc) => {
                      const slot = resolveNpcScheduleSlot(npc, state);
                      const loc = slot ? WORLD_INDEX.locationsById[slot.locationId] : null;
                      const isTracked = gameStore.getTrackedNpcId() === npc.id;
                      const knownHere =
                        state.settings.showScheduleHints ||
                        (state.meta.observedSchedules[npc.id]?.length ?? 0) > 0;
                      return (
                        <tr key={npc.id} class="bg-[#0f1219]">
                          <td class="px-3 py-2 font-medium text-[#f4ede0]">{npc.name}</td>
                          <td class="px-3 py-2 text-[#c6beae]">
                            {knownHere && loc ? loc.name : 'Unbekannt (noch beobachten)'}
                          </td>
                          <td class="px-3 py-2 text-[#a59d8d]">
                            {knownHere && slot ? slot.activity : '—'}
                          </td>
                          <td class="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => gameStore.toggleTrackNpc(npc.id)}
                              class={`min-h-[38px] sm:min-h-[30px] rounded px-3 py-1.5 text-[11px] font-medium ${
                                isTracked
                                  ? 'bg-[#d4a84f] text-[#111319]'
                                  : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
                              }`}
                            >
                              {isTracked ? 'Markiert' : 'Verfolgen'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'fakten' && (
            <div class="space-y-6">
              <div>
                <h3 class="text-base font-semibold text-[#f4ede0]">
                  Aktives Wissen & Erkenntnisse ({Object.keys(state.meta.knownFacts).length})
                </h3>
                <div class="mt-3 space-y-3">
                  {Object.entries(state.meta.knownFacts).map(([factId, meta]) => {
                    const fact = WORLD_INDEX.factsById[factId];
                    if (!fact) return null;
                    return (
                      <div
                        key={factId}
                        class="rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4"
                      >
                        <div class="flex flex-wrap items-baseline justify-between gap-2">
                          <span class="text-base font-semibold text-[#f4ede0]">{fact.title}</span>
                          <span class="text-xs sm:text-sm font-medium text-[#d4a84f]">
                            {meta.anchored || fact.decayLoops === 0
                              ? 'Dauerhaft verankert'
                              : `Verblasst in ${meta.stability} Schleife(n)`}
                          </span>
                        </div>
                        <p class="mt-1.5 text-sm leading-relaxed text-[#d7cfc0]">{fact.detail}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {state.meta.fadedFactIds.length > 0 && (
                <div>
                  <h3 class="text-base font-semibold text-[#d96b43]">
                    Verblasste Erinnerungen ({state.meta.fadedFactIds.length})
                  </h3>
                  <p class="mt-1 text-sm text-[#b5ad9c]">
                    Diese Hinweise gingen bei früheren Resets verloren und müssen erneut entdeckt
                    werden:
                  </p>
                  <div class="mt-2 space-y-1.5 text-sm text-[#c6beae]">
                    {state.meta.fadedFactIds.map((fid) => (
                      <div key={fid}>· {WORLD_INDEX.factsById[fid]?.title ?? fid}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
