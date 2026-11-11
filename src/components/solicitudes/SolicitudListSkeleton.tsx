/**
 * Esqueleto de carga del listado de solicitudes (US-4A).
 */
export interface SolicitudListSkeletonProps {
  readonly count?: number;
}

const DEFAULT_SKELETON_COUNT = 4;

export function SolicitudListSkeleton({
  count = DEFAULT_SKELETON_COUNT,
}: SolicitudListSkeletonProps = {}) {
  const items = Array.from({ length: count }, (_, index) => index);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando solicitudes"
      className="mt-6"
    >
      <span className="sr-only">Cargando solicitudes…</span>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((index) => (
          <div
            key={index}
            data-testid="solicitud-list-skeleton-card"
            className="animate-pulse rounded-card border border-brand-line bg-white p-5 shadow-sm"
          >
            <div className="h-3 w-24 rounded bg-brand-line" />
            <div className="mt-3 h-5 w-2/3 rounded bg-brand-line" />
            <div className="mt-3 h-3 w-full rounded bg-brand-ice" />
            <div className="mt-2 h-3 w-5/6 rounded bg-brand-ice" />
            <div className="mt-4 h-3 w-1/2 rounded bg-brand-ice" />
          </div>
        ))}
      </div>
    </div>
  );
}
