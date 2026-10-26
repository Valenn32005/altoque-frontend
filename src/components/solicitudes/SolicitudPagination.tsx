/**
 * Paginación del listado de solicitudes del profesional (US-4A).
 * El total de solicitudes se renderiza en la página, no acá.
 */
import { Button } from '../ui/Button';

export interface SolicitudPaginationProps {
  /** Página base 0 confirmada. */
  readonly page: number;
  readonly totalPages: number;
  readonly hasNext: boolean;
  readonly disabled: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export function SolicitudPagination({
  page,
  totalPages,
  hasNext,
  disabled,
  onPrevious,
  onNext,
}: SolicitudPaginationProps) {
  return (
    <nav
      aria-label="Paginación de solicitudes"
      className="mt-6 flex flex-wrap items-center justify-between gap-3"
    >
      <Button
        variant="outline"
        size="sm"
        onClick={onPrevious}
        disabled={disabled || page <= 0}
      >
        Página anterior
      </Button>

      <p className="text-sm font-medium text-brand-muted">
        Página {page + 1} de {totalPages}
      </p>

      <Button
        variant="outline"
        size="sm"
        onClick={onNext}
        disabled={disabled || !hasNext}
      >
        Página siguiente
      </Button>
    </nav>
  );
}
