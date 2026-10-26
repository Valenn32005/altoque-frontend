import { useState } from 'react';
import { MapPin } from 'lucide-react';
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

  const handleToggleProximity = async () => {
    if (isProximityActive) {
      updateDraft('clientLatitude', undefined);
      updateDraft('clientLongitude', undefined);
      updateDraft('maxDistanceKm', undefined);
      if (draftFilters.sortBy === 'distance') {
        updateDraft('sortBy', 'rating');
        updateDraft('sortOrder', 'desc');
      }
      return;
    }

    const coordinates = await ensureLocation();
    if (!coordinates) {
      return;
    }
    updateDraft('clientLatitude', coordinates.latitude);
    updateDraft('clientLongitude', coordinates.longitude);
    updateDraft('maxDistanceKm', draftFilters.maxDistanceKm ?? 10);
  };

  const handleDistanceChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      updateDraft('maxDistanceKm', undefined);
      return;
    }
    const distance = Number(raw);
    if (!Number.isFinite(distance)) {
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
    updateDraft('maxDistanceKm', distance);
  };

  const handleTradeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setTradeCode(value);
    onSearch?.();
  };

  const handleMaxCostSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      updateDraft('maxVisitCost', undefined);
      return;
    }
    const num = Number(raw);
    updateDraft('maxVisitCost', isNaN(num) ? undefined : num);
  };

  const handleToggleDocumentPill = () => {
    updateDraft('hasDocument', !draftFilters.hasDocument ? true : undefined);
  };

  const currentSortKey: CombinedSortOption = `${draftFilters.sortBy ?? 'rating'}_${
    draftFilters.sortOrder ?? 'desc'
  }`;

  const handleSortChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as CombinedSortOption;
    switch (val) {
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

  const hasSelectedTrade = Boolean(draftFilters.tradeCode && draftFilters.tradeCode.trim().length > 0);
  const isApplyDisabled = !isValid || !hasSelectedTrade;

  return (
    <aside
      aria-label="Panel de filtros de búsqueda"
      className="rounded-card border border-brand-line bg-white p-3 shadow-sm"
    >
      <form onSubmit={handleSubmit} noValidate>
        {/* Contenedor en fila horizontal para desktop y stack vertical en mobile */}
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
          {/* 1. Selector de Profesión */}
          <div className="w-full sm:w-auto">
            <label htmlFor="search-trade-select" className="sr-only">
              Categoría / Oficio
            </label>
            <div className="relative">
              <select
                id="search-trade-select"
                value={draftFilters.tradeCode}
                onChange={handleTradeChange}
                aria-label="Categoría / Oficio"
                disabled={tradesStatus === 'loading'}
                className="w-full appearance-none rounded-lg border border-brand-line bg-white pl-3.5 pr-8 py-2 text-sm font-medium text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
              >
                <option value="">Seleccioná una categoría</option>
                {trades.map((trade) => (
                  <option key={trade.code} value={trade.code}>
                    {trade.name}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-brand-muted">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 2. Búsqueda por cercanía (US 19B) */}
          <div className="w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                void handleToggleProximity();
              }}
              aria-pressed={isProximityActive}
              aria-label="Buscar cerca de mí"
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue ${
                isProximityActive
                  ? 'border-brand-blue bg-brand-blue text-white'
                  : 'border-brand-line bg-white text-brand-ink hover:bg-slate-50'
              }`}
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Buscar cerca de mí
            </button>
          </div>

          {/* 2b. Radio máximo de proximidad */}
          <div className="w-full sm:w-auto">
            <label htmlFor="search-distance-select" className="sr-only">
              Distancia máxima
            </label>
            <div className="relative">
              <select
                id="search-distance-select"
                aria-label="Distancia máxima"
                value={draftFilters.maxDistanceKm ?? ''}
                onChange={(event) => {
                  void handleDistanceChange(event);
                }}
                className="w-full appearance-none rounded-lg border border-brand-line bg-white pl-3.5 pr-8 py-2 text-sm font-medium text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
              >
                <option value="">Distancia máxima</option>
                <option value="5">Hasta 5 km</option>
                <option value="10">Hasta 10 km</option>
                <option value="15">Hasta 15 km</option>
                <option value="25">Hasta 25 km</option>
                <option value="50">Hasta 50 km</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-brand-muted">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 3. Selector de Costo de visita */}
          <div className="w-full sm:w-auto">
            <label htmlFor="search-visit-cost-select" className="sr-only">
              Costo de visita
            </label>
            <div className="relative">
              <select
                id="search-visit-cost-select"
                value={draftFilters.maxVisitCost ?? ''}
                onChange={handleMaxCostSelect}
                className="w-full appearance-none rounded-lg border border-brand-line bg-white pl-3.5 pr-8 py-2 text-sm font-medium text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
              >
                <option value="">Costo de visita</option>
                <option value="1000">Hasta $1.000</option>
                <option value="3000">Hasta $3.000</option>
                <option value="5000">Hasta $5.000</option>
                <option value="10000">Hasta $10.000</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-brand-muted">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 4. Pill "Con documentación" (toggle interactivo) */}
          <div>
            <button
              type="button"
              onClick={handleToggleDocumentPill}
              className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-1 ${
                draftFilters.hasDocument
                  ? 'bg-brand-green text-white'
                  : 'border border-brand-line bg-white text-brand-ink hover:bg-slate-50'
              }`}
            >
              Con documentación
            </button>
          </div>

          {/* 5. Pill "Perfil verificado" (deshabilitado según Figma) */}
          <div>
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="cursor-not-allowed inline-flex items-center rounded-full border border-brand-line bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-brand-muted opacity-50"
            >
              Perfil verificado
            </button>
          </div>

          {/* 6. Selector de Ordenar por */}
          <div className="w-full sm:w-auto">
            <label htmlFor="search-sort-select" className="sr-only">
              Ordenar por
            </label>
            <div className="relative">
              <select
                id="search-sort-select"
                value={currentSortKey}
                onChange={handleSortChange}
                aria-label="Ordenar por"
                className="w-full appearance-none rounded-lg border border-brand-line bg-white pl-3.5 pr-8 py-2 text-sm font-medium text-brand-ink focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
              >
                <option value="" disabled>
                  Ordenar por
                </option>
                <option value="rating_desc">Mayor calificación</option>
                <option value="visitCost_asc">Menor costo</option>
                <option value="visitCost_desc">Mayor costo</option>
                <option value="distance_asc">Más cercanos</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-brand-muted">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 7. Botón Limpiar filtros */}
          <div className="lg:ml-auto">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-brand-muted hover:text-brand-ink transition-colors focus:outline-none focus:underline"
            >
              Limpiar filtros
            </button>
          </div>
        </div>

        {/* Mensaje de error de rango si aplica */}
        {errors.minVisitCost && (
          <p className="mt-2 text-xs font-medium text-brand-red">{errors.minVisitCost}</p>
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

          <label>
            <input
              type="checkbox"
              checked={isProximityActive}
              onChange={() => {
                void handleToggleProximity();
              }}
              aria-label="Cercanía a mi ubicación"
            />
            Cercanía a mi ubicación
          </label>

          <button
            type="submit"
            disabled={isApplyDisabled}
            className="disabled:opacity-50"
          >
            Aplicar filtros
          </button>
        </div>
      </form>
    </aside>
  );
}