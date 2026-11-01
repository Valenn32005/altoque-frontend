import { useEffect, useMemo, useRef, useState } from 'react';
import type { UseTradesCatalogResult } from '../../../hooks/useTradesCatalog';
import { useTradesCatalog } from '../../../hooks/useTradesCatalog';
import {
  buildDeclarationText,
  getSelectedTrades,
  validateTrades,
} from '../../../utils/professionalRegistration';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { TradeMultiSelect } from '../../auth/professional/TradeMultiSelect';

export interface ChangeProfessionDialogProps {
  readonly fullName: string;
  readonly currentTrades: readonly { id: string; name: string; code?: string | null }[];
  readonly isSubmitting?: boolean;
  readonly onCancel: () => void;
  /** Devuelve true cuando el backend aplicó el cambio y registró la firma. */
  readonly onConfirm: (codes: string[], accepted: boolean) => Promise<boolean>;
  /** Permite inyectar el catálogo de oficios para testing o composición. */
  readonly catalog?: UseTradesCatalogResult;
}

/**
 * Diálogo para cambiar de profesión. Reutiliza el selector de oficios y el
 * texto de la declaración jurada del registro: el cambio solo se envía cuando
 * el profesional acepta la nueva declaración.
 */
export function ChangeProfessionDialog({
  fullName,
  currentTrades,
  isSubmitting = false,
  onCancel,
  onConfirm,
  catalog,
}: ChangeProfessionDialogProps) {
  const defaultCatalog = useTradesCatalog();
  const { trades, status, error: catalogError, reload } = catalog ?? defaultCatalog;

  const initialCodes = useMemo(
    () =>
      currentTrades
        .map((trade) => trade.code)
        .filter((code): code is string => Boolean(code)),
    [currentTrades],
  );

  const [selectedCodes, setSelectedCodes] = useState<string[]>(initialCodes);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const onCancelRef = useRef(onCancel);

  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('change-profession-cancel')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancelRef.current();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const previousElement = previouslyFocusedRef.current;
      if (previousElement?.isConnected) {
        previousElement.focus();
      }
    };
  }, []);

  const handleToggle = (code: string) => {
    setError(null);
    setSelectedCodes((current) =>
      current.includes(code)
        ? current.filter((selected) => selected !== code)
        : [...current, code],
    );
  };

  const selectedTrades = getSelectedTrades(trades, selectedCodes);
  const declarationText = buildDeclarationText(fullName, selectedTrades);
  const canSubmit =
    accepted &&
    selectedCodes.length > 0 &&
    status === 'success' &&
    !isSubmitting;

  const handleSubmit = async () => {
    const validationError = validateTrades(selectedCodes);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!accepted) {
      setError('Debés aceptar la declaración jurada para cambiar de profesión.');
      return;
    }

    setError(null);
    await onConfirm(selectedCodes, accepted);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-profession-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-card bg-white p-6 shadow-xl"
      >
        <h2
          id="change-profession-title"
          className="font-heading text-xl font-bold text-brand-ink"
        >
          Cambiar profesión
        </h2>
        <p className="mt-2 text-sm text-brand-muted">
          Elegí tus nuevos oficios y firmá nuevamente la declaración jurada. Hasta que la
          aceptes, tu perfil conserva la profesión actual.
        </p>

        <div className="mt-4 space-y-4">
          <TradeMultiSelect
            trades={trades}
            selectedCodes={selectedCodes}
            status={status}
            error={catalogError}
            disabled={isSubmitting}
            onToggle={handleToggle}
            onRetry={reload}
          />

          {selectedTrades.length > 0 && (
            <p className="rounded-md border border-gray-100 bg-gray-50 p-3 text-sm text-gray-700">
              {declarationText}
            </p>
          )}

          {error && (
            <Alert variant="error" title="No se pudo continuar">
              {error}
            </Alert>
          )}

          <label className="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              checked={accepted}
              onChange={(event) => {
                setAccepted(event.target.checked);
                setError(null);
              }}
              disabled={isSubmitting}
            />
            Acepto la declaración jurada con los oficios seleccionados
          </label>
          {!accepted && (
            <p className="text-xs text-gray-500">
              Debés aceptar la declaración jurada para aplicar el cambio.
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            id="change-profession-cancel"
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="primary"
            isLoading={isSubmitting}
            aria-busy={isSubmitting}
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
            className="bg-blue-600 hover:bg-blue-700 focus:ring-blue-500"
          >
            Firmar y cambiar profesión
          </Button>
        </div>
      </div>
    </div>
  );
}
