import { useEffect, useState } from 'preact/hooks';
import { gameStore, type MainMenuSummary } from '../core/store';
import { formatGameTime } from '../core/time';
import type { GameState, GenderOption } from '../core/types';
import { audioEngine } from '../systems/audioEngine';
import { fullscreenManager, type FullscreenState } from '../systems/fullscreen';
import { DialMenuFace, type DialMarkItem } from './DialMenuFace';
import { TickBirdArt } from './TickBirdArt';

interface TitleScreenProps {
  state: GameState;
  fullscreen: FullscreenState;
}

function getSkyPalette(summary: MainMenuSummary): {
  bgStyle: string;
  horizonTint: string;
  subline: string;
} {
  if (summary.mode === 'true_end') {
    return {
      bgStyle: 'radial-gradient(circle at 68% 44%, #262e3d 0%, #191d26 52%, #131110 100%)',
      horizonTint: '#2b3240',
      subline: '18:01 Uhr · Die Stadt atmet. Zum ersten Mal ist es ruhig.',
    };
  }
  if (summary.mode === 'fresh') {
    return {
      bgStyle: 'radial-gradient(circle at 68% 44%, #252726 0%, #1a1612 56%, #14100d 100%)',
      horizonTint: '#282522',
      subline: '3. Nebelmond, Jahr 214. Ein klarer Morgen über dem Weißmeer.',
    };
  }
  // Interpolate sky mood based on saved loop time (06:00 -> 18:00)
  const mins = summary.minutesOfDay;
  if (mins >= 960) {
    // Late afternoon / approaching 18:00 ember dusk
    return {
      bgStyle: 'radial-gradient(circle at 68% 44%, #351d17 0%, #1e1411 56%, #15100d 100%)',
      horizonTint: '#361f18',
      subline: '3. Nebelmond, Jahr 214. Die letzte Stunde brennt am Horizont.',
    };
  }
  if (mins >= 720) {
    // Noon / brass afternoon
    return {
      bgStyle: 'radial-gradient(circle at 68% 44%, #2d2317 0%, #1b1611 58%, #14100d 100%)',
      horizonTint: '#2a2219',
      subline: '3. Nebelmond, Jahr 214. Noch einmal.',
    };
  }
  return {
    bgStyle: 'radial-gradient(circle at 68% 44%, #242421 0%, #1a1611 58%, #14100d 100%)',
    horizonTint: '#26231e',
    subline: '3. Nebelmond, Jahr 214. Noch einmal.',
  };
}

