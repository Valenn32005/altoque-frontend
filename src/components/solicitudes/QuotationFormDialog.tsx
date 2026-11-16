/**
 * Formulario modal para enviar una cotización (US-4B).
 *
 * Valida localmente monto, horas (se envían como minutos) y nota antes de despachar la petición. El
 * envío lo ejecuta el hook del padre; este componente solo comunica el error
 * del backend, el estado de carga y las acciones de cancelar/reintentar.
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import type { CreateQuotationRequest } from '../../types/quotation';

const NOTE_MAX_LENGTH = 2000;

export interface QuotationFormDialogProps {
  readonly requestTitle: string;
  /** TPGDSI-129: en urgencias el profesional define el costo de visita. */
  readonly isUrgent?: boolean;
  /** Costo de visita del perfil, para prellenar el campo (editable). */
  readonly defaultVisitCost?: number | null;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  readonly isRetryable?: boolean;
  readonly onCancel: () => void;
  readonly onSubmit: (payload: CreateQuotationRequest) => void;
}

interface FieldErrors {
  amount?: string;
  visitCost?: string;
  estimatedMinutes?: string;
  note?: string;
}

function countDecimals(value: string): number {
  const separatorIndex = value.indexOf('.');
  return separatorIndex === -1 ? 0 : value.length - separatorIndex - 1;
}

function validateAmount(raw: string, label = 'El costo'): string | undefined {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return `${label} es requerido`;
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return `${label} debe ser un número válido`;
  }

  if (countDecimals(trimmed) > 2) {
    return `${label} admite hasta 2 decimales`;
  }

  if (parsed <= 0) {
    return `${label} debe ser mayor a cero`;
  }

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return `${label} debe ser un número válido`;
  }

  return undefined;
}

/** Horas ingresadas (admite coma o punto, hasta 2 decimales). */
function parseHours(raw: string): number {
  return Number(raw.trim().replace(',', '.'));
}

function validateEstimatedMinutes(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return 'El tiempo estimado es requerido';
  }

  if (!/^\d+([.,]\d{1,2})?$/.test(trimmed)) {
    return 'El tiempo estimado debe ser un número de horas (ej. 2 o 1,5)';
  }

  if (parseHours(trimmed) <= 0) {
    return 'El tiempo estimado debe ser mayor a cero';
  }

  return undefined;
}

function validateNote(raw: string): string | undefined {
  return raw.length > NOTE_MAX_LENGTH
    ? `La nota admite hasta ${NOTE_MAX_LENGTH} caracteres`
    : undefined;
}

