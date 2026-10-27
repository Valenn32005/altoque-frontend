import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { useCurrentLocation } from './useCurrentLocation';
import { professionalService } from '../services/professionalService';

/** US 19B: ventana mínima entre envíos de ubicación del profesional. */
export const PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS = 5 * 60 * 1000;

export const PROFESSIONAL_LOCATION_LAST_SYNC_KEY =
  'altoque.professionalLocation.lastSyncAt';

export type ProfessionalLocationSyncStatus =
  | 'idle'
  | 'syncing'
  | 'success'
  | 'error'
  | 'skipped';

export interface UseProfessionalLocationSyncResult {
  readonly status: ProfessionalLocationSyncStatus;
  readonly lastSyncedAt: number | null;
  /** Fuerza un envío inmediato ignorando el throttle. */
  readonly sync: (force?: boolean) => Promise<boolean>;
}

export interface UseProfessionalLocationSyncOptions {
  /**
   * Guarda de tracking de esta instancia: en {@code false} no se hace el
   * envío puntual del mount ni se arma el intervalo (tracking pausado).
   * Por defecto el mount intenta un sync (comportamiento del layout).
   */
  readonly enabled?: boolean;
  /**
   * Activa el refresco pasivo periódico: además del envío del mount, esta
   * instancia reintenta un sync cada {@link PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS}.
   * El throttle de 5 minutos ya limita los envíos efectivos. El default es
   * {@code false} para no cambiar el comportamiento del layout del dashboard.
   */
  readonly intervalEnabled?: boolean;
}

function readLastSyncedAt(): number | null {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return null;
  }
  const raw = window.sessionStorage.getItem(PROFESSIONAL_LOCATION_LAST_SYNC_KEY);
  if (!raw) {
    return null;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function writeLastSyncedAt(value: number): void {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return;
  }
  window.sessionStorage.setItem(PROFESSIONAL_LOCATION_LAST_SYNC_KEY, String(value));
}

/**
 * US 19B: tracking pasivo de la ubicación del profesional.
 *
 * <p>Cuando la sesión activa tiene rol PROFESSIONAL, solicita una lectura
 * puntual de geolocalización y la reporta al backend. Para evitar sobrecarga
 * no se envía más de una vez cada 5 minutos; los errores de permisos o red se
 * ignoran silenciosamente porque el tracking es best-effort.</p>
 */
export function useProfessionalLocationSync(
  options?: UseProfessionalLocationSyncOptions,
): UseProfessionalLocationSyncResult {
  const { enabled = true, intervalEnabled = false } = options ?? {};
  const { user } = useAuth();
  const { requestLocation } = useCurrentLocation();

  const [status, setStatus] = useState<ProfessionalLocationSyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(() => readLastSyncedAt());

  const isMountedRef = useRef(true);
  const isSyncingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const sync = useCallback(
    async (force = false): Promise<boolean> => {
      if (user?.role !== 'PROFESSIONAL' || isSyncingRef.current) {
        return false;
      }

      const previousSync = readLastSyncedAt();
      if (
        !force &&
        previousSync !== null &&
        Date.now() - previousSync < PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS
      ) {
        if (isMountedRef.current) {
          setStatus('skipped');
          setLastSyncedAt(previousSync);
        }
        return false;
      }

      isSyncingRef.current = true;
      if (isMountedRef.current) {
        setStatus('syncing');
      }

      try {
        const coordinates = await requestLocation();
        if (!coordinates) {
          if (isMountedRef.current) {
            setStatus('error');
          }
          return false;
        }

        await professionalService.updateMyLocation({
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        });

        const syncedAt = Date.now();
        writeLastSyncedAt(syncedAt);

        if (isMountedRef.current) {
          setLastSyncedAt(syncedAt);
          setStatus('success');
        }
        return true;
      } catch {
        if (isMountedRef.current) {
          setStatus('error');
        }
        return false;
      } finally {
        isSyncingRef.current = false;
      }
    },
    [requestLocation, user?.role],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }
    void sync();
  }, [enabled, sync]);

  useEffect(() => {
    if (!intervalEnabled || !enabled) {
      return;
    }
    const id = window.setInterval(() => {
      void sync();
    }, PROFESSIONAL_LOCATION_SYNC_INTERVAL_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [enabled, intervalEnabled, sync]);

  return { status, lastSyncedAt, sync };
}
