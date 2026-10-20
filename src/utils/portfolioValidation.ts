import { isValidUuid } from './uuid';

export const MAX_PORTFOLIO_ITEMS = 5;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 200;
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export interface PortfolioValidationResult {
  readonly valid: boolean;
  readonly code?:
    | 'EMPTY_FILE'
    | 'INVALID_FORMAT'
    | 'FILE_TOO_LARGE'
    | 'LIMIT_REACHED'
    | 'TEXT_TOO_LONG'
    | 'INVALID_ID'
    | 'INVALID_REORDER';
  readonly message?: string;
}

function isAllowedExtension(extension: string): boolean {
  return ALLOWED_EXTENSIONS.some((allowedExtension) => allowedExtension === extension);
}

function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.some((allowedMimeType) => allowedMimeType === mimeType);
}

export function validatePortfolioFile(
  file: File,
  currentCount: number,
): PortfolioValidationResult {
  if (file.size <= 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná un archivo de imagen.',
    };
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = file.type.trim().toLowerCase();

  if (!isAllowedExtension(extension) || (mimeType !== '' && !isAllowedMimeType(mimeType))) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no válido. Solo se admiten JPG, JPEG o PNG.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo supera el tamaño máximo permitido de 5 MB.',
    };
  }

  if (currentCount >= MAX_PORTFOLIO_ITEMS) {
    return {
      valid: false,
      code: 'LIMIT_REACHED',
      message: 'Ya alcanzaste el límite de 5 fotos.',
    };
  }

  return { valid: true };
}

export function validatePortfolioText(value: string): PortfolioValidationResult {
  if (value.trim().length > MAX_TEXT_LENGTH) {
    return {
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'No puede superar los 200 caracteres.',
    };
  }

  return { valid: true };
}

export function normalizePortfolioText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateReorder(
  ids: readonly string[],
  currentIds: readonly string[],
): PortfolioValidationResult {
  const allIds = [...ids, ...currentIds];

  if (allIds.some((id) => !isValidUuid(id))) {
    return {
      valid: false,
      code: 'INVALID_ID',
      message: 'El identificador de la foto no es válido.',
    };
  }

  const uniqueIds = new Set(ids);
  const currentIdSet = new Set(currentIds);

  if (
    ids.length !== currentIds.length ||
    uniqueIds.size !== ids.length ||
    currentIdSet.size !== currentIds.length ||
    [...uniqueIds].some((id) => !currentIdSet.has(id))
  ) {
    return {
      valid: false,
      code: 'INVALID_REORDER',
      message: 'El orden enviado no coincide con las fotos actuales.',
    };
  }

  return { valid: true };
}
