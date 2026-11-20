import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import type { ProfessionalServiceRequestSummary } from '../types/professionalSolicitud';
import { PROFESSIONAL_SOLICITUD_ERROR_MESSAGES } from '../types/professionalSolicitud';

const DIRECT_OFFERS_PAGE_SIZE = 6;

/**
 * El resumen y la sección de ofertas montan este hook a la vez. Compartimos
 * datos y petición en vuelo para no pedir dos veces lo mismo.
 */
let sharedOffers: readonly ProfessionalServiceRequestSummary[] = [];
let sharedLoad: Promise<void> | null = null;
let sharedLoaded = false;
const sharedListeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  sharedListeners.add(listener);
  return () => {
    sharedListeners.delete(listener);
  };
}

function getSnapshot(): readonly ProfessionalServiceRequestSummary[] {
  return sharedOffers;
}

function publish(offers: readonly ProfessionalServiceRequestSummary[]): void {
  sharedOffers = offers;
  sharedListeners.forEach((listener) => listener());
}

export interface UseDirectOffersResult {
  readonly offers: readonly ProfessionalServiceRequestSummary[];
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => Promise<void>;
}

/** Ofertas de trabajo enviadas directamente al profesional autenticado. */
export function useDirectOffers(): UseDirectOffersResult {
  const offers = useSyncExternalStore(subscribe, getSnapshot);
  const [isLoading, setIsLoading] = useState(!sharedLoaded);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const fetchOffers = useCallback(async (force: boolean) => {
    if (!force && sharedLoaded) {
      if (mounted.current) {
        setIsLoading(false);
      }
      return;
    }
    if (!sharedLoad) {
      sharedLoad = professionalSolicitudService
        .listDirectOffers(0, DIRECT_OFFERS_PAGE_SIZE)
        .then((page) => {
          sharedLoaded = true;
          publish(page.content);
        })
        .finally(() => {
          sharedLoad = null;
        });
    }
    try {
      await sharedLoad;
      if (mounted.current) {
        setError(null);
        setIsLoading(false);
      }
    } catch {
      if (mounted.current) {
        setError(PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN);
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchOffers(false);
  }, [fetchOffers]);

  const refetch = useCallback(() => fetchOffers(true), [fetchOffers]);

  return { offers, isLoading, error, refetch };
}

/** Limpia el store del módulo entre tests. */
export function resetDirectOffersForTests(): void {
  sharedOffers = [];
  sharedLoad = null;
  sharedLoaded = false;
  sharedListeners.clear();
}
