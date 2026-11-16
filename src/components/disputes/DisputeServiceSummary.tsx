import { DisputeProtectedPaymentCard } from './DisputeProtectedPaymentCard';

export interface DisputeServiceSummaryProps {
  requestId: number;
  title: string;
  category?: string;
  professionalName?: string;
  address?: string;
  dateStr?: string;
  amount?: number;
}

export function DisputeServiceSummary({
  requestId,
  title,
  category,
  professionalName,
  address,
  dateStr,
  amount,
}: DisputeServiceSummaryProps) {
  const formattedAmount =
    typeof amount === 'number'
      ? amount.toLocaleString('es-AR', {
          style: 'currency',
          currency: 'ARS',
          maximumFractionDigits: 0,
        })
      : '$ 45.000';

  return (
    <aside className="space-y-6" aria-label="Resumen del servicio">
      <div className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
        <span className="text-[11px] font-bold tracking-wider text-brand-green-dark uppercase">
          SERVICIO #SRV-{requestId}
        </span>
        <h3 className="mt-1 font-heading text-lg font-bold text-brand-ink">
          {title}
        </h3>

        <p className="mt-2 text-xs font-semibold text-brand-ink">
          {category ? `${category} · ` : ''}{professionalName ?? 'Nicolás Herrera'}
        </p>

        {(address || dateStr) && (
          <div className="mt-2 text-xs text-brand-muted space-y-0.5">
            {address && <p>{address}</p>}
            {dateStr && <p>{dateStr}</p>}
          </div>
        )}

        <hr className="my-5 border-brand-line" />

        <div>
          <span className="text-xs text-brand-muted">Importe del servicio</span>
          <p className="mt-1 font-heading text-2xl font-extrabold text-brand-ink">
            {formattedAmount}
          </p>
          <span className="text-[11px] text-brand-muted">Pesos argentinos · ARS</span>
        </div>
      </div>

      <DisputeProtectedPaymentCard />
    </aside>
  );
}
