import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { Button } from '../../components/ui/Button';
import { adminService } from '../../services/adminService';
import type { AdminIdentityDetail, AdminIdentityImageInfo } from '../../types/admin';
import { ADMIN_IDENTITY_PATH } from '../../constants/routes';
import { IDENTITY_STATUS_LABELS } from './AdminIdentityVerificationsPage';
import { ProBadge } from '../../components/plans/ProBadge';

const dateFormatter = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });

const IMAGE_LABELS: Record<AdminIdentityImageInfo['kind'], string> = {
  DNI_FRONT: 'Frente del DNI',
  DNI_BACK: 'Dorso del DNI',
  SELFIE: 'Selfie con gesto',
};

const OUTCOME_LABELS: Record<string, string> = {
  VERIFIED: 'Verificado',
  FAILED: 'Error de captura',
  PENDING_REVIEW: 'Derivado a revisión',
};

function yesNo(value: boolean | null): string {
  return value === null ? '—' : value ? 'Sí' : 'No';
}

/** Imagen retenida: se descarga con el token del admin y se muestra como blob. */
function RetainedImage({ id, kind }: { readonly id: number; readonly kind: AdminIdentityImageInfo['kind'] }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    adminService
      .getIdentityImageBlob(id, kind)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, kind]);

  return (
    <figure className="overflow-hidden rounded-card border border-brand-line bg-white">
      {src ? (
        <a href={src} target="_blank" rel="noopener noreferrer">
          <img src={src} alt={IMAGE_LABELS[kind]} className="h-48 w-full object-contain bg-brand-ice" />
        </a>
      ) : (
        <div className="flex h-48 items-center justify-center bg-brand-ice text-xs text-brand-muted">
          {failed ? 'No se pudo cargar la imagen' : 'Cargando…'}
        </div>
      )}
      <figcaption className="px-3 py-2 text-xs font-semibold text-brand-ink">{IMAGE_LABELS[kind]}</figcaption>
    </figure>
  );
}

