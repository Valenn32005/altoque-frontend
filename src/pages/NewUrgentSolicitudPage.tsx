/**
 * Pantalla "Solicitud urgente" del cliente (US 37). Reutiliza el formulario
 * compartido en su variante urgente, pide confirmar costos y condiciones y
 * publica la solicitud con `isUrgent: true` y disponibilidad inmediata.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { PageContainer } from '../components/ui/PageContainer';
import {
  SolicitudForm,
  type SolicitudFormValues,
} from '../components/solicitudes/SolicitudForm';
import { UrgentBadge } from '../components/solicitudes/UrgentBadge';
import { UrgentConditionsDialog } from '../components/solicitudes/UrgentConditionsDialog';
import { useTradesCatalog } from '../hooks/useTradesCatalog';
import { useCreateSolicitud } from '../hooks/useCreateSolicitud';
import {
  IMMEDIATE_AVAILABILITY_LABEL,
  type CreateServiceRequestRequest,
} from '../types/solicitud';

function toCreateInput(values: SolicitudFormValues): CreateServiceRequestRequest {
  return {
    isUrgent: true,
    title: values.title,
    description: values.description,
    tradeCode: values.tradeCode,
    serviceLocation: values.serviceLocation,
    availability: IMMEDIATE_AVAILABILITY_LABEL,
    photos: values.photos,
    serviceLatitude: values.serviceLatitude ?? undefined,
    serviceLongitude: values.serviceLongitude ?? undefined,
    serviceAddressNormalized: values.serviceAddressNormalized ?? undefined,
    servicePublicLocation: values.servicePublicLocation ?? undefined,
    serviceLocationNotes: values.serviceLocationNotes ?? undefined,
    locationSource: values.locationSource ?? undefined,
    preferredDaysOfWeek: [],
  };
}

function notifiedMessage(count: number): string {
  if (count > 0) {
    return count === 1
      ? 'Alertamos a 1 profesional elegible de tu zona.'
      : `Alertamos a ${count} profesionales elegibles de tu zona.`;
  }
  return 'No había profesionales disponibles en este momento, pero tu solicitud urgente ya está publicada y visible.';
}

export function NewUrgentSolicitudPage() {
  const tradesCatalog = useTradesCatalog();
  const { status, error, created, create } = useCreateSolicitud();
  const [pendingValues, setPendingValues] = useState<SolicitudFormValues | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const isSubmitting = status === 'submitting';

  const publish = async () => {
    if (!pendingValues) {
      return;
    }
    await create(toCreateInput(pendingValues));
    setIsDialogOpen(false);
  };

  if (status === 'success' && created) {
    return (
      <DashboardLayout>
        <div
          data-testid="urgent-success-panel"
          className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
        >
          <div className="flex justify-center">
            <UrgentBadge />
          </div>
          <h1 className="mt-3 font-heading text-2xl font-bold text-brand-ink">
            Solicitud urgente publicada
          </h1>
          <p className="mt-3 rounded-mark bg-brand-ice px-4 py-3 text-sm font-semibold text-brand-ink">
            {created.title}
          </p>
          <p className="mt-3 text-sm text-brand-muted">
            Disponibilidad: <strong>{IMMEDIATE_AVAILABILITY_LABEL}</strong>
          </p>
          <p data-testid="urgent-notified-message" className="mt-3 text-sm text-brand-ink">
            {notifiedMessage(created.notifiedProfessionalsCount)}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/solicitudes" data-testid="see-my-requests">
              <Button variant="brand">Ver mis solicitudes</Button>
            </Link>
            <Link to="/dashboard" data-testid="back-to-dashboard">
              <Button variant="outline">Ir al inicio</Button>
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <PageContainer>
        <h1 className="font-heading text-2xl font-bold text-brand-ink">Solicitud urgente</h1>
        <p className="mt-1 text-sm text-brand-muted">
          Contanos qué pasó y avisaremos de inmediato a los profesionales disponibles.
        </p>

        <PageContainer variant="reading">
        {status === 'error' && error && pendingValues && (
          <div role="alert" data-testid="urgent-error" className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-red/30 bg-brand-red-tint px-4 py-3 text-sm font-medium text-brand-red">
              <span>{error.message}</span>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => void publish()}
              >
                Reintentar
              </Button>
            </div>
          </div>
        )}

        <SolicitudForm
          isSubmitting={isSubmitting}
          submitLabel="Publicar solicitud urgente"
          submittingLabel="Publicando..."
          requireLocation
          mode="create"
          urgent
          trades={tradesCatalog.trades}
          tradesStatus={tradesCatalog.status}
          tradesError={tradesCatalog.error}
          onReloadTrades={tradesCatalog.reload}
          onSubmit={async (values) => {
            setPendingValues(values);
            setIsDialogOpen(true);
          }}
        />
        </PageContainer>
      </PageContainer>

      {isDialogOpen && (
        <UrgentConditionsDialog
          isSubmitting={isSubmitting}
          onCancel={() => setIsDialogOpen(false)}
          onConfirm={() => void publish()}
        />
      )}
    </DashboardLayout>
  );
}
