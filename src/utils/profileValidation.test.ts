import { describe, expect, it } from 'vitest';
import {
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_PROFILE_PHOTO_EXTENSIONS,
  ALLOWED_PROFILE_PHOTO_MIME_TYPES,
  CLIENT_NAME_MAX_LENGTH,
  CLIENT_PHOTO_URL_MAX_LENGTH,
  CREDENTIAL_ISSUER_MAX_LENGTH,
  CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH,
  CREDENTIAL_TITLE_MAX_LENGTH,
  LOCATION_ZONE_MAX_LENGTH,
  MAX_FILE_SIZE_BYTES,
  PHONE_MAX_LENGTH,
  PROFESSIONAL_NAME_MAX_LENGTH,
  PROFESSIONAL_PHOTO_URL_MAX_LENGTH,
  isValidHttpUrl,
  validateClientFullName,
  validateClientPhotoUrl,
  validateCredentialIssuer,
  validateCredentialLicenseNumber,
  validateCredentialTitle,
  validateCredentialType,
  validateCredentialYear,
  validateFullName,
  validateLocationZone,
  validatePhone,
  validatePhotoUrl,
  validateProfessionalFullName,
  validateProfessionalPhotoUrl,
  validateProfileDocument,
  validateProfilePhotoFile,
  validateSpecialties,
} from './profileValidation';

