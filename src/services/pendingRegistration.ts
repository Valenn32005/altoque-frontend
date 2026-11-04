import type { UserRole } from '../types/auth';

/**
 * Datos del usuario disponibles al momento del registro por email, que se
 * guardan localmente para completar la sesión cuando el usuario activa la
 * cuenta desde el enlace de verificación (``POST /api/v1/verify`` solo
 * devuelve ``accessToken``, sin datos del usuario).
 */
export interface PendingRegistrationUser {
  id: number;
  fullName: string;
  email: string;
  role?: UserRole;
  professionalId?: string | null;
}

const PENDING_REGISTRATION_KEY = 'al_toque_pending_registration';

/**
 * Guarda (o reemplaza) el usuario pendiente de activación en `localStorage`.
 * Nunca lanza: si el storage no está disponible, la verificación cae en el
 * comportamiento legado (solo token, sin sesión en el `AuthContext`).
 */
export function savePendingRegistrationUser(user: PendingRegistrationUser): void {
  try {
    const payload: PendingRegistrationUser = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
    };
    if (user.role !== undefined) {
      payload.role = user.role;
    }
    window.localStorage.setItem(PENDING_REGISTRATION_KEY, JSON.stringify(payload));
  } catch {
    // Almacenamiento no disponible (modo privado / cuota excedida).
  }
}

/**
 * Lee y consume el usuario pendiente de activación. Se elimina al leerse para
 * que un segundo uso del enlace no vuelva a crear una sesión con datos viejos.
 * Devuelve `null` si no existe, el JSON es inválido o el storage falla.
 */
export function consumePendingRegistrationUser(): PendingRegistrationUser | null {
  try {
    const raw = window.localStorage.getItem(PENDING_REGISTRATION_KEY);
    if (!raw) {
      return null;
    }
    window.localStorage.removeItem(PENDING_REGISTRATION_KEY);

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const candidate = parsed as Partial<PendingRegistrationUser>;
    if (
      typeof candidate.id !== 'number' ||
      typeof candidate.fullName !== 'string' ||
      typeof candidate.email !== 'string'
    ) {
      return null;
    }

    const user: PendingRegistrationUser = {
      id: candidate.id,
      fullName: candidate.fullName,
      email: candidate.email,
    };
    if (candidate.role === 'CLIENT' || candidate.role === 'PROFESSIONAL') {
      user.role = candidate.role;
    }
    if (typeof candidate.professionalId === 'string') {
      user.professionalId = candidate.professionalId;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Consulta de solo lectura del rol pendiente de activación en `localStorage`.
 * No borra ni modifica nada en el almacenamiento.
 * Devuelve 'CLIENT' o 'PROFESSIONAL' si está guardado y es válido; `null` en caso contrario.
 */
export function peekPendingRegistrationRole(): 'CLIENT' | 'PROFESSIONAL' | null {
  try {
    const raw = window.localStorage.getItem(PENDING_REGISTRATION_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const candidate = parsed as { role?: unknown };
    if (candidate.role === 'CLIENT' || candidate.role === 'PROFESSIONAL') {
      return candidate.role;
    }
    return null;
  } catch {
    return null;
  }
}

/** Elimina cualquier dato pendiente de activación (cleanup defensivo). */
export function clearPendingRegistrationUser(): void {
  try {
    window.localStorage.removeItem(PENDING_REGISTRATION_KEY);
  } catch {
    // Sin acción.
  }
}
