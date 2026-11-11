import { MapPin } from 'lucide-react';
import { EmptyState } from '../ui/EmptyState';

/**
 * Estado vacío de zona del listado de solicitudes (US-4A).
 * No incluye CTA, filtros ni opción de ampliar el radio.
 */
export function SolicitudZoneEmptyState() {
  return (
    <EmptyState
      className="mt-6"
      icon={MapPin}
      tone="blue"
      title="Por ahora no hay solicitudes en tu zona"
      description="Cuando un Cliente publique un pedido compatible con tus oficios y tu radio, lo vas a ver acá."
    />
  );
}
