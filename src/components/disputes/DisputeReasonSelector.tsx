import type { DisputeReasonCode } from '../../types/dispute';
import { DISPUTE_REASONS } from '../../types/dispute';

export interface DisputeReasonSelectorProps {
  selectedReason: DisputeReasonCode | null;
  onSelectReason: (reason: DisputeReasonCode) => void;
  error?: string | null;
  disabled?: boolean;
}

export function DisputeReasonSelector({
  selectedReason,
  onSelectReason,
  error,
  disabled = false,
}: DisputeReasonSelectorProps) {
  return (
    <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-base font-bold text-brand-ink">
        1. Motivo del reclamo <span className="text-brand-ink">*</span>
      </h2>
      <p className="mt-1 text-xs text-brand-muted">
        Seleccioná la opción que mejor describe lo ocurrido.
      </p>

      <div className="mt-4 space-y-3" role="radiogroup" aria-label="Motivo del reclamo">
        {DISPUTE_REASONS.map((option) => {
          const isSelected = selectedReason === option.code;
          return (
            <label
              key={option.code}
              data-testid={`dispute-reason-option-${option.code}`}
              className={`flex items-center gap-3.5 rounded-card border px-4 py-3.5 cursor-pointer transition-all ${
                isSelected
                  ? 'border-brand-green bg-brand-green-tint/40 text-brand-ink font-semibold'
                  : 'border-brand-line/80 bg-brand-ice/40 hover:bg-brand-ice text-brand-ink'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input
                type="radio"
                name="dispute-reason"
                value={option.code}
                checked={isSelected}
                disabled={disabled}
                onChange={() => onSelectReason(option.code)}
                className="h-4 w-4 text-brand-green focus:ring-brand-green border-brand-line accent-brand-green"
              />
              <span className="text-sm">{option.label}</span>
            </label>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-semibold text-brand-red">
          {error}
        </p>
      )}
    </div>
  );
}
