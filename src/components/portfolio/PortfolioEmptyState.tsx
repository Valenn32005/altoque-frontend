import { ImagePlus } from 'lucide-react';
import { Button } from '../ui/Button';

export interface PortfolioEmptyStateProps {
  readonly onUploadClick: () => void;
}

export function PortfolioEmptyState({ onUploadClick }: PortfolioEmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-[18px] border border-brand-line bg-white px-6 py-10 text-center shadow-sm">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-ice text-brand-blue">
        <ImagePlus className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-3 font-heading text-lg font-bold text-brand-ink">
        Todavía no cargaste trabajos con fotos
      </p>
      <p className="mx-auto mt-1 max-w-md text-sm text-brand-muted">
        Creá tu primer trabajo con hasta 5 fotos desde el inicio para que los
        clientes conozcan tu experiencia.
      </p>
      <Button className="mt-5" onClick={onUploadClick}>
        Crear mi primer trabajo
      </Button>
    </div>
  );
}
