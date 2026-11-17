import { useCallback, useEffect, useRef, useState } from 'react';
import { solicitudService } from '../services/solicitudService';
import { quotationService } from '../services/quotationService';
import {
  ServiceRequestApiError,
  type ServiceRequest,
  type ServiceRequestUiError,
} from '../types/solicitud';
import type { QuotationSummary } from '../types/quotation';

export type ClientSolicitudDetailStatus = 'loading' | 'success' | 'error';
export type SubmitClaimStatus = 'idle' | 'submitting' | 'success' | 'error';

export interface UseClientSolicitudDetailResult {
  readonly status: ClientSolicitudDetailStatus;
  readonly solicitud: ServiceRequest | null;
  readonly acceptedQuotation: QuotationSummary | null;
  /** Cantidad de cotizaciones vigentes (SENT) para el asistente contextual (US-39). */
  readonly activeQuotationsCount: number;
  /** US-39: true si falló la carga de cotizaciones (distinto de "no hay"). */
  readonly quotationsLoadFailed: boolean;
  readonly error: ServiceRequestUiError | null;
  readonly claimStatus: SubmitClaimStatus;
  readonly claimError: ServiceRequestUiError | null;
  readonly claimSuccessMessage: string | null;
  refetch: () => Promise<void>;
  submitClaim: (reason?: string) => Promise<boolean>;
}

function toUiError(error: unknown, fallbackMessage: string): ServiceRequestUiError {
  if (error instanceof ServiceRequestApiError) {
    return {
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    };
  }
  if (error instanceof Error && error.message) {
    return {
      code: 'UNKNOWN',
      message: error.message,
    };
  }
  return {
    code: 'UNKNOWN',
    message: fallbackMessage,
  };
}

export function useClientSolicitudDetail(requestId: number): UseClientSolicitudDetailResult {
  const [status, setStatus] = useState<ClientSolicitudDetailStatus>('loading');
  const [solicitud, setSolicitud] = useState<ServiceRequest | null>(null);
  const [acceptedQuotation, setAcceptedQuotation] = useState<QuotationSummary | null>(null);
  const [activeQuotationsCount, setActiveQuotationsCount] = useState<number>(0);
  const [quotationsLoadFailed, setQuotationsLoadFailed] = useState<boolean>(false);
  const [error, setError] = useState<ServiceRequestUiError | null>(null);

  const [claimStatus, setClaimStatus] = useState<SubmitClaimStatus>('idle');
  const [claimError, setClaimError] = useState<ServiceRequestUiError | null>(null);
  const [claimSuccessMessage, setClaimSuccessMessage] = useState<string | null>(null);

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const loadData = useCallback(async () => {
    if (!Number.isFinite(requestId) || requestId <= 0) {
      setStatus('error');
      setError({
        code: 'VALIDATION_ERROR',
        message: 'Identificador de solicitud inválido.',
      });
      return;
    }

    setStatus('loading');
    setError(null);
    setActiveQuotationsCount(0);
    setQuotationsLoadFailed(false);

    try {
      const requestData = await solicitudService.getMy(requestId);
      if (!isMounted.current) return;
      setSolicitud(requestData);

      // Si la solicitud está contratada o finalizada, buscar la cotización aceptada
      try {
        const quotes = await quotationService.listForRequest(requestId);
        if (isMounted.current) {
          setQuotationsLoadFailed(false);
          setActiveQuotationsCount(quotes.filter((q) => q.status === 'SENT').length);
          if (
            requestData.status === 'HIRED' ||
            requestData.status === 'COMPLETED' ||
            requestData.status === 'CLOSED'
          ) {
            const accepted = quotes.find((q) => q.status === 'ACCEPTED') ?? null;
            setAcceptedQuotation(accepted);
          } else {
            setAcceptedQuotation(null);
          }
        }
      } catch {
        if (isMounted.current) {
          setAcceptedQuotation(null);
          setActiveQuotationsCount(0);
          // Distinguir "no hay cotizaciones" de "no se pudieron cargar" permite
          // ofrecer un reintento en lugar de ocultar el asistente sin explicación.
          setQuotationsLoadFailed(true);
        }
      }

      setStatus('success');
    } catch (err: unknown) {
      if (!isMounted.current) return;
      setError(toUiError(err, 'Ocurrió un error al cargar la solicitud.'));
      setStatus('error');
    }
  }, [requestId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitClaim = useCallback(
    async (reason?: string): Promise<boolean> => {
      if (!solicitud) {
        return false;
      }
      setClaimStatus('submitting');
      setClaimError(null);

      try {
        const response = await solicitudService.initiateClaim(solicitud.id, reason);
        if (!isMounted.current) return false;

        // Actualización optimista del estado de reclamo
        setSolicitud((prev) =>
          prev
            ? {
                ...prev,
                claimInitiated: true,
                claimInitiatedAt: new Date().toISOString(),
                claimReason: reason?.trim() || null,
              }
            : null,
        );

        setClaimStatus('success');
        setClaimSuccessMessage(
          response.message ||
            'Tu reclamo fue enviado. La solicitud está En disputa. Podés consultar tu reclamo desde el detalle.',
        );
        return true;
      } catch (err: unknown) {
        if (!isMounted.current) return false;
        setClaimStatus('error');
        setClaimError(toUiError(err, 'No se pudo iniciar el reclamo. Intentalo nuevamente.'));
        return false;
      }
    },
    [solicitud],
  );

  return {
    status,
    solicitud,
    acceptedQuotation,
    activeQuotationsCount,
    quotationsLoadFailed,
    error,
    claimStatus,
    claimError,
    claimSuccessMessage,
    refetch: loadData,
    submitClaim,
  };
}
