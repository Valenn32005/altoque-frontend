/**
 * Validación cliente de imágenes del chat (US 16).
 *
 * Reglas de negocio (paridad con `ChatRules` del backend):
 * - Extensiones permitidas: jpg, jpeg, png y webp.
 * - Tipos MIME permitidos: image/jpeg, image/png y image/webp.
 * - Tamaño máximo por archivo: 5 MB (5 242 880 bytes).
 *
 * El contenido real (magic bytes) lo valida el backend; aquí solo se evita
 * despachar peticiones que ya se sabe que serán rechazadas.
 */
import {
  IMAGE_FILE_EXTENSIONS,
  getFileExtension,
  hasFileExtension,
  isMimeTypeCompatibleWithExtension,
} from './fileUpload';

export const CHAT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const CHAT_ALLOWED_EXTENSIONS = IMAGE_FILE_EXTENSIONS;
export const CHAT_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type ChatImageValidationCode =
  | 'EMPTY_FILE'
  | 'INVALID_FORMAT'
  | 'FILE_TOO_LARGE';

export interface ChatImageValidationResult {
  readonly valid: boolean;
  readonly code?: ChatImageValidationCode;
  readonly message?: string;
}

function isAllowedMimeType(mimeType: string): boolean {
  return CHAT_ALLOWED_MIME_TYPES.some(
    (allowedMimeType) => allowedMimeType === mimeType,
  );
}

export function validateChatImage(file: File): ChatImageValidationResult {
  if (file.size <= 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná una imagen válida.',
    };
  }

  const mimeType = file.type.trim().toLowerCase();
  if (
    !hasFileExtension(file.name, CHAT_ALLOWED_EXTENSIONS) ||
    (mimeType !== '' && (!isAllowedMimeType(mimeType) || !isMimeTypeCompatibleWithExtension(file.name, mimeType)))
  ) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido. Solo se aceptan imágenes .jpg, .jpeg, .png o .webp.',
    };
  }

  if (file.size > CHAT_MAX_IMAGE_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'La imagen supera el tamaño máximo permitido de 5 MB.',
    };
  }

  return { valid: true };
}

/** Extensión canónica de una imagen válida, usada por el mock. */
export function getChatImageExtension(file: File): 'jpg' | 'png' | 'webp' {
  const extension = getFileExtension(file.name);
  return extension === 'png' || extension === 'webp' ? extension : 'jpg';
}

/** Formatea bytes como "3,4 MB" o "512 KB" para mensajes de UI. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  const megabytes = bytes / (1024 * 1024);
  if (megabytes >= 1) {
    return `${megabytes.toFixed(1).replace('.', ',')} MB`;
  }
  const kilobytes = Math.max(1, Math.round(bytes / 1024));
  return `${kilobytes} KB`;
}
