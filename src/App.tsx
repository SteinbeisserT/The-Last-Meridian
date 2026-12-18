import { useEffect, useState } from 'preact/hooks';
import { gameStore } from './core/store';
import { CUTSCENE_SCRIPTS } from './data/cutscenes';
import { MeridianCanvas, type MeridianCanvasHandle } from './render/MeridianCanvas';
import { audioEngine } from './systems/audioEngine';
import { fullscreenManager, type FullscreenState } from './systems/fullscreen';
import { CreditsModal } from './ui/CreditsModal';
import { DebugOverlay } from './ui/DebugOverlay';
import { DialogOverlay } from './ui/DialogOverlay';
import { EndingModal } from './ui/EndingModal';
import { EndingsGalleryModal } from './ui/EndingsGalleryModal';
import { HudBar } from './ui/HudBar';
import { JournalModal } from './ui/journal/JournalModal';
import { LocationPanel } from './ui/LocationPanel';
import { LoopResetModal } from './ui/LoopResetModal';
import { MapModal } from './ui/MapModal';
import { MindPalaceModal } from './ui/MindPalaceModal';
import { Minimap } from './ui/Minimap';
import { PauseWatchModal } from './ui/PauseWatchModal';
import { PrologueOverlay } from './ui/PrologueOverlay';
import { RecapModal } from './ui/RecapModal';
import { SaveLoadModal } from './ui/SaveLoadModal';
import { SettingsModal } from './ui/SettingsModal';
import { TickHintWidget } from './ui/TickHintWidget';
import { TitleScreen } from './ui/TitleScreen';
import { ToastStack } from './ui/ToastStack';

