/**
 * Estado vacío de zona del listado de solicitudes (US-4A).
 * No incluye CTA, filtros ni opción de ampliar el radio.
 */
export function SolicitudZoneEmptyState() {
  return (
    <section className="mt-6 rounded-card border border-brand-line bg-white p-8 text-center shadow-sm">
      <h2 className="font-heading text-xl font-bold text-brand-ink">
        Por ahora no hay solicitudes en tu zona
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-brand-muted">
        Cuando un Cliente publique un pedido compatible con tus oficios y tu
        radio, lo vas a ver acá.
      </p>
    </section>
  );
}