function makeFile(name: string, type: string, size = 1): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe('isValidHttpUrl', () => {
  it('acepta URLs HTTP y HTTPS válidas', () => {
    expect(isValidHttpUrl('https://ejemplo.com/avatar.jpg')).toBe(true);
    expect(isValidHttpUrl('http://localhost:3000/foto.png')).toBe(true);
    expect(isValidHttpUrl('  https://s3.amazonaws.com/bucket/user.jpeg  ')).toBe(true);
  });

  it('rechaza esquemas peligrosos como javascript:, data:, file: y ftp:', () => {
    expect(isValidHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(false);
    expect(isValidHttpUrl('file:///etc/passwd')).toBe(false);
    expect(isValidHttpUrl('ftp://ftp.ejemplo.com/archivo.pdf')).toBe(false);
  });

  it('rechaza cadenas vacías o URLs malformadas', () => {
    expect(isValidHttpUrl('')).toBe(false);
    expect(isValidHttpUrl('   ')).toBe(false);
    expect(isValidHttpUrl('no-es-una-url')).toBe(false);
    expect(isValidHttpUrl('http://')).toBe(false);
  });
});

describe('validateFullName', () => {
  it('acepta nombres válidos para cliente y profesional', () => {
    expect(validateFullName('Juan Pérez', 'CLIENT')).toEqual({ valid: true });
    expect(validateFullName('María González', 'PROFESSIONAL')).toEqual({ valid: true });
    expect(validateClientFullName('Ana López')).toEqual({ valid: true });
    expect(validateProfessionalFullName('Carlos Electricista')).toEqual({ valid: true });
  });

  it('rechaza nombres vacíos o compuestos únicamente por espacios en blanco con texto exacto', () => {
    const expected = {
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'El nombre no puede quedar vacío.',
    };

    expect(validateFullName('', 'CLIENT')).toEqual(expected);
    expect(validateFullName('   ', 'CLIENT')).toEqual(expected);
    expect(validateFullName('\t\n  ', 'PROFESSIONAL')).toEqual(expected);
  });

  it('valida límites de longitud para cliente (límite 255 y 256)', () => {
    const validAtLimit = 'A'.repeat(CLIENT_NAME_MAX_LENGTH);
    const exceeded = 'A'.repeat(CLIENT_NAME_MAX_LENGTH + 1);

    expect(validateClientFullName(validAtLimit)).toEqual({ valid: true });
    expect(validateClientFullName(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'El nombre no puede superar los 255 caracteres.',
    });
  });

  it('valida límites de longitud para profesional (límite 150 y 151)', () => {
    const validAtLimit = 'B'.repeat(PROFESSIONAL_NAME_MAX_LENGTH);
    const exceeded = 'B'.repeat(PROFESSIONAL_NAME_MAX_LENGTH + 1);

    expect(validateProfessionalFullName(validAtLimit)).toEqual({ valid: true });
    expect(validateProfessionalFullName(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'El nombre no puede superar los 150 caracteres.',
    });
  });
});

describe('validatePhone', () => {
  it('acepta valores vacíos, nulos o no definidos (opcional)', () => {
    expect(validatePhone('')).toEqual({ valid: true });
    expect(validatePhone('   ')).toEqual({ valid: true });
    expect(validatePhone(null)).toEqual({ valid: true });
    expect(validatePhone(undefined)).toEqual({ valid: true });
  });

  it('acepta teléfonos válidos en el límite exacto de 30 caracteres', () => {
    const validPhone = '+54 11 1234-5678 (int. 99)';
    expect(validatePhone(validPhone)).toEqual({ valid: true });

    const atLimit = '1'.repeat(PHONE_MAX_LENGTH);
    expect(validatePhone(atLimit)).toEqual({ valid: true });
  });

  it('rechaza teléfonos que superan los 30 caracteres', () => {
    const exceeded = '1'.repeat(PHONE_MAX_LENGTH + 1);
    expect(validatePhone(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'El teléfono no puede superar los 30 caracteres.',
    });
  });
});

describe('validatePhotoUrl', () => {
  it('acepta valores vacíos, nulos o no definidos (opcional)', () => {
    expect(validatePhotoUrl('')).toEqual({ valid: true });
    expect(validatePhotoUrl(null)).toEqual({ valid: true });
    expect(validatePhotoUrl(undefined)).toEqual({ valid: true });
    expect(validateClientPhotoUrl('')).toEqual({ valid: true });
    expect(validateProfessionalPhotoUrl(null)).toEqual({ valid: true });
  });

  it('acepta URLs HTTP/HTTPS válidas', () => {
    expect(validatePhotoUrl('https://ejemplo.com/avatar.jpg', 'CLIENT')).toEqual({ valid: true });
    expect(validatePhotoUrl('https://ejemplo.com/foto.png', 'PROFESSIONAL')).toEqual({
      valid: true,
    });
  });

  it('rechaza esquemas no seguros aunque tengan longitud válida', () => {
    expect(validatePhotoUrl('javascript:alert(1)', 'CLIENT')).toEqual({
      valid: false,
      code: 'INVALID_URL',
      message: 'Ingresá una URL válida con protocolo http o https.',
    });
    expect(validatePhotoUrl('data:image/png;base64,xxxx', 'PROFESSIONAL')).toEqual({
      valid: false,
      code: 'INVALID_URL',
      message: 'Ingresá una URL válida con protocolo http o https.',
    });
  });

  it('valida límites de longitud para cliente (512 y 513)', () => {
    const base = 'https://ejemplo.com/';
    const fillLength = CLIENT_PHOTO_URL_MAX_LENGTH - base.length;
    const validUrl = base + 'a'.repeat(fillLength);
    const exceededUrl = base + 'a'.repeat(fillLength + 1);

    expect(validateClientPhotoUrl(validUrl)).toEqual({ valid: true });
    expect(validateClientPhotoUrl(exceededUrl)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'La URL de la foto no puede superar los 512 caracteres.',
    });
  });

  it('valida límites de longitud para profesional (500 y 501)', () => {
    const base = 'https://ejemplo.com/';
    const fillLength = PROFESSIONAL_PHOTO_URL_MAX_LENGTH - base.length;
    const validUrl = base + 'b'.repeat(fillLength);
    const exceededUrl = base + 'b'.repeat(fillLength + 1);

    expect(validateProfessionalPhotoUrl(validUrl)).toEqual({ valid: true });
    expect(validateProfessionalPhotoUrl(exceededUrl)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'La URL de la foto no puede superar los 500 caracteres.',
    });
  });
});

