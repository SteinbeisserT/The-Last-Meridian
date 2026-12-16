import { useEffect, useState } from 'preact/hooks';
import { Maximize2 } from 'lucide-react';
import { gameStore, WORLD_INDEX } from '../core/store';
import type { GameState } from '../core/types';
import type { MeridianCanvasHandle } from '../render/MeridianCanvas';
import { MeridianMapSvg, type PlayerMapPose } from './MeridianMapSvg';

interface MinimapProps {
  state: GameState;
  canvasHandle: MeridianCanvasHandle | null;
  isZenMode: boolean;
}

export function Minimap({ state, canvasHandle, isZenMode }: MinimapProps) {
  const [pose, setPose] = useState<PlayerMapPose | null>(
    () => canvasHandle?.getPlayerMapPose() ?? null,
  );

  useEffect(() => {
    if (!canvasHandle) return;
    setPose(canvasHandle.getPlayerMapPose());
    const id = window.setInterval(() => {
      setPose(canvasHandle.getPlayerMapPose());
    }, 120);
    return () => window.clearInterval(id);
  }, [canvasHandle]);

  const loc = WORLD_INDEX.locationsById[state.run.currentLocationId];
  const shortLoc = loc ? loc.name.split(' (')[0] : 'Meridian';

  return (
    <div
      style={{
        paddingRight: 'max(0.75rem, var(--safe-right))',
        paddingTop: isZenMode ? 'max(3.75rem, var(--safe-top))' : '0.75rem',
      }}
      class="pointer-events-none relative z-10 flex justify-end px-3 sm:px-4"
    >
      <button
        type="button"
        onClick={() => gameStore.setModal('map')}
        title="Große Stadtkarte öffnen [K]"
        aria-label="Minimap – Klicken für große Stadtkarte"
        class="pointer-events-auto group flex w-36 flex-col items-center rounded-xl border border-[var(--border-brass)] bg-[#0d0f14]/90 p-2 shadow-2xl transition-colors hover:border-[#f2c35e] hover:bg-[#131722] sm:w-44"
      >
        <div class="relative w-full aspect-square overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[#090c11] p-0.5">
          <MeridianMapSvg state={state} playerPose={pose} compact />
          <span
            aria-hidden="true"
            class="absolute right-1.5 bottom-1.5 flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-brass)] bg-[#11151f]/90 text-[#d4a84f] opacity-85 transition-opacity group-hover:opacity-100"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </span>
        </div>

        <div class="mt-1.5 flex w-full items-center justify-between gap-1.5 px-1 text-[11px] text-[#e8e2d5]">
          <span class="truncate font-medium">{shortLoc}</span>
          <span class="font-mono-tabular shrink-0 text-[10px] text-[#d4a84f]">[K]</span>
        </div>
      </button>
    </div>
  );
}
