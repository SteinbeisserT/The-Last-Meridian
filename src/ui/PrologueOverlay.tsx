import { useEffect, useRef, useState } from 'preact/hooks';
import {
  advanceCutsceneWaitpoint,
  consumeStepAudioCue,
  createCutscenePlayback,
  getEffectiveStepDuration,
  stepCutscenePlayback,
  type AtmospherePreset,
  type CutsceneAudioCue,
  type CutscenePlaybackState,
  type CutsceneScript,
} from '../core/cutscene';
import type { GuidanceMode } from '../core/quests';
import { gameStore } from '../core/store';
import type { GameState } from '../core/types';
import { CUTSCENE_SCRIPTS } from '../data/cutscenes';
import type { MeridianCanvasHandle } from '../render/MeridianCanvas';
import { audioEngine } from '../systems/audioEngine';
import { TickBirdArt } from './TickBirdArt';

interface PrologueOverlayProps {
  state: GameState;
  canvasHandle: MeridianCanvasHandle | null;
  hasActiveModal: boolean;
}

const P2_ITEMS = [
  {
    id: 'p2_glied',
    title: 'Das Siebte Glied',
    tag: 'Materialprobe',
    note: 'Grauzinn statt reinem Eisen im Tragebolzen. An den Kanten schimmert ein feiner Haar-Riss.',
  },
  {
    id: 'p2_halterung',
    title: 'Die verbolzte Halterung',
    tag: 'Spannwinkel',
    note: 'Die Spannbolzen sitzen schief gegen die Kette – bei voller Last schlägt jeder Stoß direkt auf das Glied.',
  },
  {
    id: 'p2_messuhr',
    title: 'Marrens Messuhr',
    tag: 'Lastanzeige',
    note: 'Der Zeiger zittert am roten Anschlag. Die Tragsicherheit liegt unter dem geforderten Maß.',
  },
] as const;

const GUIDANCE_CHOICES: Array<{ id: GuidanceMode; title: string; detail: string }> = [
  {
    id: 'explorer',
    title: 'Entdecker',
    detail: 'Ohne Weltmarker oder Kartenzeiten – du liest die Stadt allein.',
  },
  {
    id: 'standard',
    title: 'Standard (Empfohlen)',
    detail: 'Leise Hinweise, Tagesplan-Erinnerungen und Tick auf Knopfdruck.',
  },
  {
    id: 'guided',
    title: 'Geführt',
    detail: 'Aktive Wegführung, Zeit-Chips auf der Karte und klarere Schritt-Hilfen.',
  },
];

function triggerCutsceneAudio(cue: CutsceneAudioCue): void {
  if (cue === 'tick_pulse') {
    audioEngine.playTickWhistle('kurz');
  } else if (cue === 'melody_full') {
    audioEngine.playLenoreMelody(false);
  } else if (cue === 'melody_fragment') {
    audioEngine.playLenoreMelody(true);
  } else if (cue === 'bell_1800') {
    audioEngine.playCatastropheBell();
  } else if (cue === 'tinnitus') {
    audioEngine.playTinnitusCut();
  }
}

function getAtmosphereScrimStyle(preset: AtmospherePreset): string {
  if (preset === 'sepia_211') {
    return 'radial-gradient(circle at 50% 45%, rgba(160,110,48,0.12) 0%, rgba(36,22,10,0.44) 100%)';
  }
  if (preset === 'dusk_1759') {
    return 'radial-gradient(circle at 50% 45%, rgba(217,107,67,0.08) 0%, rgba(38,14,12,0.45) 100%)';
  }
  if (preset === 'whiteout') {
    return 'radial-gradient(circle at 50% 50%, rgba(246,242,232,0.52) 0%, rgba(220,214,202,0.28) 100%)';
  }
  if (preset === 'cold_start') {
    return 'radial-gradient(circle at 50% 45%, rgba(145,176,214,0.08) 0%, rgba(12,18,28,0.42) 100%)';
  }
  return 'radial-gradient(circle at 50% 50%, transparent 55%, rgba(7,9,14,0.46) 100%)';
}

