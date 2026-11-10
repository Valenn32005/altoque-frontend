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

/** true si el número es positivo y tiene como máximo 2 decimales. */
export function isValidMoneyAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount > 0 && MONEY_PATTERN.test(String(amount));
}
