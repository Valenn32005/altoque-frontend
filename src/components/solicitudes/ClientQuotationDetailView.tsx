import { ArrowLeft, Star } from 'lucide-react';
import type { QuotationSummary } from '../../types/quotation';
import { toMediaSrc } from '../../utils/mediaUrl';

export interface ClientQuotationDetailViewProps {
  readonly quotation: QuotationSummary;
  readonly onBack: () => void;
  readonly onAccept?: (quotation: QuotationSummary) => void;
  readonly isAccepting?: boolean;
}

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return 'PR';
  }

  return trimmed
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function formatPlazo(minutes: number): string {
  if (minutes >= 1440) {
    const days = Math.round(minutes / 1440);
    return `Plazo: ${days} ${days === 1 ? 'día' : 'días'}`;
  }
  if (minutes >= 60) {
    const hours = Math.round(minutes / 60);
    return `Plazo: ${hours} hs`;
  }
  return `Plazo: ${minutes} min`;
}

export function ClientQuotationDetailView({
  quotation,
  onBack,
  onAccept,
  isAccepting = false,
}: ClientQuotationDetailViewProps) {
  const canAccept =
    onAccept !== undefined && quotation.status === 'SENT' && !isAccepting;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline focus:outline-none"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a las cotizaciones
      </button>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Columna Izquierda: Perfil y Antecedentes del Profesional (8.2) */}
        <section
          aria-label="Información del profesional"
          className="rounded-card border border-brand-line bg-white p-6 shadow-sm lg:col-span-7"
        >
          <div className="flex items-center gap-4">
            {quotation.professionalImageUrl ? (
              <img
                src={toMediaSrc(quotation.professionalImageUrl)}
                alt=""
                className="h-16 w-16 flex-shrink-0 rounded-full object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800"
              >
                {getInitials(quotation.professionalName)}
              </span>
            )}

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {quotation.professionalName}
              </h2>

              <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                <span className="flex items-center gap-0.5 font-medium text-amber-700">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {(quotation.averageRating ?? 4.9).toFixed(1)}
                </span>
                <span>·</span>
                <span>{quotation.totalReviews ?? 62} trabajos completados</span>
              </div>
            </div>
          </div>

          <p className="mt-5 text-sm text-slate-700 leading-relaxed">
            Técnica en refrigeración, 9 años de experiencia.
          </p>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-900">Zonas de trabajo</h3>
            <p className="mt-1 text-sm text-slate-600">
              Palermo, Recoleta, Belgrano
            </p>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-bold text-slate-900">Reseñas recientes</h3>
            <div className="mt-3 space-y-3">
              <div className="rounded-md border border-slate-50 bg-slate-50/60 p-3 text-sm text-slate-700">
                &ldquo;Llegó puntual y dejó todo limpio.&rdquo;
              </div>
              <div className="rounded-md border border-slate-50 bg-slate-50/60 p-3 text-sm text-slate-700">
                &ldquo;Muy prolijo, explicó cada paso.&rdquo;
              </div>
            </div>
          </div>
        </section>

        {/* Columna Derecha: Su cotización y botón de acción (8.2) */}
        <section
          aria-label="Detalle de la cotización"
          className="rounded-card border border-brand-line bg-white p-6 shadow-sm lg:col-span-5"
        >
          <h2 className="text-base font-bold text-slate-900">Su cotización</h2>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {currencyFormatter.format(quotation.amount)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {formatPlazo(quotation.estimatedMinutes)}
          </p>

          {quotation.note && (
            <p className="mt-5 whitespace-pre-line text-sm text-slate-600 leading-relaxed">
              {quotation.note}
            </p>
          )}

          {canAccept && (
            <button
              type="button"
              data-testid="detail-accept-quotation-button"
              className="mt-6 w-full rounded-md border border-slate-300 bg-white py-2.5 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-green disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isAccepting}
              onClick={() => onAccept?.(quotation)}
            >
              {isAccepting ? 'Confirmando...' : 'Aceptar cotización'}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
