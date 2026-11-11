/**
 * Línea de tiempo de un pago para el cliente (US 13): pago realizado, servicio realizado y,
 * si corresponde, reembolso. No expone el circuito interno de los fondos. Las fechas las
 * informa el backend. Pantalla de cliente.
 */
import type { ClientPaymentDetail } from '../../types/payment';
import { formatDateTime } from '../../utils/paymentFormat';

export interface ClientPaymentTimelineProps {
  readonly payment: Pick<ClientPaymentDetail, 'status' | 'retainedAt' | 'serviceCompletedAt'>;
}

interface TimelineStep {
  readonly key: string;
  readonly label: string;
  readonly detail: string;
  readonly date: string | null;
  readonly done: boolean;
}

function buildSteps(payment: ClientPaymentTimelineProps['payment']): readonly TimelineStep[] {
  const steps: TimelineStep[] = [
    {
      key: 'paid',
      label: 'Pago realizado',
      detail: 'Tu pago se registró al contratar el servicio.',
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
  ];

  if (payment.status === 'REFUNDED') {
    steps.push({
      key: 'refunded',
      label: 'Reembolsado',
      detail: 'Te devolvimos el importe del pago.',
      date: null,
      done: true,
    });
  }

  return steps;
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
