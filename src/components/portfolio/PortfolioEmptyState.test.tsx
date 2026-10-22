import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { PortfolioEmptyState } from './PortfolioEmptyState';

describe('PortfolioEmptyState', () => {
  it('muestra el mensaje de estado vacío y el CTA', () => {
    render(<PortfolioEmptyState onUploadClick={vi.fn()} />);

    expect(
      screen.getByText('Todavía no cargaste trabajos con fotos'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Crear mi primer trabajo' }),
    ).toBeInTheDocument();
  });

  it('ejecuta el callback al presionar el CTA', () => {
    const onUploadClick = vi.fn();
    render(<PortfolioEmptyState onUploadClick={onUploadClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'Crear mi primer trabajo' }));

    expect(onUploadClick).toHaveBeenCalledTimes(1);
  });
});
