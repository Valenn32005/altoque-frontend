import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SolicitudZoneEmptyState } from './SolicitudZoneEmptyState';

describe('SolicitudZoneEmptyState', () => {
  it('muestra el título y el texto de zona vacía', () => {
    render(<SolicitudZoneEmptyState />);

    expect(
      screen.getByRole('heading', {
        name: 'Por ahora no hay solicitudes en tu zona',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Cuando un Cliente publique un pedido compatible con tus oficios y tu radio, lo vas a ver acá.',
      ),
    ).toBeInTheDocument();
  });

  it('no incluye CTA ni filtros', () => {
    render(<SolicitudZoneEmptyState />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByText(/ampliar/i)).not.toBeInTheDocument();
  });
});
