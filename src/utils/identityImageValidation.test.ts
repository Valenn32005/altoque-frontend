import { describe, expect, it } from 'vitest';
import {
  inferIdentityImageKind,
  validateIdentityImage,
} from './identityImageValidation';
import { MAX_IDENTITY_IMAGE_BYTES } from '../types/identityVerification';

function makeFile(name: string, type: string, size: number): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

describe('validateIdentityImage', () => {
  it('exige la imagen y nombra cuál falta', () => {
    expect(validateIdentityImage('DNI_FRONT', null)).toBe(
      'Seleccioná la foto del frente del DNI.',
    );
    expect(validateIdentityImage('SELFIE', undefined)).toContain('selfie');
  });

  it('rechaza archivos vacíos', () => {
    expect(validateIdentityImage('DNI_FRONT', makeFile('a.jpg', 'image/jpeg', 0))).toBe(
      'El archivo del frente del DNI está vacío. Elegí otra imagen.',
    );
  });

  it('rechaza formatos distintos de JPG/JPEG/PNG', () => {
    expect(validateIdentityImage('DNI_BACK', makeFile('a.gif', 'image/gif', 10))).toBe(
      'La foto del dorso del DNI debe ser JPG, JPEG o PNG.',
    );
    expect(validateIdentityImage('SELFIE', makeFile('a.pdf', 'application/pdf', 10))).toContain(
      'selfie',
    );
  });

  it('acepta exactamente 5 MB y rechaza más', () => {
    expect(
      validateIdentityImage('SELFIE', makeFile('a.png', 'image/png', MAX_IDENTITY_IMAGE_BYTES)),
    ).toBeNull();
    expect(
      validateIdentityImage(
        'SELFIE',
        makeFile('a.png', 'image/png', MAX_IDENTITY_IMAGE_BYTES + 1),
      ),
    ).toBe('La selfie supera los 5 MB. Elegí una imagen más liviana.');
  });
});

describe('inferIdentityImageKind', () => {
  it('detecta la imagen a partir del motivo', () => {
    expect(inferIdentityImageKind('El frente del DNI no es legible')).toBe('DNI_FRONT');
    expect(inferIdentityImageKind('No se pudo leer el dorso')).toBe('DNI_BACK');
    expect(inferIdentityImageKind('No se detectó el rostro en la selfie')).toBe('SELFIE');
    expect(inferIdentityImageKind('Error genérico')).toBeUndefined();
  });
});
