/**
 * Coordinación en memoria entre el modal inmediato del Profesional y el gate
 * global de pendientes.
 *
 * Evita dos modales para el mismo trabajo cuando la finalización abre el
 * `ProfessionalReviewPrompt` y, al mismo tiempo, el SSE/gate detecta la misma
 * pendiente. También recuerda las pendientes que el Profesional omitió durante
 * la sesión actual: no se vuelven a abrir hasta recargar/volver a ingresar.
 *
 * Es estado de sesión de UI, no de negocio: el backend sigue devolviendo la
 * pendiente en `GET /api/v1/reviews/pending`.
 */
import { useSyncExternalStore } from 'react';

export type RatingPromptRole = 'CLIENT' | 'PROFESSIONAL';

function promptKey(serviceRequestId: number, role: RatingPromptRole): string {
  return `${serviceRequestId}:${role}`;
}

let suppressedKeys: ReadonlySet<string> = new Set();
/**
 * Modales de calificación locales abiertos (por ejemplo el inmediato tras
 * validar el código). Mientras haya uno, el gate global no muestra la cola:
 * así el Profesional ve un solo modal y luego el siguiente.
 */
let activeLocalPrompts = 0;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function activateLocalRatingPrompt(): void {
  activeLocalPrompts += 1;
  notify();
}

export function deactivateLocalRatingPrompt(): void {
  activeLocalPrompts = Math.max(0, activeLocalPrompts - 1);
  notify();
}

export function isRatingPromptSuppressed(
  serviceRequestId: number,
  role: RatingPromptRole,
): boolean {
  return suppressedKeys.has(promptKey(serviceRequestId, role));
}

export function suppressRatingPrompt(
  serviceRequestId: number,
  role: RatingPromptRole,
): void {
  const key = promptKey(serviceRequestId, role);
  if (suppressedKeys.has(key)) {
    return;
  }
  const next = new Set(suppressedKeys);
  next.add(key);
  suppressedKeys = next;
  notify();
}

export function clearSuppressedRatingPrompts(): void {
  if (suppressedKeys.size === 0) {
    return;
  }
  suppressedKeys = new Set();
  notify();
}

/** Reinicia todo el estado de sesión (logout o recarga completa). */
export function resetRatingPromptSession(): void {
  suppressedKeys = new Set();
  activeLocalPrompts = 0;
  notify();
}

export function subscribeRatingPromptSuppression(
  listener: () => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ReadonlySet<string> {
  return suppressedKeys;
}

/** Snapshot reactivo de las pendientes suprimidas en esta sesión. */
export function useSuppressedRatingPrompts(): ReadonlySet<string> {
  return useSyncExternalStore(
    subscribeRatingPromptSuppression,
    getSnapshot,
    getSnapshot,
  );
}

function getActiveLocalSnapshot(): number {
  return activeLocalPrompts;
}

/** `true` mientras hay un modal de calificación local abierto. */
export function useHasActiveLocalRatingPrompt(): boolean {
  return (
    useSyncExternalStore(
      subscribeRatingPromptSuppression,
      getActiveLocalSnapshot,
      getActiveLocalSnapshot,
    ) > 0
  );
}
