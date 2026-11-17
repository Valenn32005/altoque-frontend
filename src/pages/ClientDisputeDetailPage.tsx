import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { PageContainer } from '../components/ui/PageContainer';
import { DisputeServiceSummary } from '../components/disputes/DisputeServiceSummary';
import { DisputeNextStepsCard } from '../components/disputes/DisputeNextStepsCard';
import { disputeService } from '../services/disputeService';
import { useClientSolicitudDetail } from '../hooks/useClientSolicitudDetail';
import type { JobDisputeDetail } from '../types/dispute';
import { DISPUTE_REASONS } from '../types/dispute';

export function ClientDisputeDetailPage() {
  const { id, disputeId } = useParams<{ id: string; disputeId: string }>();
  const requestId = Number(id);
  const parsedDisputeId = Number(disputeId);
  const navigate = useNavigate();

  const { solicitud, acceptedQuotation } = useClientSolicitudDetail(requestId);
  const [dispute, setDispute] = useState<JobDisputeDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchDispute = async () => {
      try {
        const data = await disputeService.getDisputeDetail(parsedDisputeId || 87);
        if (isMounted) setDispute(data);
      } catch {
        // Fallback local mock
        if (isMounted) {
          setDispute({
            id: parsedDisputeId || 87,
            serviceRequestId: requestId,
            clientUserId: 1,
            clientName: 'Valentina Acosta',
            professionalId: 2,
            professionalName: 'Nicolás Herrera',
            reason: 'POOR_QUALITY',
            description: 'El problema continúa',
            status: 'OPEN',
            serviceStatus: 'IN_DISPUTE',
            paymentStatus: 'PENDING_RELEASE',
            photos: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void fetchDispute();
    return () => {
      isMounted = false;
    };
  }, [parsedDisputeId, requestId]);

  const handleBackToService = () => {
    navigate(`/solicitudes/${requestId}`);
  };

  const serviceTitle = solicitud?.title ?? 'Reparación de pérdida en cocina';
  const categoryName = solicitud?.tradeName ?? 'Plomería';
  const professionalName = acceptedQuotation?.professionalName ?? 'Nicolás Herrera';
  const address = solicitud?.serviceAddressNormalized ?? solicitud?.serviceLocation ?? 'Av. Cabildo 2450, Belgrano';
  const amount = acceptedQuotation?.amount ?? 45000;

  const reasonLabel =
    DISPUTE_REASONS.find((r) => r.code === dispute?.reason)?.label ??
    dispute?.reason ??
    'El problema continúa';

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
            Tu reclamo está en marcha
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Un mediador revisará lo ocurrido. Te avisaremos cuando haya novedades.
          </p>
        </div>

        {/* Grid de 2 columnas */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Tarjeta principal de estado */}
            <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-bold text-brand-green-dark">
                <Check className="h-4 w-4 text-brand-green" />
                <span>Reclamo iniciado</span>
              </div>

              <h2 className="mt-2 font-heading text-2xl font-extrabold text-brand-ink">
                En disputa
              </h2>

              <p className="mt-1 text-xs text-brand-muted">
                Reclamo #REC-{String(dispute?.id ?? parsedDisputeId ?? 87).padStart(4, '0')} · Servicio #SRV-{requestId}
              </p>

              <hr className="my-5 border-brand-line" />

              <div>
                <p className="text-xs font-bold text-brand-ink">
                  Motivo: {reasonLabel}
                </p>
                <p className="mt-1 text-xs text-brand-muted">
                  Se adjuntaron {dispute?.photos?.length || 2} fotos como evidencia.
                </p>
              </div>
            </div>

            {/* Aviso de retención de fondos */}
            <div className="rounded-card bg-brand-warning-tint/50 border border-brand-warning-line/60 p-4 text-xs">
              <p className="font-bold text-brand-warning-ink">Pendiente de Liberación</p>
              <p className="mt-1 text-brand-muted">
                $ {amount.toLocaleString('es-AR')} retenidos. El importe no se acredita al profesional ni se reembolsa hasta que el mediador resuelva.
              </p>
            </div>

            {/* Bloque Qué sigue */}
            <DisputeNextStepsCard />

            <div className="pt-2">
              <button
                type="button"
                onClick={handleBackToService}
                className="w-full rounded-card border border-brand-line bg-white py-3 text-sm font-bold text-brand-ink hover:bg-brand-ice transition-colors shadow-sm"
              >
                Volver al servicio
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
