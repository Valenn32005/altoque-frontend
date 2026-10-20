import { Button } from '../ui/Button';

export interface PortfolioEmptyStateProps {
  readonly onUploadClick: () => void;
}

export function PortfolioEmptyState({ onUploadClick }: PortfolioEmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-brand-line bg-white p-8 text-center shadow-sm">
      <p className="font-heading text-lg font-bold text-brand-ink">
        Todavía no cargaste fotos de tus trabajos
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm text-brand-muted">
        Sumá imágenes de trabajos anteriores para que los clientes conozcan tu experiencia.
      </p>
      <Button className="mt-5" onClick={onUploadClick}>
        Subir mi primera foto
      </Button>
    </div>
  );
}
