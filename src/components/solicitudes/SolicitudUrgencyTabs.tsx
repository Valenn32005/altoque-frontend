import { FilterChip } from '../ui/FilterChip';

export interface SolicitudUrgencyTabsProps {
  /** true cuando la pestaña "Urgentes" está activa. */
  readonly urgentOnly: boolean;
  readonly onSelect: (urgentOnly: boolean) => void;
  readonly disabled?: boolean;
}

/** US 37: pestañas "Todas" / "Urgentes" del listado de solicitudes del profesional. */
export function SolicitudUrgencyTabs({
  urgentOnly,
  onSelect,
  disabled = false,
}: SolicitudUrgencyTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filtrar solicitudes por urgencia"
      className="mt-4 flex flex-wrap gap-2"
    >
      <FilterChip
        role="tab"
        aria-selected={!urgentOnly}
        active={!urgentOnly}
        tone="blue"
        disabled={disabled}
        onClick={() => onSelect(false)}
      >
        Todas
      </FilterChip>
      <FilterChip
        role="tab"
        aria-selected={urgentOnly}
        active={urgentOnly}
        tone="red"
        disabled={disabled}
        onClick={() => onSelect(true)}
      >
        Urgentes
      </FilterChip>
    </div>
  );
}
