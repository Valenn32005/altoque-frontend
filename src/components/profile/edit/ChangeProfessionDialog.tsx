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
import { TradeLimitNotice } from '../../plans/TradeLimitNotice';
import { buildTradeLimitState } from '../../../utils/planBenefits';

export interface ChangeProfessionDialogProps {
  readonly fullName: string;
  readonly currentTrades: readonly { id: string; name: string; code?: string | null }[];
  readonly isSubmitting?: boolean;
  readonly onCancel: () => void;
  /** Devuelve true cuando el backend aplicó el cambio y registró la firma. */
  readonly onConfirm: (codes: string[], accepted: boolean) => Promise<boolean>;
  /** Permite inyectar el catálogo de oficios para testing o composición. */
  readonly catalog?: UseTradesCatalogResult;
  /** US 30: tope del plan vigente; `null` = ilimitado. */
  readonly maxTrades?: number | null;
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
  maxTrades = null,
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
    setSelectedCodes((current) => {
      if (current.includes(code)) return current.filter((selected) => selected !== code);
      if (maxTrades !== null && current.length >= maxTrades) return current;
      return [...current, code];
    });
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
            maxTrades={maxTrades}
            disabled={isSubmitting}
            onToggle={handleToggle}
            onRetry={reload}
          />
          <TradeLimitNotice
            notice={buildTradeLimitState({
              maxTrades,
              selectedCount: selectedCodes.length,
              showUpgradeCta: true,
            }).notice}
            showUpgradeCta
          />

          {selectedTrades.length > 0 && (
            <p className="rounded-lg border border-brand-line bg-brand-ice p-3 text-sm text-brand-ink">
              {declarationText}
            </p>
          )}

          {error && (
            <Alert variant="error" title="No se pudo continuar">
              {error}
            </Alert>
          )}

          <label className="flex items-start gap-2 text-sm text-brand-ink">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-brand-line text-brand-blue focus:ring-brand-blue"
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
            <p className="text-xs text-brand-muted">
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
            variant="brand-blue"
            isLoading={isSubmitting}
            aria-busy={isSubmitting}
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
          >
            Firmar y cambiar profesión
          </Button>
        </div>
      </div>
    </div>
  );
}
