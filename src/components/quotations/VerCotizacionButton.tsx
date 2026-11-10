import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  activeWorkPath,
  isActiveWorkQuotation,
  type QuotationWorkState,
} from '../../utils/quotationWorkState';
import { ActiveWorkDialog } from './ActiveWorkDialog';

export interface VerCotizacionButtonProps extends QuotationWorkState {
  /** Solicitud de servicio asociada a la cotización (id del trabajo). */
  readonly serviceRequestId: number;
  /** Título del trabajo para el mensaje del modal. */
  readonly workTitle?: string | null;
  /**
   * Destino normal cuando la cotización no está aceptada ni el trabajo activo.
   * Por defecto se usa la vista de la solicitud (`/solicitudes/:id`).
   */
  readonly to?: string;
  readonly className?: string;
  readonly ariaLabel?: string;
  readonly dataTestId?: string;
  readonly children: ReactNode;
}

/**
 * Acción única para "Ver cotización" y enlaces equivalentes.
 *
 * Si la cotización ya fue aceptada o el trabajo está activo, abre un modal
 * informativo en lugar de navegar a una pantalla que puede responder 404/403.
 * En cualquier otro estado conserva la navegación existente.
 */
export function VerCotizacionButton({
  quotationStatus,
  serviceRequestStatus,
  serviceRequestId,
  workTitle,
  to,
  className,
  ariaLabel,
  dataTestId,
  children,
}: VerCotizacionButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const shouldShowFallback = isActiveWorkQuotation({
    quotationStatus,
    serviceRequestStatus,
  });

  if (shouldShowFallback) {
    return (
      <>
        <button
          type="button"
          className={className}
          aria-label={ariaLabel}
          data-testid={dataTestId}
          onClick={() => setIsDialogOpen(true)}
        >
          {children}
        </button>
        <ActiveWorkDialog
          isOpen={isDialogOpen}
          serviceRequestId={serviceRequestId}
          workTitle={workTitle}
          onClose={() => setIsDialogOpen(false)}
        />
      </>
    );
  }

  return (
    <Link
      to={to ?? activeWorkPath(serviceRequestId)}
      className={className}
      aria-label={ariaLabel}
      data-testid={dataTestId}
    >
      {children}
    </Link>
  );
}
