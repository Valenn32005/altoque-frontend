/**
 * Pantalla mínima "Mis solicitudes" del cliente (US 17/18): listado con
 * estado, edición (bloqueada fuera de estados activos) y baja con motivo
 * predefinido.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { SolicitudStatusBadge } from '../components/solicitudes/SolicitudStatusBadge';
import { UrgentBadge } from '../components/solicitudes/UrgentBadge';
import { IMMEDIATE_AVAILABILITY_LABEL } from '../types/solicitud';
import { CancelSolicitudDialog } from '../components/solicitudes/CancelSolicitudDialog';
import { useMisSolicitudes } from '../hooks/useMisSolicitudes';
import { useCancelSolicitud } from '../hooks/useCancelSolicitud';
import {
  CLIENT_WORK_HISTORY_PATH,
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  clientQuotationListPath,
} from '../constants/routes';
import {
  isEditableStatus,
  isCancelableStatus,
  nonCancelableReason,
  nonEditableReason,
} from '../utils/solicitudStatus';
import { CANCEL_REASON_OPTIONS, type ServiceRequest, type ServiceRequestCancelReason } from '../types/solicitud';
import { PageContainer } from '../components/ui/PageContainer';

export const MIS_SOLICITUDES_PATH = '/solicitudes';

/**
 * Solo las solicitudes abiertas o en cotización viven en esta pantalla. El resto se ve en su
 * sección: trabajos en curso en "Trabajos activos" y los terminados en "Historial de trabajos".
 */
const LISTED_STATUSES: readonly ServiceRequest['status'][] = ['OPEN', 'IN_QUOTATION'];

function formatDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function MisSolicitudesPage() {
  const { status, requests, error, reload } = useMisSolicitudes();
  const {
    cancel,
    status: cancelStatus,
    error: cancelError,
    cancelled,
  } = useCancelSolicitud();
  const [targetToCancel, setTargetToCancel] = useState<ServiceRequest | null>(null);
  const listed = requests.filter((request) => LISTED_STATUSES.includes(request.status));
  const movedCount = requests.length - listed.length;

  const openCancelDialog = (request: ServiceRequest) => {
    setTargetToCancel(request);
  };

  const closeCancelDialog = () => {
    setTargetToCancel(null);
  };

  const confirmCancel = async (reason: ServiceRequestCancelReason, otherReason?: string) => {
    if (!targetToCancel) {
      return;
    }
    const result = otherReason === undefined
      ? await cancel(targetToCancel.id, reason)
      : await cancel(targetToCancel.id, reason, otherReason);
    if (result) {
      closeCancelDialog();
      void reload();
    }
  };

  return (
    <DashboardLayout>
      <PageContainer>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-brand-ink">Mis solicitudes</h1>
            <p className="mt-1 text-sm text-brand-muted">
              Tus solicitudes abiertas y en cotización. Los trabajos en curso y terminados están en sus secciones.
            </p>
          </div>
          <Link to="/solicitudes/nueva" data-testid="new-solicitud-link">
            <Button variant="brand">Nueva solicitud</Button>
          </Link>
        </div>

        {/* La cabecera ocupa todo el ancho; las solicitudes van en el ancho de lectura, centradas. */}
        <PageContainer variant="contained">
        {status === 'loading' && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
            Cargando tus solicitudes...
          </div>
        )}

        {status === 'error' && error && (
          <div className="mt-6" role="alert">
            <div className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm font-medium text-brand-red">
              {error.message}
              <button
                type="button"
                onClick={reload}
                className="ml-3 font-semibold text-brand-green-dark hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                Reintentar
              </button>
            </div>
          </div>
        )}

        {status === 'success' && cancelled && (
          <div className="mt-6">
            <Alert variant="success" title="Solicitud cancelada">
              La solicitud quedó en estado Cancelada.
            </Alert>
          </div>
        )}

        {status === 'success' && listed.length === 0 && (
          <div className="mt-8 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <h2 className="text-base font-semibold text-brand-ink">
              {requests.length === 0
                ? 'Todavía no publicaste solicitudes'
                : 'No tenés solicitudes abiertas'}
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              {requests.length === 0
                ? 'Cuando publiques una, vas a poder seguir su estado desde acá.'
                : 'Publicá una nueva solicitud para recibir cotizaciones.'}
            </p>
            <Link to="/solicitudes/nueva" className="mt-4 inline-block">
              <Button variant="brand">
                {requests.length === 0 ? 'Publicar mi primera solicitud' : 'Nueva solicitud'}
              </Button>
            </Link>
          </div>
        )}

        {status === 'success' && listed.length > 0 && (
          <ul className="mt-6 space-y-4" aria-label="Listado de solicitudes">
            {listed.map((request) => {
              const editable = isEditableStatus(request.status);
              const cancelable = isCancelableStatus(request.status);
              return (
                <li
                  key={request.id}
                  className="rounded-card border border-brand-line bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/solicitudes/${request.id}`}
                          className="hover:underline focus:outline-none focus:ring-2 focus:ring-brand-green"
                          data-testid={`solicitud-detail-link-${request.id}`}
                        >
                          <h2 className="truncate text-base font-bold text-brand-ink">
                            {request.title}
                          </h2>
                        </Link>
                        {request.isUrgent === true && <UrgentBadge />}
                        <SolicitudStatusBadge status={request.status} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-brand-muted">
                        {request.description}
                      </p>
                      <p className="mt-2 text-xs text-brand-muted">
                        {request.tradeName ? `${request.tradeName} · ` : ''}
                        {request.serviceLocation} · Publicada el {formatDate(request.createdAt)}
                        {request.photos.length > 0
                          ? ` · ${request.photos.length} ${
                              request.photos.length === 1 ? 'foto' : 'fotos'
                            }`
                          : ''}
                      </p>
                      {request.isUrgent === true && (
                        <p className="mt-1 text-xs font-medium text-brand-ink" data-testid="urgent-availability">
                          Disponibilidad: {IMMEDIATE_AVAILABILITY_LABEL}
                        </p>
                      )}
                      {request.cancelReason && (
                        <p className="mt-2 text-xs text-brand-muted" data-testid="cancel-reason-info">
                          Cancelada por: {cancelReasonLabel(request.cancelReason)}
                        </p>
                      )}
                      {!editable && (
                        <p className="mt-2 text-xs font-medium text-brand-muted" data-testid="not-editable-hint">
                          {nonEditableReason(request.status)}
                        </p>
                      )}
                    </div>
                    <div
                      data-testid={`solicitud-actions-${request.id}`}
                      className="grid flex-shrink-0 grid-cols-2 gap-2 sm:w-72 [&_a]:block [&_button]:w-full"
                    >
                      <Link
                        to={`/solicitudes/${request.id}`}
                        data-testid={`view-detail-${request.id}`}
                      >
                        <Button variant="outline">Ver detalle</Button>
                      </Link>
                      <Link
                        to={clientQuotationListPath(request.id)}
                        data-testid={`view-quotations-${request.id}`}
                      >
                        <Button variant="outline">Ver cotizaciones</Button>
                      </Link>
                      <Link
                        to={
                          editable
                            ? `/solicitudes/${request.id}/editar`
                            : '/solicitudes'
                        }
                        aria-disabled={!editable}
                        onClick={(event) => {
                          if (!editable) {
                            event.preventDefault();
                          }
                        }}
                      >
                        <Button variant="outline" disabled={!editable}>
                          Editar
                        </Button>
                      </Link>
                      <Button
                        variant="danger"
                        disabled={!cancelable}
                        title={
                          cancelable
                            ? 'Cancelar esta solicitud'
                            : nonCancelableReason(request.status)
                        }
                        aria-label={`Cancelar solicitud ${request.title}`}
                        onClick={() => openCancelDialog(request)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {status === 'success' && movedCount > 0 && (
          <p
            data-testid="moved-requests-hint"
            className="mt-6 text-center text-sm text-brand-muted"
          >
            Tus trabajos en curso están en{' '}
            <Link
              to={PROFESSIONAL_ACTIVE_JOBS_PATH}
              className="font-semibold text-brand-green-dark underline"
            >
              Trabajos activos
            </Link>{' '}
            y los terminados en{' '}
            <Link
              to={CLIENT_WORK_HISTORY_PATH}
              className="font-semibold text-brand-green-dark underline"
            >
              Historial de trabajos
            </Link>
            .
          </p>
        )}

        {targetToCancel && status !== 'loading' && (
          <CancelSolicitudDialog
            requestTitle={targetToCancel.title}
            isSubmitting={cancelStatus === 'submitting'}
            apiError={cancelError?.message}
            onCancel={closeCancelDialog}
            onConfirm={confirmCancel}
          />
        )}

        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}

function cancelReasonLabel(reason: ServiceRequestCancelReason): string {
  return CANCEL_REASON_OPTIONS.find((option) => option.value === reason)?.label ?? reason;
}

