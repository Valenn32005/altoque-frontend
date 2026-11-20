import { useCallback, useEffect, useRef, useState } from 'react';
import { quotationService } from '../services/quotationService';
import type { ProfessionalQuotationCounts } from '../types/quotation';

let sharedCounts: ProfessionalQuotationCounts | null = null;
let sharedLoad: Promise<ProfessionalQuotationCounts> | null = null;

/** Conteos del resumen profesional, compartidos entre mounts del dashboard. */
export function useProfessionalQuotationCounts() {
  const [counts, setCounts] = useState<ProfessionalQuotationCounts | null>(sharedCounts);
  const [isLoading, setIsLoading] = useState(sharedCounts === null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (force: boolean) => {
    if (!force && sharedCounts !== null) {
      return;
    }
    if (!sharedLoad) {
      sharedLoad = quotationService.getMyQuotationCounts().finally(() => {
        sharedLoad = null;
      });
    }
    try {
      const data = await sharedLoad;
      sharedCounts = data;
      if (mounted.current) {
        setCounts(data);
        setError(null);
        setIsLoading(false);
      }
    } catch {
      if (mounted.current) {
        setError('No se pudieron cargar los conteos de cotizaciones.');
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const refetch = useCallback(() => load(true), [load]);

  return { counts, isLoading, error, refetch };
}

/** Limpia el caché del módulo entre tests. */
export function resetProfessionalQuotationCountsForTests(): void {
  sharedCounts = null;
  sharedLoad = null;
}
