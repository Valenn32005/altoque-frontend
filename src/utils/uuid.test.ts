import { isValidUuid } from './uuid';

describe('isValidUuid', () => {
  it('acepta un UUID válido', () => {
    expect(isValidUuid('f47ac10b-58cc-4372-a567-0e02b2c3d479')).toBe(true);
  });

  it('acepta un UUID en mayúsculas', () => {
    expect(isValidUuid('F47AC10B-58CC-4372-A567-0E02B2C3D479')).toBe(true);
  });

  it('acepta los UUID del seed del backend aunque no sean versión 4', () => {
    expect(isValidUuid('a1b2c3d4-e5f6-7890-abcd-ef1234567890')).toBe(true);
    expect(isValidUuid('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')).toBe(true);
  });

  it('rechaza un identificador con formato inválido', () => {
    expect(isValidUuid('no-es-un-uuid')).toBe(false);
  });

  it('rechaza un UUID truncado', () => {
    expect(isValidUuid('f47ac10b-58cc-4372-a567')).toBe(false);
  });

  it('rechaza valores nulos o indefinidos', () => {
    expect(isValidUuid(null)).toBe(false);
    expect(isValidUuid(undefined)).toBe(false);
  });
});
