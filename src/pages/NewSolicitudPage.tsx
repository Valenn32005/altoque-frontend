/**
 * Pantalla "Nueva solicitud" del cliente (US 5).
 * Formulario con oficio opcional del catálogo, descripción obligatoria,
 * fotos opcionales, ubicación y disponibilidad horaria.
 */
import { Link, useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { SolicitudForm } from '../components/solicitudes/SolicitudForm';
import { useTradesCatalog } from '../hooks/useTradesCatalog';
import { useCreateSolicitud } from '../hooks/useCreateSolicitud';
import { PageContainer } from '../components/ui/PageContainer';

export const NEW_SOLICITUD_PATH = '/solicitudes/nueva';

export function NewSolicitudPage() {
  const [searchParams] = useSearchParams();
  const targetProfessionalId = searchParams.get('profesional') ?? undefined;
  const isDirectOffer = Boolean(targetProfessionalId);
  const tradesCatalog = useTradesCatalog();
  const { status, error, created, create } = useCreateSolicitud();

  if (status === 'success' && created) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-brand-ink">¡Solicitud publicada!</h1>
          <p className="mt-3 text-sm text-brand-muted">
            La solicitud quedó registrada en estado <strong>Abierta</strong>. Podés seguir su
            estado desde Mis solicitudes.
          </p>
          <p className="mt-4 rounded-card bg-brand-ice px-4 py-3 text-sm font-semibold text-brand-ink">
            {created.title}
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
        <h1 className="font-heading text-2xl font-bold text-brand-ink">{isDirectOffer ? 'Enviar oferta de trabajo' : 'Nueva solicitud'}</h1>
        <p className="mt-1 text-sm text-brand-muted">
          Publicá tu solicitud y seguí su estado desde Mis solicitudes.
        </p>

        <PageContainer variant="reading">
        <SolicitudForm
          isSubmitting={status === 'submitting'}
          submitLabel={isDirectOffer ? 'Enviar oferta de trabajo' : 'Publicar solicitud'}
          submittingLabel={isDirectOffer ? 'Enviando oferta...' : 'Publicando...'}
          apiError={error?.message}
          requireLocation
          mode="create"
          trades={tradesCatalog.trades}
          tradesStatus={tradesCatalog.status}
          tradesError={tradesCatalog.error}
          onReloadTrades={tradesCatalog.reload}
          onSubmit={async (values) => {
            await create({
              title: values.title,
              targetProfessionalId,
              description: values.description,
              tradeCode: values.tradeCode,
              serviceLocation: values.serviceLocation,
              availability: undefined,
              photos: values.photos,
              serviceLatitude: values.serviceLatitude ?? undefined,
              serviceLongitude: values.serviceLongitude ?? undefined,
              serviceAddressNormalized: values.serviceAddressNormalized ?? undefined,
              servicePublicLocation: values.servicePublicLocation ?? undefined,
              serviceLocationNotes: values.serviceLocationNotes ?? undefined,
              locationSource: values.locationSource ?? undefined,
              preferredDaysOfWeek: values.preferredDaysOfWeek,
              preferredHours: values.preferredHours.length > 0 ? values.preferredHours : undefined,
              preferredTimeSlots: values.preferredTimeSlots,
            });
          }}
        />
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}