describe('validateLocationZone', () => {
  it('acepta valores vacíos o no informados', () => {
    expect(validateLocationZone('')).toEqual({ valid: true });
    expect(validateLocationZone(null)).toEqual({ valid: true });
  });

  it('valida límites de longitud (150 y 151)', () => {
    const atLimit = 'Z'.repeat(LOCATION_ZONE_MAX_LENGTH);
    const exceeded = 'Z'.repeat(LOCATION_ZONE_MAX_LENGTH + 1);

    expect(validateLocationZone(atLimit)).toEqual({ valid: true });
    expect(validateLocationZone(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'La ubicación no puede superar los 150 caracteres.',
    });
  });
});

describe('validateCredentialType', () => {
  it('acepta los tipos editables de certificación y matrícula', () => {
    expect(validateCredentialType('OFFICIAL_LICENSE')).toEqual({ valid: true });
    expect(validateCredentialType('TECHNICAL_CERTIFICATION')).toEqual({ valid: true });
  });

  it('rechaza la declaración jurada como credencial editable', () => {
    expect(validateCredentialType('SWORN_STATEMENT')).toEqual({
      valid: false,
      code: 'INVALID_TYPE',
      message: 'Seleccioná un tipo de credencial válido.',
    });
  });

  it('rechaza tipos nulos, vacíos o desconocidos', () => {
    const expected = {
      valid: false,
      code: 'INVALID_TYPE',
      message: 'Seleccioná un tipo de credencial válido.',
    };

    expect(validateCredentialType('')).toEqual(expected);
    expect(validateCredentialType('ADMIN')).toEqual(expected);
    expect(validateCredentialType(null)).toEqual(expected);
    expect(validateCredentialType(123)).toEqual(expected);
  });
});

describe('validateCredentialTitle', () => {
  it('rechaza título vacío o solo espacios', () => {
    expect(validateCredentialTitle('')).toEqual({
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'El título no puede quedar vacío.',
    });
    expect(validateCredentialTitle('   ')).toEqual({
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'El título no puede quedar vacío.',
    });
  });

  it('valida límites de longitud (150 y 151)', () => {
    const atLimit = 'T'.repeat(CREDENTIAL_TITLE_MAX_LENGTH);
    const exceeded = 'T'.repeat(CREDENTIAL_TITLE_MAX_LENGTH + 1);

    expect(validateCredentialTitle(atLimit)).toEqual({ valid: true });
    expect(validateCredentialTitle(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'El título no puede superar los 150 caracteres.',
    });
  });
});

describe('validateCredentialIssuer', () => {
  it('acepta valor vacío (opcional)', () => {
    expect(validateCredentialIssuer('')).toEqual({ valid: true });
    expect(validateCredentialIssuer(null)).toEqual({ valid: true });
  });

  it('valida límites de longitud (150 y 151)', () => {
    const atLimit = 'E'.repeat(CREDENTIAL_ISSUER_MAX_LENGTH);
    const exceeded = 'E'.repeat(CREDENTIAL_ISSUER_MAX_LENGTH + 1);

    expect(validateCredentialIssuer(atLimit)).toEqual({ valid: true });
    expect(validateCredentialIssuer(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'El emisor no puede superar los 150 caracteres.',
    });
  });
});

describe('validateCredentialLicenseNumber', () => {
  it('acepta valor vacío (opcional)', () => {
    expect(validateCredentialLicenseNumber('')).toEqual({ valid: true });
    expect(validateCredentialLicenseNumber(null)).toEqual({ valid: true });
  });

  it('valida límites de longitud (100 y 101)', () => {
    const atLimit = 'M'.repeat(CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH);
    const exceeded = 'M'.repeat(CREDENTIAL_LICENSE_NUMBER_MAX_LENGTH + 1);

    expect(validateCredentialLicenseNumber(atLimit)).toEqual({ valid: true });
    expect(validateCredentialLicenseNumber(exceeded)).toEqual({
      valid: false,
      code: 'TEXT_TOO_LONG',
      message: 'La matrícula no puede superar los 100 caracteres.',
    });
  });
});

