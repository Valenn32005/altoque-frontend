import { describe, expect, it } from 'vitest';
import {
  CHAT_MAX_IMAGE_BYTES,
  formatFileSize,
  getChatImageExtension,
  validateChatImage,
} from './chatValidation';

function createFile(
  name: string,
  type: string,
  size: number,
): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('validateChatImage (US 16)', () => {
  it('acepta un JPG de 3 MB', () => {
    const result = validateChatImage(
      createFile('falla.jpg', 'image/jpeg', 3 * 1024 * 1024),
    );

    expect(result.valid).toBe(true);
  });

  it('acepta un PNG de 512 KB', () => {
    expect(
      validateChatImage(createFile('falla.png', 'image/png', 512 * 1024)).valid,
    ).toBe(true);
  });

  it('acepta un WebP de 1 MB y conserva su extensión', () => {
    const file = createFile('falla.webp', 'image/webp', 1024 * 1024);

    expect(validateChatImage(file).valid).toBe(true);
    expect(getChatImageExtension(file)).toBe('webp');
  });

  it('rechaza un archivo vacío', () => {
    const result = validateChatImage(createFile('vacio.jpg', 'image/jpeg', 0));

    expect(result).toMatchObject({
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná una imagen válida.',
    });
  });

  it('rechaza un GIF', () => {
    const result = validateChatImage(createFile('falla.gif', 'image/gif', 1024));

    expect(result.valid).toBe(false);
    expect(result.code).toBe('INVALID_FORMAT');
  });

  it('rechaza un archivo renombrado a .jpg con MIME no permitido', () => {
    const result = validateChatImage(
      createFile('documento.jpg', 'application/pdf', 1024),
    );

    expect(result.valid).toBe(false);
    expect(result.code).toBe('INVALID_FORMAT');
  });

  it('acepta exactamente 5242880 bytes (5 MB)', () => {
    const result = validateChatImage(
      createFile('limite.jpg', 'image/jpeg', CHAT_MAX_IMAGE_BYTES),
    );

    expect(result.valid).toBe(true);
  });

  it('rechaza 5242881 bytes (5 MB + 1 byte)', () => {
    const result = validateChatImage(
      createFile('excedido.jpg', 'image/jpeg', CHAT_MAX_IMAGE_BYTES + 1),
    );

    expect(result).toMatchObject({
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'La imagen supera el tamaño máximo permitido de 5 MB.',
    });
  });
});

describe('formatFileSize', () => {
  it('formatea megabytes con coma decimal', () => {
    expect(formatFileSize(3.4 * 1024 * 1024)).toBe('3,4 MB');
  });

  it('formatea kilobytes para archivos chicos', () => {
    expect(formatFileSize(512 * 1024)).toBe('512 KB');
  });

  it('devuelve 0 KB para valores inválidos', () => {
    expect(formatFileSize(0)).toBe('0 KB');
  });
});

describe('getChatImageExtension', () => {
  it('devuelve png para archivos .png', () => {
    expect(getChatImageExtension(createFile('foto.PNG', 'image/png', 10))).toBe(
      'png',
    );
  });

  it('devuelve jpg para archivos jpeg', () => {
    expect(
      getChatImageExtension(createFile('foto.jpeg', 'image/jpeg', 10)),
    ).toBe('jpg');
  });
});
