import { isValidUuid } from './uuid';
import { isMimeTypeCompatibleWithExtension } from './fileUpload';

export const MAX_PORTFOLIO_WORKS = 4;
export const MAX_PHOTOS_PER_WORK = 5;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_TEXT_LENGTH = 200;
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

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
  currentPhotoCount: number,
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

  if (!isAllowedExtension(extension) || (mimeType !== '' && (!isAllowedMimeType(mimeType) || !isMimeTypeCompatibleWithExtension(file.name, mimeType)))) {
    return {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo supera el tamaño máximo permitido de 5 MB.',
    };
  }

  if (currentPhotoCount >= MAX_PHOTOS_PER_WORK) {
    return {
      valid: false,
      code: 'LIMIT_REACHED',
      message: `Ya alcanzaste el límite de ${MAX_PHOTOS_PER_WORK} fotos en este trabajo.`,
    };
  }

  return { valid: true };
}

export function validatePortfolioFiles(
  files: readonly File[],
): PortfolioValidationResult {
  if (files.length === 0) {
    return {
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná al menos una foto para crear el trabajo.',
    };
  }

  if (files.length > MAX_PHOTOS_PER_WORK) {
    return {
      valid: false,
      code: 'LIMIT_REACHED',
      message: `Podés subir hasta ${MAX_PHOTOS_PER_WORK} fotos por trabajo.`,
    };
  }

  for (let index = 0; index < files.length; index += 1) {
    const validation = validatePortfolioFile(files[index], index);
    if (!validation.valid) {
      return validation;
    }
  }

  return { valid: true };
}

export function validatePortfolioWorkLimit(currentWorkCount: number): PortfolioValidationResult {
  if (currentWorkCount >= MAX_PORTFOLIO_WORKS) {
    return {
      valid: false,
      code: 'LIMIT_REACHED',
      message: `Ya alcanzaste el límite de ${MAX_PORTFOLIO_WORKS} trabajos.`,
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
  maxItems: number = MAX_PORTFOLIO_WORKS,
): PortfolioValidationResult {
  const allIds = [...ids, ...currentIds];

  if (allIds.some((id) => !isValidUuid(id))) {
    return {
      valid: false,
      code: 'INVALID_ID',
      message: 'El identificador del elemento no es válido.',
    };
  }

  if (ids.length > maxItems) {
    return {
      valid: false,
      code: 'LIMIT_REACHED',
      message: `No se pueden ordenar más de ${maxItems} elementos.`,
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
      message: 'El orden enviado no coincide con los elementos actuales.',
    };
  }

  return { valid: true };
}
