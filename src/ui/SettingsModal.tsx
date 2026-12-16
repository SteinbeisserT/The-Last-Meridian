import { gameStore } from '../core/store';
import type { GameState } from '../core/types';
import { fullscreenManager } from '../systems/fullscreen';

interface SettingsModalProps {
  state: GameState;
}

export function SettingsModal({ state }: SettingsModalProps) {
  const { settings } = state;
  const fsState = fullscreenManager.getState();

  return (
    <div
      class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div class="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-6 shadow-2xl">
        <div class="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 id="settings-title" class="font-display text-2xl font-bold text-[#f4ede0]">
            Optionen & Zugänglichkeit
          </h2>
          <button
            type="button"
            onClick={() => gameStore.setModal(null)}
            class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-3.5 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
          >
            Schließen
          </button>
        </div>

        <div class="mt-5 space-y-5 text-sm">
          {/* Time speed */}
          <div>
            <div class="font-medium text-[#f4ede0]">Tagesgeschwindigkeit</div>
            <p class="text-xs text-[#a59d8d]">Standard 1× entspricht ca. 15 Minuten pro Tag.</p>
            <div class="mt-2 grid grid-cols-4 gap-2">
              {[0.5, 1, 1.5, 2].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => gameStore.updateSettings({ timeScale: val })}
                  class={`min-h-[44px] sm:min-h-[40px] rounded-lg border text-xs font-medium ${
                    settings.timeScale === val
                      ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f4ede0]'
                      : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c]'
                  }`}
                >
                  {val}×
                </button>
              ))}
            </div>
          </div>

          {/* Graphics Quality (Mobile / iPad / Desktop) */}
          <div>
            <div class="font-medium text-[#f4ede0]">Grafik-Qualität (3D & Akku)</div>
            <p class="text-xs text-[#a59d8d]">
              „Automatisch“ wählt auf iPad/Touch ressourcenschonende Effekte für flüssige 60 FPS.
            </p>
            <div class="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'auto', label: 'Automatisch' },
                  { id: 'high', label: 'Hoch' },
                  { id: 'eco', label: 'Energiesparen' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => gameStore.updateSettings({ graphicsQuality: opt.id })}
                  class={`min-h-[44px] sm:min-h-[40px] rounded-lg border text-xs font-medium ${
                    settings.graphicsQuality === opt.id
                      ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f4ede0]'
                      : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Joystick visibility */}
          <div>
            <div class="font-medium text-[#f4ede0]">Virtueller Touch-Joystick</div>
            <div class="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'auto', label: 'Automatisch' },
                  { id: 'always', label: 'Immer anzeigen' },
                  { id: 'off', label: 'Ausblenden' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => gameStore.updateSettings({ touchControls: opt.id })}
                  class={`min-h-[44px] sm:min-h-[40px] rounded-lg border text-xs font-medium ${
                    settings.touchControls === opt.id
                      ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f4ede0]'
                      : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Fullscreen / Zen toggle */}
          <div class="flex items-center justify-between gap-4">
            <div>
              <div class="font-medium text-[#f4ede0]">Vollbild / Kino-Modus</div>
              <p class="text-xs text-[#a59d8d]">
                Blendet Browser-Chrom oder obere Spielleisten für maximale 3D-Fläche aus.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void fullscreenManager.toggle().then((res) => {
                  if (res.mode === 'zen' && res.iosHint) {
                    gameStore.pushToast(
                      'Kino-Modus aktiv',
                      'Tipp für iPad: Über „Teilen → Zum Home-Bildschirm“ startet Meridian randlos ohne Safari-Leiste.',
                      'clue',
                    );
                  }
                });
              }}
              class="min-h-[44px] shrink-0 rounded-lg border border-[var(--border-brass)] bg-[#181d28] px-3.5 py-2 text-xs font-medium text-[#f2d388] hover:bg-[#232a38]"
            >
              {fsState.isActive ? 'Beenden' : 'Aktivieren'}
            </button>
          </div>

          {/* Font Scale */}
          <div>
            <div class="font-medium text-[#f4ede0]">Schriftgröße</div>
            <div class="mt-2 grid grid-cols-4 gap-2">
              {[
                { label: 'Klein', val: 0.9 },
                { label: 'Standard', val: 1 },
                { label: 'Groß', val: 1.15 },
                { label: 'Sehr groß', val: 1.3 },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => gameStore.updateSettings({ fontScale: opt.val })}
                  class={`min-h-[44px] sm:min-h-[40px] rounded-lg border text-xs font-medium ${
                    settings.fontScale === opt.val
                      ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f4ede0]'
                      : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Audio */}
          <div>
            <div class="flex items-center justify-between">
              <span class="font-medium text-[#f4ede0]">Audio-Lautstärke</span>
              <button
                type="button"
                onClick={() => gameStore.updateSettings({ muted: !settings.muted })}
                class="min-h-[44px] sm:min-h-[40px] rounded border border-[var(--border-subtle)] px-3 text-xs text-[#e8e2d5]"
              >
                {settings.muted ? 'Stummgeschaltet' : 'Ton aktiv'}
              </button>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.masterVolume}
              onInput={(e) =>
                gameStore.updateSettings({
                  masterVolume: parseFloat((e.target as HTMLInputElement).value),
                })
              }
              aria-label="Audio-Lautstärke"
              class="mt-2 w-full accent-[#d4a84f]"
            />
          </div>

          {/* Führungsmodus (A / B / C) */}
          <div>
            <div class="font-medium text-[#f4ede0]">Führungsmodus</div>
            <p class="text-xs text-[#a59d8d]">
              Bestimmt, wie stark Tick und das Journal dich durch Meridian begleiten.
            </p>
            <div class="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'explorer', label: 'A · Entdecker', sub: 'Nur Journal' },
                  { id: 'standard', label: 'B · Standard', sub: 'Karten-Zeiten & Tick' },
                  { id: 'guided', label: 'C · Geführt', sub: 'Proaktive Impulse' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => gameStore.setGuidanceMode(opt.id)}
                  class={`min-h-[48px] rounded-lg border px-2 py-1.5 text-center text-xs font-medium ${
                    state.meta.guidanceMode === opt.id
                      ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f4ede0]'
                      : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c]'
                  }`}
                >
                  <div>{opt.label}</div>
                  <div class="text-[10px] opacity-75">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div class="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <label class="flex cursor-pointer items-center justify-between gap-4">
              <span class="text-[#e8e2d5]">Morgenvorschlag um 06:00 („Heute vielleicht: …“)</span>
              <input
                type="checkbox"
                checked={settings.showMorningSuggestion}
                onChange={(e) =>
                  gameStore.updateSettings({
                    showMorningSuggestion: (e.target as HTMLInputElement).checked,
                  })
                }
                class="h-5 w-5 accent-[#d4a84f]"
              />
            </label>

            <label class="flex cursor-pointer items-center justify-between gap-4">
              <span class="text-[#e8e2d5]">Dezentes Aufmerksamkeits-Glimmen & Karten-Zeiten</span>
              <input
                type="checkbox"
                checked={settings.showWorldMarkers}
                onChange={(e) =>
                  gameStore.updateSettings({
                    showWorldMarkers: (e.target as HTMLInputElement).checked,
                  })
                }
                class="h-5 w-5 accent-[#d4a84f]"
              />
            </label>

            <label class="flex cursor-pointer items-center justify-between gap-4">
              <span class="text-[#e8e2d5]">Kreide-Uhren der Früheren an Wänden</span>
              <input
                type="checkbox"
                checked={settings.showChalkMarks}
                onChange={(e) =>
                  gameStore.updateSettings({
                    showChalkMarks: (e.target as HTMLInputElement).checked,
                  })
                }
                class="h-5 w-5 accent-[#d4a84f]"
              />
            </label>

            <label class="flex cursor-pointer items-center justify-between gap-4">
              <span class="text-[#e8e2d5]">Erhöhter Kontrast</span>
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={(e) =>
                  gameStore.updateSettings({ highContrast: (e.target as HTMLInputElement).checked })
                }
                class="h-5 w-5 accent-[#d4a84f]"
              />
            </label>

            <label class="flex cursor-pointer items-center justify-between gap-4">
              <span class="text-[#e8e2d5]">Bewegungen reduzieren</span>
              <input
                type="checkbox"
                checked={settings.reduceMotion}
                onChange={(e) =>
                  gameStore.updateSettings({ reduceMotion: (e.target as HTMLInputElement).checked })
                }
                class="h-5 w-5 accent-[#d4a84f]"
              />
            </label>

            <label class="flex cursor-pointer items-center justify-between gap-4">
              <span class="text-[#e8e2d5]">Anwesenheits-Zähler auf Stadtkarte anzeigen</span>
              <input
                type="checkbox"
                checked={settings.showScheduleHints}
                onChange={(e) =>
                  gameStore.updateSettings({
                    showScheduleHints: (e.target as HTMLInputElement).checked,
                  })
                }
                class="h-5 w-5 accent-[#d4a84f]"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
