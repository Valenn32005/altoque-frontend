import { useCallback, useEffect, useRef, useState } from 'react';
import { portfolioService } from '../services/portfolioService';
import { PortfolioApiError } from '../types/portfolio';
import type {
  CreatePortfolioItemRequest,
  PortfolioOperation,
  PortfolioUiError,
  UpdatePortfolioItemRequest,
} from '../types/portfolio';
import type { PortfolioItem } from '../types/professional';
import { MAX_PORTFOLIO_ITEMS } from '../utils/portfolioValidation';

export interface UseMyPortfolioResult {
  readonly items: readonly PortfolioItem[];
  readonly isLoading: boolean;
  readonly error: PortfolioUiError | null;
  readonly operation: PortfolioOperation | null;
  readonly refetch: () => Promise<void>;
  readonly addItem: (input: CreatePortfolioItemRequest) => Promise<boolean>;
  readonly updateItem: (
    id: string,
    payload: UpdatePortfolioItemRequest,
  ) => Promise<boolean>;
  readonly deleteItem: (id: string) => Promise<boolean>;
  readonly reorderItems: (orderedIds: readonly string[]) => Promise<boolean>;
  readonly clearError: () => void;
}

function sortByDisplayOrder(items: readonly PortfolioItem[]): PortfolioItem[] {
  return [...items].sort((first, second) => first.displayOrder - second.displayOrder);
}

function toUiError(error: unknown): PortfolioUiError {
  if (error instanceof PortfolioApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return {
      code: 'UNKNOWN',
      message: error.message,
    };
  }

  return {
    code: 'UNKNOWN',
    message: 'Ocurrió un error inesperado.',
  };
}

function shouldRefetchAfterError(error: PortfolioUiError): boolean {
  return error.statusCode === 409 || error.code === 'LIMIT_REACHED';
}

export function useMyPortfolio(): UseMyPortfolioResult {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<PortfolioUiError | null>(null);
  const [operation, setOperation] = useState<PortfolioOperation | null>(null);

  const isMountedRef = useRef(true);
  const operationInFlightRef = useRef(false);

  const load = useCallback(async (preserveError = false): Promise<void> => {
    if (!isMountedRef.current) {
      return;
    }

    setIsLoading(true);
    if (!preserveError) {
      setError(null);
    }

    try {
      const data = await portfolioService.list();
      if (isMountedRef.current) {
        setItems(sortByDisplayOrder(data));
      }
    } catch (loadError: unknown) {
      if (isMountedRef.current) {
        setError(toUiError(loadError));
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  const refetch = useCallback(async (): Promise<void> => {
    await load();
  }, [load]);

  const clearError = useCallback((): void => {
    if (isMountedRef.current) {
      setError(null);
    }
  }, []);

  const addItem = useCallback(
    async (input: CreatePortfolioItemRequest): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      if (items.length >= MAX_PORTFOLIO_ITEMS) {
        if (isMountedRef.current) {
          setError({
            code: 'LIMIT_REACHED',
            message: 'Ya alcanzaste el límite de 5 fotos.',
            statusCode: 409,
          });
        }
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'upload' });
        setError(null);
      }

      try {
        const createdItem = await portfolioService.create(input);
        if (isMountedRef.current) {
          setItems((currentItems) =>
            sortByDisplayOrder([...currentItems, createdItem]),
          );
        }
        return true;
      } catch (operationError: unknown) {
        const uiError = toUiError(operationError);
        if (isMountedRef.current) {
          setError(uiError);
        }
        if (shouldRefetchAfterError(uiError)) {
          await load(true);
        }
        return false;
      } finally {
        operationInFlightRef.current = false;
        if (isMountedRef.current) {
          setOperation(null);
        }
      }
    },
    [items.length, load],
  );

  const updateItem = useCallback(
    async (id: string, payload: UpdatePortfolioItemRequest): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'update', itemId: id });
        setError(null);
      }

      try {
        const updatedItem = await portfolioService.update(id, payload);
        if (isMountedRef.current) {
          setItems((currentItems) =>
            sortByDisplayOrder(
              currentItems.map((item) => (item.id === id ? updatedItem : item)),
            ),
          );
        }
        return true;
      } catch (operationError: unknown) {
        const uiError = toUiError(operationError);
        if (isMountedRef.current) {
          setError(uiError);
        }
        if (shouldRefetchAfterError(uiError)) {
          await load(true);
        }
        return false;
      } finally {
        operationInFlightRef.current = false;
        if (isMountedRef.current) {
          setOperation(null);
        }
      }
    },
    [load],
  );

  const deleteItem = useCallback(
    async (id: string): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'delete', itemId: id });
        setError(null);
      }

      try {
        await portfolioService.remove(id);
        if (isMountedRef.current) {
          setItems((currentItems) =>
            currentItems
              .filter((item) => item.id !== id)
              .map((item, index) => ({ ...item, displayOrder: index })),
          );
        }
        return true;
      } catch (operationError: unknown) {
        const uiError = toUiError(operationError);
        if (isMountedRef.current) {
          setError(uiError);
        }
        if (shouldRefetchAfterError(uiError)) {
          await load(true);
        }
        return false;
      } finally {
        operationInFlightRef.current = false;
        if (isMountedRef.current) {
          setOperation(null);
        }
      }
    },
    [load],
  );

  const reorderItems = useCallback(
    async (orderedIds: readonly string[]): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      const snapshot = items.map((item) => ({ ...item }));
      const itemsById = new Map(items.map((item) => [item.id, item]));
      const optimisticItems = orderedIds
        .map((id, index) => {
          const item = itemsById.get(id);
          return item ? { ...item, displayOrder: index } : null;
        })
        .filter((item): item is PortfolioItem => item !== null);

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'reorder' });
        setError(null);
        setItems(optimisticItems);
      }

      try {
        const reorderedItems = await portfolioService.reorder(orderedIds);
        if (isMountedRef.current) {
          setItems(sortByDisplayOrder(reorderedItems));
        }
        return true;
      } catch (operationError: unknown) {
        const uiError = toUiError(operationError);
        if (isMountedRef.current) {
          setItems(snapshot);
          setError(uiError);
        }
        if (shouldRefetchAfterError(uiError)) {
          await load(true);
        }
        return false;
      } finally {
        operationInFlightRef.current = false;
        if (isMountedRef.current) {
          setOperation(null);
        }
      }
    },
    [items, load],
  );

  useEffect(() => {
    isMountedRef.current = true;
    void load();

    return () => {
      isMountedRef.current = false;
    };
  }, [load]);

  return {
    items,
    isLoading,
    error,
    operation,
    refetch,
    addItem,
    updateItem,
    deleteItem,
    reorderItems,
    clearError,
  };
}
