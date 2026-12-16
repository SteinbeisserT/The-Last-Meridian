import type { DerivedQuestState } from '../../core/quests';
import { gameStore, WORLD_INDEX } from '../../core/store';
import type { GameState } from '../../core/types';

interface FadenTabProps {
  state: GameState;
  derivedQuests: DerivedQuestState[];
}

const ACT_QUESTIONS: Record<number, string> = {
  1: 'Warum fällt Meridian jeden Abend, und warum weiß ich es?',
  2: 'Wer hat etwas davon?',
  3: 'Was bin ich bereit zu opfern?',
  4: 'Wer hat die Uhr gebaut?',
  5: 'Was tue ich mit dem, was ich weiß?',
};

export function FadenTab({ state, derivedQuests }: FadenTabProps) {
  const mainAndProlog = derivedQuests.filter(
    (d) => (d.quest.type === 'main' || d.quest.type === 'prologue') && !d.quest.id.startsWith('PT'),
  );

  // Determine highest currently active act (default 1)
  let currentAct = 1;
  for (const d of mainAndProlog) {
    if (d.quest.type === 'main' && (d.status === 'open' || d.status === 'faded')) {
      currentAct = Math.max(currentAct, d.quest.act ?? 1);
    }
  }

  const actStats = [1, 2, 3, 4, 5].map((act) => {
    const questsInAct = mainAndProlog.filter((d) => d.quest.type === 'main' && d.quest.act === act);
    const solved = questsInAct.filter((d) => d.status === 'solved').length;
    const total = questsInAct.length;
    return {
      act,
      solved,
      total,
      ratio: total > 0 ? solved / total : 0,
      completed: total > 0 && solved === total,
    };
  });

  const trueEndingSolved = state.meta.unlockedEndings.includes('ende_neunzehn_uhr');

  // Helper to compute SVG arc for 5-segment progress dial
  const describeSegment = (index: number, fillRatio: number) => {
    const startAngle = (-90 + index * 72 + 4) * (Math.PI / 180);
    const spanAngle = (72 - 8) * fillRatio * (Math.PI / 180);
    const endAngle = startAngle + spanAngle;
    const r = 42;
    const cx = 56;
    const cy = 56;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    if (fillRatio <= 0) return '';
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  return (
    <div class="space-y-6">
      {/* Top Act Question + Watch Dial */}
      <div class="flex flex-col gap-4 rounded-xl border border-[var(--border-brass)] bg-[#141823] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div class="space-y-1.5">
          <div class="text-xs font-semibold uppercase tracking-[0.14em] text-[#d4a84f]">
            Aktuelle Leitfrage · Akt {currentAct} von 5
          </div>
          <h3 class="font-display text-xl font-bold text-[#f4ede0] sm:text-2xl">
            {ACT_QUESTIONS[currentAct]}
          </h3>
          <p class="text-sm text-[#c6beae]">
            Der Faden hält deine wichtigsten Fragen als Uhrmacher-Karten fest – Lücken durch
            Vergessen erscheinen mit ihrer Herkunft.
          </p>
        </div>

        {/* 5-Segment Zifferblatt */}
        <div class="flex shrink-0 items-center gap-3 self-start sm:self-center">
          <svg
            width="112"
            height="112"
            viewBox="0 0 112 112"
            role="img"
            aria-label={`Zifferblatt-Fortschritt: ${actStats.filter((a) => a.completed).length} von 5 Akten abgeschlossen${trueEndingSolved ? ', Zentrum im Wahren Ende gefüllt' : ''}`}
            class="shrink-0"
          >
            <circle cx="56" cy="56" r="50" fill="#0d1017" stroke="#473c28" stroke-width="1.5" />
            {actStats.map((seg, idx) => (
              <g key={seg.act}>
                <path
                  d={describeSegment(idx, 1)}
                  fill="none"
                  stroke="#282f40"
                  stroke-width="8"
                  stroke-linecap="round"
                />
                {seg.ratio > 0 && (
                  <path
                    d={describeSegment(idx, seg.ratio)}
                    fill="none"
                    stroke={seg.completed ? '#e6be6a' : '#b88635'}
                    stroke-width="8"
                    stroke-linecap="round"
                  />
                )}
              </g>
            ))}
            <circle
              cx="56"
              cy="56"
              r="14"
              fill={trueEndingSolved ? '#e6be6a' : '#181e2c'}
              stroke="#d4a84f"
              stroke-width="2"
            />
            <text
              x="56"
              y="60"
              text-anchor="middle"
              font-size="11"
              font-weight="700"
              fill={trueEndingSolved ? '#111319' : '#f4ede0'}
            >
              A{currentAct}
            </text>
          </svg>
        </div>
      </div>

      {/* Acts Chain as Watchmaker Cards */}
      {[0, 1, 2, 3, 4, 5].map((actNum) => {
        const quests = mainAndProlog.filter((d) => (d.quest.act ?? 0) === actNum);
        if (quests.length === 0) return null;
        if (actNum === 0 && quests.every((d) => d.status === 'solved') && state.meta.prologue.completed) {
          return null;
        }
        const actTitle =
          actNum === 0
            ? 'Prolog · Bevor die Uhr schlug'
            : `Akt ${actNum} · ${ACT_QUESTIONS[actNum]}`;

        return (
          <section key={actNum} class="space-y-3">
            <h4 class="border-b border-[var(--border-subtle)] pb-1.5 text-sm font-semibold text-[#e6be6a]">
              {actTitle}
            </h4>
            <div class="grid gap-3 md:grid-cols-2">
              {quests.map((d) => {
                const isGhost = d.status === 'hidden' || d.status === 'dormant';
                const statusBadge =
                  d.status === 'solved'
                    ? 'Gelöst'
                    : d.status === 'faded'
                      ? 'Verblasst'
                      : d.status === 'open'
                        ? 'Offen'
                        : d.status === 'hinted'
                          ? 'Spur'
                          : 'Noch verborgen';

                const firstKnownFact = (d.quest.links?.relatedFacts ?? []).find((fId) =>
                  Boolean(state.meta.knownFacts[fId]),
                );

                return (
                  <article
                    key={d.quest.id}
                    class={`rounded-xl border p-4 transition-colors ${
                      d.status === 'solved'
                        ? 'border-[#5a7d5c]/60 bg-[#121a16]'
                        : d.status === 'faded'
                          ? 'border-[#d96b43]/80 bg-[#1f1514]'
                          : d.status === 'open'
                            ? 'border-[var(--border-brass)] bg-[#151a27]'
                            : 'border-dashed border-[var(--border-subtle)] bg-[#10131b]/75 opacity-80'
                    }`}
                  >
                    <div class="flex items-start justify-between gap-2">
                      <span class="font-mono-tabular text-[11px] font-semibold text-[#b5ad9c]">
                        {d.quest.id}
                      </span>
                      <span
                        class={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                          d.status === 'solved'
                            ? 'bg-[#2a4a33] text-[#bfe5c5]'
                            : d.status === 'faded'
                              ? 'bg-[#5c281c] text-[#ffd1c2]'
                              : d.status === 'open'
                                ? 'bg-[#3b2f17] text-[#f2d388]'
                                : 'bg-[#1c2230] text-[#9b9384]'
                        }`}
                      >
                        {statusBadge}
                      </span>
                    </div>

                    <h5 class="mt-1.5 text-base font-semibold text-[#f4ede0]">
                      {isGhost ? 'Offene Frage noch hinter dem Nebel (?)' : d.quest.title}
                    </h5>

                    {!isGhost ? (
                      <>
                        <p class="mt-1 text-xs leading-relaxed text-[#cfc7b8]">
                          {d.quest.journalNote}
                        </p>

                        {d.status === 'faded' && d.fadedRecoveryHints.length > 0 && (
                          <div class="mt-2.5 rounded-lg border border-[#d96b43]/50 bg-[#2a1714] p-2.5 text-xs text-[#ffd8cc]">
                            <div class="font-semibold">Das wusste ich schon einmal.</div>
                            <div class="mt-0.5 text-[#f0baa8]">
                              Quelle: {d.fadedRecoveryHints[0].source}
                            </div>
                          </div>
                        )}

                        {d.objectives.length > 0 && (
                          <ul class="mt-2.5 space-y-1 text-xs">
                            {d.objectives.map((obj) => (
                              <li
                                key={obj.objectiveId}
                                class={`flex items-baseline gap-2 ${
                                  obj.completed
                                    ? 'text-[#8db995] line-through'
                                    : obj.faded
                                      ? 'text-[#f2a085]'
                                      : 'text-[#e5decb]'
                                }`}
                              >
                                <span aria-hidden="true">
                                  {obj.completed ? '✓' : obj.faded ? '?' : '·'}
                                </span>
                                <span>{obj.label}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div class="mt-3 flex flex-wrap gap-2">
                          {d.status !== 'solved' && (
                            <button
                              type="button"
                              onClick={() => gameStore.requestTickHint(d.quest.id)}
                              class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b202e] px-3 py-2 text-xs font-medium text-[#f2d388] hover:bg-[#262d40]"
                            >
                              Tick fragen
                            </button>
                          )}
                          {d.nextObjective?.locationId && d.status !== 'solved' && (
                            <button
                              type="button"
                              onClick={() =>
                                gameStore.requestAutoWalkToLocation(
                                  d.nextObjective!.locationId!,
                                  d.quest.title,
                                )
                              }
                              class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#181d29] px-3 py-2 text-xs font-medium text-[#e8e2d5] hover:border-[#d4a84f]"
                            >
                              Hingehen ({WORLD_INDEX.locationsById[d.nextObjective.locationId]?.name ?? d.nextObjective.locationId})
                            </button>
                          )}
                          {firstKnownFact && (
                            <button
                              type="button"
                              onClick={() => gameStore.openMindPalaceWithFact(firstKnownFact)}
                              class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#141822] px-3 py-2 text-xs font-medium text-[#c6beae] hover:text-[#f4ede0]"
                            >
                              Im Palast zeigen
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <p class="mt-1 text-xs text-[#8f8779]">
                        Untersuche vorherige Spuren in diesem Bezirk, um diese Frage zu öffnen.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