describe('validateCredentialYear', () => {
  it('acepta valores vacíos por ser opcional', () => {
    expect(validateCredentialYear('')).toEqual({ valid: true });
    expect(validateCredentialYear(null)).toEqual({ valid: true });
    expect(validateCredentialYear(undefined)).toEqual({ valid: true });
  });

  it('acepta años enteros dentro del rango', () => {
    expect(validateCredentialYear('1900')).toEqual({ valid: true });
    expect(validateCredentialYear(2024)).toEqual({ valid: true });
    expect(validateCredentialYear('2100')).toEqual({ valid: true });
  });

  it('rechaza años fuera de rango o no enteros', () => {
    expect(validateCredentialYear('1899')).toEqual({
      valid: false,
      code: 'INVALID_YEAR',
      message: 'El año debe ser un número entero entre 1900 y 2100.',
    });
    expect(validateCredentialYear('2101')).toEqual({
      valid: false,
      code: 'INVALID_YEAR',
      message: 'El año debe ser un número entero entre 1900 y 2100.',
    });
    expect(validateCredentialYear('2024.5')).toEqual({
      valid: false,
      code: 'INVALID_YEAR',
      message: 'El año debe ser un número entero entre 1900 y 2100.',
    });
  });
});

describe('validateSpecialties', () => {
  it('acepta listas con al menos una especialidad', () => {
    expect(validateSpecialties(['spec-1'])).toEqual({ valid: true });
    expect(validateSpecialties(['spec-1', 'spec-2'])).toEqual({ valid: true });
  });

  it('rechaza lista vacía con mensaje amigable', () => {
    expect(validateSpecialties([])).toEqual({
      valid: false,
      code: 'REQUIRED_FIELD',
      message: 'Debés conservar al menos una especialidad.',
    });
  });
});

