import axios, { AxiosError } from 'axios';
import apiClient, { SESSION_STORAGE_KEY } from './apiClient';
import {
  AuthServiceError,
  type ApiErrorResponse,
  type ApiFieldError,
  type AuthErrorCode,
  type AuthErrorResponse,
  type AuthServiceContract,
  type GoogleLoginRequest,
  type LoginRequest,
  type LoginResponse,
  type ProfessionalGoogleRegisterRequest,
  type ProfessionalGoogleRegisterResponse,
  type ProfessionalRegisterRequest,
  type ProfessionalRegisterResponse,
  type RegisterClientRequest,
  type RegisterClientResponse,
  type RegisterGoogleRequest,
  type RegisterGoogleResponse,
  type ResendVerificationRequest,
  type ResendVerificationResponse,
  type SwitchRoleResponse,
  type Trade,
  type UserRole,
  type UserSession,
  type VerifyEmailRequest,
  type VerifyEmailResponse,
} from '../types/auth';
import { normalizeEmail } from '../utils/validation';

/* ------------------------------------------------------------------ *
 * 1. Mensajes seguros y unificados del flujo de login (SC-003 / SC-006)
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
  /** 403 de Google: el ID token venció o no es válido. */
  googleInvalidToken:
    'El acceso con Google venció o no es válido. Intentá nuevamente.',
  /** 404: el correo de Google no tiene cuenta; el login no crea cuentas. */
  googleAccountNotFound:
    'No existe una cuenta registrada con este correo de Google. Por favor, realizá el registro previo.',
  /** 503: el backend no tiene configurado GOOGLE_CLIENT_ID. */
  googleUnavailable:
    'El inicio de sesión con Google no está disponible en este entorno.',
  /** 500 al validar la identidad de Google. */
  googleServerError:
    'No pudimos validar tu cuenta de Google. Intentá nuevamente en unos instantes.',
} as const;

/** Respuesta exitosa del reenvío de activación simulada. */
const RESEND_FALLBACK_MESSAGE = 'Nuevo enlace de activación enviado a tu correo electrónico.';

const NETWORK_ERROR_MESSAGE =
  'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá nuevamente.';

/* ------------------------------------------------------------------ *
 * 2. Error tipado del flujo de registro / verificación (dev)
 * ------------------------------------------------------------------ */

/**
 * Error normalizado del API de autenticación. Conserva el status HTTP, el
 * código de error del backend y los errores por campo para que la UI pueda
 * reaccionar (409 con resend_verification, 410, 429, 503, etc.).
 */
export class AuthApiError extends Error {
  readonly code?: AuthErrorCode;
  readonly fields: ApiFieldError[] | null;
  readonly status?: number;
  readonly role?: 'CLIENT' | 'PROFESSIONAL';

  constructor(
    message: string,
    options: {
      code?: AuthErrorCode;
      fields?: ApiFieldError[] | null;
      status?: number;
      role?: 'CLIENT' | 'PROFESSIONAL';
    } = {},
  ) {
    super(message);
    this.name = 'AuthApiError';
    this.code = options.code;
    this.fields = options.fields ?? null;
    this.status = options.status;
    this.role = options.role;
  }
}

function isApiErrorPayload(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ApiErrorResponse).message === 'string'
  );
}

function mapError(error: unknown): never {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data;

    if (isApiErrorPayload(payload)) {
      const rawRole = (payload as { role?: unknown }).role;
      const role =
        rawRole === 'CLIENT' || rawRole === 'PROFESSIONAL' ? rawRole : undefined;

      throw new AuthApiError(payload.message, {
        code: payload.code as AuthErrorCode,
        fields: payload.fields,
        status: error.response?.status,
        role,
      });
    }

    throw new AuthApiError(
      error.response ? 'El servidor rechazó la solicitud. Intentá nuevamente.' : NETWORK_ERROR_MESSAGE,
      { status: error.response?.status },
    );
  }

  if (error instanceof Error) {
    throw new AuthApiError(error.message);
  }

  throw new AuthApiError('Ocurrió un error inesperado. Intentá nuevamente.');
}

/* ------------------------------------------------------------------ *
 * 3. Utilidades del flujo de login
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

/**
 * Formatea una fecha ISO de sanción en español neutro (es-AR).
 * Retorna `null` si la fecha es inválida o no se puede formatear.
 */
