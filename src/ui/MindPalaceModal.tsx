import { useRef, useState } from 'preact/hooks';
import { gameStore, WORLD_INDEX } from '../core/store';
import type { GameState } from '../core/types';
import { QUEST_BUNDLE } from '../data/quests';
import { WORLD_BUNDLE } from '../data/world';

interface MindPalaceModalProps {
  state: GameState;
}

export function MindPalaceModal({ state }: MindPalaceModalProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [feedback, setFeedback] = useState<string>(
    'Ziehe zwei passende Hinweise aufeinander – oder wähle zwei Karten aus und klicke „Verknüpfen“.',
  );
  const [showHints, setShowHints] = useState(false);

  const focusedFactId = gameStore.getFocusedMindPalaceFactId();
  const knownEntries = Object.entries(state.meta.knownFacts);
  const anchorsLeft = state.run.anchorChargesMaxPerLoop - state.run.anchorChargesUsedToday;
  const showGhostF060 = !state.meta.knownFacts['F060'];

  const findLinkedQuestForFact = (factId: string) =>
    QUEST_BUNDLE.find(
      (q) =>
        q.links?.relatedFacts?.includes(factId) ||
        q.objectives.some((o) => o.grants === factId || o.requires?.facts?.includes(factId)),
    );

  const toggleSelect = (factId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(factId)) return prev.filter((id) => id !== factId);
      if (prev.length >= 2) return [prev[1], factId];
      return [...prev, factId];
    });
  };

  const tryLink = (idA: string, idB: string) => {
    const res = gameStore.combineMindPalaceFacts(idA, idB);
    if (res.matched) {
      setFeedback(
        res.alreadyDiscovered
          ? `Bereits erkannt: ${res.title}`
          : `Neue Schlussfolgerung – ${res.title}: ${res.insightText}`,
      );
    } else {
      setFeedback('Diese beiden Spuren ergeben zusammen noch keinen klaren Zusammenhang.');
    }
    setSelectedIds([]);
  };

  const handlePointerDownCard = (factId: string, e: PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    const pos = state.meta.boardPositions[factId] ?? { x: 40, y: 40 };
    const boardRect = boardRef.current?.getBoundingClientRect();
    if (!boardRect) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingId(factId);
    setDragOffset({
      x: e.clientX - boardRect.left - pos.x,
      y: e.clientY - boardRect.top - pos.y,
    });
  };

  const handlePointerMoveBoard = (e: PointerEvent) => {
    if (!draggingId || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nx = Math.max(12, Math.min(rect.width - 292, e.clientX - rect.left - dragOffset.x));
    const ny = Math.max(12, Math.min(rect.height - 175, e.clientY - rect.top - dragOffset.y));
    gameStore.updateMindPalaceCardPosition(draggingId, Math.round(nx), Math.round(ny));
  };

  const handlePointerUpBoard = () => {
    if (!draggingId) return;
    const draggedPos = state.meta.boardPositions[draggingId];
    if (draggedPos) {
      // Check overlap with another card
      for (const [otherId] of knownEntries) {
        if (otherId === draggingId) continue;
        const otherPos = state.meta.boardPositions[otherId];
        if (!otherPos) continue;
        const dx = Math.abs(draggedPos.x - otherPos.x);
        const dy = Math.abs(draggedPos.y - otherPos.y);
        if (dx < 170 && dy < 105) {
          tryLink(draggingId, otherId);
          break;
        }
      }
    }
    setDraggingId(null);
  };

  return (
    <div
      class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/82 p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mindpalace-title"
    >
      <div class="flex h-[90dvh] w-full max-w-6xl flex-col rounded-xl border border-[var(--border-brass)] bg-[#0f1219] shadow-2xl">
        {/* Top Header */}
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 id="mindpalace-title" class="font-display text-2xl font-bold text-[#f4ede0]">
              Gedankenpalast
            </h2>
            <p class="mt-0.5 text-sm text-[#c6beae]">
              {knownEntries.length} Erkenntnisse · {state.meta.discoveredDeductions.length} von{' '}
              {WORLD_BUNDLE.deductions.length} Schlussfolgerungen · Verbleibende Anker-Ladungen:{' '}
              <span class="font-mono-tabular font-semibold text-[#d4a84f]">{anchorsLeft}</span>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            {selectedIds.length === 2 && (
              <button
                type="button"
                onClick={() => tryLink(selectedIds[0], selectedIds[1])}
                class="min-h-[48px] rounded-lg bg-[#d4a84f] px-4 py-2 text-xs font-semibold text-[#111319] hover:bg-[#e5ba62]"
              >
                Ausgewählte verknüpfen
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHints((v) => !v)}
              class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-3.5 py-2 text-xs font-medium text-[#e8e2d5] hover:border-[#d4a84f]"
            >
              {showHints ? 'Denkhilfen ausblenden' : 'Denkhilfen'}
            </button>
            <button
              type="button"
              onClick={() => gameStore.setModal(null)}
              class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-3.5 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
            >
              Schließen
            </button>
          </div>
        </div>

        {/* Feedback line */}
        <div class="border-b border-[var(--border-subtle)] bg-[#131722] px-5 py-3 text-base leading-snug text-[#ece4d4]">
          {feedback}
        </div>

        {/* Optional hint bar */}
        {showHints && (
          <div class="border-b border-[var(--border-subtle)] bg-[#171b27] px-5 py-3 text-sm leading-relaxed text-[#d4cbb8]">
            <strong class="text-[#d4a84f]">Offene Denkanstöße:</strong>{' '}
            {WORLD_BUNDLE.deductions
              .filter((d) => !state.meta.discoveredDeductions.includes(d.id))
              .slice(0, 3)
              .map((d) => d.hintText)
              .join(' · ') || 'Alle großen Zusammenhänge wurden bereits aufgedeckt.'}
          </div>
        )}

        {/* Board Canvas */}
        <div
          ref={boardRef}
          onPointerMove={handlePointerMoveBoard}
          onPointerUp={handlePointerUpBoard}
          onPointerCancel={handlePointerUpBoard}
          class="relative flex-1 overflow-auto bg-[radial-gradient(#262d3d_1px,transparent_1px)] [background-size:24px_24px] p-4"
        >
          <div
            class="relative min-w-[1260px]"
            style={{
              minHeight: `${Math.max(860, Math.ceil((knownEntries.length + 1) / 4) * 240 + 180)}px`,
            }}
          >
            {/* Connection lines for discovered deductions */}
            <svg class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              {WORLD_BUNDLE.deductions
                .filter((d) => state.meta.discoveredDeductions.includes(d.id))
                .map((d) => {
                  const pA = state.meta.boardPositions[d.requiredFacts[0]];
                  const pB = state.meta.boardPositions[d.requiredFacts[1]];
                  const pRes = state.meta.boardPositions[d.resultFactId];
                  if (!pA || !pB || !pRes) return null;
                  return (
                    <g key={d.id} stroke="rgba(212, 168, 79, 0.55)" stroke-width="2">
                      <line x1={pA.x + 140} y1={pA.y + 82} x2={pRes.x + 140} y2={pRes.y + 82} />
                      <line x1={pB.x + 140} y1={pB.y + 82} x2={pRes.x + 140} y2={pRes.y + 82} />
                    </g>
                  );
                })}
            </svg>

            {/* Ghost card F060: The missing dismissal memory from Year 211 */}
            {showGhostF060 && (
              <article
                style={{
                  transform: 'translate3d(680px, 36px, 0)',
                }}
                class="absolute top-0 left-0 z-10 w-[280px] rounded-lg border border-dashed border-[#8a7d66] bg-[#12151f]/88 p-4 shadow-lg"
                aria-label="Geisterkarte F060: Warum bin ich gegangen?"
              >
                <div class="text-[11px] font-semibold uppercase tracking-wider text-[#b9a784]">
                  Gedächtnislücke · Jahr 211
                </div>
                <h3 class="mt-1 text-base font-semibold text-[#e6dec9]">
                  F060 · Warum bin ich gegangen?
                </h3>
                <p class="mt-1.5 text-sm leading-relaxed text-[#a9a192]">
                  Hier reißt die Erinnerung ab. Irgendetwas geschah nach der Warnung vor drei Jahren
                  – ein Geheimnis in der Stadt hält die Antwort fest.
                </p>
                <div class="mt-3 border-t border-[var(--border-subtle)] pt-2 text-xs text-[#9c9485]">
                  Lücke im Palast · Füllt sich durch Entdeckung
                </div>
              </article>
            )}

            {knownEntries.map(([factId, known]) => {
              const fact = WORLD_INDEX.factsById[factId];
              if (!fact) return null;
              const pos = state.meta.boardPositions[factId] ?? { x: 40, y: 40 };
              const isSelected = selectedIds.includes(factId);
              const isFocused = focusedFactId === factId;
              const isConclusion = Boolean(fact.isConclusion);
              const linkedQuest = findLinkedQuestForFact(factId);

              return (
                <article
                  key={factId}
                  onPointerDown={(e) => handlePointerDownCard(factId, e)}
                  style={{
                    transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
                    touchAction: 'none',
                  }}
                  class={`absolute top-0 left-0 w-[280px] cursor-grab select-none rounded-lg border p-4 shadow-lg transition-shadow active:cursor-grabbing ${
                    isSelected || isFocused
                      ? 'z-20 border-[#f2c35e] bg-[#1e2536]'
                      : isConclusion
                        ? 'z-10 border-[#d4a84f]/70 bg-[#1a202e]'
                        : 'z-10 border-[var(--border-subtle)] bg-[#141823]'
                  }`}
                >
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="text-base font-semibold leading-snug text-[#f4ede0]">
                      {fact.title}
                    </h3>
                  </div>
                  <p class="mt-2 text-sm leading-relaxed text-[#dad2c3]">{fact.summary}</p>
                  {linkedQuest && (
                    <button
                      type="button"
                      onClick={() => gameStore.openJournal('spuren', linkedQuest.id)}
                      class="mt-2 block w-full truncate rounded border border-[var(--border-subtle)] bg-[#10141e] px-2.5 py-1.5 text-left text-[11px] font-medium text-[#d4a84f] hover:border-[#d4a84f]"
                    >
                      Hängt an Quest: {linkedQuest.title}
                    </button>
                  )}
                  <div class="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[#b5ac9c]">
                    <span>
                      {known.anchored || fact.decayLoops === 0
                        ? 'Verankert'
                        : `Verblasst: ${known.stability} Schl.`}
                    </span>
                    <div class="flex items-center gap-1.5">
                      {!known.anchored && fact.anchorable && (
                        <button
                          type="button"
                          onClick={() => gameStore.anchorFact(factId)}
                          class="min-h-[44px] rounded border border-[var(--border-brass)] px-3 py-1.5 text-xs font-medium text-[#f2d388] hover:bg-[#d4a84f]/20"
                        >
                          Ankern
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSelect(factId)}
                        class={`min-h-[44px] rounded px-3 py-1.5 text-xs font-medium ${
                          isSelected
                            ? 'bg-[#d4a84f] text-[#111319]'
                            : 'border border-[var(--border-subtle)] text-[#e8e2d5] hover:border-[#d4a84f]'
                        }`}
                      >
                        {isSelected ? 'Gewählt' : 'Wählen'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
