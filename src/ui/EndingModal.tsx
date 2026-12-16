import { gameStore, WORLD_INDEX } from '../core/store';
import { renderTemplateText } from '../core/template';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';

interface EndingModalProps {
  state: GameState;
}

export function EndingModal({ state }: EndingModalProps) {
  const endingId = state.meta.activeEndingId;
  const ending = endingId ? WORLD_INDEX.endingsById[endingId] : null;
  if (!ending) return null;

  const namedNpcs = WORLD_BUNDLE.npcs.filter((n) => n.id !== 'fruehere');
  const trustedFriends = namedNpcs.filter((n) => (state.meta.npcTrust[n.id] ?? 0) >= 3);

  const selectedPassengers =
    state.meta.cutterPassengers.length > 0
      ? state.meta.cutterPassengers
      : [...namedNpcs]
          .sort((a, b) => (state.meta.npcTrust[b.id] ?? 0) - (state.meta.npcTrust[a.id] ?? 0))
          .slice(0, 12)
          .map((n) => n.id);
  const aboardNames = selectedPassengers
    .map((id) => WORLD_INDEX.npcsById[id]?.name ?? id)
    .slice(0, 12);
  const leftBehindNames = namedNpcs
    .filter((n) => !selectedPassengers.includes(n.id))
    .map((n) => n.name);

  const neunzehnVariant = state.run.flags.includes('flag_neunzehn_opfer')
    ? 'Epilog-Variante · Opfer: Erst Lenores sanfte Bitte bricht Anselm Vespers Starre. Als er die Splitterfeder löst, kehrt dein ganzes Gedächtnis zurück – die Freundschaft am Tag Null, das letzte Werkbank-Lied und die Wahrheit über ihren Abschied.'
    : state.run.flags.includes('flag_neunzehn_abrechnung')
      ? 'Epilog-Variante · Abrechnung: Meridian atmet weiter in den Abend. Wachtmeister Grau nimmt Anselm Vesper auf Grund der gesicherten Akten in Gewahrsam – Gerechtigkeit ohne Hass, während alle deine Erinnerungen zurückkehren.'
      : 'Epilog-Variante · Vergebung: Meridian schlägt 18:01 Uhr. Am nächsten Tag steht ihr gemeinsam am leeren Geländer des Pendelturms; der Schmerz über Lenore bleibt, doch zum ersten Mal trägt ihr ihn zu zweit in eine echte Zukunft.';

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-title"
    >
      <div class="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#10131b] p-8 shadow-2xl">
        <p class="text-xs tracking-[0.18em] text-[#d4a84f] uppercase">{ending.code}</p>
        <h2
          id="ending-title"
          class="font-display mt-2 text-3xl font-bold text-[#f4ede0] md:text-4xl"
        >
          {ending.title}
        </h2>
        <p class="mt-1 text-sm text-[#b5ad9c]">{ending.subtitle}</p>

        <div class="mt-6 space-y-4 text-base leading-relaxed text-[#ece6d8]">
          {ending.epilogueParagraphs.map((para, idx) => (
            <p key={idx}>{renderTemplateText(para, state.meta.player)}</p>
          ))}

          {ending.id === 'ende_letzter_schlag' && (
            <div class="rounded-lg border border-[var(--border-subtle)] bg-[#151924] p-4 text-sm text-[#ddd5c5]">
              <strong class="text-[#d4a84f]">Gefährtinnen und Gefährten der letzten Stunde:</strong>{' '}
              {trustedFriends.length > 0
                ? trustedFriends.map((n) => n.name).join(', ')
                : 'Nur das leise Picken von Tick an deiner Werkbank.'}
            </div>
          )}

          {ending.id === 'ende_ueberfahrt' && (
            <div class="space-y-2 rounded-lg border border-[var(--border-subtle)] bg-[#151924] p-4 text-sm text-[#ddd5c5]">
              <div>
                <strong class="text-[#9ad0c2]">
                  An Bord der „Weißen Witwe“ ({aboardNames.length}/12):
                </strong>{' '}
                {aboardNames.join(', ')}
              </div>
              <div>
                <strong class="text-[#e38664]">Zurückgeblieben am Kai:</strong>{' '}
                {leftBehindNames.join(', ')}
              </div>
            </div>
          )}

          {ending.id === 'ende_neunzehn_uhr' && (
            <div class="rounded-lg border border-[var(--border-brass)] bg-[#171c28] p-4 text-sm leading-relaxed text-[#f1e7d2]">
              {neunzehnVariant}
            </div>
          )}
        </div>

        <div class="mt-6 rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4 text-xs text-[#b5ad9c]">
          Entdeckte Enden: {state.meta.unlockedEndings.length} von {WORLD_BUNDLE.endings.length} ·
          Erreicht in Schleife {state.meta.loopCount}
        </div>

        <div class="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => gameStore.continueAfterEnding()}
            class="min-h-[44px] rounded-lg bg-[#d4a84f] px-5 py-2.5 text-sm font-semibold text-[#111319] hover:bg-[#e5ba62]"
          >
            Neue Schleife starten (Wissen behalten)
          </button>
        </div>
      </div>
    </div>
  );
}
