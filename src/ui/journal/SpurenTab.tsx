import { useState } from 'preact/hooks';
import type { DerivedQuestState } from '../../core/quests';
import { gameStore, WORLD_INDEX } from '../../core/store';
import { formatGameTime } from '../../core/time';
import type { GameState } from '../../core/types';

interface SpurenTabProps {
  state: GameState;
  derivedQuests: DerivedQuestState[];
  focusedQuestId: string | null;
}

type FilterMode = 'all_open' | 'today' | 'faded' | 'secrets_moral' | 'solved';

export function SpurenTab({ state, derivedQuests, focusedQuestId }: SpurenTabProps) {
  const [filter, setFilter] = useState<FilterMode>('all_open');
  const [showChronik, setShowChronik] = useState(false);

  const visibleQuests = derivedQuests
    .filter((d) => {
      if (d.quest.type === 'ending') return false;
      if (filter === 'solved') return d.status === 'solved';
      if (filter === 'faded') return d.status === 'faded';
      if (filter === 'today') return d.canDoToday && d.status !== 'solved';
      if (filter === 'secrets_moral') {
        return (
          (d.quest.type === 'secret' || d.quest.type === 'moral' || d.quest.type === 'lead') &&
          d.status !== 'hidden'
        );
      }
      // all_open
      return d.status === 'open' || d.status === 'faded' || d.status === 'hinted' || d.status === 'missed_today';
    })
    .sort((a, b) => {
      // Focused quest from Mind Palace goes first
      if (focusedQuestId) {
        if (a.quest.id === focusedQuestId) return -1;
        if (b.quest.id === focusedQuestId) return 1;
      }
      // "Heute möglich" first, then faded, then open, then hinted/missed
      const score = (q: DerivedQuestState) => {
        if (q.canDoToday && q.status === 'open') return 0;
        if (q.status === 'faded') return 1;
        if (q.status === 'open') return 2;
        if (q.status === 'hinted') return 3;
        return 4;
      };
      return score(a) - score(b);
    });

  const typeLabel: Record<string, string> = {
    prologue: 'Prolog',
    main: 'Hauptfaden',
    crisis: 'Krise',
    lead: 'Spur',
    trust: 'Vertrauen',
    moral: 'Gewissen',
    secret: 'Geheimnis',
  };

  return (
    <div class="space-y-5">
      {/* Filter Pills (>= 48px touch height) */}
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
          {(
            [
              { id: 'all_open', label: 'Offene Spuren' },
              { id: 'today', label: 'Heute möglich' },
              { id: 'faded', label: 'Verblasst' },
              { id: 'secrets_moral', label: 'Geheimnisse & Gewissen' },
              { id: 'solved', label: 'Geklärt' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              class={`min-h-[48px] rounded-lg px-3.5 py-2 text-xs font-medium ${
                filter === f.id
                  ? 'bg-[#d4a84f] text-[#111319]'
                  : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowChronik((v) => !v)}
          class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3.5 py-2 text-xs font-medium text-[#c6beae] hover:text-[#f4ede0]"
        >
          {showChronik ? 'Spuren zeigen' : `Tageschronik (${state.run.dailyLog.length})`}
        </button>
      </div>

      {showChronik ? (
        <div class="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[#121620] p-4">
          <h3 class="text-sm font-semibold text-[#e6be6a]">Heutige Tageschronik</h3>
          {state.run.dailyLog
            .slice()
            .reverse()
            .map((entry, idx) => (
              <div
                key={`${entry.time}-${idx}`}
                class="flex items-baseline gap-3 border-b border-[var(--border-subtle)] pb-2 text-sm"
              >
                <span class="font-mono-tabular shrink-0 text-xs text-[#d4a84f]">
                  {formatGameTime(entry.time)}
                </span>
                <span class="text-[#e8e2d5]">{entry.text}</span>
              </div>
            ))}
        </div>
      ) : visibleQuests.length === 0 ? (
        <div class="rounded-xl border border-[var(--border-subtle)] bg-[#141823] p-6 text-center text-sm text-[#b5ad9c]">
          In dieser Ansicht liegen aktuell keine offenen Fragen.
        </div>
      ) : (
        <div class="space-y-3">
          {visibleQuests.map((d) => {
            const locId = d.nextObjective?.locationId ?? d.quest.locationId;
            const locName = locId ? WORLD_INDEX.locationsById[locId]?.name ?? locId : null;
            const windowStr = d.quest.timeWindow
              ? `${d.quest.timeWindow[0]}–${d.quest.timeWindow[1]} Uhr`
              : d.nextObjective?.window
                ? `${d.nextObjective.window[0]}–${d.nextObjective.window[1]} Uhr`
                : null;
            const firstKnownFact = (d.quest.links?.relatedFacts ?? []).find((fId) =>
              Boolean(state.meta.knownFacts[fId]),
            );
            const isHighlighted = focusedQuestId === d.quest.id;

            return (
              <article
                key={d.quest.id}
                class={`rounded-xl border p-4 ${
                  isHighlighted
                    ? 'border-[#f2c35e] bg-[#1e2434]'
                    : d.status === 'faded'
                      ? 'border-[#d96b43]/80 bg-[#1f1514]'
                      : 'border-[var(--border-subtle)] bg-[#141823]'
                }`}
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded bg-[#1f2636] px-2 py-0.5 text-[11px] font-semibold text-[#d4a84f]">
                      {typeLabel[d.quest.type] ?? d.quest.type}
                    </span>
                    {d.canDoToday && d.status !== 'solved' && (
                      <span class="rounded bg-[#22422d] px-2 py-0.5 text-[11px] font-semibold text-[#b8ecc5]">
                        Heute möglich
                      </span>
                    )}
                    {d.status === 'faded' && (
                      <span class="rounded bg-[#5c281c] px-2 py-0.5 text-[11px] font-semibold text-[#ffd1c2]">
                        Erinnerung verblasst
                      </span>
                    )}
                    {d.status === 'missed_today' && (
                      <span class="rounded bg-[#3a2c1c] px-2 py-0.5 text-[11px] font-semibold text-[#f3ca8c]">
                        Heute verpasst (morgen erneut)
                      </span>
                    )}
                  </div>
                  <div class="flex flex-wrap items-center gap-2 text-xs text-[#b5ad9c]">
                    {windowStr && <span class="font-mono-tabular text-[#e6be6a]">{windowStr}</span>}
                    {locName && <span>· {locName}</span>}
                  </div>
                </div>

                <h3 class="mt-2 text-lg font-semibold text-[#f4ede0]">{d.quest.title}</h3>
                <p class="mt-1 text-sm leading-relaxed text-[#d7cfc0]">{d.quest.journalNote}</p>

                {d.status === 'faded' && d.fadedRecoveryHints.length > 0 && (
                  <div class="mt-3 rounded-lg border border-[#d96b43]/50 bg-[#2a1714] p-3 text-xs text-[#ffd8cc]">
                    <strong>Das wusste ich schon einmal.</strong>{' '}
                    <span>Quelle: {d.fadedRecoveryHints[0].source}</span>
                  </div>
                )}

                {d.objectives.length > 0 && (
                  <ul class="mt-3 space-y-1 text-xs">
                    {d.objectives.map((obj) => (
                      <li
                        key={obj.objectiveId}
                        class={`flex items-baseline gap-2 ${
                          obj.completed
                            ? 'text-[#8db995] line-through'
                            : obj.faded
                              ? 'text-[#f2a085]'
                              : 'text-[#ece4d4]'
                        }`}
                      >
                        <span aria-hidden="true">{obj.completed ? '✓' : obj.faded ? '?' : '·'}</span>
                        <span>{obj.label}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {d.missingRequirements.length > 0 && d.status !== 'solved' && (
                  <div class="mt-2 text-xs text-[#b5ad9c]">
                    Offen: {d.missingRequirements.slice(0, 2).join(' · ')}
                  </div>
                )}

                <div class="mt-3 flex flex-wrap gap-2">
                  {d.status !== 'solved' && (
                    <button
                      type="button"
                      onClick={() => gameStore.requestTickHint(d.quest.id)}
                      class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b202e] px-3.5 py-2 text-xs font-medium text-[#f2d388] hover:bg-[#262d40]"
                    >
                      Tick fragen
                    </button>
                  )}
                  {locId && d.status !== 'solved' && (
                    <button
                      type="button"
                      onClick={() => gameStore.requestAutoWalkToLocation(locId, d.quest.title)}
                      class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#181d29] px-3.5 py-2 text-xs font-medium text-[#e8e2d5] hover:border-[#d4a84f]"
                    >
                      Hingehen
                    </button>
                  )}
                  {firstKnownFact && (
                    <button
                      type="button"
                      onClick={() => gameStore.openMindPalaceWithFact(firstKnownFact)}
                      class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#141822] px-3.5 py-2 text-xs font-medium text-[#c6beae] hover:text-[#f4ede0]"
                    >
                      Im Palast zeigen
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
