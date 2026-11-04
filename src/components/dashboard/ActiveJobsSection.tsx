import { Link } from 'react-router-dom';

export interface ActiveJobsSectionProps {
  readonly isProfessional: boolean;
}

export function ActiveJobsSection({ isProfessional }: ActiveJobsSectionProps) {
  return (
    <section
      aria-labelledby="active-jobs-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="active-jobs-title" className="text-lg font-bold text-slate-900">
          Trabajos activos
        </h2>
        {!isProfessional && (
          <div className="flex flex-wrap gap-2">
            <Link
              to="/solicitudes"
              data-testid="my-solicitudes-cta"
              className="inline-flex items-center justify-center rounded-full border border-brand-green px-4 py-2 text-sm font-bold text-brand-green transition-colors hover:bg-brand-ice"
            >
              Mis solicitudes
            </Link>
            <Link
              to="/solicitudes/nueva"
              data-testid="new-solicitud-cta"
              className="inline-flex items-center justify-center rounded-full bg-brand-green px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-green-dark"
            >
              Nueva solicitud
            </Link>
          </div>
        )}
      </div>
      <div className="py-6 text-center">
        <h3 className="mb-1 text-base font-semibold text-slate-800">
          Todavía no tenés trabajos activos
        </h3>
        <p className="text-sm text-slate-500">
          Cuando publiques o aceptes una solicitud, la vas a ver acá.
        </p>
      </div>
    </section>
  );
}
