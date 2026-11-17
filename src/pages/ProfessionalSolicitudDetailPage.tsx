/**
 * Detalle de una solicitud para el profesional (US-4A) con el flujo de envío
 * de cotización (US-4B).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useParams, Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { Alert } from '../components/ui/Alert';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ClientProfileModal } from '../components/profile/ClientProfileModal';
import { MockScenarioSelector } from '../components/solicitudes/MockScenarioSelector';
import { QuotationFormDialog } from '../components/solicitudes/QuotationFormDialog';
import { QuotationMockScenarioSelector } from '../components/solicitudes/QuotationMockScenarioSelector';
import { QuotationSentIndicator } from '../components/solicitudes/QuotationSentIndicator';
import { SolicitudDetailSkeleton } from '../components/solicitudes/SolicitudDetailSkeleton';
import { SolicitudPhotoGallery } from '../components/solicitudes/SolicitudPhotoGallery';
import { SolicitudStatusBadge } from '../components/solicitudes/SolicitudStatusBadge';
import { Button } from '../components/ui/Button';
import { CancelQuotationDialog } from '../components/quotations/CancelQuotationDialog';
import { ClientReputationBlock } from '../components/ratings/ClientReputationBlock';
import { quotationService } from '../services/quotationService';
import { PROFESSIONAL_QUOTATIONS_PATH, professionalDisputeDetailPath } from '../constants/routes';
import { ACTIVE_WORK_PATH } from '../utils/quotationWorkState';
import { useAuth } from '../hooks/useAuth';
import { useProfessionalSolicitudDetail } from '../hooks/useProfessionalSolicitudDetail';
import { useMyProfileVisitCost } from '../hooks/useMyProfileVisitCost';
import { SOLICITUD_NOT_AVAILABLE_MESSAGE } from '../hooks/useProfessionalSolicitudDetail';
import { useSubmitQuotation } from '../hooks/useSubmitQuotation';
import type {
  ProfessionalSolicitudErrorCode,
  ProfessionalSolicitudUiError,
} from '../types/professionalSolicitud';
import type {
  CreateQuotationRequest,
  ProfessionalQuotationPreview,
  QuotationErrorCode,
  QuotationResponse,
} from '../types/quotation';
import { toQuotationUiError } from '../types/quotation';
import {
  formatDistanceKm,
  formatSolicitudDate,
  getSolicitudAvailability,
  getTimeSlotLabel,
  getSolicitudDescription,
  getSolicitudLocation,
  getSolicitudTitle,
  getSolicitudTradeName,
  parseSolicitudRouteId,
} from '../utils/solicitudFormat';
import type { ProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';
import { getProfessionalSolicitudMockScenario } from '../utils/professionalSolicitudMockScenario';
import type { QuotationMockScenario } from '../utils/quotationMockScenario';
import { getQuotationMockScenario } from '../utils/quotationMockScenario';

const RETRYABLE_ERROR_CODES: readonly ProfessionalSolicitudErrorCode[] = [
  'VALIDATION_ERROR',
  'SERVER_ERROR',
  'NETWORK_ERROR',
];

const DAY_LABELS: Record<string, string> = {
  MONDAY: 'lunes', TUESDAY: 'martes', WEDNESDAY: 'miércoles', THURSDAY: 'jueves',
  FRIDAY: 'viernes', SATURDAY: 'sábado', SUNDAY: 'domingo',
};

function formatClientAvailability(solicitud: NonNullable<ReturnType<typeof useProfessionalSolicitudDetail>['solicitud']>): string {
  const days = solicitud.preferredDaysOfWeek?.map((day) => DAY_LABELS[day] ?? day) ?? [];
  const slots = solicitud.preferredTimeSlots?.map((slot) => getTimeSlotLabel(slot)).filter(Boolean) ?? [];
  const hours = solicitud.preferredHours?.length ? ` · ${solicitud.preferredHours.map((hour) => `${hour}:00`).join(', ')}` : '';
  if (days.length || slots.length || solicitud.preferredDate) {
    const dateOrDays = solicitud.preferredDate
      ? formatSolicitudDate(`${solicitud.preferredDate}T12:00:00`)
      : days.join(', ');
    return [dateOrDays, slots.join(' / ')].filter(Boolean).join(' · ') + hours;
  }
  return getSolicitudAvailability(solicitud.availability);
}

const RETRYABLE_QUOTATION_ERRORS: readonly QuotationErrorCode[] = [
  'SERVER_ERROR',
  'NETWORK_ERROR',
];

function isRetryableError(error: ProfessionalSolicitudUiError): boolean {
  return RETRYABLE_ERROR_CODES.includes(error.code);
}

function isRetryableQuotationError(code: QuotationErrorCode | null): boolean {
  return code !== null && RETRYABLE_QUOTATION_ERRORS.includes(code);
}

type SubmittedQuotation =
  | ProfessionalQuotationPreview
  | QuotationResponse;

function quotationConversationId(quotation: SubmittedQuotation | null): number | null {
  return quotation !== null && 'conversationId' in quotation
    ? quotation.conversationId ?? null
    : null;
}

export function ProfessionalSolicitudDetailPage() {
  const { id } = useParams<{ id: string }>();
  const solicitudId = parseSolicitudRouteId(id);
  const { status, solicitud, error, retry, refresh } =
    useProfessionalSolicitudDetail(solicitudId);
  const profileVisitCost = useMyProfileVisitCost(solicitud?.isUrgent === true);
  const { user, logout } = useAuth();

  const [scenario, setScenario] = useState<ProfessionalSolicitudMockScenario>(
    getProfessionalSolicitudMockScenario,
  );
  const [quotationScenario, setQuotationScenario] =
    useState<QuotationMockScenario>(getQuotationMockScenario);
  const isMockEnabled = import.meta.env.VITE_ENABLE_MOCK_API === 'true';

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isClientProfileOpen, setIsClientProfileOpen] = useState(false);
  const [submittedQuotation, setSubmittedQuotation] =
    useState<SubmittedQuotation | null>(null);
  const [alreadyQuoted, setAlreadyQuoted] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [requestClosed, setRequestClosed] = useState(false);
  const [quotationNotFound, setQuotationNotFound] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [dialogErrorCode, setDialogErrorCode] =
    useState<QuotationErrorCode | null>(null);
  const ignoreResultRef = useRef(false);
  const hasHandledUnauthorizedRef = useRef(false);

  const {
    status: submitStatus,
    error: submitError,
    quotation: createdQuotation,
    submit,
    reset: resetSubmit,
  } = useSubmitQuotation();

  // Cancela la cotización enviada: la solicitud vuelve a poder cotizarse.
  const confirmCancelQuotation = async (): Promise<void> => {
    if (submittedQuotation === null || isCancelling) return;
    setIsCancelling(true);
    setCancelError(null);
    try {
      await quotationService.cancelMyQuotation(submittedQuotation.id);
      setSubmittedQuotation(null);
      setAlreadyQuoted(false);
      setShowSuccessMessage(false);
      setIsCancelDialogOpen(false);
      // Refresca el detalle para que la solicitud deje de mostrar "En cotización"
      // cuando esta era la última cotización enviada.
      refresh();
    } catch (cause: unknown) {
      setCancelError(toQuotationUiError(cause).message);
    } finally {
      setIsCancelling(false);
    }
  };

  // Sincroniza el estado de cotización con cada carga del detalle.
  useEffect(() => {
    if (solicitud === null) {
      return;
    }

    setSubmittedQuotation(solicitud.myQuotation ?? null);
    setAlreadyQuoted(
      solicitud.hasQuotation === true || Boolean(solicitud.myQuotation),
    );
    setQuotationNotFound(false);
    setShowSuccessMessage(false);
    setIsDialogOpen(false);
    setDialogError(null);
    setDialogErrorCode(null);
    ignoreResultRef.current = false;
    resetSubmit();
  }, [resetSubmit, solicitud]);

  // Resultado exitoso del envío.
  useEffect(() => {
    if (submitStatus !== 'success' || createdQuotation === null) {
      return;
    }

    if (ignoreResultRef.current) {
      ignoreResultRef.current = false;
      resetSubmit();
      return;
    }

    setSubmittedQuotation(createdQuotation);
    setAlreadyQuoted(true);
    setDialogError(null);
    setDialogErrorCode(null);
    setIsDialogOpen(false);
    setShowSuccessMessage(true);
  }, [createdQuotation, resetSubmit, submitStatus]);

  // Errores del envío: cada código tiene una consecuencia distinta en la UI.
  useEffect(() => {
    if (submitStatus !== 'error' || submitError === null) {
      return;
    }

    if (ignoreResultRef.current) {
      ignoreResultRef.current = false;
      resetSubmit();
      return;
    }

    switch (submitError.code) {
      case 'DUPLICATE':
        setAlreadyQuoted(true);
        setDialogError(null);
        setDialogErrorCode(null);
        setIsDialogOpen(false);
        break;
      case 'NOT_QUOTABLE':
        setRequestClosed(true);
        setDialogError(null);
        setDialogErrorCode(null);
        setIsDialogOpen(false);
        break;
      case 'NOT_FOUND':
        setQuotationNotFound(true);
        setDialogError(null);
        setDialogErrorCode(null);
        setIsDialogOpen(false);
        break;
      case 'UNAUTHORIZED':
        setDialogError(null);
        setDialogErrorCode(null);
        setIsDialogOpen(false);
        if (!hasHandledUnauthorizedRef.current) {
          hasHandledUnauthorizedRef.current = true;
          logout();
        }
        break;
      default:
        setDialogError(submitError.message);
        setDialogErrorCode(submitError.code);
        break;
    }
  }, [logout, resetSubmit, submitError, submitStatus]);

  const handleScenarioChange = useCallback(
    (nextScenario: ProfessionalSolicitudMockScenario): void => {
      setScenario(nextScenario);
      retry();
    },
    [retry],
  );

  const handleQuotationScenarioChange = useCallback(
    (nextScenario: QuotationMockScenario): void => {
      setQuotationScenario(nextScenario);
    },
    [],
  );

  const openDialog = useCallback((): void => {
    setDialogError(null);
    setDialogErrorCode(null);
    resetSubmit();
    setIsDialogOpen(true);
  }, [resetSubmit]);

  const closeDialog = useCallback((): void => {
    if (submitStatus === 'submitting') {
      ignoreResultRef.current = true;
    }
    setDialogError(null);
    setDialogErrorCode(null);
    setIsDialogOpen(false);
  }, [submitStatus]);

  const handleSubmitQuotation = useCallback(
    (payload: CreateQuotationRequest): void => {
      if (solicitud === null) {
        return;
      }

      setDialogError(null);
      setDialogErrorCode(null);
      void submit(solicitud.id, payload);
    },
    [solicitud, submit],
  );

  if (status === 'unauthorized') {
    return null;
  }

  // Un trabajo ya activo se gestiona en el Dashboard: se va directo, sin pantalla intermedia.
  if (status === 'active-work') {
    return <Navigate to={ACTIVE_WORK_PATH} replace />;
  }

  const isProfessional = user?.role === 'PROFESSIONAL';
  const isQuotableStatus =
    solicitud?.status === 'OPEN' || solicitud?.status === 'IN_QUOTATION';
  const canQuote =
    isProfessional &&
    solicitud !== null &&
    isQuotableStatus &&
    !alreadyQuoted &&
    !requestClosed &&
    !quotationNotFound;

  return (
    <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_QUOTATIONS_PATH}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {isMockEnabled && (
          <div className="flex flex-wrap items-center justify-end gap-3">
            <MockScenarioSelector
              value={scenario}
              onChange={handleScenarioChange}
              className="flex flex-wrap items-center justify-end gap-2"
            />
            <QuotationMockScenarioSelector
              value={quotationScenario}
              onChange={handleQuotationScenarioChange}
              className="flex flex-wrap items-center justify-end gap-2"
            />
          </div>
        )}
      </div>

      {status === 'idle' && (
        <section className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            Solicitud no encontrada
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            El enlace no corresponde a una solicitud válida.
          </p>
        </section>
      )}

      {status === 'not-found' && (
        <section className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            {SOLICITUD_NOT_AVAILABLE_MESSAGE}
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Es posible que la solicitud haya sido cancelada o que ya no esté
            disponible para profesionales.
          </p>
        </section>
      )}

      {status === 'loading' && <SolicitudDetailSkeleton />}

      {status === 'error' && error !== null && (
        <section className="rounded-card border border-brand-red/30 bg-brand-red-tint p-6 text-center">
          <div role="alert">
            <h1 className="font-heading text-2xl font-bold text-brand-red">
              No pudimos cargar la solicitud
            </h1>
            <p className="mt-2 text-sm text-brand-red">{error.message}</p>
          </div>
          {isRetryableError(error) && (
            <div className="mt-4">
              <Button variant="danger" onClick={retry}>
                Reintentar
              </Button>
            </div>
          )}
        </section>
      )}

      {status === 'success' && solicitud !== null && (
        <article className="space-y-6">
          {(solicitud.status === 'IN_DISPUTE' || solicitud.disputeId != null) && (
            <div
              data-testid="professional-dispute-banner"
              className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm"
            >
              <p className="font-bold text-brand-red">Este trabajo tiene una disputa activa</p>
              <p className="mt-1 text-xs text-brand-muted">
                El cliente inició un reclamo y el pago quedó retenido. Presentá tu descargo y
                evidencias dentro de las 72 horas.
              </p>
              {solicitud.disputeId != null && (
                <Link
                  to={professionalDisputeDetailPath(solicitud.disputeId)}
                  className="mt-3 inline-flex items-center justify-center rounded-card bg-brand-blue px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-blue-dark"
                >
                  Responder disputa
                </Link>
              )}
            </div>
          )}

          {quotationNotFound && (
            <Alert variant="error" title="La solicitud ya no está disponible">
              <p>{dialogError ?? 'No pudimos encontrar la solicitud para cotizar.'}</p>
            </Alert>
          )}

          {requestClosed && (
            <Alert variant="warning" title="Solicitud cerrada">
              Esta solicitud ya no acepta cotizaciones.
            </Alert>
          )}

          {showSuccessMessage && (
            <Alert variant="success" title="Cotización enviado correctamente">
              El cliente ya puede ver tu propuesta.
            </Alert>
          )}

          <header className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              {solicitud.isUrgent && (
                <span
                  data-testid="solicitud-urgent-badge"
                  className="inline-flex items-center rounded-full border border-brand-red/30 bg-brand-red-tint px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-red"
                >
                  Urgente
                </span>
              )}
              <h1 className="font-heading text-2xl font-bold text-brand-ink">
                {getSolicitudTitle(solicitud.title)}
              </h1>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium text-brand-muted">Oficio</dt>
                <dd className="text-brand-ink">
                  {getSolicitudTradeName(solicitud.tradeName)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Distancia
                </dt>
                <dd className="text-brand-ink">
                  {formatDistanceKm(solicitud.distanceKm)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Fecha de publicación
                </dt>
                <dd className="text-brand-ink">
                  {formatSolicitudDate(solicitud.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">Estado</dt>
                <dd className="text-brand-ink">
                  <SolicitudStatusBadge status={solicitud.status} />
                </dd>
              </div>
              {Boolean(solicitud.clientId) && (
                <div>
                  <dt className="text-xs font-medium text-brand-muted">Solicitante</dt>
                  <dd className="mt-0.5">
                    <button
                      type="button"
                      onClick={() => setIsClientProfileOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-blue hover:text-brand-blue-dark hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 rounded"
                    >
                      <User size={14} aria-hidden="true" />
                      Ver perfil del solicitante
                    </button>
                  </dd>
                </div>
              )}
            </dl>

            {alreadyQuoted ? (
              <div className="mt-5">
                <QuotationSentIndicator
                  quotation={submittedQuotation}
                  status={submittedQuotation?.status ?? null}
                  conversationId={quotationConversationId(submittedQuotation)}
                />
                {submittedQuotation?.status === 'SENT' && (
                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCancelError(null);
                        setIsCancelDialogOpen(true);
                      }}
                    >
                      Cancelar cotización
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              canQuote && (
                <div className="mt-5">
                  <Button variant="brand" size="lg" onClick={openDialog}>
                    Enviar cotización
                  </Button>
                </div>
              )
            )}
          </header>

          {Boolean(solicitud.clientId) && (
            <ClientReputationBlock clientId={solicitud.clientId ?? null} />
          )}

          <section
            aria-labelledby="solicitud-descripcion"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <h2
              id="solicitud-descripcion"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              Descripción del problema
            </h2>
            <p className="mt-2 text-sm text-brand-muted">
              {getSolicitudDescription(solicitud.description)}
            </p>
          </section>

          <section
            aria-labelledby="solicitud-horarios-zona"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <h2
              id="solicitud-horarios-zona"
              className="font-heading text-lg font-bold text-brand-ink"
            >
              Horarios y zona
            </h2>
            <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-brand-muted">Zona</dt>
                <dd className="text-brand-ink">
                  {getSolicitudLocation(solicitud.serviceLocation)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-brand-muted">
                  Disponibilidad
                </dt>
                <dd className="text-brand-ink">
                  {formatClientAvailability(solicitud)}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-label="Fotos de la solicitud"
            className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
          >
            <SolicitudPhotoGallery
              photos={solicitud.photos}
              solicitudTitle={solicitud.title}
            />
          </section>
        </article>
      )}

      {isCancelDialogOpen && (
        <CancelQuotationDialog
          requestTitle={getSolicitudTitle(solicitud?.title ?? '')}
          isSubmitting={isCancelling}
          apiError={cancelError}
          onClose={() => {
            if (!isCancelling) setIsCancelDialogOpen(false);
          }}
          onConfirm={() => void confirmCancelQuotation()}
        />
      )}

      {isDialogOpen && solicitud !== null && (
        <QuotationFormDialog
          requestTitle={getSolicitudTitle(solicitud.title)}
          isUrgent={solicitud.isUrgent === true}
          defaultVisitCost={profileVisitCost}
          isSubmitting={submitStatus === 'submitting'}
          apiError={dialogError}
          isRetryable={isRetryableQuotationError(dialogErrorCode)}
          onCancel={closeDialog}
          onSubmit={handleSubmitQuotation}
        />
      )}

      <ClientProfileModal
        isOpen={isClientProfileOpen}
        clientId={solicitud?.clientId ?? null}
        onClose={() => setIsClientProfileOpen(false)}
      />
    </DashboardLayout>
  );
}
