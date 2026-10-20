import { describe, expect, it } from 'vitest';
import { normalizeDni, sanitizeDni, validateDni } from './dni';

describe('dni', () => {
  it('elimina puntos, espacios, guiones y letras', () => {
    expect(sanitizeDni('12.345.678')).toBe('12345678');
    expect(sanitizeDni('12 345 678')).toBe('12345678');
    expect(sanitizeDni('12-345-678')).toBe('12345678');
    expect(sanitizeDni('abc12def345678xyz')).toBe('12345678');
  });

  it('acepta 7 y 8 dígitos y conserva ceros a la izquierda', () => {
    expect(validateDni('1234567')).toBe('');
    expect(validateDni('12345678')).toBe('');
    expect(validateDni('0123456')).toBe('');
    expect(normalizeDni('0123456')).toBe('0123456');
  });

  it('rechaza 6 y 9 dígitos sin truncar', () => {
    expect(validateDni('123456')).toBe(
      'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.',
    );
    expect(validateDni('123456789')).toBe(
      'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.',
    );
    expect(normalizeDni('123.456.789')).toBe('123456789');
  });

  it('distingue el DNI vacío del formato inválido', () => {
    expect(validateDni('')).toBe('Ingresá tu DNI.');
    expect(validateDni('...')).toBe('Ingresá tu DNI.');
  });
});
