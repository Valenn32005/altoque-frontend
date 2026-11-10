/**
 * Cotizaciones recibidos por el Cliente para una solicitud (US 19C, US 9, US 08).
 *
 * <p>Alineado fielmente con las referencias visuales docs/ui-reference/:
 * - 8.0: Resumen de solicitud con badge de cotizaciones y listado de propuestas recibidas.
 * - 8.2: Vista de detalle ampliada en 2 columnas con antecedentes/reseñas y cotización.
 * - 8.3: Estado vacío con icono Hourglass cuando no hay cotizaciones.</p>
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, MessageSquareOff } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ActiveWorkDialog } from '../components/quotations/ActiveWorkDialog';
import { AcceptQuotationDialog } from '../components/solicitudes/AcceptQuotationDialog';
import { ClientQuotationCard } from '../components/solicitudes/ClientQuotationCard';
import { ClientQuotationsEmptyState } from '../components/solicitudes/ClientQuotationsEmptyState';
import { ClientQuotationSortFilter } from '../components/solicitudes/ClientQuotationSortFilter';
import { SolicitudSummaryHeader } from '../components/solicitudes/SolicitudSummaryHeader';
import { useAcceptQuotation } from '../hooks/useAcceptQuotation';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { useSolicitudDetail } from '../hooks/useSolicitudDetail';
import type { QuotationSummary } from '../types/quotation';
import { parseSolicitudRouteId } from '../utils/solicitudFormat';
import { CHAT_PATH } from '../constants/routes';
import { MIS_SOLICITUDES_PATH } from './MisSolicitudesPage';

/** La contratación solo se permite con la solicitud aún activa. */
const HIRABLE_STATUSES = new Set(['OPEN', 'IN_QUOTATION']);

