import { MAX_FILE_SIZE_BYTES } from './portfolioValidation';
import { isMimeTypeCompatibleWithExtension } from './fileUpload';
import type { CredentialType } from '../types/professional';

export { MAX_FILE_SIZE_BYTES };

export const CLIENT_NAME_MAX_LENGTH = 255;
export const PROFESSIONAL_NAME_MAX_LENGTH = 150;
export const PHONE_MAX_LENGTH = 30;
export const CLIENT_PHOTO_URL_MAX_LENGTH = 512;
export const PROFESSIONAL_PHOTO_URL_MAX_LENGTH = 500;
export const LOCATION_ZONE_MAX_LENGTH = 150;
export const CREDENTIAL_TITLE_MAX_LENGTH = 150;
export const CREDENTIAL_ISSUER_MAX_LENGTH = 150;
export const CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH = 100;
export const CREDENTIAL_YEAR_MIN = 1900;
export const CREDENTIAL_YEAR_MAX = 2100;

export const ALLOWED_DOCUMENT_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp'] as const;
export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

/**
 * Formatos admitidos para la foto de perfil.
 * Réplica las reglas del backend (`ImageValidationService`): JPG, JPEG, PNG y WEBP.
 */
export const ALLOWED_PROFILE_PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const ALLOWED_PROFILE_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const VALID_CREDENTIAL_TYPES: readonly CredentialType[] = [
  'OFFICIAL_LICENSE',
  'TECHNICAL_CERTIFICATION',
] as const;

export interface ProfileValidationResult {
  readonly valid: boolean;
  readonly code?:
    | 'REQUIRED_FIELD'
    | 'TEXT_TOO_LONG'
    | 'INVALID_URL'
    | 'INVALID_TYPE'
    | 'INVALID_YEAR'
    | 'EMPTY_FILE'
    | 'INVALID_FORMAT'
    | 'FILE_TOO_LARGE';
  readonly message?: string;
}

/** Comprueba si una cadena de texto es una URL absoluta válida con protocolo http o https únicamente. */
export function isValidHttpUrl(urlString: string): boolean {
  const trimmed = urlString.trim();
  if (trimmed.length === 0) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Valida el nombre completo según el rol del usuario (obligatorio, no vacío ni espacios). */
export function validateFullName(
  value: string,
  role: 'CLIENT' | 'PROFESSIONAL' = 'CLIENT',
): ProfileValidationResult {
  if (value.trim().length === 0) {
    return {
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'El nombre no puede quedar vacío.',
    };
  }

  const maxLength = role === 'CLIENT' ? CLIENT_NAME_MAX_LENGTH : PROFESSIONAL_NAME_MAX_LENGTH;
  if (value.trim().length > maxLength) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `El nombre no puede superar los ${maxLength} caracteres.`,
    };
  }

  return { valid: true };
}

export function validateClientFullName(value: string): ProfileValidationResult {
  return validateFullName(value, 'CLIENT');
}

export function validateProfessionalFullName(value: string): ProfileValidationResult {
  return validateFullName(value, 'PROFESSIONAL');
}

/** Valida el teléfono de contacto (opcional; si se provee, máximo 30 caracteres). */
export function validatePhone(value?: string | null): ProfileValidationResult {
  if (!value || value.trim().length === 0) {
    return { valid: true };
  }

  if (value.trim().length > PHONE_MAX_LENGTH) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `El teléfono no puede superar los ${PHONE_MAX_LENGTH} caracteres.`,
    };
  }

  return { valid: true };
}

/** Valida la URL de fotografía de perfil (opcional; si se provee, URL válida http/https y límite según rol). */
export function validatePhotoUrl(
  value?: string | null,
  role: 'CLIENT' | 'PROFESSIONAL' = 'CLIENT',
): ProfileValidationResult {
  if (!value || value.trim().length === 0) {
    return { valid: true };
  }

  const maxLength =
    role === 'CLIENT' ? CLIENT_PHOTO_URL_MAX_LENGTH : PROFESSIONAL_PHOTO_URL_MAX_LENGTH;

  if (value.trim().length > maxLength) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `La URL de la foto no puede superar los ${maxLength} caracteres.`,
    };
  }

  if (!isValidHttpUrl(value)) {
    return {
      valid: false,
      code: 'INVALID_URL',
      message: 'Ingresá una URL válida con protocolo http o https.',
    };
  }

  return { valid: true };
}

export function validateClientPhotoUrl(value?: string | null): ProfileValidationResult {
  return validatePhotoUrl(value, 'CLIENT');
}

export function validateProfessionalPhotoUrl(value?: string | null): ProfileValidationResult {
  return validatePhotoUrl(value, 'PROFESSIONAL');
}

/** Valida la zona o ubicación aproximada (opcional; si se provee, máximo 150 caracteres). */
export function validateLocationZone(value?: string | null): ProfileValidationResult {
  if (!value || value.trim().length === 0) {
    return { valid: true };
  }

  if (value.trim().length > LOCATION_ZONE_MAX_LENGTH) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `La ubicación no puede superar los ${LOCATION_ZONE_MAX_LENGTH} caracteres.`,
    };
  }

  return { valid: true };
}

