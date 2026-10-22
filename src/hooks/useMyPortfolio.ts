import { useCallback, useEffect, useRef, useState } from 'react';
import { portfolioService } from '../services/portfolioService';
import { PortfolioApiError } from '../types/portfolio';
import type {
  AddPortfolioPhotoRequest,
  CreatePortfolioWorkRequest,
  PortfolioOperation,
  PortfolioUiError,
  UpdatePortfolioWorkRequest,
} from '../types/portfolio';
import type { PortfolioWork } from '../types/professional';
import { MAX_PHOTOS_PER_WORK, MAX_PORTFOLIO_WORKS } from '../utils/portfolioValidation';

export interface UseMyPortfolioResult {
  readonly works: readonly PortfolioWork[];
  readonly isLoading: boolean;
  readonly error: PortfolioUiError | null;
  readonly operation: PortfolioOperation | null;
  readonly refetch: () => Promise<void>;
  readonly addWork: (input: CreatePortfolioWorkRequest) => Promise<boolean>;
  readonly addPhoto: (
    workId: string,
    input: AddPortfolioPhotoRequest,
  ) => Promise<boolean>;
  readonly updateWork: (
    workId: string,
    payload: UpdatePortfolioWorkRequest,
  ) => Promise<boolean>;
  readonly deleteWork: (workId: string) => Promise<boolean>;
  readonly deletePhoto: (workId: string, photoId: string) => Promise<boolean>;
  readonly reorderWorks: (orderedIds: readonly string[]) => Promise<boolean>;
  readonly reorderPhotos: (
    workId: string,
    orderedPhotoIds: readonly string[],
  ) => Promise<boolean>;
  readonly clearError: () => void;
}

function sortByDisplayOrder(works: readonly PortfolioWork[]): PortfolioWork[] {
  return [...works].sort((first, second) => first.displayOrder - second.displayOrder);
}

function sortPhotos(work: PortfolioWork): PortfolioWork {
  return {
    ...work,
    photos: [...work.photos].sort(
      (first, second) => first.displayOrder - second.displayOrder,
    ),
  };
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
  const [works, setWorks] = useState<PortfolioWork[]>([]);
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
        setWorks(sortByDisplayOrder(data));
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

  const addWork = useCallback(
    async (input: CreatePortfolioWorkRequest): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      if (works.length >= MAX_PORTFOLIO_WORKS) {
        if (isMountedRef.current) {
          setError({
            code: 'LIMIT_REACHED',
            message: `Ya alcanzaste el límite de ${MAX_PORTFOLIO_WORKS} trabajos.`,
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
        const createdWork = await portfolioService.create(input);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            sortByDisplayOrder([...currentWorks, createdWork]),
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
    [works.length, load],
  );

  const addPhoto = useCallback(
    async (workId: string, input: AddPortfolioPhotoRequest): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      const work = works.find((candidate) => candidate.id === workId);
      if (!work) {
        return false;
      }

      if (work.photos.length >= MAX_PHOTOS_PER_WORK) {
        if (isMountedRef.current) {
          setError({
            code: 'LIMIT_REACHED',
            message: `Ya alcanzaste el límite de ${MAX_PHOTOS_PER_WORK} fotos en este trabajo.`,
            statusCode: 409,
          });
        }
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'addPhoto', workId });
        setError(null);
      }

      try {
        const updatedWork = await portfolioService.addPhoto(workId, input);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            currentWorks.map((candidate) =>
              candidate.id === workId ? sortPhotos(updatedWork) : candidate,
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
    [works, load],
  );

  const updateWork = useCallback(
    async (workId: string, payload: UpdatePortfolioWorkRequest): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'update', workId });
        setError(null);
      }

      try {
        const updatedWork = await portfolioService.update(workId, payload);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            currentWorks.map((candidate) =>
              candidate.id === workId ? sortPhotos(updatedWork) : candidate,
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

  const deleteWork = useCallback(
    async (workId: string): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'delete', workId });
        setError(null);
      }

      try {
        await portfolioService.remove(workId);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            currentWorks
              .filter((work) => work.id !== workId)
              .map((work, index) => ({ ...work, displayOrder: index })),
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

  const deletePhoto = useCallback(
    async (workId: string, photoId: string): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'deletePhoto', workId, photoId });
        setError(null);
      }

      try {
        await portfolioService.removePhoto(workId, photoId);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            currentWorks.map((work) =>
              work.id === workId
                ? {
                    ...work,
                    photos: work.photos
                      .filter((photo) => photo.id !== photoId)
                      .map((photo, index) => ({ ...photo, displayOrder: index })),
                  }
                : work,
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

  const reorderWorks = useCallback(
    async (orderedIds: readonly string[]): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      const snapshot = works.map((work) => ({ ...work }));
      const worksById = new Map(works.map((work) => [work.id, work]));
      const optimisticWorks = orderedIds
        .map((id, index) => {
          const work = worksById.get(id);
          return work ? { ...work, displayOrder: index } : null;
        })
        .filter((work): work is PortfolioWork => work !== null);

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'reorder' });
        setError(null);
        setWorks(optimisticWorks);
      }

      try {
        const reorderedWorks = await portfolioService.reorder(orderedIds);
        if (isMountedRef.current) {
          setWorks(sortByDisplayOrder(reorderedWorks));
        }
        return true;
      } catch (operationError: unknown) {
        const uiError = toUiError(operationError);
        if (isMountedRef.current) {
          setWorks(snapshot);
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
    [works, load],
  );

  const reorderPhotos = useCallback(
    async (workId: string, orderedPhotoIds: readonly string[]): Promise<boolean> => {
      if (operationInFlightRef.current) {
        return false;
      }

      const work = works.find((candidate) => candidate.id === workId);
      if (!work) {
        return false;
      }

      const photosById = new Map(work.photos.map((photo) => [photo.id, photo]));
      const optimisticWork: PortfolioWork = {
        ...work,
        photos: orderedPhotoIds
          .map((id, index) => {
            const photo = photosById.get(id);
            return photo ? { ...photo, displayOrder: index } : null;
          })
          .filter((photo): photo is NonNullable<typeof photo> => photo !== null),
      };

      operationInFlightRef.current = true;
      if (isMountedRef.current) {
        setOperation({ type: 'reorderPhotos', workId });
        setError(null);
        setWorks((currentWorks) =>
          currentWorks.map((candidate) =>
            candidate.id === workId ? optimisticWork : candidate,
          ),
        );
      }

      try {
        const updatedWork = await portfolioService.reorderPhotos(workId, orderedPhotoIds);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            currentWorks.map((candidate) =>
              candidate.id === workId ? sortPhotos(updatedWork) : candidate,
            ),
          );
        }
        return true;
      } catch (operationError: unknown) {
        const uiError = toUiError(operationError);
        if (isMountedRef.current) {
          setWorks((currentWorks) =>
            currentWorks.map((candidate) => (candidate.id === workId ? work : candidate)),
          );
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
    [works, load],
  );

  useEffect(() => {
    isMountedRef.current = true;
    void load();

    return () => {
      isMountedRef.current = false;
    };
  }, [load]);

  return {
    works,
    isLoading,
    error,
    operation,
    refetch,
    addWork,
    addPhoto,
    updateWork,
    deleteWork,
    deletePhoto,
    reorderWorks,
    reorderPhotos,
    clearError,
  };
}
