import { gameStore, WORLD_INDEX, type ActiveDialogSession } from '../core/store';
import { renderTemplateText } from '../core/template';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';
import { getEvaluatedChoices } from '../systems/dialogEngine';

interface DialogOverlayProps {
  session: ActiveDialogSession;
  state: GameState;
}

export function DialogOverlay({ session, state }: DialogOverlayProps) {
  const npc = WORLD_INDEX.npcsById[session.npcId];
  const graph = WORLD_BUNDLE.dialogs[session.graphId];
  const node = graph?.nodes[session.currentNodeId];

  if (!npc || !node) return null;

  const choices = getEvaluatedChoices(node, state);
  const trust = state.meta.npcTrust[npc.id] ?? 0;
  const trustLabel =
    trust >= npc.trustThresholds.loyal
      ? 'Loyal verbündet'
      : trust >= npc.trustThresholds.friendly
        ? 'Wohlgesonnen'
        : 'Vorsichtig';

  const renderedText = renderTemplateText(node.text, state.meta.player);
  const tickCueLabels: Record<NonNullable<typeof node.tickCue>, string> = {
    kurz: 'Tick pfeift kurz · Aufmerksamkeit',
    lang: 'Tick pfeift lang · stiller Trost',
    schnell: 'Tick warnt schnell · Krise nah',
    melodie: 'Tick pfeift Lenores Werkbank-Lied',
  };

  return (
    <div
      style={{
        paddingTop: 'max(1rem, var(--safe-top))',
        paddingBottom: 'max(1rem, var(--safe-bottom))',
        paddingLeft: 'max(1rem, var(--safe-left))',
        paddingRight: 'max(1rem, var(--safe-right))',
      }}
      class="fixed inset-0 z-30 flex items-end justify-center bg-[#06070a]/76 md:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-speaker-name"
    >
      <div class="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#11141c] p-5 shadow-2xl md:p-8">
        <div class="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div class="flex items-center gap-3.5">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[#191e29] font-display text-lg font-bold text-[#f4ede0]"
              style={{ borderColor: npc.accentColor }}
              aria-hidden="true"
            >
              {npc.name.slice(0, 1)}
            </div>
            <div>
              <h2 id="dialog-speaker-name" class="font-display text-2xl font-bold text-[#f4ede0]">
                {npc.name}
              </h2>
              <div class="flex flex-wrap items-center gap-2 text-xs text-[#b5ad9c]">
                <span>{npc.role}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {trustLabel} ({trust})
                </span>
                {node.tickCue && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span class="text-[#d4a84f]">{tickCueLabels[node.tickCue]}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => gameStore.closeDialog()}
            class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3.5 py-1.5 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
          >
            Schließen
          </button>
        </div>

        <p class="mt-5 text-base leading-relaxed text-[#ece6d8]">{renderedText}</p>

        {node.innerVoice && (
          <div class="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[#161a24] px-4 py-2.5 text-sm italic text-[#d5cbb8]">
            <span class="font-semibold not-italic text-[#d4a84f]">[{node.innerVoice.voice}]: </span>
            „{renderTemplateText(node.innerVoice.text, state.meta.player)}“
          </div>
        )}

        <div class="mt-6 space-y-2.5">
          {choices.map(({ choice, unlocked }) => {
            const label = renderTemplateText(choice.text, state.meta.player);
            if (!unlocked) {
              return (
                <div
                  key={choice.id}
                  class="rounded-lg border border-[var(--border-subtle)] bg-[#0d0f14]/60 px-4 py-3 text-sm text-[#7f796b]"
                >
                  <div>{label}</div>
                  {choice.lockedHint && (
                    <div class="mt-1 text-xs text-[#a5864c]">Wissen fehlt: {choice.lockedHint}</div>
                  )}
                </div>
              );
            }
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => gameStore.chooseDialogOption(choice.id)}
                class="min-h-[44px] w-full rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-4 py-3 text-left text-sm font-medium text-[#f4ede0] transition-colors hover:border-[#d4a84f] hover:bg-[#1f2634]"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
