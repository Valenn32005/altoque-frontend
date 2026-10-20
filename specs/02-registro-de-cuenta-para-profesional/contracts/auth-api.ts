/**
 * Auth API Contract — Registro de Profesionales (y delta de cliente)
 *
 * Fuente de verdad (sincronizada 2026-10-20):
 * - `altoque_backend/specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` (v1.1.0)
 * - `altoque_backend/specs/02-registro-de-cuenta-para-profesional/contracts/
 *   registro-de-cuenta-para-profesional.openapi.yaml` (v1.1.0)
 *
 * Estos tipos se incorporan a `src/types/auth.ts`. Los nombres JSON son
 * exactamente los del backend: snake_case salvo `accessToken` de verificación,
 * que Jackson serializa en camelCase porque `VerifyResponse` no declara
 * `@JsonProperty("access_token")`.
 *
 * Reglas transversales:
 * - Todos los endpoints usan `application/json`; no hay `multipart/form-data`.
 * - Los IDs son enteros (`Long` de Java → `number` de TypeScript).
 * - El frontend nunca renderiza `message` del backend como copy de usuario.
 * - `fields` puede ser `[]`, `null` o estar ausente según el error.
 */

// ==========================================
// 1. Catálogo de oficios — GET /api/v1/trades -> 200
// ==========================================
export interface Trade {
  code: string;
  name: string;
}

// ==========================================
// 2. Registro de Profesional con email
//    POST /api/v1/register/professional -> 201
// ==========================================
export interface ProfessionalRegisterRequest {
  /** Recortado. Obligatorio, mínimo 1 y máximo 255 caracteres. */
  full_name: string;
  /**
   * Recortado y convertido a minúsculas por el backend antes de validar y
   * persistir. Obligatorio, formato email, máximo 254 caracteres.
   */
  email: string;
  /**
   * Obligatoria. 8–20 caracteres; al menos una minúscula, una mayúscula y un
   * carácter de `/ # $ %`; solo `[A-Za-z0-9/#$%]`.
   */
  password: string;
  /**
   * Obligatorio. Exactamente 7 u 8 dígitos ASCII, sin puntos, espacios ni
   * guiones (`^[0-9]{7,8}$`). Único globalmente. El frontend envía el valor ya
   * limpio (solo dígitos).
   */
  dni: string;
  /** 1–8 códigos únicos del catálogo estricto. No se envía texto libre. */
  trades: string[];
  /** Debe ser exactamente `true`. El texto lo genera el servidor. */
  declaration_accepted: true;
}

export interface ProfessionalRegisterResponse {
  user_id: number;
  professional_id: number;
  /** Correo normalizado que quedó registrado. */
  email: string;
  /** Mensaje del servidor; no se usa como copy principal. */
  message: string;
  /** El alta con email siempre queda pendiente de verificación. */
  verification_required: true;
}

// ==========================================
// 3. Registro de Profesional con Google
//    POST /api/v1/register/professional/google -> 201
// ==========================================
export interface ProfessionalGoogleRegisterRequest {
  /** id_token de Google. El backend lo verifica y exige email verificado. */
  id_token: string;
  /** Obligatorio; misma regla estricta que el alta con email. */
  dni: string;
  /** Obligatoria también con Google; misma política que el alta con email. */
  password: string;
  /** 1–8 códigos únicos del catálogo estricto. */
  trades: string[];
  /** Debe ser exactamente `true`. */
  declaration_accepted: true;
  // No se aceptan `full_name`, `email` ni `profile_photo_url`: la identidad
  // (nombre, email y foto) se deriva exclusivamente del id_token verificado.
}

export interface ProfessionalGoogleRegisterResponse {
  user_id: number;
  professional_id: number;
  /** Nombre derivado del id_token. */
  full_name: string;
  /** Email derivado del id_token y verificado por Google. */
  email: string;
  /** Opcional y nullable. El frontend no la renderiza. */
  profile_photo_url?: string | null;
  /** Token de sesión emitido por el alta; se guarda con `setAuthToken`. */
  access_token: string;
  message: string;
  /** La cuenta con Google nace verificada y activa. */
  verification_required: false;
}

// ==========================================
// 4. Registro de Cliente con email — POST /api/v1/register -> 201
//    Delta de cliente (ver ../client-deltas.md)
// ==========================================
export interface RegisterClientRequest {
  full_name: string;
  email: string;
  password: string;
  /** Obligatorio; misma regla estricta que en profesional. */
  dni: string;
}

export interface RegisterClientResponse {
  user_id: number;
  message: string;
  // El contrato de cliente no devuelve `email`, `access_token` ni
  // `verification_required`: la cuenta queda pendiente de verificación.
}

