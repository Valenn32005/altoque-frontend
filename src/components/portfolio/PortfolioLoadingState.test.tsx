import { render, screen } from '@testing-library/react';
import { PortfolioLoadingState } from './PortfolioLoadingState';

describe('PortfolioLoadingState', () => {
  it('expone un estado de carga accesible y animado', () => {
    render(<PortfolioLoadingState />);

    const loadingState = screen.getByRole('status', { name: 'Cargando portfolio' });

    expect(loadingState).toHaveAttribute('aria-busy', 'true');
    expect(loadingState).toHaveTextContent('Cargando portfolio...');
    expect(loadingState.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  });

  it('acepta clases adicionales', () => {
    render(<PortfolioLoadingState className="mt-8" />);

    expect(screen.getByTestId('portfolio-loading-state')).toHaveClass('mt-8');
  });
});
