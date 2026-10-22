import { Button } from '../ui/Button';
import type { PortfolioErrorCode, PortfolioUiError } from '../../types/portfolio';

export interface PortfolioErrorMessageProps {
  readonly error: PortfolioUiError | null;
  readonly onRetry?: () => void;
}

const FALLBACK_MESSAGES: Partial<Record<PortfolioErrorCode, string>> = {
  VALIDATION_ERROR: 'Revisá los datos ingresados e intentá nuevamente.',
  UNAUTHORIZED: 'Sesión no válida. Iniciá sesión nuevamente.',
  FORBIDDEN: 'Esta sección es exclusiva para profesionales.',
  NOT_FOUND: 'El recurso solicitado no existe.',
  LIMIT_REACHED: 'Ya alcanzaste el límite de 4 trabajos o 5 fotos por trabajo.',
  FILE_TOO_LARGE: 'El archivo supera el tamaño máximo permitido de 5 MB.',
  INVALID_FORMAT: 'Formato no válido. Solo se admiten JPG, JPEG o PNG.',
  NETWORK_ERROR: 'No se pudo conectar con el servidor.',
  SERVER_ERROR: 'Ocurrió un error en el servidor.',
  UNKNOWN: 'Ocurrió un error inesperado.',
};

export function PortfolioErrorMessage({ error, onRetry }: PortfolioErrorMessageProps) {
  if (!error) {
    return null;
  }

  const message =
    error.message.trim().length > 0
      ? error.message
      : FALLBACK_MESSAGES[error.code] ?? 'Ocurrió un error inesperado.';

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-card border border-red-200 bg-red-50 p-4 text-red-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm font-medium">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}