export function AdminIdentityVerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const verificationId = Number(id);
  const [detail, setDetail] = useState<AdminIdentityDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [pending, setPending] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setDetail(await adminService.getIdentityVerification(verificationId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la verificación.');
    } finally {
      setIsLoading(false);
    }
  }, [verificationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const closeModal = () => {
    setPending(null);
    setNotes('');
    setModalError(null);
  };

  const confirm = async () => {
    if (pending === null) return;
    setIsSubmitting(true);
    setModalError(null);
    try {
      await adminService.resolveIdentityVerification(verificationId, pending, notes);
      closeModal();
      await load();
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'No se pudo resolver la verificación.');
      try {
        const fresh = await adminService.getIdentityVerification(verificationId);
        setDetail(fresh);
        if (fresh.status !== 'PENDIENTE_DE_REVISION') closeModal();
      } catch {
        // Se conserva el error de la resolución.
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPending = detail?.status === 'PENDIENTE_DE_REVISION';
  // Las imágenes solo existen mientras la solicitud está pendiente; se toman del último intento.
  const imageKinds = detail?.attempts.find((a) => a.images.length > 0)?.images.map((i) => i.kind) ?? [];

  return (
    <AdminLayout>
      <section aria-label="Detalle de la verificación" className="space-y-5">
        <Link to={ADMIN_IDENTITY_PATH} className="text-sm font-semibold text-brand-blue hover:underline">
          ← Volver a verificaciones
        </Link>

        {error && (
          <div role="alert" className="rounded-card border border-brand-red/30 bg-brand-red-tint p-4 text-sm text-brand-red">
            {error}
          </div>
        )}
        {isLoading && !detail && <p role="status" className="py-10 text-center text-sm text-brand-muted">Cargando…</p>}

        {detail && (
          <>
            <header>
              <h1 className="flex flex-wrap items-center gap-3 font-heading text-2xl font-extrabold text-brand-ink">
                {detail.fullName}
                <ProBadge badge={detail.planBadge} />
              </h1>
              <p className="mt-0.5 text-xs text-brand-muted">
                DNI {detail.dniMasked ?? '—'} · {IDENTITY_STATUS_LABELS[detail.status]} · {detail.attemptsUsed}{' '}
                {detail.attemptsUsed === 1 ? 'intento' : 'intentos'} · Solicitada el{' '}
                {dateFormatter.format(new Date(detail.createdAt))}
              </p>
            </header>

            {isPending && imageKinds.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-3">
                {imageKinds.map((kind) => (
                  <RetainedImage key={kind} id={detail.id} kind={kind} />
                ))}
              </div>
            )}

            <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-brand-ink">Intentos</h2>
              <ul className="mt-3 space-y-3">
                {detail.attempts.map((attempt) => (
                  <li key={attempt.id} className="rounded-card border border-brand-line p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-brand-ink">
                        {OUTCOME_LABELS[attempt.outcome] ?? attempt.outcome}
                      </span>
                      <span className="text-xs text-brand-muted">{dateFormatter.format(new Date(attempt.createdAt))}</span>
                    </div>
                    <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-brand-muted sm:grid-cols-4">
                      <div>DNI coincide: {yesNo(attempt.dniMatch)}</div>
                      <div>Rostro coincide: {yesNo(attempt.faceMatch)}</div>
                      <div>Gesto correcto: {yesNo(attempt.gestureMatch)}</div>
                      <div>Imágenes nítidas: {yesNo(attempt.sharpnessValid)}</div>
                      <div>
                        Similitud: {attempt.faceSimilarity != null ? attempt.faceSimilarity.toFixed(2) : '—'}
                      </div>
                    </dl>
                    {attempt.failureReason && <p className="mt-2 text-xs text-brand-ink">{attempt.failureReason}</p>}
                  </li>
                ))}
              </ul>
            </article>

            {isPending ? (
              <article className="rounded-card border border-brand-line bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-brand-ink">Resolver verificación</h2>
                <p className="mt-1 text-xs text-brand-muted">
                  Compará el rostro del DNI con la selfie y que el número coincida. Al resolver se borran las imágenes y se avisa al profesional.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="button" onClick={() => setPending('APPROVED')}>Aprobar identidad</Button>
                  <Button type="button" variant="outline" onClick={() => setPending('REJECTED')}>Rechazar</Button>
                </div>
              </article>
            ) : (
              detail.resolvedAt && (
                <article className="rounded-card border border-brand-line bg-brand-ice p-5 text-sm">
                  <h2 className="font-bold text-brand-ink">Resuelta</h2>
                  <p className="mt-1 text-xs text-brand-muted">
                    {dateFormatter.format(new Date(detail.resolvedAt))}
                    {detail.resolutionOrigin ? ` · ${detail.resolutionOrigin.toLowerCase()}` : ''}
                  </p>
                  {detail.resolutionNotes && <p className="mt-1">Nota: {detail.resolutionNotes}</p>}
                </article>
              )
            )}

            {pending && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Confirmar resolución"
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
              >
                <div className="w-full max-w-md space-y-4 rounded-card bg-white p-6 shadow-xl">
                  <h2 className="font-heading text-lg font-bold text-brand-ink">
                    {pending === 'APPROVED' ? 'Aprobar identidad' : 'Rechazar verificación'}
                  </h2>
                  <p className="text-sm text-brand-muted">
                    {pending === 'APPROVED'
                      ? 'El profesional quedará como identidad verificada.'
                      : 'El profesional vuelve a quedar sin verificar y puede intentar de nuevo.'}
                  </p>
                  <label className="block text-xs font-semibold text-brand-ink">
                    Nota para el profesional (opcional)
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      maxLength={500}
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
                    <Button type="button" variant="outline" disabled={isSubmitting} onClick={closeModal}>Cancelar</Button>
                    <Button type="button" disabled={isSubmitting} onClick={() => void confirm()}>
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
