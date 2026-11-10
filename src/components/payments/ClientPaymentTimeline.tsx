/**
 * Línea de tiempo del ciclo de los fondos de un pago (US 13): retenido, servicio realizado,
 * ventana de liberación y acreditado. Las fechas las informa el backend. Pantalla de cliente.
 */
import type { ClientPaymentDetail } from '../../types/payment';
import { formatDateTime } from '../../utils/paymentFormat';

export interface ClientPaymentTimelineProps {
  readonly payment: Pick<
    ClientPaymentDetail,
    'status' | 'retainedAt' | 'serviceCompletedAt' | 'releaseDueAt' | 'creditedAt'
  >;
}

interface TimelineStep {
  readonly key: string;
  readonly label: string;
  readonly detail: string;
  readonly date: string | null;
  readonly done: boolean;
}

function buildSteps(payment: ClientPaymentTimelineProps['payment']): readonly TimelineStep[] {
  const refunded = payment.status === 'REFUNDED';
  const credited = payment.status === 'CREDITED';

  return [
    {
      key: 'retained',
      label: 'Retenido',
      detail: 'Los fondos quedaron en custodia de AlToque al contratar.',
      date: payment.retainedAt,
      done: true,
    },
    {
      key: 'completed',
      label: 'Servicio realizado',
      detail: 'El profesional completó el trabajo.',
      date: payment.serviceCompletedAt,
      done: payment.serviceCompletedAt !== null,
    },
    {
      key: 'window',
      label: 'Ventana de liberación',
      detail: 'Plazo de 48 horas para revisar la conformidad del trabajo.',
      date: payment.releaseDueAt,
      done: credited || refunded || payment.status === 'PENDING_RELEASE',
    },
    refunded
      ? {
          key: 'final',
          label: 'Reembolsado',
          detail: 'Los fondos fueron devueltos al cliente.',
          date: null,
          done: true,
        }
      : {
          key: 'final',
          label: 'Acreditado',
          detail: 'Los fondos fueron transferidos al profesional.',
          date: payment.creditedAt,
          done: credited,
        },
  ];
}

export function ClientPaymentTimeline({ payment }: ClientPaymentTimelineProps) {
  const steps = buildSteps(payment);

  return (
    <ol aria-label="Ciclo del pago" data-testid="payment-timeline" className="space-y-4">
      {steps.map((step) => (
        <li
          key={step.key}
          data-testid={`timeline-step-${step.key}`}
          data-done={step.done}
          className="flex gap-3"
        >
          <span
            aria-hidden="true"
            className={`mt-1 h-3 w-3 flex-shrink-0 rounded-full ${
              step.done ? 'bg-brand-green' : 'border-2 border-brand-line bg-white'
            }`}
          />
          <div className="min-w-0">
            <p className={`text-sm font-semibold ${step.done ? 'text-brand-ink' : 'text-brand-muted'}`}>
              {step.label}
              <span className="sr-only">{step.done ? ' (completado)' : ' (pendiente)'}</span>
            </p>
            <p className="text-xs text-brand-muted">{step.detail}</p>
            {step.date !== null && (
              <p className="mt-0.5 text-xs font-medium text-slate-700">{formatDateTime(step.date)}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
