import { gameStore } from '../core/store';

export function CreditsModal() {
  return (
    <div
      class="fixed inset-0 z-40 flex items-center justify-center bg-[#06070a]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
    >
      <div class="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-6 shadow-2xl">
        <div class="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-xs tracking-[0.16em] text-[#d4a84f] uppercase">
              Meridian · Chronik & Technik
            </p>
            <h2 id="credits-title" class="font-display mt-1 text-2xl font-bold text-[#f4ede0]">
              Mitwirkende & Lizenzen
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

        <div class="mt-5 space-y-5 text-sm leading-relaxed text-[#d7cfbe]">
          <section>
            <h3 class="text-xs font-semibold tracking-[0.14em] text-[#d4a84f] uppercase">
              Werk & Weltbau
            </h3>
            <p class="mt-1.5">
              <strong class="text-[#f4ede0]">Die Letzte Stunde von Meridian</strong> — Interaktives
              Zeitschleifen-Kammerspiel über Gedächtnis, Vertrauen und das Weißmeer. Weltgeometrie,
              Dialoge, Gedankenpalast, Lenores Melodie und prozedurale Uhrmacher-Klangwelt wurden
              speziell für dieses Spiel entworfen.
            </p>
          </section>

          <section class="border-t border-[var(--border-subtle)] pt-4">
            <h3 class="text-xs font-semibold tracking-[0.14em] text-[#d4a84f] uppercase">
              Eingesetzte Open-Source-Bibliotheken
            </h3>
            <ul class="mt-2 space-y-2 text-xs text-[#b8b0a0]">
              <li>
                <strong class="text-[#ece4d4]">Preact</strong> · Reaktive Benutzeroberfläche (MIT-Lizenz)
              </li>
              <li>
                <strong class="text-[#ece4d4]">Three.js & Postprocessing</strong> · 3D-Stadtgeometrie,
                Licht und Nebelozean (MIT-Lizenz)
              </li>
              <li>
                <strong class="text-[#ece4d4]">Rapier3D (Dimforge)</strong> · Kollisions- und
                Bewegungsphysik (Apache-2.0-Lizenz)
              </li>
              <li>
                <strong class="text-[#ece4d4]">Tailwind CSS & Zod</strong> · Gestaltungssystem und
                Spielstand-Validierung (MIT-Lizenz)
              </li>
              <li>
                <strong class="text-[#ece4d4]">Web Audio API</strong> · Prozedurale Synthese von
                Uhrwerk, Glocken und Ticks Pfeifen ohne externe Audiodateien
              </li>
            </ul>
          </section>

          <section class="border-t border-[var(--border-subtle)] pt-4">
            <h3 class="text-xs font-semibold tracking-[0.14em] text-[#d4a84f] uppercase">
              Schriften
            </h3>
            <p class="mt-1.5 text-xs text-[#b8b0a0]">
              Cormorant Garamond, Plus Jakarta Sans und JetBrains Mono (SIL Open Font License 1.1).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
