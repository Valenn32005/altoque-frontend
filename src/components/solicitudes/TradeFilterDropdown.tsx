/**
 * Filtro de oficios del panel del profesional: menú desplegable con checkboxes.
 * Con el menú cerrado se listan debajo los oficios seleccionados para que el
 * filtro aplicado quede visible sin abrir el desplegable.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

export interface TradeFilterOption {
  readonly code: string;
  readonly name: string;
}

export interface TradeFilterDropdownProps {
  readonly trades: readonly TradeFilterOption[];
  readonly selectedCodes: readonly string[];
  readonly onToggle: (code: string) => void;
  readonly onClear: () => void;
  readonly disabled?: boolean;
  readonly loading?: boolean;
}

export function TradeFilterDropdown({
  trades,
  selectedCodes,
  onToggle,
  onClear,
  disabled = false,
  loading = false,
}: TradeFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const listId = `${useId()}-trade-filter-list`;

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
    .filter((trade): trade is TradeFilterOption => Boolean(trade));

  return (
    <div className="space-y-1" ref={containerRef}>
      <span className="block text-sm font-semibold text-brand-ink">Oficios</span>
      <div className="relative">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="true"
          disabled={disabled || loading}
          onClick={() => setOpen((current) => !current)}
          className="flex w-full items-center justify-between gap-2 rounded border border-brand-line bg-white px-3 py-2 text-left text-sm font-normal text-brand-ink transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className={selectedCodes.length > 0 ? 'font-medium' : 'text-brand-muted'}>
            {loading
              ? 'Cargando oficios…'
              : selectedCodes.length > 0
                ? `${selectedCodes.length} ${selectedCodes.length === 1 ? 'oficio seleccionado' : 'oficios seleccionados'}`
                : 'Todos los oficios'}
          </span>
          <ChevronDown
            className={`h-4 w-4 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {open && (
          <div
            id={listId}
            role="group"
            aria-label="Seleccionar oficios"
            className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded border border-brand-line bg-white p-2 shadow-lg"
          >
            {trades.length === 0 && (
              <p className="px-2 py-1 text-xs text-brand-muted">
                No hay oficios disponibles.
              </p>
            )}
            {trades.map((trade) => (
              <label
                key={trade.code}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-brand-ink hover:bg-brand-ice"
              >
                <input
                  type="checkbox"
                  value={trade.code}
                  checked={selectedCodes.includes(trade.code)}
                  onChange={() => onToggle(trade.code)}
                />
                {trade.name}
              </label>
            ))}
          </div>
        )}
      </div>

      {selectedTrades.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {selectedTrades.map((trade) => (
            <span
              key={trade.code}
              className="inline-flex items-center gap-1 rounded-full bg-brand-blue-tint px-2.5 py-1 text-xs font-semibold text-brand-blue"
            >
              {trade.name}
              <button
                type="button"
                aria-label={`Quitar ${trade.name}`}
                onClick={() => onToggle(trade.code)}
                className="text-brand-blue transition hover:text-brand-blue-dark"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-brand-muted transition hover:text-brand-ink"
          >
            Limpiar oficios
          </button>
        </div>
      )}
    </div>
  );
}
