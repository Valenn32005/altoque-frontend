import { useSyncExternalStore } from 'react';

/** Ancho máximo (px) que se considera "celular": coincide con el breakpoint `md` de Tailwind. */
const MOBILE_QUERY = '(max-width: 767px)';

function subscribe(listener: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => undefined;
  }
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
}

function getSnapshot(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(MOBILE_QUERY).matches;
}

/** `true` en pantallas de celular. Sin `matchMedia` (tests) se asume escritorio. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
