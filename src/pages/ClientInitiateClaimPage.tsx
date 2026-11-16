import { Link, useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { DisputeReasonSelector } from '../components/disputes/DisputeReasonSelector';
import { DisputePhotoUploader } from '../components/disputes/DisputePhotoUploader';
import { DisputeServiceSummary } from '../components/disputes/DisputeServiceSummary';
import { useClientSolicitudDetail } from '../hooks/useClientSolicitudDetail';
import { useInitiateDispute } from '../hooks/useInitiateDispute';
import { clientDisputeDetailPath } from '../constants/routes';

export function ClientInitiateClaimPage() {
  const { id } = useParams<{ id: string }>();
  const requestId = Number(id);
  const navigate = useNavigate();

  const { solicitud, acceptedQuotation } = useClientSolicitudDetail(requestId);

  const {
    reason,
    files,
    isSubmitting,
    generalError,
    reasonError,
    photosError,
    setReason,
    setFiles,
    submitDispute,
  } = useInitiateDispute(requestId);

  const handleCancel = () => {
    navigate(`/solicitudes/${requestId}`);
  };

  const handleContinue = async () => {
    const result = await submitDispute();
    if (result) {
      navigate(clientDisputeDetailPath(requestId, result.id));
    }
  };

  const serviceTitle = solicitud?.title ?? 'Reparación de pérdida en cocina';
  const categoryName = solicitud?.tradeName ?? 'Plomería';
  const professionalName = acceptedQuotation?.professionalName ?? 'Nicolás Herrera';
  const address = solicitud?.serviceAddressNormalized ?? solicitud?.serviceLocation ?? 'Av. Cabildo 2450, Belgrano';
  const amount = acceptedQuotation?.amount ?? 45000;

  return (
    <DashboardLayout>
      <PageContainer className="space-y-6">
        {/* Miga de pan */}
        <nav aria-label="Miga de pan" className="text-xs text-brand-muted">
          <Link to="/solicitudes" className="hover:underline">
            CLIENTE
          </Link>
          <span className="mx-2">/</span>
          <Link to={`/solicitudes/${requestId}`} className="hover:underline">
            GESTIÓN DEL SERVICIO
          </Link>
        </nav>

        {/* Encabezado */}
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-brand-ink">
            Iniciar un reclamo
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Contanos qué pasó y adjuntá fotos para solicitar la revisión de un mediador.
          </p>
        </div>

        {/* Banner general de error si faltan campos */}
        {generalError && (
          <div
            role="alert"
            data-testid="dispute-general-error"
            className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-xs font-semibold text-brand-red shadow-sm"
          >
            <p className="font-bold">No pudimos iniciar el reclamo</p>
            <p className="mt-0.5 font-normal">{generalError}</p>
          </div>
        )}

        {/* Layout en 2 columnas */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <DisputeReasonSelector
              selectedReason={reason}
              onSelectReason={setReason}
              error={reasonError}
              disabled={isSubmitting}
            />

            <DisputePhotoUploader
              files={files}
              onFilesChange={setFiles}
              error={photosError}
              disabled={isSubmitting}
            />

            {/* Acciones del formulario */}
            <div className="pt-2 space-y-3">
              <button
                type="button"
                data-testid="submit-dispute-btn"
                disabled={isSubmitting}
                onClick={handleContinue}
                className="w-full rounded-card bg-brand-green py-3 text-sm font-bold text-white hover:bg-brand-green-dark transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Iniciando reclamo...' : 'Continuar'}
              </button>

              <button
                type="button"
                data-testid="cancel-dispute-btn"
                disabled={isSubmitting}
                onClick={handleCancel}
                className="w-full rounded-card border border-brand-line bg-white py-3 text-sm font-bold text-brand-ink hover:bg-brand-ice transition-colors shadow-sm disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>

          <div className="lg:col-span-1">
            <DisputeServiceSummary
              requestId={requestId}
              title={serviceTitle}
              category={categoryName}
              professionalName={professionalName}
              address={address}
              amount={amount}
            />
          </div>
        </div>
      </PageContainer>
    </DashboardLayout>
  );
}
