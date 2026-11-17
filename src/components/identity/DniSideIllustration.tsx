export interface DniSideIllustrationProps {
  readonly side: 'FRONT' | 'BACK';
  readonly className?: string;
}

/** US 34: miniatura del DNI que indica qué lado se pide (frente con foto, dorso con código de barras). */
export function DniSideIllustration({
  side,
  className = 'h-9 w-14',
}: DniSideIllustrationProps) {
  return (
    <svg
      viewBox="0 0 64 40"
      aria-hidden="true"
      data-testid={`dni-illustration-${side.toLowerCase()}`}
      className={`flex-none ${className}`}
    >
      <rect
        x="1"
        y="1"
        width="62"
        height="38"
        rx="5"
        className="fill-brand-blue-tint stroke-brand-blue"
        strokeWidth="2"
      />
      {side === 'FRONT' ? (
        <g>
          {/* Foto del titular */}
          <rect
            x="6"
            y="9"
            width="17"
            height="22"
            rx="2"
            className="fill-brand-blue"
            opacity="0.25"
          />
          <circle cx="14.5" cy="17" r="4" className="fill-brand-blue" />
          <path
            d="M7.5 31c0-5 3.5-8 7-8s7 3 7 8z"
            className="fill-brand-blue"
          />
          {/* Datos */}
          <rect
            x="28"
            y="10"
            width="28"
            height="3"
            rx="1.5"
            className="fill-brand-ink"
            opacity="0.6"
          />
          <rect
            x="28"
            y="17"
            width="22"
            height="3"
            rx="1.5"
            className="fill-brand-ink"
            opacity="0.35"
          />
          <rect
            x="28"
            y="24"
            width="26"
            height="3"
            rx="1.5"
            className="fill-brand-ink"
            opacity="0.35"
          />
        </g>
      ) : (
        <g>
          {/* Líneas de texto */}
          <rect
            x="7"
            y="8"
            width="34"
            height="3"
            rx="1.5"
            className="fill-brand-ink"
            opacity="0.35"
          />
          <rect
            x="7"
            y="14"
            width="26"
            height="3"
            rx="1.5"
            className="fill-brand-ink"
            opacity="0.35"
          />
          {/* Código de barras */}
          <rect
            x="7"
            y="22"
            width="50"
            height="11"
            rx="1.5"
            className="fill-paper"
          />
          {[9, 12, 14, 18, 21, 23, 27, 30, 32, 36, 39, 41, 45, 48, 50, 54].map(
            (x, i) => (
              <rect
                key={x}
                x={x}
                y="24"
                width={i % 3 === 0 ? 2 : 1}
                height="7"
                className="fill-brand-ink"
              />
            )
          )}
        </g>
      )}
    </svg>
  );
}
