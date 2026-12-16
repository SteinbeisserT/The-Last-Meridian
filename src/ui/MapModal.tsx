import { useEffect, useState } from 'preact/hooks';
import { Lock } from 'lucide-react';
import { evaluateCondition } from '../core/conditions';
import { gameStore } from '../core/store';
import type { GameState } from '../core/types';
import { WORLD_BUNDLE } from '../data/world';
import type { MeridianCanvasHandle } from '../render/MeridianCanvas';
import { getNpcsAtLocation } from '../systems/scheduleEngine';
import { CITY_LAYOUT, MeridianMapSvg, type PlayerMapPose } from './MeridianMapSvg';

interface MapModalProps {
  state: GameState;
  canvasHandle?: MeridianCanvasHandle | null;
}

export function MapModal({ state, canvasHandle }: MapModalProps) {
  const [pose, setPose] = useState<PlayerMapPose | null>(
    () => canvasHandle?.getPlayerMapPose() ?? null,
  );

  useEffect(() => {
    if (!canvasHandle) return;
    setPose(canvasHandle.getPlayerMapPose());
    const id = window.setInterval(() => {
      setPose(canvasHandle.getPlayerMapPose());
    }, 150);
    return () => window.clearInterval(id);
  }, [canvasHandle]);

  const handleSelectPin = (
    locationId: string,
    unlocked: boolean,
    isHere: boolean,
    label: string,
  ) => {
    if (isHere) return;
    if (!unlocked) {
      gameStore.pushToast(
        'Gebiet noch verschlossen',
        `${label} ist zu dieser Uhrzeit oder ohne passenden Schlüsselhinweis noch gesperrt.`,
        'warning',
      );
      return;
    }
    gameStore.travelToLocation(locationId);
  };

  return (
    <div
      class="fixed inset-0 z-30 flex items-center justify-center bg-[#06070a]/86 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-title"
    >
      <div class="max-h-[92dvh] w-full max-w-6xl overflow-y-auto rounded-xl border border-[var(--border-brass)] bg-[#0f1219] p-5 sm:p-6 shadow-2xl">
        <div class="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 id="map-title" class="font-display text-2xl font-bold text-[#f4ede0] sm:text-3xl">
              Große Stadtkarte von Meridian
            </h2>
            <p class="text-xs text-[#b5ad9c]">
              4 Bezirks-Terrassen (0 m / +14 m / +30 m / −8 m) rund um den Pendelturm · Noch nicht
              freigeschaltete Gebiete sind grau und verschlossen
            </p>
          </div>
          <button
            type="button"
            onClick={() => gameStore.setModal(null)}
            class="min-h-[44px] sm:min-h-[40px] rounded-lg border border-[var(--border-subtle)] bg-[#171c27] px-3.5 py-2 text-xs font-medium text-[#b5ad9c] hover:text-[#f4ede0]"
          >
            Schließen
          </button>
        </div>

        {/* Große schematische Stadtkarte */}
        <div class="mt-5 grid gap-6 rounded-xl border border-[var(--border-subtle)] bg-[#121620] p-4 sm:p-5 lg:grid-cols-[minmax(0,520px)_1fr] lg:items-center">
          <div class="mx-auto w-full max-w-[520px]">
            <MeridianMapSvg
              state={state}
              playerPose={pose}
              interactive
              onSelectLocation={handleSelectPin}
            />
          </div>

          <div class="space-y-4 text-sm text-[#cfc7b6]">
            <div>
              <div class="font-display text-xl font-semibold text-[#f4ede0]">
                Höhenstufen, Seilbahn & Gebietszugang
              </div>
              <p class="mt-1.5 text-xs leading-relaxed text-[#b5ad9c]">
                Jeder Bezirk bildet eine eigene Klippen-Terrasse über dem Weißmeer. Der helle Pfeil
                zeigt deine aktuelle Position. Ausgegraute Sektoren mit Schloss müssen erst über
                Hinweise oder Pässe im Gedankenpalast freigeschaltet werden; tippe auf jeden offenen
                Ortspunkt, um direkt dorthin zu reisen.
              </p>
            </div>

            <div class="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              {CITY_LAYOUT.districts.map((d) => {
                const districtObj = WORLD_BUNDLE.districts.find((wd) => wd.id === d.districtId);
                const unlocked = districtObj
                  ? evaluateCondition(districtObj.unlockCondition, state)
                  : true;
                return (
                  <div
                    key={d.districtId}
                    class={`flex items-center justify-between rounded-lg border px-3 py-2.5 ${
                      unlocked
                        ? 'border-[var(--border-subtle)] bg-[#161b27]'
                        : 'border-[#2b303a] bg-[#14171e] opacity-70'
                    }`}
                  >
                    <span class="flex items-center gap-2 font-medium text-[#e8e2d5]">
                      {unlocked ? (
                        <span
                          class="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: d.accentColor }}
                        />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#8d95a6]" aria-hidden="true" />
                      )}
                      {d.name.replace('Die ', '').replace('Das ', '')}
                    </span>
                    <span class="font-mono-tabular text-[#a59d8d]">
                      {unlocked ? (d.deckY > 0 ? `+${d.deckY} m` : `${d.deckY} m`) : 'Verschlossen'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div class="rounded-lg border border-[var(--border-subtle)] bg-[#0f131b] p-3 text-xs text-[#b5ad9c]">
              Im Zentrum ragt der Pendelturm bis auf <strong class="text-[#e8e2d5]">+134 m</strong>{' '}
              auf, überragt vom Chronarchen bei <strong class="text-[#d4a84f]">+430 m</strong>. Am
              Südost-Kai liegt die <strong class="text-[#e8e2d5]">„Weiße Witwe“</strong> mit zwölf
              Laternen.
            </div>
          </div>
        </div>

        {/* Detail-Liste aller Bezirke & Orte */}
        <div class="mt-5 space-y-5">
          {WORLD_BUNDLE.districts.map((district) => {
            const districtUnlocked = evaluateCondition(district.unlockCondition, state);
            const locations = WORLD_BUNDLE.locations.filter((l) => l.districtId === district.id);

            return (
              <section
                key={district.id}
                class={`rounded-xl border p-4 transition-colors ${
                  districtUnlocked
                    ? 'border-[var(--border-subtle)] bg-[#141823]'
                    : 'border-[#2a2f3a] bg-[#12151c] opacity-75'
                }`}
              >
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    {!districtUnlocked && (
                      <span
                        class="flex h-7 w-7 items-center justify-center rounded-lg border border-[#3a404d] bg-[#1b2029] text-[#9aa2b2]"
                        aria-hidden="true"
                      >
                        <Lock className="h-4 w-4" />
                      </span>
                    )}
                    <div>
                      <h3 class="font-display text-xl font-bold text-[#f4ede0]">{district.name}</h3>
                      <p class="text-xs text-[#a59d8d]">{district.subtitle}</p>
                    </div>
                  </div>
                  {!districtUnlocked && (
                    <span class="flex items-center gap-1.5 text-xs font-medium text-[#9aa2b2]">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Unbekanntes Gebiet · Zugang versperrt
                    </span>
                  )}
                </div>
                <p class="mt-2 text-sm text-[#c6beae]">
                  {districtUnlocked
                    ? district.description
                    : 'Dieses Viertel ist noch unerforscht und hinter verschlossenen Zugängen verborgen. Finde passende Beweise und Schlüsse im Gedankenpalast.'}
                </p>

                <div class="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {locations.map((loc) => {
                    const locUnlocked =
                      districtUnlocked && evaluateCondition(loc.unlockCondition, state);
                    const isHere = state.run.currentLocationId === loc.id;
                    const npcsHere = getNpcsAtLocation(WORLD_BUNDLE.npcs, loc.id, state);

                    return (
                      <button
                        key={loc.id}
                        type="button"
                        disabled={!locUnlocked || isHere}
                        onClick={() => gameStore.travelToLocation(loc.id)}
                        class={`flex min-h-[76px] flex-col justify-between rounded-lg border p-3.5 text-left transition-colors ${
                          isHere
                            ? 'border-[#d4a84f] bg-[#1e2536] text-[#f4ede0]'
                            : locUnlocked
                              ? 'border-[var(--border-subtle)] bg-[#171c28] text-[#e8e2d5] hover:border-[#d4a84f]'
                              : 'cursor-not-allowed border-[#282d37] bg-[#12151c] text-[#757c8a]'
                        }`}
                      >
                        <div class="flex items-start justify-between gap-2 text-sm font-semibold">
                          <span>{locUnlocked ? loc.name : 'Unbekannter Ort'}</span>
                          {!locUnlocked && (
                            <Lock className="h-4 w-4 shrink-0 text-[#7d8596]" aria-hidden="true" />
                          )}
                        </div>
                        <div class="mt-2 flex items-center justify-between text-xs text-[#a59d8d]">
                          <span>
                            {isHere
                              ? 'Aktueller Standort'
                              : locUnlocked
                                ? 'Reisen'
                                : 'Mit Schloss versperrt'}
                          </span>
                          {state.settings.showScheduleHints && locUnlocked && (
                            <span>{npcsHere.length} vor Ort</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
