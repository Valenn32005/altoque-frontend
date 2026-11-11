import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './useAuth';
import { professionalSolicitudService } from '../services/professionalSolicitudService';
import { quotationService } from '../services/quotationService';
import type {
  ProfessionalServiceRequestDetail,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import {
  PROFESSIONAL_SOLICITUD_ERROR_MESSAGES,
  ProfessionalSolicitudApiError,
} from '../types/professionalSolicitud';

export type ProfessionalSolicitudDetailStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'not-found'
  | 'active-work'
  | 'error'
  | 'unauthorized';

export const SOLICITUD_NOT_AVAILABLE_MESSAGE =
  'La solicitud ya no está disponible';

/**
 * Defensa para deep links: si el detalle ya no está disponible, verifica si
 * existe una cotización aceptada del profesional para un trabajo activo.
 */
async function hasAcceptedActiveWork(requestId: number): Promise<boolean> {
  try {
    const page = await quotationService.listMyQuotations({
      status: 'ACCEPTED',
      page: 0,
      size: 100,
    });
    return page.content.some(
      (quotation) =>
        quotation.serviceRequest.id === requestId &&
        (quotation.serviceRequest.status === 'HIRED' ||
          quotation.serviceRequest.status === 'IN_PROGRESS')
    );
  } catch {
    return false;
  }
}

export interface UseProfessionalSolicitudDetailResult {
  readonly status: ProfessionalSolicitudDetailStatus;
  readonly solicitud: ProfessionalServiceRequestDetail | null;
  readonly error: ProfessionalSolicitudUiError | null;
  /** Reintenta solo cuando el estado vigente es `error`. */
  readonly retry: () => void;
  /** Vuelve a pedir el detalle sin mostrar el skeleton (p. ej. tras cancelar una cotización). */
  readonly refresh: () => void;
}

function toUiError(error: unknown): ProfessionalSolicitudUiError {
  if (error instanceof ProfessionalSolicitudApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return { code: 'UNKNOWN', message: error.message };
  }

  return {
    code: 'UNKNOWN',
    message: PROFESSIONAL_SOLICITUD_ERROR_MESSAGES.UNKNOWN,
  };
}

export function useProfessionalSolicitudDetail(
  id: number | null
): UseProfessionalSolicitudDetailResult {
  const { logout } = useAuth();

  const [status, setStatus] = useState<ProfessionalSolicitudDetailStatus>(
    id === null ? 'idle' : 'loading'
  );
  const [solicitud, setSolicitud] =
    useState<ProfessionalServiceRequestDetail | null>(null);
  const [error, setError] = useState<ProfessionalSolicitudUiError | null>(null);

  const isMountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const statusRef = useRef<ProfessionalSolicitudDetailStatus>(
    id === null ? 'idle' : 'loading'
  );
  const hasHandledUnauthorizedRef = useRef(false);

  const applyStatus = useCallback(
    (nextStatus: ProfessionalSolicitudDetailStatus): void => {
      statusRef.current = nextStatus;
      setStatus(nextStatus);
    },
    []
  );

  const fetchDetail = useCallback(
    async (idToFetch: number, silent = false): Promise<void> => {
      if (hasHandledUnauthorizedRef.current) {
        return;
      }

      const requestId = ++requestIdRef.current;
      setError(null);
      if (!silent) {
        applyStatus('loading');
      }

      try {
        let detail = await professionalSolicitudService.getById(idToFetch);

        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        if (detail.myQuotation == null && detail.hasQuotation !== true) {
          try {
            const ownQuotation =
              await quotationService.getMyQuotationForRequest(idToFetch);
            if (!isMountedRef.current || requestIdRef.current !== requestId) {
              return;
            }
            if (ownQuotation !== null && ownQuotation.status === 'SENT') {
              detail = {
                ...detail,
                hasQuotation: true,
                myQuotation: ownQuotation,
              };
            }
          } catch {
            // Tolerado: el envío igual se bloquea con el 409 DUPLICATE.
          }
        }

        setSolicitud(detail);
        setError(null);
        applyStatus('success');
      } catch (caughtError: unknown) {
        if (!isMountedRef.current || requestIdRef.current !== requestId) {
          return;
        }

        const apiError =
          caughtError instanceof ProfessionalSolicitudApiError
            ? caughtError
            : null;

        if (apiError?.code === 'UNAUTHORIZED') {
          if (!hasHandledUnauthorizedRef.current) {
            hasHandledUnauthorizedRef.current = true;
            logout();
          }
          setSolicitud(null);
          setError(null);
          applyStatus('unauthorized');
          return;
        }

        if (apiError?.code === 'NOT_FOUND' || apiError?.code === 'FORBIDDEN') {
          const isActiveWork = await hasAcceptedActiveWork(idToFetch);
          if (!isMountedRef.current || requestIdRef.current !== requestId) {
            return;
          }

          if (isActiveWork) {
            setSolicitud(null);
            setError(null);
            applyStatus('active-work');
            return;
          }

          if (apiError.code === 'NOT_FOUND') {
            setSolicitud(null);
            setError({
              code: 'NOT_FOUND',
              message: SOLICITUD_NOT_AVAILABLE_MESSAGE,
              statusCode: apiError.statusCode ?? 404,
            });
            applyStatus('not-found');
            return;
          }
        }

        setSolicitud(null);
        setError(toUiError(caughtError));
        applyStatus('error');
      }
    },
    [applyStatus, logout]
  );

  useEffect(() => {
    isMountedRef.current = true;

    if (id === null) {
      requestIdRef.current += 1;
      setSolicitud(null);
      setError(null);
      applyStatus('idle');
    } else {
      void fetchDetail(id);
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [applyStatus, fetchDetail, id]);

  const retry = useCallback((): void => {
    if (id === null) {
      return;
    }
    if (hasHandledUnauthorizedRef.current) {
      return;
    }
    if (statusRef.current !== 'error') {
      return;
    }

    void fetchDetail(id);
  }, [fetchDetail, id]);

  const refresh = useCallback((): void => {
    if (id === null || hasHandledUnauthorizedRef.current) {
      return;
    }

    void fetchDetail(id, true);
  }, [fetchDetail, id]);

  return { status, solicitud, error, retry, refresh };
}
