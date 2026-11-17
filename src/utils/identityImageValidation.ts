import {
  IDENTITY_IMAGE_KIND_LABELS,
  MAX_IDENTITY_IMAGE_BYTES,
} from '../types/identityVerification';
import type { IdentityVerificationImageKind } from '../types/identityVerification';

const ALLOWED_EXTENSIONS: readonly string[] = ['jpg', 'jpeg', 'png'];
const ALLOWED_MIME_TYPES: readonly string[] = ['image/jpeg', 'image/png'];

/** Artículo + etiqueta, p. ej. "el frente del DNI", "la selfie". */
function withArticle(kind: IdentityVerificationImageKind): string {
  const label = IDENTITY_IMAGE_KIND_LABELS[kind];
  return kind === 'SELFIE' ? `la ${label}` : `el ${label}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function hasAllowedFormat(file: File): boolean {
  const extension = file.name.includes('.')
    ? (file.name.split('.').pop() ?? '').toLowerCase()
    : '';
  const typeAllowed =
    file.type === '' || ALLOWED_MIME_TYPES.includes(file.type.toLowerCase());
  return typeAllowed && ALLOWED_EXTENSIONS.includes(extension);
}

/**
 * Valida una imagen del proceso (presencia, no vacía, JPG/JPEG/PNG y ≤ 5 MB).
 * Devuelve el mensaje de error o `null` si es válida. La nitidez, el rostro y el
 * gesto los valida el backend.
 */
export function validateIdentityImage(
  kind: IdentityVerificationImageKind,
  file: File | null | undefined,
): string | null {
  const label = IDENTITY_IMAGE_KIND_LABELS[kind];
  const named = withArticle(kind);

  if (!file) {
    return kind === 'SELFIE'
      ? 'Seleccioná la selfie.'
      : `Seleccioná la foto del ${label}.`;
  }

  if (file.size === 0) {
    return `El archivo ${kind === 'SELFIE' ? 'de la' : 'del'} ${label} está vacío. Elegí otra imagen.`;
  }

  if (!hasAllowedFormat(file)) {
    return kind === 'SELFIE'
      ? 'La selfie debe ser JPG, JPEG o PNG.'
      : `La foto del ${label} debe ser JPG, JPEG o PNG.`;
  }

  if (file.size > MAX_IDENTITY_IMAGE_BYTES) {
    return `${capitalize(named)} supera los 5 MB. Elegí una imagen más liviana.`;
  }

  return null;
}

/** Identifica la imagen afectada a partir de un motivo o mensaje del backend. */
export function inferIdentityImageKind(
  text: string,
): IdentityVerificationImageKind | undefined {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

  if (/\b(dorso|reverso|atras)\b/.test(normalized)) {
    return 'DNI_BACK';
  }
  if (/\b(frente|anverso|frontal)\b/.test(normalized)) {
    return 'DNI_FRONT';
  }
  if (/\b(selfie|rostro|gesto)\b/.test(normalized)) {
    return 'SELFIE';
  }
  return undefined;
}
