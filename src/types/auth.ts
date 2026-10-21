/**
 * Auth Types & DTOs
 *
 * Fusiona los contratos de las dos features de autenticación:
 *  - Registro de cuentas (client / professional) — fuente: rama dev de altoque_backend
 *  - Inicio de sesión (login tradicional y federado) — specs/03-login-de-cuenta
 *
 * Conviven dos modelos de error porque cada feature define el suyo en backend:
 *  - `ApiErrorResponse` / `AuthApiError` (servicio) para registro y verificación.
 *  - `AuthErrorResponse` / `AuthServiceError` (types) para login.
 */

// ==========================================
// 0. Catálogo de oficios (GET /api/v1/trades) -> HTTP 200
// ==========================================
export interface Trade {
  code: string;
  name: string;
}

// ==========================================
// 1. Registro de Profesional con email
//    (POST /api/v1/register/professional) -> HTTP 201
// ==========================================
export interface ProfessionalRegisterRequest {
  full_name: string;
  email: string;
  password: string;
  /** Solo dígitos, `^[0-9]{7,8}$`. Se envía como string. */
  dni: string;
  /** 1–8 códigos únicos del catálogo. */
  trades: string[];
  declaration_accepted: true;
}

export interface ProfessionalRegisterResponse {
  user_id: number;
  professional_id: number;
  email: string;
  message: string;
  verification_required: true;
}

// ==========================================
// 2. Registro de Profesional con Google
//    (POST /api/v1/register/professional/google) -> HTTP 201
// ==========================================
export interface ProfessionalGoogleRegisterRequest {
  id_token: string;
  dni: string;
  password: string;
  trades: string[];
  declaration_accepted: true;
}

export interface ProfessionalGoogleRegisterResponse {
  user_id: number;
  professional_id: number;
  full_name: string;
  email: string;
  /** Opcional y nullable. El frontend no la renderiza. */
  profile_photo_url?: string | null;
  access_token: string;
  message: string;
  verification_required: false;
}

// ==========================================
// 3. Registro de Cliente con Email / Password
//    (POST /api/v1/register) -> HTTP 201
// ==========================================
export interface RegisterClientRequest {
  full_name: string;
  email: string;
  password: string;
  /** Obligatorio; mismo formato estricto que en profesional. */
  dni: string;
}

export interface RegisterClientResponse {
  user_id: number;
  message: string;
}

// ==========================================
// 4. Registro de Cliente con Google
//    (POST /api/v1/register/google) -> HTTP 201
// ==========================================
export interface RegisterGoogleRequest {
  id_token: string;
  /** Obligatorio; misma regla estricta que en profesional. */
  dni: string;
  /** Obligatoria también con Google. */
  password: string;
}

export interface RegisterGoogleResponse {
  user_id: number;
  full_name: string;
  email: string;
  /** Opcional y nullable. El frontend no la renderiza. */
  profile_photo_url?: string | null;
  access_token: string;
}

// ==========================================
// 5. Verificación de Email (POST /api/v1/verify) -> HTTP 200
// NOTA IMPORTANTE: En el backend VerifyResponse.java NO tiene @JsonProperty("access_token"),
// por lo que Jackson serializa 'accessToken' en camelCase (confirmado en RegistrationFlowIT).
// ==========================================
export interface VerifyEmailRequest {
  token: string;
}

export interface VerifyEmailResponse {
  message: string;
  accessToken: string;
}

// ==========================================
// 6. Reenvío de Verificación
// ==========================================
export interface ResendVerificationRequest {
  email: string;
}

export interface ResendVerificationResponse {
  message: string;
}

// ==========================================
// 7. Inicio de sesión (specs/03-login-de-cuenta)
// ==========================================

/** Roles de usuario admitidos en la plataforma. */
export type UserRole = 'CLIENT' | 'PROFESSIONAL';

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
  /** Rol del usuario si el backend lo informa (opcional para compatibilidad con dev). */
  role?: UserRole;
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

// ==========================================
// 8. Estructura unificada de errores (GlobalExceptionHandler)
// ==========================================

/** Detalle de error de validación por campo devuelto por el backend. */
export interface ApiFieldError {
  field: string;
  message: string;
}

/** Alias histórico del flujo de login; misma forma que `ApiFieldError`. */
export type AuthFieldError = ApiFieldError;

/** Estructura estándar de error del backend para registro / verificación. */
export interface ApiErrorResponse {
  code: AuthErrorCode | string;
  message: string;
  /** `[]`, `null` o ausente según el error; se tratan de forma equivalente. */
  fields?: ApiFieldError[] | null;
}

