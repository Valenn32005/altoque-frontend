import { AlertTriangle, ArrowLeft, RefreshCw, UserX } from 'lucide-react';
import type { ProfileFetchErrorType } from '../../types/professional';

export interface ProfileErrorViewProps {
  errorType: ProfileFetchErrorType;
  errorMessage?: string;
  onRetry?: () => void;
  onBack?: () => void;
}

export function ProfileErrorView({
  errorType,
  errorMessage,
  onRetry,
  onBack,
}: ProfileErrorViewProps) {
  const isNotFound = errorType === 'NOT_FOUND' || errorType === 'INVALID_UUID';
  const Icon = isNotFound ? UserX : AlertTriangle;

  return (
    <section
      role="alert"
      className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-8 text-center shadow-sm"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-red-tint text-brand-red">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>

      <h1 className="mt-4 font-heading text-2xl font-bold text-brand-ink">
        {isNotFound ? 'Profesional no encontrado' : 'Error de conexión'}
      </h1>

      <p className="mt-2 text-sm text-brand-muted">
        {errorMessage ??
          (isNotFound
            ? 'El perfil que buscás no existe o ya no está disponible en AlToque.'
            : 'No pudimos cargar el perfil del profesional. Revisá tu conexión e intentá nuevamente.')}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!isNotFound && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reintentar
          </button>
        )}

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-brand-line px-6 py-3 text-sm font-bold text-brand-ink transition-colors hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </button>
        )}
      </div>
    </section>
  );
}
