/**
 * Cotizaciones recibidos por el Cliente para una solicitud (US 19C, US 9, US 08).
 * US 13: "Contratar" navega a la página de pago (`ClientCheckoutPage`); al volver con el
 * pago aprobado se muestra el banner con el comprobante, el chat y el detalle del pago.
 *
 * <p>Alineado fielmente con las referencias visuales docs/ui-reference/:
 * - 8.0: Resumen de solicitud con badge de cotizaciones y listado de propuestas recibidas.
 * - 8.2: Vista de detalle ampliada en 2 columnas con antecedentes/reseñas y cotización.
 * - 8.3: Estado vacío con icono Hourglass cuando no hay cotizaciones.</p>
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, MessageSquareOff } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { ClientQuotationCard } from '../components/solicitudes/ClientQuotationCard';
import { ClientQuotationsEmptyState } from '../components/solicitudes/ClientQuotationsEmptyState';
import { ClientQuotationSortFilter } from '../components/solicitudes/ClientQuotationSortFilter';
import { SolicitudSummaryHeader } from '../components/solicitudes/SolicitudSummaryHeader';
import { AssistantChatTrigger } from '../components/assistant/AssistantChatTrigger';
import { AssistantChatWidget } from '../components/assistant/AssistantChatWidget';
import { useClientQuotations } from '../hooks/useClientQuotations';
import { useSolicitudDetail } from '../hooks/useSolicitudDetail';
import { isAcceptAndPayResponse, type AcceptAndPayResponse } from '../types/payment';
import type { QuotationSummary } from '../types/quotation';
import { parseSolicitudRouteId } from '../utils/solicitudFormat';
import { CHAT_PATH, clientCheckoutPath, clientPaymentDetailPath, clientQuotationDetailPath } from '../constants/routes';
import { MIS_SOLICITUDES_PATH } from './MisSolicitudesPage';
import { PageContainer } from '../components/ui/PageContainer';

/** La contratación solo se permite con la solicitud aún activa. */
const HIRABLE_STATUSES = new Set(['OPEN', 'IN_QUOTATION']);

