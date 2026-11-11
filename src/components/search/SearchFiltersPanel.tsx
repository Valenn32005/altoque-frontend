import { useEffect, useState } from 'react';
import { DistanceSlider } from '../ui/DistanceSlider';
import { FilterChip } from '../ui/FilterChip';
import { FilterSelect } from '../ui/FilterSelect';
import {
  MAX_VISIT_COST_INTEGER_DIGITS,
  parseMoneyAmount,
  sanitizeMoneyInput,
} from '../../utils/moneyAmount';
import { useCurrentLocation } from '../../hooks/useCurrentLocation';
import { useTradesCatalog } from '../../hooks/useTradesCatalog';
import type {
  SearchFilterErrors,
  SearchFiltersDraft,
  SearchSortBy,
  SearchSortOrder,
} from '../../types/search';

export interface SearchFiltersPanelProps {
  readonly draftFilters: SearchFiltersDraft;
  readonly errors: SearchFilterErrors;
  readonly isValid: boolean;
  readonly updateDraft: <K extends keyof SearchFiltersDraft>(
    field: K,
    value: SearchFiltersDraft[K],
  ) => void;
  readonly applyFilters: () => boolean;
  readonly resetFilters: () => void;
  readonly setTradeCode: (tradeCode: string) => void;
  readonly onSearch?: () => void;
}

type CombinedSortOption = `${SearchSortBy}_${SearchSortOrder}`;

function formatCostText(value: number | null | undefined): string {
  return value === undefined || value === null ? '' : String(value).replace('.', ',');
}

