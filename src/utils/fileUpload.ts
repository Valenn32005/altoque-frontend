/**
 * Utilidades compartidas para cargar archivos por selector, portapapeles y
 * arrastrar y soltar. Centraliza la extracción desde el portapapeles y la
 * normalización de imágenes pegadas, que algunos sistemas operativos entregan
 * sin nombre o sin extensión.
 */

export const IMAGE_FILE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;
export const DOCUMENT_FILE_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp'] as const;

const MIME_TO_EXTENSION: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

/** Verifica la pareja extensión/MIME declarada; un MIME vacío se deja al backend. */
export function isMimeTypeCompatibleWithExtension(fileName: string, mimeType: string): boolean {
  const normalizedMime = mimeType.trim().toLowerCase();
  if (!normalizedMime) return true;
  const extension = getFileExtension(fileName);
  const expectedExtension = MIME_TO_EXTENSION[normalizedMime];
  return expectedExtension !== undefined &&
    (expectedExtension === 'jpg' ? extension === 'jpg' || extension === 'jpeg' : extension === expectedExtension);
}

/** Devuelve la extensión en minúsculas del nombre, o cadena vacía si no tiene. */
export function getFileExtension(fileName: string): string {
  return fileName.split('.').pop()?.toLowerCase() ?? '';
}

/** Comprueba si el nombre del archivo termina en alguna de las extensiones permitidas. */
export function hasFileExtension(
  fileName: string,
  allowedExtensions: readonly string[],
): boolean {
  return allowedExtensions.some(
    (extension) => extension === getFileExtension(fileName),
  );
}

/** Traduce un MIME type admitido a su extensión canónica. */
export function getExtensionForMimeType(mimeType: string): string | null {
  return MIME_TO_EXTENSION[mimeType.trim().toLowerCase()] ?? null;
}

/** Indica si el archivo es una imagen según su MIME type. */
export function isImageFile(file: File): boolean {
  return file.type.trim().toLowerCase().startsWith('image/');
}

/**
 * Indica si el foco está en un campo donde Ctrl+V debe pegar texto en lugar de
 * interpretarse como carga de imagen. Los inputs de tipo `file` sí permiten
 * usar el atajo para pegar imágenes.
 */
export function isTextEntryTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable || target.tagName === 'TEXTAREA') {
    return true;
  }

  if (target.tagName === 'INPUT') {
    return (target as HTMLInputElement).type !== 'file';
  }

  return false;
}

/**
 * Completa el nombre de un archivo pegado sin extensión reconocible. Si el MIME
 * type no permite inferir una extensión válida se devuelve el archivo original
 * para que el validador del formulario informe el error correspondiente.
 */
export function normalizePastedFile(
  file: File,
  index: number,
  allowedExtensions: readonly string[] = IMAGE_FILE_EXTENSIONS,
  namePrefix = 'imagen-pegada',
): File {
  if (hasFileExtension(file.name, allowedExtensions)) {
    return file;
  }

  const inferredExtension = getExtensionForMimeType(file.type);
  if (!inferredExtension || !allowedExtensions.includes(inferredExtension)) {
    return file;
  }

  const baseName = file.name.replace(/\.[^./\\]+$/, '').trim();
  const fallbackName = `${namePrefix}-${Date.now()}-${index + 1}`;

  return new File([file], `${baseName || fallbackName}.${inferredExtension}`, {
    type: file.type,
    lastModified: file.lastModified,
  });
}

/**
 * Extrae los archivos de un evento `paste` nativo. Admite tanto `items` como
 * `files`, que distintos navegadores completan de forma alternativa.
 */
export function getClipboardFiles(
  clipboardData: DataTransfer | null,
  acceptFile: (file: File) => boolean = () => true,
): File[] {
  if (!clipboardData) {
    return [];
  }

  const filesFromItems = Array.from(clipboardData.items ?? [])
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null)
    .filter(acceptFile);

  if (filesFromItems.length > 0) {
    return filesFromItems;
  }

  return Array.from(clipboardData.files ?? []).filter(acceptFile);
}

/**
 * Convierte las imágenes expuestas por la Clipboard API (usada por el menú
 * contextual) en archivos, que es lo que consumen los formularios.
 */
export async function getClipboardApiFiles(
  items: readonly ClipboardItem[],
  mimeTypePrefixes: readonly string[] = ['image/'],
  namePrefix = 'imagen-pegada',
): Promise<File[]> {
  const timestamp = Date.now();
  const files: File[] = [];

  for (const item of items) {
    const mimeType = item.types.find((type) =>
      mimeTypePrefixes.some((prefix) => type.startsWith(prefix)),
    );

    if (!mimeType) {
      continue;
    }

    const blob = await item.getType(mimeType);
    const extension = getExtensionForMimeType(mimeType) ?? 'png';

    files.push(
      new File([blob], `${namePrefix}-${timestamp}-${files.length + 1}.${extension}`, {
        type: mimeType,
      }),
    );
  }

  return files;
}
