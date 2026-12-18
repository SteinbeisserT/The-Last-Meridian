import { useState } from 'preact/hooks';
import { gameStore, WORLD_INDEX } from '../core/store';
import { formatGameTime } from '../core/time';
import type { GameState } from '../core/types';
import { audioEngine } from '../systems/audioEngine';
import { DialMenuFace, type DialMarkItem } from './DialMenuFace';
import { TickBirdArt } from './TickBirdArt';

interface PauseWatchModalProps {
  state: GameState;
}

export function PauseWatchModal({ state }: PauseWatchModalProps) {
  const [selectedMark, setSelectedMark] = useState<string>('resume');
  const [showTickNote, setShowTickNote] = useState(false);

  const location = WORLD_INDEX.locationsById[state.run.currentLocationId];
  const nextStep = gameStore.getNextQuestSteps(1)[0];

  const marks: DialMarkItem[] = [
    { id: 'resume', hourLabel: '12 Uhr', label: 'Weiter' },
    { id: 'mind_palace', hourLabel: '2 Uhr', label: 'Gedankenpalast' },
    { id: 'journal', hourLabel: '4 Uhr', label: 'Journal' },
    { id: 'map', hourLabel: '6 Uhr', label: 'Karte' },
    { id: 'settings', hourLabel: '8 Uhr', label: 'Optionen' },
    { id: 'main_menu', hourLabel: '10 Uhr', label: 'Hauptmenü' },
  ];

  const handleActivate = (markId: string) => {
    switch (markId) {
      case 'resume':
        gameStore.closePauseWatch();
        break;
      case 'mind_palace':
        gameStore.closePauseWatch();
        gameStore.setModal('mind_palace');
        break;
      case 'journal':
        gameStore.closePauseWatch();
        gameStore.setModal('journal');
        break;
      case 'map':
        gameStore.closePauseWatch();
        gameStore.setModal('map');
        break;
      case 'settings':
        gameStore.closePauseWatch();
        gameStore.setModal('settings');
        break;
      case 'main_menu':
        gameStore.returnToTitleMenu();
        break;
    }
  };

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/78 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-watch-title"
    >
      <div class="animate-pocket-watch-open relative flex max-h-[95dvh] w-full max-w-xl flex-col items-center overflow-y-auto pt-2 pb-4">
        {/* Hinged open brass pocket-watch lid crest */}
        <div class="mb-2 flex w-full max-w-sm flex-col items-center rounded-t-[48px] border border-b-0 border-[#b68443]/75 bg-gradient-to-b from-[#251e15]/95 to-[#17130f]/95 px-6 pt-3 pb-2 text-center shadow-lg">
          <div class="text-[11px] font-medium tracking-[0.18em] text-[#d4a84f] uppercase">
            Taschenuhr · Pause
          </div>
          <h2 id="pause-watch-title" class="font-display text-xl font-bold text-[#f4ede0]">
            {formatGameTime(state.run.minutesOfDay)} Uhr · {location?.name ?? 'Meridian'}
          </h2>
        </div>

        {/* Dial + Perched Tick on the outer watch bezel */}
        <div class="relative flex items-center justify-center">
          <DialMenuFace
            marks={marks}
            activeMarkId={selectedMark}
            onSelectMark={setSelectedMark}
            onActivateMark={handleActivate}
            displayMinutes={state.run.minutesOfDay}
            pendulumMoving={false}
            variant="pocket_watch"
            reduceMotion={state.settings.reduceMotion}
          />

          <button
            type="button"
            onClick={() => {
              audioEngine.playTickWhistle('kurz');
              setShowTickNote((v) => !v);
            }}
            aria-label="Tick auf dem Uhrrand ansprechen"
            aria-expanded={showTickNote}
            class="absolute -top-2 right-1 sm:right-2 z-20 flex min-h-[56px] min-w-[56px] flex-col items-center rounded-xl p-1 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#f2c35e]"
          >
            <TickBirdArt
              perched
              facing="left"
              className="h-16 w-20"
              animated={!state.settings.reduceMotion}
            />
          </button>
        </div>

        {showTickNote && (
          <div class="mt-2 max-w-sm rounded-xl border border-[var(--border-brass)] bg-[#14110e]/95 px-4 py-2.5 text-center text-xs text-[#dfd7c7] shadow-xl">
            <span class="font-semibold text-[#d4a84f]">Tick:</span>{' '}
            {nextStep
              ? `Nächster Faden — ${nextStep.questTitle}.`
              : 'Tippe auf eine Marke oder drücke [Esc], um Meridian fortzusetzen.'}
          </div>
        )}

        <p class="mt-3 text-xs text-[#a59d8d]">
          Welt angehalten · [Esc] schließt die Taschenuhr
        </p>
      </div>
    </div>
  );
}
