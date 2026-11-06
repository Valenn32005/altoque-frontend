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
}: DistanceSliderProps) {
  const valueLabel = value > 0 ? `${value} km` : 'Sin límite';

  return (
    <div className="w-full">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-brand-ink"
      >
        {label}
      </label>
      <div className="mt-1 flex items-center gap-3">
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
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-brand-blue disabled:cursor-not-allowed disabled:opacity-50"
        />
        <span
          id={`${id}-value`}
          className="min-w-14 text-right text-sm font-semibold tabular-nums text-brand-ink"
        >
          {valueLabel}
        </span>
      </div>
      {helperText !== undefined && (
        <p className="mt-1 text-[11px] text-brand-muted">{helperText}</p>
      )}
    </div>
  );
}
