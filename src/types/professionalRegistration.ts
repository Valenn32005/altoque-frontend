import type { Trade } from './auth';

/** Paso visible del flujo profesional. */
export type ProfessionalRegistrationStep = 1 | 2;

/** Método de alta elegido. No crea cuenta por sí solo. */
export type ProfessionalRegistrationMethod = 'email' | 'google';

export interface ProfessionalAccountValues {
  full_name: string;
  email: string;
  /** Solo dígitos; el input aplica `sanitizeDni`. */
  password: string;
  dni: string;
}

export interface ProfessionalFieldErrors {
  full_name?: string;
  email?: string;
  password?: string;
  dni?: string;
  trades?: string;
  declaration_accepted?: string;
}

export type ProfessionalField =
  | 'full_name'
  | 'email'
  | 'password'
  | 'dni'
  | 'trades'
  | 'declaration_accepted';

export interface GoogleIdentity {
  /** Nombre derivado del `id_token`; se muestra, no se edita. */
  full_name: string;
  /** Email derivado del `id_token`; se muestra, no se edita. */
  email: string;
}

export type GoogleStatus = 'idle' | 'authorizing' | 'ready' | 'expired' | 'unavailable' | 'error';

export interface GoogleAuthState {
  status: GoogleStatus;
  /** `null` cuando el token venció o todavía no se obtuvo. */
  idToken: string | null;
  identity: GoogleIdentity | null;
  /** `true` con Google: nombre y email de solo lectura. */
  identityLocked: boolean;
  error: string | null;
}

export type TradesCatalogStatus = 'loading' | 'success' | 'empty' | 'error';

export interface TradesCatalogState {
  status: TradesCatalogStatus;
  trades: Trade[];
  error: string | null;
}

export type ResendFeedback = {
  type: 'ok' | 'error' | 'info';
  message: string;
} | null;

export interface GoogleNotice {
  type: 'info' | 'error';
  message: string;
}