/** Valida el tipo de credencial autodeclarada (obligatorio dentro de los tipos permitidos). */
export function validateCredentialType(type: unknown): ProfileValidationResult {
  if (typeof type === 'string' && VALID_CREDENTIAL_TYPES.includes(type as CredentialType)) {
    return { valid: true };
  }

  return {
    valid: false,
    code: 'INVALID_TYPE',
    message: 'Seleccioná un tipo de credencial válido.',
  };
}

/** Valida el título de la credencial (obligatorio, no blanco, máximo 150 caracteres). */
export function validateCredentialTitle(title: string): ProfileValidationResult {
  if (!title || title.trim().length === 0) {
    return {
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'El título no puede quedar vacío.',
    };
  }

  if (title.trim().length > CREDENTIAL_TITLE_MAX_LENGTH) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `El título no puede superar los ${CREDENTIAL_TITLE_MAX_LENGTH} caracteres.`,
    };
  }

  return { valid: true };
}

/** Valida la entidad emisora de la credencial (opcional; si se provee, máximo 150 caracteres). */
export function validateCredentialIssuer(issuer?: string | null): ProfileValidationResult {
  if (!issuer || issuer.trim().length === 0) {
    return { valid: true };
  }

  if (issuer.trim().length > CREDENTIAL_ISSUER_MAX_LENGTH) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `El emisor no puede superar los ${CREDENTIAL_ISSUER_MAX_LENGTH} caracteres.`,
    };
  }

  return { valid: true };
}

/** Valida el número de matrícula o credencial (opcional; si se provee, máximo 100 caracteres). */
export function validateCredentialLicenseNumber(
  licenseNumber?: string | null,
): ProfileValidationResult {
  if (!licenseNumber || licenseNumber.trim().length === 0) {
    return { valid: true };
  }

  if (licenseNumber.trim().length > CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `La matrícula no puede superar los ${CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH} caracteres.`,
    };
  }

  return { valid: true };
}

/** Valida el año de emisión (opcional; si se provee, entero entre 1900 y 2100). */
export function validateCredentialYear(
  value?: string | number | null,
): ProfileValidationResult {
  if (value === undefined || value === null || String(value).trim().length === 0) {
    return { valid: true };
  }

  const parsed = typeof value === 'number' ? value : Number(value);
  if (
    !Number.isInteger(parsed) ||
    parsed < CREDENTIAL_YEAR_MIN ||
    parsed > CREDENTIAL_YEAR_MAX
  ) {
    return {
      valid: false,
      code: 'INVALID_YEAR',
      message: `El año debe ser un número entero entre ${CREDENTIAL_YEAR_MIN} y ${CREDENTIAL_YEAR_MAX}.`,
    };
  }

  return { valid: true };
}

/** Valida que el profesional conserve al menos una especialidad técnica. */
export function validateSpecialties(specialtyIds: readonly string[]): ProfileValidationResult {
  if (!specialtyIds || specialtyIds.length === 0) {
    return {
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'Debés conservar al menos una especialidad.',
    };
  }

  return { valid: true };
}

function isAllowedDocumentExtension(extension: string): boolean {
  return ALLOWED_DOCUMENT_EXTENSIONS.some((ext) => ext === extension);
}

function isAllowedDocumentMimeType(mimeType: string): boolean {
  return ALLOWED_DOCUMENT_MIME_TYPES.some((m) => m === mimeType);
}

function isAllowedPhotoExtension(extension: string): boolean {
  return ALLOWED_PROFILE_PHOTO_EXTENSIONS.some((ext) => ext === extension);
}

function isAllowedPhotoMimeType(mimeType: string): boolean {
  return ALLOWED_PROFILE_PHOTO_MIME_TYPES.some((m) => m === mimeType);
}

/**
 * Valida un archivo de comprobante documental para credencial técnica.
 * Cumple con límites de tamaño (<= 5 MB), tipos MIME (PDF, JPG, JPEG, PNG, WEBP) y contenido no vacío.
 */
export function validateProfileDocument(file: File): ProfileValidationResult {
  if (file.size <= 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná un archivo no vacío.',
    };
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = file.type.trim().toLowerCase();

  if (
    !isAllowedDocumentExtension(extension) ||
    (mimeType !== '' && (!isAllowedDocumentMimeType(mimeType) || !isMimeTypeCompatibleWithExtension(file.name, mimeType)))
  ) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo supera el límite máximo de 5 MB',
    };
  }

  return { valid: true };
}

/**
 * Valida un archivo de imagen para la foto de perfil (cliente o profesional).
 * <p>
 * Aplica las mismas reglas que el backend en {@code ImageValidationService}:
 * formato JPG, JPEG, PNG o WEBP y un máximo de 5 MB. El contenido real del archivo
 * se verifica en el backend por magic bytes.
 */
export function validateProfilePhotoFile(file: File): ProfileValidationResult {
  if (file.size <= 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná una imagen no vacía.',
    };
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = file.type.trim().toLowerCase();

  if (
    !isAllowedPhotoExtension(extension) ||
    (mimeType !== '' && (!isAllowedPhotoMimeType(mimeType) || !isMimeTypeCompatibleWithExtension(file.name, mimeType)))
  ) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo supera el tamaño máximo permitido de 5 MB.',
    };
  }

  return { valid: true };
}
