/**
 * Auth Types & DTOs
 * Fuente de verdad: rama dev de altoque_backend
 * (Controllers: AuthController, GlobalExceptionHandler | DTOs: com.altoque.backend.dto.*)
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
// 3. Verificación de Email (POST /api/v1/verify) -> HTTP 200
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
// 4. Reenvío de Verificación (POST /api/v1/resend-verification) -> HTTP 200
// ==========================================
export interface ResendVerificationRequest {
  email: string;
}

export interface ResendVerificationResponse {
  message: string;
}

// ==========================================
// 5. Estructura Unificada de Errores (GlobalExceptionHandler)
// ==========================================
export interface ApiFieldError {
  field: string;
  message: string;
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

export interface ApiErrorResponse {
  code: AuthErrorCode | string;
  message: string;
  /** `[]`, `null` o ausente según el error; se tratan de forma equivalente. */
  fields?: ApiFieldError[] | null;
}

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
// 6. Contrato del Servicio en Frontend
// ==========================================
export interface AuthServiceContract {
  // --- Cliente ---
  registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse>;
  registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse>;

  // --- Profesional ---
  listTrades(): Promise<Trade[]>;
  registerProfessional(data: ProfessionalRegisterRequest): Promise<ProfessionalRegisterResponse>;
  registerProfessionalWithGoogle(
    data: ProfessionalGoogleRegisterRequest,
  ): Promise<ProfessionalGoogleRegisterResponse>;

  // --- Compartidos ---
  verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse>;
  resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse>;
}
