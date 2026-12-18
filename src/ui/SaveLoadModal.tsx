import { useState } from 'preact/hooks';
import { deleteSaveSlot, listSaveSlots } from '../core/storage';
import { gameStore } from '../core/store';
import { formatGameTime } from '../core/time';

export function SaveLoadModal() {
  const [slots, setSlots] = useState(() => listSaveSlots());
  const [importError, setImportError] = useState<string | null>(null);
  const canSaveCurrentRun = gameStore.getState().meta.hasStarted;

  const refresh = () => setSlots(listSaveSlots());

  const handleSaveSlot = (slotId: string, label: string) => {
    gameStore.saveToSlot(slotId, label);
    refresh();
  };

  const handleLoadSlot = (slotId: string) => {
    gameStore.loadFromSlot(slotId);
  };

  const handleDeleteSlot = (slotId: string) => {
    deleteSaveSlot(slotId);
    refresh();
  };

  const handleExport = () => {
    const json = gameStore.exportCurrentSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-spielstand-schleife-${gameStore.getState().meta.loopCount}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = gameStore.importSave(text);
      setImportError(ok ? null : 'Ungültige oder beschädigte Spielstand-Datei.');
      refresh();
    };
    reader.readAsText(file);
  };

  const manualSlots = [
    { id: 'slot_1', label: 'Speicherplatz 1' },
    { id: 'slot_2', label: 'Speicherplatz 2' },
    { id: 'slot_3', label: 'Speicherplatz 3' },
  ];

  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saves-title"
    >
      <div class="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-6 shadow-2xl">
        <div class="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <h2 id="saves-title" class="font-display text-2xl font-bold text-[#f4ede0]">
            {canSaveCurrentRun ? 'Speichern & Laden' : 'Spielstände & Import'}
          </h2>
          <button
            type="button"
            onClick={() => gameStore.setModal(null)}
            class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-3.5 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
          >
            Schließen
          </button>
        </div>

        <div class="mt-5 space-y-3">
          {manualSlots.map((slot) => {
            const existing = slots.find((s) => s.slotId === slot.id);
            return (
              <div
                key={slot.id}
                class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[#141823] p-4"
              >
                <div>
                  <div class="text-sm font-semibold text-[#f4ede0]">{slot.label}</div>
                  {existing ? (
                    <div class="mt-1 text-xs text-[#a59d8d]">
                      Schleife {existing.loopCount} · {formatGameTime(existing.minutesOfDay)} Uhr ·{' '}
                      {existing.locationName} · {existing.factsCount} Fakten
                    </div>
                  ) : (
                    <div class="mt-1 text-xs text-[#706a5e]">Leer</div>
                  )}
                </div>

                <div class="flex items-center gap-2">
                  {canSaveCurrentRun && (
                    <button
                      type="button"
                      onClick={() => handleSaveSlot(slot.id, slot.label)}
                      class="min-h-[44px] sm:min-h-[38px] rounded-lg bg-[#d4a84f] px-3 py-1.5 text-xs font-semibold text-[#111319] hover:bg-[#e5ba62]"
                    >
                      Speichern
                    </button>
                  )}
                  {existing && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLoadSlot(slot.id)}
                        class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#191f2d] px-3 py-1.5 text-xs font-medium text-[#e8e2d5] hover:border-[#d4a84f]"
                      >
                        Laden
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(slot.id)}
                        class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#191f2d] px-3 py-1.5 text-xs font-medium text-[#d96b43] hover:border-[#d96b43]"
                      >
                        Löschen
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {slots.find((s) => s.slotId === 'autosave') && (
            <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[#121620] p-4">
              <div>
                <div class="text-sm font-semibold text-[#f4ede0]">Automatischer Spielstand</div>
                <div class="mt-1 text-xs text-[#a59d8d]">
                  Schleife {slots.find((s) => s.slotId === 'autosave')?.loopCount} ·{' '}
                  {formatGameTime(slots.find((s) => s.slotId === 'autosave')?.minutesOfDay ?? 360)}{' '}
                  Uhr
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleLoadSlot('autosave')}
                class="min-h-[44px] sm:min-h-[38px] rounded-lg border border-[var(--border-subtle)] bg-[#191f2d] px-3 py-1.5 text-xs font-medium text-[#e8e2d5] hover:border-[#d4a84f]"
              >
                Autosave laden
              </button>
            </div>
          )}
        </div>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          {canSaveCurrentRun ? (
            <button
              type="button"
              onClick={handleExport}
              class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-brass)] bg-[#171c27] px-4 py-2 text-xs font-medium text-[#f2d388] hover:bg-[#222836]"
            >
              Als JSON-Datei exportieren
            </button>
          ) : (
            <span class="text-xs text-[#9c9484]">
              Importiere eine gesicherte Datei oder lade einen gespeicherten Platz.
            </span>
          )}

          <label class="inline-flex min-h-[44px] sm:min-h-[40px] cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-4 py-2 text-xs font-medium text-[#e8e2d5] hover:border-[#d4a84f]">
            JSON-Datei importieren
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              class="sr-only"
            />
          </label>
        </div>
        {importError && <p class="mt-3 text-xs text-[#d96b43]">{importError}</p>}
      </div>
    </div>
  );
}
