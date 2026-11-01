/**
 * Presupuestos recibidos por el Cliente para una solicitud (US 19C, US 9).
 *
 * <p>Lista las cotizaciones con la distancia congelada al envío. El Cliente
 * solo accede a solicitudes propias: el backend responde 404 en caso
 * contrario.</p>
 *
 * <p>US 9: botón "Aceptar cotización" con confirmación final (modal con
 * resumen y aviso de rechazo del resto); al confirmar se recarga la lista,
 * se notifica con un banner de éxito y se habilita el acceso al chat
 * interno.</p>
 */
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { AcceptQuotationDialog } from '../components/solicitudes/AcceptQuotationDialog';
import { ClientQuotationCard } from '../components/solicitudes/ClientQuotationCard';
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
  const { status, quotations, error, reload } =
    useClientQuotations(requestId);
  const { solicitud } = useSolicitudDetail(requestId ?? 0);
  const { status: acceptStatus, accept, reset, error: acceptError } = useAcceptQuotation();

  /** Cotización con la confirmación final abierta. */
  const [pendingQuotation, setPendingQuotation] =
    useState<QuotationSummary | null>(null);
  /** Conversación habilitada por la última contratación confirmada. */
  const [hiredConversationId, setHiredConversationId] = useState<number | null>(
    null,
  );

  /** Mientras no cargó el detalle, se muestra el botón: el backend baja al 409 de todos modos */
  const requestStatus = solicitud?.status ?? null;
  const canHire = requestStatus === null || HIRABLE_STATUSES.has(requestStatus);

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
      ? quotations.filter((q) => q.id !== pendingQuotation.id).length
      : 0;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl">
        <Link
          to={MIS_SOLICITUDES_PATH}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mis solicitudes
        </Link>

        <header className="mt-3">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">
            Presupuestos recibidos
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            {requestId !== null
              ? `Compará las propuestas para tu solicitud #${requestId}.`
              : 'La solicitud indicada no es válida.'}
          </p>
        </header>

        {hiredConversationId !== null && (
          <div
            role="status"
            data-testid="hire-success-banner"
            className="mt-4 rounded-mark border border-green-200 bg-green-50 p-4"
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

        {status === 'loading' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
            Cargando presupuestos...
          </div>
        )}

        {status === 'error' && error !== null && (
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
        )}

        {status === 'success' && quotations.length === 0 && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-800">
              Todavía no recibiste presupuestos
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cuando un profesional cotice tu solicitud, vas a poder comparar
              las propuestas desde acá.
            </p>
          </div>
        )}

        {status === 'success' && quotations.length > 0 && (
          <ul
            aria-label="Presupuestos recibidos"
            className="mt-6 space-y-4"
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

        {status === 'idle' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-800">
              Solicitud no encontrada
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Revisá el enlace o volvé al listado de tus solicitudes.
            </p>
          </div>
        )}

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
