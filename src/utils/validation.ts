/**
 * Funciones puras de validación de formularios (Constitución III).
 *
 * Sin dependencias externas ni acceso a red: pueden invocarse en cada
 * `onChange` / `onBlur` garantizando feedback < 100ms (SC-002).
 */

import type { LoginFormErrors } from '../types/auth';

/** Longitud mínima de contraseña alineada al contrato backend (`minLength: 8`). */
export const PASSWORD_MIN_LENGTH = 8;

/** Regex de sintaxis básica de correo electrónico (RFC 5322 simplificado). */
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normaliza un correo: elimina espacios laterales y lo pasa a minúsculas (FR-004). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** `true` si el correo (sin normalizar) cumple la sintaxis esperada. */
export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/** Valida el campo de correo y retorna el mensaje de error, o `undefined` si es válido. */
export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return 'El correo electrónico es obligatorio';
  }
  if (!isValidEmail(trimmed)) {
    return 'Formato de correo electrónico inválido';
  }
  return undefined;
}

/** Valida el campo de contraseña y retorna el mensaje de error, o `undefined` si es válido. */
export function validatePassword(password: string): string | undefined {
  if (password.length === 0) {
    return 'La contraseña es obligatoria';
  }
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`;
  }
  return undefined;
}

/** Ejecuta la validación completa del formulario de login. */
export function validateLoginForm(email: string, password: string): LoginFormErrors {
  const errors: LoginFormErrors = {};

  const emailError = validateEmail(email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  return errors;
}

/** `true` si el objeto de errores no contiene ninguna clave. */
export function isFormValid(errors: LoginFormErrors): boolean {
  return Object.keys(errors).length === 0;
}
