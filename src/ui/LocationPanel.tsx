import { useState } from 'preact/hooks';
import { evaluateCondition } from '../core/conditions';
import { gameStore, WORLD_INDEX, type NearbyFocus } from '../core/store';
import type { GameState } from '../core/types';
import { CHALK_CLOCK_MARKS } from '../data/chalkMarks';
import { WORLD_BUNDLE } from '../data/world';
import type { MeridianCanvasHandle } from '../render/MeridianCanvas';
import { getNpcsAtLocation } from '../systems/scheduleEngine';
import { VirtualJoystick } from './VirtualJoystick';

interface LocationPanelProps {
  state: GameState;
  nearbyFocus: NearbyFocus | null;
  trackedNpcId: string | null;
  canvasHandle: MeridianCanvasHandle | null;
  isTouchEnvironment: boolean;
}

export function LocationPanel({
  state,
  nearbyFocus,
  trackedNpcId,
  canvasHandle,
  isTouchEnvironment,
}: LocationPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [showPassengerPicker, setShowPassengerPicker] = useState(false);
  const location = WORLD_INDEX.locationsById[state.run.currentLocationId];
  if (!location) return null;

  const npcsHere = getNpcsAtLocation(WORLD_BUNDLE.npcs, location.id, state);
  const visibleInspectables = location.inspectables.filter((item) =>
    evaluateCondition(item.condition, state),
  );
  const chalkMarksHere = state.settings.showChalkMarks
    ? CHALK_CLOCK_MARKS.filter((m) => m.locationId === location.id)
    : [];
  const trackedNpc = trackedNpcId ? WORLD_INDEX.npcsById[trackedNpcId] : null;
  const showJoystick =
    state.settings.touchControls === 'always' ||
    (state.settings.touchControls === 'auto' && isTouchEnvironment);
  const canPickPassengers = location.id === 'nebeldock' && Boolean(state.meta.knownFacts['F050']);
  const candidateNpcs = WORLD_BUNDLE.npcs.filter((n) => n.id !== 'fruehere');

  return (
    <section
      style={{
        paddingBottom: 'max(0.75rem, var(--safe-bottom))',
        paddingLeft: 'max(0.75rem, var(--safe-left))',
        paddingRight: 'max(0.75rem, var(--safe-right))',
      }}
      class="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2.5 pt-2"
      aria-label="3D-Steuerung und Orts-Interaktionen"
    >
      {/* Thumb-zone row: Virtual Joystick bottom-left + Context Actions bottom-right/center */}
      <div class="mx-auto flex w-full max-w-7xl items-end justify-between gap-3">
        <div class="pointer-events-auto">
          {showJoystick && (
            <VirtualJoystick onMove={(x, z, run) => canvasHandle?.setVirtualMove(x, z, run)} />
          )}
        </div>

        <div class="flex flex-col items-end gap-2">
          {trackedNpc && (
            <div class="pointer-events-auto flex items-center gap-3 rounded-lg border border-[var(--border-brass)] bg-[#11151f]/92 px-3.5 py-2 text-xs text-[#f2d388]">
              <span>Verfolgt: {trackedNpc.name}</span>
              <button
                type="button"
                onClick={() => gameStore.toggleTrackNpc(null)}
                class="min-h-[32px] underline hover:text-[#f4ede0]"
              >
                Beenden
              </button>
            </div>
          )}

          {nearbyFocus && (
            <div class="pointer-events-auto flex flex-wrap items-center justify-end gap-3 rounded-xl border border-[var(--border-brass)] bg-[#0d0f14]/94 px-4 py-2.5 shadow-xl">
              <div class="min-w-0">
                <div class="text-sm font-semibold text-[#f4ede0]">{nearbyFocus.label}</div>
                <div class="text-xs text-[#b5ad9c]">{nearbyFocus.sublabel}</div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                {nearbyFocus.canInteract && (
                  <button
                    type="button"
                    onClick={() => canvasHandle?.triggerPrimaryInteract()}
                    class="min-h-[44px] rounded-lg bg-[#d4a84f] px-4 py-2 text-xs font-semibold text-[#111319] hover:bg-[#e3b962]"
                  >
                    {isTouchEnvironment ? '' : '[E] '}
                    {nearbyFocus.kind === 'npc'
                      ? 'Sprechen'
                      : nearbyFocus.kind === 'gate'
                        ? 'Betreten'
                        : 'Untersuchen'}
                  </button>
                )}
                {nearbyFocus.canEavesdrop && (
                  <button
                    type="button"
                    onClick={() => canvasHandle?.triggerEavesdrop()}
                    class="min-h-[44px] rounded-lg border border-[var(--border-brass)] bg-[#191e29] px-3.5 py-2 text-xs font-medium text-[#f4ede0] hover:bg-[#222836]"
                  >
                    {isTouchEnvironment ? 'Lauschen' : '[L] Lauschen'}
                  </button>
                )}
                {nearbyFocus.canFollow && (
                  <button
                    type="button"
                    onClick={() => canvasHandle?.triggerFollow()}
                    class="min-h-[44px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3.5 py-2 text-xs font-medium text-[#d4c9b2] hover:border-[#d4a84f]"
                  >
                    {isTouchEnvironment ? '' : '[F] '}
                    {trackedNpcId === nearbyFocus.id ? 'Nicht mehr folgen' : 'Verfolgen'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact bottom dock */}
      <div class="pointer-events-auto mx-auto w-full max-w-7xl rounded-xl border border-[var(--border-subtle)] bg-[#0d0f14]/92 px-3.5 py-2.5 shadow-2xl">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-brass)] bg-[#181d28] px-3 py-1.5 text-xs font-medium text-[#f2d388] hover:bg-[#232a38]"
            >
              {expanded
                ? 'Übersicht einklappen'
                : `Umgebung (${npcsHere.length + visibleInspectables.length})`}
            </button>
            <button
              type="button"
              onClick={() => gameStore.skipTimeMinutes(30)}
              class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-1.5 text-xs font-medium text-[#d4c9b2] hover:border-[#d4a84f]"
            >
              +30 Min warten
            </button>
            <button
              type="button"
              onClick={() => gameStore.skipTimeMinutes(60)}
              class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-1.5 text-xs font-medium text-[#d4c9b2] hover:border-[#d4a84f]"
            >
              +1 Std warten
            </button>
            {location.id === 'werkstatt' && (
              <button
                type="button"
                onClick={() => gameStore.sleepInToday()}
                class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-1.5 text-xs font-medium text-[#d4c9b2] hover:border-[#d4a84f]"
                title="Den Tag im Bett verschlafen (nach 3 Schleifen geheimes Ende)"
              >
                Ausschlafen ({state.meta.sleepInLoops ?? 0}/3)
              </button>
            )}
            {canPickPassengers && (
              <button
                type="button"
                onClick={() => setShowPassengerPicker((v) => !v)}
                class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-brass)] bg-[#162022] px-3 py-1.5 text-xs font-medium text-[#9ad0c2] hover:bg-[#1e2c2f]"
              >
                Überfahrt-Liste ({state.meta.cutterPassengers.length}/12)
              </button>
            )}
            {location.anchorSpot && (
              <button
                type="button"
                onClick={() => gameStore.setModal('mind_palace')}
                class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-brass)] bg-[#1b1f2a] px-3 py-1.5 text-xs font-medium text-[#f2d388] hover:bg-[#252a38]"
              >
                {location.anchorSpot.name}
              </button>
            )}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            {visibleInspectables.map((item) => {
              const done = !item.repeatable && state.run.inspectedToday.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => gameStore.inspectObject(item.id)}
                  class={`min-h-[44px] sm:min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    done
                      ? 'border-[var(--border-subtle)] bg-[#12151d] text-[#8f887a]'
                      : 'border-[var(--border-brass)] bg-[#191e29] text-[#f4ede0] hover:bg-[#222836]'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
            {chalkMarksHere.map((mark) => {
              const found = state.meta.foundChalkMarks.includes(mark.id);
              return (
                <button
                  key={mark.id}
                  type="button"
                  onClick={() => gameStore.recordFoundChalkMark(mark.id)}
                  title={mark.note}
                  class={`min-h-[44px] sm:min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    found
                      ? 'border-[#63a388]/50 bg-[#13221d] text-[#9ad0c2]'
                      : 'border-[var(--border-subtle)] bg-[#171b24] text-[#e8e2d5] hover:border-[#d4a84f]'
                  }`}
                >
                  {mark.label}
                </button>
              );
            })}
            <span class="hidden text-[11px] text-[#9c9484] xl:inline">
              {isTouchEnvironment
                ? 'Joystick Laufen · 1 Finger Drehen · 2 Finger Zoom · Tippen Interagieren'
                : 'WASD Laufen · Shift Rennen · Ziehen Kamera · Klick Gehen · [E] Interagieren · [L] Lauschen'}
            </span>
          </div>
        </div>

        {canPickPassengers && showPassengerPicker && (
          <div class="mt-3 border-t border-[var(--border-subtle)] pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#9ad0c2]">
                Überfahrt-Liste „Weiße Witwe“: Wähle bis zu 12 Seelen (
                {state.meta.cutterPassengers.length}/12)
              </span>
              <span class="text-[11px] text-[#a59d8d]">
                Nicht ein Titel zählt an der Reling – ab 17:30 Uhr legt Kapitänin Mags Strand ab.
              </span>
            </div>
            <div class="mt-2 grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-4 md:grid-cols-5">
              {candidateNpcs.map((npc) => {
                const picked = state.meta.cutterPassengers.includes(npc.id);
                return (
                  <button
                    key={npc.id}
                    type="button"
                    onClick={() => gameStore.toggleCutterPassenger(npc.id)}
                    aria-pressed={picked}
                    class={`min-h-[38px] rounded border px-2.5 py-1 text-left text-xs transition-colors ${
                      picked
                        ? 'border-[#63a388] bg-[#1a2f2a] text-[#e8f5ef]'
                        : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c] hover:border-[#d4a84f]'
                    }`}
                  >
                    <span class="block truncate font-medium">{npc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {expanded && (
          <div class="mt-3 grid gap-4 border-t border-[var(--border-subtle)] pt-3 md:grid-cols-12">
            <div class="md:col-span-6">
              <p class="text-xs leading-relaxed text-[#e8e2d5]">{location.description}</p>
              <p class="mt-1.5 text-[11px] text-[#a59d8d]">{location.ambientHint}</p>
            </div>

            <div class="md:col-span-6">
              <h2 class="text-[11px] font-semibold tracking-wider text-[#b5ad9c] uppercase">
                Personen in diesem Bereich ({npcsHere.length})
              </h2>
              <div class="mt-1.5 space-y-1.5">
                {npcsHere.length === 0 ? (
                  <p class="text-xs text-[#8f887a]">Derzeit niemand hier.</p>
                ) : (
                  npcsHere.map(({ npc, slot }) => (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() => gameStore.startDialog(npc.id)}
                      class="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-3 py-2 text-left text-xs hover:border-[#d4a84f]"
                    >
                      <span class="truncate font-semibold text-[#f4ede0]">{npc.name}</span>
                      <span class="truncate text-[#a59d8d]">{slot.activity}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
