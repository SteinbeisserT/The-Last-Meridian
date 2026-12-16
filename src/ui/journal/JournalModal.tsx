import { useRef } from 'preact/hooks';
import { gameStore, type JournalTabId } from '../../core/store';
import type { GameState } from '../../core/types';
import { EndenTab } from './EndenTab';
import { FadenTab } from './FadenTab';
import { HeuteTab } from './HeuteTab';
import { MenschenTab } from './MenschenTab';
import { SpurenTab } from './SpurenTab';

interface JournalModalProps {
  state: GameState;
}

const TABS: Array<{ id: JournalTabId; label: string }> = [
  { id: 'faden', label: 'Faden' },
  { id: 'spuren', label: 'Spuren' },
  { id: 'heute', label: 'Heute' },
  { id: 'menschen', label: 'Menschen' },
  { id: 'enden', label: 'Enden' },
];

export function JournalModal({ state }: JournalModalProps) {
  const activeTab = gameStore.getActiveJournalTab();
  const focusedQuestId = gameStore.getFocusedQuestId();
  const derivedQuests = gameStore.getDerivedQuests();
  const timeline = gameStore.getDayPlan();
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const switchByDelta = (delta: number) => {
    const idx = TABS.findIndex((t) => t.id === activeTab);
    const nextIdx = (idx + delta + TABS.length) % TABS.length;
    gameStore.setJournalTab(TABS[nextIdx].id);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      switchByDelta(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      switchByDelta(1);
    } else if (/^[1-5]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      if (TABS[idx]) {
        gameStore.setJournalTab(TABS[idx].id);
      }
    }
  };

  const handlePointerDown = (e: PointerEvent) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: PointerEvent) => {
    if (!swipeStartRef.current) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 65 && Math.abs(dy) < 42) {
      switchByDelta(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div
      class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/84 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-title"
      onKeyDown={handleKeyDown}
    >
      <div class="flex max-h-[90dvh] w-full max-w-5xl flex-col rounded-xl border border-[var(--border-brass)] bg-[#0f1219] shadow-2xl">
        {/* Header & 5 Accessible Tabs */}
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div class="flex items-center gap-3">
            <h2 id="journal-title" class="font-display text-2xl font-bold text-[#f4ede0]">
              Journal
            </h2>
            <button
              type="button"
              onClick={() => gameStore.setModal('recap')}
              class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-2 text-xs font-medium text-[#cfc7b8] hover:text-[#f4ede0]"
            >
              Was bisher geschah
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-2" role="tablist" aria-label="Journal-Reiter">
            {TABS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeTab === item.id}
                onClick={() => gameStore.setJournalTab(item.id)}
                class={`min-h-[48px] rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTab === item.id
                    ? 'bg-[#d4a84f] text-[#111319]'
                    : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5] hover:border-[#d4a84f]/60'
                }`}
              >
                <span class="mr-1 opacity-65">{idx + 1}.</span>
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => gameStore.setModal(null)}
              class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-4 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
            >
              Schließen
            </button>
          </div>
        </div>

        {/* Swipeable Content Body */}
        <div
          role="tabpanel"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          class="flex-1 overflow-y-auto p-5 sm:p-6"
        >
          {activeTab === 'faden' && (
            <FadenTab state={state} derivedQuests={derivedQuests} />
          )}
          {activeTab === 'spuren' && (
            <SpurenTab
              state={state}
              derivedQuests={derivedQuests}
              focusedQuestId={focusedQuestId}
            />
          )}
          {activeTab === 'heute' && (
            <HeuteTab state={state} derivedQuests={derivedQuests} timeline={timeline} />
          )}
          {activeTab === 'menschen' && (
            <MenschenTab state={state} derivedQuests={derivedQuests} />
          )}
          {activeTab === 'enden' && (
            <EndenTab state={state} derivedQuests={derivedQuests} />
          )}
        </div>
      </div>
    </div>
  );
}