/** Estructura de error del backend para login (400, 401, 403, 429, 500). */
export interface AuthErrorResponse {
  status: number;
  message: string;
  errors?: ApiFieldError[];
}

export type AuthErrorCode =
  | 'VALIDATION_ERROR'          // HTTP 400 - Campos inválidos (@Valid), incluido dni ausente/vacío
  | 'INVALID_DNI'               // HTTP 400 - DNI con formato distinto de 7 u 8 dígitos
  | 'INVALID_TOKEN'             // HTTP 400 - Token de verificación no encontrado
  | 'INVALID_DECLARATION'       // HTTP 400 - Declaración jurada inválida
  | 'GOOGLE_INVALID_TOKEN'      // HTTP 403 - Token de Google nulo o no verificado por GoogleIdTokenVerifier
  | 'EMAIL_ALREADY_REGISTERED'  // HTTP 409 - Email ya existente (puede incluir field resend_verification=true)
  | 'DNI_ALREADY_REGISTERED'    // HTTP 409 - DNI ya existente en cuenta o perfil
  | 'ACCOUNT_ALREADY_VERIFIED'  // HTTP 409 - Intento de reenvío en cuenta ya activa
  | 'TOKEN_EXPIRED'             // HTTP 410 - Token vencido (>24h) o ya utilizado (usedAt != null)
  | 'TOO_MANY_RESENDS'          // HTTP 429 - Límite por hora excedido (max 3/hora)
  | 'INTERNAL_ERROR'            // HTTP 500 - Error no controlado del servidor
  | 'GOOGLE_NOT_CONFIGURED';    // HTTP 503 - google.client-id vacío o no configurado

/**
 * Función utilitaria para determinar si un error 409 permite el reenvío de correo de activación.
 * En el backend, GlobalExceptionHandler agrega a fields: { field: "resend_verification", message: "true" }
 */
export function hasResendVerificationAvailable(error: ApiErrorResponse | null | undefined): boolean {
  if (!error || error.code !== 'EMAIL_ALREADY_REGISTERED' || !error.fields) {
    return false;
  }
  return error.fields.some(
    (f) => f.field === 'resend_verification' && f.message === 'true'
  );
}

// ==========================================
// 9. Modelos de dominio y estado del cliente (login)
// ==========================================

/** Sesión activa persistida en `localStorage` bajo la clave `al_toque_session`. */
export interface UserSession {
  id: number;
  fullName: string;
  email: string;
  /** Rol del usuario en la plataforma (opcional para tolerar sesiones legadas o respuestas sin rol). */
  role?: UserRole;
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

// ==========================================
// 10. Errores de login tipados
// ==========================================

/**
 * Clase de error normalizada que `authService` lanza hacia las capas superiores
 * en el flujo de login. Permite a la UI decidir el tipo de alerta con
 * `feedbackType`, sin inspeccionar los detalles crudos de Axios.
 */
export class AuthServiceError extends Error {
  readonly status: number;
  readonly feedbackType: AuthFeedbackType;
  readonly fieldErrors: ApiFieldError[];

  constructor(
    message: string,
    status: number,
    feedbackType: AuthFeedbackType,
    fieldErrors: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = 'AuthServiceError';
    this.status = status;
    this.feedbackType = feedbackType;
    this.fieldErrors = fieldErrors;
  }
}

/** Type guard para reconocer los errores estructurados del servicio de login. */
export function isAuthServiceError(error: unknown): error is AuthServiceError {
  return error instanceof AuthServiceError;
}

// ==========================================
// 11. Contrato del Servicio en Frontend
// ==========================================
export interface AuthServiceContract {
  // --- Registro (dev) ---
  registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse>;
  registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse>;

  // --- Profesional (dev) ---
  listTrades(): Promise<Trade[]>;
  registerProfessional(data: ProfessionalRegisterRequest): Promise<ProfessionalRegisterResponse>;
  registerProfessionalWithGoogle(
    data: ProfessionalGoogleRegisterRequest,
  ): Promise<ProfessionalGoogleRegisterResponse>;

  // --- Verificación (dev) ---
  verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse>;
  resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse>;

  // --- Login (specs/004) ---
  login(credentials: LoginRequest): Promise<LoginResponse>;
  loginWithGoogle(request: GoogleLoginRequest): Promise<LoginResponse>;
  resendVerificationEmail(email: string): Promise<ResendVerificationResponse>;

  // --- Sesión de login (specs/004) ---
  saveSession(session: UserSession): void;
  getStoredSession(): UserSession | null;
  clearSession(): void;
}