export function formatSanctionDate(endsAt: string): string | null {
  try {
    const date = new Date(endsAt);
    if (isNaN(date.getTime())) {
      return null;
    }
    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return null;
  }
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
    case 403: {
      const data = error.response?.data;
      if (isRecord(data)) {
        if (data.code === 'ACCOUNT_BANNED') {
          return new AuthServiceError(
            'Tu cuenta fue suspendida de forma permanente por un administrador.',
            403,
            'account_banned',
          );
        }
        if (data.code === 'ACCOUNT_RESTRICTED') {
          const rawEndsAt = typeof data.endsAt === 'string' ? data.endsAt : undefined;
          const formatted = rawEndsAt ? formatSanctionDate(rawEndsAt) : null;
          const message = formatted
            ? `Tu cuenta está restringida hasta el ${formatted}.`
            : 'Tu cuenta está restringida temporalmente.';
          return new AuthServiceError(
            message,
            403,
            'account_restricted',
            fieldErrors,
            formatted ? rawEndsAt : undefined,
          );
        }
      }
      return new AuthServiceError(AUTH_MESSAGES.unverifiedAccount, 403, 'unverified_account');
    }
    case 429:
      return new AuthServiceError(AUTH_MESSAGES.rateLimited, 429, 'rate_limited');
    default:
      return new AuthServiceError(AUTH_MESSAGES.networkError, status, 'network_error');
  }
}

/** Traduce un error del login federado conservando el código del backend. */
function toGoogleLoginError(error: unknown): AuthServiceError {
  if (error instanceof AuthServiceError) {
    return error;
  }

  if (axios.isAxiosError(error) && error.response) {
    const data: unknown = error.response.data;
    const code = isRecord(data) && typeof data.code === 'string' ? data.code : undefined;
    const status = error.response.status;

    if (status === 403 && (code === 'ACCOUNT_BANNED' || code === 'ACCOUNT_RESTRICTED')) {
      return toAuthServiceError(error);
    }
    if (code === 'GOOGLE_ACCOUNT_NOT_FOUND' || status === 404) {
      return new AuthServiceError(AUTH_MESSAGES.googleAccountNotFound, 404, 'invalid_credentials');
    }
    if (code === 'GOOGLE_INVALID_TOKEN' || status === 403) {
      return new AuthServiceError(AUTH_MESSAGES.googleInvalidToken, status, 'invalid_credentials');
    }
    if (code === 'GOOGLE_NOT_CONFIGURED' || status === 503) {
      return new AuthServiceError(AUTH_MESSAGES.googleUnavailable, status, 'network_error');
    }
    if (code === 'INTERNAL_ERROR' || status >= 500) {
      return new AuthServiceError(AUTH_MESSAGES.googleServerError, status, 'network_error');
    }
  }

  return toAuthServiceError(error);
}

/** `true` si el objeto cumple la forma mínima de una `UserSession` persistible. */
function isUserSession(value: unknown): value is UserSession {
  if (!isRecord(value)) {
    return false;
  }

  const hasValidRole =
    typeof value.role === 'undefined' ||
    value.role === 'CLIENT' ||
    value.role === 'PROFESSIONAL' ||
    value.role === 'ADMIN';

  const hasValidProfileCompleted =
    typeof value.profileCompleted === 'undefined' ||
    typeof value.profileCompleted === 'boolean';

  const hasValidRoles =
    typeof value.roles === 'undefined' ||
    (Array.isArray(value.roles) && value.roles.every((r) => typeof r === 'string'));

  if (!hasValidRole || !hasValidProfileCompleted || !hasValidRoles) {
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
    ...(response.role !== undefined ? { role: response.role } : {}),
    ...(response.roles !== undefined ? { roles: response.roles } : {}),
    ...(response.profileCompleted !== undefined
      ? { profileCompleted: response.profileCompleted }
      : {}),
    profilePhotoUrl: response.profilePhotoUrl ?? null,
    professionalProfileImageUrl: response.professionalProfileImageUrl ?? null,
    token: response.token,
    professionalId: response.professionalId ?? null,
    authenticatedAt: Date.now(),
  };
}

/* ------------------------------------------------------------------ *
 * 4. Servicio
 * ------------------------------------------------------------------ */

