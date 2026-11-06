import { describe, expect, it } from 'vitest';
import {
  MAX_AVAILABILITY_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_LOCATION_LENGTH,
  MAX_REQUEST_PHOTOS,
  MAX_TITLE_LENGTH,
  MAX_TOTAL_REQUEST_PHOTOS_BYTES,
  validateRequiredText,
  validateSolicitudFiles,
} from './solicitudValidation';

function fileWith(name: string, sizeBytes: number, type: string): File {
  return new File([new Blob([new Uint8Array(sizeBytes)])], name, { type });
}

const imageFile = (sizeBytes = 1024) => fileWith('foto.jpg', sizeBytes, 'image/jpeg');

describe('validateRequiredText', () => {
  it('rechaza vacío o solo espacios', () => {
    const result = validateRequiredText('   ', 200, 'El título');
    expect(result.valid).toBe(false);
    expect(result.code).toBe('REQUIRED');
    expect(result.message).toBe('El título es obligatorio.');
  });

  it('acepta texto dentro del máximo', () => {
    expect(validateRequiredText('Reparación', 200, 'El título').valid).toBe(true);
  });

  it('rechaza texto que supera el máximo', () => {
    const result = validateRequiredText('x'.repeat(MAX_DESCRIPTION_LENGTH + 1), MAX_DESCRIPTION_LENGTH, 'La descripción');
    expect(result.valid).toBe(false);
    expect(result.code).toBe('TEXT_TOO_LONG');
    expect(result.message).toBe(`La descripción no puede superar los ${MAX_DESCRIPTION_LENGTH} caracteres.`);
  });

  it('usa el label recibido en cada máximo', () => {
    expect(validateRequiredText('x'.repeat(MAX_TITLE_LENGTH + 1), MAX_TITLE_LENGTH, 'El título').message)
      .toBe(`El título no puede superar los ${MAX_TITLE_LENGTH} caracteres.`);
    expect(validateRequiredText('x'.repeat(MAX_LOCATION_LENGTH + 1), MAX_LOCATION_LENGTH, 'La ubicación').valid)
      .toBe(false);
    expect(validateRequiredText('x'.repeat(MAX_AVAILABILITY_LENGTH + 1), MAX_AVAILABILITY_LENGTH, 'La disponibilidad').valid)
      .toBe(false);
  });
});

describe('validateSolicitudFiles', () => {
  it('acepta la ausencia de fotos porque adjuntarlas es opcional', () => {
    expect(validateSolicitudFiles([]).valid).toBe(true);
  });

  it('rechaza más de 5 fotos', () => {
    const files = Array.from({ length: MAX_REQUEST_PHOTOS + 1 }, (_, index) =>
      fileWith(`foto-${index}.jpg`, 10, 'image/jpeg'),
    );
    const result = validateSolicitudFiles(files);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('LIMIT_REACHED');
  });

  it('rechaza formatos no permitidos', () => {
    const result = validateSolicitudFiles([fileWith('documento.pdf', 10, 'application/pdf')]);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('INVALID_FORMAT');
    expect(result.message).toBe('Formato no válido. Solo se admiten JPG, JPEG o PNG.');
  });

  it('rechaza WebP aunque sea una imagen válida', () => {
    const result = validateSolicitudFiles([fileWith('foto.webp', 10, 'image/webp')]);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('INVALID_FORMAT');
  });

  it('rechaza archivos vacíos', () => {
    const result = validateSolicitudFiles([fileWith('vacio.jpg', 0, 'image/jpeg')]);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('EMPTY_FILE');
  });

  it('rechaza cuando el peso total supera los 30 MB', () => {
    const half = MAX_TOTAL_REQUEST_PHOTOS_BYTES / 2 + 1;
    const result = validateSolicitudFiles([imageFile(half), imageFile(half)]);
    expect(result.valid).toBe(false);
    expect(result.code).toBe('FILE_TOO_LARGE');
    expect(result.message).toBe('El peso total de las fotos supera los 30 MB.');
  });

  it('acepta una foto individual grande dentro del límite total', () => {
    expect(validateSolicitudFiles([imageFile(20 * 1024 * 1024)]).valid).toBe(true);
  });
});
