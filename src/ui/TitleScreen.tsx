import { useState } from 'preact/hooks';
import { gameStore } from '../core/store';
import { listSaveSlots } from '../core/storage';
import type { GenderOption } from '../core/types';

export function TitleScreen() {
  const [name, setName] = useState('Elena');
  const [gender, setGender] = useState<GenderOption>('female');
  const hasAutosave = listSaveSlots().some((s) => s.slotId === 'autosave');

  const handleStart = (e: Event) => {
    e.preventDefault();
    gameStore.startNewGame({ name: name.trim() || 'Elena', gender });
  };

  const handleResume = () => {
    gameStore.tryResumeAutosave();
  };

  return (
    <main
      style={{
        paddingTop: 'max(1.5rem, var(--safe-top))',
        paddingBottom: 'max(1.5rem, var(--safe-bottom))',
        paddingLeft: 'max(1rem, var(--safe-left))',
        paddingRight: 'max(1rem, var(--safe-right))',
      }}
      class="relative z-10 flex min-h-dvh items-center justify-center"
    >
      <div class="w-full max-w-2xl rounded-xl border border-[var(--border-brass)] bg-[#0d0f14]/92 p-6 shadow-2xl md:p-10">
        <p class="text-xs tracking-[0.18em] text-[#d4a84f] uppercase">
          3. Nebelmond, Jahr 214 · Für Marren tickt die letzte Stunde
        </p>
        <h1 class="font-display mt-2 text-4xl font-bold tracking-tight text-[#f4ede0] md:text-5xl [text-wrap:balance]">
          Die Letzte Stunde von Meridian
        </h1>
        <p class="mt-4 text-base leading-relaxed text-[#c6beae]">
          Die schwebende Stadt Meridian treibt auf einem endlosen Nebelozean. Jeden Tag um Punkt
          18:00 Uhr schlägt der gigantische Chronarch am Himmel – und die Stadt stürzt in den
          Abgrund. Um 06:00 Uhr erwachst du als ehemalige Uhrmacherin Marren im Atelier „Zur Letzten
          Stunde“. Niemand sonst erinnert sich, doch jede Schleife kostet ein Stück deines eigenen
          Gedächtnisses.
        </p>

        <form onSubmit={handleStart} class="mt-8 space-y-6">
          <div class="grid gap-5 md:grid-cols-2">
            <label class="block">
              <span class="block text-sm font-medium text-[#e8e2d5]">Name der Figur</span>
              <input
                type="text"
                maxLength={28}
                value={name}
                onInput={(e) => setName((e.target as HTMLInputElement).value)}
                placeholder="z. B. Elena, Tarin, Clara..."
                class="mt-2 w-full rounded-lg border border-[var(--border-subtle)] bg-[#151922] px-4 py-2.5 text-base text-[#f4ede0] placeholder:text-[#7c7669] focus:border-[#d4a84f] focus:outline-none"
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
                    class={`min-h-[44px] rounded-lg border px-2 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      gender === opt.id
                        ? 'border-[#d4a84f] bg-[#d4a84f]/20 text-[#f5eedc]'
                        : 'border-[var(--border-subtle)] bg-[#151922] text-[#b5ad9c] hover:text-[#f4ede0]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              class="min-h-[44px] rounded-lg bg-[#d4a84f] px-6 py-2.5 text-sm font-semibold text-[#111319] transition-colors hover:bg-[#e3b962] whitespace-nowrap"
            >
              Schleife 1 beginnen
            </button>

            {hasAutosave && (
              <button
                type="button"
                onClick={handleResume}
                class="min-h-[44px] rounded-lg border border-[var(--border-brass)] bg-[#151922] px-5 py-2.5 text-sm font-medium text-[#e8e2d5] transition-colors hover:bg-[#1c222e] whitespace-nowrap"
              >
                Letzten Spielstand fortsetzen
              </button>
            )}
          </div>
        </form>

        <div class="mt-8 border-t border-[var(--border-subtle)] pt-4 text-xs leading-relaxed text-[#9c9484]">
          <div>
            3D-Steuerung: WASD / Pfeile oder Klick zum Gehen · Ziehen für Kamera · [E] Interagieren
            · [L] Lauschen · [F] Verfolgen · [G] Gedankenpalast · [K] Karte · [J] Journal
          </div>
          <div class="mt-1">
            Touch / iPad: Virtueller Stick links · 1 Finger Kamera · 2 Finger Zoom · Tippen zum
            Gehen & Interagieren
          </div>
        </div>
      </div>
    </main>
  );
}
