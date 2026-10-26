import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SolicitudDetailSkeleton } from './SolicitudDetailSkeleton';

describe('SolicitudDetailSkeleton', () => {
  it('expone el estado de carga accesible', () => {
    render(<SolicitudDetailSkeleton />);

    const status = screen.getByRole('status', { name: 'Cargando solicitud' });

    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Cargando solicitud…')).toBeInTheDocument();
  });

  it('muestra bloques para encabezado, metadatos, descripción y galería', () => {
    render(<SolicitudDetailSkeleton />);

    expect(
      screen.getByTestId('solicitud-detail-skeleton-header'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('solicitud-detail-skeleton-metadata'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('solicitud-detail-skeleton-description'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('solicitud-detail-skeleton-gallery'),
    ).toBeInTheDocument();
  });

  it('aplica la clase recibida al contenedor', () => {
    render(<SolicitudDetailSkeleton className="mt-4" />);

    expect(
      screen.getByRole('status', { name: 'Cargando solicitud' }),
    ).toHaveClass('mt-4');
  });
});
