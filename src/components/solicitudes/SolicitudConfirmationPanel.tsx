import { Eye, Info, Clock, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import type { ServiceRequestStatus } from '../../types/solicitud';
import { SolicitudPaymentCard } from './SolicitudPaymentCard';

export interface SolicitudConfirmationPanelProps {
  readonly status: ServiceRequestStatus;
  readonly confirmationCode: string | null;
  readonly claimInitiated: boolean;
  readonly professionalName: string;
  readonly onOpenClaimModal: () => void;
  readonly onViewClaim?: () => void;
  /** US 13: pago asociado (null/ausente si la solicitud no tiene pago). */
  readonly paymentId?: number | null;
}

export function SolicitudConfirmationPanel({
  status,
  confirmationCode,
  claimInitiated,
  professionalName,
  onOpenClaimModal,
  onViewClaim,
  paymentId = null,
}: SolicitudConfirmationPanelProps) {
  const isCompleted = status === 'COMPLETED';

  return (
    <aside className="space-y-6" aria-label="Confirmación y estado del servicio">
      {/* Tarjeta superior: Estado y código de confirmación */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-brand-ink">Estado del trabajo</h2>
          {claimInitiated ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200/60">
              <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
              En disputa
            </span>
          ) : isCompleted ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark border border-brand-green/60">
              Realizado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-green-tint px-3 py-1 text-xs font-semibold text-brand-green-dark border border-brand-green/60">
              <Clock className="h-3.5 w-3.5 text-brand-green" />
              Pendiente
            </span>
          )}
        </div>

        <hr className="my-5 border-brand-line" />

        {claimInitiated ? (
          <div>
            <h3 className="font-heading text-lg font-bold text-brand-ink">
              Confirmación no disponible
            </h3>
            <p className="mt-2 text-sm text-brand-muted">
              El trabajo no puede marcarse como realizado mientras la disputa esté abierta.
            </p>

            <div className="mt-5 rounded-2xl bg-brand-ice p-6 text-center">
              <p className="text-base font-bold text-brand-ink">
                Código de confirmación no disponible
              </p>
              <p className="mt-1 text-xs text-brand-muted">
                No compartas un código mientras el reclamo esté abierto.
              </p>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-brand-ink">
                Código de confirmación
              </h3>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-brand-green-dark">
              <Eye className="h-4 w-4 text-brand-green shrink-0" />
              <span>Solo vos podés verlo</span>
            </div>

            <div className="mt-4 rounded-2xl bg-brand-green-tint/80 border border-brand-green/80 p-6 text-center">
              <p
                className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.25em] text-brand-green-dark"
                data-testid="confirmation-code-display"
              >
                {confirmationCode ?? '------'}
              </p>
              <p className="mt-2 text-xs font-medium text-brand-green-dark">
                Código único de este servicio
              </p>
            </div>

            <div className="mt-4 flex items-start gap-2.5 text-xs text-brand-muted">
              <Info className="h-4 w-4 text-brand-muted shrink-0 mt-0.5" />
              <p>Compartilo con el profesional solo cuando el trabajo esté terminado y estés conforme</p>
            </div>

            <p className="mt-3 text-xs text-brand-muted">
              Al entregárselo, permitís que {professionalName} marque este trabajo como realizado.
            </p>
          </div>
        )}
      </div>

      {/* US 13: estado del pago y ventana de revisión de 48 hs */}
      <SolicitudPaymentCard paymentId={paymentId} />

      {/* Tarjeta inferior: Reclamo o información de disputa */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
        {claimInitiated ? (
          <div>
            <h3 className="font-heading text-base font-bold text-brand-ink">Tu reclamo</h3>
            <p className="mt-2 text-sm text-brand-muted">
              El reclamo quedó asociado a esta solicitud. Podés consultar el detalle desde acá.
            </p>
            <div className="mt-5">
              <Button
                variant="brand"
                className="w-full rounded-xl py-2.5 text-sm font-semibold"
                onClick={onViewClaim}
              >
                Ver reclamo
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="font-heading text-base font-bold text-brand-ink">¿No estás conforme?</h3>
            <p className="mt-2 text-sm text-brand-muted">
              No compartas el código de confirmación. Si hubo un problema con el trabajo, podés iniciar un reclamo.
            </p>
            <div className="mt-5">
              <Button
                variant="outline"
                className="w-full rounded-xl py-2.5 text-sm font-semibold"
                onClick={onOpenClaimModal}
                disabled={isCompleted}
                aria-describedby={isCompleted ? 'claim-coming-soon' : undefined}
              >
                Iniciar reclamo
              </Button>
              {isCompleted && (
                <p
                  id="claim-coming-soon"
                  data-testid="claim-coming-soon"
                  className="mt-2 text-center text-xs font-semibold text-amber-800"
                >
                  Próximamente: el reclamo durante la ventana de revisión estará disponible pronto.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
