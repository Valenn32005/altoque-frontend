import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SolicitudListSkeleton } from './SolicitudListSkeleton';

describe('SolicitudListSkeleton', () => {
  it('expone el estado de carga accesible', () => {
    render(<SolicitudListSkeleton />);

    const status = screen.getByRole('status', {
      name: 'Cargando solicitudes',
    });

    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Cargando solicitudes…')).toBeInTheDocument();
  });

  it('renderiza 4 tarjetas por defecto con animación de pulso', () => {
    render(<SolicitudListSkeleton />);

    const cards = screen.getAllByTestId('solicitud-list-skeleton-card');

    expect(cards).toHaveLength(4);
    cards.forEach((card) => {
      expect(card).toHaveClass('animate-pulse');
    });
  });

  it('respeta la cantidad indicada', () => {
    render(<SolicitudListSkeleton count={2} />);

    expect(screen.getAllByTestId('solicitud-list-skeleton-card')).toHaveLength(
      2,
    );
  });
});
