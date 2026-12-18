interface TickBirdArtProps {
  className?: string;
  perched?: boolean;
  facing?: 'right' | 'left';
  animated?: boolean;
}

/**
 * Custom vector illustration of Tick, the brass clockwork sparrow from Meridian.
 */
export function TickBirdArt({
  className = 'h-20 w-24',
  perched = false,
  facing = 'right',
  animated = true,
}: TickBirdArtProps) {
  return (
    <svg
      viewBox="0 0 120 96"
      class={`${className} ${animated ? 'animate-tick-bob' : ''}`}
      style={facing === 'left' ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      {/* Tail feathers */}
      <path d="M18 52 L34 45 L37 54 L14 60 Z" fill="#9c5e27" />
      <path d="M21 59 L36 53 L39 59 L17 65 Z" fill="#b87333" />

      {/* Two fine brass legs */}
      <line x1="56" y1="67" x2="56" y2="86" stroke="#c5962c" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="68" y1="67" x2="68" y2="86" stroke="#c5962c" strokeWidth="3.2" strokeLinecap="round" />
      {!perched && (
        <>
          <path d="M51 86 H61" stroke="#b68443" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M63 86 H73" stroke="#b68443" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {/* Main copper-amber sparrow torso & head */}
      <path
        d="M32 54 C33 38, 52 33, 66 36 C71 25, 86 21, 93 29 C97 34, 96 42, 91 47 C89 60, 77 69, 61 69 C45 69, 32 62, 32 54 Z"
        fill="#b87333"
      />
      {/* Subtle warm belly highlight */}
      <path
        d="M44 58 C53 66, 73 66, 83 56 C75 61, 56 62, 44 58 Z"
        fill="#cc8843"
        opacity="0.7"
      />

      {/* Brass winding-ring wing motif */}
      <circle
        cx="58"
        cy="49"
        r="10.5"
        fill="none"
        stroke="#d4a84f"
        strokeWidth="3.2"
      />
      <circle cx="58" cy="49" r="3.2" fill="#9c5e27" stroke="#d4a84f" strokeWidth="1.5" />

      {/* Sharp golden beak */}
      <path d="M93 31 L110 36 L93 41 Z" fill="#d4a84f" />
      <path d="M93 36 L106 36" stroke="#8e6520" strokeWidth="1" />

      {/* Eye */}
      <circle cx="84.5" cy="33" r="3" fill="#171310" />
      <circle cx="85.4" cy="32" r="0.9" fill="#f4ede0" />
    </svg>
  );
}
