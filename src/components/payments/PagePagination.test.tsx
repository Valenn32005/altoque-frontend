import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PagePagination } from './PagePagination';

describe('PagePagination', () => {
  it('muestra la página actual en base 1 y navega', async () => {
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(<PagePagination ariaLabel="Paginación de pagos" page={1} totalPages={3} onPrevious={onPrevious} onNext={onNext} />);

    expect(screen.getByRole('navigation', { name: 'Paginación de pagos' })).toBeInTheDocument();
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
    await userEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));

    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('deshabilita anterior en la primera página y siguiente en la última', () => {
    const { rerender } = render(<PagePagination ariaLabel="p" page={0} totalPages={2} onPrevious={vi.fn()} onNext={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeEnabled();

    rerender(<PagePagination ariaLabel="p" page={1} totalPages={2} onPrevious={vi.fn()} onNext={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  });

  it('deshabilita ambos botones mientras carga', () => {
    render(<PagePagination ariaLabel="p" page={1} totalPages={3} disabled onPrevious={vi.fn()} onNext={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  });

  it('con cero páginas muestra "Página 1 de 1"', () => {
    render(<PagePagination ariaLabel="p" page={0} totalPages={0} onPrevious={vi.fn()} onNext={vi.fn()} />);

    expect(screen.getByText('Página 1 de 1')).toBeInTheDocument();
  });
});
