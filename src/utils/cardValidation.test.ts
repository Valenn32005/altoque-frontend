/**
 * Tests de la validación y el formateo del formulario de tarjeta decorativo (US 13).
 * Solo se usan valores obviamente falsos.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatCardNumber,
  formatExpiryInput,
  validateCardName,
  validateCardNumber,
  validateCvv,
  validateExpiry,
} from './cardValidation';

describe('validateCardNumber', () => {
  it('pide el dato cuando está vacío', () => {
    expect(validateCardNumber('')).toBe('Requerido');
  });

  it('exige 16 dígitos', () => {
    expect(validateCardNumber('1111')).toBe('16 dígitos');
    expect(validateCardNumber('11111111111111111')).toBe('16 dígitos');
  });

  it('acepta 16 dígitos', () => {
    expect(validateCardNumber('1111111111111111')).toBeNull();
  });
});

describe('validateCardName', () => {
  it('pide el dato cuando está vacío o en blanco', () => {
    expect(validateCardName('')).toBe('Requerido');
    expect(validateCardName('   ')).toBe('Requerido');
  });

  it('rechaza nombres de menos de 3 caracteres', () => {
    expect(validateCardName('AB')).toBe('Nombre muy corto');
  });

  it('acepta nombres de 3 o más caracteres', () => {
    expect(validateCardName('ANA')).toBeNull();
  });
});

describe('validateExpiry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-10T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('pide el dato cuando está vacío', () => {
    expect(validateExpiry('')).toBe('Requerido');
  });

  it('exige el formato MM/AA', () => {
    expect(validateExpiry('1228')).toBe('Formato MM/AA');
    expect(validateExpiry('12/2')).toBe('Formato MM/AA');
  });

  it('rechaza meses fuera de 01 a 12', () => {
    expect(validateExpiry('00/30')).toBe('Mes inválido');
    expect(validateExpiry('13/30')).toBe('Mes inválido');
  });

  it('rechaza una tarjeta vencida (año o mes pasado)', () => {
    expect(validateExpiry('12/25')).toBe('Tarjeta vencida');
    expect(validateExpiry('10/26')).toBe('Tarjeta vencida');
  });

  it('acepta el mes actual y fechas futuras', () => {
    expect(validateExpiry('11/26')).toBeNull();
    expect(validateExpiry('01/30')).toBeNull();
  });
});

describe('validateCvv', () => {
  it('pide el dato cuando está vacío', () => {
    expect(validateCvv('')).toBe('Requerido');
  });

  it('exige 3 dígitos', () => {
    expect(validateCvv('12')).toBe('3 dígitos');
    expect(validateCvv('1234')).toBe('3 dígitos');
  });

  it('acepta 3 dígitos', () => {
    expect(validateCvv('123')).toBeNull();
  });
});

describe('formatCardNumber', () => {
  it('agrupa de a 4 dígitos', () => {
    expect(formatCardNumber('1')).toBe('1');
    expect(formatCardNumber('11112')).toBe('1111 2');
    expect(formatCardNumber('1111222233334444')).toBe('1111 2222 3333 4444');
  });

  it('devuelve vacío si no hay dígitos', () => {
    expect(formatCardNumber('')).toBe('');
  });
});

describe('formatExpiryInput', () => {
  it('deja solo dígitos, inserta la barra y limita a 4 dígitos', () => {
    expect(formatExpiryInput('1')).toBe('1');
    expect(formatExpiryInput('12')).toBe('12');
    expect(formatExpiryInput('123')).toBe('12/3');
    expect(formatExpiryInput('12/3045')).toBe('12/30');
    expect(formatExpiryInput('ab')).toBe('');
  });
});
