/** Tests del parseo de importes en pesos (recarga de billetera y costo de visita, US 13). */
import { describe, expect, it } from 'vitest';
import {
  isValidMoneyAmount,
  parseMoneyAmount,
  parseNonNegativeMoneyAmount,
  sanitizeMoneyInput,
} from './moneyAmount';

describe('parseMoneyAmount', () => {
  it.each([
    ['5000', 5000],
    ['100.10', 100.1],
    ['100,10', 100.1],
    ['1.1', 1.1],
    ['0.07', 0.07],
    ['1234.56', 1234.56],
    ['  250 ', 250],
  ])('acepta "%s" como %s', (raw, expected) => {
    expect(parseMoneyAmount(raw)).toBe(expected);
  });

  it.each(['', ' ', '0', '0.00', '-5', 'abc', '100.001', '1e3', '1,2,3', '10.'])(
    'rechaza "%s"',
    (raw) => {
      expect(parseMoneyAmount(raw)).toBeNull();
    },
  );
});

describe('isValidMoneyAmount', () => {
  it('acepta positivos con hasta 2 decimales, incluso los que fallan con aritmética flotante', () => {
    for (const amount of [1, 1.1, 100.1, 0.07, 1234.56, 50000000]) {
      expect(isValidMoneyAmount(amount)).toBe(true);
    }
  });

  it('rechaza cero, negativos, más de 2 decimales y no finitos', () => {
    for (const amount of [0, -1, 0.001, 100.001, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isValidMoneyAmount(amount)).toBe(false);
    }
  });
});

describe('parseNonNegativeMoneyAmount', () => {
  it('admite cero, coma o punto decimal y hasta 2 decimales', () => {
    expect(parseNonNegativeMoneyAmount('0')).toBe(0);
    expect(parseNonNegativeMoneyAmount('4500,50')).toBe(4500.5);
    expect(parseNonNegativeMoneyAmount(' 12.5 ')).toBe(12.5);
  });

  it('rechaza vacío, negativos, texto y más de 2 decimales', () => {
    for (const raw of ['', '-1', 'abc', '10,123', '1.2.3']) {
      expect(parseNonNegativeMoneyAmount(raw)).toBeNull();
    }
  });
});

describe('sanitizeMoneyInput', () => {
  it('conserva dígitos y un único separador decimal con hasta 2 decimales', () => {
    expect(sanitizeMoneyInput('4500,50')).toBe('4500,50');
    expect(sanitizeMoneyInput('12,')).toBe('12,');
    expect(sanitizeMoneyInput('0')).toBe('0');
  });

  it('convierte el punto en coma y descarta lo que no es número', () => {
    expect(sanitizeMoneyInput('4500.50')).toBe('4500,50');
    expect(sanitizeMoneyInput('abc')).toBe('');
    expect(sanitizeMoneyInput('-5')).toBe('5');
    expect(sanitizeMoneyInput('$ 1 200')).toBe('1200');
  });

  it('descarta separadores extra y decimales de más', () => {
    expect(sanitizeMoneyInput('1.2.3')).toBe('1,23');
    expect(sanitizeMoneyInput('10,123')).toBe('10,12');
    expect(sanitizeMoneyInput('1,,5')).toBe('1,5');
  });

  it('limita la parte entera a 10 dígitos (como el backend)', () => {
    expect(sanitizeMoneyInput('123456789012')).toBe('1234567890');
  });
});
