/**
 * Paginación genérica base 0 con estado de carga (US 13: historial de pagos y liquidaciones).
 */
import { Button } from '../ui/Button';

export interface PagePaginationProps {
  /** Texto accesible del `nav` (por ejemplo "Paginación de pagos"). */
  readonly ariaLabel: string;
  /** Página actual base 0. */
  readonly page: number;
  readonly totalPages: number;
  readonly disabled?: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}

export function PagePagination({
  ariaLabel,
  page,
  totalPages,
  disabled = false,
  onPrevious,
  onNext,
}: PagePaginationProps) {
  return (
    <nav aria-label={ariaLabel} className="mt-6 flex flex-wrap items-center justify-between gap-3">
      <Button variant="outline" size="sm" onClick={onPrevious} disabled={disabled || page <= 0}>
        Página anterior
      </Button>
      <p className="text-sm font-medium text-brand-muted">
        Página {page + 1} de {Math.max(totalPages, 1)}
      </p>
      <Button variant="outline" size="sm" onClick={onNext} disabled={disabled || page + 1 >= totalPages}>
        Página siguiente
      </Button>
    </nav>
  );
}
