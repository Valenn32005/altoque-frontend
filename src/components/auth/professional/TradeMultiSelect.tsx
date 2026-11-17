import { useEffect, useId, useRef, useState } from 'react';
import type { Trade } from '../../../types/auth';
import type { TradesCatalogStatus } from '../../../types/professionalRegistration';

export interface TradeMultiSelectProps {
  trades: Trade[];
  selectedCodes: string[];
  status: TradesCatalogStatus;
  error: string | null;
  disabled?: boolean;
  /** US 30: tope del plan; las opciones no seleccionadas se deshabilitan al alcanzarlo. */
  maxTrades?: number | null;
  onToggle: (code: string) => void;
  onRetry: () => void;
}

export function TradeMultiSelect({
  trades,
  selectedCodes,
  status,
  error,
  disabled = false,
  maxTrades = null,
  onToggle,
  onRetry,
}: TradeMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = `${useId()}-trades-list`;

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectedTrades = selectedCodes
    .map((code) => trades.find((trade) => trade.code === code))
    .filter((trade): trade is Trade => Boolean(trade));

  if (status === 'loading') {
    return (
      <div className="f">
        Oficios (elegí uno o más)
        <button type="button" className="dd" disabled>
          <span className="ph">Cargando oficios…</span>
          <span aria-hidden="true">▾</span>
        </button>
      </div>
    );
  }

  if (status === 'error' || status === 'empty') {
    return (
      <div className="f">
        Oficios (elegí uno o más)
        <p className="err" role="alert">
          {status === 'empty' ? 'No hay oficios disponibles.' : error}
        </p>
        <button type="button" className="btn out c sm" onClick={onRetry}>
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="f" ref={containerRef}>
      Oficios (elegí uno o más)
      <button
        type="button"
        className="dd"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="true"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        {selectedTrades.length > 0 ? (
          <span className="chips">
            {selectedTrades.map((trade) => (
              <span key={trade.code} className="chip">
                {trade.name}
              </span>
            ))}
          </span>
        ) : (
          <span className="ph">Elegí tus oficios</span>
        )}
        <span aria-hidden="true">▾</span>
      </button>

      <div className={`list${open ? ' open' : ''}`} id={listId}>
        {open &&
          trades.map((trade) => {
            const checked = selectedCodes.includes(trade.code);
            const isDisabledByPlan =
              maxTrades !== null && !checked && selectedCodes.length >= maxTrades;
            return (
              <label key={trade.code}>
                <input
                  type="checkbox"
                  value={trade.code}
                  checked={checked}
                  disabled={disabled || isDisabledByPlan}
                  onChange={() => onToggle(trade.code)}
                />
                {trade.name}
              </label>
            );
          })}
      </div>
    </div>
  );
}
