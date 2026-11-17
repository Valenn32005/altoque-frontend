export type ProfileErrorContext =
  | 'profile'
  | 'document-view'
  | 'document-upload'
  | 'photo-upload';

export const PROFILE_ERROR_MESSAGES = {
  /** 400 — mensaje genérico de validación cuando el servidor no provee mensaje específico. */
  genericValidation: 'Revisá los datos ingresados e intentá nuevamente.',
  /** 401 — sesión expirada o token inválido. */
  sessionExpired: 'Tu sesión ha expirado. Por favor, iniciá sesión nuevamente.',
  /** 403 — permisos denegados en vistas generales. */
  forbidden: 'No tenés permiso para ver esta página o gestionar este recurso.',
  /** 404 — vista de visor documental. */
  documentNotFound: 'El documento no está disponible',
  /** 404 — vista de perfil propio o ajeno. */
  profileNotFound: 'Perfil no encontrado.',
  /** 403 / 404 — subida de comprobante cuando la credencial no existe o no pertenece al profesional. */
  credentialUnavailableOrNotFound: 'Credencial no disponible o no encontrada',
  /** 413 — archivo que supera el tamaño máximo permitido en backend. */
  fileTooLarge: 'El archivo supera el tamaño máximo permitido de 5 MB.',
  /** 415 — formato de archivo no admitido por el backend. */
  unsupportedMediaType:
    'Formato no permitido. Solo se aceptan archivos PDF, JPG, JPEG, PNG o WEBP.',
  /** 415 — formato de imagen no admitido por el backend para la foto de perfil. */
  unsupportedPhotoFormat:
    'Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.',
  /** 5xx o fallo de red sin respuesta. */
  networkOrServerError:
    'No fue posible conectar con el servidor. Revisá tu conexión a internet.',
} as const;

interface ExtractedErrorInfo {
  status?: number;
  message?: string;
  isNetworkError: boolean;
}

/**
 * Inspecciona estructuralmente cualquier error sin depender de clases de servicio concretas,
 * permitiendo interoperar con ClientProfileApiError, AxiosError, instancias de Error o DTOs planos.
 */
function extractErrorInfo(error: unknown): ExtractedErrorInfo {
  if (typeof error !== 'object' || error === null) {
    return { isNetworkError: false };
  }

  const candidate = error as Record<string, unknown>;

  const isNetworkError =
    candidate.isNetworkError === true ||
    candidate.code === 'ERR_NETWORK' ||
    candidate.message === 'Network Error' ||
    (candidate.isAxiosError === true &&
      !candidate.response &&
      Boolean(candidate.request));

  let status: number | undefined;
  if (typeof candidate.statusCode === 'number') {
    status = candidate.statusCode;
  } else if (typeof candidate.status === 'number') {
    status = candidate.status;
  } else if (
    typeof candidate.response === 'object' &&
    candidate.response !== null &&
    typeof (candidate.response as Record<string, unknown>).status === 'number'
  ) {
    status = (candidate.response as Record<string, unknown>).status as number;
  }

  let message: string | undefined;
  if (
    typeof candidate.apiError === 'object' &&
    candidate.apiError !== null &&
    typeof (candidate.apiError as Record<string, unknown>).message === 'string'
  ) {
    message = (candidate.apiError as Record<string, unknown>).message as string;
  } else if (
    typeof candidate.response === 'object' &&
    candidate.response !== null &&
    typeof (candidate.response as Record<string, unknown>).data === 'object' &&
    (candidate.response as Record<string, unknown>).data !== null &&
    typeof (
      (candidate.response as Record<string, unknown>).data as Record<string, unknown>
    ).message === 'string'
  ) {
    message = (
      (candidate.response as Record<string, unknown>).data as Record<string, unknown>
    ).message as string;
  } else if (
    typeof candidate.message === 'string' &&
    candidate.message.trim().length > 0 &&
    !candidate.message.startsWith('Request failed with status code')
  ) {
    message = candidate.message.trim();
  }

  return { status, message, isNetworkError };
}

/**
 * Devuelve el código de estado HTTP extraído del error si está presente.
 */
export function getProfileErrorStatusCode(error: unknown): number | undefined {
  return extractErrorInfo(error).status;
}

/**
 * Determina si el error corresponde a una sesión no autorizada o expirada (HTTP 401).
 * Utilizado por hooks para disparar `logout()` de manera centralizada.
 */
export function isSessionExpiredError(error: unknown): boolean {
  return extractErrorInfo(error).status === 401;
}

export const isUnauthorizedError = isSessionExpiredError;

/**
 * Mapea cualquier error de perfil o documentación al mensaje accesible correspondiente
 * según el código de estado y el contexto de invocación ('profile', 'document-view' o 'document-upload').
 */
export function getProfileErrorMessage(
  error: unknown,
  context: ProfileErrorContext = 'profile',
): string {
  const { status, message, isNetworkError } = extractErrorInfo(error);

  if (isNetworkError) {
    return PROFILE_ERROR_MESSAGES.networkOrServerError;
  }

  switch (status) {
    case 400:
      return message && message.trim().length > 0
        ? message
        : PROFILE_ERROR_MESSAGES.genericValidation;

    case 401:
      return PROFILE_ERROR_MESSAGES.sessionExpired;

    case 403:
      if (context === 'document-upload') {
        return PROFILE_ERROR_MESSAGES.credentialUnavailableOrNotFound;
      }
      return PROFILE_ERROR_MESSAGES.forbidden;

    case 404:
      if (context === 'document-upload') {
        return PROFILE_ERROR_MESSAGES.credentialUnavailableOrNotFound;
      }
      if (context === 'document-view') {
        return PROFILE_ERROR_MESSAGES.documentNotFound;
      }
      return PROFILE_ERROR_MESSAGES.profileNotFound;

    case 413:
      return PROFILE_ERROR_MESSAGES.fileTooLarge;

    case 409:
      // US 30: el límite de oficios del plan viaja en `message`; no se reescribe.
      return message && message.trim().length > 0
        ? message
        : 'No se pudo guardar el cambio por el límite de tu plan.';

    case 415:
      return context === 'photo-upload'
        ? PROFILE_ERROR_MESSAGES.unsupportedPhotoFormat
        : PROFILE_ERROR_MESSAGES.unsupportedMediaType;

    default:
      return PROFILE_ERROR_MESSAGES.networkOrServerError;
  }
}
