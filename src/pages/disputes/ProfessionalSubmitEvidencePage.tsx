import React, { useState } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { useProfessionalDispute } from '../../hooks/useProfessionalDispute';
import { useDisputeCountdown } from '../../hooks/useDisputeCountdown';
import { DisputeCountdownTimerCard } from '../../components/disputes/DisputeCountdownTimerCard';
import { DisputeRetainedPaymentCard } from '../../components/disputes/DisputeRetainedPaymentCard';
import { DisputeImpartialReviewCard } from '../../components/disputes/DisputeImpartialReviewCard';
import { DisputeEvidencePhotoUploader } from '../../components/disputes/DisputeEvidencePhotoUploader';
import { DisputeChatLogSection } from '../../components/disputes/DisputeChatLogSection';
import { DisputeExpiredNoticeCard } from '../../components/disputes/DisputeExpiredNoticeCard';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageContainer } from '../../components/ui/PageContainer';
import {
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  professionalDisputeConfirmationPath,
} from '../../constants/routes';
import type { LocalDisputeEvidenceFile } from '../../types/dispute';
import { Clock, AlertTriangle, AlertCircle } from 'lucide-react';

const MAX_DESCARGO_CHARS = 500;
const MAX_CHAT_CHARS = 1000;

export const ProfessionalSubmitEvidencePage: React.FC = () => {
  const { disputeId } = useParams<{ disputeId: string }>();
  const navigate = useNavigate();
  const numericDisputeId = disputeId ? parseInt(disputeId, 10) : undefined;

  const { dispute, isLoading, isSubmitting, error, submitEvidence } =
    useProfessionalDispute(numericDisputeId);
  const countdown = useDisputeCountdown(dispute?.deadlineAt);

  const [descargo, setDescargo] = useState<string>('');
  const [evidenceFiles, setEvidenceFiles] = useState<LocalDisputeEvidenceFile[]>([]);
  const [chatLog, setChatLog] = useState<string>('');
  const [chatFile, setChatFile] = useState<File | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_ACTIVE_JOBS_PATH}>
        <div className="flex min-h-[40vh] items-center justify-center p-6">
          <div className="flex items-center gap-3 text-sm font-medium text-brand-muted">
            <Clock className="h-5 w-5 animate-spin text-brand-blue" />
            Cargando formulario de evidencias...
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Solo un fallo de carga reemplaza la pantalla; un fallo de envío se muestra en el formulario.
  if (!dispute) {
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

  const isExpired = dispute.isExpired || countdown.isExpired;

  // Evita respuestas duplicadas (US 15 · 05): si ya hay un descargo, se
  // muestra el resumen en lugar del formulario.
  if (dispute.professionalResponse) {
    return <Navigate to={professionalDisputeConfirmationPath(dispute.id)} replace />;
  }

  // Validaciones
  const validFiles = evidenceFiles.filter((f) => f.isValid);
  const invalidFiles = evidenceFiles.filter((f) => !f.isValid);
  const isDescargoEmpty = descargo.trim().length === 0;
  const isDescargoOverLimit = descargo.trim().length > MAX_DESCARGO_CHARS;
  const isChatOverLimit = chatFile === null && chatLog.trim().length > MAX_CHAT_CHARS;
  const hasZeroValidFiles = validFiles.length === 0;

  const hasValidationErrors =
    isDescargoEmpty ||
    isDescargoOverLimit ||
    isChatOverLimit ||
    hasZeroValidFiles ||
    invalidFiles.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired || isSubmitting) return;

    setHasAttemptedSubmit(true);
    setSubmitError(null);

    if (hasValidationErrors) {
      return;
    }

    try {
      await submitEvidence({
        descargo,
        photos: validFiles.map((f) => f.file),
        chatLog: chatFile ? undefined : chatLog.trim() || undefined,
        chatFile: chatFile ?? undefined,
      });

      navigate(professionalDisputeConfirmationPath(dispute.id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al enviar las evidencias';
      setSubmitError(msg);
    }
  };

  const formattedDisputeId = `#REC-${dispute.id.toString().padStart(4, '0')}`;
  const formattedRequestId = `#SRV-${dispute.serviceRequestId}`;

  return (
    <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_ACTIVE_JOBS_PATH}>
      <PageContainer className="space-y-6">
        <h1 className="sr-only">
          {isExpired ? 'El plazo de respuesta terminó' : `Presentar evidencias · Reclamo ${formattedDisputeId} · Servicio ${formattedRequestId}`}
        </h1>

        {/* Error Alert Banner: Client-Side Validation Error */}
        {!isExpired && hasAttemptedSubmit && hasValidationErrors && (
          <div className="mb-6 bg-brand-red-tint border border-brand-red/30 rounded-card p-5 text-left flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-brand-red shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-brand-red">
                Revisá tus evidencias
              </h4>
              <p className="text-xs text-brand-red mt-0.5">
                Hay campos que superan el límite o una foto no válida. Tu respuesta todavía no se envió.
              </p>
            </div>
          </div>
        )}

        {/* Server Submit Error */}
        {submitError && (
          <div className="mb-6 bg-brand-red-tint border border-brand-red/30 rounded-card p-4 text-left text-xs text-brand-red">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Form Column */}
          <div className="lg:col-span-2 space-y-6">
            {isExpired ? (
              <DisputeExpiredNoticeCard
                onBackToJobs={() => navigate(PROFESSIONAL_ACTIVE_JOBS_PATH)}
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* 1. Tu descargo */}
                <div className="bg-white border border-brand-line rounded-card p-6 shadow-sm text-left">
                  <h3 className="text-base font-bold text-brand-ink mb-1">
                    1. Tu descargo *
                  </h3>
                  <p className="text-xs text-brand-muted mb-3">
                    Describí lo realizado y respondé al motivo del reclamo.
                  </p>
                  <textarea
                    rows={4}
                    value={descargo}
                    onChange={(e) => setDescargo(e.target.value)}
                    placeholder="Escribí tu versión de lo ocurrido..."
                    className={`w-full p-3.5 text-xs rounded-card border bg-brand-ice text-brand-ink placeholder-brand-muted focus:outline-none focus:ring-2 transition ${
                      isDescargoOverLimit
                        ? 'border-brand-red/30 focus:ring-red-200 bg-brand-red-tint'
                        : 'border-brand-line focus:ring-blue-100 focus:border-blue-400'
                    }`}
                  />
                  <div
                    className={`text-[11px] font-medium text-right mt-1 ${
                      isDescargoOverLimit ? 'text-brand-red' : 'text-brand-muted'
                    }`}
                  >
                    {descargo.trim().length} / {MAX_DESCARGO_CHARS} caracteres
                  </div>

                  {hasAttemptedSubmit && isDescargoEmpty && (
                    <div className="mt-2 text-xs text-brand-red font-semibold">
                      El descargo es obligatorio. Contanos tu versión de lo ocurrido.
                    </div>
                  )}

                  {isDescargoOverLimit && (
                    <div className="mt-2 p-3 bg-brand-red-tint border border-brand-red/30 rounded-card text-xs text-brand-red font-medium">
                      El texto ingresado supera el límite permitido. Reducí el descargo a un máximo de {MAX_DESCARGO_CHARS} caracteres.
                    </div>
                  )}
                </div>

                {/* 2. Fotos previas y posteriores * */}
                <div className="bg-white border border-brand-line rounded-card p-6 shadow-sm text-left">
                  <h3 className="text-base font-bold text-brand-ink mb-1">
                    2. Fotos previas y posteriores *
                  </h3>
                  <p className="text-xs text-brand-muted mb-4">
                    De 1 a 10 fotos • Hasta 5 MB por archivo
                  </p>

                  <DisputeEvidencePhotoUploader
                    files={evidenceFiles}
                    onFilesChange={setEvidenceFiles}
                    maxFiles={10}
                    maxSizeMB={5}
                  />

                  {hasAttemptedSubmit && hasZeroValidFiles && (
                    <div className="mt-3 text-xs text-brand-red font-semibold">
                      0 fotos válidas. Adjuntá al menos una foto.
                    </div>
                  )}
                </div>

                {/* 3. Registros de chat */}
                <div className="bg-white border border-brand-line rounded-card p-6 shadow-sm text-left">
                  <h3 className="text-base font-bold text-brand-ink mb-1">
                    3. Registros de chat
                  </h3>
                  <DisputeChatLogSection
                    value={chatLog}
                    onChange={setChatLog}
                    file={chatFile}
                    onFileChange={setChatFile}
                    maxChars={MAX_CHAT_CHARS}
                  />
                </div>

                {/* Actions */}
                <div className="space-y-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 rounded-card font-semibold text-sm text-white bg-brand-blue hover:bg-brand-blue-dark shadow-sm transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Clock className="w-4 h-4 animate-spin" />}
                    Enviar evidencias
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    disabled={isSubmitting}
                    className="w-full py-3 px-6 rounded-card font-semibold text-xs text-brand-muted border border-brand-line hover:bg-brand-ice transition"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right Sidebar */}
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