// ==========================================
// 5. Registro de Cliente con Google — POST /api/v1/register/google -> 201
//    Delta de cliente: el botón ya no crea la cuenta.
// ==========================================
export interface RegisterGoogleRequest {
  id_token: string;
  /** Obligatorio; misma regla estricta que en profesional. */
  dni: string;
  /** Obligatoria también con Google. */
  password: string;
  // No se envían `full_name`, `email` ni `profile_photo_url`.
}

export interface RegisterGoogleResponse {
  user_id: number;
  full_name: string;
  email: string;
  /** Opcional y nullable. El frontend no la renderiza. */
  profile_photo_url?: string | null;
  /** La cuenta con Google nace verificada y activa. */
  access_token: string;
}

// ==========================================
// 6. Verificación de Email — POST /api/v1/verify -> 200
// ==========================================
export interface VerifyEmailRequest {
  token: string;
}

export interface VerifyEmailResponse {
  message: string;
  /**
   * CamelCase exacto. Obligatorio en ambos roles según los contratos v1.1.0:
   * `01-registro-de-cuenta-para-cliente/contracts/api.yaml` y
   * `02-registro-de-cuenta-para-profesional/contracts/registro-de-cuenta-para-profesional.openapi.yaml`.
   * El frontend guarda la sesión al verificar.
   */
  accessToken: string;
}

// ==========================================
// 7. Reenvío de Verificación
//    POST /api/v1/resend-verification -> 200
// ==========================================
export interface ResendVerificationRequest {
  email: string;
}

export interface ResendVerificationResponse {
  message: string;
}

// ==========================================
// 8. Estructura unificada de errores
// ==========================================
export interface ApiFieldError {
  field: string;
  message: string;
}

export type AuthErrorCode =
  | 'VALIDATION_ERROR'          // 400 — campos inválidos (@Valid), incluido dni ausente/vacío
  | 'INVALID_DNI'               // 400 — dni con formato distinto de 7 u 8 dígitos
  | 'INVALID_TOKEN'             // 400 — token de verificación inexistente
  | 'INVALID_DECLARATION'       // 400 — declaración no aceptada u oficios inválidos
  | 'GOOGLE_INVALID_TOKEN'      // 403 — id_token inválido, vencido, de otra audiencia o email no verificado
  | 'EMAIL_ALREADY_REGISTERED'  // 409 — email (o identidad de Google) ya existente
  | 'DNI_ALREADY_REGISTERED'    // 409 — dni ya existente en cuenta o perfil
  | 'ACCOUNT_ALREADY_VERIFIED'  // 409 — reenvío sobre cuenta activa
  | 'TOKEN_EXPIRED'             // 410 — token de verificación vencido o ya utilizado
  | 'TOO_MANY_RESENDS'          // 429 — límite de reenvíos por hora
  | 'INTERNAL_ERROR'            // 500 — error no controlado
  | 'GOOGLE_NOT_CONFIGURED';    // 503 — registro con Google no configurado

export interface ApiErrorResponse {
  code: AuthErrorCode | string;
  message: string;
  /**
   * `[]` en el 409 de email del alta profesional y en los ejemplos de errores
   * sin campo; el schema también admite `null` o ausencia. El frontend normaliza
   * `undefined` a `null` y trata `[]`/`null` como “sin errores por campo”.
   */
  fields?: ApiFieldError[] | null;
}

/**
 * Marca de reenvío disponible. Solo la incluye el flujo de **cliente**:
 * `fields: [{ field: 'resend_verification', message: 'true' }]`.
 * El 409 del alta profesional llega con `fields: []` y **no** incluye esta
 * marca; por eso el flujo profesional no debe usarla para decidir el reenvío.
 */
export function hasResendVerificationAvailable(
  error: ApiErrorResponse | null | undefined,
): boolean {
  if (!error || error.code !== 'EMAIL_ALREADY_REGISTERED' || !error.fields) {
    return false;
  }
  return error.fields.some(
    (field) => field.field === 'resend_verification' && field.message === 'true',
  );
}

// ==========================================
// 9. Contrato del servicio en el frontend
// ==========================================
export interface AuthServiceContract {
  // --- Cliente ---
  /** `dni` es obligatorio desde la sincronización del contrato. */
  registerClient(data: RegisterClientRequest): Promise<RegisterClientResponse>;
  /**
   * Cambio de flujo: recibe `id_token` + `dni` + `password`. La cuenta se crea
   * recién al confirmar el formulario completo y el 201 devuelve `access_token`.
   */
  registerWithGoogle(data: RegisterGoogleRequest): Promise<RegisterGoogleResponse>;

