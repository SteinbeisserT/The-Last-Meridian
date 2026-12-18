import { useEffect, useRef } from 'preact/hooks';
import type { CutsceneCameraState } from '../core/cutscene';
import { DioramaRenderer } from './dioramaRenderer';

export interface MeridianCanvasHandle {
  setVirtualMove: (x: number, z: number, run?: boolean) => void;
  triggerPrimaryInteract: () => void;
  triggerEavesdrop: () => void;
  triggerFollow: () => void;
  setCutsceneOverride: (override: CutsceneCameraState | null) => void;
  getPlayerMapPose: () => {
    x: number;
    z: number;
    playerYaw: number;
    cameraYaw: number;
  } | null;
}

interface MeridianCanvasProps {
  onReady?: (handle: MeridianCanvasHandle | null) => void;
}

export function MeridianCanvas({ onReady }: MeridianCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const renderer = new DioramaRenderer(el);
    onReady?.({
      setVirtualMove: (x, z, run) => renderer.setVirtualMove(x, z, run),
      triggerPrimaryInteract: () => renderer.triggerPrimaryInteract(),
      triggerEavesdrop: () => renderer.triggerEavesdrop(),
      triggerFollow: () => renderer.triggerFollow(),
      setCutsceneOverride: (override) => renderer.setCutsceneOverride(override),
      getPlayerMapPose: () => renderer.getPlayerMapPose(),
    });

    return () => {
      onReady?.(null);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{ touchAction: 'none' }}
      class="fixed inset-0 z-0 h-dvh w-full overflow-hidden bg-[#10141c]"
      aria-label="3D-Ansicht der Stadt Meridian"
    />
  );
}
