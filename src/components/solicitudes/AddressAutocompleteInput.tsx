/**
 * US 4B: input de autocompletado de direcciones para el formulario de
 * solicitudes. Mientras el usuario escribe llama (con debounce) al endpoint
 * autenticado de geocoding; al elegir un candidato se devuelve al formulario
 * la normalización y las coordenadas de Georef.
 */
import { useEffect, useRef, useState } from 'react';
import { useAddressSearch } from '../../hooks/useAddressSearch';
import { GEOCODING_MIN_QUERY_LENGTH } from '../../services/geocodingService';
import type { AddressCandidateDTO } from '../../services/geocodingService';

export interface AddressAutocompleteInputProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly disabled?: boolean;
  readonly error?: string | null;
  readonly onChange: (value: string) => void;
  /** Se notifica cuando el usuario elige un candidato normalizado. */
  readonly onSelect: (candidate: AddressCandidateDTO) => void;
}

const SEARCH_HINT = `Ingresá calle y altura (ej.: "Av Siempreviva 742") para ver sugerencias.`;

export function AddressAutocompleteInput({
  id,
  label,
  value,
  disabled = false,
  error,
  onChange,
  onSelect,
}: AddressAutocompleteInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const hideTimerRef = useRef<number | null>(null);

  const { status, candidates, errorMessage, reset } = useAddressSearch(value, {
    disabled,
  });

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

  const queryTooShort = value.trim().length < GEOCODING_MIN_QUERY_LENGTH;
  const showList =
    isOpen &&
    !disabled &&
    (status === 'loading' || status === 'success' || status === 'error') &&
    !queryTooShort;

  const handleSelect = (candidate: AddressCandidateDTO, index: number) => {
    setIsOpen(false);
    setHighlightedIndex(-1);
    reset();
    onChange(candidate.address);
    onSelect(candidate);
    void index;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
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
    } else if (event.key === 'Enter' && highlightedIndex >= 0) {
      const candidate = candidates[highlightedIndex];
      if (candidate) {
        event.preventDefault();
        handleSelect(candidate, highlightedIndex);
      }
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
        <span className="ml-0.5 text-red-600" aria-hidden="true">
          *
        </span>
      </label>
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
          onChange(event.target.value);
        }}
        onFocus={() => {
          cancelClose();
          setIsOpen(true);
        }}
        onBlur={closeList}
        onKeyDown={handleKeyDown}
        className={`w-full rounded-md border px-3 py-2 text-sm text-gray-900 shadow-sm transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-0 disabled:cursor-not-allowed disabled:bg-gray-100 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-300'
            : 'border-gray-300 focus:border-blue-500 focus:ring-blue-300'
        }`}
      />
      {error ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
      <p className="text-xs text-gray-500">{SEARCH_HINT}</p>

      {showList && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label="Sugerencias de dirección"
          data-testid="solicitud-address-suggestions"
          className="mt-1 max-h-60 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-sm"
        >
          {status === 'loading' && (
            <li className="px-3 py-2 text-sm text-gray-500" role="status">
              Buscando direcciones...
            </li>
          )}

          {status === 'success' &&
            candidates.length === 0 && (
              <li className="px-3 py-2 text-sm text-gray-500" data-testid="solicitud-address-no-results">
                Sin resultados para esa dirección. Probá con calle y altura.
              </li>
            )}

          {status === 'error' && (
            <li className="px-3 py-2 text-sm text-red-700" role="alert">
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
                    handleSelect(candidate, index);
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  className={`w-full px-3 py-2 text-left text-sm ${
                    index === highlightedIndex
                      ? 'bg-blue-50 text-blue-900'
                      : 'text-gray-900 hover:bg-blue-50'
                  }`}
                >
                  <span className="block font-medium">{candidate.address}</span>
                  {(candidate.locality || candidate.province) && (
                    <span className="block text-xs text-gray-500">
                      {[candidate.locality, candidate.province]
                        .filter(Boolean)
                        .join(', ')}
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
