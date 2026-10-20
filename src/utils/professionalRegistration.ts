import type { Trade } from '../types/auth';
import { validateDni } from './dni';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeName(value: string): string {
  return value.trim();
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateName(value: string): string {
  const name = normalizeName(value);
  if (!name) {
    return 'Ingresá tu nombre completo.';
  }
  if (name.length > 255) {
    return 'El nombre no puede superar los 255 caracteres.';
  }
  return '';
}

export function validateEmail(value: string): string {
  const email = normalizeEmail(value);
  if (!EMAIL_RE.test(email)) {
    return 'Ingresá un correo electrónico válido.';
  }
  if (email.length > 254) {
    return 'El correo no puede superar los 254 caracteres.';
  }
  return '';
}

export function validatePassword(value: string): string {
  if (value.length < 8 || value.length > 20) {
    return 'La contraseña debe tener entre 8 y 20 caracteres.';
  }
  if (!/[A-Z]/.test(value)) {
    return 'La contraseña debe incluir al menos una letra mayúscula.';
  }
  if (!/[a-z]/.test(value)) {
    return 'La contraseña debe incluir al menos una letra minúscula.';
  }
  if (!/^[A-Za-z0-9/#$%]+$/.test(value)) {
    return 'La contraseña solo admite letras, números y los caracteres / # $ %.';
  }
  if (!/[/#$%]/.test(value)) {
    return 'La contraseña debe incluir al menos un carácter especial (/ # $ %).';
  }
  return '';
}

export { validateDni };

export function validateTrades(codes: string[]): string {
  if (codes.length === 0) {
    return 'Elegí al menos un oficio.';
  }
  if (codes.length > 8) {
    return 'Podés elegir hasta 8 oficios.';
  }
  if (new Set(codes).size !== codes.length) {
    return 'No podés repetir oficios.';
  }
  return '';
}

export function buildDeclarationText(fullName: string, trades: Trade[]): string {
  const name = normalizeName(fullName);
  const tradeNames = trades.map((trade) => trade.name).join(', ');
  return `Yo, ${name}, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: ${tradeNames}.`;
}

/** Devuelve los oficios del catálogo en el orden de selección. */
export function getSelectedTrades(trades: Trade[], selectedCodes: string[]): Trade[] {
  return selectedCodes
    .map((code) => trades.find((trade) => trade.code === code))
    .filter((trade): trade is Trade => Boolean(trade));
}
