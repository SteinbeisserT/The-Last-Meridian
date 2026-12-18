import { gameStore } from '../core/store';
import type { Ending, GameState } from '../core/types';
import { QUEST_BUNDLE } from '../data/quests';
import { WORLD_BUNDLE } from '../data/world';

interface EndingsGalleryModalProps {
  state: GameState;
}

function EndingArtwork({ ending, unlocked }: { ending: Ending; unlocked: boolean }) {
  const stroke = unlocked ? '#d4a84f' : '#554d42';
  const fillPrimary = unlocked ? '#b87333' : '#26221e';
  const fillAccent = unlocked ? '#3fa7a0' : '#322d27';
  const bg = unlocked ? '#1b1712' : '#13110e';

  switch (ending.category) {
    case 'break':
      return (
        <svg viewBox="0 0 180 96" class="h-24 w-full rounded-lg border border-white/10" aria-hidden="true">
          <rect width="180" height="96" fill={bg} />
          <path d="M0 78 Q45 64 90 74 T180 70 L180 96 L0 96 Z" fill={unlocked ? '#2a373f' : '#1a1815'} />
          <circle cx="90" cy="40" r="22" fill="none" stroke={stroke} strokeWidth="2.5" strokeDasharray="18 5 10 4" />
          <path d="M84 26 L98 40 L86 52" fill="none" stroke={unlocked ? '#e37b54' : '#5a5248'} strokeWidth="2.4" />
          <circle cx="136" cy="30" r="5" fill={unlocked ? '#d4a84f' : '#3a352f'} opacity="0.65" />
        </svg>
      );
    case 'repair':
      return (
        <svg viewBox="0 0 180 96" class="h-24 w-full rounded-lg border border-white/10" aria-hidden="true">
          <rect width="180" height="96" fill={bg} />
          <circle cx="90" cy="44" r="24" fill="none" stroke={stroke} strokeWidth="3" />
          <circle cx="90" cy="44" r="14" fill="none" stroke={fillPrimary} strokeWidth="1.5" />
          <line x1="90" y1="44" x2="90" y2="27" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="90" y1="44" x2="104" y2="44" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M36 78 H144" stroke={stroke} strokeOpacity="0.4" strokeWidth="1.5" />
        </svg>
      );
    case 'escape':
      return (
        <svg viewBox="0 0 180 96" class="h-24 w-full rounded-lg border border-white/10" aria-hidden="true">
          <rect width="180" height="96" fill={bg} />
          <path d="M0 70 Q45 60 90 68 T180 64 L180 96 L0 96 Z" fill={fillAccent} fillOpacity={unlocked ? 0.32 : 0.2} />
          <path d="M52 64 L126 64 L114 75 L64 75 Z" fill={fillPrimary} />
          <path d="M88 22 L88 64 L116 58 Z" fill={unlocked ? '#ece4d4' : '#3a352f'} />
          <circle cx="132" cy="54" r="2.2" fill={stroke} />
          <circle cx="46" cy="54" r="2.2" fill={stroke} />
        </svg>
      );
    case 'order':
      return (
        <svg viewBox="0 0 180 96" class="h-24 w-full rounded-lg border border-white/10" aria-hidden="true">
          <rect width="180" height="96" fill={bg} />
          <path d="M72 60 C72 34, 108 34, 108 60 L114 66 L66 66 Z" fill={fillPrimary} stroke={stroke} strokeWidth="2" />
          <circle cx="90" cy="68" r="4" fill={stroke} />
          <path d="M126 24 L134 21 L128 28 Z" fill={unlocked ? '#f4ede0' : '#4a433a'} />
        </svg>
      );
    case 'true_end':
      return (
        <svg viewBox="0 0 180 96" class="h-24 w-full rounded-lg border border-white/10" aria-hidden="true">
          <rect width="180" height="96" fill={unlocked ? '#1a202d' : bg} />
          <path d="M0 76 H180 V96 H0 Z" fill={unlocked ? '#12151e' : '#171411'} />
          <rect x="24" y="54" width="22" height="22" fill={unlocked ? '#252b3b' : '#1f1c18'} />
          <rect x="78" y="34" width="24" height="42" fill={unlocked ? '#2d3448' : '#231f1b'} />
          <rect x="132" y="50" width="24" height="26" fill={unlocked ? '#252b3b' : '#1f1c18'} />
          <circle cx="90" cy="40" r="16" fill="none" stroke={stroke} strokeWidth="2.5" />
          <line x1="90" y1="40" x2="90" y2="27" stroke={stroke} strokeWidth="2" />
          <line x1="90" y1="40" x2="94" y2="28" stroke={unlocked ? '#3fa7a0' : '#4d463c'} strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 96" class="h-24 w-full rounded-lg border border-white/10" aria-hidden="true">
          <rect width="180" height="96" fill={bg} />
          <rect x="44" y="50" width="92" height="24" rx="4" fill={fillPrimary} fillOpacity="0.65" />
          <circle cx="58" cy="48" r="10" fill={unlocked ? '#ece4d4' : '#322d27'} />
          <path d="M126 36 C132 30, 140 32, 138 40 Z" fill={stroke} />
        </svg>
      );
  }
}

