import { AxiosError } from 'axios';
import apiClient, { SESSION_STORAGE_KEY } from './apiClient';
import {
  AuthServiceError,
  type AuthErrorResponse,
  type GoogleLoginRequest,
  type LoginRequest,
  type LoginResponse,
  type ResendVerificationResponse,
  type UserSession,
} from '../types/auth';
import { normalizeEmail } from '../utils/validation';

/* ------------------------------------------------------------------ *
 * Mensajes seguros y unificados expuestos a la UI (SC-003 / SC-006)
 * ------------------------------------------------------------------ */

export const AUTH_MESSAGES = {
  /** 401 — mensaje genérico anti-enumeración (FR-008). */
  invalidCredentials: 'Correo electrónico o contraseña incorrectos',
  /** 403 — cuenta pendiente de activación (FR-009). */
  unverifiedAccount:
    'Tu cuenta requiere activación previa. Por favor revisá tu correo electrónico.',
  /** 429 — protección contra fuerza bruta (FR-011). */
  rateLimited:
    'Demasiados intentos fallidos. Por favor espere unos momentos antes de reintentar.',
  /** Fallo de red / timeout / 5xx (FR-015). */
  networkError:
    'No fue posible conectar con el servidor. Revisá tu conexión a internet o intentá más tarde.',
  /** 400 — error de validación sintáctica. */
  validationError: 'Revisá los datos ingresados e intentá nuevamente.',
  /** Error no clasificado. */
  unexpected: 'Ocurrió un error inesperado. Por favor intentá nuevamente.',
} as const;

/** Respuesta exitosa del reenvío de activación simulada. */
const RESEND_FALLBACK_MESSAGE = 'Nuevo enlace de activación enviado a tu correo electrónico.';

/* ------------------------------------------------------------------ *
 * Utilidades internas
 * ------------------------------------------------------------------ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Extrae un `AuthErrorResponse` del payload de una respuesta de error, si existe. */
function parseErrorPayload(error: AxiosError): Partial<AuthErrorResponse> {
  const data: unknown = error.response?.data;
  if (!isRecord(data)) {
    return {};
  }

  const errors = Array.isArray(data.errors)
    ? data.errors.filter(isRecord).map((item) => ({
        field: typeof item.field === 'string' ? item.field : '',
        message: typeof item.message === 'string' ? item.message : '',
      }))
    : undefined;

  return {
    status: typeof data.status === 'number' ? data.status : undefined,
    message: typeof data.message === 'string' ? data.message : undefined,
    errors,
  };
}

/** `true` cuando la falla no provino de una respuesta HTTP (red caída, timeout, CORS). */
function isNetworkFailure(error: AxiosError): boolean {
  return !error.response;
}

/** Traduce un error HTTP a un `AuthServiceError` con mensaje seguro y tipo de feedback. */
function toAuthServiceError(error: unknown): AuthServiceError {
  if (error instanceof AuthServiceError) {
    return error;
  }

  if (!(error instanceof AxiosError)) {
    return new AuthServiceError(AUTH_MESSAGES.unexpected, 0, 'network_error');
  }

  if (isNetworkFailure(error)) {
    return new AuthServiceError(AUTH_MESSAGES.networkError, 0, 'network_error');
  }

  const status = error.response?.status ?? 0;
  const payload = parseErrorPayload(error);
  const fieldErrors = payload.errors ?? [];

  switch (status) {
    case 400:
      return new AuthServiceError(
        payload.message ?? AUTH_MESSAGES.validationError,
        400,
        'network_error',
        fieldErrors,
      );
    case 401:
      return new AuthServiceError(AUTH_MESSAGES.invalidCredentials, 401, 'invalid_credentials');
    case 403:
      return new AuthServiceError(AUTH_MESSAGES.unverifiedAccount, 403, 'unverified_account');
    case 429:
      return new AuthServiceError(AUTH_MESSAGES.rateLimited, 429, 'rate_limited');
    default:
      return new AuthServiceError(AUTH_MESSAGES.networkError, status, 'network_error');
  }
}

/** `true` si el objeto cumple la forma mínima de una `UserSession` persistible. */
function isUserSession(value: unknown): value is UserSession {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'number' &&
    typeof value.fullName === 'string' &&
    typeof value.email === 'string' &&
    typeof value.token === 'string' &&
    value.token.length > 0
  );
}

/** Convierte la respuesta de login en la entidad de sesión persistible. */
export function toUserSession(response: LoginResponse): UserSession {
  return {
    id: response.id,
    fullName: response.fullName,
    email: response.email,
    profilePhotoUrl: response.profilePhotoUrl ?? null,
    token: response.token,
    authenticatedAt: Date.now(),
  };
}

/* ------------------------------------------------------------------ *
 * Servicio
 * ------------------------------------------------------------------ */

export const authService = {
  /** Inicia sesión con credenciales tradicionales. `POST /api/v1/login` */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    try {
      const response = await apiClient.post<LoginResponse>('/api/v1/login', {
        email: normalizeEmail(credentials.email),
        password: credentials.password,
      });
      return response.data;
    } catch (error) {
      throw toAuthServiceError(error);
    }
  },

  /** Inicia sesión con el ID token de Google. `POST /api/v1/login/google` */
  async loginWithGoogle(request: GoogleLoginRequest): Promise<LoginResponse> {
    try {
      const response = await apiClient.post<LoginResponse>('/api/v1/login/google', {
        idToken: request.idToken,
      });
      return response.data;
    } catch (error) {
      throw toAuthServiceError(error);
    }
  },

  /** Reenvía el correo de activación. `POST /api/v1/auth/resend-verification` */
  async resendVerificationEmail(email: string): Promise<ResendVerificationResponse> {
    try {
      const response = await apiClient.post<ResendVerificationResponse>(
        '/api/v1/auth/resend-verification',
        { email: normalizeEmail(email) },
      );
      return response.data;
    } catch (error) {
      const normalized = toAuthServiceError(error);
      if (normalized.status === 404) {
        // El backend no revela si el correo existe: confirmación uniforme.
        return { message: RESEND_FALLBACK_MESSAGE };
      }
      throw normalized;
    }
  },

  /** Persiste la sesión activa en `localStorage`. */
  saveSession(session: UserSession): void {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Almacenamiento no disponible (modo privado / cuota excedida):
      // la sesión sigue vigente en memoria hasta la próxima recarga.
    }
  },

  /** Recupera la sesión persistida, o `null` si no existe o es inválida. */
  getStoredSession(): UserSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) {
        return null;
      }

      const parsed: unknown = JSON.parse(raw);
      return isUserSession(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },

  /** Elimina la sesión activa de `localStorage`. */
  clearSession(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Sin acción: la sesión en memoria se limpia de todos modos.
    }
  },
};

export { SESSION_STORAGE_KEY };
export type { AuthServiceError };
