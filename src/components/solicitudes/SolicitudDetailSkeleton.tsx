/**
 * Esqueleto de carga del detalle de una solicitud (US-4A).
 */
export interface SolicitudDetailSkeletonProps {
  readonly className?: string;
}

export function SolicitudDetailSkeleton({
  className = '',
}: SolicitudDetailSkeletonProps = {}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando solicitud"
      className={`animate-pulse space-y-6 ${className}`}
    >
      <span className="sr-only">Cargando solicitud…</span>

      <div
        data-testid="solicitud-detail-skeleton-header"
        className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
      >
        <div className="h-3 w-24 rounded bg-brand-line" />
        <div className="mt-3 h-7 w-2/3 rounded bg-brand-line" />
        <div className="mt-2 h-3 w-1/3 rounded bg-brand-ice" />
      </div>

      <div
        data-testid="solicitud-detail-skeleton-metadata"
        className="grid grid-cols-2 gap-3 rounded-card border border-brand-line bg-white p-6 shadow-sm sm:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index}>
            <div className="h-3 w-16 rounded bg-brand-ice" />
            <div className="mt-2 h-4 w-24 rounded bg-brand-line" />
          </div>
        ))}
      </div>

      <div
        data-testid="solicitud-detail-skeleton-description"
        className="rounded-card border border-brand-line bg-white p-6 shadow-sm"
      >
        <div className="h-5 w-48 rounded bg-brand-line" />
        <div className="mt-3 h-3 w-full rounded bg-brand-ice" />
        <div className="mt-2 h-3 w-5/6 rounded bg-brand-ice" />
        <div className="mt-2 h-3 w-3/4 rounded bg-brand-ice" />
      </div>

      <div
        data-testid="solicitud-detail-skeleton-gallery"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="aspect-[4/3] w-full rounded-mark bg-brand-line"
          />
        ))}
      </div>
    </div>
  );
}
