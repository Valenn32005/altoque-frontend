import { X } from 'lucide-react';
import { AssistantMascot } from './AssistantMascot';
import { useAuth } from '../../hooks/useAuth';
import { useFooterOffset } from '../../hooks/useFooterOffset';

export interface AssistantChatTriggerProps {
  /** Cantidad de cotizaciones vigentes (SENT) de la solicitud. */
  readonly activeQuotationsCount: number;
  /** La solicitud debe seguir abierta para consultar sus cotizaciones. */
  readonly isRequestOpen: boolean;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
}

export function AssistantChatTrigger({
  activeQuotationsCount,
  isRequestOpen,
  isOpen,
  onToggle,
}: AssistantChatTriggerProps) {
  const { user } = useAuth();
  const footerOffset = useFooterOffset();

  // El trigger solo es visible para usuarios autenticados con rol CLIENT,
  // en solicitudes abiertas que posean al menos 1 cotización vigente (SENT).
  const isClient = user?.role === 'CLIENT';
  const hasActiveQuotations = activeQuotationsCount > 0;

  if (!isClient || !isRequestOpen || !hasActiveQuotations) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isOpen ? 'Cerrar asistente de cotizaciones (Zapi)' : 'Abrir asistente de cotizaciones (Zapi)'}
      aria-expanded={isOpen}
      style={{ bottom: `${24 + footerOffset}px` }}
      className="fixed right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-800 text-white shadow-xl transition-[bottom,transform] duration-200 hover:bg-emerald-900 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
    >
      {isOpen ? (
        <X className="h-6 w-6 transition-transform" />
      ) : (
        <AssistantMascot size={36} />
      )}
    </button>
  );
}