  // --- Profesional ---
  listTrades(): Promise<Trade[]>;
  registerProfessional(
    data: ProfessionalRegisterRequest,
  ): Promise<ProfessionalRegisterResponse>;
  registerProfessionalWithGoogle(
    data: ProfessionalGoogleRegisterRequest,
  ): Promise<ProfessionalGoogleRegisterResponse>;

  // --- Compartidos ---
  verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse>;
  resendVerification(data: ResendVerificationRequest): Promise<ResendVerificationResponse>;
}

/**
 * Matriz de endpoints, respuestas y errores exactos
 * ---------------------------------------------------------------------------
 * GET /api/v1/trades
 *   200 Trade[]
 *   500 INTERNAL_ERROR { fields: [] | null }
 *
 * POST /api/v1/register  (cliente, email)
 *   Request:  { full_name, email, password, dni }
 *   201 RegisterClientResponse { user_id, message }
 *   400 VALIDATION_ERROR { fields: [...] }          falta campo o contraseña/email inválidos
 *   400 INVALID_DNI { fields: [{ field: 'dni' }] }  formato de dni
 *   409 EMAIL_ALREADY_REGISTERED { fields: [{ field: 'resend_verification', message: 'true' }] }
 *   409 DNI_ALREADY_REGISTERED { fields: [{ field: 'dni' }] }
 *   500 INTERNAL_ERROR
 *
 * POST /api/v1/register/google  (cliente, Google)
 *   Request:  { id_token, dni, password }
 *   201 RegisterGoogleResponse { user_id, full_name, email, profile_photo_url?, access_token }
 *   400 VALIDATION_ERROR / INVALID_DNI
 *   403 GOOGLE_INVALID_TOKEN   id_token inválido, vencido, de otra audiencia o sin email verificado
 *   409 EMAIL_ALREADY_REGISTERED { fields: [{ field: 'resend_verification', message: 'true' }] }
 *   409 DNI_ALREADY_REGISTERED { fields: [{ field: 'dni' }] }
 *   500 INTERNAL_ERROR
 *   503 GOOGLE_NOT_CONFIGURED
 *
 * POST /api/v1/register/professional  (profesional, email)
 *   Request:  { full_name, email, password, dni, trades, declaration_accepted: true }
 *   201 ProfessionalRegisterResponse { user_id, professional_id, email, message, verification_required: true }
 *   400 VALIDATION_ERROR { fields: [...] }          campos/contraseña; dni ausente o vacío
 *   400 INVALID_DNI { fields: [{ field: 'dni' }] }  formato de dni
 *   400 INVALID_DECLARATION { fields: [...] }       declaration_accepted / trades[i]
 *   409 EMAIL_ALREADY_REGISTERED { fields: [] }     sin resend_verification
 *   409 DNI_ALREADY_REGISTERED { fields: [{ field: 'dni' }] }
 *   500 INTERNAL_ERROR
 *
 * POST /api/v1/register/professional/google  (profesional, Google)
 *   Request:  { id_token, dni, password, trades, declaration_accepted: true }
 *   201 ProfessionalGoogleRegisterResponse
 *        { user_id, professional_id, full_name, email, profile_photo_url?,
 *          access_token, message, verification_required: false }
 *   400 VALIDATION_ERROR / INVALID_DNI / INVALID_DECLARATION
 *   403 GOOGLE_INVALID_TOKEN   id_token inválido, vencido, de otra audiencia o sin email verificado
 *   409 EMAIL_ALREADY_REGISTERED { fields: [] }
 *   409 DNI_ALREADY_REGISTERED { fields: [{ field: 'dni' }] }
 *   500 INTERNAL_ERROR
 *   503 GOOGLE_NOT_CONFIGURED
 *
 * POST /api/v1/verify
 *   200 VerifyEmailResponse { message, accessToken }  camelCase
 *   400 INVALID_TOKEN { fields: [] | null }
 *   410 TOKEN_EXPIRED { fields: [] | null }           vencido o ya utilizado
 *   500 INTERNAL_ERROR
 *
 * POST /api/v1/resend-verification
 *   200 ResendVerificationResponse { message }
 *   409 ACCOUNT_ALREADY_VERIFIED { fields: [] | null }
 *   429 TOO_MANY_RESENDS { fields: [] | null }
 *   500 INTERNAL_ERROR
 *
 * No existe un endpoint de "completar perfil". Las cuentas creadas con Google
 * (cliente y profesional) nacen verificadas y activas, sin correo de
 * verificación. Las cuentas con email quedan pendientes hasta verificar.
 */
