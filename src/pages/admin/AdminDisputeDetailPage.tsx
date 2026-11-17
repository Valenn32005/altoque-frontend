import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { adminService } from '../../services/adminService';
import { toMediaSrc } from '../../utils/mediaUrl';
import type {
  AdminDisputeDetail,
  AdminDisputeEvidence,
  AdminDisputeResolution,
} from '../../types/admin';
import { ADMIN_DISPUTES_PATH } from '../../constants/routes';
import { DISPUTE_REASON_LABELS, DISPUTE_STATUS_LABELS } from './AdminDisputesPage';
import { ProBadge } from '../../components/plans/ProBadge';

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });
const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
});

const RESOLUTION_LABELS: Record<AdminDisputeResolution, string> = {
  PAY_PROFESSIONAL: 'Rechazado: se liberó el pago al profesional',
  REFUND_CLIENT: 'Aceptado: se reembolsó el pago al cliente',
};

function EvidenceGrid({ items }: { readonly items: readonly AdminDisputeEvidence[] }) {
  if (items.length === 0) {
    return <p className="text-xs text-brand-muted">Sin fotos adjuntas.</p>;
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <a
          key={item.id}
          href={toMediaSrc(item.fileUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="block overflow-hidden rounded-card border border-brand-line bg-white"
        >
          <img src={toMediaSrc(item.fileUrl)} alt={item.fileName} className="h-24 w-full object-cover" />
          <span className="block truncate px-2 py-1 text-xs text-brand-muted">{item.fileName}</span>
        </a>
      ))}
    </div>
  );
}

