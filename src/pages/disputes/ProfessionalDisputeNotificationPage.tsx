import React, { useState } from 'react';
import { useParams, useNavigate, Link, Navigate } from 'react-router-dom';
import { useProfessionalDispute } from '../../hooks/useProfessionalDispute';
import { DisputeCountdownTimerCard } from '../../components/disputes/DisputeCountdownTimerCard';
import { DisputeRetainedPaymentCard } from '../../components/disputes/DisputeRetainedPaymentCard';
import { DisputeImpartialReviewCard } from '../../components/disputes/DisputeImpartialReviewCard';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import {
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  professionalDisputeConfirmationPath,
  professionalDisputeRespondPath,
} from '../../constants/routes';
import { ArrowLeft, Clock, AlertTriangle, Image as ImageIcon } from 'lucide-react';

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
              className="w-full rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue-dark"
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
      <div className="mx-auto max-w-5xl">
        {/* Breadcrumb / Top Bar */}
        <div className="flex items-center gap-2 mb-6 text-xs text-gray-500">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 transition text-gray-600 mr-2"
            title="Volver"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-semibold text-gray-700 uppercase tracking-wider">Profesional</span>
          <span>/</span>
          <span className="text-gray-500">Centro de Disputas</span>
        </div>

        {/* Header */}
        <div className="mb-8 text-left">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Tenés una nueva disputa
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Revisá el reclamo de tu cliente y compartí tu versión de lo ocurrido.
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Disputa Notification Card & Actions */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-gray-200/90 rounded-2xl p-6 sm:p-7 shadow-sm text-left">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-blue-100 text-blue-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                  Nueva Notificación
                </span>
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-1">
                {dispute.clientName} inició un reclamo
              </h2>
              <div className="text-xs text-gray-500 mb-5">
                {formatDate(dispute.createdAt)} h
              </div>

              {/* Client's Quote */}
              <div className="bg-gray-50 border-l-4 border-blue-600 p-4 rounded-r-xl mb-4">
                <p className="text-base text-gray-800 font-medium italic">
                  “{dispute.clientDescription}”
                </p>
              </div>

              <p className="text-xs text-gray-600 mb-5">
                El servicio pasó a <strong>En disputa</strong>. Podés responder con un descargo, fotos y registros de chat.
              </p>

              {/* Client Evidences Box */}
              <div className="bg-gray-50/80 border border-gray-200/70 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-xs text-gray-700 font-semibold">
                    <ImageIcon className="w-4 h-4 text-gray-500" />
                    <span>Evidencias de la clienta</span>
                  </div>
                  {clientPhotosCount > 0 && (
                    <button
                      onClick={() => setShowClientPhotos(!showClientPhotos)}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold underline"
                    >
                      {showClientPhotos ? 'Ocultar fotos' : 'Ver fotos'}
                    </button>
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {clientPhotosCount} {clientPhotosCount === 1 ? 'foto adjunta' : 'fotos adjuntas'} al reclamo
                </div>

                {showClientPhotos && clientPhotosCount > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4 pt-3 border-t border-gray-200">
                    {dispute.clientPhotos.map((photo) => (
                      <div key={photo.id} className="group relative rounded-lg overflow-hidden border border-gray-200 bg-white">
                        <img
                          src={photo.fileUrl}
                          alt={photo.fileName}
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-1.5 text-[10px] text-gray-600 truncate bg-white">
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
                className="w-full inline-flex items-center justify-center py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition active:scale-[0.99]"
              >
                Responder disputa
              </Link>
            </div>

            {/* Bottom 72h Warning Card */}
            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-5 text-left">
              <h4 className="text-sm font-bold text-gray-900 mb-1">
                Respondé dentro de las 72 h
              </h4>
              <p className="text-xs text-gray-600 leading-relaxed">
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
      </div>
    </DashboardLayout>
  );
};