export function TitleScreen({ state, fullscreen }: TitleScreenProps) {
  const summary = gameStore.getMainMenuSummary();
  const hasResume = summary.mode === 'resume' || summary.mode === 'true_end';
  const defaultMark =
    summary.mode === 'corrupted'
      ? summary.backupSlotsCount > 0
        ? 'saves'
        : 'new_loop'
      : hasResume
        ? 'resume'
        : 'new_loop';

  const [selectedMark, setSelectedMark] = useState<string>(defaultMark);
  const [showNewLoopForm, setShowNewLoopForm] = useState(false);
  const [showCorruptedDialog, setShowCorruptedDialog] = useState(false);
  const [corruptedImportError, setCorruptedImportError] = useState<string | null>(null);
  const [showTickHelp, setShowTickHelp] = useState(false);
  const [zoomingToSix, setZoomingToSix] = useState(false);

  const [name, setName] = useState('Elena');
  const [gender, setGender] = useState<GenderOption>('female');

  const { settings } = state;
  const sky = getSkyPalette(summary);

  // Sync audio mute & background clock ticking (quiet after True Ending 18:01)
  useEffect(() => {
    audioEngine.setClockTickEnabled(summary.mode !== 'true_end');
    audioEngine.updateTime(summary.minutesOfDay);
  }, [summary.mode, summary.minutesOfDay]);

  // Periodically whistle a soft fragment of Lenore's melody in the menu (unless muted or True End)
  useEffect(() => {
    if (settings.muted || summary.mode === 'true_end') return;
    const timer = window.setInterval(() => {
      if (audioEngine.isReady()) {
        audioEngine.playLenoreMelody(true);
      }
    }, 20000);
    return () => window.clearInterval(timer);
  }, [settings.muted, summary.mode]);

  const dialMarks: DialMarkItem[] = [
    {
      id: 'resume',
      hourLabel: '12 Uhr',
      label: 'Fortsetzen',
      corrupted: summary.mode === 'corrupted',
      disabled: !hasResume && summary.mode !== 'corrupted',
      hint:
        summary.mode === 'corrupted'
          ? 'Beschädigter Spielstand'
          : hasResume
            ? `Tag ${summary.day}, ${formatGameTime(summary.minutesOfDay)} Uhr`
            : 'Noch kein Spielstand',
    },
    { id: 'new_loop', hourLabel: '2 Uhr', label: 'Neue Schleife' },
    { id: 'endings', hourLabel: '4 Uhr', label: 'Enden-Galerie' },
    { id: 'options', hourLabel: '6 Uhr', label: 'Optionen' },
    { id: 'saves', hourLabel: '8 Uhr', label: 'Spielstände' },
    { id: 'credits', hourLabel: '10 Uhr', label: 'Mitwirkende' },
  ];

  const handleActivateMark = (markId: string) => {
    audioEngine.unlockAndStart();
    switch (markId) {
      case 'resume':
        if (summary.mode === 'corrupted') {
          audioEngine.playTickWhistle('lang');
          setShowCorruptedDialog(true);
        } else if (hasResume) {
          gameStore.tryResumeAutosave();
        } else {
          setShowNewLoopForm(true);
        }
        break;
      case 'new_loop':
        setShowNewLoopForm(true);
        break;
      case 'endings':
        gameStore.setModal('endings_gallery');
        break;
      case 'options':
        gameStore.setModal('settings');
        break;
      case 'saves':
        gameStore.setModal('saves');
        break;
      case 'credits':
        gameStore.setModal('credits');
        break;
    }
  };

  const handleStartNewLoop = (e: Event) => {
    e.preventDefault();
    audioEngine.unlockAndStart();
    const playerIdentity = { name: name.trim() || 'Elena', gender };
    setShowNewLoopForm(false);

    if (settings.reduceMotion) {
      gameStore.startNewGame(playerIdentity);
      return;
    }

    setZoomingToSix(true);
    window.setTimeout(() => {
      gameStore.startNewGame(playerIdentity);
    }, 420);
  };

  const handleCorruptedImport = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = gameStore.importSave(text);
      if (ok) {
        setCorruptedImportError(null);
        setShowCorruptedDialog(false);
      } else {
        setCorruptedImportError('Diese Datei enthält keinen gültigen Meridian-Spielstand.');
      }
    };
    reader.readAsText(file);
  };

  const handleToggleAudio = () => {
    const nextMuted = !settings.muted;
    if (!nextMuted) {
      audioEngine.unlockAndStart();
    }
    gameStore.updateSettings({ muted: nextMuted });
  };

  const handleToggleFullscreen = async () => {
    const res = await fullscreenManager.toggle();
    if (res.mode === 'zen' && res.iosHint) {
      gameStore.pushToast(
        'Kino-Modus aktiv',
        'Tipp für iPad: Über „Teilen → Zum Home-Bildschirm“ startet Meridian randlos.',
        'clue',
      );
    }
  };

  const handleTapTick = () => {
    audioEngine.unlockAndStart();
    audioEngine.playTickWhistle('kurz');
    setShowTickHelp((v) => !v);
  };

  const memoryPct = Math.round(summary.memoryRatio * 100);

  return (
    <main
      style={{
        background: sky.bgStyle,
        paddingTop: 'max(1rem, var(--safe-top))',
        paddingBottom: 'max(1rem, var(--safe-bottom))',
        paddingLeft: 'max(1.25rem, var(--safe-left))',
        paddingRight: 'max(1.25rem, var(--safe-right))',
      }}
      class="relative z-10 flex min-h-dvh w-full flex-col justify-between overflow-x-hidden"
    >
      {/* Distant sky dust & subtle Meridian skyline silhouette along bottom edge */}
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        class="pointer-events-none fixed right-0 bottom-0 left-0 h-32 w-full opacity-70"
        aria-hidden="true"
      >
        <path
          d="M0 165 Q360 120 720 142 T1440 160 L1440 240 L0 240 Z"
          fill={sky.horizonTint}
          opacity="0.55"
        />
        {/* Left district roofs */}
        <path
          d="M0 240 V192 H42 V168 H88 V192 H134 V178 H196 V150 H242 V190 H290 V240 Z"
          fill="#0c0a08"
        />
        {/* Right district roofs */}
        <path
          d="M1080 240 V190 H1136 V164 H1184 V188 H1238 V152 H1292 V186 H1350 V172 H1440 V240 Z"
          fill="#0c0a08"
        />
        {/* Faint mist drift layer */}
        <ellipse cx="720" cy="218" rx="680" ry="38" fill="#1e1b17" opacity="0.45" />
      </svg>

      {/* Top-right Controls outside iPad edge-gesture margins */}
      <div class="relative z-20 flex items-center justify-end gap-2.5 pr-1 sm:pr-4">
        <button
          type="button"
          onClick={() => void handleToggleFullscreen()}
          aria-pressed={fullscreen.isActive}
          class="min-h-[48px] rounded-full border border-[#b68443]/70 bg-[#1b1611]/90 px-4 py-2 text-xs font-medium text-[#f4ede0] transition-colors hover:border-[#e6be6a]"
        >
          {fullscreen.isActive ? 'Vollbild aus' : 'Vollbild'}
        </button>
        <button
          type="button"
          onClick={handleToggleAudio}
          aria-pressed={!settings.muted}
          class="min-h-[48px] rounded-full border border-[#b68443]/70 bg-[#1b1611]/90 px-4 py-2 text-xs font-medium text-[#f4ede0] transition-colors hover:border-[#e6be6a]"
        >
          {settings.muted ? 'Stumm' : 'Ton an'}
        </button>
      </div>

      {/* Main Responsive Stage: Portrait puts title above dial; Landscape splits left & right */}
      <div class="relative z-10 mx-auto my-auto grid w-full max-w-6xl items-center gap-6 py-2 md:landscape:grid-cols-[minmax(280px,390px)_1fr] md:landscape:gap-8">
        {/* Left / Top Identity + Save Card */}
        <div class="flex flex-col items-center text-center md:landscape:items-start md:landscape:text-left">
          <h1 class="font-display text-4xl leading-[1.02] font-bold tracking-tight text-[#f4ede0] sm:text-5xl md:landscape:text-6xl">
            Die Letzte
            <br />
            Stunde von
            <br />
            <span class="text-[#d4a84f]">Meridian</span>
          </h1>
          <p class="mt-3 max-w-md text-sm leading-relaxed text-[#b8b0a0] sm:text-base">
            {sky.subline}
          </p>

          {/* Left 'Zuletzt gespielt' Box (visible below dial in portrait, below title in landscape) */}
          <section
            aria-label="Zuletzt gespielt"
            class="mt-6 hidden w-full max-w-[330px] rounded-2xl border border-[#b68443]/60 bg-[#1a1510]/90 p-5 text-left md:landscape:block"
          >
            <div class="text-xs font-medium text-[#9f9687]">Zuletzt gespielt</div>
            {summary.mode === 'fresh' ? (
              <>
                <div class="font-display mt-1 text-2xl font-bold text-[#f4ede0]">
                  Noch keine Schleife
                </div>
                <div class="mt-1 text-sm text-[#c6beae]">06:00 Uhr, Atelier „Zur Letzten Stunde“</div>
              </>
            ) : summary.mode === 'corrupted' ? (
              <>
                <div class="font-display mt-1 text-2xl font-bold text-[#e38664]">
                  Spielstand beschädigt
                </div>
                <div class="mt-1 text-sm text-[#c6beae]">
                  Importiere eine Sicherung oder öffne Spielstände.
                </div>
              </>
            ) : (
              <>
                <div class="font-display mt-1 text-2xl font-bold text-[#f4ede0]">
                  Tag {summary.day}, Akt {summary.act}
                </div>
                <div class="mt-1 text-sm text-[#c6beae]">
                  {formatGameTime(summary.minutesOfDay)}, {summary.locationName}
                </div>
              </>
            )}

            <div class="mt-4 flex items-center gap-3">
              <span class="text-xs font-medium text-[#9f9687]">Erinnerung</span>
              <div
                class="h-2.5 flex-1 overflow-hidden rounded-full bg-[#382f27]"
                role="progressbar"
                aria-label={`Erinnerung erhalten: ${memoryPct} Prozent`}
                aria-valuenow={memoryPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  class="h-full rounded-full bg-[#3fa7a0] transition-all duration-300"
                  style={{ width: `${memoryPct}%` }}
                />
              </div>
              <span class="font-mono-tabular text-xs text-[#9f9687]">{memoryPct}%</span>
            </div>
          </section>
        </div>

        {/* Center-Right Chronarch Dial + Perched Tick */}
        <div class="relative flex flex-col items-center justify-center">
          <div class="relative flex items-center justify-center">
            <DialMenuFace
              marks={dialMarks}
              activeMarkId={selectedMark}
              onSelectMark={setSelectedMark}
              onActivateMark={handleActivateMark}
              displayMinutes={summary.minutesOfDay}
              pendulumMoving={summary.mode !== 'true_end'}
              zoomingToSix={zoomingToSix}
              variant="chronarch"
              reduceMotion={settings.reduceMotion}
            />

            {/* Tick Sparrow sitting bottom-right on Desktop/Landscape */}
            <div class="hidden md:landscape:flex absolute right-[-16px] bottom-10 flex-col items-center">
              <button
                type="button"
                onClick={handleTapTick}
                aria-label="Tick fragen: Steuerung erklären"
                aria-expanded={showTickHelp}
                class="group flex min-h-[56px] min-w-[56px] flex-col items-center rounded-xl p-1.5 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[#f2c35e]"
              >
                <TickBirdArt className="h-20 w-24" animated={!settings.reduceMotion} />
                <span class="text-xs font-medium text-[#9f9687] group-hover:text-[#d4a84f]">
                  Tick
                </span>
              </button>
            </div>
          </div>

          {/* Portrait-only compact row for Save Card + Tick below the dial */}
          <div class="mt-4 flex w-full max-w-md flex-wrap items-center justify-center gap-4 md:landscape:hidden">
            <section
              aria-label="Zuletzt gespielt"
              class="min-w-[230px] flex-1 rounded-2xl border border-[#b68443]/60 bg-[#1a1510]/90 p-4 text-left"
            >
              <div class="text-xs font-medium text-[#9f9687]">Zuletzt gespielt</div>
              <div class="font-display mt-0.5 text-xl font-bold text-[#f4ede0]">
                {summary.mode === 'fresh'
                  ? 'Noch keine Schleife'
                  : summary.mode === 'corrupted'
                    ? 'Spielstand beschädigt'
                    : `Tag ${summary.day}, Akt ${summary.act}`}
              </div>
              <div class="text-xs text-[#c6beae]">
                {summary.mode === 'fresh'
                  ? '06:00, Atelier'
                  : summary.mode === 'corrupted'
                    ? 'Import oder Backup nötig'
                    : `${formatGameTime(summary.minutesOfDay)}, ${summary.locationName}`}
              </div>
              <div class="mt-3 flex items-center gap-2.5">
                <span class="text-xs text-[#9f9687]">Erinnerung</span>
                <div class="h-2 flex-1 overflow-hidden rounded-full bg-[#382f27]">
                  <div
                    class="h-full rounded-full bg-[#3fa7a0]"
                    style={{ width: `${memoryPct}%` }}
                  />
                </div>
              </div>
            </section>

            <button
              type="button"
              onClick={handleTapTick}
              aria-label="Tick fragen: Steuerung erklären"
              aria-expanded={showTickHelp}
              class="flex min-h-[56px] min-w-[56px] flex-col items-center rounded-xl border border-transparent p-1.5 hover:border-[#b68443]/40"
            >
              <TickBirdArt className="h-16 w-20" animated={!settings.reduceMotion} />
              <span class="text-xs font-medium text-[#9f9687]">Tick</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Diegetic Prompt */}
      <footer class="relative z-10 pb-1 text-center text-xs text-[#9f9687]">
        Tippe oder ziehe den Zeiger auf eine Stundenmarke
      </footer>

      {/* Tick Controls Explanation Bubble */}
      {showTickHelp && (
        <div
          role="dialog"
          aria-label="Tastatur- und Touch-Steuerung"
          class="fixed right-4 bottom-16 z-30 w-full max-w-sm rounded-xl border border-[var(--border-brass)] bg-[#14110e]/96 p-4 text-left shadow-2xl"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-xs font-semibold tracking-wider text-[#d4a84f] uppercase">
                Tick · [kurzes Pfeifen]
              </div>
              <h2 class="font-display mt-0.5 text-lg font-bold text-[#f4ede0]">
                So bewegt sich Meridian
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowTickHelp(false)}
              aria-label="Steuerungshinweis schließen"
              class="min-h-[44px] min-w-[44px] rounded-lg text-sm font-bold text-[#9f9687] hover:text-[#f4ede0]"
            >
              ×
            </button>
          </div>
          <p class="mt-2 text-xs leading-relaxed text-[#d7cfbe]">
            <strong class="text-[#f4ede0]">Zifferblatt:</strong> Finger über die Uhr ziehen bewegt den
            Zeiger und spielt Lenores Töne; Tippen bestätigt.
          </p>
          <p class="mt-1.5 text-xs leading-relaxed text-[#d7cfbe]">
            <strong class="text-[#f4ede0]">Tastatur & Maus:</strong> WASD/Pfeile oder Klick zum Gehen ·
            Ziehen für Kamera · [E] Interagieren · [Esc] Taschenuhr · [G] Gedankenpalast · [K] Karte
          </p>
          <p class="mt-1.5 text-xs leading-relaxed text-[#d7cfbe]">
            <strong class="text-[#f4ede0]">iPad & Touch:</strong> Linker Stick zum Gehen · 1 Finger Kamera ·
            2 Finger Zoom · Tippen zum Untersuchen.
          </p>
        </div>
      )}

      {/* Corrupted Autosave Recovery Dialog */}
      {showCorruptedDialog && (
        <div
          class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="corrupted-title"
        >
          <div class="w-full max-w-md rounded-xl border border-[#d96b43]/70 bg-[#121012] p-6 shadow-2xl">
            <div class="text-xs font-semibold tracking-wider text-[#e38664] uppercase">
              Tick · [langes Pfeifen]
            </div>
            <h2 id="corrupted-title" class="font-display mt-1 text-2xl font-bold text-[#f4ede0]">
              Der Spielstand ist beschädigt
            </h2>
            <p class="mt-2 text-sm leading-relaxed text-[#cfc6b7]">
              Die Zahnräder des Autosaves greifen nicht mehr sauber ineinander. Du kannst eine
              gesicherte JSON-Datei importieren{summary.backupSlotsCount > 0 ? ', ein Backup laden' : ''} oder mit
              einer neuen Schleife beginnen.
            </p>

            <div class="mt-5 flex flex-col gap-2.5">
              <label class="flex min-h-[48px] cursor-pointer items-center justify-center rounded-lg bg-[#d4a84f] px-4 py-2 text-sm font-semibold text-[#111319] hover:bg-[#e3b962]">
                JSON-Spielstand importieren
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleCorruptedImport}
                  class="sr-only"
                />
              </label>

              {summary.backupSlotsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCorruptedDialog(false);
                    gameStore.setModal('saves');
                  }}
                  class="min-h-[48px] rounded-lg border border-[var(--border-brass)] bg-[#1b1815] px-4 py-2 text-sm font-medium text-[#f4ede0] hover:bg-[#26211c]"
                >
                  Backup-Spielstände öffnen ({summary.backupSlotsCount})
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowCorruptedDialog(false);
                  setShowNewLoopForm(true);
                }}
                class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#171615] px-4 py-2 text-sm font-medium text-[#cfc6b7] hover:text-[#f4ede0]"
              >
                Neue Schleife beginnen
              </button>

              <button
                type="button"
                onClick={() => setShowCorruptedDialog(false)}
                class="min-h-[44px] text-xs text-[#9f9687] hover:text-[#f4ede0]"
              >
                Abbrechen
              </button>
            </div>
            {corruptedImportError && (
              <p class="mt-3 text-xs text-[#e38664]">{corruptedImportError}</p>
            )}
          </div>
        </div>
      )}

      {/* New Loop Identity Selection Modal */}
      {showNewLoopForm && (
        <div
          class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-loop-title"
        >
          <div class="w-full max-w-lg rounded-xl border border-[var(--border-brass)] bg-[#12100e] p-6 shadow-2xl">
            <div class="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <p class="text-xs tracking-[0.16em] text-[#d4a84f] uppercase">
                  6:00 Uhr · Atelier „Zur Letzten Stunde“
                </p>
                <h2 id="new-loop-title" class="font-display mt-1 text-2xl font-bold text-[#f4ede0]">
                  Neue Schleife beginnen
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewLoopForm(false)}
                class="min-h-[44px] rounded-lg border border-[var(--border-subtle)] px-3 text-xs text-[#b5ad9c] hover:text-[#f4ede0]"
              >
                Zurück
              </button>
            </div>

            <p class="mt-3 text-sm leading-relaxed text-[#c6beae]">
              Um Punkt 18:00 Uhr stürzt Meridian in das Weißmeer. Wähle deinen Namen und deine
              Anrede, bevor du im Prolog mit Tick erwacht.
            </p>

            <form onSubmit={handleStartNewLoop} class="mt-5 space-y-5">
              <label class="block">
                <span class="block text-sm font-medium text-[#e8e2d5]">Name der Figur</span>
                <input
                  type="text"
                  maxLength={28}
                  value={name}
                  onInput={(e) => setName((e.target as HTMLInputElement).value)}
                  placeholder="z. B. Elena, Tarin, Clara..."
                  class="mt-2 w-full rounded-lg border border-[var(--border-subtle)] bg-[#1a1714] px-4 py-2.5 text-base text-[#f4ede0] placeholder:text-[#7c7669] focus:border-[#d4a84f] focus:outline-none"
                />
              </label>

              <div>
                <span class="block text-sm font-medium text-[#e8e2d5]">Titel & Pronomen</span>
                <div class="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Geschlecht">
                  {(
                    [
                      { id: 'female', label: 'Uhrmacherin' },
                      { id: 'male', label: 'Uhrmacher' },
                      { id: 'nonbinary', label: 'Neutral' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={gender === opt.id}
                      onClick={() => setGender(opt.id)}
                      class={`min-h-[48px] rounded-lg border px-2 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                        gender === opt.id
                          ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f5eedc]'
                          : 'border-[var(--border-subtle)] bg-[#1a1714] text-[#b5ad9c] hover:text-[#f4ede0]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                class="min-h-[48px] w-full rounded-lg bg-[#d4a84f] px-6 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962]"
              >
                Schleife 1 beginnen
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