describe('validateProfileDocument', () => {
  it('exporta las extensiones y tipos MIME permitidos para documentos', () => {
    expect(ALLOWED_DOCUMENT_EXTENSIONS).toEqual(['pdf', 'jpg', 'jpeg', 'png', 'webp']);
    expect(ALLOWED_DOCUMENT_MIME_TYPES).toEqual([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
  });

  it('acepta archivos PDF, JPG, JPEG y PNG válidos', () => {
    expect(validateProfileDocument(makeFile('matricula.pdf', 'application/pdf'))).toEqual({
      valid: true,
    });
    expect(validateProfileDocument(makeFile('certificado.jpg', 'image/jpeg'))).toEqual({
      valid: true,
    });
    expect(validateProfileDocument(makeFile('comprobante.jpeg', 'image/jpeg'))).toEqual({
      valid: true,
    });
    expect(validateProfileDocument(makeFile('dni.png', 'image/png'))).toEqual({
      valid: true,
    });
  });

  it('acepta extensiones en mayúsculas (.PDF, .JPG)', () => {
    expect(validateProfileDocument(makeFile('TITULO.PDF', 'application/pdf'))).toEqual({
      valid: true,
    });
    expect(validateProfileDocument(makeFile('FOTO.JPG', 'image/jpeg'))).toEqual({
      valid: true,
    });
  });

  it('acepta archivo con MIME vacío si la extensión es válida', () => {
    expect(validateProfileDocument(makeFile('doc.pdf', ''))).toEqual({ valid: true });
  });

  it('rechaza un archivo vacío (0 bytes)', () => {
    expect(validateProfileDocument(makeFile('doc.pdf', 'application/pdf', 0))).toEqual({
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná un archivo no vacío.',
    });
  });

  it('rechaza formatos no admitidos (.zip, .txt, .gif, .docx) con texto exacto de la spec', () => {
    const expected = {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido',
    };

    expect(validateProfileDocument(makeFile('archivo.zip', 'application/zip'))).toEqual(expected);
    expect(validateProfileDocument(makeFile('nota.txt', 'text/plain'))).toEqual(expected);
    expect(validateProfileDocument(makeFile('animacion.gif', 'image/gif'))).toEqual(expected);
    expect(
      validateProfileDocument(
        makeFile(
          'doc.docx',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ),
      ),
    ).toEqual(expected);
  });

  it('rechaza un MIME incompatible aunque la extensión sea válida', () => {
    expect(validateProfileDocument(makeFile('comprobante.pdf', 'image/gif'))).toEqual({
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido',
    });
  });

  it('acepta un archivo de exactamente 5 MB (MAX_FILE_SIZE_BYTES)', () => {
    expect(
      validateProfileDocument(makeFile('doc.pdf', 'application/pdf', MAX_FILE_SIZE_BYTES)),
    ).toEqual({ valid: true });
  });

  it('rechaza un archivo de 5 MB + 1 byte con texto exacto de la spec', () => {
    expect(
      validateProfileDocument(makeFile('doc.pdf', 'application/pdf', MAX_FILE_SIZE_BYTES + 1)),
    ).toEqual({
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo supera el límite máximo de 5 MB',
    });
  });
});

describe('validateProfilePhotoFile', () => {
  it('expone los mismos formatos y MIME admitidos por el backend', () => {
    expect(ALLOWED_PROFILE_PHOTO_EXTENSIONS).toEqual(['jpg', 'jpeg', 'png', 'webp']);
    expect(ALLOWED_PROFILE_PHOTO_MIME_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });

  it('acepta imágenes JPG, JPEG y PNG', () => {
    expect(validateProfilePhotoFile(makeFile('avatar.jpg', 'image/jpeg'))).toEqual({ valid: true });
    expect(validateProfilePhotoFile(makeFile('avatar.jpeg', 'image/jpeg'))).toEqual({ valid: true });
    expect(validateProfilePhotoFile(makeFile('avatar.png', 'image/png'))).toEqual({ valid: true });
    expect(validateProfilePhotoFile(makeFile('avatar.WEBP', 'image/webp'))).toEqual({ valid: true });
  });

  it('acepta archivo con MIME vacío si la extensión es válida', () => {
    expect(validateProfilePhotoFile(makeFile('avatar.jpg', ''))).toEqual({ valid: true });
  });

  it('rechaza un archivo vacío (0 bytes)', () => {
    expect(validateProfilePhotoFile(makeFile('avatar.jpg', 'image/jpeg', 0))).toEqual({
      valid: false,
      code: 'EMPTY_FILE',
      message: 'Seleccioná una imagen no vacía.',
    });
  });

  it('rechaza formatos que no son imágenes (PDF, GIF, TXT)', () => {
    const expected = {
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.',
    };

    expect(validateProfilePhotoFile(makeFile('documento.pdf', 'application/pdf'))).toEqual(expected);
    expect(validateProfilePhotoFile(makeFile('animacion.gif', 'image/gif'))).toEqual(expected);
    expect(validateProfilePhotoFile(makeFile('nota.txt', 'text/plain'))).toEqual(expected);
  });

  it('rechaza un MIME incompatible aunque la extensión sea válida', () => {
    expect(validateProfilePhotoFile(makeFile('avatar.png', 'image/gif'))).toEqual({
      valid: false,
      code: 'INVALID_FORMAT',
      message: 'Formato no permitido. Solo se aceptan imágenes JPG, JPEG, PNG o WEBP.',
    });
  });

  it('acepta una imagen de exactamente 5 MB (MAX_FILE_SIZE_BYTES)', () => {
    expect(
      validateProfilePhotoFile(makeFile('avatar.jpg', 'image/jpeg', MAX_FILE_SIZE_BYTES)),
    ).toEqual({ valid: true });
  });

  it('rechaza una imagen de 5 MB + 1 byte', () => {
    expect(
      validateProfilePhotoFile(makeFile('avatar.jpg', 'image/jpeg', MAX_FILE_SIZE_BYTES + 1)),
    ).toEqual({
      valid: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo supera el tamaño máximo permitido de 5 MB.',
    });
  });
});
