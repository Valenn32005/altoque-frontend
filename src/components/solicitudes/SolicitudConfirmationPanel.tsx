import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye, Info, Clock, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import type { ServiceRequestStatus } from '../../types/solicitud';
import { SolicitudPaymentCard } from './SolicitudPaymentCard';
import { DisputeProtectedPaymentCard } from '../disputes/DisputeProtectedPaymentCard';

export interface SolicitudConfirmationPanelProps {
  readonly status: ServiceRequestStatus;
  readonly confirmationCode: string | null;
  readonly claimInitiated: boolean;
  readonly professionalName: string;
  readonly onOpenClaimModal: () => void;
  readonly onViewClaim?: () => void;
  /** US 13: pago asociado (null/ausente si la solicitud no tiene pago). */
  readonly paymentId?: number | null;
  /** US 14: Elegibilidad y plazos de reclamo */
  readonly hoursRemaining?: number | null;
  readonly minutesRemaining?: number | null;
  readonly formattedDeadline?: string | null;
  readonly isDisputeExpired?: boolean;
}

/** Copia al portapapeles; si la API moderna no está disponible usa el método clásico. */
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Se prueba el método clásico más abajo.
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

export function SolicitudConfirmationPanel({
  status,
  confirmationCode,
  claimInitiated,
  professionalName,
  onOpenClaimModal,
  onViewClaim,
  paymentId = null,
  hoursRemaining = null,
  minutesRemaining = null,
  formattedDeadline = null,
  isDisputeExpired = false,
}: SolicitudConfirmationPanelProps) {
  const isCompleted = status === 'COMPLETED';
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    },
    [],
  );

  const handleCopy = async (): Promise<void> => {
    if (confirmationCode === null) {
      return;
    }
    const copied = await copyToClipboard(confirmationCode);
    setCopyState(copied ? 'copied' : 'error');
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = setTimeout(() => setCopyState('idle'), 2500);
  };

  return (
    <aside className="space-y-6" aria-label="Confirmación y estado del servicio">
      {/* Tarjeta superior: Estado y código de confirmación */}
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-brand-ink">Estado del trabajo</h2>
          {claimInitiated ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-warning-tint px-3 py-1 text-xs font-semibold text-brand-warning-ink border border-brand-warning-line/60">
              <AlertCircle className="h-3.5 w-3.5 text-brand-warning" />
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

            <div className="mt-5 rounded-card bg-brand-ice p-6 text-center">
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

            <div className="mt-4 rounded-card bg-brand-green-tint/80 border border-brand-green/80 p-6 text-center">
              <p
                className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.25em] text-brand-green-dark"
                data-testid="confirmation-code-display"
              >
                {confirmationCode ?? '------'}
              </p>
              <p className="mt-2 text-xs font-medium text-brand-green-dark">
                Código único de este servicio
              </p>
              {confirmationCode !== null && (
                <div className="mt-4 flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    data-testid="copy-confirmation-code"
                    className="inline-flex items-center gap-2 rounded-full border border-brand-green bg-white px-4 py-1.5 text-xs font-bold text-brand-green-dark transition hover:bg-brand-green-tint focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green"
                  >
                    {copyState === 'copied' ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    {copyState === 'copied' ? 'Código copiado' : 'Copiar código'}
                  </button>
                  <span role="status" className="min-h-[1rem] text-xs font-medium">
                    {copyState === 'copied' && (
                      <span className="text-brand-green-dark">Ya lo podés pegar donde lo necesites.</span>
                    )}
                    {copyState === 'error' && (
                      <span className="text-brand-red">No se pudo copiar. Seleccionalo y copialo a mano.</span>
                    )}
                  </span>
                </div>
              )}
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

      {/* US 13: estado del pago */}
      <SolicitudPaymentCard paymentId={paymentId} />

      {/* US 14: Protección de pago garantizada */}
      <DisputeProtectedPaymentCard />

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
                className="w-full rounded-card py-2.5 text-sm font-semibold"
                onClick={onViewClaim}
              >
                Ver reclamo
              </Button>
            </div>
          </div>
        ) : isDisputeExpired ? (
          <div>
            <div className="rounded-card bg-brand-warning-tint/60 border border-brand-warning-line p-4 text-xs">
              <p className="font-bold text-brand-warning-ink">El plazo para reclamar terminó</p>
              <p className="mt-1 text-brand-muted">
                Pasaron más de 48 h desde que marcaste el servicio como realizado.
                {formattedDeadline ? ` El plazo venció el ${formattedDeadline}.` : ''}
              </p>
            </div>
            <div className="mt-5">
              <Button
                variant="outline"
                className="w-full rounded-card py-2.5 text-sm font-semibold opacity-50 cursor-not-allowed"
                disabled
              >
                Iniciar reclamo
              </Button>
            </div>
          </div>
        ) : isCompleted ? (
          <div>
            <div className="rounded-card bg-brand-green-tint/60 border border-brand-green/40 p-4 text-xs">
              <p className="font-bold text-brand-green-dark">Todavía podés iniciar un reclamo</p>
              <p className="mt-1 text-brand-muted">
                {hoursRemaining !== null ? (
                  <>
                    Te quedan {hoursRemaining} h {minutesRemaining !== null ? `${minutesRemaining} min` : ''}.
                  </>
                ) : (
                  'Plazo vigente de reclamo (48 h).'
                )}{' '}
                {formattedDeadline ? `Podés reclamar hasta el ${formattedDeadline}.` : ''}
              </p>
            </div>
            <div className="mt-5">
              <Button
                variant="brand"
                className="w-full rounded-card py-2.5 text-sm font-semibold"
                onClick={onOpenClaimModal}
              >
                Iniciar reclamo
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <div className="rounded-card bg-brand-green-tint/40 border border-brand-green/20 p-4 text-xs">
              <p className="font-bold text-brand-green-dark">¿Necesitás ayuda con este servicio?</p>
              <p className="mt-1 text-brand-muted">
                Podés solicitar la revisión de un mediador mientras el servicio esté Pendiente.
              </p>
            </div>
            <div className="mt-5">
              <Button
                variant="brand"
                className="w-full rounded-card py-2.5 text-sm font-semibold"
                onClick={onOpenClaimModal}
              >
                Iniciar reclamo
              </Button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
