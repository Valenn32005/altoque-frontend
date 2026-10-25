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

  const handleTradeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setTradeCode(value);
    onSearch?.();
  };

  const handleMinCostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      updateDraft('minVisitCost', undefined);
      return;
    }
    const num = Number(raw);
    updateDraft('minVisitCost', isNaN(num) ? undefined : num);
  };

  const handleMaxCostChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      updateDraft('maxVisitCost', undefined);
      return;
    }
    const num = Number(raw);
    updateDraft('maxVisitCost', isNaN(num) ? undefined : num);
  };

  const handleDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateDraft('hasDocument', e.target.checked ? true : undefined);
  };

  const currentSortKey: CombinedSortOption = `${draftFilters.sortBy ?? 'rating'}_${
    draftFilters.sortOrder ?? 'desc'
  }`;

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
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
      className="rounded-card border border-brand-line bg-white p-5 shadow-sm space-y-6"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <h2 className="font-heading text-lg font-bold text-brand-ink">Filtros de búsqueda</h2>
          <p className="mt-0.5 text-xs text-brand-muted">
            Encontrá al profesional que mejor se ajuste a tu necesidad.
          </p>
        </div>

        {/* 1. Selector de oficio (Obligatorio) */}
        <div className="space-y-1.5">
          <label htmlFor="search-trade-select" className="block text-sm font-semibold text-brand-ink">
            Categoría / Oficio <span className="text-brand-red" title="Campo obligatorio">*</span>
          </label>
          <div className="relative">
            <select
              id="search-trade-select"
              value={draftFilters.tradeCode}
              onChange={handleTradeChange}
              disabled={tradesStatus === 'loading'}
              className="w-full appearance-none rounded-lg border border-brand-line bg-white px-3.5 py-2.5 text-sm text-brand-ink shadow-sm transition-colors focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue disabled:opacity-50"
            >
              <option value="">Seleccioná una categoría</option>
              {trades.map((trade) => (
                <option key={trade.code} value={trade.code}>
                  {trade.name}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-brand-muted">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          {errors.tradeCode && (
            <p className="text-xs text-brand-red">{errors.tradeCode}</p>
          )}
        </div>

        {/* 2. Rango de costo de visita */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-brand-ink">Costo de visita ($)</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <input
                id="search-min-cost"
                type="number"
                placeholder="Mínimo"
                min="0"
                value={draftFilters.minVisitCost ?? ''}
                onChange={handleMinCostChange}
                aria-label="Costo de visita mínimo"
                className={`w-full rounded-lg border px-3 py-2 text-sm text-brand-ink placeholder:text-brand-muted/60 shadow-sm focus:outline-none focus:ring-1 ${
                  errors.minVisitCost
                    ? 'border-brand-red focus:border-brand-red focus:ring-brand-red'
                    : 'border-brand-line focus:border-brand-blue focus:ring-brand-blue'
                }`}
              />
            </div>
            <div>
              <input
                id="search-max-cost"
                type="number"
                placeholder="Máximo"
                min="0"
                value={draftFilters.maxVisitCost ?? ''}
                onChange={handleMaxCostChange}
                aria-label="Costo de visita máximo"
                className={`w-full rounded-lg border px-3 py-2 text-sm text-brand-ink placeholder:text-brand-muted/60 shadow-sm focus:outline-none focus:ring-1 ${
                  errors.maxVisitCost
                    ? 'border-brand-red focus:border-brand-red focus:ring-brand-red'
                    : 'border-brand-line focus:border-brand-blue focus:ring-brand-blue'
                }`}
              />
            </div>
          </div>
          {(errors.minVisitCost || errors.maxVisitCost) && (
            <p className="text-xs text-brand-red">
              {errors.minVisitCost || errors.maxVisitCost}
            </p>
          )}
        </div>

        {/* 3. Toggle de documentación */}
        <div className="space-y-3 pt-1">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              id="search-has-document"
              type="checkbox"
              checked={Boolean(draftFilters.hasDocument)}
              onChange={handleDocumentChange}
              className="h-4 w-4 rounded border-brand-line text-brand-blue focus:ring-brand-blue"
            />
            <span className="text-sm font-medium text-brand-ink select-none">
              Con matrícula / documentación
            </span>
          </label>

          {/* 4. Toggle de verificado (DESHABILITADO) */}
          <div className="space-y-0.5 opacity-50 cursor-not-allowed">
            <label className="flex items-center gap-2.5 cursor-not-allowed">
              <input
                id="search-is-verified"
                type="checkbox"
                disabled
                checked={false}
                aria-disabled="true"
                className="h-4 w-4 rounded border-brand-line text-brand-blue cursor-not-allowed"
              />
              <span className="text-sm font-medium text-brand-ink select-none">
                Perfil verificado
              </span>
            </label>
            <p className="pl-6.5 text-[11px] text-brand-muted">Próximamente</p>
          </div>

          {/* 5. Filtro de cercanía (DESHABILITADO) */}
          <div className="space-y-0.5 opacity-50 cursor-not-allowed pt-1">
            <label className="flex items-center gap-2.5 cursor-not-allowed">
              <input
                id="search-proximity"
                type="checkbox"
                disabled
                checked={false}
                aria-disabled="true"
                className="h-4 w-4 rounded border-brand-line text-brand-blue cursor-not-allowed"
              />
              <span className="text-sm font-medium text-brand-ink select-none">
                Cercanía a mi ubicación
              </span>
            </label>
            <p className="pl-6.5 text-[11px] text-brand-muted">Cercanía no disponible aún</p>
          </div>
        </div>

        {/* 6. Selector de ordenamiento */}
        <div className="space-y-1.5 pt-1">
          <label htmlFor="search-sort-select" className="block text-sm font-semibold text-brand-ink">
            Ordenar por
          </label>
          <div className="relative">
            <select
              id="search-sort-select"
              value={currentSortKey}
              onChange={handleSortChange}
              className="w-full appearance-none rounded-lg border border-brand-line bg-white px-3.5 py-2.5 text-sm text-brand-ink shadow-sm transition-colors focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
            >
              <option value="rating_desc">Mayor calificación</option>
              <option value="rating_asc">Menor calificación</option>
              <option value="visitCost_asc">Menor costo</option>
              <option value="visitCost_desc">Mayor costo</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-brand-muted">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="space-y-2 pt-2 border-t border-brand-line">
          <button
            type="submit"
            disabled={isApplyDisabled}
            className="w-full inline-flex items-center justify-center rounded-lg bg-brand-green px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Aplicar filtros
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className="w-full inline-flex items-center justify-center rounded-lg border border-brand-line bg-white px-4 py-2 text-sm font-semibold text-brand-muted hover:bg-slate-50 hover:text-brand-ink transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
          >
            Limpiar filtros
          </button>
        </div>
      </form>
    </aside>
  );
}
