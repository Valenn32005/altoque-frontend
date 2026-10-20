/**
 * Error Mapping Contract — Registro de Profesionales y Clientes
 *
 * Contrato de la utilidad pura `src/utils/authErrorMessages.ts`. No es un
 * endpoint: define cómo se traduce un error capturado en la UI a errores por
 * campo, error general y marcas de recuperación.
 *
 * Contrato sincronizado 2026-10-20 con
 * `specs/02-registro-de-cuenta-para-profesional/contracts/registro-de-cuenta-para-profesional.openapi.yaml`
 * (v1.1.0) y `specs/01-registro-de-cuenta-para-cliente/contracts/api.yaml` (v1.1.0).
 *
 * El backend devuelve `message` en inglés (salvo algunos mensajes de
 * `DeclarationValidator` y del contrato de cliente); la UI nunca debe renderizar
 * ese mensaje directamente. El copy se decide por `code` y `field`.
 */

import type { ApiErrorResponse, ApiFieldError, AuthErrorCode } from './auth-api';

/** Campos del flujo profesional que pueden mostrar un error. */
export interface ProfessionalRegistrationFieldErrors {
  full_name?: string;
  email?: string;
  password?: string;
  /** Obligatorio con email y con Google. */
  dni?: string;
  trades?: string;
  declaration_accepted?: string;
}

/**
 * Resultado del mapeo de errores del registro profesional.
 *
 * - `fieldErrors`: errores asociados a un campo o paso concreto.
 * - `formError`: error general, de red o de servidor sin campo asociado.
 * - `code`: código del backend si está disponible; `null` si no lo está.
 * - `status`: status HTTP si está disponible; `null` en errores de red.
 * - `isDuplicateEmail`: `true` para `409 EMAIL_ALREADY_REGISTERED`, incluso
 *   cuando el backend devuelve `fields: []` (caso profesional).
 * - `isDuplicateDni`: `true` para `409 DNI_ALREADY_REGISTERED`.
 * - `isGoogleTokenInvalid`: `true` para `403 GOOGLE_INVALID_TOKEN` (token
 *   inválido, vencido, de otra audiencia o email no verificado).
 * - `requiresGoogleReauth`: `true` cuando el visitante debe volver a tocar
 *   "Registrarme con Google" para obtener un `id_token` nuevo. No se debe
 *   reenviar el token viejo ni perder los datos del formulario.
 * - `isGoogleNotConfigured`: `true` para `503 GOOGLE_NOT_CONFIGURED`; permite
 *   ofrecer el flujo con email.
 */
export interface ProfessionalRegistrationErrorMapping {
  fieldErrors: ProfessionalRegistrationFieldErrors;
  formError: string | null;
  code: AuthErrorCode | string | null;
  status: number | null;
  isDuplicateEmail: boolean;
  isDuplicateDni: boolean;
  isGoogleTokenInvalid: boolean;
  requiresGoogleReauth: boolean;
  isGoogleNotConfigured: boolean;
}

/** Campos del flujo de cliente que pueden mostrar un error. */
export interface ClientRegistrationFieldErrors {
  full_name?: string;
  email?: string;
  password?: string;
  /** Obligatorio con email y con Google. */
  dni?: string;
}

/**
 * Resultado del mapeo de errores del registro de cliente. Reutiliza las mismas
 * marcas de recuperación que el flujo profesional y restringe `fieldErrors` a
 * los campos del formulario de cliente.
 */
export interface ClientRegistrationErrorMapping
  extends Omit<ProfessionalRegistrationErrorMapping, 'fieldErrors'> {
  fieldErrors: ClientRegistrationFieldErrors;
}

/**
 * Contrato de implementación de la utilidad pura.
 *
 * Reglas exactas:
 * - No lanzar excepciones: siempre devolver un mapping.
 * - No mostrar mensajes técnicos en inglés.
 * - `400 VALIDATION_ERROR`: asociar cada `field` conocido
 *   (`full_name`, `email`, `password`, `dni`, `trades`, `declaration_accepted`)
 *   a su campo; el resto va a `formError`.
 * - `400 INVALID_DNI`: asociar a `dni` con copy específico.
 * - `409 DNI_ALREADY_REGISTERED`: asociar a `dni`, marcar `isDuplicateDni` y
 *   no crear cuenta.
 * - `400 INVALID_DECLARATION`: `declaration_accepted` a ese campo;
 *   `trades` y `trades[i]` al selector de oficios.
 * - `409 EMAIL_ALREADY_REGISTERED`: marcar `isDuplicateEmail`. En cliente el
 *   backend agrega `resend_verification`; en profesional `fields` es `[]`.
 *   El flujo profesional ofrece el reenvío como opción secundaria siempre.
 * - `403 GOOGLE_INVALID_TOKEN`: marcar `isGoogleTokenInvalid` y
 *   `requiresGoogleReauth`; `formError` debe indicar que el acceso con Google
 *   venció o no es válido y que hay que volver a tocar el botón. Conservar
 *   todos los datos.
 * - `503 GOOGLE_NOT_CONFIGURED`: marcar `isGoogleNotConfigured`; ofrecer el
 *   flujo con email sin perder los datos.
 * - `410 TOKEN_EXPIRED` (verificación): enlace vencido o ya utilizado.
 * - `429 TOO_MANY_RESENDS`: límite de reenvíos.
 * - `500 INTERNAL_ERROR` y errores de red: `formError` con copy amigable y
 *   opción de reintento.
 * - Un email de Google ya registrado llega como `409 EMAIL_ALREADY_REGISTERED`
 *   y no se vincula automáticamente: se informa sin duplicar la cuenta.
 */
export declare function mapProfessionalRegistrationError(
  error: unknown,
): ProfessionalRegistrationErrorMapping;

/**
 * Mapea un error del registro de cliente. No renderiza `message` del backend:
 * el copy se decide por `code` y campo, igual que en el flujo profesional.
 */
export declare function mapClientRegistrationError(
  error: unknown,
): ClientRegistrationErrorMapping;

/**
 * Forma de los `fields` que puede traer el backend. `undefined` y `null` se
 * normalizan a `null`; el 409 profesional usa `[]`.
 */
export type ProfessionalApiFieldErrors = ApiFieldError[] | null;

/** Entrada normalizada que consume la utilidad de mapeo. */
export type ProfessionalErrorInput = ApiErrorResponse | unknown;