export function ClientQuotationsPage() {
  const { id } = useParams<{ id: string }>();
  const requestId = parseSolicitudRouteId(id);

  const {
    status,
    quotations,
    rawQuotations,
    serviceRequest: headerFromQuotations,
    error,
    reload,
    sortBy,
    setSortBy,
    statusFilter,
    setStatusFilter,
  } = useClientQuotations(requestId);

  const { solicitud: detailSolicitud } = useSolicitudDetail(requestId ?? 0);
  const { status: acceptStatus, accept, reset, error: acceptError } = useAcceptQuotation();

  /** Cotización con la confirmación final abierta. */
  const [pendingQuotation, setPendingQuotation] =
    useState<QuotationSummary | null>(null);
  /** Conversación habilitada por la última contratación confirmada. */
  const [hiredConversationId, setHiredConversationId] = useState<number | null>(
    null,
  );

  const requestStatus =
    headerFromQuotations?.status ?? detailSolicitud?.status ?? null;
  const canHire = requestStatus === null || HIRABLE_STATUSES.has(requestStatus);

  const isActiveWorkError =
    status === 'error' &&
    (error?.code === 'NOT_FOUND' || error?.code === 'FORBIDDEN') &&
    (requestStatus === null ||
      requestStatus === 'HIRED' ||
      requestStatus === 'COMPLETED');
  const [isActiveFallbackOpen, setIsActiveFallbackOpen] = useState(false);

  useEffect(() => {
    setIsActiveFallbackOpen(isActiveWorkError);
  }, [isActiveWorkError]);

  // Solicitud consolidada para la cabecera
  const consolidatedSolicitud = useMemo(() => {
    if (headerFromQuotations) {
      return {
        id: headerFromQuotations.id,
        title: headerFromQuotations.title,
        description: headerFromQuotations.description,
        status: headerFromQuotations.status,
        serviceLocation: headerFromQuotations.serviceLocation,
        tradeName: headerFromQuotations.tradeName ?? detailSolicitud?.tradeName ?? null,
        availability:
          headerFromQuotations.availability ?? detailSolicitud?.availability ?? null,
      };
    }
    if (detailSolicitud) {
      return {
        id: detailSolicitud.id,
        title: detailSolicitud.title,
        description: detailSolicitud.description,
        status: detailSolicitud.status,
        serviceLocation: detailSolicitud.serviceLocation,
        tradeName: detailSolicitud.tradeName ?? null,
        availability: detailSolicitud.availability ?? null,
      };
    }
    if (requestId !== null) {
      return {
        id: requestId,
        title: `Solicitud #${requestId}`,
        description: '',
        status: 'OPEN',
        serviceLocation: '',
        tradeName: null,
        availability: null,
      };
    }
    return null;
  }, [headerFromQuotations, detailSolicitud, requestId]);

  const handleOpenConfirmation = useCallback(
    (quotation: QuotationSummary) => {
      setPendingQuotation(quotation);
    },
    [],
  );

  const handleCancelConfirmation = useCallback(() => {
    setPendingQuotation(null);
    reset();
  }, [reset]);

  const handleConfirm = useCallback(async () => {
    if (requestId === null || pendingQuotation === null) {
      return;
    }
    const result = await accept(requestId, pendingQuotation.id);
    if (result !== null) {
      setHiredConversationId(result.conversationId);
      setPendingQuotation(null);
      reset();
      reload();
    }
  }, [accept, pendingQuotation, requestId, reload, reset]);

  const remainingQuotations =
    pendingQuotation !== null
      ? rawQuotations.filter((q) => q.id !== pendingQuotation.id).length
      : 0;

  const hasAcceptedChat = rawQuotations.some(
    (quotation) =>
      quotation.status === 'ACCEPTED' && quotation.conversationId != null,
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Banner de éxito al contratar */}
        {hiredConversationId !== null && (
          <div
            role="status"
            data-testid="hire-success-banner"
            className="rounded-mark border border-green-200 bg-green-50 p-4"
          >
            <p className="text-sm font-semibold text-green-800">
              ¡Contratación confirmada! La cotización quedó aceptada y las demás pasaron a
              rechazadas.
            </p>
            <Link
              to={`${CHAT_PATH}?conversation=${hiredConversationId}`}
              data-testid="hire-chat-link"
              className="mt-2 inline-flex items-center gap-2 rounded-md bg-brand-green px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-green-dark"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Ir al chat
            </Link>
          </div>
        )}

        {/* Vista principal: Listado de cotizaciones y cabecera (8.0 / 8.3) */}
        <>
            <div>
              <Link
                to={MIS_SOLICITUDES_PATH}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Mis solicitudes
              </Link>
            </div>

            {consolidatedSolicitud !== null && (
              <SolicitudSummaryHeader
                solicitud={consolidatedSolicitud}
                quotationsCount={rawQuotations.length}
              />
            )}

            {status === 'loading' && (
              <div
                role="status"
                aria-label="Cargando cotizaciones"
                className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm"
              >
                Cargando cotizaciones...
              </div>
            )}

            {status === 'error' && error !== null && (
              isActiveWorkError ? (
                <div
                  role="status"
                  className="mt-6 rounded-mark border border-brand-green/30 bg-brand-green-tint p-4 text-sm font-medium text-brand-green-dark"
                >
                  <p className="font-semibold">Este servicio ya está activo</p>
                  <p className="mt-1">
                    La cotización fue aceptada y el trabajo está en curso.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsActiveFallbackOpen(true)}
                    className="mt-3 font-semibold text-brand-blue hover:underline"
                  >
                    Ver estado del trabajo
                  </button>
                </div>
              ) : (
                <div
                  role="alert"
                  className="mt-6 rounded-mark border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
                >
                  {error.message}
                  <button
                    type="button"
                    onClick={reload}
                    className="ml-3 font-semibold text-blue-700 hover:underline"
                  >
                    Reintentar
                  </button>
                </div>
              )
            )}

            {status === 'success' && rawQuotations.length === 0 && (
              <ClientQuotationsEmptyState />
            )}

            {status === 'success' && rawQuotations.length > 0 && !hasAcceptedChat && (
              <div
                data-testid="chat-unavailable-panel"
                className="rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
              >
                <MessageSquareOff
                  className="mx-auto h-10 w-10 text-brand-line"
                  aria-hidden="true"
                />
                <h2 className="mt-3 font-heading text-lg font-bold text-brand-ink">
                  El chat todavía no está disponible
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-brand-muted">
                  Se habilita cuando aceptes una cotización y quedás conectado con
                  ese profesional.
                </p>
                <a
                  href="#presupuestos"
                  className="mt-4 inline-flex items-center justify-center rounded-md border border-brand-line px-4 py-2 text-sm font-semibold text-brand-ink transition hover:bg-brand-ice"
                >
                  Ver cotizaciones
                </a>
              </div>
            )}

            {status === 'success' && rawQuotations.length > 0 && (
              <section aria-label="Cotizaciones recibidas" className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-heading text-lg font-bold text-slate-900">
                    Cotizaciones recibidas
                  </h2>
                </div>

                <ClientQuotationSortFilter
                  currentSort={sortBy}
                  currentStatus={statusFilter}
                  onSortChange={setSortBy}
                  onStatusChange={setStatusFilter}
                />

                {quotations.length === 0 ? (
                  <div className="rounded-card border border-brand-line bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                    No hay cotizaciones con el filtro seleccionado.
                  </div>
                ) : (
                  <ul
                    id="presupuestos"
                    aria-label="Cotizaciones recibidos"
                    className="space-y-4"
                  >
                    {quotations.map((quotation) => (
                      <li key={quotation.id}>
                        <ClientQuotationCard
                          quotation={quotation}
                          onAccept={
                            canHire && acceptStatus !== 'accepting'
                              ? handleOpenConfirmation
                              : undefined
                          }
                          isAccepting={acceptStatus === 'accepting'}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {status === 'idle' && (
              <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
                <h2 className="text-base font-semibold text-slate-800">
                  Solicitud no válida
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Revisá el enlace o volvé al listado de tus solicitudes.
                </p>
              </div>
            )}
        </>

        {/* Fallback para solicitudes cuyo trabajo ya avanzó */}
        {requestId !== null && isActiveWorkError && (
          <ActiveWorkDialog
            isOpen={isActiveFallbackOpen}
            serviceRequestId={requestId}
            onClose={() => setIsActiveFallbackOpen(false)}
          />
        )}

        {/* Modal de confirmación de contratación (US 9) */}
        {pendingQuotation !== null && (
          <AcceptQuotationDialog
            professionalName={pendingQuotation.professionalName}
            amount={pendingQuotation.amount}
            remainingQuotations={remainingQuotations}
            isSubmitting={acceptStatus === 'accepting'}
            apiError={
              acceptError !== null && acceptStatus === 'error'
                ? acceptError.message
                : null
            }
            onCancel={handleCancelConfirmation}
            onConfirm={() => void handleConfirm()}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
