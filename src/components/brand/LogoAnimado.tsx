import './logo-animado.css';

export interface LogoAnimadoProps {
  /** Color de marca: verde (cliente) o azul (profesional). */
  readonly role?: 'client' | 'professional';
  /** Cada cuánto cae el rayo, en segundos (10–15 recomendado). */
  readonly cycleSeconds?: number;
  /** Escala del logo: 1 es el tamaño original (ficha de 64 px). */
  readonly scale?: number;
  /** `dark`: sobre fondos de color (ficha blanca); `light`: sobre fondos claros (ficha de color). */
  readonly surface?: 'dark' | 'light';
  /** Muestra el nombre "AlToque" junto a la ficha. */
  readonly showWord?: boolean;
  /** Tamaño del nombre en px; por defecto se escala junto con la ficha. */
  readonly wordPx?: number;
  readonly className?: string;
}

/** Logo de AlToque con rayo animado; es el único logo de la aplicación. */
export function LogoAnimado({
  role = 'client',
  cycleSeconds = 12,
  scale = 1,
  surface = 'dark',
  showWord = true,
  wordPx,
  className = '',
}: LogoAnimadoProps) {
  return (
    <span
      role="img"
      aria-label="AlToque"
      title="AlToque"
      className={`alt-logo ${className}`.trim()}
      data-role={role}
      data-surface={surface}
      style={{
        ['--alt-cycle' as string]: `${cycleSeconds}s`,
        ['--alt-k' as string]: String(scale),
        ...(wordPx !== undefined ? { ['--alt-word-px' as string]: `${wordPx}px` } : {}),
      }}
    >
      <svg className="alt-logo__strike" aria-hidden="true" viewBox="0 0 44 90">
        <polyline
          points="24,0 14,30 28,34 16,64 22,64"
          fill="none"
          stroke="#FDE047"
          strokeWidth="5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <span className="alt-logo__tile">
        <svg viewBox="0 0 24 24" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <polygon className="alt-logo__bolt" points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      </span>
      {showWord && (
        <span className="alt-logo__word" aria-hidden="true">
          AlToque
        </span>
      )}
    </span>
  );
}

export default LogoAnimado;
