/**
 * Formulario modal para finalizar un trabajo con el código de confirmación
 * que entrega el cliente (US 11).
 */
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const CONFIRMATION_CODE_LENGTH = 6;

export interface CompleteServiceDialogProps {
  readonly jobTitle: string;
  readonly isSubmitting: boolean;
  readonly apiError?: string | null;
  readonly onCancel: () => void;
  readonly onSubmit: (confirmationCode: string) => void;
}

function validateCode(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return 'El código de confirmación es obligatorio';
  }
  if (!/^\d{6}$/.test(trimmed)) {
    return 'El código debe tener exactamente 6 dígitos';
  }
  return undefined;
}

export function CompleteServiceDialog({
  jobTitle,
  isSubmitting,
  apiError,
  onCancel,
  onSubmit,
}: CompleteServiceDialogProps) {
  const [code, setCode] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);

  const dialogCardRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(isSubmitting);

  submittingRef.current = isSubmitting;

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogCardRef.current
      ?.querySelector<HTMLInputElement>('#completion-code')
      ?.focus();

    return () => {
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, []);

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const validationError = validateCode(code);
    setFieldError(validationError);
    if (validationError !== undefined) {
      return;
    }

    onSubmit(code.trim());
  };

  const handleCodeChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setCode(event.target.value);
    if (fieldError !== undefined) {
      setFieldError(undefined);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        ref={dialogCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="completion-dialog-title"
        aria-describedby="completion-dialog-context"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card border border-brand-line bg-white p-6 shadow-lg"
      >
        <h2
          id="completion-dialog-title"
          className="font-heading text-lg font-bold text-brand-ink"
        >
          Finalizar trabajo
        </h2>
        <p id="completion-dialog-context" className="mt-2 text-sm text-brand-muted">
          Ingresá el código de confirmación que te entregó el cliente para marcar{' '}
          <span className="font-semibold">{jobTitle}</span> como realizado.
        </p>

        {isSubmitting && (
          <p role="status" className="mt-3 text-sm font-medium text-brand-muted">
            Hay una finalización en progreso. Si cerrás ahora, el resultado se
            descartará.
          </p>
        )}

        {apiError !== null && apiError !== undefined && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-brand-red/30 bg-brand-red-tint px-3 py-2 text-sm font-medium text-brand-red"
          >
            {apiError}
          </div>
        )}

        <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            id="completion-code"
            label="Código de confirmación"
            placeholder="123456"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CONFIRMATION_CODE_LENGTH}
            value={code}
            error={fieldError}
            helperText="Son los 6 dígitos que el cliente te comparte al terminar el trabajo."
            disabled={isSubmitting}
            onChange={handleCodeChange}
            required
          />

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
              {isSubmitting ? 'Finalizando...' : 'Marcar como finalizado'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
