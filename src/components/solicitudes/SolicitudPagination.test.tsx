import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SolicitudPagination } from './SolicitudPagination';

function renderPagination(
  overrides: Partial<Parameters<typeof SolicitudPagination>[0]> = {},
) {
  const props = {
    page: 0,
    totalPages: 3,
    hasNext: true,
    disabled: false,
    onPrevious: vi.fn(),
    onNext: vi.fn(),
    ...overrides,
  };

  render(<SolicitudPagination {...props} />);

  return props;
}

describe('SolicitudPagination', () => {
  it('muestra el indicador de página dentro de la región accesible', () => {
    renderPagination({ page: 1, totalPages: 3 });

    const region = screen.getByRole('navigation', {
      name: 'Paginación de solicitudes',
    });

    expect(region).toHaveTextContent('Página 2 de 3');
  });

  it('no renderiza el total de solicitudes', () => {
    renderPagination({ page: 0, totalPages: 2 });

    expect(screen.queryByText(/\d+ solicitudes/i)).not.toBeInTheDocument();
  });

  it('deshabilita “Página anterior” en la primera página', () => {
    renderPagination({ page: 0 });

    expect(
      screen.getByRole('button', { name: 'Página anterior' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Página siguiente' }),
    ).toBeEnabled();
  });

  it('deshabilita “Página siguiente” en la última página', () => {
    renderPagination({ page: 2, totalPages: 3, hasNext: false });

    expect(
      screen.getByRole('button', { name: 'Página anterior' }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Página siguiente' }),
    ).toBeDisabled();
  });

  it('deshabilita ambos controles cuando disabled es true', () => {
    renderPagination({ page: 1, totalPages: 3, disabled: true });

    expect(
      screen.getByRole('button', { name: 'Página anterior' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Página siguiente' }),
    ).toBeDisabled();
  });

  it('invoca los callbacks al presionar los controles habilitados', () => {
    const props = renderPagination({ page: 1, totalPages: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));

    expect(props.onPrevious).toHaveBeenCalledTimes(1);
    expect(props.onNext).toHaveBeenCalledTimes(1);
  });

  it('no invoca callbacks cuando los controles están deshabilitados', () => {
    const props = renderPagination({
      page: 0,
      totalPages: 1,
      hasNext: false,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));

    expect(props.onPrevious).not.toHaveBeenCalled();
    expect(props.onNext).not.toHaveBeenCalled();
  });
});
