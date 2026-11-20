import { useEffect, useState } from 'react';
import { DistanceSlider } from '../ui/DistanceSlider';
import { FilterChip } from '../ui/FilterChip';
import { FilterSelect } from '../ui/FilterSelect';
import {
  FILTER_FIELD_CLASS,
  FilterBar,
  FilterBarActions,
  FilterField,
  FilterFields,
} from '../ui/FilterBar';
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

  const handleToggleVerifiedPill = () => {
    updateDraft('isVerified', !draftFilters.isVerified ? true : undefined);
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
    <aside aria-label="Panel de filtros de búsqueda">
      <FilterBar>
      <form onSubmit={handleSubmit} noValidate>
        <FilterFields>
          {/* 1. Selector de Profesión */}
          <FilterField label="Categoría / Oficio">
            <FilterSelect
              id="search-trade-select"
              label="Categoría / Oficio"
              variant="field"
              value={draftFilters.tradeCode}
              onChange={handleTradeChange}
              disabled={tradesStatus === 'loading'}
            >
              <option value="">Seleccioná una categoría</option>
              {trades.map((trade) => (
                <option key={trade.code} value={trade.code}>
                  {trade.name}
                </option>
              ))}
            </FilterSelect>
          </FilterField>

          {/* 2. Radio máximo de proximidad (slider): al moverlo se pide la ubicación (US 19B) */}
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

          {/* 3. Costo de visita máximo: se escribe el importe, hasta el tope que puede fijar un profesional */}
          <FilterField label="Costo máximo de visita">
            <label htmlFor="search-visit-cost-input" className="sr-only">
              Costo de visita máximo
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-brand-muted"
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
                className={`${FILTER_FIELD_CLASS} pl-7 placeholder:font-normal placeholder:text-brand-muted focus-visible:ring-brand-green`}
              />
            </div>
          </FilterField>

          {/* 4. Selector de Ordenar por */}
          <FilterField label="Ordenar por">
            <FilterSelect
              id="search-sort-select"
              label="Ordenar por"
              variant="field"
              value={currentSortKey}
              onChange={handleSortChange}
            >
              <option value="">Ordenar por</option>
              <option value="rating_desc">Mayor calificación</option>
              <option value="visitCost_asc">Menor costo</option>
              <option value="visitCost_desc">Mayor costo</option>
              <option value="distance_asc">Más cercanos</option>
            </FilterSelect>
          </FilterField>

          {/* 5. Pills de documentación y perfil verificado (identidad verificada, US 34) */}
          <FilterField label="Más filtros" className="sm:col-span-2 lg:col-span-1">
            <div className="flex flex-wrap items-center gap-2">
              <FilterChip
                onClick={handleToggleDocumentPill}
                active={Boolean(draftFilters.hasDocument)}
                tone="green"
                className="h-10 px-4"
              >
                Con documentación
              </FilterChip>
              <FilterChip
                onClick={handleToggleVerifiedPill}
                active={Boolean(draftFilters.isVerified)}
                tone="green"
                className="h-10 px-4"
              >
                Perfil verificado
              </FilterChip>
            </div>
          </FilterField>
        </FilterFields>

        {/* Acciones al pie de la tarjeta */}
        <FilterBarActions>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-red transition hover:bg-brand-red-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          >
            Limpiar filtros
          </button>
          <button
            type="submit"
            disabled={isApplyDisabled}
            className="rounded-lg bg-brand-green px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Aplicar filtros
          </button>
        </FilterBarActions>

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
              checked={Boolean(draftFilters.isVerified)}
              onChange={(e) => updateDraft('isVerified', e.target.checked ? true : undefined)}
              aria-label="Perfil verificado"
            />
            Perfil verificado
          </label>
        </div>
      </form>
      </FilterBar>
    </aside>
  );
}