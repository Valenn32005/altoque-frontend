/**
 * Reglas puras del DNI.
 *
 * El backend exige `string` con `^[0-9]{7,8}$`. El frontend limpia lo que la
 * persona escribe o pega antes de validar y de enviar, sin convertir a número
 * y sin truncar valores inválidos.
 */
export function sanitizeDni(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export function validateDni(value: string): string {
  const clean = sanitizeDni(value);
  if (!clean) {
    return 'Ingresá tu DNI.';
  }
  return /^[0-9]{7,8}$/.test(clean)
    ? ''
    : 'El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.';
}

export function normalizeDni(raw: string): string {
  return sanitizeDni(raw);
}
