import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { PortfolioErrorMessage } from './PortfolioErrorMessage';
import type { PortfolioErrorCode, PortfolioUiError } from '../../types/portfolio';

function createError(code: PortfolioErrorCode, message = ''): PortfolioUiError {
  return { code, message, statusCode: 400 };
}

describe('PortfolioErrorMessage', () => {
  it('no renderiza nada cuando no hay error', () => {
    const { container } = render(<PortfolioErrorMessage error={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('muestra el mensaje recibido con rol de alerta', () => {
    render(<PortfolioErrorMessage error={createError('SERVER_ERROR', 'Fallo del servidor.')} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Fallo del servidor.');
  });

  it('usa el mensaje de sesión no válida para 401', () => {
    render(<PortfolioErrorMessage error={createError('UNAUTHORIZED')} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sesión no válida. Iniciá sesión nuevamente.',
    );
  });

  it('usa el mensaje de acceso denegado para 403', () => {
    render(<PortfolioErrorMessage error={createError('FORBIDDEN')} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Esta sección es exclusiva para profesionales.',
    );
  });

  it('muestra mensajes específicos para límite y validaciones de archivo', () => {
    const { rerender } = render(<PortfolioErrorMessage error={createError('LIMIT_REACHED')} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ya alcanzaste el límite de 4 trabajos o 5 fotos por trabajo.',
    );

    rerender(<PortfolioErrorMessage error={createError('FILE_TOO_LARGE')} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'El archivo supera el tamaño máximo permitido de 5 MB.',
    );

    rerender(<PortfolioErrorMessage error={createError('INVALID_FORMAT')} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Formato no válido. Solo se admiten JPG, JPEG, PNG o WEBP.',
    );
  });

  it('cubre los mensajes de validación y recurso inexistente', () => {
    const { rerender } = render(
      <PortfolioErrorMessage error={createError('VALIDATION_ERROR')} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Revisá los datos ingresados e intentá nuevamente.',
    );

    rerender(<PortfolioErrorMessage error={createError('NOT_FOUND')} />);
    expect(screen.getByRole('alert')).toHaveTextContent('El recurso solicitado no existe.');
  });

  it('muestra el 401 sin redirigir al usuario', () => {
    const currentUrl = window.location.href;
    render(<PortfolioErrorMessage error={createError('UNAUTHORIZED')} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sesión no válida. Iniciá sesión nuevamente.',
    );
    expect(window.location.href).toBe(currentUrl);
  });

  it('ofrece reintentar cuando se recibe el callback', () => {
    const onRetry = vi.fn();
    render(
      <PortfolioErrorMessage
        error={createError('NETWORK_ERROR', 'No se pudo conectar.')}
        onRetry={onRetry}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('no muestra reintentar si no hay callback', () => {
    render(<PortfolioErrorMessage error={createError('SERVER_ERROR')} />);

    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });
});
