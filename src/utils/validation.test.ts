import { describe, it, expect } from 'vitest';
import {
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  isFormValid,
  isValidEmail,
  normalizeEmail,
  validateEmail,
  validateLoginForm,
  validatePassword,
} from './validation';

describe('normalizeEmail', () => {
  it('elimina espacios laterales y convierte a minúsculas', () => {
    expect(normalizeEmail('  Usuario@Ejemplo.com  ')).toBe('usuario@ejemplo.com');
  });

  it('deja intacto un correo ya normalizado', () => {
    expect(normalizeEmail('usuario@ejemplo.com')).toBe('usuario@ejemplo.com');
  });
});

describe('isValidEmail', () => {
  it('acepta correos sintácticamente correctos', () => {
    expect(isValidEmail('usuario@ejemplo.com')).toBe(true);
    expect(isValidEmail('nombre.apellido+tag@sub.dominio.com.ar')).toBe(true);
  });

  it('rechaza correos mal formados', () => {
    expect(isValidEmail('correo-mal-formado')).toBe(false);
    expect(isValidEmail('usuario@')).toBe(false);
    expect(isValidEmail('@ejemplo.com')).toBe(false);
    expect(isValidEmail('usuario@ejemplo')).toBe(false);
    expect(isValidEmail('usuario con espacios@ejemplo.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('usa la regex RFC 5322 simplificada del contrato', () => {
    expect(EMAIL_REGEX.source).toBe(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.source);
  });
});

describe('validateEmail', () => {
  it('exige obligatoriedad', () => {
    expect(validateEmail('')).toBe('El correo electrónico es obligatorio');
    expect(validateEmail('   ')).toBe('El correo electrónico es obligatorio');
  });

  it('advierte sobre formato inválido', () => {
    expect(validateEmail('correo-mal-formado')).toBe('Formato de correo electrónico inválido');
  });

  it('retorna undefined cuando es válido', () => {
    expect(validateEmail('usuario@ejemplo.com')).toBeUndefined();
  });
});

describe('validatePassword', () => {
  it('exige obligatoriedad', () => {
    expect(validatePassword('')).toBe('La contraseña es obligatoria');
  });

  it('exige la longitud mínima', () => {
    expect(validatePassword('corta')).toBe(
      `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
    );
    expect(validatePassword('1234567')).toBeDefined();
    expect(validatePassword('12345678')).toBeUndefined();
  });

  it('respeta la constante PASSWORD_MIN_LENGTH', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8);
    expect(validatePassword('a'.repeat(PASSWORD_MIN_LENGTH - 1))).toBeDefined();
    expect(validatePassword('a'.repeat(PASSWORD_MIN_LENGTH))).toBeUndefined();
  });

  it('acepta caracteres especiales sin truncar', () => {
    expect(validatePassword('Password123#')).toBeUndefined();
    expect(validatePassword('clave con espacios /# $%')).toBeUndefined();
  });
});

describe('validateLoginForm', () => {
  it('reporta ambos campos obligatorios cuando están vacíos', () => {
    const errors = validateLoginForm('', '');
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
    expect(isFormValid(errors)).toBe(false);
  });

  it('reporta solo el campo con problema', () => {
    const errors = validateLoginForm('usuario@ejemplo.com', 'clave1');
    expect(errors.email).toBeUndefined();
    expect(errors.password).toBeDefined();
  });

  it('no reporta errores con credenciales válidas', () => {
    const errors = validateLoginForm('usuario@ejemplo.com', 'Password123#');
    expect(isFormValid(errors)).toBe(true);
  });
});
