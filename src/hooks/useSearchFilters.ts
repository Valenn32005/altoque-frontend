import { useCallback, useMemo, useState } from 'react';
import type {
  ProfessionalSearchFilters,
  SearchFilterErrors,
  SearchFiltersDraft,
} from '../types/search';
import { MAX_VISIT_COST } from '../utils/moneyAmount';

export const INITIAL_SEARCH_FILTERS_DRAFT: SearchFiltersDraft = {
  tradeCode: '',
  minVisitCost: undefined,
  maxVisitCost: undefined,
  hasDocument: undefined,
  isVerified: undefined,
  clientLatitude: undefined,
  clientLongitude: undefined,
  maxDistanceKm: undefined,
  // Sin orden elegido: el selector muestra "Ordenar por" y el backend usa su orden por defecto.
  sortBy: undefined,
  sortOrder: undefined,
};

export const INITIAL_APPLIED_FILTERS: ProfessionalSearchFilters = {
  tradeCode: '',
  sortBy: undefined,
  sortOrder: undefined,
};

export interface UseSearchFiltersResult {
  readonly draftFilters: SearchFiltersDraft;
  readonly appliedFilters: ProfessionalSearchFilters;
  readonly errors: SearchFilterErrors;
  readonly isValid: boolean;
  readonly updateDraft: <K extends keyof SearchFiltersDraft>(
    field: K,
    value: SearchFiltersDraft[K],
  ) => void;
  readonly applyFilters: () => boolean;
  readonly resetFilters: () => void;
  readonly setTradeCode: (tradeCode: string) => void;
}

export function validateSearchFilters(
  draft: SearchFiltersDraft,
): SearchFilterErrors {
  const errors: Record<string, string> = {};

  if (draft.minVisitCost !== undefined && draft.minVisitCost !== null) {
    if (draft.minVisitCost < 0) {
      errors.minVisitCost = 'El costo mínimo no puede ser negativo.';
    }
  }

  if (draft.maxVisitCost !== undefined && draft.maxVisitCost !== null) {
    if (draft.maxVisitCost < 0) {
      errors.maxVisitCost = 'El costo máximo no puede ser negativo.';
    } else if (draft.maxVisitCost > MAX_VISIT_COST) {
      errors.maxVisitCost = 'El costo máximo no puede superar el que puede fijar un profesional.';
    }
  }

  if (
    draft.minVisitCost !== undefined &&
    draft.minVisitCost !== null &&
    draft.maxVisitCost !== undefined &&
    draft.maxVisitCost !== null &&
    !errors.minVisitCost &&
    !errors.maxVisitCost
  ) {
    if (draft.minVisitCost > draft.maxVisitCost) {
      errors.minVisitCost = 'El costo mínimo no puede superar al costo máximo.';
      errors.maxVisitCost = 'El costo máximo no puede ser menor al costo mínimo.';
    }
  }

  if (draft.maxDistanceKm !== undefined && draft.maxDistanceKm !== null) {
    if (draft.maxDistanceKm <= 0 || draft.maxDistanceKm > 100) {
      errors.maxDistanceKm = 'El radio debe ser mayor a 0 y no superar los 100 km.';
    } else if (
      draft.clientLatitude === undefined ||
      draft.clientLatitude === null ||
      draft.clientLongitude === undefined ||
      draft.clientLongitude === null
    ) {
      errors.maxDistanceKm = 'Activá "Buscar cerca de mí" para usar el filtro de distancia.';
    }
  }

  return errors;
}

export function useSearchFilters(
  initialDraft: Partial<SearchFiltersDraft> = {},
): UseSearchFiltersResult {
  const [draftFilters, setDraftFilters] = useState<SearchFiltersDraft>({
    ...INITIAL_SEARCH_FILTERS_DRAFT,
    ...initialDraft,
  });

  const [appliedFilters, setAppliedFilters] = useState<ProfessionalSearchFilters>({
    ...INITIAL_APPLIED_FILTERS,
    tradeCode: initialDraft.tradeCode ?? '',
    minVisitCost: initialDraft.minVisitCost,
    maxVisitCost: initialDraft.maxVisitCost,
    hasDocument: initialDraft.hasDocument,
    isVerified: initialDraft.isVerified,
    clientLatitude: initialDraft.clientLatitude,
    clientLongitude: initialDraft.clientLongitude,
    maxDistanceKm: initialDraft.maxDistanceKm,
    sortBy: initialDraft.sortBy,
    sortOrder: initialDraft.sortOrder,
  });

  const [errors, setErrors] = useState<SearchFilterErrors>({});

  const updateDraft = useCallback(
    <K extends keyof SearchFiltersDraft>(field: K, value: SearchFiltersDraft[K]): void => {
      setDraftFilters((prev) => {
        const next = { ...prev, [field]: value };
        const validation = validateSearchFilters(next);
        setErrors(validation);
        return next;
      });
    },
    [],
  );

  const applyFilters = useCallback((): boolean => {
    const validation = validateSearchFilters(draftFilters);
    setErrors(validation);

    if (Object.keys(validation).length > 0) {
      return false;
    }

    setAppliedFilters({
      tradeCode: draftFilters.tradeCode,
      minVisitCost: draftFilters.minVisitCost,
      maxVisitCost: draftFilters.maxVisitCost,
      hasDocument: draftFilters.hasDocument,
      isVerified: draftFilters.isVerified,
      clientLatitude: draftFilters.clientLatitude,
      clientLongitude: draftFilters.clientLongitude,
      maxDistanceKm: draftFilters.maxDistanceKm,
      sortBy: draftFilters.sortBy,
      sortOrder: draftFilters.sortOrder,
    });

    return true;
  }, [draftFilters]);

  const resetFilters = useCallback((): void => {
    setDraftFilters((prev) => ({
      ...INITIAL_SEARCH_FILTERS_DRAFT,
      tradeCode: prev.tradeCode,
    }));

    setErrors({});

    setAppliedFilters((prev) => ({
      tradeCode: prev.tradeCode,
      sortBy: undefined,
      sortOrder: undefined,
    }));
  }, []);

  const setTradeCode = useCallback((tradeCode: string): void => {
    const trimmed = tradeCode.trim();

    setDraftFilters((prev) => {
      const next = { ...prev, tradeCode: trimmed };
      const validation = validateSearchFilters(next);
      setErrors(validation);
      return next;
    });

    setAppliedFilters((prev) => ({
      ...prev,
      tradeCode: trimmed,
    }));
  }, []);

  const isValid = useMemo(() => Object.keys(errors).length === 0, [errors]);

  return {
    draftFilters,
    appliedFilters,
    errors,
    isValid,
    updateDraft,
    applyFilters,
    resetFilters,
    setTradeCode,
  };
}
