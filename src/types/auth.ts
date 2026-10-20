/**
 * DTOs y modelos de dominio para el inicio de sesión de usuario.
 *
 * Paridad estricta con el contrato OpenAPI del backend
 * (`specs/004-login-de-cuenta/contracts/auth-api.yaml`) — Constitución II.
 */

/* ------------------------------------------------------------------ *
 * 1. Entidades DTO (Request / Response)
 * ------------------------------------------------------------------ */

/** Payload para el inicio de sesión tradicional. `POST /api/v1/login` */
export interface LoginRequest {
  /** Correo normalizado (`trim().toLowerCase()`). */
  email: string;
  /** Contraseña en texto plano (mín. 8 caracteres). */
  password: string;
}

/** Respuesta exitosa (HTTP 200) de login tradicional y federado. */
export interface LoginResponse {
  id: number;
  fullName: string;
  email: string;
  /** Opcional / nullable. */
  profilePhotoUrl?: string | null;
  /** Token JWT portador de la sesión activa. */
  token: string;
}

/** Payload para el inicio de sesión federado. `POST /api/v1/login/google` */
export interface GoogleLoginRequest {
  /** JWT ID Token emitido por Google Identity Services. */
  idToken: string;
}

/** Payload para reenviar el correo de activación. `POST /api/v1/auth/resend-verification` */
export interface ResendVerificationRequest {
  email: string;
}

/** Respuesta del reenvío de correo de activación. */
export interface ResendVerificationResponse {
  message: string;
}

/** Detalle de error de validación por campo devuelto por el backend. */
export interface AuthFieldError {
  field: string;
  message: string;
}

/** Estructura estándar de error del backend (400, 401, 403, 429, 500). */
export interface AuthErrorResponse {
  status: number;
  message: string;
  errors?: AuthFieldError[];
}

/* ------------------------------------------------------------------ *
 * 2. Modelos de dominio y estado del cliente
 * ------------------------------------------------------------------ */

/** Sesión activa persistida en `localStorage` bajo la clave `al_toque_session`. */
export interface UserSession {
  id: number;
  fullName: string;
  email: string;
  profilePhotoUrl: string | null;
  token: string;
  /** Timestamp en milisegundos en el que se inició la sesión local. */
  authenticatedAt: number;
}

/** Estado global reactivo gestionado por `AuthContext`. */
export interface AuthState {
  user: UserSession | null;
  isAuthenticated: boolean;
  /** `true` mientras se hidrata la sesión inicial desde `localStorage`. */
  isInitializing: boolean;
  /** `true` mientras una operación asíncrona de login está en curso. */
  isAuthenticating: boolean;
  authError: string | null;
}

/** Errores de validación del formulario de login. */
export interface LoginFormErrors {
  email?: string;
  password?: string;
  general?: string;
}

/** Tipos de retroalimentación del formulario de login. */
export type AuthFeedbackType =
  | 'idle'
  | 'submitting'
  | 'invalid_credentials' // 401
  | 'unverified_account' // 403
  | 'rate_limited' // 429
  | 'network_error' // Fallo de red / 5xx
  | 'resend_success'; // Confirmación de reenvío de activación

export interface StatusFeedback {
  type: AuthFeedbackType;
  message: string;
  canResendVerification?: boolean;
}

/** Estado local reactivo del formulario `LoginForm`. */
export interface LoginFormState {
  email: string;
  password: string;
  errors: LoginFormErrors;
  feedback: StatusFeedback;
  isSubmitting: boolean;
  isResendingVerification: boolean;
}

/* ------------------------------------------------------------------ *
 * 3. Errores de autenticación tipados
 * ------------------------------------------------------------------ */

/**
 * Clase de error normalizada que `authService` lanza hacia las capas superiores.
 * Permite a la UI decidir el tipo de alerta con `feedbackType`, sin inspeccionar
 * los detalles crudos de Axios.
 */
export class AuthServiceError extends Error {
  readonly status: number;
  readonly feedbackType: AuthFeedbackType;
  readonly fieldErrors: AuthFieldError[];

  constructor(
    message: string,
    status: number,
    feedbackType: AuthFeedbackType,
    fieldErrors: AuthFieldError[] = [],
  ) {
    super(message);
    this.name = 'AuthServiceError';
    this.status = status;
    this.feedbackType = feedbackType;
    this.fieldErrors = fieldErrors;
  }
}

/** Type guard para reconocer los errores estructurados del servicio de auth. */
export function isAuthServiceError(error: unknown): error is AuthServiceError {
  return error instanceof AuthServiceError;
}
