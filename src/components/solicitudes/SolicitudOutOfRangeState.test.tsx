import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SolicitudOutOfRangeState } from './SolicitudOutOfRangeState';

describe('SolicitudOutOfRangeState', () => {
  it('muestra el mensaje de página sin resultados', () => {
    render(<SolicitudOutOfRangeState onGoToFirstPage={vi.fn()} />);

    expect(
      screen.getByRole('heading', { name: 'No hay resultados en esta página' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Por ahora no hay solicitudes en tu zona'),
    ).not.toBeInTheDocument();
  });

  it('invoca onGoToFirstPage al presionar el CTA', () => {
    const onGoToFirstPage = vi.fn();
    render(<SolicitudOutOfRangeState onGoToFirstPage={onGoToFirstPage} />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Ir a la primera página' }),
    );

    expect(onGoToFirstPage).toHaveBeenCalledTimes(1);
  });
});
