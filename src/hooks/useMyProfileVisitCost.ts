/**
 * TPGDSI-129: costo de visita del perfil del profesional, usado solo para
 * prellenar el formulario de cotización de solicitudes urgentes.
 *
 * Solo consulta cuando `enabled` es true. Si falla, devuelve `null` y el
 * profesional completa el campo a mano.
 */
import { useEffect, useState } from 'react';
import { professionalService } from '../services/professionalService';

export function useMyProfileVisitCost(enabled: boolean): number | null {
  const [visitCost, setVisitCost] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;
    professionalService
      .getMyProfile()
      .then((profile) => {
        if (!cancelled) {
          setVisitCost(profile.visitCost ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVisitCost(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return visitCost;
}