export const authService: AuthServiceContract = {
  /* --- Registro (dev) --- */

  async registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse> {
    try {
      const response = await apiClient.post<RegisterClientResponse>('/api/v1/register', data);
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse> {
    try {
      const response = await apiClient.post<RegisterGoogleResponse>(
        '/api/v1/register/google',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async listTrades(): Promise<Trade[]> {
    try {
      const response = await apiClient.get<Trade[]>('/api/v1/trades');
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async registerProfessional(
    data: ProfessionalRegisterRequest,
  ): Promise<ProfessionalRegisterResponse> {
    try {
      const response = await apiClient.post<ProfessionalRegisterResponse>(
        '/api/v1/register/professional',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async registerProfessionalWithGoogle(
    data: ProfessionalGoogleRegisterRequest,
  ): Promise<ProfessionalGoogleRegisterResponse> {
    try {
      const response = await apiClient.post<ProfessionalGoogleRegisterResponse>(
        '/api/v1/register/professional/google',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  /* --- Verificación (dev) --- */

  async verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse> {
    try {
      const response = await apiClient.post<VerifyEmailResponse>('/api/v1/verify', data);
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  async resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse> {
    try {
      const response = await apiClient.post<ResendVerificationResponse>(
        '/api/v1/resend-verification',
        data,
      );
      return response.data;
    } catch (error) {
      mapError(error);
    }
  },

  /* --- Login (specs/004) --- */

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
      throw toGoogleLoginError(error);
    }
  },

  /** Reenvía el correo de activación. `POST /api/v1/resend-verification` */
  async resendVerificationEmail(email: string): Promise<ResendVerificationResponse> {
    try {
      const response = await apiClient.post<ResendVerificationResponse>(
        '/api/v1/resend-verification',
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

  async forgotPassword(email: string): Promise<ResendVerificationResponse> {
    try {
      const response = await apiClient.post<ResendVerificationResponse>(
        '/api/v1/forgot-password',
        { email: normalizeEmail(email) },
      );
      return response.data;
    } catch (error) {
      throw toAuthServiceError(error);
    }
  },

  async resetPassword(token: string, password: string): Promise<ResendVerificationResponse> {
    try {
      const response = await apiClient.post<ResendVerificationResponse>(
        '/api/v1/reset-password',
        { token, password },
      );
      return response.data;
    } catch (error) {
      throw toAuthServiceError(error);
    }
  },

  /* --- Sesión de login (specs/004) --- */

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

  /** Conmuta el rol activo de la cuenta. `POST /api/v1/me/switch-role` */
  async switchRole(role: UserRole): Promise<SwitchRoleResponse> {
    try {
      const response = await apiClient.post<SwitchRoleResponse>('/api/v1/me/switch-role', {
        role,
      });
      return response.data;
    } catch (error) {
      throw toAuthServiceError(error);
    }
  },

  /** Elimina definitivamente la cuenta autenticada. `DELETE /api/v1/me` */
  async deleteAccount(): Promise<void> {
    try {
      await apiClient.delete('/api/v1/me');
    } catch (error) {
      throw toAuthServiceError(error);
    }
  },
};

/* ------------------------------------------------------------------ *
 * 5. Helpers de error para la UI de registro (dev)
 * ------------------------------------------------------------------ */

/** Extrae el código de error del backend de cualquier error capturado en la UI. */
export function getAuthErrorCode(error: unknown): AuthErrorCode | undefined {
  if (error instanceof AuthApiError) {
    return error.code;
  }
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return (error as { code?: AuthErrorCode }).code;
  }
  return undefined;
}

/** Extrae los errores por campo del backend de cualquier error capturado en la UI. */
export function getAuthErrorFields(error: unknown): ApiFieldError[] | null {
  if (error instanceof AuthApiError) {
    return error.fields;
  }
  if (typeof error === 'object' && error !== null && 'fields' in error) {
    return (error as { fields?: ApiFieldError[] | null }).fields ?? null;
  }
  return null;
}

/** Extrae un mensaje legible de cualquier error capturado en la UI. */
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return NETWORK_ERROR_MESSAGE;
}

/** Convierte un error capturado al DTO de error que consumen los componentes. */
export function toApiErrorResponse(error: unknown): ApiErrorResponse {
  const code = getAuthErrorCode(error);
  return {
    code: code ?? 'INTERNAL_ERROR',
    message: getAuthErrorMessage(error),
    fields: getAuthErrorFields(error),
  };
}

export { SESSION_STORAGE_KEY };
export { AuthServiceError };
