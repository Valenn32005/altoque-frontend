import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/Button';

export interface AdminPaginationProps {
  /** Página actual en base 0. */
  page: number;
  /** Cantidad total de páginas. */
  totalPages: number;
  /** Callback invocado con el índice de página destino (base 0). */
  onPageChange: (page: number) => void;
  /** Deshabilita los controles durante transiciones de red. */
  disabled?: boolean;
}

type PageItem = number | 'ellipsis-start' | 'ellipsis-end';

function generatePageItems(currentPage: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  // Si la página actual está cerca del inicio
  if (currentPage <= 3) {
    return [0, 1, 2, 3, 4, 'ellipsis-end', totalPages - 1];
  }

  // Si la página actual está cerca del final
  if (currentPage >= totalPages - 4) {
    return [
      0,
      'ellipsis-start',
      totalPages - 5,
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
    ];
  }

  // Si está en el medio
  return [
    0,
    'ellipsis-start',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis-end',
    totalPages - 1,
  ];
}

export function AdminPagination({
  page,
  totalPages,
  onPageChange,
  disabled = false,
}: AdminPaginationProps) {
  // "No se renderiza si hay una sola página o ninguna."
  if (totalPages <= 1) {
    return null;
  }

  const isFirstPage = page <= 0;
  const isLastPage = page >= totalPages - 1;
  const pageItems = generatePageItems(page, totalPages);

  return (
    <nav
      aria-label="Paginación de reportes"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-brand-line pt-4"
    >
      <div className="flex items-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isFirstPage}
          onClick={() => onPageChange(page - 1)}
          className="border-brand-line text-brand-ink hover:bg-brand-ice"
        >
          <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
          Anterior
        </Button>
      </div>

      <div className="flex items-center gap-1">
        {pageItems.map((item, index) => {
          if (item === 'ellipsis-start' || item === 'ellipsis-end') {
            return (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-2 py-1 text-sm text-brand-muted select-none"
              >
                ...
              </span>
            );
          }

          const isCurrent = item === page;
          const displayPage = item + 1;

          return (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() => onPageChange(item)}
              aria-current={isCurrent ? 'page' : undefined}
              aria-label={`Página ${displayPage}`}
              className={`min-w-[2.25rem] rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-ink disabled:opacity-50 disabled:cursor-not-allowed ${
                isCurrent
                  ? 'bg-brand-night text-white shadow-sm'
                  : 'text-brand-ink hover:bg-brand-line/70'
              }`}
            >
              {displayPage}
            </button>
          );
        })}
      </div>

      <div className="flex items-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || isLastPage}
          onClick={() => onPageChange(page + 1)}
          className="border-brand-line text-brand-ink hover:bg-brand-ice"
        >
          Siguiente
          <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
