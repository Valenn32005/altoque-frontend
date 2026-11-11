import { useCallback } from 'react';
import type { MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export interface BackNavigation {
  /** `true` si la pantalla actual se abrió desde otra de la app (hay a dónde volver). */
  readonly hasHistory: boolean;
  /** Vuelve a la pantalla de origen o, sin historial, a la ruta de respaldo. */
  readonly goBack: () => void;
  /**
   * Para `<Link to={fallbackPath} onClick={...}>`: con historial vuelve a la pantalla de
   * origen; sin historial deja que el enlace navegue a la ruta de respaldo.
   */
  readonly onBackLinkClick: (event: MouseEvent<HTMLElement>) => void;
}

/**
 * Navegación "volver" que respeta el contexto de origen: usa el historial del router
 * y solo cae en `fallbackPath` cuando no lo hay (por ejemplo, un acceso directo por URL).
 * React Router marca con la clave `default` la primera entrada del historial.
 */
export function useBackNavigation(fallbackPath: string): BackNavigation {
  const navigate = useNavigate();
  const location = useLocation();
  const hasHistory = location.key !== 'default';

  const goBack = useCallback(() => {
    if (hasHistory) {
      navigate(-1);
      return;
    }
    navigate(fallbackPath, { replace: true });
  }, [fallbackPath, hasHistory, navigate]);

  const onBackLinkClick = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      // Clic con modificadores (nueva pestaña, etc.): se respeta el comportamiento del enlace.
      if (!hasHistory || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      navigate(-1);
    },
    [hasHistory, navigate],
  );

  return { hasHistory, goBack, onBackLinkClick };
}
