import { render, screen } from '@testing-library/react';
import { PortfolioCounter } from './PortfolioCounter';

describe('PortfolioCounter', () => {
  it('muestra los contadores de trabajos y fotos en cero', () => {
    render(<PortfolioCounter worksCount={0} photosCount={0} />);

    expect(screen.getByText(/0\/4/)).toBeInTheDocument();
    expect(screen.getByText(/Fotos cargadas:/)).toHaveTextContent('0');
    expect(screen.queryByText(/Límite de 4 trabajos alcanzado/)).not.toBeInTheDocument();
  });

  it('muestra la cantidad actual sobre el máximo', () => {
    render(<PortfolioCounter worksCount={3} photosCount={7} />);

    expect(screen.getByText(/3\/4/)).toBeInTheDocument();
    expect(screen.getByText(/Fotos cargadas:/)).toHaveTextContent('7');
    expect(screen.queryByText(/Límite de 4 trabajos alcanzado/)).not.toBeInTheDocument();
  });

  it('muestra el aviso cuando se alcanza el límite de trabajos', () => {
    render(<PortfolioCounter worksCount={4} photosCount={12} />);

    expect(screen.getByText(/4\/4/)).toBeInTheDocument();
    expect(screen.getByText('Límite de 4 trabajos alcanzado')).toBeInTheDocument();
  });

  it('respeta un máximo personalizado', () => {
    render(<PortfolioCounter worksCount={3} photosCount={3} maxWorks={3} />);

    expect(screen.getByText(/3\/3/)).toBeInTheDocument();
    expect(screen.getByText('Límite de 3 trabajos alcanzado')).toBeInTheDocument();
  });

  it('anuncia los cambios del contador de forma accesible', () => {
    render(<PortfolioCounter worksCount={2} photosCount={4} />);

    expect(screen.getByText(/2\/4/).closest('[aria-live="polite"]')).not.toBeNull();
  });
});
