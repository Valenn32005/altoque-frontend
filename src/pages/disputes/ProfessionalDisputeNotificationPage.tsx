import React, { useState } from 'react';
import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { useProfessionalDispute } from '../../hooks/useProfessionalDispute';
import { DisputeCountdownTimerCard } from '../../components/disputes/DisputeCountdownTimerCard';
import { DisputeRetainedPaymentCard } from '../../components/disputes/DisputeRetainedPaymentCard';
import { DisputeImpartialReviewCard } from '../../components/disputes/DisputeImpartialReviewCard';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageContainer } from '../../components/ui/PageContainer';
import {
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  professionalDisputeConfirmationPath,
  professionalDisputeRespondPath,
} from '../../constants/routes';
import { Clock, AlertTriangle, Image as ImageIcon } from 'lucide-react';

export const ProfessionalDisputeNotificationPage: React.FC = () => {
  const { disputeId } = useParams<{ disputeId: string }>();
  const navigate = useNavigate();
  const numericDisputeId = disputeId ? parseInt(disputeId, 10) : undefined;

  const { dispute, isLoading, error } = useProfessionalDispute(numericDisputeId);
  const [showClientPhotos, setShowClientPhotos] = useState<boolean>(false);

  if (isLoading) {
    return (
      <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_ACTIVE_JOBS_PATH}>
        <div className="flex min-h-[40vh] items-center justify-center p-6">
          <div className="flex items-center gap-3 text-sm font-medium text-brand-muted">
            <Clock className="h-5 w-5 animate-spin text-brand-blue" />
            Cargando detalles de la disputa...
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !dispute) {
    return (
      <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_ACTIVE_JOBS_PATH}>
        <div className="flex min-h-[40vh] items-center justify-center p-6">
          <div className="w-full max-w-md rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
            <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-brand-warning" />
            <h2 className="mb-2 text-lg font-bold text-brand-ink">No se pudo cargar la disputa</h2>
            <p className="mb-6 text-sm text-brand-muted">{error || 'La disputa solicitada no existe o no tenés permisos para verla.'}</p>
            <button
              onClick={() => navigate(PROFESSIONAL_ACTIVE_JOBS_PATH)}
              className="w-full rounded-card bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-dark"
            >
              Volver a mis trabajos
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Un descargo ya presentado no debe volver a mostrarse como notificación
  // pendiente: se redirige al resumen de la confirmación (US 15 · 05).
  if (dispute.professionalResponse) {
    return <Navigate to={professionalDisputeConfirmationPath(dispute.id)} replace />;
  }

  const clientPhotosCount = dispute.clientPhotos?.length || 0;

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_ACTIVE_JOBS_PATH}>
      <PageContainer className="space-y-6">
        <h1 className="sr-only">Tenés una nueva disputa</h1>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Disputa Notification Card & Actions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-brand-line rounded-card p-6 sm:p-7 shadow-sm text-left">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-brand-blue-tint text-brand-blue">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-blue"></span>
                  Nueva Notificación
                </span>
              </div>

              <h2 className="text-xl font-bold text-brand-ink mb-1">
                {dispute.clientName} inició un reclamo
              </h2>
              <div className="text-xs text-brand-muted mb-5">
                {formatDate(dispute.createdAt)} h
              </div>

              {/* Client's Quote */}
              <div className="bg-brand-ice border-l-4 border-brand-blue p-4 rounded-r-xl mb-4">
                <p className="text-base text-brand-ink font-medium italic">
                  “{dispute.clientDescription}”
                </p>
              </div>

              <p className="text-xs text-brand-muted mb-5">
                El servicio pasó a <strong>En disputa</strong>. Podés responder con un descargo, fotos y registros de chat.
              </p>

              {/* Client Evidences Box */}
              <div className="bg-brand-ice border border-brand-line rounded-card p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-xs text-brand-ink font-semibold">
                    <ImageIcon className="w-4 h-4 text-brand-muted" />
                    <span>Evidencias de la clienta</span>
                  </div>
                  {clientPhotosCount > 0 && (
                    <button
                      onClick={() => setShowClientPhotos(!showClientPhotos)}
                      className="text-xs text-brand-blue hover:text-brand-blue-dark font-semibold underline"
                    >
                      {showClientPhotos ? 'Ocultar fotos' : 'Ver fotos'}
                    </button>
                  )}
                </div>
                <div className="text-xs text-brand-muted mt-1">
                  {clientPhotosCount} {clientPhotosCount === 1 ? 'foto adjunta' : 'fotos adjuntas'} al reclamo
                </div>

                {showClientPhotos && clientPhotosCount > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-brand-line">
                    {dispute.clientPhotos.map((photo) => (
                      <div key={photo.id} className="group relative rounded-lg overflow-hidden border border-brand-line bg-white">
                        <img
                          src={photo.fileUrl}
                          alt={photo.fileName}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-1.5 text-[10px] text-brand-muted truncate bg-white">
                          {photo.fileName}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Primary Action Button */}
              <Link
                to={professionalDisputeRespondPath(dispute.id)}
                className="w-full inline-flex items-center justify-center py-3.5 px-6 rounded-card font-semibold text-sm text-white bg-brand-blue hover:bg-brand-blue-dark shadow-sm transition active:scale-[0.99]"
              >
                Responder disputa
              </Link>
            </div>

            {/* Bottom 72h Warning Card */}
            <div className="bg-brand-blue-tint border border-brand-blue/20 rounded-card p-5 text-left">
              <h4 className="text-sm font-bold text-brand-ink mb-1">
                Respondé dentro de las 72 h
              </h4>
              <p className="text-xs text-brand-muted leading-relaxed">
                Si no enviás una respuesta antes del vencimiento, se inhabilita el envío y la disputa pasa a revisión automática / administrador.
              </p>
            </div>
          </div>

          {/* Right Column: Time Countdown & Dispute Information */}
          <div className="space-y-6">
            <DisputeCountdownTimerCard
              deadlineAt={dispute.deadlineAt}
              createdAt={dispute.createdAt}
              isExpired={dispute.isExpired}
            />

            <DisputeRetainedPaymentCard
              disputeId={dispute.id}
              serviceTitle={dispute.serviceTitle}
              clientName={dispute.clientName}
              reasonLabel={dispute.clientReasonLabel}
              retainedAmount={dispute.retainedAmount}
            />

            <DisputeImpartialReviewCard />
          </div>
        </div>
      </PageContainer>
    </DashboardLayout>
  );
};
