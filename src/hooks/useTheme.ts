import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'al_toque_theme';

type Theme = 'light' | 'dark';
type Listener = () => void;

const listeners = new Set<Listener>();

function readStoredTheme(): Theme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Aplica el tema guardado. Se llama una vez al arrancar, antes de renderizar, para evitar el parpadeo. */
export function initTheme() {
  applyTheme(readStoredTheme());
}

export function setTheme(theme: Theme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Sin almacenamiento disponible: el tema solo dura la sesión de la pestaña.
  }
  listeners.forEach((listener) => listener());
}

/** Tema claro/oscuro de toda la web. El estado vive en <html> y se persiste en localStorage. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => 'light' as Theme);
  return {
    isDarkMode: theme === 'dark',
    toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
  };
}
