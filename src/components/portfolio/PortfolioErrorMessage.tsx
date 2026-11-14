import { AlertCircle } from 'lucide-react';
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
  INVALID_FORMAT: 'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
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
      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] bg-brand-red-tint px-4 py-3 text-sm font-medium text-brand-red"
    >
      <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="font-semibold underline underline-offset-2 hover:text-brand-red focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
