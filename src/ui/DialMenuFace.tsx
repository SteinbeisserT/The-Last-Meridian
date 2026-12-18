import { useEffect, useRef, useState } from 'preact/hooks';
import { audioEngine } from '../systems/audioEngine';

export interface DialMarkItem {
  id: string;
  label: string;
  hourLabel: string; // e.g. '12 Uhr', '2 Uhr'
  disabled?: boolean;
  corrupted?: boolean;
  hint?: string;
}

interface DialMenuFaceProps {
  marks: DialMarkItem[]; // expects 6 items ordered clockwise: 12, 2, 4, 6, 8, 10
  activeMarkId: string;
  onSelectMark: (markId: string) => void;
  onActivateMark: (markId: string) => void;
  displayMinutes?: number;
  pendulumMoving?: boolean;
  zoomingToSix?: boolean;
  variant?: 'chronarch' | 'pocket_watch';
  reduceMotion?: boolean;
  className?: string;
}

// Percentage coordinates inside the circular dial for 12, 2, 4, 6, 8, 10 o'clock marks.
// Tuned so >=56px tall pill labels never collide even on 340px-470px viewports.
const MARK_COORDS: ReadonlyArray<{ x: number; y: number; angleDeg: number }> = [
  { x: 50, y: 18.5, angleDeg: 0 }, // 12 Uhr
  { x: 75, y: 37.5, angleDeg: 60 }, // 2 Uhr
  { x: 75, y: 62.5, angleDeg: 120 }, // 4 Uhr
  { x: 50, y: 81.5, angleDeg: 180 }, // 6 Uhr
  { x: 25, y: 62.5, angleDeg: 240 }, // 8 Uhr
  { x: 25, y: 37.5, angleDeg: 300 }, // 10 Uhr
];

function computeShortestRotation(prevDeg: number, targetModDeg: number): number {
  const prevNorm = ((prevDeg % 360) + 360) % 360;
  const targetNorm = ((targetModDeg % 360) + 360) % 360;
  const delta = ((targetNorm - prevNorm + 540) % 360) - 180;
  return prevDeg + delta;
}

