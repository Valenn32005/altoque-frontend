import type { CSSProperties } from 'react';

/**
 * Slider reutilizable para filtros de distancia. Replica el control de radio
 * de cobertura usado en `/mi-perfil/editar` (US 19A): rango nativo con el
 * valor actual expresado en kilómetros. El valor `0` representa "sin límite".
 */
export interface DistanceSliderProps {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly disabled?: boolean;
  readonly onChange: (value: number) => void;
  readonly helperText?: string;
  /** Texto del valor `0`; por defecto "Sin límite". */
  readonly unlimitedLabel?: string;
  /** Color de la barra: azul (profesional, por defecto) o verde (cliente). */
  readonly tone?: 'blue' | 'green';
}

export function DistanceSlider({
  id,
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  onChange,
  helperText,
  unlimitedLabel = 'Sin límite',
  tone = 'blue',
}: DistanceSliderProps) {
  const range = max - min;
  const fillPercent = range > 0 ? Math.min(100, Math.max(0, ((value - min) / range) * 100)) : 0;
  const valueLabel = value > 0 ? `${value} km` : unlimitedLabel;

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-brand-ink"
      >
        {label}
      </label>
      <div className="mt-1">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          aria-describedby={`${id}-value`}
          disabled={disabled}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange(Number.isFinite(next) ? next : 0);
          }}
          style={{ '--slider-fill': `${fillPercent}%` } as CSSProperties}
          className={`distance-slider distance-slider--${tone} block w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
        />
      </div>
      <span
        id={`${id}-value`}
        className="mt-1 block text-sm font-semibold tabular-nums text-brand-ink"
      >
        {valueLabel}
      </span>
      {helperText !== undefined && (
        <p className="mt-1 text-xs text-brand-muted">{helperText}</p>
      )}
    </div>
  );
}