export default function App() {
  const [, setTick] = useState(0);
  const [canvasHandle, setCanvasHandle] = useState<MeridianCanvasHandle | null>(null);
  const [fsState, setFsState] = useState<FullscreenState>(() => fullscreenManager.getState());

  useEffect(() => {
    const unsubStore = gameStore.subscribe(() => setTick((t) => t + 1));
    const unsubFs = fullscreenManager.subscribe(setFsState);

    const handlePointerUnlock = () => {
      if (gameStore.getState().meta.hasStarted) {
        audioEngine.unlockAndStart();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      const state = gameStore.getState();

      if (e.key === 'Escape') {
        if (!state.meta.hasStarted) {
          if (gameStore.getActiveModal()) {
            gameStore.setModal(null);
          }
          return;
        }
        if (gameStore.getActiveDialog()) {
          gameStore.closeDialog();
        } else if (gameStore.getActiveModal() === 'pause_watch') {
          gameStore.closePauseWatch();
        } else if (gameStore.getActiveModal()) {
          gameStore.setModal(null);
        } else if (gameStore.getActiveTickHint()) {
          gameStore.dismissTickHint();
        } else if (fullscreenManager.getState().isZenMode) {
          fullscreenManager.exitZen();
        } else {
          gameStore.openPauseWatch();
        }
        return;
      }

      if (!state.meta.hasStarted) return;
      if (gameStore.getActiveDialog()) return;

      switch (e.key.toLowerCase()) {
        case 'g':
          gameStore.setModal(gameStore.getActiveModal() === 'mind_palace' ? null : 'mind_palace');
          break;
        case 'k':
          gameStore.setModal(gameStore.getActiveModal() === 'map' ? null : 'map');
          break;
        case 'j':
          gameStore.setModal(gameStore.getActiveModal() === 'journal' ? null : 'journal');
          break;
        case 't':
          if (
            gameStore.getActiveModal() === 'journal' &&
            gameStore.getActiveJournalTab() === 'heute'
          ) {
            gameStore.setModal(null);
          } else {
            gameStore.openJournal('heute');
          }
          break;
        case 'h':
          if (!gameStore.getActiveModal()) {
            gameStore.requestTickHint();
          }
          break;
        case ' ':
          e.preventDefault();
          gameStore.togglePause();
          break;
      }
    };

    window.addEventListener('pointerdown', handlePointerUnlock, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unsubStore();
      unsubFs();
      window.removeEventListener('pointerdown', handlePointerUnlock);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const state = gameStore.getState();
  const activeModal = gameStore.getActiveModal();
  const activeDialog = gameStore.getActiveDialog();
  const toasts = gameStore.getToasts();
  const catastrophePending = gameStore.isCatastrophePending();
  const nearbyFocus = gameStore.getNearbyFocus();
  const trackedNpcId = gameStore.getTrackedNpcId();
  const activeTickHint = gameStore.getActiveTickHint();
  const inPrologueCutscene =
    state.meta.hasStarted &&
    !state.meta.prologue.completed &&
    state.meta.prologue.currentBeat !== 'P4' &&
    state.meta.prologue.currentBeat !== 'done';

  useEffect(() => {
    if (!canvasHandle) return;
    if (catastrophePending) {
      const catStep = CUTSCENE_SCRIPTS.catastrophe_1800.steps[0];
      canvasHandle.setCutsceneOverride({
        cameraPos: catStep.cameraPos ?? [-40, 48, 88],
        cameraLookAt: catStep.cameraLookAt ?? [0, 320, 0],
        orbitYawOffset: 0,
        atmospherePreset: 'whiteout',
        allowFreeLook: false,
      });
    } else if (!inPrologueCutscene) {
      canvasHandle.setCutsceneOverride(null);
    }
  }, [catastrophePending, inPrologueCutscene, canvasHandle]);

  return (
    <div class="relative min-h-dvh w-full overflow-x-hidden">
      <MeridianCanvas onReady={setCanvasHandle} />
      <ToastStack toasts={toasts} />

      {!state.meta.hasStarted ? (
        <TitleScreen state={state} fullscreen={fsState} />
      ) : (
        <>
          {!inPrologueCutscene &&
            (!fsState.isZenMode ? (
              <HudBar state={state} activeModal={activeModal} fullscreen={fsState} />
            ) : (
              <button
                type="button"
                onClick={() => fullscreenManager.exitZen()}
                style={{
                  top: 'max(0.75rem, var(--safe-top))',
                  right: 'max(0.75rem, var(--safe-right))',
                }}
                class="fixed z-30 min-h-[44px] rounded-lg border border-[var(--border-brass)] bg-[#0d0f14]/90 px-3.5 py-2 text-xs font-medium text-[#f2d388] shadow-lg hover:bg-[#181d28]"
              >
                Vollbild beenden
              </button>
            ))}

          <DebugOverlay />

          {!state.meta.prologue.completed && (
            <PrologueOverlay
              state={state}
              canvasHandle={canvasHandle}
              hasActiveModal={activeModal !== null || activeDialog !== null}
            />
          )}

          {catastrophePending && (
            <div
              class="fixed inset-0 z-50 flex items-center justify-center bg-[#330d0b]/68 p-6 text-center"
              role="alert"
            >
              <div class="max-w-lg rounded-xl border border-[#d96b43] bg-[#130b0d]/95 p-7 shadow-2xl">
                <p class="font-mono-tabular text-sm tracking-[0.2em] text-[#e37b54]">18:00 UHR</p>
                <h2 class="font-display mt-2 text-3xl font-bold text-[#f7ece4]">
                  Der Chronarch schlägt zwölfmal
                </h2>
                <p class="mt-2 text-sm text-[#dec5bc]">
                  Die Anker lösen sich. Meridian sinkt in das Nebelmeer...
                </p>
              </div>
            </div>
          )}

          {!inPrologueCutscene &&
            state.meta.prologue.completed &&
            !activeModal &&
            !activeDialog &&
            !catastrophePending && (
              <>
                <Minimap state={state} canvasHandle={canvasHandle} isZenMode={fsState.isZenMode} />
                <LocationPanel
                  state={state}
                  nearbyFocus={nearbyFocus}
                  trackedNpcId={trackedNpcId}
                  canvasHandle={canvasHandle}
                  isTouchEnvironment={fsState.isTouchEnvironment}
                />
                <TickHintWidget state={state} activeHint={activeTickHint} />
              </>
            )}

          {activeDialog && <DialogOverlay session={activeDialog} state={state} />}
          {activeModal === 'mind_palace' && <MindPalaceModal state={state} />}
          {activeModal === 'map' && <MapModal state={state} canvasHandle={canvasHandle} />}
          {activeModal === 'journal' && <JournalModal state={state} />}
          {activeModal === 'recap' && <RecapModal state={state} />}
          {activeModal === 'pause_watch' && <PauseWatchModal state={state} />}
          {activeModal === 'loop_reset' && <LoopResetModal state={state} />}
          {activeModal === 'ending' && <EndingModal state={state} />}
        </>
      )}

      {/* Modals shared between Main Menu Zifferblatt and Gameplay */}
      {activeModal === 'saves' && <SaveLoadModal />}
      {activeModal === 'settings' && <SettingsModal state={state} />}
      {activeModal === 'endings_gallery' && <EndingsGalleryModal state={state} />}
      {activeModal === 'credits' && <CreditsModal />}
    </div>
  );
}
