/**
 * Monto cobrado por fuera de la plataforma por un trabajo finalizado (pantalla del PROFESIONAL).
 * Muestra lo cobrado por la plataforma (neto), lo cobrado por fuera y la suma total que informa el
 * backend, y permite registrar o corregir ese monto desde un formulario en línea. Es un dato
 * informativo: no mueve dinero ni cambia la comisión. Colores de profesional (azul de marca).
 */
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { settlementService } from '../../services/settlementService';
import { SETTLEMENT_ERROR_MESSAGES, SettlementApiError } from '../../types/settlement';
import { parseNonNegativeMoneyAmount, sanitizeMoneyInput } from '../../utils/moneyAmount';
import { formatCurrency } from '../../utils/paymentFormat';
import { Button } from '../ui/Button';

export interface DirectChargeSectionProps {
  readonly serviceRequestId: number;
  /** Neto que el profesional recibe por la plataforma (informado por el backend). */
  readonly netAmount: number;
  /** Monto cobrado por fuera ya registrado; null (o ausente) si todavía no cargó ninguno. */
  readonly directChargeAmount: number | null | undefined;
  /** Suma total cobrada por el trabajo (la calcula el backend). */
  readonly totalCollectedAmount: number | null | undefined;
  /** Se invoca tras guardar, para que la pantalla recargue los datos. */
  readonly onSaved: () => void;
}

function toInputValue(amount: number | null | undefined): string {
  // `== null` cubre también `undefined` (listado de un backend sin el campo): nunca se escribe "undefined".
  return amount == null ? '' : String(amount).replace('.', ',');
}

export function DirectChargeSection({
  serviceRequestId,
  netAmount,
  directChargeAmount,
  totalCollectedAmount,
  onSaved,
}: DirectChargeSectionProps) {
  const inputId = useId();
  const [isEditing, setIsEditing] = useState(false);
  const [raw, setRaw] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = parseNonNegativeMoneyAmount(raw);
  // Vista previa mientras se escribe: neto de la plataforma + lo que se está cargando.
  const previewTotal = parsed === null ? null : Math.round((netAmount + parsed) * 100) / 100;

  const startEditing = () => {
    setRaw(toInputValue(directChargeAmount));
    setError(null);
    setIsEditing(true);
  };

  const cancel = () => {
    setIsEditing(false);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }
    if (parsed === null) {
      setError(SETTLEMENT_ERROR_MESSAGES.INVALID_AMOUNT);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await settlementService.registerDirectCharge(serviceRequestId, parsed);
      setIsEditing(false);
      onSaved();
    } catch (caught: unknown) {
      setError(
        caught instanceof SettlementApiError ? caught.message : SETTLEMENT_ERROR_MESSAGES.UNKNOWN,
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label="Cobro por fuera de la plataforma"
      data-testid="direct-charge-section"
      className="mt-4 border-t border-brand-line pt-4"
    >
      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="font-medium text-brand-muted">Cobrado por la plataforma</dt>
          <dd data-testid="direct-charge-platform" className="font-semibold text-brand-ink">
            {formatCurrency(netAmount)}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-brand-muted">Cobrado por fuera</dt>
          <dd data-testid="direct-charge-amount" className="font-semibold text-brand-ink">
            {directChargeAmount == null ? 'Sin registrar' : formatCurrency(directChargeAmount)}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-brand-muted">Total cobrado por este trabajo</dt>
          <dd data-testid="direct-charge-total" className="text-lg font-bold text-brand-blue-dark">
            {formatCurrency(totalCollectedAmount ?? netAmount)}
          </dd>
        </div>
      </dl>

      {!isEditing ? (
        <div className="mt-3">
          <Button type="button" variant="outline" size="sm" onClick={startEditing}>
            {directChargeAmount == null ? 'Registrar monto cobrado' : 'Editar monto cobrado'}
          </Button>
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} noValidate className="mt-3 space-y-3">
          <div>
            <label htmlFor={inputId} className="block text-sm font-medium text-brand-ink">
              Monto total que cobraste por fuera de la plataforma
            </label>
            <div className="mt-1 flex items-center gap-2">
              <span aria-hidden="true" className="text-sm font-semibold text-brand-muted">
                $
              </span>
              <input
                id={inputId}
                type="text"
                inputMode="decimal"
                maxLength={13}
                autoComplete="off"
                value={raw}
                onChange={(event) => {
                  setRaw(sanitizeMoneyInput(event.target.value));
                  setError(null);
                }}
                disabled={isSaving}
                aria-invalid={error !== null}
                placeholder="0,00"
                className="w-full max-w-xs rounded-md border border-brand-line bg-white px-3 py-2 text-sm text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/30 disabled:opacity-60"
              />
            </div>
            <p className="mt-1 text-xs text-brand-muted">
              Cargá el total cobrado en mano o por tu cuenta, no lo que ya cobraste por la plataforma. Podés
              dejar 0 si no cobraste nada por fuera.
            </p>
          </div>

          {previewTotal !== null && (
            <p data-testid="direct-charge-preview" className="text-sm text-brand-ink">
              Total cobrado por este trabajo:{' '}
              <span className="font-bold text-brand-blue-dark">{formatCurrency(previewTotal)}</span>{' '}
              <span className="text-xs text-brand-muted">
                ({formatCurrency(netAmount)} de la plataforma + {formatCurrency(parsed ?? 0)} por fuera)
              </span>
            </p>
          )}

          {error !== null && (
            <p role="alert" data-testid="direct-charge-error" className="text-sm font-medium text-brand-red">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="brand-blue" size="sm" isLoading={isSaving} disabled={isSaving}>
              Guardar monto
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={cancel} disabled={isSaving}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