export function AdminDisputeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const disputeId = Number(id);
  const [dispute, setDispute] = useState<AdminDisputeDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pending, setPending] = useState<AdminDisputeResolution | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setDispute(await adminService.getDispute(disputeId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el reclamo.');
    } finally {
      setIsLoading(false);
    }
  }, [disputeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const closeModal = () => {
    setPending(null);
    setNote('');
    setModalError(null);
  };

  const confirmResolution = async () => {
    if (pending === null) return;
    setIsSubmitting(true);
    setModalError(null);
    try {
      setDispute(await adminService.resolveDispute(disputeId, pending, note));
      closeModal();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'No se pudo resolver el reclamo.');
      // Si el servidor llegó a resolverlo, el detalle refleja el estado real y el modal se cierra.
      try {
        const fresh = await adminService.getDispute(disputeId);
        setDispute(fresh);
        if (fresh.status === 'RESOLVED') closeModal();
      } catch {
        // Se conserva el error de la resolución.
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <section aria-label="Detalle del reclamo" className="space-y-5">
        <Link to={ADMIN_DISPUTES_PATH} className="text-sm font-semibold text-brand-blue hover:underline">
          ← Volver a reclamos
        </Link>

        {error && (
          <div role="alert" className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm text-brand-red">
            {error}
          </div>
        )}

        {isLoading && <p role="status" className="py-10 text-center text-sm text-brand-muted">Cargando reclamo…</p>}

        {dispute && (
          <>
            <header>
              <h1 className="font-heading text-2xl font-extrabold text-brand-ink">{dispute.serviceTitle}</h1>
              <p className="mt-0.5 text-xs text-brand-muted">
                Reclamo #REC-{String(dispute.id).padStart(4, '0')} · Servicio #SRV-{dispute.serviceRequestId} ·{' '}
                {DISPUTE_STATUS_LABELS[dispute.status]} · Abierto el {dateFormatter.format(new Date(dispute.createdAt))}
              </p>
            </header>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="space-y-5 lg:col-span-2">
                <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-bold text-brand-ink">Reclamo de {dispute.clientName} (cliente)</h2>
                  <p className="mt-1 text-xs font-semibold text-brand-muted">
                    Motivo: {DISPUTE_REASON_LABELS[dispute.reason] ?? dispute.reason}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-sm text-brand-ink">{dispute.clientDescription}</p>
                  <div className="mt-4">
                    <EvidenceGrid items={dispute.clientEvidences} />
                  </div>
                </article>

                <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
                  <h2 className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand-ink">
                    Descargo de {dispute.professionalName ?? 'el profesional'}
                    <ProBadge badge={dispute.professionalPlanBadge} />
                  </h2>
                  {dispute.professionalResponse ? (
                    <>
                      <p className="mt-1 text-xs text-brand-muted">
                        Enviado el {dateFormatter.format(new Date(dispute.professionalResponse.createdAt))}
                      </p>
                      <p className="mt-3 whitespace-pre-wrap text-sm text-brand-ink">
                        {dispute.professionalResponse.statement}
                      </p>
                      <div className="mt-4">
                        <EvidenceGrid items={dispute.professionalResponse.evidences} />
                      </div>
                      {dispute.professionalResponse.chatLog && (
                        <details className="mt-4 rounded-card border border-brand-line bg-brand-ice p-3">
                          <summary className="cursor-pointer text-xs font-semibold text-brand-ink">
                            Registro de chat adjunto
                          </summary>
                          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-brand-ink">
                            {dispute.professionalResponse.chatLog}
                          </pre>
                        </details>
                      )}
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-brand-muted">
                      El profesional no presentó descargo. Plazo: hasta el{' '}
                      {dateFormatter.format(new Date(dispute.responseDeadline))}.
                    </p>
                  )}
                </article>
              </div>

              <aside className="space-y-5">
                <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
                  <h2 className="text-sm font-bold text-brand-ink">Pago retenido</h2>
                  <p className="mt-2 text-2xl font-extrabold text-brand-ink">
                    {dispute.retainedAmount != null ? currencyFormatter.format(dispute.retainedAmount) : '—'}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">Estado del pago: {dispute.paymentStatus ?? 'sin pago'}</p>
                </article>

                {dispute.status === 'RESOLVED' ? (
                  <article className="rounded-card border border-brand-green/40 bg-brand-green-tint p-5 text-sm">
                    <h2 className="font-bold text-brand-green-dark">Reclamo resuelto</h2>
                    {dispute.resolution && <p className="mt-1">{RESOLUTION_LABELS[dispute.resolution]}</p>}
                    {dispute.resolutionNote && <p className="mt-1 text-brand-muted">Nota: {dispute.resolutionNote}</p>}
                    {dispute.resolvedAt && (
                      <p className="mt-1 text-xs text-brand-muted">
                        {dateFormatter.format(new Date(dispute.resolvedAt))}
                      </p>
                    )}
                  </article>
                ) : (
                  <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
                    <h2 className="text-sm font-bold text-brand-ink">Resolver reclamo</h2>
                    {dispute.canResolve ? (
                      <div className="mt-3 space-y-2">
                        <Button type="button" variant="outline" className="w-full" onClick={() => setPending('REFUND_CLIENT')}>
                          Aceptar reclamo: reembolsar al cliente
                        </Button>
                        <Button type="button" variant="outline" className="w-full" onClick={() => setPending('PAY_PROFESSIONAL')}>
                          Rechazar reclamo: pagar al profesional
                        </Button>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-brand-muted">
                        Se puede resolver cuando el profesional presente su descargo o venza el plazo de 72 h.
                      </p>
                    )}
                  </article>
                )}
              </aside>
            </div>

            {pending && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Confirmar resolución"
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
              >
                <div className="w-full max-w-md space-y-4 rounded-card bg-white p-6 shadow-xl">
                  <h2 className="font-heading text-lg font-bold text-brand-ink">
                    {pending === 'REFUND_CLIENT' ? 'Reembolsar al cliente' : 'Pagar al profesional'}
                  </h2>
                  <p className="text-sm text-brand-muted">
                    {pending === 'REFUND_CLIENT'
                      ? 'Se devuelve el pago retenido al cliente.'
                      : 'Se libera el pago retenido al profesional.'}{' '}
                    Esta acción no se puede deshacer y se avisa a ambas partes.
                  </p>
                  <label className="block text-xs font-semibold text-brand-ink">
                    Nota para las partes (opcional)
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={255}
                      rows={3}
                      className="mt-1 w-full rounded-card border border-brand-line p-2 text-sm font-normal"
                    />
                  </label>
                  {modalError && (
                    <p role="alert" className="rounded-card bg-brand-red-tint p-2 text-xs text-brand-red">
                      {modalError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" disabled={isSubmitting} onClick={closeModal}>
                      Cancelar
                    </Button>
                    <Button type="button" disabled={isSubmitting} onClick={() => void confirmResolution()}>
                      {isSubmitting ? 'Procesando…' : 'Confirmar'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </AdminLayout>
  );
}
