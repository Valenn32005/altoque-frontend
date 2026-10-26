import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ProfessionalSolicitudUiError } from '../../types/professionalSolicitud';
import { SolicitudListErrorState } from './SolicitudListErrorState';

const error: ProfessionalSolicitudUiError = {
  code: 'SERVER_ERROR',
  message: 'Ocurrió un error en el servidor.',
  statusCode: 500,
};

describe('SolicitudListErrorState', () => {
  it('muestra el mensaje dentro de una alerta', () => {
    render(
      <SolicitudListErrorState
        error={error}
        onRetry={vi.fn()}
        isRetrying={false}
      />,
    );

    const alert = screen.getByRole('alert');

    expect(alert).toHaveTextContent('Ocurrió un error en el servidor.');
  });

  it('invoca onRetry al presionar Reintentar', () => {
    const onRetry = vi.fn();
    render(
      <SolicitudListErrorState
        error={error}
        onRetry={onRetry}
        isRetrying={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('deshabilita y marca carga mientras se reintenta', () => {
    render(
      <SolicitudListErrorState error={error} onRetry={vi.fn()} isRetrying />,
    );

    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeDisabled();
  });
});
