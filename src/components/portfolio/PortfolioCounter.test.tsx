import { render, screen } from '@testing-library/react';
import { PortfolioCounter } from './PortfolioCounter';

describe('PortfolioCounter', () => {
  it('muestra el contador en cero sin aviso de límite', () => {
    render(<PortfolioCounter count={0} />);

    expect(screen.getByText(/0\/5/)).toBeInTheDocument();
    expect(screen.queryByText(/Límite de 5 fotos alcanzado/)).not.toBeInTheDocument();
  });

  it('muestra la cantidad actual sobre el máximo', () => {
    render(<PortfolioCounter count={3} />);

    expect(screen.getByText(/3\/5/)).toBeInTheDocument();
    expect(screen.queryByText(/Límite de 5 fotos alcanzado/)).not.toBeInTheDocument();
  });

  it('muestra el aviso cuando se alcanza el límite', () => {
    render(<PortfolioCounter count={5} />);

    expect(screen.getByText(/5\/5/)).toBeInTheDocument();
    expect(screen.getByText('Límite de 5 fotos alcanzado')).toBeInTheDocument();
  });

  it('respeta un máximo personalizado', () => {
    render(<PortfolioCounter count={3} maxItems={3} />);

    expect(screen.getByText(/3\/3/)).toBeInTheDocument();
    expect(screen.getByText('Límite de 3 fotos alcanzado')).toBeInTheDocument();
  });

  it('anuncia los cambios del contador de forma accesible', () => {
    render(<PortfolioCounter count={2} />);

    expect(screen.getByText(/2\/5/).closest('[aria-live="polite"]')).not.toBeNull();
  });
});
