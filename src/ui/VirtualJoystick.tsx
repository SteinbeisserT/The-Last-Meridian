import { useRef, useState } from 'preact/hooks';

interface VirtualJoystickProps {
  onMove: (x: number, z: number, run: boolean) => void;
}

const MAX_RADIUS = 38;

export function VirtualJoystick({ onMove }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const activePointerId = useRef<number | null>(null);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    const nx = dx / MAX_RADIUS;
    const ny = dy / MAX_RADIUS;
    const mag = Math.hypot(nx, ny);
    setKnob({ x: dx, y: dy, active: true });
    onMove(nx, ny, mag > 0.85);
  };

  const reset = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0, false);
  };

  return (
    <div
      ref={baseRef}
      role="group"
      aria-label="Virtueller Steuerknüppel zum Gehen"
      onPointerDown={(e) => {
        if (activePointerId.current !== null) return;
        activePointerId.current = e.pointerId;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
      style={{ touchAction: 'none' }}
      class="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-[var(--border-brass)] bg-[#0d0f14]/88 shadow-xl"
    >
      {/* Subtle cross guides */}
      <div class="pointer-events-none absolute inset-3 rounded-full border border-dashed border-[#d4a84f]/25" />
      {/* Movable brass thumb knob */}
      <div
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        class={`pointer-events-none h-12 w-12 rounded-full border shadow-md transition-colors ${
          knob.active ? 'border-[#f4ede0] bg-[#d4a84f]' : 'border-[#d4a84f]/80 bg-[#212735]'
        }`}
      />
    </div>
  );
}
