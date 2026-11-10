/**
 * Devuelve la hora actual y la refresca cada `intervalMs` (por defecto un minuto), para
 * cuentas regresivas como la ventana de revisión del pago.
 */
import { useEffect, useState } from 'react';

export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
