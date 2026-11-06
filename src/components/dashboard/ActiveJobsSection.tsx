export function ActiveJobsSection() {
  return (
    <section
      aria-labelledby="active-jobs-title"
      className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="active-jobs-title" className="text-lg font-bold text-slate-900">
          Trabajos activos
        </h2>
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
