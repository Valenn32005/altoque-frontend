export interface AssistantMascotProps {
  /** Lado en px del dibujo. */
  readonly size?: number;
  /** Anima al rayito (flotar, parpadear y mover la boca). */
  readonly animated?: boolean;
  readonly className?: string;
}

/**
 * Zapi, la mascota del asistente: un rayito tierno con ojos y boca. Decorativa (aria-hidden);
 * la animación se desactiva con prefers-reduced-motion.
 */
export function AssistantMascot({
  size = 32,
  animated = true,
  className = '',
}: AssistantMascotProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="-6 -10 76 76"
      overflow="visible"
      style={{ overflow: 'visible' }}
      width={size}
      height={size}
      className={`${animated ? 'assistant-mascot' : ''} ${className}`.trim()}
    >
      <style>{`
        @keyframes assistant-mascot-float { 0%,100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-3px) rotate(3deg); } }
        @keyframes assistant-mascot-blink { 0%,92%,100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
        @keyframes assistant-mascot-talk { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(0.55); } }
        .assistant-mascot .mascot-body { transform-origin: 32px 32px; animation: assistant-mascot-float 2.6s ease-in-out infinite; }
        .assistant-mascot .mascot-eye { transform-box: fill-box; transform-origin: center; animation: assistant-mascot-blink 4s infinite; }
        .assistant-mascot .mascot-mouth { transform-box: fill-box; transform-origin: center; animation: assistant-mascot-talk 1.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .assistant-mascot .mascot-body, .assistant-mascot .mascot-eye, .assistant-mascot .mascot-mouth { animation: none; }
        }
      `}</style>
      <g className="mascot-body">
        {/* Cuerpo: rayito regordete con bordes redondeados */}
        <path d="M38 5 L14 36 H29 L23 58 L50 25 H35 Z" fill="#CA8A04" stroke="#CA8A04" strokeWidth="9" strokeLinejoin="round" />
        <path d="M38 5 L14 36 H29 L23 58 L50 25 H35 Z" fill="#FACC15" stroke="#FACC15" strokeWidth="5" strokeLinejoin="round" />
        {/* Carita */}
        <ellipse className="mascot-eye" cx="28" cy="29" rx="3" ry="3.8" fill="#1F2937" />
        <ellipse className="mascot-eye" cx="37" cy="29" rx="3" ry="3.8" fill="#1F2937" />
        <circle cx="29" cy="27.6" r="1.1" fill="#fff" />
        <circle cx="38" cy="27.6" r="1.1" fill="#fff" />
        <circle cx="25.5" cy="34" r="2" fill="#FB7185" opacity="0.7" />
        <circle cx="39.5" cy="34" r="2" fill="#FB7185" opacity="0.7" />
        <path className="mascot-mouth" d="M29.5 33.5 Q32.5 37.5 35.5 33.5 Z" fill="#7C2D12" stroke="#7C2D12" strokeWidth="1" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
