/**
 * Pantalla de edición de una solicitud activa (US 17).
 * Carga la solicitud; bloquea la edición con un mensaje claro cuando la
 * solicitud tiene una cotización aceptada (HIRED), fue completada o cancelada.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { SolicitudStatusBadge } from '../components/solicitudes/SolicitudStatusBadge';
import { SolicitudForm } from '../components/solicitudes/SolicitudForm';
import { useSolicitudDetail } from '../hooks/useSolicitudDetail';
import { useUpdateSolicitud } from '../hooks/useUpdateSolicitud';
import { useTradesCatalog } from '../hooks/useTradesCatalog';
import { isEditableStatus, nonEditableReason } from '../utils/solicitudStatus';
import type { ScheduleDay } from '../types/schedule';
import type { ServiceRequestTimeSlot } from '../types/solicitud';
import { PageContainer } from '../components/ui/PageContainer';

export function EditSolicitudPage() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const tradesCatalog = useTradesCatalog();
  const [submitted, setSubmitted] = useState(false);
  const requestId = Number(params.id);

  const isRequestLoading = tradesCatalog.status === 'loading';
  const { status, solicitud, error } = useSolicitudDetail(
    Number.isFinite(requestId) ? requestId : 0,
  );
  const {
    update,
    status: updateStatus,
    error: updateError,
    updated,
  } = useUpdateSolicitud();

  const handleSubmit = async (values: {
    title: string;
    description: string;
    tradeCode: string | null;
    serviceLocation: string;
    availability: string;
    photos: readonly File[];
    photosChanged: boolean;
    serviceLatitude: number | null;
    serviceLongitude: number | null;
    serviceAddressNormalized: string | null;
    serviceLocationNotes: string | null;
    locationSource: 'BROWSER' | 'GEOCODED' | null;
    preferredDaysOfWeek: readonly ScheduleDay[];
    preferredHours: readonly number[];
    preferredTimeSlots: readonly ServiceRequestTimeSlot[];
  }) => {
    setSubmitted(false);

    const saved = await update(requestId, {
      title: values.title,
      description: values.description,
      tradeCode: values.tradeCode,
      serviceLocation: values.serviceLocation,
      availability: values.availability,
      photos: values.photosChanged ? values.photos : null,
      serviceLatitude: values.serviceLatitude,
      serviceLongitude: values.serviceLongitude,
      serviceAddressNormalized: values.serviceAddressNormalized,
      serviceLocationNotes: values.serviceLocationNotes,
      locationSource: values.locationSource,
      preferredDaysOfWeek: values.preferredDaysOfWeek,
      preferredHours: values.preferredHours,
      preferredTimeSlots: values.preferredTimeSlots,
    });

    if (saved) {
      setSubmitted(true);
    }
  };

  if (isRequestLoading || status === 'loading') {
    return (
      <DashboardLayout>
        <PageContainer variant="reading" className="rounded-card border border-brand-line bg-white p-8 text-center text-sm text-brand-muted shadow-sm">
          Cargando la solicitud...
        </PageContainer>
      </DashboardLayout>
    );
  }

  if (status === 'error' || !solicitud) {
    return (
      <DashboardLayout>
        <PageContainer>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">Editar solicitud</h1>
          <div className="mt-6 max-w-4xl" role="alert">
            <div className="rounded-mark border border-brand-red/30 bg-brand-red-tint px-4 py-3 text-sm font-medium text-brand-red">
              {error?.message ?? 'No pudimos cargar la solicitud.'}
            </div>
          </div>
          <Link to="/solicitudes" className="mt-4 inline-block" data-testid="back-to-requests">
            <Button variant="outline">Volver a mis solicitudes</Button>
          </Link>
        </PageContainer>
      </DashboardLayout>
    );
  }

  if (!isEditableStatus(solicitud.status)) {
    return (
      <DashboardLayout>
        <PageContainer>
          <h1 className="font-heading text-2xl font-bold text-brand-ink">Editar solicitud</h1>
          <div className="mt-4 max-w-4xl">
            <Alert variant="warning" title="La solicitud ya no puede editarse">
              {nonEditableReason(solicitud.status)}
            </Alert>
          </div>
          <Link to="/solicitudes" className="mt-4 inline-block" data-testid="back-to-requests">
            <Button variant="outline">Volver a mis solicitudes</Button>
          </Link>
        </PageContainer>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <PageContainer>
        <h1 className="font-heading text-2xl font-bold text-brand-ink">Editar solicitud</h1>
        <div className="mt-1 flex items-center gap-2">
          <SolicitudStatusBadge status={solicitud.status} />
          <span className="text-sm text-brand-muted">{solicitud.title}</span>
        </div>

        <PageContainer variant="reading">
        {submitted && (
          <div className="mt-4" role="status">
            <Alert variant="success" title="Cambios guardados">
              La información de la solicitud se actualizó correctamente.
            </Alert>
          </div>
        )}

        <SolicitudForm
          isSubmitting={updateStatus === 'submitting'}
          submitLabel="Guardar cambios"
          submittingLabel="Guardando..."
          apiError={updateError?.message}
          initialValues={{
            title: solicitud.title,
            description: solicitud.description,
            tradeCode: solicitud.tradeCode,
            serviceLocation: solicitud.serviceLocation,
            availability: solicitud.availability ?? '',
            serviceLatitude: solicitud.serviceLatitude ?? null,
            serviceLongitude: solicitud.serviceLongitude ?? null,
            serviceAddressNormalized: solicitud.serviceAddressNormalized ?? null,
            servicePublicLocation: solicitud.servicePublicLocation ?? null,
            serviceLocationNotes: solicitud.serviceLocationNotes ?? null,
            locationSource: solicitud.locationSource ?? null,
            preferredDaysOfWeek: solicitud.preferredDaysOfWeek ?? null,
            preferredHours: solicitud.preferredHours ?? null,
            preferredTimeSlots: solicitud.preferredTimeSlots ?? null,
          }}
          existingPhotos={updated?.id === solicitud.id ? updated.photos : solicitud.photos}
          trades={tradesCatalog.trades}
          tradesStatus={tradesCatalog.status}
          tradesError={tradesCatalog.error}
          onReloadTrades={tradesCatalog.reload}
          onSubmit={handleSubmit}
        />

        <div className="mt-4 flex justify-end">
          <Button
            variant="secondary"
            onClick={() => navigate('/solicitudes')}
            data-testid="cancel-edit"
          >
            Cancelar
          </Button>
        </div>
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
