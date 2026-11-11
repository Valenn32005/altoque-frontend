import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  isActiveWorkQuotation,
  type QuotationWorkState,
} from '../../utils/quotationWorkState';
import { ProfessionalQuotationDetailModal } from './ProfessionalQuotationDetailModal';

export interface VerCotizacionButtonProps extends QuotationWorkState {
  /** Cotización que se consulta. */
  readonly quotationId: number;
  /** Solicitud de servicio asociada a la cotización (id del trabajo). */
  readonly serviceRequestId: number;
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
 * Acción única para "Ver cotización".
 *
 * Si la cotización ya fue aceptada o el trabajo está activo, abre directamente el detalle de
 * la cotización: la pantalla de la solicitud no está disponible para el profesional una vez
 * contratado el trabajo. En cualquier otro estado conserva la navegación existente.
 */
export function VerCotizacionButton({
  quotationId,
  quotationStatus,
  serviceRequestStatus,
  serviceRequestId,
  to,
  className,
  ariaLabel,
  dataTestId,
  children,
}: VerCotizacionButtonProps) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const isActiveWork = isActiveWorkQuotation({
    quotationStatus,
    serviceRequestStatus,
  });

  if (isActiveWork) {
    return (
      <>
        <button
          type="button"
          className={className}
          aria-label={ariaLabel}
          data-testid={dataTestId}
          onClick={() => setIsDetailOpen(true)}
        >
          {children}
        </button>
        <ProfessionalQuotationDetailModal
          quotationId={isDetailOpen ? quotationId : null}
          serviceRequestId={serviceRequestId}
          onClose={() => setIsDetailOpen(false)}
        />
      </>
    );
  }

  return (
    <Link
      to={to ?? `/solicitudes/${serviceRequestId}`}
      className={className}
      aria-label={ariaLabel}
      data-testid={dataTestId}
    >
      {children}
    </Link>
  );
}
