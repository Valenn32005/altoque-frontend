/**
 * Índice de solicitudes que ya cuentan con una cotización propia en estado
 * SENT (anti-duplicado de envío en el panel del profesional, US-4A).
 * La consulta inicial tolera fallos: si falla, el bloqueo de reenvíos queda
 * en manos del `409 DUPLICATE` de `submit` seguido de `markSent`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { quotationService } from '../services/quotationService';

export function useMyQuotationRequestIds(): {
  /** Ids de solicitudes con cotización SENT del profesional autenticado. */
  readonly sentRequestIds: ReadonlySet<number>;
  /** Marca localmente una solicitud como cotizada (tras envío o 409). */
  readonly markSent: (requestId: number) => void;
  /** Quita la marca local de una solicitud (tras cancelar la cotización). */
  readonly unmarkSent: (requestId: number) => void;
} {
  const [sentRequestIds, setSentRequestIds] = useState<ReadonlySet<number>>(
    () => new Set()
  );
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;

    quotationService
      .listMyQuotations({ status: 'SENT', page: 0, size: 100 })
      .then((page) => {
        if (!isMountedRef.current) {
          return;
        }
        setSentRequestIds((current) => {
          const merged = new Set(current);
          page.content.forEach((quotation) => {
            merged.add(quotation.serviceRequest.id);
          });
          return merged;
        });
      })
      .catch(() => {
        // Fallo silencioso: la UI igual bloquea reenvíos con el 409.
      });

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const markSent = useCallback((requestId: number): void => {
    setSentRequestIds((current) => {
      if (current.has(requestId)) {
        return current;
      }
      const next = new Set(current);
      next.add(requestId);
      return next;
    });
  }, []);

  const unmarkSent = useCallback((requestId: number): void => {
    setSentRequestIds((current) => {
      if (!current.has(requestId)) {
        return current;
      }
      const next = new Set(current);
      next.delete(requestId);
      return next;
    });
  }, []);

  return { sentRequestIds, markSent, unmarkSent };
}
