import {
  MAX_FILE_SIZE_BYTES,
  MAX_PHOTOS_PER_WORK,
  MAX_PORTFOLIO_WORKS,
  MAX_TEXT_LENGTH,
  normalizePortfolioText,
  validatePortfolioFile,
  validatePortfolioFiles,
  validatePortfolioText,
  validatePortfolioWorkLimit,
  validateReorder,
} from './portfolioValidation';

const uuidA = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const uuidB = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
const uuidC = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const uuidD = 'c1a1f0a2-58bb-4b68-b807-6c2e3998dae4';

function makeFile(name: string, type: string, size = 1): File {
  return new File([new Uint8Array(size)], name, { type });
}

const validJpg = makeFile('foto.jpg', 'image/jpeg');

describe('validatePortfolioFile', () => {
  it('acepta archivos JPG y PNG válidos', () => {
    expect(validatePortfolioFile(validJpg, 0)).toEqual({ valid: true });
    expect(validatePortfolioFile(makeFile('foto.png', 'image/png'), 0)).toEqual({
      valid: true,
    });
  });

  it('acepta extensiones válidas en mayúsculas', () => {
    expect(validatePortfolioFile(makeFile('FOTO.JPG', 'image/jpeg'), 0)).toEqual({
      valid: true,
    });
  });

  it('acepta un MIME vacío si la extensión es válida', () => {
    expect(validatePortfolioFile(makeFile('foto.jpg', ''), 0)).toEqual({ valid: true });
  });

  it('rechaza un archivo vacío', () => {
    expect(validatePortfolioFile(makeFile('foto.jpg', 'image/jpeg', 0), 0)).toMatchObject({
      valid: false,
      code: 'EMPTY_FILE',
    });
  });

  it('rechaza extensiones .gif y .pdf', () => {
    expect(validatePortfolioFile(makeFile('foto.gif', 'image/gif'), 0)).toMatchObject({
      valid: false,
      code: 'INVALID_FORMAT',
    });
    expect(validatePortfolioFile(makeFile('documento.pdf', 'application/pdf'), 0)).toMatchObject({
      valid: false,
      code: 'INVALID_FORMAT',
    });
  });

  it('rechaza un MIME incorrecto aunque la extensión sea válida', () => {
    expect(validatePortfolioFile(makeFile('foto.jpg', 'image/webp'), 0)).toMatchObject({
      valid: false,
      code: 'INVALID_FORMAT',
    });
  });

  it('acepta un archivo de exactamente 5 MB', () => {
    expect(
      validatePortfolioFile(
        makeFile('foto.png', 'image/png', MAX_FILE_SIZE_BYTES),
        0,
      ),
    ).toEqual({ valid: true });
  });

  it('rechaza un archivo de 5 MB + 1 byte', () => {
    expect(
      validatePortfolioFile(
        makeFile('foto.png', 'image/png', MAX_FILE_SIZE_BYTES + 1),
        0,
      ),
    ).toMatchObject({
      valid: false,
      code: 'FILE_TOO_LARGE',
    });
  });

  it('acepta un archivo cuando el trabajo tiene 4/5 fotos', () => {
    expect(validatePortfolioFile(validJpg, MAX_PHOTOS_PER_WORK - 1)).toEqual({
      valid: true,
    });
  });

  it('rechaza un archivo cuando el trabajo ya tiene 5 fotos', () => {
    expect(validatePortfolioFile(validJpg, MAX_PHOTOS_PER_WORK)).toMatchObject({
      valid: false,
      code: 'LIMIT_REACHED',
    });
  });
});

describe('validatePortfolioFiles', () => {
  it('acepta entre 1 y 5 fotos válidas', () => {
    expect(validatePortfolioFiles([validJpg])).toEqual({ valid: true });
    expect(
      validatePortfolioFiles(
        Array.from({ length: MAX_PHOTOS_PER_WORK }, (_, index) =>
          makeFile(`foto-${index}.jpg`, 'image/jpeg'),
        ),
      ),
    ).toEqual({ valid: true });
  });

  it('rechaza una selección vacía', () => {
    expect(validatePortfolioFiles([])).toMatchObject({
      valid: false,
      code: 'EMPTY_FILE',
    });
  });

  it('rechaza más de 5 fotos', () => {
    expect(
      validatePortfolioFiles(
        Array.from({ length: MAX_PHOTOS_PER_WORK + 1 }, (_, index) =>
          makeFile(`foto-${index}.jpg`, 'image/jpeg'),
        ),
      ),
    ).toMatchObject({
      valid: false,
      code: 'LIMIT_REACHED',
    });
  });

  it('rechaza la selección completa si alguna foto es inválida', () => {
    expect(
      validatePortfolioFiles([validJpg, makeFile('foto.gif', 'image/gif')]),
    ).toMatchObject({
      valid: false,
      code: 'INVALID_FORMAT',
    });
  });
});

