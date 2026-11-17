import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { UrgentBadge } from '../components/solicitudes/UrgentBadge';
import { SolicitudAcceptedQuotationCard } from '../components/solicitudes/SolicitudAcceptedQuotationCard';
import { SolicitudConfirmationPanel } from '../components/solicitudes/SolicitudConfirmationPanel';
import { SolicitudPaymentCard } from '../components/solicitudes/SolicitudPaymentCard';
import { InitiateClaimDialog } from '../components/solicitudes/InitiateClaimDialog';
import { AssistantChatTrigger } from '../components/assistant/AssistantChatTrigger';
import { AssistantChatWidget } from '../components/assistant/AssistantChatWidget';
import { useClientSolicitudDetail } from '../hooks/useClientSolicitudDetail';
import { useDisputeEligibility } from '../hooks/useDisputeEligibility';
import { useAuth } from '../hooks/useAuth';
import { PageContainer } from '../components/ui/PageContainer';
import { toMediaSrc } from '../utils/mediaUrl';
import { Button } from '../components/ui/Button';
import {
  clientInitiateClaimPath,
  clientDisputeDetailPath,
  clientCheckoutPath,
  clientQuotationDetailPath,
} from '../constants/routes';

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
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  const {
    status,
    solicitud,
    acceptedQuotation,
    activeQuotationsCount,
    quotationsLoadFailed,
    error,
    claimStatus,
    claimError,
    refetch,
    submitClaim,
  } = useClientSolicitudDetail(requestId);

  const {
    hoursRemaining,
    minutesRemaining,
    formattedDeadline,
    isExpired: isDisputeExpired,
  } = useDisputeEligibility(requestId, solicitud?.confirmedAt ?? null);

  const professionalName = acceptedQuotation?.professionalName ?? 'el profesional';

  /** US-39: desde el asistente solo se acepta si la solicitud admite contratación. */
  const canHireFromAssistant =
    solicitud !== null &&
    (solicitud.status === 'OPEN' || solicitud.status === 'IN_QUOTATION');
  const canUseAssistant = canHireFromAssistant && activeQuotationsCount > 0;

  const handleOpenClaimModal = () => {
    navigate(clientInitiateClaimPath(requestId));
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
    navigate(clientDisputeDetailPath(requestId, 87));
  };

  return (
    <DashboardLayout>
      <PageContainer className="space-y-6">
        {/* Miga de pan */}
        <nav aria-label="Miga de pan" className="text-xs text-brand-muted">
          <Link to="/solicitudes" className="hover:underline">
            Mis solicitudes
          </Link>
          <span className="mx-2">/</span>
          <span className="text-brand-ink">Detalle de la solicitud</span>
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
          <div role="alert" className="rounded-card border border-brand-red/30 bg-brand-red-tint p-6 shadow-sm">
            <h2 className="text-base font-semibold text-brand-red">
              No se pudo cargar la solicitud
            </h2>
            <p className="mt-1 text-sm text-brand-red">{error.message}</p>
            <Button variant="danger" onClick={refetch} className="mt-4">
              Reintentar
            </Button>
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
                className="rounded-card border border-brand-green/30 bg-brand-green-tint/90 p-4 text-brand-green-dark flex items-start gap-3 shadow-sm"
              >
                <CheckCircle2 className="h-5 w-5 text-brand-green shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">Tu reclamo fue enviado</p>
                  <p className="text-xs text-brand-green-dark mt-0.5">
                    La solicitud está En disputa. Podés consultar tu reclamo desde el detalle.
                  </p>
                  {solicitud.claimReason && (
                    <p className="mt-2 text-xs italic text-brand-green-dark bg-brand-green-tint/60 p-2 rounded-lg">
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
                  <div className="flex flex-wrap items-center gap-2">
                    {solicitud.isUrgent === true && <UrgentBadge />}
                    {solicitud.tradeName && (
                      <span className="inline-flex items-center rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark">
                        {solicitud.tradeName}
                      </span>
                    )}
                  </div>

                  <h2
                    id="solicitud-work-title"
                    className="mt-3 font-heading text-xl font-bold text-brand-ink"
                  >
                    {solicitud.title}
                  </h2>
                  <p className="mt-1 text-sm text-brand-muted">{solicitud.serviceLocation}</p>
                  {solicitud.isUrgent === true && (
                    <p className="mt-1 text-sm font-medium text-brand-ink" data-testid="urgent-availability">
                      Disponibilidad: Lo antes posible
                    </p>
                  )}

                  <hr className="my-5 border-brand-line" />

                  <h3 className="font-heading text-sm font-bold text-brand-ink">
                    Descripción del trabajo
                  </h3>
                  <p className="mt-2 text-sm text-brand-muted whitespace-pre-line leading-relaxed">
                    {solicitud.description}
                  </p>

                  <div className="mt-6 flex items-center gap-3 pt-4 border-t border-brand-line">
                    {user?.profilePhotoUrl ? (
                      <img
                        loading="lazy"
                        src={toMediaSrc(user.profilePhotoUrl)}
                        alt=""
                        className="h-9 w-9 flex-shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-green-tint text-xs font-bold text-brand-green-dark">
                        {getInitials(user?.fullName ?? 'Vos')}
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-brand-muted">Publicada por vos</p>
                      <p className="text-xs font-semibold text-brand-ink">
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
                    badge={acceptedQuotation.badge}
                    identityVerified={acceptedQuotation.identityVerified}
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
                    hoursRemaining={hoursRemaining}
                    minutesRemaining={minutesRemaining}
                    formattedDeadline={formattedDeadline}
                    isDisputeExpired={isDisputeExpired}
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

        {/* Asistente de cotizaciones (US-39) */}
        {requestId > 0 && (
          <>
            {quotationsLoadFailed && canHireFromAssistant && (
              <div
                role="status"
                data-testid="assistant-quotations-retry"
                className="rounded-mark border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              >
                <span>
                  No pudimos cargar las cotizaciones para el asistente.
                </span>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="ml-2 font-semibold text-emerald-800 hover:underline"
                >
                  Reintentar
                </button>
              </div>
            )}
            <AssistantChatTrigger
              activeQuotationsCount={activeQuotationsCount}
              isRequestOpen={canHireFromAssistant}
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
                  canHireFromAssistant
                    ? (quotationId) =>
                        navigate(clientCheckoutPath(requestId, quotationId))
                    : undefined
                }
              />
            )}
          </>
        )}
      </PageContainer>
    </DashboardLayout>
  );
}