export function EndingsGalleryModal({ state }: EndingsGalleryModalProps) {
  const summary = gameStore.getMainMenuSummary();
  const unlockedSet = new Set([...state.meta.unlockedEndings, ...summary.unlockedEndings]);
  const endingQuests = QUEST_BUNDLE.filter((q) => q.type === 'ending');

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-title"
    >
      <div class="max-h-[90dvh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-6 shadow-2xl">
        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-xs tracking-[0.16em] text-[#d4a84f] uppercase">
              Chronik der Ausgänge · {unlockedSet.size} von {WORLD_BUNDLE.endings.length} entdeckt
            </p>
            <h2 id="gallery-title" class="font-display mt-1 text-2xl font-bold text-[#f4ede0] md:text-3xl">
              Enden-Galerie
            </h2>
          </div>
          <button
            type="button"
            onClick={() => gameStore.setModal(null)}
            class="min-h-[48px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-4 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
          >
            Schließen
          </button>
        </div>

        <div class="mt-5 grid gap-4 md:grid-cols-2">
          {WORLD_BUNDLE.endings.map((ending, idx) => {
            const unlocked = unlockedSet.has(ending.id);
            const quest = endingQuests.find((q) => q.links?.endingId === ending.id);
            const clueHint = quest?.diegeticHint ?? quest?.hints[0]?.text ?? 'Ein unentdeckter Weg am Rande der Zeit.';

            return (
              <article
                key={ending.id}
                class={`flex flex-col rounded-xl border p-4 transition-colors ${
                  unlocked
                    ? 'border-[var(--border-brass)] bg-[#141822]'
                    : 'border-[var(--border-subtle)] bg-[#111319]/85'
                }`}
              >
                <EndingArtwork ending={ending} unlocked={unlocked} />

                <div class="mt-3 flex items-baseline justify-between gap-2">
                  <span class="font-mono-tabular text-[11px] tracking-[0.14em] text-[#d4a84f] uppercase">
                    {unlocked ? ending.code : `SILHOUETTE ${idx + 1}`}
                  </span>
                  <span class="text-xs text-[#9c9484]">
                    {unlocked ? 'Freigeschaltet' : 'Verborgen'}
                  </span>
                </div>

                <h3 class="font-display mt-1 text-xl font-bold text-[#f4ede0]">
                  {unlocked ? ending.title : 'Unbekannter Ausgang'}
                </h3>

                {unlocked ? (
                  <>
                    <p class="mt-1 text-xs font-medium text-[#d4a84f]/90">{ending.subtitle}</p>
                    <p class="mt-2.5 text-sm leading-relaxed text-[#d7cfbe]">{ending.fateSummary}</p>
                    {ending.epilogueParagraphs[0] && (
                      <p class="mt-2 border-t border-white/10 pt-2 text-xs italic leading-relaxed text-[#a8a08f]">
                        „{ending.epilogueParagraphs[0]}“
                      </p>
                    )}
                  </>
                ) : (
                  <p class="mt-2 text-sm leading-relaxed text-[#8f8778]">
                    Spur im Nebel: {clueHint}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
