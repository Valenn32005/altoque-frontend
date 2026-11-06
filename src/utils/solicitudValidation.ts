/**
 * Validaciones client-side de la publicación de solicitudes (US 5).
 * Espeja las reglas de `ServiceRequestRules` del backend.
 */

export const MAX_TITLE_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 500;
export const MAX_LOCATION_LENGTH = 255;
export const MAX_AVAILABILITY_LENGTH = 255;
export const MAX_REQUEST_PHOTOS = 5;
export const MAX_TOTAL_REQUEST_PHOTOS_BYTES = 30 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export interface SolicitudValidationResult {
  readonly valid: boolean;
  readonly code?:
    | 'REQUIRED'
    | 'TEXT_TOO_LONG'
    | 'INVALID_FORMAT'
    | 'EMPTY_FILE'
    | 'FILE_TOO_LARGE'
    | 'LIMIT_REACHED';
  readonly message?: string;
}

function isAllowedExtension(extension: string): boolean {
  return ALLOWED_EXTENSIONS.some((allowedExtension) => allowedExtension === extension);
}

function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.some((allowedMimeType) => allowedMimeType === mimeType);
}

/** Texto obligatorio con máximo. El mensaje usa la etiqueta y el género recibidos. */
export function validateRequiredText(
  value: string,
  maxLength: number,
  label: string,
  gender: 'm' | 'f' = 'm',
): SolicitudValidationResult {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return {
      valid: false,
      code: 'REQUIRED',
      message: `${label} es obligatori${gender === 'f' ? 'a' : 'o'}.`,
    };
  }

  if (trimmed.length > maxLength) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: `${label} no puede superar los ${maxLength} caracteres.`,
    };
  }

  return { valid: true };
}

/** US 4B: texto opcional con límite. Devuelve el mensaje de error o undefined. */
export function validateOptionalLimit(
  value: string,
  maxLength: number,
  label: string,
): string | undefined {
  return value.trim().length > maxLength
    ? `${label} no puede superar los ${maxLength} caracteres.`
    : undefined;
}

/**
 * Fotos adjuntas de la solicitud: opcionales. Cuando se adjuntan, entre 1 y 5
 * archivos .jpg/.jpeg/.png con un peso total de hasta 30 MB. WebP no se admite
 * en solicitudes aunque sí en otros módulos (portfolio, chat, perfil).
 */
export function validateSolicitudFiles(files: readonly File[]): SolicitudValidationResult {
  if (files.length > MAX_REQUEST_PHOTOS) {
    return {
      valid: false,
      code: 'LIMIT_REACHED',
      message: `Podés adjuntar hasta ${MAX_REQUEST_PHOTOS} fotos por solicitud.`,
    };
  }

  let totalBytes = 0;

  for (const file of files) {
    if (file.size <= 0) {
      return {
        valid: false,
        code: 'EMPTY_FILE',
        message: 'Un archivo seleccionado está vacío.',
      };
    }

    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const mimeType = file.type.trim().toLowerCase();

    if (!isAllowedExtension(extension) || (mimeType !== '' && (!isAllowedMimeType(mimeType) || !isMimeTypeCompatibleWithExtension(file.name, mimeType)))) {
      return {
        valid: false,
        code: 'INVALID_FORMAT',
        message: 'Formato no válido. Solo se admiten JPG, JPEG o PNG.',
      };
    }

    totalBytes += file.size;
  }

  if (totalBytes > MAX_TOTAL_REQUEST_PHOTOS_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El peso total de las fotos supera los 30 MB.',
    };
  }

  return { valid: true };
}
import { isMimeTypeCompatibleWithExtension } from './fileUpload';
