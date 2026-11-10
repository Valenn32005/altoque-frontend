/**
 * Validaciones del formulario de cuenta bancaria (US 13), espejo de
 * `CuitValidator` y `BankAccountValidator` del backend. La validación
 * definitiva es la del backend; esto solo evita envíos innecesarios.
 */
import type { BankAccountType } from '../types/bankAccount';

const CBU_PATTERN = /^\d{22}$/;
const ALIAS_PATTERN = /^[A-Za-z0-9.-]{6,20}$/;
const CUIT_PATTERN = /^\d{11}$/;
const CUIT_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;

export const HOLDER_NAME_MIN_LENGTH = 2;
export const HOLDER_NAME_MAX_LENGTH = 150;

export interface BankAccountFormValues {
  readonly accountType: BankAccountType;
  readonly accountIdentifier: string;
  readonly holderName: string;
  readonly holderCuit: string;
}

export type BankAccountFormErrors = Partial<Record<keyof BankAccountFormValues, string>>;

/** Igual que el backend: quita los guiones y los espacios de los extremos (acepta `XX-XXXXXXXX-X`). */
export function sanitizeCuit(raw: string): string {
  return raw.replace(/-/g, '').trim();
}

/** Módulo 11 de AFIP. Un dígito verificador calculado de 10 no es válido. */
export function validateCuit(raw: string): boolean {
  const cuit = sanitizeCuit(raw);
  if (!CUIT_PATTERN.test(cuit)) {
    return false;
  }

  const sum = CUIT_WEIGHTS.reduce((acc, weight, index) => acc + Number(cuit[index]) * weight, 0);
  let expected = 11 - (sum % 11);
  if (expected === 11) {
    expected = 0;
  } else if (expected === 10) {
    return false;
  }
  return Number(cuit[10]) === expected;
}

/** `20245678453` → `20-******45-3`. Nunca devuelve el CUIT completo. */
export function maskCuit(raw: string): string {
  const cuit = sanitizeCuit(raw);
  if (!CUIT_PATTERN.test(cuit)) {
    return '******';
  }
  return `${cuit.slice(0, 2)}-******${cuit.slice(8, 10)}-${cuit.slice(10)}`;
}

export function validateCbu(identifier: string): boolean {
  return CBU_PATTERN.test(identifier.trim());
}

export function validateAlias(identifier: string): boolean {
  return ALIAS_PATTERN.test(identifier.trim());
}

export function validateBankAccount(values: BankAccountFormValues): BankAccountFormErrors {
  const errors: { -readonly [K in keyof BankAccountFormValues]?: string } = {};

  if (values.accountType === 'CBU') {
    if (!validateCbu(values.accountIdentifier)) {
      errors.accountIdentifier = 'El CBU debe tener exactamente 22 dígitos.';
    }
  } else if (!validateAlias(values.accountIdentifier)) {
    errors.accountIdentifier = 'El alias debe tener entre 6 y 20 caracteres alfanuméricos, punto o guion.';
  }

  const holderLength = values.holderName.trim().length;
  if (holderLength < HOLDER_NAME_MIN_LENGTH || holderLength > HOLDER_NAME_MAX_LENGTH) {
    errors.holderName = 'El titular debe tener entre 2 y 150 caracteres.';
  }

  if (sanitizeCuit(values.holderCuit).length === 0) {
    errors.holderCuit = 'Ingresá el CUIT del titular.';
  } else if (!validateCuit(values.holderCuit)) {
    errors.holderCuit = 'El CUIT ingresado no es válido.';
  }

  return errors;
}

/**
 * Garantiza que el CUIT que se muestre esté siempre enmascarado: si el valor ya viene
 * enmascarado (contiene `*`) se respeta; si llegara completo, se enmascara.
 */
export function ensureMaskedCuit(value: string): string {
  return value.includes('*') ? value : maskCuit(value);
}