export function DialMenuFace({
  marks,
  activeMarkId,
  onSelectMark,
  onActivateMark,
  displayMinutes = 360,
  pendulumMoving = true,
  zoomingToSix = false,
  variant = 'chronarch',
  reduceMotion = false,
  className = '',
}: DialMenuFaceProps) {
  const dialRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    hasDragged: boolean;
    startedOnButton: boolean;
    lastIndex: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    hasDragged: false,
    startedOnButton: false,
    lastIndex: -1,
  });

  const activeIndexRaw = marks.findIndex((m) => m.id === activeMarkId);
  const activeIndex = activeIndexRaw >= 0 ? activeIndexRaw : 0;

  const [pointerAngleDeg, setPointerAngleDeg] = useState<number>(() => activeIndex * 60);
  const [liveDragAngleDeg, setLiveDragAngleDeg] = useState<number | null>(null);

  useEffect(() => {
    const targetMod = zoomingToSix ? 180 : activeIndex * 60;
    setPointerAngleDeg((prev) => computeShortestRotation(prev, targetMod));
  }, [activeIndex, zoomingToSix]);

  const effectiveAngleDeg =
    liveDragAngleDeg !== null ? liveDragAngleDeg : pointerAngleDeg;

  const selectIndexWithNote = (idx: number) => {
    const target = marks[idx];
    if (!target) return;
    if (target.id !== activeMarkId) {
      audioEngine.playMenuNote(idx);
      onSelectMark(target.id);
    }
  };

  const angleFromClientPoint = (clientX: number, clientY: number): { deg: number; idx: number } | null => {
    const el = dialRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const rad = Math.atan2(dx, -dy);
    const deg = ((rad * 180) / Math.PI + 360) % 360;
    const idx = Math.round(deg / 60) % 6;
    return { deg, idx };
  };

  const handleDialPointerDown = (e: PointerEvent) => {
    if (zoomingToSix) return;
    const targetEl = e.target as HTMLElement | null;
    const startedOnButton = Boolean(targetEl?.closest('button[data-dial-mark="true"]'));
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      hasDragged: false,
      startedOnButton,
      lastIndex: activeIndex,
    };
  };

  const handleDialPointerMove = (e: PointerEvent) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
    if (!st.hasDragged && dist < 12) return;
    st.hasDragged = true;

    const hit = angleFromClientPoint(e.clientX, e.clientY);
    if (!hit) return;
    setLiveDragAngleDeg((prev) =>
      computeShortestRotation(prev ?? pointerAngleDeg, hit.deg),
    );
    if (hit.idx !== st.lastIndex) {
      st.lastIndex = hit.idx;
      selectIndexWithNote(hit.idx);
    }
  };

  const handleDialPointerUp = (e: PointerEvent) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const didDrag = st.hasDragged;
    const startedOnButton = st.startedOnButton;
    dragStateRef.current.active = false;
    dragStateRef.current.hasDragged = false;
    setLiveDragAngleDeg(null);

    if (didDrag) {
      const hit = angleFromClientPoint(e.clientX, e.clientY);
      const chosenIdx = hit ? hit.idx : activeIndex;
      const chosen = marks[chosenIdx];
      if (chosen) {
        onSelectMark(chosen.id);
        onActivateMark(chosen.id);
      }
    } else if (!startedOnButton) {
      const hit = angleFromClientPoint(e.clientX, e.clientY);
      if (hit) {
        selectIndexWithNote(hit.idx);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (zoomingToSix) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      selectIndexWithNote((activeIndex + 1) % marks.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      selectIndexWithNote((activeIndex - 1 + marks.length) % marks.length);
    }
  };

  // Faint background clockwork hands reflecting the in-game hour/minute
  const minuteAngleDeg = (displayMinutes % 60) * 6;
  const hourAngleDeg = ((displayMinutes / 60) % 12) * 30;

  return (
    <div
      class={`relative flex flex-col items-center select-none ${
        zoomingToSix && !reduceMotion
          ? 'transition-transform duration-500 ease-in scale-[1.22] opacity-80'
          : 'transition-transform duration-300 scale-100 opacity-100'
      } ${className}`}
    >
      {/* Pocket-watch crown & open hinged brass cover */}
      {variant === 'pocket_watch' && (
        <div class="relative z-10 -mb-3 flex flex-col items-center">
          <div class="h-5 w-7 rounded-t-full border-2 border-[#d4a84f] bg-[#1b1611]" />
          <div class="-mt-1 h-2.5 w-5 rounded-sm bg-gradient-to-b from-[#e4ba60] to-[#9b7120]" />
        </div>
      )}

      {/* Main Circular Chronarch / Pocket-Watch Dial */}
      <div
        ref={dialRef}
        onPointerDown={handleDialPointerDown}
        onPointerMove={handleDialPointerMove}
        onPointerUp={handleDialPointerUp}
        onPointerCancel={() => {
          dragStateRef.current.active = false;
          setLiveDragAngleDeg(null);
        }}
        onKeyDown={handleKeyDown}
        role="region"
        aria-label={
          variant === 'pocket_watch' ? 'Taschenuhr-Pausenmenü' : 'Chronarch-Zifferblatt'
        }
        class="relative aspect-square w-[min(92vw,468px)] touch-none rounded-full"
      >
        {/* SVG Face: Brass Frame, 12 Ticks, Concentric Guide Ring, Time Hands & Cursor Hand */}
        <svg
          viewBox="0 0 400 400"
          class="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="meridianDialBg" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#261f18" />
              <stop offset="72%" stopColor="#1e1812" />
              <stop offset="100%" stopColor="#16110d" />
            </radialGradient>
            <linearGradient id="meridianBrassRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#dfb458" />
              <stop offset="50%" stopColor="#b8882b" />
              <stop offset="100%" stopColor="#cfa03b" />
            </linearGradient>
          </defs>

          {/* Outer warm rim & dark dial face */}
          <circle
            cx="200"
            cy="200"
            r="190"
            fill="url(#meridianDialBg)"
            stroke="url(#meridianBrassRim)"
            strokeWidth={variant === 'pocket_watch' ? 14 : 15}
          />
          <circle
            cx="200"
            cy="200"
            r="177"
            fill="none"
            stroke="#d4a84f"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />

          {/* Subtle inner concentric guide track */}
          <circle
            cx="200"
            cy="200"
            r="96"
            fill="none"
            stroke="#d4a84f"
            strokeOpacity="0.16"
            strokeWidth="1.2"
          />

          {/* 12 Hour Ticks around the perimeter */}
          {Array.from({ length: 12 }).map((_, i) => {
            const deg = i * 30;
            const isCardinal = i % 3 === 0;
            const isMenuSlot = i % 2 === 0;
            return (
              <g key={i} transform={`rotate(${deg} 200 200)`}>
                <line
                  x1="200"
                  y1={isCardinal ? 27 : 31}
                  x2="200"
                  y2={isCardinal ? 43 : 42}
                  stroke={isCardinal ? '#e8dfd0' : isMenuSlot ? '#8f8370' : '#736858'}
                  strokeWidth={isCardinal ? 2.6 : 1.7}
                  strokeLinecap="round"
                  opacity={isCardinal ? 0.85 : 0.65}
                />
              </g>
            );
          })}

          {/* Faint ambient Chronarch time hands reflecting current / last save time */}
          <g opacity="0.26">
            <line
              x1="200"
              y1="200"
              x2="200"
              y2="128"
              stroke="#e6d6b5"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${hourAngleDeg} 200 200)`}
            />
            <line
              x1="200"
              y1="200"
              x2="200"
              y2="98"
              stroke="#d4a84f"
              strokeWidth="2.2"
              strokeLinecap="round"
              transform={`rotate(${minuteAngleDeg} 200 200)`}
            />
          </g>

          {/* Active Brass Cursor Hand pointing at selected hour mark */}
          <g
            style={{
              transform: `rotate(${effectiveAngleDeg}deg)`,
              transformOrigin: '200px 200px',
              transition:
                liveDragAngleDeg !== null || reduceMotion
                  ? 'none'
                  : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Counterweight tail */}
            <line
              x1="200"
              y1="200"
              x2="200"
              y2="232"
              stroke="#d4a84f"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Main pointer blade */}
            <line
              x1="200"
              y1="200"
              x2="200"
              y2="96"
              stroke="#dfb458"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="200" cy="100" r="2.5" fill="#f7e8bc" />
          </g>

          {/* Central Amber Clockwork Hub */}
          <circle cx="200" cy="200" r="20" fill="#b87333" stroke="#dfb458" strokeWidth="2.5" />
          <circle cx="200" cy="200" r="6.5" fill="#1b1611" />
        </svg>

        {/* Six Interactive Hour-Mark Buttons (>=56px touch height) */}
        {marks.slice(0, 6).map((mark, idx) => {
          const coord = MARK_COORDS[idx];
          const isSelected = mark.id === activeMarkId && !zoomingToSix;
          const isCorrupted = Boolean(mark.corrupted);

          return (
            <button
              key={mark.id}
              type="button"
              data-dial-mark="true"
              data-mark-id={mark.id}
              aria-label={`${mark.hourLabel}: ${mark.label}${mark.hint ? ` (${mark.hint})` : ''}`}
              aria-pressed={isSelected}
              style={{
                left: `${coord.x}%`,
                top: `${coord.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              onPointerEnter={() => selectIndexWithNote(idx)}
              onFocus={() => selectIndexWithNote(idx)}
              onClick={() => {
                onSelectMark(mark.id);
                onActivateMark(mark.id);
              }}
              class={`absolute z-10 flex min-h-[56px] min-w-[116px] sm:min-w-[144px] max-w-[168px] flex-col items-center justify-center rounded-full border px-3.5 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-[#f2c35e] ${
                isCorrupted
                  ? isSelected
                    ? 'border-[#8e8577] bg-[#36322d] text-[#d4ccc0] shadow-md'
                    : 'border-[#5f584e] bg-[#211e1a]/95 text-[#9c9387] hover:border-[#8e8577]'
                  : isSelected
                    ? 'border-[#f1ca72] bg-[#d4a84f] text-[#111319] shadow-[0_6px_22px_rgba(212,168,79,0.28)]'
                    : 'border-[#b68443]/85 bg-[#1b1611]/95 text-[#f4ede0] hover:border-[#e6be6a] hover:bg-[#272017]'
              }`}
            >
              <span class="text-xs sm:text-sm font-semibold leading-tight whitespace-nowrap">
                {mark.label}
              </span>
              {mark.corrupted && (
                <span class="text-[10px] font-medium opacity-85 whitespace-nowrap">
                  Beschädigt
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Swinging (or 18:01 stationary) Chronarch Pendulum below the dial */}
      {variant === 'chronarch' && (
        <div
          class="pointer-events-none relative -mt-2 h-16 w-20 overflow-visible"
          aria-hidden="true"
        >
          <div
            class={`mx-auto flex h-full w-10 flex-col items-center ${
              pendulumMoving && !reduceMotion ? 'animate-pendulum-swing' : ''
            }`}
          >
            <div class="h-9 w-1 rounded-b bg-[#c5962c]" />
            <div class="-mt-1 h-7 w-7 rounded-full border-2 border-[#e3b962] bg-[#d4a84f] shadow-[0_4px_14px_rgba(212,168,79,0.35)]" />
          </div>
        </div>
      )}
    </div>
  );
}
