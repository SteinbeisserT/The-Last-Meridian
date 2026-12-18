import { gameStore, WORLD_INDEX, type ActiveModal } from '../core/store';
import { formatGameTime, getDayPhaseLabel, getDreadLevel } from '../core/time';
import type { GameState } from '../core/types';
import { fullscreenManager, type FullscreenState } from '../systems/fullscreen';

interface HudBarProps {
  state: GameState;
  activeModal: ActiveModal;
  fullscreen: FullscreenState;
}

export function HudBar({ state, activeModal, fullscreen }: HudBarProps) {
  const district = WORLD_INDEX.districtsById[state.run.currentDistrictId];
  const location = WORLD_INDEX.locationsById[state.run.currentLocationId];
  const timeStr = formatGameTime(state.run.minutesOfDay);
  const phaseLabel = getDayPhaseLabel(state.run.minutesOfDay);
  const dread = getDreadLevel(state.run.minutesOfDay);
  const anchorsLeft = state.run.anchorChargesMaxPerLoop - state.run.anchorChargesUsedToday;
  const trueLoopKnown = Boolean(state.meta.knownFacts['F063']);
  const displayLoop = trueLoopKnown ? 1213 + state.meta.loopCount - 1 : state.meta.loopCount;

  const toggleModal = (m: ActiveModal) => {
    gameStore.setModal(activeModal === m ? null : m);
  };

  const handleFullscreenClick = async () => {
    const res = await fullscreenManager.toggle();
    if (res.mode === 'zen' && res.iosHint) {
      gameStore.pushToast(
        'Kino-Modus aktiv',
        'Tipp für iPad: Über „Teilen → Zum Home-Bildschirm“ startet Meridian randlos ohne Safari-Leiste.',
        'clue',
      );
    }
  };

  return (
    <header
      style={{
        paddingTop: 'max(0.5rem, var(--safe-top))',
        paddingLeft: 'max(1rem, var(--safe-left))',
        paddingRight: 'max(1rem, var(--safe-right))',
      }}
      class="relative z-20 border-b border-[var(--border-subtle)] bg-[#0d0f14]/92 pb-2.5"
    >
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        {/* Zone 1: Location & Loop identity */}
        <div class="min-w-0">
          <div class="font-display truncate text-lg font-bold text-[#f4ede0]">
            {location?.name ?? 'Meridian'}
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs text-[#b5ad9c]">
            <span class="truncate">{district?.name}</span>
            <span aria-hidden="true">·</span>
            <span class="whitespace-nowrap">3. Nebelmond, 214</span>
            <span aria-hidden="true">·</span>
            <span
              class={`font-mono-tabular whitespace-nowrap ${trueLoopKnown ? 'text-[#e38664]' : ''}`}
              title={
                trueLoopKnown
                  ? `Verborgenes Zählwerk: ${displayLoop} (Lauf ${state.meta.loopCount})`
                  : undefined
              }
            >
              Schleife {displayLoop}
            </span>
            <span aria-hidden="true">·</span>
            <span class="font-mono-tabular whitespace-nowrap">Anker: {anchorsLeft}</span>
          </div>
        </div>

        {/* Zone 2: Chronometer & Pause */}
        <div class="flex items-center gap-2.5">
          <div class="text-right">
            <div
              class={`font-mono-tabular text-xl font-semibold tracking-tight ${
                dread > 0.35 ? 'text-[#e37b54]' : 'text-[#d4a84f]'
              }`}
              aria-live="polite"
            >
              {timeStr} Uhr
            </div>
            <div class="text-xs text-[#b5ad9c] whitespace-nowrap">{phaseLabel}</div>
          </div>
          <button
            type="button"
            onClick={() => gameStore.openPauseWatch()}
            class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-1.5 text-xs font-medium text-[#e8e2d5] transition-colors hover:border-[#d4a84f] whitespace-nowrap shrink-0"
            aria-label="Taschenuhr-Pausenmenü öffnen"
            aria-pressed={activeModal === 'pause_watch' || state.run.isPaused}
          >
            {activeModal === 'pause_watch' ? 'Taschenuhr' : 'Pause'}
          </button>
        </div>

        {/* Zone 3: Primary navigation modals & Fullscreen */}
        <nav class="flex flex-wrap items-center gap-2" aria-label="Hauptmenü">
          {(
            [
              { id: 'mind_palace', label: 'Gedankenpalast' },
              { id: 'map', label: 'Stadtkarte' },
              { id: 'journal', label: 'Journal' },
              { id: 'saves', label: 'Speichern' },
              { id: 'settings', label: 'Optionen' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => toggleModal(btn.id)}
              class={`min-h-[44px] sm:min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeModal === btn.id
                  ? 'bg-[#d4a84f] text-[#111319]'
                  : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5] hover:border-[#d4a84f]/60'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => gameStore.openJournal('heute')}
            class={`min-h-[44px] sm:min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeModal === 'journal' && gameStore.getActiveJournalTab() === 'heute'
                ? 'bg-[#d4a84f] text-[#111319]'
                : 'border border-[var(--border-subtle)] bg-[#151922] text-[#e8e2d5] hover:border-[#d4a84f]/60'
            }`}
          >
            Tagesplan
          </button>
          <button
            type="button"
            onClick={() => void handleFullscreenClick()}
            aria-pressed={fullscreen.isActive}
            class={`min-h-[44px] sm:min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              fullscreen.isActive
                ? 'bg-[#d4a84f] text-[#111319]'
                : 'border border-[var(--border-brass)] bg-[#181d28] text-[#f2d388] hover:bg-[#232a38]'
            }`}
          >
            {fullscreen.isActive ? 'Vollbild aus' : 'Vollbild'}
          </button>
        </nav>
      </div>
    </header>
  );
}
