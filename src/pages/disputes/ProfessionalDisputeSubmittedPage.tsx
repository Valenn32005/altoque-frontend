import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProfessionalDispute } from '../../hooks/useProfessionalDispute';
import { DisputeRetainedPaymentCard } from '../../components/disputes/DisputeRetainedPaymentCard';
import { DisputeImpartialReviewCard } from '../../components/disputes/DisputeImpartialReviewCard';
import { DisputeSubmittedSummaryCard } from '../../components/disputes/DisputeSubmittedSummaryCard';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageContainer } from '../../components/ui/PageContainer';
import { PROFESSIONAL_ACTIVE_JOBS_PATH } from '../../constants/routes';
import { CheckCircle, Clock, AlertTriangle } from 'lucide-react';

export const ProfessionalDisputeSubmittedPage: React.FC = () => {
  const { disputeId } = useParams<{ disputeId: string }>();
  const navigate = useNavigate();
  const numericDisputeId = disputeId ? parseInt(disputeId, 10) : undefined;

  const { dispute, isLoading, error } = useProfessionalDispute(numericDisputeId);

  if (isLoading) {
    return (
      <DashboardLayout variant="professional" backFallbackPath={PROFESSIONAL_ACTIVE_JOBS_PATH}>
        <div className="flex min-h-[40vh] items-center justify-center p-6">
          <div className="flex items-center gap-3 text-sm font-medium text-brand-muted">
            <Clock className="h-5 w-5 animate-spin text-brand-blue" />
            Cargando confirmación...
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
            <h2 className="mb-2 text-lg font-bold text-brand-ink">No se pudo cargar la confirmación</h2>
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

  const response = dispute.professionalResponse;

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
        <h1 className="sr-only">Descargo enviado</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-brand-line rounded-card p-6 sm:p-7 shadow-sm text-left">
              {/* Green Check Status */}
              <div className="flex items-center gap-2 text-green-700 font-bold text-lg mb-1">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <span>Recibimos tus evidencias</span>
              </div>
              <div className="text-xs text-brand-muted mb-6">
                Enviado el {formatDate(response?.submittedAt || new Date().toISOString())} h
              </div>

              {/* Summary */}
              {response ? (
                <DisputeSubmittedSummaryCard response={response} />
              ) : (
                <div className="text-xs text-brand-muted italic py-2">
                  Tus evidencias fueron registradas correctamente.
                </div>
              )}
            </div>

            {/* In Review Banner */}
            <div className="bg-brand-blue-tint border border-brand-blue/20 rounded-card p-5 text-left">
              <h4 className="text-sm font-bold text-brand-ink mb-1">
                En revisión por el mediador
              </h4>
              <p className="text-xs text-brand-muted leading-relaxed">
                La disputa sigue abierta hasta su resolución. Te avisaremos cuando haya una decisión.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(PROFESSIONAL_ACTIVE_JOBS_PATH)}
              className="w-full py-3.5 px-6 rounded-card font-semibold text-sm text-brand-blue border border-brand-blue hover:bg-brand-blue-tint transition active:scale-[0.99]"
            >
              Ir a mis trabajos
            </button>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Enviado a tiempo Card */}
            <div className="bg-brand-blue-tint border border-brand-blue/20 rounded-card p-5 shadow-sm text-left">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-blue mb-1">
                Tiempo para responder
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-brand-blue tracking-tight my-2">
                Enviado a tiempo
              </div>
              <p className="text-xs text-brand-muted font-medium">
                Máximo: 72 h desde la apertura.
              </p>
              <div className="mt-3 pt-3 border-t border-brand-blue/20 text-[11px] text-brand-muted space-y-0.5">
                <div>Apertura: {formatDate(dispute.createdAt)} h</div>
                <div>Vencimiento: {formatDate(dispute.deadlineAt)} h</div>
              </div>
            </div>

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
