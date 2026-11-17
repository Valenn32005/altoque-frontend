import type { BillingCycle } from '../../types/subscription';

export interface BillingCycleToggleProps {
  readonly value: BillingCycle;
  readonly onChange: (cycle: BillingCycle) => void;
  readonly disabled?: boolean;
}

/** Alternador accesible Mensual / Anual (la etiqueta "Ahorrá 20%" es literal, FR-003). */
export function BillingCycleToggle({
  value,
  onChange,
  disabled = false,
}: BillingCycleToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Frecuencia de facturación"
      className="inline-flex rounded-full border border-brand-line bg-brand-ice p-1"
    >
      {(
        [
          { cycle: 'MENSUAL' as const, label: 'Mensual' },
          { cycle: 'ANUAL' as const, label: 'Anual (Ahorrá 20%)' },
        ]
      ).map(({ cycle, label }) => {
        const active = value === cycle;
        return (
          <button
            key={cycle}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(cycle)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${
              active ? 'bg-brand-blue text-white shadow-sm' : 'text-brand-muted hover:text-brand-ink'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
