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
  /**
   * `true` cuando se creó una cuenta nueva que debe verificarse por correo.
   * `false` cuando el perfil profesional se vinculó a una cuenta ya verificada.
   */
  verification_required: boolean;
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
  role?: 'CLIENT' | 'PROFESSIONAL';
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
export type UserRole = 'CLIENT' | 'PROFESSIONAL' | 'ADMIN';

/** Códigos de error devueltos cuando una cuenta de usuario posee una sanción activa. */
export type SanctionErrorCode = 'ACCOUNT_BANNED' | 'ACCOUNT_RESTRICTED';

/** Cuerpo de error HTTP 403 cuando la cuenta autenticada está sancionada. */
export interface AuthSanctionErrorPayload {
  code: SanctionErrorCode;
  message: string;
  endsAt?: string;
}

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
  /** Rol de la cuenta; el backend lo expone desde el login. */
  role?: UserRole;
  /** Lista de roles activos asociados a la cuenta (ej. ["CLIENT", "PROFESSIONAL"]). */
  roles?: string[];
  /** UUID público del perfil profesional. null para clientes. */
  professionalId?: string | null;
  /** Opcional / nullable. Foto del perfil de Cliente. */
  profilePhotoUrl?: string | null;
  /** Opcional / nullable. Foto del perfil profesional, independiente de la de Cliente. */
  professionalProfileImageUrl?: string | null;
  /** Indica si el usuario ya completó el onboarding inicial. */
  profileCompleted?: boolean;
  /** Token JWT portador de la sesión activa. */
  token: string;
}

/** Payload para el inicio de sesión federado. `POST /api/v1/login/google` */
export interface GoogleLoginRequest {
  /** JWT ID Token emitido por Google Identity Services. */
  idToken: string;
}

// ==========================================
// 7b. Conmutación de Rol (specs/04-dual-role-frontend)
// ==========================================

export interface SwitchRoleRequest {
  role: string;
}

export interface SwitchRoleResponse {
  token: string;
  role: string;
  roles: string[];
  message: string;
  /** Foto del perfil de Cliente, independiente de la del perfil profesional. */
  profilePhotoUrl?: string | null;
  /** Foto del perfil profesional, independiente de la del perfil de Cliente. */
  professionalProfileImageUrl?: string | null;
}

export interface PendingRoleSelection {
  loginResponse: LoginResponse;
  availableRoles: UserRole[];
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
  | 'VALIDATION_ERROR'
  | 'INVALID_DNI'
  | 'INVALID_EMAIL'
  | 'INVALID_TOKEN'
  | 'INVALID_DECLARATION'
  | 'GOOGLE_INVALID_TOKEN'
  | 'GOOGLE_ACCOUNT_NOT_FOUND'
  | 'EMAIL_ALREADY_REGISTERED'
  | 'DNI_ALREADY_REGISTERED'
  | 'DNI_MISMATCH_EXISTING_ACCOUNT'
  | 'ACCOUNT_ALREADY_VERIFIED'
  | 'TOKEN_EXPIRED'
  | 'TOO_MANY_RESENDS'
  | 'INTERNAL_ERROR'
  | 'GOOGLE_NOT_CONFIGURED';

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
  profilePhotoUrl: string | null;
  /**
   * Foto del perfil profesional. Es independiente de `profilePhotoUrl` (foto
   * del perfil de Cliente): el avatar visible se elige según el rol activo.
   */
  professionalProfileImageUrl?: string | null;
  token: string;
  /** Rol del usuario en la plataforma (opcional para tolerar sesiones legadas). */
  role?: UserRole;
  /** Colección de todos los roles activos que la cuenta posee. */
  roles?: string[];
  /** UUID público del perfil profesional. null para clientes. */
  professionalId?: string | null;
  /** Indica si el usuario ya completó el onboarding inicial. */
  profileCompleted?: boolean;
  /** Timestamp en milisegundos en el que se inició la sesión local. */
  authenticatedAt: number;
}

/** Estado global reactivo gestionado por `AuthContext`. */
export interface AuthState {
  user: UserSession | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  isAuthenticating: boolean;
  authError: string | null;
}

/** Errores de validación del formulario de login. */
export interface LoginFormErrors {
  email?: string;
  password?: string;
  general?: string;
}

export type AuthFeedbackType =
  | 'idle'
  | 'submitting'
  | 'invalid_credentials'
  | 'unverified_account'
  | 'rate_limited'
  | 'network_error'
  | 'resend_success'
  | 'account_banned'
  | 'account_restricted';

export interface StatusFeedback {
  type: AuthFeedbackType;
  message: string;
  canResendVerification?: boolean;
  endsAt?: string;
}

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

export class AuthServiceError extends Error {
  readonly status: number;
  readonly feedbackType: AuthFeedbackType;
  readonly fieldErrors: ApiFieldError[];
  readonly endsAt?: string;
  readonly role?: 'CLIENT' | 'PROFESSIONAL';

  constructor(
    message: string,
    status: number,
    feedbackType: AuthFeedbackType,
    fieldErrors: ApiFieldError[] = [],
    endsAt?: string,
    role?: 'CLIENT' | 'PROFESSIONAL',
  ) {
    super(message);
    this.name = 'AuthServiceError';
    this.status = status;
    this.feedbackType = feedbackType;
    this.fieldErrors = fieldErrors;
    this.endsAt = endsAt;
    this.role = role;
  }
}

export function isAuthServiceError(error: unknown): error is AuthServiceError {
  return error instanceof AuthServiceError;
}

// ==========================================
// 11. Contrato del Servicio en Frontend
// ==========================================
export interface AuthServiceContract {
  registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse>;
  registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse>;
  listTrades(): Promise<Trade[]>;
  registerProfessional(data: ProfessionalRegisterRequest): Promise<ProfessionalRegisterResponse>;
  registerProfessionalWithGoogle(
    data: ProfessionalGoogleRegisterRequest,
  ): Promise<ProfessionalGoogleRegisterResponse>;
  verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse>;
  resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse>;
  login(credentials: LoginRequest): Promise<LoginResponse>;
  loginWithGoogle(request: GoogleLoginRequest): Promise<LoginResponse>;
  resendVerificationEmail(email: string): Promise<ResendVerificationResponse>;
  /** Pide el correo de recuperación de contraseña. `POST /api/v1/forgot-password` */
  forgotPassword(email: string): Promise<ResendVerificationResponse>;
  /** Cambia la contraseña con el token del correo. `POST /api/v1/reset-password` */
  resetPassword(token: string, password: string): Promise<ResendVerificationResponse>;
  saveSession(session: UserSession): void;
  getStoredSession(): UserSession | null;
  clearSession(): void;
  switchRole(role: UserRole): Promise<SwitchRoleResponse>;
  /** Elimina definitivamente la cuenta autenticada. `DELETE /api/v1/me` */
  deleteAccount(): Promise<void>;
}
