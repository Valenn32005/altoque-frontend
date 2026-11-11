/**
 * Estado de página fuera de rango para el listado de solicitudes (US-4A).
 */
import { Button } from '../ui/Button';

export interface SolicitudOutOfRangeStateProps {
  readonly onGoToFirstPage: () => void;
}

export function SolicitudOutOfRangeState({
  onGoToFirstPage,
}: SolicitudOutOfRangeStateProps) {
  return (
    <section className="mx-auto mt-6 max-w-[800px] rounded-card border border-brand-line bg-white p-5 text-center shadow-sm">
      <h2 className="font-heading text-xl font-bold text-brand-ink">
        No hay resultados en esta página
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-brand-muted">
        Puede que las solicitudes hayan cambiado. Volvé a la primera página para
        ver los resultados disponibles.
      </p>
      <div className="mt-4">
        <Button variant="brand" onClick={onGoToFirstPage}>
          Ir a la primera página
        </Button>
      </div>
    </section>
  );
}