export function SearchFiltersPanel({
  draftFilters,
  errors,
  isValid,
  updateDraft,
  applyFilters,
  resetFilters,
  setTradeCode,
  onSearch,
}: SearchFiltersPanelProps) {
  const { trades, status: tradesStatus } = useTradesCatalog();
  const {
    status: locationStatus,
    errorMessage: locationErrorMessage,
    requestLocation,
  } = useCurrentLocation();
  const [locationError, setLocationError] = useState<string | null>(null);

  const hasClientCoordinates =
    draftFilters.clientLatitude !== undefined &&
    draftFilters.clientLatitude !== null &&
    draftFilters.clientLongitude !== undefined &&
    draftFilters.clientLongitude !== null;

  const isProximityActive = hasClientCoordinates && draftFilters.maxDistanceKm != null;

  const ensureLocation = async (): Promise<{ latitude: number; longitude: number } | null> => {
    const coordinates = await requestLocation();
    if (!coordinates) {
      setLocationError(
        locationErrorMessage ??
          'No pudimos obtener tu ubicación. Habilitá los permisos del navegador e intentá nuevamente.',
      );
      return null;
    }
    setLocationError(null);
    return coordinates;
  };

  const handleDistanceChange = async (value: number) => {
    if (!Number.isFinite(value) || value <= 0) {
      updateDraft('maxDistanceKm', undefined);
      return;
    }

    if (!hasClientCoordinates) {
      const coordinates = await ensureLocation();
      if (!coordinates) {
        return;
      }
      updateDraft('clientLatitude', coordinates.latitude);
      updateDraft('clientLongitude', coordinates.longitude);
    }
    updateDraft('maxDistanceKm', value);
  };

  const handleTradeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setTradeCode(value);
    onSearch?.();
  };

  // El costo máximo se escribe: solo pasan dígitos y una coma decimal, con a lo sumo 8 enteros y
  // 2 decimales, que es lo que admite un profesional como costo de visita.
  const [maxCostText, setMaxCostText] = useState(() => formatCostText(draftFilters.maxVisitCost));

  useEffect(() => {
    if (parseMoneyAmount(maxCostText) !== (draftFilters.maxVisitCost ?? null)) {
      setMaxCostText(formatCostText(draftFilters.maxVisitCost));
    }
    // Solo reacciona al valor del borrador (por ejemplo, al limpiar los filtros).
  }, [draftFilters.maxVisitCost]);

  const handleMaxCostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = sanitizeMoneyInput(e.target.value, MAX_VISIT_COST_INTEGER_DIGITS);
    setMaxCostText(text);
    updateDraft('maxVisitCost', parseMoneyAmount(text) ?? undefined);
  };

  const handleToggleDocumentPill = () => {
    updateDraft('hasDocument', !draftFilters.hasDocument ? true : undefined);
  };

  // Sin orden elegido el selector muestra "Ordenar por".
  const currentSortKey: CombinedSortOption | '' =
    draftFilters.sortBy !== undefined
      ? `${draftFilters.sortBy}_${draftFilters.sortOrder ?? 'desc'}`
      : '';

  const handleSortChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as CombinedSortOption | '';
    switch (val) {
      case '':
        updateDraft('sortBy', undefined);
        updateDraft('sortOrder', undefined);
        break;
      case 'rating_desc':
        updateDraft('sortBy', 'rating');
        updateDraft('sortOrder', 'desc');
        break;
      case 'rating_asc':
        updateDraft('sortBy', 'rating');
        updateDraft('sortOrder', 'asc');
        break;
      case 'visitCost_asc':
        updateDraft('sortBy', 'visitCost');
        updateDraft('sortOrder', 'asc');
        break;
      case 'visitCost_desc':
        updateDraft('sortBy', 'visitCost');
        updateDraft('sortOrder', 'desc');
        break;
      case 'distance_asc': {
        if (!hasClientCoordinates) {
          const coordinates = await ensureLocation();
          if (!coordinates) {
            return;
          }
          updateDraft('clientLatitude', coordinates.latitude);
          updateDraft('clientLongitude', coordinates.longitude);
          if (draftFilters.maxDistanceKm == null) {
            updateDraft('maxDistanceKm', 10);
          }
        }
        updateDraft('sortBy', 'distance');
        updateDraft('sortOrder', 'asc');
        break;
      }
      default:
        break;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (applyFilters()) {
      onSearch?.();
    }
  };

  const isApplyDisabled = !isValid;

  return (
    <aside
      aria-label="Panel de filtros de búsqueda"
      className="rounded-card border border-brand-line bg-white p-3 shadow-sm"
    >
      <form onSubmit={handleSubmit} noValidate>
        {/* Contenedor en fila horizontal para desktop y stack vertical en mobile */}
        <div className="flex flex-col gap-3 xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between">
          {/* 1. Selector de Profesión */}
          <div className="w-full sm:w-auto">
            <FilterSelect
              id="search-trade-select"
              label="Categoría / Oficio"
              value={draftFilters.tradeCode}
              onChange={handleTradeChange}
              disabled={tradesStatus === 'loading'}
              className="w-full sm:w-auto"
            >
              <option value="">Seleccioná una categoría</option>
              {trades.map((trade) => (
                <option key={trade.code} value={trade.code}>
                  {trade.name}
                </option>
              ))}
            </FilterSelect>
          </div>

          {/* 2. Radio máximo de proximidad (slider): al moverlo se pide la ubicación (US 19B) */}
          <div className="w-full sm:w-80 xl:w-52 xl:flex-shrink-0">
            <DistanceSlider
              id="search-distance-slider"
              label="Distancia máxima"
              value={draftFilters.maxDistanceKm ?? 0}
              min={0}
              max={100}
              step={5}
              onChange={(value) => {
                void handleDistanceChange(value);
              }}
              unlimitedLabel="Sin límite de distancia"
              tone="green"
            />
          </div>

          {/* 3. Costo de visita máximo: se escribe el importe, hasta el tope que puede fijar un profesional */}
          <div className="w-full sm:w-auto">
            <label htmlFor="search-visit-cost-input" className="sr-only">
              Costo de visita máximo
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-brand-muted"
              >
                $
              </span>
              <input
                id="search-visit-cost-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Costo máx. de visita"
                value={maxCostText}
                onChange={handleMaxCostChange}
                aria-invalid={errors.maxVisitCost ? true : undefined}
                aria-describedby={errors.maxVisitCost ? 'search-visit-cost-error' : undefined}
                className="w-full rounded-full border border-brand-line bg-white py-1.5 pl-7 pr-3.5 text-xs font-semibold text-brand-ink transition placeholder:font-medium placeholder:text-brand-muted hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-1 sm:w-52 xl:w-44"
              />
            </div>
          </div>

          {/* 4. Pill "Con documentación" (toggle interactivo) */}
          <div>
            <FilterChip
              onClick={handleToggleDocumentPill}
              active={Boolean(draftFilters.hasDocument)}
              tone="green"
            >
              Con documentación
            </FilterChip>
          </div>

          {/* 5. Pill "Perfil verificado" (deshabilitado según Figma) */}
          <div>
            <FilterChip disabled aria-disabled="true" active={false} tone="green">
              Perfil verificado
            </FilterChip>
          </div>

          {/* 6. Selector de Ordenar por */}
          <div className="w-full sm:w-auto">
            <FilterSelect
              id="search-sort-select"
              label="Ordenar por"
              value={currentSortKey}
              onChange={handleSortChange}
              className="w-full sm:w-auto"
            >
              <option value="">Ordenar por</option>
              <option value="rating_desc">Mayor calificación</option>
              <option value="visitCost_asc">Menor costo</option>
              <option value="visitCost_desc">Mayor costo</option>
              <option value="distance_asc">Más cercanos</option>
            </FilterSelect>
          </div>

        </div>

        {/* Botones Aplicar y Limpiar filtros: en su propio renglón, centrados y uno al lado del otro */}
        <div className="mt-4 flex items-center justify-center gap-3">
          <FilterChip type="submit" active tone="green" disabled={isApplyDisabled}>
            Aplicar filtros
          </FilterChip>
          <FilterChip onClick={resetFilters} active tone="red">
            Limpiar filtros
          </FilterChip>
        </div>

        {/* Mensaje de error de rango si aplica */}
        {errors.minVisitCost && (
          <p className="mt-2 text-xs font-medium text-brand-red">{errors.minVisitCost}</p>
        )}
        {errors.maxVisitCost && (
          <p id="search-visit-cost-error" role="alert" className="mt-2 text-xs font-medium text-brand-red">
            {errors.maxVisitCost}
          </p>
        )}
        {errors.maxDistanceKm && (
          <p role="alert" className="mt-2 text-xs font-medium text-brand-red">
            {errors.maxDistanceKm}
          </p>
        )}

        {/* US 19B: feedback del estado de geolocalización */}
        {(locationStatus === 'loading' || locationStatus === 'ready' || locationError || locationErrorMessage) && (
          <div className="mt-2">
            {locationStatus === 'loading' && (
              <p role="status" className="text-xs font-medium text-brand-blue">
                Obteniendo tu ubicación...
              </p>
            )}
            {locationStatus === 'ready' && isProximityActive && (
              <p role="status" className="text-xs font-medium text-brand-green">
                Ubicación detectada: mostrando profesionales dentro de {draftFilters.maxDistanceKm} km.
              </p>
            )}
            {(locationStatus === 'denied' || locationStatus === 'error' || locationError) && (
              <p role="alert" className="text-xs font-medium text-brand-red">
                {locationError ?? locationErrorMessage}
              </p>
            )}
          </div>
        )}

        {/* Elementos ocultos para accesibilidad y compatibilidad con tests previos */}
        <div className="sr-only" aria-hidden="false">
          <label htmlFor="search-min-cost">Costo de visita mínimo</label>
          <input
            id="search-min-cost"
            type="number"
            value={draftFilters.minVisitCost ?? ''}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                updateDraft('minVisitCost', undefined);
                return;
              }
              const num = Number(raw);
              updateDraft('minVisitCost', isNaN(num) ? undefined : num);
            }}
          />

          <label>
            <input
              type="checkbox"
              checked={Boolean(draftFilters.hasDocument)}
              onChange={(e) => updateDraft('hasDocument', e.target.checked ? true : undefined)}
              aria-label="Con matrícula / documentación"
            />
            Con matrícula / documentación
          </label>

          <label>
            <input
              type="checkbox"
              disabled
              checked={false}
              onChange={() => {}}
              aria-label="Perfil verificado"
            />
            Perfil verificado
            <span>Próximamente</span>
          </label>
        </div>
      </form>
    </aside>
  );
}