function P2InspectIcon({ itemId }: { itemId: (typeof P2_ITEMS)[number]['id'] }) {
  if (itemId === 'p2_glied') {
    return (
      <svg viewBox="0 0 24 24" class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="6" y="3" width="12" height="18" rx="6" />
        <path d="M9 10l3 2 3-3" />
      </svg>
    );
  }
  if (itemId === 'p2_halterung') {
    return (
      <svg viewBox="0 0 24 24" class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M4 17h16M7 17V9l5-3 5 3v8" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 12l4-3M8 15h8" />
    </svg>
  );
}

export function PrologueOverlay({
  state,
  canvasHandle,
  hasActiveModal,
}: PrologueOverlayProps) {
  const { prologue } = state.meta;
  const beat = prologue.currentBeat;

  // Lightweight React state synced ONLY on discrete step / input-gate / finish transitions (zero 10Hz diffs!)
  const [uiPlayback, setUiPlayback] = useState<CutscenePlaybackState | null>(null);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [shortMode, setShortMode] = useState(() => prologue.skippedCutscenes.length > 0);
  const [windProgress, setWindProgress] = useState(0);
  const [selectedMode, setSelectedMode] = useState<GuidanceMode>(state.meta.guidanceMode);

  const dialLastAngleRef = useRef<number | null>(null);
  const scriptRef = useRef<CutsceneScript | null>(null);
  const playbackRef = useRef<CutscenePlaybackState | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const canvasHandleRef = useRef<MeridianCanvasHandle | null>(canvasHandle);
  canvasHandleRef.current = canvasHandle;

  // Initialize playback when beat enters P1, P2, or P3 (or shortMode toggles)
  useEffect(() => {
    setConfirmSkip(false);
    if (beat === 'P1' || beat === 'P2' || beat === 'P3') {
      const script =
        beat === 'P1'
          ? CUTSCENE_SCRIPTS.prologue_p1
          : beat === 'P2'
            ? CUTSCENE_SCRIPTS.prologue_p2
            : CUTSCENE_SCRIPTS.prologue_p3;
      scriptRef.current = script;
      const initial = createCutscenePlayback(script, shortMode);
      const { nextState, cue } = consumeStepAudioCue(initial);
      if (cue) triggerCutsceneAudio(cue);
      playbackRef.current = nextState;
      setUiPlayback(nextState);
      canvasHandleRef.current?.setCutsceneOverride(nextState.cameraState);
    } else {
      scriptRef.current = null;
      playbackRef.current = null;
      setUiPlayback(null);
      canvasHandleRef.current?.setCutsceneOverride(null);
    }
  }, [beat, shortMode]);

  // Clear camera override cleanly on unmount
  useEffect(() => {
    return () => {
      canvasHandleRef.current?.setCutsceneOverride(null);
    };
  }, []);

  // Re-push camera override if canvasHandle initializes mid-cutscene
  useEffect(() => {
    if (canvasHandle && playbackRef.current) {
      canvasHandle.setCutsceneOverride(playbackRef.current.cameraState);
    }
  }, [canvasHandle]);

  // Smooth 60fps requestAnimationFrame cutscene timeline decoupled from React state re-renders
  useEffect(() => {
    const expectedScriptId =
      beat === 'P1' || beat === 'P2' || beat === 'P3'
        ? `prologue_${beat.toLowerCase()}`
        : null;
    if (!uiPlayback || !scriptRef.current || !expectedScriptId) return;
    if (uiPlayback.scriptId !== expectedScriptId) return;

    if (uiPlayback.finished) {
      if (beat === 'P1') gameStore.advancePrologueBeat('P2');
      else if (beat === 'P2') gameStore.advancePrologueBeat('P3');
      else if (beat === 'P3') gameStore.advancePrologueBeat('P4');
      return;
    }

    let rafId = 0;
    let lastTickMs = performance.now();

    const frame = (now: number) => {
      const activeScript = scriptRef.current;
      const prev = playbackRef.current;
      if (!activeScript || !prev || prev.finished || prev.scriptId !== expectedScriptId) {
        return;
      }

      const dtSec = Math.min(2.0, Math.max(0.001, (now - lastTickMs) / 1000));
      lastTickMs = now;

      const stepped = stepCutscenePlayback(prev, activeScript, dtSec);
      const { nextState, cue } = consumeStepAudioCue(stepped);
      if (cue) triggerCutsceneAudio(cue);

      playbackRef.current = nextState;
      canvasHandleRef.current?.setCutsceneOverride(nextState.cameraState);

      if (progressBarRef.current) {
        const dur = getEffectiveStepDuration(nextState.currentStep, activeScript, nextState.shortMode);
        const pct = nextState.waitingForInput
          ? 1
          : dur > 0
            ? Math.max(0, Math.min(1, nextState.stepElapsedSec / dur))
            : 1;
        progressBarRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }

      if (
        nextState.stepIndex !== prev.stepIndex ||
        nextState.waitingForInput !== prev.waitingForInput ||
        nextState.finished !== prev.finished
      ) {
        setUiPlayback(nextState);
      }

      if (!nextState.finished) {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [beat, uiPlayback?.scriptId, uiPlayback?.finished]);

  // Keyboard shortcuts during P0, P1-P3 (Space/Enter advance), and P4
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (beat === 'P0') {
        audioEngine.unlockAndStart();
        gameStore.advancePrologueBeat('P1');
      } else if (
        (beat === 'P1' || beat === 'P2' || beat === 'P3') &&
        (e.key === ' ' || e.key === 'Enter')
      ) {
        const current = playbackRef.current;
        const activeScript = scriptRef.current;
        if (!current || !activeScript || current.waitingForInput || current.finished) return;
        const target = e.target as HTMLElement | null;
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        const advanced = advanceCutsceneWaitpoint(current, activeScript);
        const { nextState, cue } = consumeStepAudioCue(advanced);
        if (cue) triggerCutsceneAudio(cue);
        playbackRef.current = nextState;
        canvasHandleRef.current?.setCutsceneOverride(nextState.cameraState);
        setUiPlayback(nextState);
      } else if (beat === 'P4' && !hasActiveModal && e.key.toLowerCase() === 'e') {
        if (!prologue.tickWound) {
          audioEngine.playTickWhistle('kurz');
          gameStore.windTickPrologue();
        } else if (!prologue.noteRead) {
          audioEngine.playClueChime();
          gameStore.readPrologueNote();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [beat, hasActiveModal, prologue.tickWound, prologue.noteRead]);

  if (prologue.completed || beat === 'done') return null;

  // Beat P0: Black silence + mechanical balance-wheel escapement + tap to begin
  if (beat === 'P0') {
    return (
      <div
        class="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#050609] p-6 text-center"
        role="dialog"
        aria-modal="true"
        aria-label="Prolog Start"
        onClick={() => {
          audioEngine.unlockAndStart();
          gameStore.advancePrologueBeat('P1');
        }}
      >
        <div
          class="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(212,168,79,0.09) 0%, rgba(5,6,9,0.92) 64%)',
          }}
          aria-hidden="true"
        />

        <div class="relative z-10 flex flex-col items-center">
          {/* Mechanical Watch Escapement / Balance Wheel Emblem */}
          <div class="mb-7 flex h-24 w-24 items-center justify-center rounded-full border border-[#b68443]/55 bg-[#0c0f16] shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
            <svg viewBox="0 0 80 80" class="h-18 w-18" aria-hidden="true">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#d4a84f" strokeOpacity="0.28" strokeWidth="1" />
              <circle cx="40" cy="40" r="24" fill="none" stroke="#d4a84f" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 4" />
              <g class={!state.settings.reduceMotion ? 'animate-escapement-tick' : ''}>
                <line x1="20" y1="40" x2="60" y2="40" stroke="#c89a3e" strokeWidth="1.8" strokeLinecap="round" />
                <line x1="40" y1="16" x2="40" y2="64" stroke="#e3b962" strokeWidth="2" strokeLinecap="round" />
                <circle cx="40" cy="40" r="5" fill="#12161f" stroke="#e3b962" strokeWidth="1.8" />
              </g>
            </svg>
          </div>

          <span class="text-xs font-medium tracking-[0.22em] text-[#b6985a] uppercase">
            3. Nebelmond · Jahr 214
          </span>
          <h1 class="font-display mt-2 max-w-xl text-3xl font-bold text-[#f4ede0] md:text-5xl [text-wrap:balance]">
            Die Letzte Stunde von Meridian
          </h1>
          <p class="mt-3 max-w-md text-sm leading-relaxed text-[#b5ad9c] md:text-base">
            Im Dunkel vor der Dämmerung schlägt allein eine einzelne Unruh.
          </p>
          <button
            type="button"
            class="mt-9 min-h-[52px] rounded-xl border border-[#e3b962]/70 bg-[#d4a84f] px-8 py-3 text-base font-semibold text-[#111319] shadow-[0_8px_28px_rgba(212,168,79,0.25)] transition-colors hover:bg-[#e3b962]"
          >
            Tippen oder Taste drücken zum Starten
          </button>
        </div>
      </div>
    );
  }

  // Cutscene beats P1, P2, P3
  const expectedCutsceneId =
    beat === 'P1' || beat === 'P2' || beat === 'P3' ? `prologue_${beat.toLowerCase()}` : null;
  if (
    expectedCutsceneId &&
    uiPlayback &&
    uiPlayback.scriptId === expectedCutsceneId &&
    scriptRef.current
  ) {
    const script = scriptRef.current;
    const step = uiPlayback.currentStep;
    const isP2ExamineGate = beat === 'P2' && step.id === 'p2_untersuchung';
    const isP2ChoiceGate = beat === 'P2' && step.id === 'p2_entgegnung';
    const allP2Examined = prologue.p2Examined.length >= P2_ITEMS.length;
    const nextBeatAfterSkip = beat === 'P1' ? 'P2' : beat === 'P2' ? 'P3' : 'P4';
    const isLastStep = uiPlayback.stepIndex >= script.steps.length - 1;
    const canManualAdvance = !uiPlayback.waitingForInput && !isP2ExamineGate && !isP2ChoiceGate;

    const handleSkipAction = () => {
      if (!confirmSkip) {
        setConfirmSkip(true);
        return;
      }
      playbackRef.current = null;
      setUiPlayback(null);
      setConfirmSkip(false);
      gameStore.skipPrologueCutscene(expectedCutsceneId, nextBeatAfterSkip);
    };

    const handleAdvanceStep = () => {
      const active = playbackRef.current;
      if (!active || !script) return;
      const advanced = advanceCutsceneWaitpoint(active, script);
      const { nextState, cue } = consumeStepAudioCue(advanced);
      if (cue) triggerCutsceneAudio(cue);
      playbackRef.current = nextState;
      canvasHandleRef.current?.setCutsceneOverride(nextState.cameraState);
      setUiPlayback(nextState);
    };

    return (
      <div
        class={`fixed inset-0 z-30 flex flex-col justify-between ${
          beat === 'P3' && step.lockInput === false ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
        aria-live="polite"
      >
        {/* GPU-only atmosphere scrim (replaces expensive WebGL canvas CSS filter) */}
        <div
          class="pointer-events-none fixed inset-0 transition-opacity duration-700"
          style={{ background: getAtmosphereScrimStyle(uiPlayback.cameraState.atmospherePreset) }}
          aria-hidden="true"
        />

        {/* Top Cinematic Letterbox Band & Header Controls */}
        <div class="pointer-events-none relative z-10 bg-gradient-to-b from-[#050609]/92 via-[#050609]/65 to-transparent px-4 pt-3 pb-6 sm:px-7 sm:pt-4">
          <div class="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 text-xs sm:text-sm">
              <span class="font-semibold tracking-wide text-[#e2b961]">
                {script.title}
              </span>
              <span class="text-[#787062]" aria-hidden="true">·</span>
              <span class="font-mono-tabular text-xs text-[#b9b09f]">
                {uiPlayback.stepIndex + 1} / {script.steps.length}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              {beat === 'P1' && (
                <button
                  type="button"
                  onClick={() => setShortMode((v) => !v)}
                  class="min-h-[44px] rounded-lg border border-[var(--border-subtle)] bg-[#0b0e14]/85 px-3.5 py-2 text-xs font-medium text-[#cfc7b6] transition-colors hover:border-[#b68443] hover:text-[#f4ede0]"
                >
                  {shortMode ? 'Kurzfassung aktiv' : 'Kurzfassung'}
                </button>
              )}

              <button
                type="button"
                onClick={handleSkipAction}
                class={`min-h-[44px] rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                  confirmSkip
                    ? 'border-[#e37b54] bg-[#3b1815]/95 text-[#fce8e2]'
                    : 'border-[var(--border-brass)] bg-[#0b0e14]/85 text-[#f2d388] hover:bg-[#171d29]'
                }`}
              >
                {confirmSkip ? 'Szene wirklich überspringen?' : 'Szene überspringen'}
              </button>
              {confirmSkip && (
                <button
                  type="button"
                  onClick={() => setConfirmSkip(false)}
                  class="min-h-[44px] rounded-lg border border-[var(--border-subtle)] bg-[#0b0e14]/90 px-3 py-2 text-xs text-[#b5ad9c] hover:text-[#f4ede0]"
                >
                  Abbrechen
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center/Interactive overlay for P2 Examine & Conscience Dialog */}
        {isP2ExamineGate && (
          <div class="pointer-events-auto relative z-10 mx-auto w-[min(94vw,42rem)] rounded-xl border border-[var(--border-brass)] bg-[#110f0d]/94 p-5 shadow-2xl">
            <div class="flex flex-wrap items-center gap-2 text-xs text-[#d4a84f]">
              <span class="font-semibold">Jahr 211</span>
              <span aria-hidden="true">·</span>
              <span>Kielkammer unter Kai 3</span>
              <span aria-hidden="true">·</span>
              <span class="font-mono-tabular text-[#cfc7b6]">
                {prologue.p2Examined.length}/3 geprüft
              </span>
            </div>
            <h3 class="font-display mt-1.5 text-xl font-bold text-[#f4ede0] sm:text-2xl">
              Siebtes Glied und Messuhr prüfen
            </h3>
            <div class="mt-4 grid gap-3 sm:grid-cols-3">
              {P2_ITEMS.map((item) => {
                const examined = prologue.p2Examined.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playClueChime();
                      gameStore.recordP2Examine(item.id);
                    }}
                    class={`flex min-h-[108px] flex-col justify-between rounded-lg border p-3.5 text-left transition-colors ${
                      examined
                        ? 'border-[#7ec4a6] bg-[#14231e] text-[#ebf7f2]'
                        : 'border-[var(--border-subtle)] bg-[#181613] text-[#e8e2d5] hover:border-[#d4a84f]'
                    }`}
                  >
                    <div>
                      <div class="flex items-center justify-between gap-2 text-xs font-semibold text-[#d4a84f]">
                        <span>{examined ? 'Geprüft' : 'Untersuchen'}</span>
                        <P2InspectIcon itemId={item.id} />
                      </div>
                      <div class="mt-1.5 text-sm font-bold leading-snug">{item.title}</div>
                      <div class="mt-0.5 text-[11px] text-[#9b9385]">{item.tag}</div>
                    </div>
                    {examined && <p class="mt-2 text-xs leading-relaxed text-[#c7ddd4]">{item.note}</p>}
                  </button>
                );
              })}
            </div>
            <div class="mt-4 flex justify-end">
              <button
                type="button"
                disabled={!allP2Examined}
                onClick={handleAdvanceStep}
                class="min-h-[48px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962] disabled:opacity-40"
              >
                Vesper antworten
              </button>
            </div>
          </div>
        )}

        {isP2ChoiceGate && (
          <div class="pointer-events-auto relative z-10 mx-auto w-[min(94vw,42rem)] rounded-xl border border-[var(--border-brass)] bg-[#110f0d]/95 p-5 shadow-2xl">
            <div class="text-xs font-medium text-[#d4a84f]">
              Anselm Vesper wartet auf dein Wort
            </div>
            <h3 class="font-display mt-1 text-xl font-bold text-[#f4ede0] sm:text-2xl">
              Lenore lauscht von ihrer Kiste herüber
            </h3>
            <div class="mt-4 space-y-2.5">
              {[
                {
                  id: 'truth' as const,
                  label: '„Ich habe sauber gemessen, Anselm. Dieses Glied trägt den Winter nicht.“',
                },
                {
                  id: 'caution' as const,
                  label: '„Verschieben wir die Freigabe um einen Tag und prüfen die Charge doppelt.“',
                },
                {
                  id: 'silence' as const,
                  label: '„Wenn deine Rechnung es verlangt, verbolzen wir es unter meiner Signatur.“',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    gameStore.chooseP2Option(opt.id);
                    handleAdvanceStep();
                  }}
                  class="min-h-[52px] w-full rounded-lg border border-[var(--border-subtle)] bg-[#1a1714] px-4 py-3 text-left text-sm leading-snug text-[#f4ede0] transition-colors hover:border-[#d4a84f] hover:bg-[#231f1b]"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Cinema Letterbox Band & Narrative Caption Card */}
        <div class="pointer-events-none relative z-10 bg-gradient-to-t from-[#050609]/95 via-[#050609]/70 to-transparent px-4 pt-8 pb-4 sm:px-7 sm:pb-6">
          <div
            key={step.id}
            class="pointer-events-auto relative mx-auto w-full max-w-3xl overflow-hidden rounded-xl border border-[var(--border-brass)] bg-[#0b0e14]/92 px-6 py-4 text-center shadow-2xl animate-subtitle-reveal"
          >
            {step.titleCard && (
              <p class="font-display text-lg font-bold tracking-wide text-[#e2b961] sm:text-xl">
                {step.titleCard}
              </p>
            )}
            {step.speaker && (
              <p class="mt-1 text-xs font-semibold tracking-wide text-[#d5cbb8]">
                {step.speaker}
              </p>
            )}
            {step.subtitle && (
              <p class="font-display mx-auto mt-1.5 max-w-2xl text-base leading-relaxed text-[#f4ede0] sm:text-lg [text-wrap:balance]">
                {step.subtitle}
              </p>
            )}
            <div class="mt-2.5 flex flex-wrap items-center justify-center gap-3">
              {beat === 'P3' && step.lockInput === false && (
                <p class="text-xs text-[#b5ad9c]">
                  Ziehe mit Finger oder Maus über das Bild, um durch das Dachfenster auf Meridian zu blicken.
                </p>
              )}
              {canManualAdvance && (
                <button
                  type="button"
                  onClick={handleAdvanceStep}
                  class="min-h-[36px] rounded-md border border-[var(--border-subtle)] bg-[#141923] px-3 py-1 text-xs font-medium text-[#d4c8b2] transition-colors hover:border-[#d4a84f] hover:text-[#f4ede0]"
                >
                  {isLastStep ? 'Abschließen →' : 'Weiter →'}
                </button>
              )}
            </div>

            {/* Razor-thin GPU-animated progress hairline along bottom edge */}
            <div
              class="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-[#2a241b]"
              aria-hidden="true"
            >
              <div
                ref={progressBarRef}
                class="h-full w-full origin-left bg-[#d4a84f]/85"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Beat P4: Atelier Morning Interactive Onboarding (QP01 -> QP02 -> QP03)
  if (beat === 'P4' && !hasActiveModal) {
    const stepOneDone = prologue.tickWound;
    const stepTwoDone = prologue.noteRead;
    const stepThreeDone = state.meta.discoveredDeductions.includes('S00');
    const currentStepNum = !stepOneDone ? 1 : !stepTwoDone ? 2 : !stepThreeDone ? 3 : 4;

    const handleDialPointerMove = (e: PointerEvent) => {
      if ((e.buttons & 1) === 0 && e.pointerType === 'mouse') return;
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const angle = Math.atan2(
        e.clientY - (rect.top + rect.height / 2),
        e.clientX - (rect.left + rect.width / 2),
      );
      if (dialLastAngleRef.current !== null) {
        let delta = angle - dialLastAngleRef.current;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        const next = Math.min(100, windProgress + Math.abs(delta) * 42);
        setWindProgress(next);
        if (next >= 100) {
          audioEngine.playTickWhistle('kurz');
          gameStore.windTickPrologue();
        }
      }
      dialLastAngleRef.current = angle;
    };

    return (
      <div
        class="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4 sm:bottom-16"
        aria-live="polite"
      >
        <div class="pointer-events-auto w-full max-w-xl rounded-xl border border-[var(--border-brass)] bg-[#0f1219]/96 p-5 shadow-2xl">
          <div class="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <div class="flex items-center gap-2 text-xs text-[#d4a84f]">
                <span class="font-semibold">Morgen im Atelier</span>
                <span aria-hidden="true">·</span>
                <span class="font-mono-tabular text-[#b5ad9c]">Schritt {currentStepNum} von 4</span>
              </div>
              <div class="mt-0.5 text-xs text-[#9c9485]">06:00 Uhr · Die Zeit wartet</div>
            </div>
            <TickBirdArt className="h-11 w-14 shrink-0" animated={!state.settings.reduceMotion} />
          </div>

          {!stepOneDone && (
            <div class="mt-4 space-y-3">
              <h3 class="font-display text-xl font-bold text-[#f4ede0]">
                1. Tick am Bettpfosten aufziehen
              </h3>
              <p class="text-sm leading-relaxed text-[#cfc7b6]">
                Auf dem Holzpfosten sitzt dein kleiner Messing-Spatz. Drehe das Schlüsselrad im
                Kreis – oder betätige den Schlüssel.
              </p>
              <div class="flex flex-wrap items-center gap-4 pt-1">
                <div
                  role="slider"
                  aria-label="Aufziehschlüssel drehen"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(windProgress)}
                  onPointerDown={(e) => {
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                    dialLastAngleRef.current = null;
                  }}
                  onPointerMove={handleDialPointerMove}
                  onPointerUp={() => {
                    dialLastAngleRef.current = null;
                  }}
                  style={{ touchAction: 'none' }}
                  class="relative flex h-16 w-16 cursor-grab items-center justify-center rounded-full border-2 border-[#d4a84f] bg-[#1a1f2b] text-xs font-bold text-[#f2d388] select-none active:cursor-grabbing"
                >
                  <svg
                    viewBox="0 0 48 48"
                    class="pointer-events-none absolute inset-0 h-full w-full opacity-45"
                    style={{ transform: `rotate(${Math.round(windProgress * 3.6)}deg)` }}
                    aria-hidden="true"
                  >
                    <line x1="24" y1="6" x2="24" y2="42" stroke="#d4a84f" strokeWidth="1.5" />
                    <line x1="6" y1="24" x2="42" y2="24" stroke="#d4a84f" strokeWidth="1.5" />
                  </svg>
                  <span class="font-mono-tabular relative z-10">{Math.round(windProgress)}%</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playTickWhistle('kurz');
                    gameStore.windTickPrologue();
                  }}
                  class="min-h-[48px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962]"
                >
                  Schlüssel drehen [E]
                </button>
              </div>
            </div>
          )}

          {stepOneDone && !stepTwoDone && (
            <div class="mt-4 space-y-3">
              <h3 class="font-display text-xl font-bold text-[#f4ede0]">
                2. Zettel ohne Unterschrift lesen
              </h3>
              <div class="rounded-lg border border-[#b68443]/45 bg-[#191612] p-4 font-display text-base italic leading-relaxed text-[#f2e8d5]">
                „Um Punkt 18:00 Uhr stürzt Meridian. Finde die Ursache. Vergiss nicht wieder.“
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClueChime();
                  gameStore.readPrologueNote();
                }}
                class="min-h-[48px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962]"
              >
                Botschaft einstecken (QP01 abschließen)
              </button>
            </div>
          )}

          {stepOneDone && stepTwoDone && !stepThreeDone && (
            <div class="mt-4 space-y-3">
              <h3 class="font-display text-xl font-bold text-[#f4ede0]">
                3. Erste Gewissheit im Gedankenpalast (QP02)
              </h3>
              <p class="text-sm leading-relaxed text-[#cfc7b6]">
                Öffne den Gedankenpalast und verknüpfe <strong>Atelier & Tresor (F001)</strong> mit{' '}
                <strong>Der 18:00-Schlag (F002)</strong>.
              </p>
              <button
                type="button"
                onClick={() => gameStore.setModal('mind_palace')}
                class="min-h-[48px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962]"
              >
                Gedankenpalast öffnen [G]
              </button>
            </div>
          )}

          {stepOneDone && stepTwoDone && stepThreeDone && (
            <div class="mt-4 space-y-3">
              <h3 class="font-display text-xl font-bold text-[#f4ede0]">
                4. Führungsmodus wählen & Tür öffnen (QP03)
              </h3>
              <div class="grid gap-2.5 sm:grid-cols-3">
                {GUIDANCE_CHOICES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={selectedMode === mode.id}
                    onClick={() => setSelectedMode(mode.id)}
                    class={`min-h-[76px] rounded-lg border p-3 text-left transition-colors ${
                      selectedMode === mode.id
                        ? 'border-[#d4a84f] bg-[#1d2332] text-[#f4ede0]'
                        : 'border-[var(--border-subtle)] bg-[#141822] text-[#cfc7b6] hover:border-[#8e8577]'
                    }`}
                  >
                    <div class="text-xs font-bold text-[#d4a84f]">{mode.title}</div>
                    <div class="mt-1 text-[11px] leading-snug text-[#b5ad9c]">{mode.detail}</div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => gameStore.completePrologueAtDoor(selectedMode)}
                class="min-h-[48px] w-full rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962]"
              >
                Ateliertür öffnen → Marktplatz der Räder
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