describe('validatePortfolioWorkLimit', () => {
  it('acepta un nuevo trabajo mientras haya cupo', () => {
    expect(validatePortfolioWorkLimit(MAX_PORTFOLIO_WORKS - 1)).toEqual({ valid: true });
  });

  it('rechaza un nuevo trabajo cuando se alcanzaron 4', () => {
    expect(validatePortfolioWorkLimit(MAX_PORTFOLIO_WORKS)).toMatchObject({
      valid: false,
      code: 'LIMIT_REACHED',
    });
  });
});

describe('validatePortfolioText', () => {
  it('acepta textos de hasta 200 caracteres después del trim', () => {
    expect(validatePortfolioText('a'.repeat(MAX_TEXT_LENGTH))).toEqual({ valid: true });
    expect(validatePortfolioText(`  ${'a'.repeat(MAX_TEXT_LENGTH)}  `)).toEqual({
      valid: true,
    });
  });

  it('rechaza textos de 201 caracteres después del trim', () => {
    expect(validatePortfolioText('a'.repeat(MAX_TEXT_LENGTH + 1))).toMatchObject({
      valid: false,
      code: 'TEXT_TOO_LONG',
    });
    expect(validatePortfolioText(`  ${'a'.repeat(MAX_TEXT_LENGTH + 1)}  `)).toMatchObject({
      valid: false,
      code: 'TEXT_TOO_LONG',
    });
  });
});

describe('normalizePortfolioText', () => {
  it('recorta los espacios de un texto válido', () => {
    expect(normalizePortfolioText('  Hola mundo  ')).toBe('Hola mundo');
  });

  it('devuelve null si el texto queda vacío', () => {
    expect(normalizePortfolioText('')).toBeNull();
    expect(normalizePortfolioText('   ')).toBeNull();
  });
});

describe('validateReorder', () => {
  it('acepta el mismo conjunto de IDs en otro orden', () => {
    expect(validateReorder([uuidC, uuidA, uuidB], [uuidA, uuidB, uuidC])).toEqual({
      valid: true,
    });
  });

  it('acepta dos listas vacías', () => {
    expect(validateReorder([], [])).toEqual({ valid: true });
  });

  it('rechaza listas con longitudes distintas', () => {
    expect(validateReorder([uuidA], [uuidA, uuidB])).toMatchObject({
      valid: false,
      code: 'INVALID_REORDER',
    });
  });

  it('rechaza IDs duplicados', () => {
    expect(validateReorder([uuidA, uuidA], [uuidA, uuidB])).toMatchObject({
      valid: false,
      code: 'INVALID_REORDER',
    });
  });

  it('rechaza IDs ajenos al conjunto actual', () => {
    expect(validateReorder([uuidA, uuidD], [uuidA, uuidB])).toMatchObject({
      valid: false,
      code: 'INVALID_REORDER',
    });
  });

  it('rechaza un ID mal formado en la lista enviada', () => {
    expect(validateReorder([uuidA, 'no-es-un-uuid'], [uuidA, uuidB])).toMatchObject({
      valid: false,
      code: 'INVALID_ID',
    });
  });

  it('rechaza listas que superan el máximo permitido', () => {
    expect(
      validateReorder([uuidA, uuidB, uuidC, uuidD, uuidA], [uuidA, uuidB, uuidC, uuidD], 4),
    ).toMatchObject({
      valid: false,
      code: 'LIMIT_REACHED',
    });
  });

  it('rechaza un ID mal formado en la lista actual', () => {
    expect(validateReorder([uuidA, 'no-es-un-uuid'], [uuidA, 'no-es-un-uuid'])).toMatchObject({
      valid: false,
      code: 'INVALID_ID',
    });
  });
});
