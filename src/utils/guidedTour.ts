/**
 * Recorrido guiado de primer ingreso: se ofrece una sola vez, al terminar el onboarding. Se
 * recuerda por usuario y rol en `localStorage`; si el almacenamiento falla, simplemente no se
 * muestra (nunca bloquea la app).
 */
export type TourRole = 'CLIENT' | 'PROFESSIONAL';

/** Evento global para abrir el recorrido a pedido (por ejemplo desde el menú de usuario). */
export const START_TOUR_EVENT = 'altoque:start-tour';

const keyFor = (userId: number | string | undefined, role: TourRole) =>
  `al_toque_tour_pending_${userId ?? 'anon'}_${role}`;

/** Marca que el usuario debe ver el recorrido (se llama al terminar el onboarding). */
export function markTourPending(userId: number | string | undefined, role: TourRole): void {
  try {
    window.localStorage.setItem(keyFor(userId, role), '1');
  } catch {
    // Sin almacenamiento: no se ofrece el recorrido.
  }
}

export function isTourPending(userId: number | string | undefined, role: TourRole): boolean {
  try {
    return window.localStorage.getItem(keyFor(userId, role)) === '1';
  } catch {
    return false;
  }
}

/** El recorrido se terminó o se salteó: no vuelve a aparecer solo. */
export function markTourDone(userId: number | string | undefined, role: TourRole): void {
  try {
    window.localStorage.removeItem(keyFor(userId, role));
  } catch {
    // Sin acción.
  }
}

export function requestTourStart(): void {
  window.dispatchEvent(new Event(START_TOUR_EVENT));
}
