import { useCallback, useEffect, useState } from 'react';

/**
 * Hook liviano de navegación SPA basado en la History API nativa del navegador.
 *
 * Expone una interfaz compatible con `useNavigate` de `react-router-dom`
 * (`navigate(path)` + `currentPath`), permitiendo sustituirlo de forma
 * transparente si el proyecto incorpora un router de terceros.
 */
export interface UseNavigationResult {
  /** Ruta actual (porción de `pathname`, ej. `/login`). */
  currentPath: string;
  /** Navega a la ruta indicada empujando una nueva entrada al historial. */
  navigate: (path: string) => void;
  /** Navega reemplazando la entrada actual (útil para redirecciones). */
  replace: (path: string) => void;
  /** Retrocede en el historial del navegador. */
  goBack: () => void;
}

function getCurrentPath(): string {
  if (typeof window === 'undefined') {
    return '/';
  }
  return window.location.pathname || '/';
}

export function useNavigation(): UseNavigationResult {
  const [currentPath, setCurrentPath] = useState<string>(getCurrentPath);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(getCurrentPath());

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window === 'undefined') {
      return;
    }
    if (getCurrentPath() === path) {
      setCurrentPath(path);
      return;
    }
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  }, []);

  const replace = useCallback((path: string) => {
    if (typeof window === 'undefined') {
      return;
    }
    window.history.replaceState({}, '', path);
    setCurrentPath(path);
  }, []);

  const goBack = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }
    window.history.back();
  }, []);

  return { currentPath, navigate, replace, goBack };
}
