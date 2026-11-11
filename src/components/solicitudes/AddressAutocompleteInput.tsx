/**
 * US 4B: input de direccion con autocompletado para el formulario de
 * solicitudes. La busqueda contra Georef se dispara SOLO con Enter (cuando
 * no hay una sugerencia resaltada) o con el boton Buscar; nada de busquedas
 * por pulsacion para no gastar cuota. El usuario elige provincia primero y
 * el valor viaja junto a la consulta.
 */
import { useEffect, useRef, useState } from 'react';
import { useAddressSearch } from '../../hooks/useAddressSearch';
import { GEOCODING_MIN_QUERY_LENGTH } from '../../services/geocodingService';
import type { AddressCandidateDTO } from '../../services/geocodingService';
import { dedupeLocationSegments } from '../../utils/solicitudFormat';

export interface AddressAutocompleteInputProps {
  readonly id: string;
  readonly label: string;
  value: string;
  /** Provincia elegida en el selector previo (nombre oficial Georef). */
  readonly province: string;
  readonly disabled?: boolean;
  readonly error?: string | null;
  readonly onChange: (value: string) => void;
  /** Se notifica cuando el usuario elige un candidato normalizado. */
  readonly onSelect: (candidate: AddressCandidateDTO) => void;
}

/** Consulta minima para habilitar Buscar (misma del backend/front). */
export const ADDRESS_SEARCH_MIN_LENGTH = GEOCODING_MIN_QUERY_LENGTH;

const SEARCH_HINT = 'Elegí una provincia arriba, ingresá calle y altura (ej.: "Av Siempreviva 742") y presioná Enter o Buscar.';

export function AddressAutocompleteInput({
  id,
  label,
  value,
  province,
  disabled = false,
  error,
  onChange,
  onSelect,
}: AddressAutocompleteInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const hideTimerRef = useRef<number | null>(null);

  const { status, candidates, errorMessage, search, reset } = useAddressSearch();

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const closeList = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }, 150);
  };

  const cancelClose = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const runSearch = () => {
    cancelClose();
    search(value, province);
    setIsOpen(true);
  };

  const showList =
    isOpen &&
    !disabled &&
    (status === 'loading' || status === 'success' || status === 'error');

  const handleSelect = (candidate: AddressCandidateDTO) => {
    setIsOpen(false);
    setHighlightedIndex(-1);
    reset();
    onChange(candidate.address);
    onSelect(candidate);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (showList && highlightedIndex >= 0) {
        const candidate = candidates[highlightedIndex];
        if (candidate) {
          handleSelect(candidate);
        }
        return;
      }
      runSearch();
      return;
    }

    if (!showList) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setHighlightedIndex((current) =>
        Math.min(current + 1, Math.max(candidates.length - 1, 0)),
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((current) => Math.max(current - 1, 0));
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const canSearch =
    !disabled && value.trim().length >= ADDRESS_SEARCH_MIN_LENGTH && province.trim().length > 0;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-brand-ink">
        {label}
        <span className="ml-0.5 text-brand-red" aria-hidden="true">
          *
        </span>
      </label>
      <div className="flex items-start gap-2">
        <input
          id={id}
          type="text"
          required
          autoComplete="off"
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          aria-invalid={error ? true : undefined}
          placeholder="Ej.: Av Siempreviva 742"
          value={value}
          maxLength={255}
          disabled={disabled}
          onChange={(event) => {
            setIsOpen(true);
            setHighlightedIndex(-1);
            reset();
            onChange(event.target.value);
          }}
          onFocus={() => {
            cancelClose();
            if (status !== 'idle') {
              setIsOpen(true);
            }
          }}
          onBlur={closeList}
          onKeyDown={handleKeyDown}
          className={`w-full rounded-md border px-3 py-2 text-sm text-brand-ink shadow-sm transition-colors placeholder:text-brand-muted focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-brand-ice ${
            error
              ? 'border-brand-red focus:border-brand-red focus:ring-brand-red/30'
              : 'border-brand-line focus:border-brand-blue focus:ring-brand-blue'
          }`}
        />
        <button
          type="button"
          data-testid="solicitud-address-search-button"
          disabled={!canSearch || status === 'loading'}
          onClick={runSearch}
          className="shrink-0 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          Buscar
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-brand-red">
          {error}
        </p>
      ) : null}
      <p className="text-xs text-brand-muted">{SEARCH_HINT}</p>

      {showList && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label="Sugerencias de dirección"
          data-testid="solicitud-address-suggestions"
          className="mt-1 max-h-60 overflow-y-auto rounded-md border border-brand-line bg-white shadow-sm"
        >
          {status === 'loading' && (
            <li className="px-3 py-2 text-sm text-brand-muted" role="status">
              Buscando direcciones...
            </li>
          )}

          {status === 'success' &&
            candidates.length === 0 && (
              <li className="px-3 py-2 text-sm text-brand-muted" data-testid="solicitud-address-no-results">
                Sin resultados para esa dirección. Probá con calle y altura.
              </li>
            )}

          {status === 'error' && (
            <li className="px-3 py-2 text-sm text-brand-red" role="alert">
              {errorMessage ?? 'No se pudo buscar la dirección.'}
            </li>
          )}

          {status === 'success' &&
            candidates.map((candidate, index) => (
              <li key={`${candidate.address}-${index}`} role="none">
                <button
                  type="button"
                  role="option"
                  aria-selected={index === highlightedIndex}
                  data-testid="solicitud-address-suggestion"
                  onMouseDown={(event) => {
                    // Evita que el blur del input cierre la lista antes del click.
                    event.preventDefault();
                    handleSelect(candidate);
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`w-full px-3 py-2 text-left text-sm ${
                    index === highlightedIndex
                      ? 'bg-brand-blue-tint text-brand-blue-dark'
                      : 'text-brand-ink hover:bg-brand-blue-tint'
                  }`}
                >
                  <span className="block font-medium">{candidate.address}</span>
                  {(candidate.locality || candidate.province) && (
                    <span className="block text-xs text-brand-muted">
                      {dedupeLocationSegments(
                        [candidate.locality, candidate.province]
                          .filter(Boolean)
                          .join(', '),
                      )}
                    </span>
                  )}
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
