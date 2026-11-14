import type { ReactNode } from 'react';
import { Button } from '../ui/Button';
import type { ClientProfileErrorType } from '../../types/clientProfile';

export interface ClientProfileErrorStateProps {
  errorType: ClientProfileErrorType | null;
  errorMessage?: string | null;
  statusCode?: number | null;
  isOwnProfile?: boolean;
  onRetry?: () => void;
  onBack?: () => void;
}

interface ErrorDetails {
  title: string;
  badge: string;
  description: string;
  remediation?: string;
  icon: ReactNode;
  canRetry: boolean;
}

const ERROR_CONFIG: Record<ClientProfileErrorType, (msg?: string | null) => ErrorDetails> = {
  INVALID_ID: (msg) => ({
    title: 'Identificador no válido',
    badge: 'Error 400 · Formato incorrecto',
    description:
      msg || 'El identificador del cliente no tiene un formato válido (se requiere un ID numérico).',
    remediation:
      'Verificá el enlace desde el cual ingresaste o solicitá nuevamente la referencia de la solicitud o chat.',
    canRetry: false,
    icon: (
      <svg className="h-8 w-8 text-brand-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
    ),
  }),
  UNAUTHORIZED: (msg) => ({
    title: 'Autenticación requerida',
    badge: 'Error 401 · No autenticado',
    description:
      msg || 'Debés iniciar sesión para ver el perfil del cliente.',
    remediation:
      'Iniciá sesión en AlToque con tus credenciales de profesional para poder acceder a los perfiles de clientes.',
    canRetry: false,
    icon: (
      <svg className="h-8 w-8 text-brand-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
        />
      </svg>
    ),
  }),
  FORBIDDEN: (msg) => ({
    title: 'Acceso restringido a Profesionales',
    badge: 'Error 403 · Permisos insuficientes',
    description:
      msg ||
      'Acceso exclusivo para profesionales. Esta información y sus reseñas no están disponibles para tu rol.',
    remediation:
      'Por políticas de privacidad, las calificaciones y opiniones de clientes son visibles únicamente para la comunidad de profesionales.',
    canRetry: false,
    icon: (
      <svg className="h-8 w-8 text-brand-red" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 15v2m0 0v2m0-2h2m-2 0H10m11-4a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  }),
  NOT_FOUND: (msg) => ({
    title: 'Cliente no encontrado',
    badge: 'Error 404 · No encontrado',
    description:
      msg || 'El cliente solicitado no existe o no se encuentra disponible.',
    remediation:
      'Es posible que el cliente haya dado de baja su cuenta o que el identificador ingresado sea erróneo.',
    canRetry: false,
    icon: (
      <svg className="h-8 w-8 text-brand-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  }),
  NETWORK_ERROR: (msg) => ({
    title: 'Error de conexión',
    badge: 'Fallo de Red · Sin conectividad',
    description:
      msg || 'Error de conexión. Verificá tu conexión a internet o intentá nuevamente más tarde.',
    remediation:
      'Asegurate de tener conexión a internet o que el backend de AlToque se encuentre activo.',
    canRetry: true,
    icon: (
      <svg className="h-8 w-8 text-brand-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 4.243a9 9 0 01-5.657-2.636m0 0a9 9 0 010-12.728m0 0l2.829 2.829M3 3l18 18"
        />
      </svg>
    ),
  }),
  UNKNOWN: (msg) => ({
    title: 'Error inesperado',
    badge: 'Error Inesperado',
    description:
      msg || 'Ocurrió un error inesperado al cargar el perfil del cliente.',
    remediation: 'Por favor, reintentá la operación en unos instantes.',
    canRetry: true,
    icon: (
      <svg className="h-8 w-8 text-brand-red" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  }),
};

export function ClientProfileErrorState({
  errorType,
  errorMessage,
  statusCode,
  isOwnProfile = false,
  onRetry,
  onBack,
}: ClientProfileErrorStateProps) {
  const resolvedType: ClientProfileErrorType = errorType || 'UNKNOWN';
  const baseConfig = ERROR_CONFIG[resolvedType](errorMessage);
  const config: ErrorDetails =
    isOwnProfile && resolvedType === 'UNAUTHORIZED'
      ? {
          ...baseConfig,
          title: 'Sesión requerida',
          description: errorMessage || 'Debés iniciar sesión para ver tu perfil.',
          remediation: 'Iniciá sesión nuevamente para acceder a tu perfil de cliente.',
        }
      : isOwnProfile && resolvedType === 'FORBIDDEN'
        ? {
            ...baseConfig,
            title: 'Sin permisos para ver tu perfil',
            description: errorMessage || 'No tenés permisos para ver tu perfil de cliente.',
            remediation: 'Verificá que tu sesión corresponda a una cuenta de cliente.',
          }
        : baseConfig;

  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-card border border-brand-line bg-white p-6 shadow-md sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-ice ring-8 ring-brand-line/50">
          {config.icon}
        </div>

        <span className="mb-2 inline-flex items-center rounded-full bg-brand-ice px-3 py-1 text-xs font-semibold text-brand-ink">
          {statusCode ? `HTTP ${statusCode}` : config.badge}
        </span>

        <h2 className="text-xl font-bold tracking-tight text-brand-ink sm:text-2xl">
          {config.title}
        </h2>

        <p className="mt-2 text-sm font-medium text-brand-ink">
          {config.description}
        </p>

        {config.remediation && (
          <p className="mt-1 text-xs text-brand-muted">
            {config.remediation}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {config.canRetry && onRetry && (
            <Button variant="primary" size="sm" onClick={onRetry}>
              Reintentar
            </Button>
          )}

          {onBack ? (
            <Button variant="outline" size="sm" onClick={onBack}>
              Volver al inicio
            </Button>
          ) : (
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-lg border border-brand-line bg-white px-3 py-1.5 text-sm font-medium text-brand-ink transition-colors hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-line"
            >
              Volver al inicio
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
