import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { SolicitudAcceptedQuotationCard } from '../components/solicitudes/SolicitudAcceptedQuotationCard';
import { SolicitudConfirmationPanel } from '../components/solicitudes/SolicitudConfirmationPanel';
import { SolicitudPaymentCard } from '../components/solicitudes/SolicitudPaymentCard';
import { InitiateClaimDialog } from '../components/solicitudes/InitiateClaimDialog';
import { useClientSolicitudDetail } from '../hooks/useClientSolicitudDetail';
import { useAuth } from '../hooks/useAuth';
import { PageContainer } from '../components/ui/PageContainer';

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ClientSolicitudDetailPage() {
  const { id } = useParams<{ id: string }>();
  const requestId = Number(id);
  const { user } = useAuth();
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);

  const {
    status,
    solicitud,
    acceptedQuotation,
    error,
    claimStatus,
    claimError,
    refetch,
    submitClaim,
  } = useClientSolicitudDetail(requestId);

  const professionalName = acceptedQuotation?.professionalName ?? 'el profesional';

  const handleOpenClaimModal = () => {
    setIsClaimModalOpen(true);
  };

  const handleCloseClaimModal = () => {
    setIsClaimModalOpen(false);
  };

  const handleSubmitClaim = async (reason: string) => {
    const success = await submitClaim(reason);
    if (success) {
      setIsClaimModalOpen(false);
    }
  };

  const handleViewClaim = () => {
    const element = document.getElementById('claim-info-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <DashboardLayout>
      <PageContainer className="space-y-6">
        {/* Miga de pan */}
        <nav aria-label="Miga de pan" className="text-xs text-slate-500">
          <Link to="/solicitudes" className="hover:underline">
            Mis solicitudes
          </Link>
          <span className="mx-2">/</span>
          <span className="text-slate-700">Detalle de la solicitud</span>
        </nav>

        {/* Encabezado */}
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-brand-ink">
            Detalle de la solicitud
          </h1>
        </div>

        {/* Estado de carga */}
        {status === 'loading' && (
          <div
            role="status"
            className="rounded-card border border-brand-line bg-white p-12 text-center text-sm text-brand-muted shadow-sm"
          >
            Cargando detalle de la solicitud...
          </div>
        )}

        {/* Estado de error */}
        {status === 'error' && error && (
          <div role="alert" className="rounded-card border border-red-200 bg-red-50 p-6 shadow-sm">
            <h2 className="text-base font-semibold text-red-900">
              No se pudo cargar la solicitud
            </h2>
            <p className="mt-1 text-sm text-red-700">{error.message}</p>
            <button
              type="button"
              onClick={refetch}
              className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Contenido principal */}
        {status === 'success' && solicitud && (
          <div className="space-y-6">
            {/* Banner de reclamo enviado / en disputa */}
            {solicitud.claimInitiated && (
              <div
                role="status"
                id="claim-info-section"
                className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-emerald-900 flex items-start gap-3 shadow-sm"
              >
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">Tu reclamo fue enviado</p>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    La solicitud está En disputa. Podés consultar tu reclamo desde el detalle.
                  </p>
                  {solicitud.claimReason && (
                    <p className="mt-2 text-xs italic text-emerald-900 bg-emerald-100/60 p-2 rounded-lg">
                      Motivo: &quot;{solicitud.claimReason}&quot;
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Columna izquierda: Información del trabajo y cotización aceptada */}
              <div className="lg:col-span-2 space-y-6">
                {/* Tarjeta de información del trabajo */}
                <section
                  aria-labelledby="solicitud-work-title"
                  className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
                >
                  {solicitud.tradeName && (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      {solicitud.tradeName}
                    </span>
                  )}

                  <h2
                    id="solicitud-work-title"
                    className="mt-3 font-heading text-xl font-bold text-slate-900"
                  >
                    {solicitud.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">{solicitud.serviceLocation}</p>

                  <hr className="my-5 border-slate-100" />

                  <h3 className="font-heading text-sm font-bold text-slate-900">
                    Descripción del trabajo
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                    {solicitud.description}
                  </p>

                  <div className="mt-6 flex items-center gap-3 pt-4 border-t border-slate-100">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">
                      {getInitials(user?.fullName ?? 'Vos')}
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Publicada por vos</p>
                      <p className="text-xs font-semibold text-slate-700">
                        {user?.fullName ?? 'Lucía Fernández'} (vos)
                      </p>
                    </div>
                  </div>
                </section>

                {/* Tarjeta de cotización aceptada */}
                {acceptedQuotation && (
                  <SolicitudAcceptedQuotationCard
                    amount={acceptedQuotation.amount}
                    estimatedMinutes={acceptedQuotation.estimatedMinutes}
                    professionalName={acceptedQuotation.professionalName}
                    professionalImageUrl={acceptedQuotation.professionalImageUrl}
                    conversationId={acceptedQuotation.conversationId}
                  />
                )}
              </div>

              {/* Columna derecha: Panel de confirmación y reclamos.
                  El código solo aplica a trabajos contratados (pendiente) o
                  realizados; en otros estados no debe mostrarse. */}
              <div className="space-y-6">
                {(solicitud.status === 'HIRED' || solicitud.status === 'COMPLETED') && (
                  <SolicitudConfirmationPanel
                    status={solicitud.status}
                    confirmationCode={solicitud.confirmationCode ?? null}
                    claimInitiated={Boolean(solicitud.claimInitiated)}
                    professionalName={professionalName}
                    onOpenClaimModal={handleOpenClaimModal}
                    onViewClaim={handleViewClaim}
                    paymentId={solicitud.paymentId ?? null}
                  />
                )}
                {/* US 13: una solicitud cerrada muestra el pago acreditado sin el panel de confirmación. */}
                {solicitud.status === 'CLOSED' && (
                  <SolicitudPaymentCard paymentId={solicitud.paymentId ?? null} />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal de iniciar reclamo */}
        <InitiateClaimDialog
          isOpen={isClaimModalOpen}
          professionalName={professionalName}
          isSubmitting={claimStatus === 'submitting'}
          errorMessage={claimError?.message ?? null}
          onClose={handleCloseClaimModal}
          onSubmit={handleSubmitClaim}
        />
      </PageContainer>
    </DashboardLayout>
  );
}
