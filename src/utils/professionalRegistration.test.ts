import { describe, expect, it } from 'vitest';
import type { Trade } from '../types/auth';
import {
  buildDeclarationText,
  normalizeEmail,
  normalizeName,
  validateEmail,
  validateName,
  validatePassword,
  validateTrades,
} from './professionalRegistration';

const ELECTRICIDAD: Trade = { code: 'electricidad', name: 'Electricidad' };
const PLOMERIA: Trade = { code: 'plomeria', name: 'Plomería' };

describe('professionalRegistration utils', () => {
  it('normaliza nombre y correo', () => {
    expect(normalizeName('  Ana Pérez  ')).toBe('Ana Pérez');
    expect(normalizeEmail('  Ana.Perez@Example.COM  ')).toBe('ana.perez@example.com');
  });

  it('valida el nombre y su longitud máxima', () => {
    expect(validateName('   ')).toBe('Ingresá tu nombre completo.');
    expect(validateName('Ana Pérez')).toBe('');
    expect(validateName('a'.repeat(256))).toBe(
      'El nombre no puede superar los 255 caracteres.',
    );
  });

  it('valida el correo y su longitud máxima', () => {
    expect(validateEmail('ana.example.com')).toBe('Ingresá un correo electrónico válido.');
    expect(validateEmail('ana@example.com')).toBe('');
    expect(validateEmail(`${'a'.repeat(250)}@example.com`)).toBe(
      'El correo no puede superar los 254 caracteres.',
    );
  });

  it('valida la política de contraseña', () => {
    expect(validatePassword('short')).toBe('La contraseña debe tener entre 8 y 20 caracteres.');
    expect(validatePassword('password1#')).toBe(
      'La contraseña debe incluir al menos una letra mayúscula.',
    );
    expect(validatePassword('PASSWORD1#')).toBe(
      'La contraseña debe incluir al menos una letra minúscula.',
    );
    expect(validatePassword('Password123*')).toBe(
      'La contraseña solo admite letras, números y los caracteres / # $ %.',
    );
    expect(validatePassword('Password123')).toBe(
      'La contraseña debe incluir al menos un carácter especial (/ # $ %).',
    );
    expect(validatePassword('Password1#')).toBe('');
  });

  it('valida la selección de oficios', () => {
    expect(validateTrades([])).toBe('Elegí al menos un oficio.');
    expect(validateTrades(['electricidad'])).toBe('');
    expect(validateTrades(Array.from({ length: 9 }, (_, i) => `oficio-${i}`))).toBe(
      'Podés elegir hasta 8 oficios.',
    );
    expect(validateTrades(['electricidad', 'electricidad'])).toBe(
      'No podés repetir oficios.',
    );
  });

  it('construye la declaración exacta con uno y varios oficios', () => {
    expect(buildDeclarationText('Ana Pérez', [ELECTRICIDAD])).toBe(
      'Yo, Ana Pérez, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: Electricidad.',
    );
    expect(buildDeclarationText('  Carlos Gómez  ', [PLOMERIA, ELECTRICIDAD])).toBe(
      'Yo, Carlos Gómez, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: Plomería, Electricidad.',
    );
  });
});
