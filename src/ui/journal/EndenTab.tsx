import type { DerivedQuestState } from '../../core/quests';
import { WORLD_INDEX } from '../../core/store';
import type { GameState } from '../../core/types';

interface EndenTabProps {
  state: GameState;
  derivedQuests: DerivedQuestState[];
}

export function EndenTab({ state, derivedQuests }: EndenTabProps) {
  const endingQuests = derivedQuests.filter((d) => d.quest.type === 'ending');

  return (
    <div class="space-y-4">
      <p class="text-sm text-[#c6beae]">
        Sechs mögliche Antworten auf Meridian. Verborgene Enden zeigen nur ihre Leitfrage und
        werden ohne Spoiler erst sichtbar, sobald erste Bedingungen berührt wurden.
      </p>

      <div class="grid gap-4 md:grid-cols-2">
        {endingQuests.map((d) => {
          const endingId = d.quest.links?.endingId ?? '';
          const ending = WORLD_INDEX.endingsById[endingId];
          const isUnlocked = state.meta.unlockedEndings.includes(endingId);
          const hasAnyProgress = d.completedCount > 0 || d.status === 'open' || d.status === 'solved';

          return (
            <article
              key={d.quest.id}
              class={`rounded-xl border p-4 ${
                isUnlocked
                  ? 'border-[#e6be6a] bg-[#1b1a14]'
                  : hasAnyProgress
                    ? 'border-[var(--border-brass)]/70 bg-[#141823]'
                    : 'border-dashed border-[var(--border-subtle)] bg-[#10131b]'
              }`}
            >
              <div class="flex items-start gap-3.5">
                {/* Spoiler-free silhouette glyph */}
                <div
                  class="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[#0b0e14]"
                  aria-hidden="true"
                >
                  <svg width="36" height="36" viewBox="0 0 36 36">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill={isUnlocked ? '#d4a84f' : '#1b2130'}
                      stroke={isUnlocked ? '#f7df9c' : '#4a5368'}
                      stroke-width="1.5"
                    />
                    {!isUnlocked ? (
                      <text
                        x="18"
                        y="22"
                        text-anchor="middle"
                        font-size="14"
                        font-weight="700"
                        fill="#8f98ad"
                      >
                        ?
                      </text>
                    ) : (
                      <path
                        d="M11 19 L16 24 L26 13"
                        fill="none"
                        stroke="#111319"
                        stroke-width="2.5"
                        stroke-linecap="round"
                      />
                    )}
                  </svg>
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono-tabular text-[11px] font-semibold text-[#b5ad9c]">
                      {isUnlocked && ending ? ending.title : 'Geheimer Titel (???)'}
                    </span>
                    <span
                      class={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        isUnlocked
                          ? 'bg-[#3d3115] text-[#f5d57d]'
                          : 'bg-[#1c2230] text-[#9b9384]'
                      }`}
                    >
                      {isUnlocked ? 'Erreicht' : 'Silhouette'}
                    </span>
                  </div>

                  <h3 class="mt-1 text-base font-semibold text-[#f4ede0]">{d.quest.title}</h3>

                  {hasAnyProgress || isUnlocked ? (
                    <div class="mt-2.5 space-y-2">
                      <div class="h-1.5 w-full overflow-hidden rounded-full bg-[#242b3b]">
                        <div
                          class="h-full bg-[#d4a84f]"
                          style={{
                            width: `${d.totalCount > 0 ? Math.round((d.completedCount / d.totalCount) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <div class="text-xs text-[#c6beae]">
                        {isUnlocked && ending
                          ? ending.subtitle
                          : d.missingRequirements.length > 0
                            ? `Bisher bekannt: ${d.missingRequirements.join(' · ')}`
                            : 'Alle Voraussetzungen für diesen Pfad stehen bereit.'}
                      </div>
                    </div>
                  ) : (
                    <p class="mt-2 text-xs text-[#7c7568]">
                      Erforsche Meridian weiter – erste erfüllte Spuren legen die Anforderungen frei.
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