export function QuotationFormDialog({
  requestTitle,
  isUrgent = false,
  defaultVisitCost = null,
  isSubmitting,
  apiError,
  isRetryable = false,
  onCancel,
  onSubmit,
}: QuotationFormDialogProps) {
  const [amount, setAmount] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [note, setNote] = useState('');
  const [visitCost, setVisitCost] = useState(
    defaultVisitCost != null && defaultVisitCost > 0 ? String(defaultVisitCost) : '',
  );
  const visitCostTouchedRef = useRef(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const dialogCardRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(isSubmitting);

  submittingRef.current = isSubmitting;

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogCardRef.current
      ?.querySelector<HTMLInputElement>('#quotation-amount')
      ?.focus();

    return () => {
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, []);

  // El costo del perfil puede llegar después de abrir el diálogo: prellena
  // solo si el profesional todavía no tocó el campo.
  useEffect(() => {
    if (!visitCostTouchedRef.current && defaultVisitCost != null && defaultVisitCost > 0) {
      setVisitCost(String(defaultVisitCost));
    }
  }, [defaultVisitCost]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  const validate = (): CreateQuotationRequest | null => {
    const nextErrors: FieldErrors = {
      amount: validateAmount(amount),
      visitCost: isUrgent ? validateAmount(visitCost, 'El costo de visita') : undefined,
      estimatedMinutes: validateEstimatedMinutes(estimatedMinutes),
      note: validateNote(note),
    };

    setErrors(nextErrors);

    if (
      nextErrors.amount !== undefined ||
      nextErrors.visitCost !== undefined ||
      nextErrors.estimatedMinutes !== undefined ||
      nextErrors.note !== undefined
    ) {
      return null;
    }

    const trimmedNote = note.trim();
    return {
      amount: Number(amount.trim()),
      estimatedMinutes: Math.max(1, Math.round(parseHours(estimatedMinutes) * 60)),
      ...(trimmedNote.length > 0 ? { note: trimmedNote } : {}),
      ...(isUrgent ? { visitCost: Number(visitCost.trim()) } : {}),
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const payload = validate();
    if (payload === null) {
      return;
    }

    onSubmit(payload);
  };

  const handleRetry = (): void => {
    if (submittingRef.current) {
      return;
    }

    const payload = validate();
    if (payload === null) {
      return;
    }

    onSubmit(payload);
  };

  const handleAmountChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setAmount(event.target.value);
    if (errors.amount !== undefined) {
      setErrors((current) => ({ ...current, amount: undefined }));
    }
  };

  const handleVisitCostChange = (event: ChangeEvent<HTMLInputElement>): void => {
    visitCostTouchedRef.current = true;
    setVisitCost(event.target.value);
    if (errors.visitCost !== undefined) {
      setErrors((current) => ({ ...current, visitCost: undefined }));
    }
  };

  const handleMinutesChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setEstimatedMinutes(event.target.value);
    if (errors.estimatedMinutes !== undefined) {
      setErrors((current) => ({ ...current, estimatedMinutes: undefined }));
    }
  };

  const handleNoteChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setNote(event.target.value);
    if (errors.note !== undefined) {
      setErrors((current) => ({ ...current, note: undefined }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quotation-dialog-title"
        aria-describedby="quotation-dialog-context"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2
          id="quotation-dialog-title"
          className="font-heading text-lg font-bold text-brand-ink"
        >
          Enviar cotización
        </h2>
        <p id="quotation-dialog-context" className="mt-2 text-sm text-brand-muted">
          Vas a enviar una cotización para{' '}
          <span className="font-semibold">{requestTitle}</span>. El cliente podrá
          ver el costo y el tiempo estimado.
        </p>

        {isSubmitting && (
          <p role="status" className="mt-3 text-sm font-medium text-brand-muted">
            Hay un envío en progreso. Si cerrás ahora, el resultado se
            descartará.
          </p>
        )}

        {apiError !== null && apiError !== undefined && (
          <div role="alert" className="mt-3">
            <div className="rounded-lg border border-brand-red/30 bg-brand-red-tint px-3 py-2 text-sm font-medium text-brand-red">
              {apiError}
            </div>
            {isRetryable && (
              <div className="mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  disabled={isSubmitting}
                >
                  Reintentar
                </Button>
              </div>
            )}
          </div>
        )}

        <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <Input
              id="quotation-amount"
              label="Costo estimado ($)"
              placeholder="0.00"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              error={errors.amount}
              disabled={isSubmitting}
              onChange={handleAmountChange}
              required
            />
          </div>

          {isUrgent && (
            <div>
              <Input
                id="quotation-visit-cost"
                label="Costo de visita ($)"
                placeholder="0.00"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={visitCost}
                error={errors.visitCost}
                disabled={isSubmitting}
                onChange={handleVisitCostChange}
                required
              />
              <p className="mt-1 text-xs text-brand-muted" data-testid="urgent-visit-cost-note">
                Podés ajustar tu tarifa de visita para esta urgencia.
              </p>
            </div>
          )}

          <Input
            id="quotation-estimated-minutes"
            label="Tiempo estimado (horas)"
            placeholder="ej. 2 o 1,5"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={estimatedMinutes}
            error={errors.estimatedMinutes}
            disabled={isSubmitting}
            onChange={handleMinutesChange}
            required
          />

          <div>
            <Input
              id="quotation-note"
              label="Nota para el cliente (opcional)"
              placeholder="Contá qué incluye tu propuesta"
              type="text"
              autoComplete="off"
              value={note}
              error={errors.note}
              disabled={isSubmitting}
              onChange={handleNoteChange}
            />
            <p className="mt-1 text-right text-xs text-brand-muted">
              {note.length}/{NOTE_MAX_LENGTH}
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="min-h-[44px]"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="brand"
              isLoading={isSubmitting}
              className="min-h-[44px]"
            >
              {isSubmitting ? 'Enviando...' : 'Confirmar envío'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
