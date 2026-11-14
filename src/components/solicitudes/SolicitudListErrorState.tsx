/**
 * Estado de error del listado de solicitudes (US-4A).
 * La página no lo monta para el estado `unauthorized`.
 */
import type { ProfessionalSolicitudUiError } from '../../types/professionalSolicitud';
import { Button } from '../ui/Button';

export interface SolicitudListErrorStateProps {
  readonly error: ProfessionalSolicitudUiError;
  readonly onRetry: () => void;
  readonly isRetrying: boolean;
}

export function SolicitudListErrorState({
  error,
  onRetry,
  isRetrying,
}: SolicitudListErrorStateProps) {
  return (
    <div
      role="alert"
      className="mt-6 rounded-card border border-brand-danger-line bg-brand-danger-tint p-6 text-center"
    >
      <h2 className="font-heading text-lg font-bold text-brand-danger-ink">
        No pudimos cargar las solicitudes
      </h2>
      <p className="mt-2 text-sm text-brand-danger-ink">{error.message}</p>
      <div className="mt-4">
        <Button
          variant="danger"
          onClick={onRetry}
          isLoading={isRetrying}
          disabled={isRetrying}
        >
          Reintentar
        </Button>
      </div>
    </div>
  );
}
