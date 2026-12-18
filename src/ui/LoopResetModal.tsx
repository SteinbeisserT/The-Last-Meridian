import { useState } from 'preact/hooks';
import { gameStore, WORLD_INDEX } from '../core/store';
import type { GameState } from '../core/types';

interface LoopResetModalProps {
  state: GameState;
}

export function LoopResetModal({ state }: LoopResetModalProps) {
  const report = state.meta.lastResetReport;
  const [rewindingToSix, setRewindingToSix] = useState(false);

  if (!report) return null;

  const newFactsCount = report.newFactsCount ?? 0;
  const trustGainedCount = report.trustGainedCount ?? 0;
  const fadedCount = report.fadedFacts.length;

  const handleWakeUp = () => {
    if (rewindingToSix) return;
    if (state.settings.reduceMotion) {
      gameStore.setModal(null);
      return;
    }
    setRewindingToSix(true);
    window.setTimeout(() => {
      gameStore.setModal(null);
    }, 420);
  };

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#090706]/95 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-title"
    >
      <div class="flex max-h-[94dvh] w-full max-w-2xl flex-col items-center overflow-y-auto rounded-2xl border border-[var(--border-brass)] bg-[#14100d] p-6 sm:p-8 shadow-2xl">
        {/* Chronarch Dial summarizing 18:00 strike and rewinding pointer to 06:00 */}
        <div class="relative flex h-48 w-48 sm:h-56 sm:w-56 shrink-0 items-center justify-center">
          <svg viewBox="0 0 220 220" class="h-full w-full" aria-hidden="true">
            <circle
              cx="110"
              cy="110"
              r="98"
              fill="#1c1611"
              stroke={rewindingToSix ? '#d4a84f' : '#d96b43'}
              strokeWidth="8"
            />
            <circle
              cx="110"
              cy="110"
              r="84"
              fill="none"
              stroke="#d4a84f"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
            {Array.from({ length: 12 }).map((_, i) => (
              <line
                key={i}
                x1="110"
                y1="22"
                x2="110"
                y2={i % 3 === 0 ? 33 : 29}
                stroke={i === 0 ? '#e37b54' : i === 6 ? '#d4a84f' : '#7b6f5e'}
                strokeWidth={i % 3 === 0 ? 2.5 : 1.5}
                transform={`rotate(${i * 30} 110 110)`}
              />
            ))}
            <text
              x="110"
              y="52"
              textAnchor="middle"
              fill="#e37b54"
              fontSize="11"
              fontWeight="700"
            >
              18:00
            </text>
            <text
              x="110"
              y="176"
              textAnchor="middle"
              fill="#d4a84f"
              fontSize="11"
              fontWeight="700"
            >
              06:00
            </text>
            {/* Rewinding Chronarch Hand: starts at 18:00 (0 deg) and sweeps back to 06:00 (180 deg) */}
            <g
              style={{
                transform: `rotate(${rewindingToSix ? 180 : 0}deg)`,
                transformOrigin: '110px 110px',
                transition: state.settings.reduceMotion
                  ? 'none'
                  : 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <line
                x1="110"
                y1="110"
                x2="110"
                y2="46"
                stroke="#dfb458"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </g>
            <circle cx="110" cy="110" r="10" fill="#b87333" stroke="#dfb458" strokeWidth="2" />
          </svg>
        </div>

        <p class="mt-2 text-xs font-medium tracking-[0.16em] text-[#d96b43] uppercase">
          Schleifenende · 18:00 Uhr
        </p>
        <h2
          id="reset-title"
          class="font-display mt-1 text-center text-2xl sm:text-3xl font-bold text-[#f4ede0]"
        >
          Tag {report.loopEnded}: {newFactsCount} neue Fakten, {trustGainedCount} Vertrauen,{' '}
          {fadedCount} verblasst
        </h2>
        <p class="mt-3 text-center text-sm leading-relaxed text-[#c6beae]">
          Der zwölfte Schlag des Chronarchen hallt aus. Das Weißmeer verschlingt Meridian – und um
          06:00 Uhr am 3. Nebelmond öffnest du im Atelier erneut die Augen.
        </p>

        {report.fadedFacts.length > 0 && (
          <div class="mt-5 w-full rounded-lg border border-[#d96b43]/40 bg-[#1a1316] p-4">
            <h3 class="text-xs font-semibold tracking-wider text-[#e38664] uppercase">
              Verblasste Erinnerungen ({fadedCount})
            </h3>
            <ul class="mt-2 space-y-1.5 text-sm leading-relaxed text-[#e6d7d1]">
              {report.fadedFacts.map((fid) => (
                <li key={fid}>· {WORLD_INDEX.factsById[fid]?.title ?? fid}</li>
              ))}
            </ul>
          </div>
        )}

        <div class="mt-4 w-full rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4">
          <h3 class="text-xs font-semibold tracking-wider text-[#d4a84f] uppercase">
            Bewahrte Erkenntnisse ({report.preservedFacts.length})
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-[#c6beae]">
            Verankerte Fakten und Schlussfolgerungen begleiten dich in Schleife{' '}
            {state.meta.loopCount}.
          </p>
        </div>

        <button
          type="button"
          onClick={handleWakeUp}
          disabled={rewindingToSix}
          class="mt-6 min-h-[52px] w-full rounded-full bg-[#d4a84f] px-5 py-3 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e5ba62]"
        >
          {rewindingToSix
            ? 'Zeiger dreht auf 06:00 zurück...'
            : `In Schleife ${state.meta.loopCount} erwachen (06:00 Uhr)`}
        </button>
      </div>
    </div>
  );
}
