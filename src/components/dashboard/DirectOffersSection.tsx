import { useDirectOffers } from '../../hooks/useDirectOffers';
import { ProfessionalSolicitudCard } from '../solicitudes/ProfessionalSolicitudCard';

/**
 * Ofertas de trabajo que un cliente envió directamente al profesional.
 * No se muestran en `/solicitudes`.
 */
export function DirectOffersSection() {
  const { offers, isLoading, error, refetch } = useDirectOffers();

  return (
    <section
      aria-labelledby="direct-offers-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <h2 id="direct-offers-title" className="mb-4 text-lg font-bold text-slate-900">
        Ofertas de trabajo recibidas
      </h2>

      {isLoading && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Cargando ofertas de trabajo recibidas"
          className="space-y-3 py-2"
        >
          <div className="h-20 w-full animate-pulse rounded bg-slate-100" />
        </div>
      )}

      {!isLoading && error && (
        <div role="alert" className="py-6 text-center text-sm text-rose-600">
          <p className="mb-3">{error}</p>
          <button
            type="button"
            onClick={() => {
              void refetch();
            }}
            className="inline-flex items-center justify-center rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Reintentar
          </button>
        </div>
      )}

      {!isLoading && !error && offers.length === 0 && (
        <p className="py-6 text-center text-sm text-slate-500">
          Todavía no recibiste ofertas de trabajo
        </p>
      )}

      {!isLoading && !error && offers.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <ProfessionalSolicitudCard key={offer.id} solicitud={offer} />
          ))}
        </div>
      )}
    </section>
  );
}
