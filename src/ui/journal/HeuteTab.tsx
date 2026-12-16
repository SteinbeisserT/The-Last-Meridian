import { useState } from 'preact/hooks';
import {
  getTravelMinutes,
  parseTimeToMinutes,
  type DerivedQuestState,
  type TimelineEntry,
} from '../../core/quests';
import { gameStore, WORLD_INDEX } from '../../core/store';
import { formatGameTime } from '../../core/time';
import type { GameState } from '../../core/types';
import { WORLD_BUNDLE } from '../../data/world';
import { resolveNpcScheduleSlot } from '../../systems/scheduleEngine';

interface HeuteTabProps {
  state: GameState;
  derivedQuests: DerivedQuestState[];
  timeline: TimelineEntry[];
}

export function HeuteTab({ state, derivedQuests, timeline }: HeuteTabProps) {
  const [viewMode, setViewMode] = useState<'timeline' | 'perfect_day'>('timeline');
  const [newTime, setNewTime] = useState('09:40');
  const [newLocationId, setNewLocationId] = useState('zahnradplatz');
  const [newTitle, setNewTitle] = useState('Brun am Marktplatz beobachten');
  const [showLiveNpcs, setShowLiveNpcs] = useState(false);

  const perfectDayQuests = derivedQuests.filter((d) => d.quest.id.startsWith('PT'));

  const handleAddPlan = (e: Event) => {
    e.preventDefault();
    const min = Math.max(360, Math.min(1075, parseTimeToMinutes(newTime)));
    const title =
      newTitle.trim() ||
      `Termin: ${WORLD_INDEX.locationsById[newLocationId]?.name ?? newLocationId}`;
    gameStore.addDayPlanItem({
      timeMin: min,
      locationId: newLocationId,
      title,
      source: viewMode === 'perfect_day' ? 'perfect_day' : 'player',
    });
    setNewTitle('');
  };

  const pinPerfectDayStep = (d: DerivedQuestState) => {
    const win = d.quest.timeWindow ?? d.objectives[0]?.window ?? ['17:00', '17:58'];
    const locId = d.quest.locationId ?? 'herz_chronarch';
    gameStore.addDayPlanItem({
      timeMin: parseTimeToMinutes(win[0]),
      locationId: locId,
      title: d.quest.title,
      npcId: d.quest.npcId,
      questId: d.quest.id,
      source: 'perfect_day',
    });
  };

  return (
    <div class="space-y-6">
      {/* Unified Editor Mode Toggle (Tagesplan vs Fahrplan-Tafel des Perfekten Tages) */}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            class={`min-h-[48px] rounded-lg px-4 py-2 text-xs font-semibold ${
              viewMode === 'timeline'
                ? 'bg-[#d4a84f] text-[#111319]'
                : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
            }`}
          >
            Tagesplan (06:00–18:00)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('perfect_day')}
            class={`min-h-[48px] rounded-lg px-4 py-2 text-xs font-semibold ${
              viewMode === 'perfect_day'
                ? 'bg-[#d4a84f] text-[#111319]'
                : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
            }`}
          >
            Fahrplan-Tafel · Perfekter Tag ({perfectDayQuests.filter((q) => q.status === 'solved').length}/7)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowLiveNpcs((v) => !v)}
          class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3.5 py-2 text-xs font-medium text-[#c6beae] hover:text-[#f4ede0]"
        >
          {showLiveNpcs ? 'Zeitstrahl zeigen' : 'Aktuelle NPC-Orte'}
        </button>
      </div>

      {showLiveNpcs ? (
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
                    <td class="px-3 py-2.5 font-medium text-[#f4ede0]">{npc.name}</td>
                    <td class="px-3 py-2.5 text-[#c6beae]">
                      {knownHere && loc ? loc.name : 'Unbekannt (noch beobachten)'}
                    </td>
                    <td class="px-3 py-2.5 text-[#a59d8d]">
                      {knownHere && slot ? slot.activity : '—'}
                    </td>
                    <td class="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => gameStore.toggleTrackNpc(npc.id)}
                        class={`min-h-[48px] rounded px-3 py-2 text-xs font-medium ${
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
      ) : viewMode === 'perfect_day' ? (
        <div class="space-y-3">
          <p class="text-sm text-[#c6beae]">
            Der Perfekte Tag verbindet sieben genaue Termine bis 17:58 Uhr. Hefte einzelne
            Schritte direkt in deinen gemeinsamen Tagesplan.
          </p>
          {perfectDayQuests.map((d) => {
            const locId = d.quest.locationId ?? 'herz_chronarch';
            const locName = WORLD_INDEX.locationsById[locId]?.name ?? locId;
            const win = d.quest.timeWindow ? `${d.quest.timeWindow[0]}–${d.quest.timeWindow[1]}` : 'Flexibel';
            const travel = getTravelMinutes(state.run.currentLocationId, locId);
            const startMin = d.quest.timeWindow ? parseTimeToMinutes(d.quest.timeWindow[0]) : 360;
            const depStr = formatGameTime(Math.max(360, startMin - travel));

            return (
              <article
                key={d.quest.id}
                class={`rounded-xl border p-4 ${
                  d.status === 'solved'
                    ? 'border-[#5a7d5c]/60 bg-[#121a16]'
                    : d.status === 'hidden'
                      ? 'border-dashed border-[var(--border-subtle)] bg-[#10131b]/80 opacity-80'
                      : 'border-[var(--border-brass)] bg-[#141823]'
                }`}
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-mono-tabular text-xs font-semibold text-[#d4a84f]">
                    {d.quest.id} · {win} Uhr · {locName}
                  </span>
                  <span class="text-xs text-[#b5ad9c]">
                    {d.status === 'solved'
                      ? 'Abgehakt'
                      : d.status === 'hidden'
                        ? 'Spur noch verborgen'
                        : `Aufbruch ab ${depStr} Uhr (${travel} Min Weg)`}
                  </span>
                </div>
                <h4 class="mt-1.5 text-base font-semibold text-[#f4ede0]">
                  {d.status === 'hidden' ? 'Noch unbekannter Takt des Perfekten Tages (?)' : d.quest.title}
                </h4>
                {d.status !== 'hidden' && (
                  <>
                    <p class="mt-1 text-xs text-[#cfc7b8]">{d.quest.journalNote}</p>
                    <div class="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => pinPerfectDayStep(d)}
                        class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b202e] px-3.5 py-2 text-xs font-medium text-[#f2d388] hover:bg-[#262d40]"
                      >
                        In Tagesplan setzen
                      </button>
                      <button
                        type="button"
                        onClick={() => gameStore.requestAutoWalkToLocation(locId, d.quest.title)}
                        class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#181d29] px-3.5 py-2 text-xs font-medium text-[#e8e2d5]"
                      >
                        Hingehen
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div class="space-y-5">
          {/* Add Vorhaben Form */}
          <form
            onSubmit={handleAddPlan}
            class="grid gap-3 rounded-xl border border-[var(--border-brass)] bg-[#141823] p-4 sm:grid-cols-12 sm:items-end"
          >
            <div class="sm:col-span-2">
              <label for="plan-time" class="block text-xs font-medium text-[#b5ad9c]">
                Uhrzeit
              </label>
              <input
                id="plan-time"
                type="time"
                min="06:00"
                max="17:58"
                value={newTime}
                onInput={(e) => setNewTime((e.target as HTMLInputElement).value)}
                class="mt-1 min-h-[48px] w-full rounded-lg border border-[var(--border-subtle)] bg-[#0f1219] px-2.5 text-sm text-[#f4ede0]"
              />
            </div>
            <div class="sm:col-span-4">
              <label for="plan-loc" class="block text-xs font-medium text-[#b5ad9c]">
                Ort in Meridian
              </label>
              <select
                id="plan-loc"
                value={newLocationId}
                onChange={(e) => setNewLocationId((e.target as HTMLSelectElement).value)}
                class="mt-1 min-h-[48px] w-full rounded-lg border border-[var(--border-subtle)] bg-[#0f1219] px-2.5 text-sm text-[#f4ede0]"
              >
                {WORLD_BUNDLE.locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
            <div class="sm:col-span-4">
              <label for="plan-title" class="block text-xs font-medium text-[#b5ad9c]">
                Vorhaben
              </label>
              <input
                id="plan-title"
                type="text"
                value={newTitle}
                onInput={(e) => setNewTitle((e.target as HTMLInputElement).value)}
                placeholder="z. B. Brun um 09:40 beobachten"
                class="mt-1 min-h-[48px] w-full rounded-lg border border-[var(--border-subtle)] bg-[#0f1219] px-3 text-sm text-[#f4ede0]"
              />
            </div>
            <div class="sm:col-span-2">
              <button
                type="submit"
                class="min-h-[48px] w-full rounded-lg bg-[#d4a84f] px-3 py-2 text-xs font-semibold text-[#111319] hover:bg-[#e5ba62]"
              >
                Merken
              </button>
            </div>
          </form>

          {/* Timeline 06:00 - 18:00 */}
          <div class="space-y-2.5">
            {timeline.length === 0 ? (
              <div class="rounded-xl border border-[var(--border-subtle)] bg-[#141823] p-5 text-sm text-[#b5ad9c]">
                Noch keine bekannten Termine oder eigenen Vorhaben eingetragen. Setze oben ein
                Vorhaben – Tick erinnert dich rechtzeitig vor dem Aufbruch.
              </div>
            ) : (
              timeline.map((entry) => {
                const locName = WORLD_INDEX.locationsById[entry.locationId]?.name ?? entry.locationId;
                const depStr = formatGameTime(entry.recommendedDepartureMin);
                const isCustomPlan = entry.kind === 'plan' || state.meta.dayPlanItems.some((i) => i.id === entry.id);

                return (
                  <article
                    key={entry.id}
                    class={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                      entry.mustLeaveSoon
                        ? 'border-[#e37b54] bg-[#241614]'
                        : entry.alreadyPassed
                          ? 'border-[var(--border-subtle)] bg-[#10131a] opacity-65'
                          : 'border-[var(--border-subtle)] bg-[#141823]'
                    }`}
                  >
                    <div class="space-y-1">
                      <div class="flex flex-wrap items-center gap-2 text-xs">
                        <span class="font-mono-tabular font-bold text-[#d4a84f]">
                          {formatGameTime(entry.timeMin)}
                          {entry.endMin ? `–${formatGameTime(entry.endMin)}` : ''} Uhr
                        </span>
                        <span class="rounded bg-[#1d2433] px-2 py-0.5 text-[11px] text-[#c6beae]">
                          {locName}
                        </span>
                        {entry.kind === 'crisis' && (
                          <span class="rounded bg-[#47251d] px-2 py-0.5 text-[11px] font-semibold text-[#ffd1c2]">
                            Krise
                          </span>
                        )}
                        {entry.kind === 'perfect_day' && (
                          <span class="rounded bg-[#3b2f17] px-2 py-0.5 text-[11px] font-semibold text-[#f2d388]">
                            Perfekter Tag
                          </span>
                        )}
                      </div>
                      <div class="text-base font-semibold text-[#f4ede0]">{entry.title}</div>
                      {!entry.alreadyPassed && entry.travelMinutesFromHere > 0 && (
                        <div
                          class={`text-xs ${
                            entry.mustLeaveSoon
                              ? 'font-semibold text-[#ffb399]'
                              : entry.canStillReachOnTime
                                ? 'text-[#b5ad9c]'
                                : 'text-[#e37b54]'
                          }`}
                        >
                          {entry.canStillReachOnTime
                            ? `Du müsstest um ${depStr} Uhr losgehen (Wegzeit ${entry.travelMinutesFromHere} Min).`
                            : `Mit ${entry.travelMinutesFromHere} Min Wegzeit heute knapp verpasst.`}
                        </div>
                      )}
                    </div>

                    <div class="flex shrink-0 flex-wrap items-center gap-2">
                      {!entry.alreadyPassed && (
                        <button
                          type="button"
                          onClick={() =>
                            gameStore.requestAutoWalkToLocation(entry.locationId, entry.title)
                          }
                          class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b202e] px-3.5 py-2 text-xs font-medium text-[#f2d388]"
                        >
                          Hingehen
                        </button>
                      )}
                      {isCustomPlan && (
                        <button
                          type="button"
                          onClick={() => gameStore.removeDayPlanItem(entry.id)}
                          class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-2 text-xs font-medium text-[#c6beae] hover:text-[#f4ede0]"
                        >
                          Entfernen
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
