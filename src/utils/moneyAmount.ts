/**
 * Importes en pesos (recarga de billetera y costo de visita, US 13).
 *
 * Solo se valida la forma: positivo y hasta 2 decimales. Los límites de recarga (mínimo, máximo por
 * recarga y tope de saldo) son configuración del backend y los valida él. La comprobación
 * se hace sobre el texto, no con `Math.round(v * 100) === v * 100`, que rechaza importes
 * válidos por aritmética flotante (por ejemplo, 1.1 * 100 = 110.00000000000001).
 */
const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

/** Convierte lo que escribió el cliente (acepta coma decimal) en número, o `null` si no es válido. */
export function parseMoneyAmount(raw: string): number | null {
  const text = raw.trim().replace(',', '.');
  if (!MONEY_PATTERN.test(text)) return null;
  const amount = Number(text);
  return amount > 0 ? amount : null;
}

/**
 * Como `parseMoneyAmount`, pero admite cero (por ejemplo, el monto cobrado por fuera de la
 * plataforma puede ser 0). Devuelve `null` si no es un importe válido de hasta 2 decimales.
 */
export function parseNonNegativeMoneyAmount(raw: string): number | null {
  const text = raw.trim().replace(',', '.');
  if (!MONEY_PATTERN.test(text)) return null;
  return Number(text);
}

/**
 * Deja pasar solo lo que sirve para un importe mientras se escribe: dígitos y un único separador
 * decimal (la coma; el punto se convierte en coma), con hasta 2 decimales. Todo lo demás se descarta.
 */
export function sanitizeMoneyInput(raw: string, maxIntegerDigits = 10): string {
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(/\./g, ',');
  const separatorIndex = cleaned.indexOf(',');
  if (separatorIndex === -1) {
    return cleaned.slice(0, maxIntegerDigits);
  }
  const integerPart = cleaned.slice(0, separatorIndex).slice(0, maxIntegerDigits);
  const decimalPart = cleaned.slice(separatorIndex + 1).replace(/,/g, '').slice(0, 2);
  return `${integerPart},${decimalPart}`;
}

/** true si el número es positivo y tiene como máximo 2 decimales. */
export function isValidMoneyAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount > 0 && MONEY_PATTERN.test(String(amount));
}

/**
 * Costo de visita máximo que puede fijar un profesional: $1.000.000. El backend lo valida en
 * `UpdateProfessionalProfileRequest` (`@DecimalMax("1000000.00")`). El filtro de búsqueda del
 * cliente usa el mismo tope.
 */
export const MAX_VISIT_COST = 1000000;

/** Dígitos enteros del tope de costo de visita (ver `MAX_VISIT_COST`). */
export const MAX_VISIT_COST_INTEGER_DIGITS = 7;
