/**
 * Insignia "Urgente" reutilizable (US 37). Se usa en la confirmación,
 * "Mis solicitudes", el detalle y el feed del profesional.
 */
export function UrgentBadge() {
  return (
    <span
      data-testid="solicitud-urgent-badge"
      className="inline-flex items-center rounded-full border border-brand-red/30 bg-brand-red-tint px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-red"
    >
      Urgente
    </span>
  );
}
