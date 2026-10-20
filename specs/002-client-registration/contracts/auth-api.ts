/**
 * Auth API Contract: DTOs y tipos de comunicación con el backend de AlToque
 * Fuente de verdad: rama dev de altoque_backend
 * (Controllers: AuthController, GlobalExceptionHandler | DTOs: com.altoque.backend.dto.*)
 */

// ==========================================
// 1. Registro con Email / Password (POST /api/v1/register) -> HTTP 201
// ==========================================
export interface RegisterClientRequest {
  full_name: string;
  email: string;
  password: string;
}

export interface RegisterClientResponse {
  user_id: number;
  message: string;
}

// ==========================================
// 2. Registro con Google (POST /api/v1/register/google) -> HTTP 201
// ==========================================
export interface RegisterGoogleRequest {
  id_token: string;
}

export interface RegisterGoogleResponse {
  user_id: number;
  full_name: string;
  email: string;
  profile_photo_url: string | null;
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
  /** Fallback opcional por si el backend normaliza a snake_case en el futuro */
  access_token?: string;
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
  | 'VALIDATION_ERROR'          // HTTP 400 - Campos inválidos (@Valid)
  | 'INVALID_TOKEN'             // HTTP 400 - Token de verificación no encontrado
  | 'INVALID_DECLARATION'       // HTTP 400 - Declaración jurada inválida
  | 'GOOGLE_INVALID_TOKEN'      // HTTP 403 - Token de Google nulo o no verificado por GoogleIdTokenVerifier
  | 'EMAIL_ALREADY_REGISTERED'  // HTTP 409 - Email ya existente (puede incluir field resend_verification=true)
  | 'ACCOUNT_ALREADY_VERIFIED'  // HTTP 409 - Intento de reenvío en cuenta ya activa
  | 'TOKEN_EXPIRED'             // HTTP 410 - Token vencido (>24h) o ya utilizado (usedAt != null)
  | 'TOO_MANY_RESENDS'          // HTTP 429 - Límite por hora excedido (max 3/hora)
  | 'INTERNAL_ERROR'            // HTTP 500 - Error no controlado del servidor
  | 'GOOGLE_NOT_CONFIGURED';    // HTTP 503 - google.client-id vacío o no configurado

export interface ApiErrorResponse {
  code: AuthErrorCode | string;
  message: string;
  fields: ApiFieldError[] | null;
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
  registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse>;
  registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse>;
  verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse>;
  resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse>;
}
