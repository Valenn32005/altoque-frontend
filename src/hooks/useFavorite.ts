import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { favoritesService } from '../services/favoritesService';
import type { FavoriteState } from '../types/favorites';

export interface UseFavoriteOptions {
  initialIsFavorite?: boolean;
}

export interface UseFavoriteReturn extends FavoriteState {
  toggleFavorite: () => Promise<boolean>;
  setIsFavorite: (value: boolean) => void;
}

export function useFavorite(
  professionalId: string,
  options?: UseFavoriteOptions,
): UseFavoriteReturn {
  const { user, isAuthenticated } = useAuth();
  const isClient = isAuthenticated && user?.role === 'CLIENT';

  const [isFavorite, setIsFavorite] = useState<boolean>(
    options?.initialIsFavorite ?? false,
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    Boolean(isClient && options?.initialIsFavorite === undefined && professionalId),
  );
  const [isToggling, setIsToggling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Ref para evitar carreras de clics concurrentes sincrónicos
  const isTogglingRef = useRef(false);

  // Consulta de estado inicial si no fue provisto
  useEffect(() => {
    if (!isClient || !professionalId || options?.initialIsFavorite !== undefined) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    favoritesService
      .checkIsFavorite(professionalId)
      .then((status) => {
        if (isMounted) {
          setIsFavorite(status);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : 'Error al verificar estado de favorito',
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isClient, professionalId, options?.initialIsFavorite]);

  const toggleFavorite = useCallback(async (): Promise<boolean> => {
    if (isTogglingRef.current) {
      return isFavorite;
    }

    if (!isClient) {
      setError('Debes iniciar sesión como cliente para guardar favoritos');
      return false;
    }

    const previousState = isFavorite;
    const nextState = !previousState;

    isTogglingRef.current = true;
    setIsToggling(true);
    setIsFavorite(nextState);
    setError(null);

    try {
      if (nextState) {
        await favoritesService.addFavorite(professionalId);
      } else {
        await favoritesService.removeFavorite(professionalId);
      }
      return nextState;
    } catch (err: unknown) {
      // Rollback al estado anterior
      setIsFavorite(previousState);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar favoritos. Intentalo de nuevo.',
      );
      return previousState;
    } finally {
      isTogglingRef.current = false;
      setIsToggling(false);
    }
  }, [isClient, isFavorite, professionalId]);

  return {
    isFavorite,
    isLoading,
    isToggling,
    error,
    toggleFavorite,
    setIsFavorite,
  };
}

export default useFavorite;
