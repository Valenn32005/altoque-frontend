/**
 * Validación y formateo del formulario de tarjeta del checkout (US 13).
 * Portado de `strategies/cardValidation.ts` del sistema de turnos.
 *
 * Los datos de tarjeta son DECORATIVOS (la pasarela es simulada): se validan en el
 * cliente para la experiencia de uso, pero nunca se envían, guardan ni registran.
 */

export function validateCardNumber(value: string): string | null {
  if (!value) return 'Requerido';
  if (value.length !== 16) return '16 dígitos';
  return null;
}

export function validateCardName(value: string): string | null {
  if (!value.trim()) return 'Requerido';
  if (value.trim().length < 3) return 'Nombre muy corto';
  return null;
}

export function validateExpiry(value: string): string | null {
  if (!value) return 'Requerido';
  if (!/^\d{2}\/\d{2}$/.test(value)) return 'Formato MM/AA';
  const [month, year] = value.split('/').map(Number);
  if (month < 1 || month > 12) return 'Mes inválido';
  const now = new Date();
  const fullYear = 2000 + year;
  if (fullYear < now.getFullYear() || (fullYear === now.getFullYear() && month < now.getMonth() + 1)) {
    return 'Tarjeta vencida';
  }
  return null;
}

export function validateCvv(value: string): string | null {
  if (!value) return 'Requerido';
  if (value.length !== 3) return '3 dígitos';
  return null;
}

/** Agrupa los dígitos de a 4 (`1111 2222 ...`). */
export function formatCardNumber(digits: string): string {
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

/** Deja solo dígitos (máximo 4) e inserta la barra: `1230` → `12/30`. */
export function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Resultado que devuelve la pasarela según el número de tarjeta ingresado. */
export type CardResultCode = 'APRO' | 'OTHE' | 'FUND';

/**
 * Tarjetas de prueba de la pasarela: todo unos → rechazada por el emisor, todo dos →
 * fondos insuficientes y cualquier otra (por ejemplo todo tres) → aprobada.
 */
export function resolveCardResult(digits: string): CardResultCode {
  if (/^1{16}$/.test(digits)) return 'OTHE';
  if (/^2{16}$/.test(digits)) return 'FUND';
  return 'APRO';
}
