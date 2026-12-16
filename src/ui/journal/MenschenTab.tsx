import { useState } from 'preact/hooks';
import type { DerivedQuestState } from '../../core/quests';
import { gameStore, WORLD_INDEX } from '../../core/store';
import type { GameState } from '../../core/types';
import { WORLD_BUNDLE } from '../../data/world';
import { resolveNpcScheduleSlot } from '../../systems/scheduleEngine';

interface MenschenTabProps {
  state: GameState;
  derivedQuests: DerivedQuestState[];
}

export function MenschenTab({ state, derivedQuests }: MenschenTabProps) {
  const [onlyNeededToday, setOnlyNeededToday] = useState(false);

  const openNeededNpcIds = new Set<string>();
  for (const d of derivedQuests) {
    if (d.status !== 'open' && d.status !== 'faded') continue;
    if (d.quest.npcId) openNeededNpcIds.add(d.quest.npcId);
    if (d.nextObjective?.npcId) openNeededNpcIds.add(d.nextObjective.npcId);
  }

  const npcs = WORLD_BUNDLE.npcs.filter((npc) =>
    onlyNeededToday ? openNeededNpcIds.has(npc.id) : true,
  );

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm text-[#c6beae]">
          Vertrauen, bekannte Tagesabläufe und persönliche Vertrauensfragen in Meridian.
        </p>
        <div class="flex gap-2">
          <button
            type="button"
            onClick={() => setOnlyNeededToday(false)}
            class={`min-h-[48px] rounded-lg px-3.5 py-2 text-xs font-medium ${
              !onlyNeededToday
                ? 'bg-[#d4a84f] text-[#111319]'
                : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
            }`}
          >
            Alle ({WORLD_BUNDLE.npcs.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyNeededToday(true)}
            class={`min-h-[48px] rounded-lg px-3.5 py-2 text-xs font-medium ${
              onlyNeededToday
                ? 'bg-[#d4a84f] text-[#111319]'
                : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
            }`}
          >
            Wen brauche ich heute? ({openNeededNpcIds.size})
          </button>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        {npcs.map((npc) => {
          const trust = Math.max(0, Math.min(5, state.meta.npcTrust[npc.id] ?? 0));
          const observed = state.meta.observedSchedules[npc.id] ?? [];
          const districtName = WORLD_INDEX.districtsById[npc.districtId]?.name ?? '';
          const currentSlot = resolveNpcScheduleSlot(npc, state);
          const trustQuest = derivedQuests.find(
            (d) => d.quest.type === 'trust' && d.quest.npcId === npc.id,
          );
          const isTracked = gameStore.getTrackedNpcId() === npc.id;
          const initials = npc.name
            .split(' ')
            .map((part) => part[0] ?? '')
            .slice(0, 2)
            .join('');

          return (
            <article
              key={npc.id}
              class="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[#141823] p-4"
            >
              <div>
                <div class="flex items-start gap-3">
                  <div
                    class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 font-display text-sm font-bold text-[#f4ede0]"
                    style={{
                      borderColor: npc.accentColor,
                      backgroundColor: '#1b202d',
                    }}
                    aria-hidden="true"
                  >
                    {initials}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 class="text-base font-semibold text-[#f4ede0]">{npc.name}</h3>
                      <span class="font-mono-tabular text-xs font-semibold text-[#d4a84f]">
                        Vertrauen: {trust}/5
                      </span>
                    </div>
                    <div class="text-xs text-[#a59d8d]">
                      {npc.role} · {districtName}
                    </div>
                    <div
                      class="mt-1.5 flex gap-1"
                      aria-label={`Vertrauen ${trust} von 5`}
                    >
                      {[1, 2, 3, 4, 5].map((pip) => (
                        <span
                          key={pip}
                          class={`h-1.5 flex-1 rounded-sm ${
                            pip <= trust ? 'bg-[#d4a84f]' : 'bg-[#262d3d]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <p class="mt-3 text-xs leading-relaxed text-[#c6beae]">{npc.description}</p>

                {trustQuest && trustQuest.status !== 'hidden' && (
                  <div class="mt-3 rounded-lg border border-[var(--border-brass)]/50 bg-[#191e2b] p-2.5 text-xs">
                    <div class="font-semibold text-[#f2d388]">
                      Vertrauensfrage: {trustQuest.quest.title}
                    </div>
                    <div class="mt-0.5 text-[#cfc7b8]">
                      {trustQuest.status === 'solved'
                        ? 'Vertrauensfrage geklärt.'
                        : trustQuest.nextObjective?.label ?? trustQuest.quest.summary}
                    </div>
                  </div>
                )}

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
              </div>

              <div class="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => gameStore.toggleTrackNpc(npc.id)}
                  class={`min-h-[48px] rounded-lg px-3.5 py-2 text-xs font-medium ${
                    isTracked
                      ? 'bg-[#d4a84f] text-[#111319]'
                      : 'border border-[var(--border-subtle)] bg-[#181d29] text-[#e8e2d5]'
                  }`}
                >
                  {isTracked ? 'Markiert' : 'Verfolgen'}
                </button>
                {currentSlot && (
                  <button
                    type="button"
                    onClick={() =>
                      gameStore.requestAutoWalkToLocation(currentSlot.locationId, npc.name)
                    }
                    class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b202e] px-3.5 py-2 text-xs font-medium text-[#f2d388]"
                  >
                    Hingehen
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
