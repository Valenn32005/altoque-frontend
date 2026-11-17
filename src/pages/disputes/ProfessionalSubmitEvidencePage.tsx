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
import {
  PROFESSIONAL_ACTIVE_JOBS_PATH,
  professionalDisputeConfirmationPath,
} from '../../constants/routes';
import type { LocalDisputeEvidenceFile } from '../../types/dispute';
import { ArrowLeft, Clock, AlertTriangle, AlertCircle } from 'lucide-react';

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

  const isExpired = dispute.isExpired || countdown.isExpired;

  // Evita respuestas duplicadas (US 15 · 05): si ya hay un descargo, se
  // muestra el resumen en lugar del formulario.
  if (dispute.professionalResponse) {
    return <Navigate to={professionalDisputeConfirmationPath(dispute.id)} replace />;
  }

  // Validaciones
  const validFiles = evidenceFiles.filter((f) => f.isValid);
  const invalidFiles = evidenceFiles.filter((f) => !f.isValid);
  const isDescargoOverLimit = descargo.length > MAX_DESCARGO_CHARS;
  const isChatOverLimit = chatLog.length > MAX_CHAT_CHARS;
  const hasZeroValidFiles = validFiles.length === 0;

  const hasValidationErrors =
    isDescargoOverLimit ||
    isChatOverLimit ||
    hasZeroValidFiles ||
    invalidFiles.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired) return;

    setHasAttemptedSubmit(true);
    setSubmitError(null);

    if (hasValidationErrors) {
      return;
    }

    try {
      await submitEvidence({
        descargo,
        photos: validFiles.map((f) => f.file),
        chatLog: chatLog.trim() || undefined,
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
      <div className="mx-auto max-w-5xl">
        {/* Breadcrumbs */}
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

        {/* Title */}
        <div className="mb-6 text-left">
          {isExpired ? (
            <>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                El plazo de respuesta terminó
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                La disputa continúa en revisión automática / administrador.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Presentar evidencias
              </h1>
              <p className="text-xs text-gray-500 mt-1">
                Reclamo {formattedDisputeId} • Servicio {formattedRequestId} • {dispute.serviceTitle}
              </p>
            </>
          )}
        </div>

        {/* Error Alert Banner: Client-Side Validation Error */}
        {!isExpired && hasAttemptedSubmit && hasValidationErrors && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-5 text-left flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-red-800">
                Revisá tus evidencias
              </h4>
              <p className="text-xs text-red-700 mt-0.5">
                Hay campos que superan el límite o una foto no válida. Tu respuesta todavía no se envió.
              </p>
            </div>
          </div>
        )}

        {/* Server Submit Error */}
        {submitError && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-4 text-left text-xs text-red-700">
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
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm text-left">
                  <h3 className="text-base font-bold text-gray-900 mb-1">
                    1. Tu descargo
                  </h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Describí lo realizado y respondé al motivo del reclamo.
                  </p>
                  <textarea
                    rows={4}
                    value={descargo}
                    onChange={(e) => setDescargo(e.target.value)}
                    placeholder="Escribí tu versión de lo ocurrido..."
                    className={`w-full p-3.5 text-xs rounded-xl border bg-gray-50/50 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 transition ${
                      isDescargoOverLimit
                        ? 'border-red-300 focus:ring-red-200 bg-red-50/20'
                        : 'border-gray-200 focus:ring-blue-100 focus:border-blue-400'
                    }`}
                  />
                  <div
                    className={`text-[11px] font-medium text-right mt-1 ${
                      isDescargoOverLimit ? 'text-red-600' : 'text-gray-400'
                    }`}
                  >
                    {descargo.length} / {MAX_DESCARGO_CHARS} caracteres
                  </div>

                  {isDescargoOverLimit && (
                    <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                      El texto ingresado supera el límite permitido. Reducí el descargo a un máximo de {MAX_DESCARGO_CHARS} caracteres.
                    </div>
                  )}
                </div>

                {/* 2. Fotos previas y posteriores * */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm text-left">
                  <h3 className="text-base font-bold text-gray-900 mb-1">
                    2. Fotos previas y posteriores *
                  </h3>
                  <p className="text-xs text-gray-500 mb-4">
                    De 1 a 10 fotos • Hasta 5 MB por archivo
                  </p>

                  <DisputeEvidencePhotoUploader
                    files={evidenceFiles}
                    onFilesChange={setEvidenceFiles}
                    maxFiles={10}
                    maxSizeMB={5}
                  />

                  {hasAttemptedSubmit && hasZeroValidFiles && (
                    <div className="mt-3 text-xs text-red-600 font-semibold">
                      0 fotos válidas. Adjuntá al menos una foto.
                    </div>
                  )}
                </div>

                {/* 3. Registros de chat */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm text-left">
                  <h3 className="text-base font-bold text-gray-900 mb-1">
                    3. Registros de chat
                  </h3>
                  <DisputeChatLogSection
                    value={chatLog}
                    onChange={setChatLog}
                    maxChars={MAX_CHAT_CHARS}
                  />
                </div>

                {/* Actions */}
                <div className="space-y-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Clock className="w-4 h-4 animate-spin" />}
                    Enviar evidencias
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    disabled={isSubmitting}
                    className="w-full py-3 px-6 rounded-xl font-semibold text-xs text-gray-600 border border-gray-200 hover:bg-gray-50 transition"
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
      </div>
    </DashboardLayout>
  );
};
