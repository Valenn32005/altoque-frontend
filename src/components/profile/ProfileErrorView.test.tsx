import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { ProfileErrorView } from './ProfileErrorView';

describe('ProfileErrorView', () => {
  it('muestra la pantalla de profesional no encontrado para un 404', () => {
    const onBack = vi.fn();
    render(<ProfileErrorView errorType="NOT_FOUND" onBack={onBack} onRetry={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Profesional no encontrado' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Volver al inicio' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('trata un UUID inválido como perfil no encontrado', () => {
    render(<ProfileErrorView errorType="INVALID_UUID" onBack={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Profesional no encontrado' })).toBeInTheDocument();
  });

  it('muestra error de conexión y permite reintentar', () => {
    const onRetry = vi.fn();
    render(<ProfileErrorView errorType="NETWORK_ERROR" onRetry={onRetry} />);

    expect(screen.getByRole('heading', { name: 'Error de conexión' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('muestra error de servidor con mensaje personalizado', () => {
    render(
      <ProfileErrorView
        errorType="SERVER_ERROR"
        errorMessage="Ocurrió un error en el servidor al cargar el perfil."
        onRetry={vi.fn()}
      />,
    );

    expect(
      screen.getByText('Ocurrió un error en el servidor al cargar el perfil.'),
    ).toBeInTheDocument();
  });
});