export function ClientQuotationsPage() {
  const { id } = useParams<{ id: string }>();
  const requestId = parseSolicitudRouteId(id);

  const {
    status,
    quotations,
    rawQuotations,
    activeQuotationsCount,
    serviceRequest: headerFromQuotations,
    error,
    reload,
    sortBy,
    setSortBy,
    statusFilter,
    setStatusFilter,
  } = useClientQuotations(requestId);

  const { solicitud: detailSolicitud } = useSolicitudDetail(requestId ?? 0);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  /**
   * US-39: el asistente enlaza con `?cotizacion=<id>`. El listado es la vista de detalle,
   * así que se resalta y se desplaza hasta la cotización señalada en lugar de ignorarla.
   */
  const highlightedQuotationId = useMemo(() => {
    const raw = searchParams.get('cotizacion');
    if (raw === null) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }, [searchParams]);
  const highlightedItemRef = useRef<HTMLLIElement | null>(null);

  // US-39: si el asistente enlaza una cotización, se muestra sin filtros para
  // que el ítem resaltado siempre esté presente en el listado.
  useEffect(() => {
    if (highlightedQuotationId !== null) {
      setStatusFilter('ALL');
    }
  }, [highlightedQuotationId, setStatusFilter]);

  /**
   * Pago aprobado por la página de pago, recibido en el estado de navegación (nunca en la
   * URL): habilita el banner con comprobante y chat. Se valida su forma antes de usarlo.
   */
  const [hiredPayment] = useState<AcceptAndPayResponse | null>(() => {
    const state = location.state as { hiredPayment?: unknown } | null;
    return isAcceptAndPayResponse(state?.hiredPayment) ? state.hiredPayment : null;
  });
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  const requestStatus =
    headerFromQuotations?.status ?? detailSolicitud?.status ?? null;
  const canHire = requestStatus === null || HIRABLE_STATUSES.has(requestStatus);

  /**
   * US-39: el asistente solo opera sobre cotizaciones vigentes (SENT) y solicitudes
   * abiertas. Así no aparece en trabajos ya contratados/cerrados ni cuando todas
   * las cotizaciones fueron rechazadas o canceladas.
   */
  const canUseAssistant = canHire && activeQuotationsCount > 0;

  const isActiveWorkError =
    status === 'error' &&
    (error?.code === 'NOT_FOUND' || error?.code === 'FORBIDDEN') &&
    (requestStatus === null ||
      requestStatus === 'HIRED' ||
      requestStatus === 'COMPLETED');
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

  /** "Contratar" lleva a la página de pago de la cotización elegida. */
  const handleHire = useCallback(
    (quotation: QuotationSummary) => {
      if (requestId === null) {
        return;
      }
      navigate(clientCheckoutPath(requestId, quotation.id));
    },
    [navigate, requestId],
  );

  const hasAcceptedChat = rawQuotations.some(
    (quotation) =>
      quotation.status === 'ACCEPTED' && quotation.conversationId != null,
  );

  // Desplaza la vista hasta la cotización señalada por el asistente (US-39).
  useEffect(() => {
    if (highlightedQuotationId === null) {
      return;
    }
    highlightedItemRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'center',
    });
  }, [highlightedQuotationId, quotations.length]);

  // Un trabajo ya activo se ve en el detalle de la solicitud: se va directo, sin pantalla intermedia.
  if (requestId !== null && isActiveWorkError) {
    return <Navigate to={`/solicitudes/${requestId}`} replace />;
  }

  return (
    <DashboardLayout>
      <PageContainer className="space-y-6">
        {/* Volver: a todo el ancho, en el costado izquierdo y por encima del cartel de contratación */}
        <div>
          <Link
            to={MIS_SOLICITUDES_PATH}
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-green-dark hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Mis solicitudes
          </Link>
        </div>

        {/* El resto de la pantalla va en el ancho de lectura, centrado. */}
        <PageContainer variant="reading" className="space-y-6">
        {/* Banner de éxito al contratar y pagar */}
        {hiredPayment !== null && (
          <div
            role="status"
            data-testid="hire-success-banner"
            className="rounded-mark border border-brand-green/30 bg-brand-green-tint p-4"
          >
            <p className="text-sm font-semibold text-brand-green-dark">
              ¡Contratación confirmada! El pago se realizó, la cotización quedó aceptada y las
              demás pasaron a rechazadas.
            </p>
            <p className="mt-1 text-sm text-brand-green-dark">
              Comprobante{' '}
              <span data-testid="hire-receipt-number" className="font-semibold">
                {hiredPayment.receiptNumber}
              </span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to={`${CHAT_PATH}?conversation=${hiredPayment.conversationId}`}
                data-testid="hire-chat-link"
                className="inline-flex items-center gap-2 rounded-md bg-brand-green px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-green-dark"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Ir al chat
              </Link>
              <Link
                to={clientPaymentDetailPath(hiredPayment.paymentId)}
                data-testid="hire-receipt-link"
                className="inline-flex items-center gap-2 rounded-md border border-brand-green px-3 py-1.5 text-sm font-semibold text-brand-green-dark hover:bg-brand-green-tint"
              >
                Ver comprobante
              </Link>
            </div>
          </div>
        )}

        {/* Vista principal: Listado de cotizaciones y cabecera (8.0 / 8.3) */}
        <>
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

            {status === 'error' && error !== null && !isActiveWorkError && (
              <div
                role="alert"
                className="mt-6 rounded-mark border border-brand-red/30 bg-brand-red-tint p-4 text-sm font-medium text-brand-red"
              >
                {error.message}
                <button
                  type="button"
                  onClick={reload}
                  className="ml-3 font-semibold text-brand-green-dark hover:underline"
                >
                  Reintentar
                </button>
              </div>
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
                  <h2 className="font-heading text-lg font-bold text-brand-ink">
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
                  <div className="rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
                    No hay cotizaciones con el filtro seleccionado.
                  </div>
                ) : (
                  <ul
                    id="presupuestos"
                    aria-label="Cotizaciones recibidos"
                    className="space-y-4"
                  >
                    {quotations.map((quotation) => {
                      const isHighlighted = quotation.id === highlightedQuotationId;
                      return (
                        <li
                          key={quotation.id}
                          data-testid={`quotation-item-${quotation.id}`}
                          data-highlighted={isHighlighted ? 'true' : undefined}
                          ref={isHighlighted ? highlightedItemRef : undefined}
                          className={
                            isHighlighted
                              ? 'scroll-mt-24 rounded-card ring-2 ring-brand-green'
                              : undefined
                          }
                        >
                          <ClientQuotationCard
                            quotation={quotation}
                            onAccept={canHire ? handleHire : undefined}
                          />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {status === 'idle' && (
              <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
                <h2 className="text-base font-semibold text-brand-ink">
                  Solicitud no válida
                </h2>
                <p className="mt-1 text-sm text-brand-muted">
                  Revisá el enlace o volvé al listado de tus solicitudes.
                </p>
              </div>
            )}
        </>

        {/* Asistente de cotizaciones (US-39) */}
        {requestId !== null && (
          <>
            <AssistantChatTrigger
              activeQuotationsCount={activeQuotationsCount}
              isRequestOpen={canHire}
              isOpen={isAssistantOpen}
              onToggle={() => setIsAssistantOpen((prev) => !prev)}
            />
            {canUseAssistant && (
              <AssistantChatWidget
                requestId={requestId}
                isOpen={isAssistantOpen}
                onClose={() => setIsAssistantOpen(false)}
                onSelectQuotation={(quotationId) =>
                  navigate(clientQuotationDetailPath(requestId, quotationId))
                }
                onAcceptQuotation={
                  canHire
                    ? (quotationId) =>
                        navigate(clientCheckoutPath(requestId, quotationId))
                    : undefined
                }
              />
            )}
          </>
        )}

        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
