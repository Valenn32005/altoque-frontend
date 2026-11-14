export interface SolicitudUrgencyTabsProps {
  /** true cuando la pestaña "Urgentes" está activa. */
  readonly urgentOnly: boolean;
  readonly onSelect: (urgentOnly: boolean) => void;
  readonly disabled?: boolean;
}

const TAB_BASE =
  'rounded-md px-4 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50';
const TAB_IDLE = 'text-brand-muted hover:text-brand-ink';

/**
 * US 37: pestañas "Todas" / "Urgentes" del listado de solicitudes del profesional,
 * como control segmentado para ubicarlas dentro de la tarjeta de filtros.
 */
export function SolicitudUrgencyTabs({
  urgentOnly,
  onSelect,
  disabled = false,
}: SolicitudUrgencyTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filtrar solicitudes por urgencia"
      className="inline-flex gap-1 rounded-lg bg-brand-ice p-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={!urgentOnly}
        disabled={disabled}
        onClick={() => onSelect(false)}
        className={`${TAB_BASE} focus-visible:ring-brand-blue ${
          !urgentOnly ? 'bg-brand-blue text-white shadow-sm' : TAB_IDLE
        }`}
      >
        Todas
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={urgentOnly}
        disabled={disabled}
        onClick={() => onSelect(true)}
        className={`${TAB_BASE} focus-visible:ring-brand-red ${
          urgentOnly ? 'bg-brand-red text-white shadow-sm' : TAB_IDLE
        }`}
      >
        Urgentes
      </button>
    </div>
  );
}
