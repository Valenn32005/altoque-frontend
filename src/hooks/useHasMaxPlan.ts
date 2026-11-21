import { useEffect, useState } from 'react';
import { subscriptionService } from '../services/subscriptionService';

const CACHE_TTL_MS = 60_000;

interface CacheEntry {
  readonly key: string;
  readonly value: boolean;
  readonly at: number;
}

/** Evita volver a consultar el plan en cada cambio de página (la barra se monta por vista). */
let cache: CacheEntry | null = null;

/**
 * Indica si el profesional tiene el plan Max vigente (habilita el acceso a Métricas
 * en la barra lateral). Mientras carga o ante un error devuelve `false`.
 */
export function useHasMaxPlan(enabled: boolean, userKey: string | number | undefined): boolean {
  const key = String(userKey ?? '');
  const cached = cache !== null && cache.key === key && Date.now() - cache.at < CACHE_TTL_MS ? cache : null;
  const [hasMax, setHasMax] = useState<boolean>(cached?.value ?? false);

  useEffect(() => {
    if (!enabled || key === '') {
      setHasMax(false);
      return;
    }
    if (cached !== null) {
      setHasMax(cached.value);
      return;
    }
    let active = true;
    subscriptionService
      .getMySubscription()
      .then((subscription) => {
        const value = subscription.planCode === 'MAX';
        cache = { key, value, at: Date.now() };
        if (active) setHasMax(value);
      })
      .catch(() => {
        if (active) setHasMax(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key]);

  return hasMax;
}

/** Descarta el plan cacheado (por ejemplo, tras contratar o cambiar de plan). */
export function resetHasMaxPlanCache(): void {
  cache = null;
}
