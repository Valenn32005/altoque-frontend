import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminPagination } from './AdminPagination';

describe('AdminPagination', () => {
  it('no se renderiza si hay una sola página o ninguna', () => {
    const { container: containerZero } = render(
      <AdminPagination page={0} totalPages={0} onPageChange={vi.fn()} />,
    );
    expect(containerZero).toBeEmptyDOMElement();

    const { container: containerOne } = render(
      <AdminPagination page={0} totalPages={1} onPageChange={vi.fn()} />,
    );
    expect(containerOne).toBeEmptyDOMElement();
  });

  it('renderiza la primera página con aria-current="page" y deshabilita Anterior', () => {
    render(<AdminPagination page={0} totalPages={3} onPageChange={vi.fn()} />);

    const prevBtn = screen.getByRole('button', { name: /Anterior/i });
    const nextBtn = screen.getByRole('button', { name: /Siguiente/i });
    const page1Btn = screen.getByRole('button', { name: 'Página 1' });
    const page2Btn = screen.getByRole('button', { name: 'Página 2' });
    const page3Btn = screen.getByRole('button', { name: 'Página 3' });

    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();
    expect(page1Btn).toHaveAttribute('aria-current', 'page');
    expect(page2Btn).not.toHaveAttribute('aria-current');
    expect(page3Btn).not.toHaveAttribute('aria-current');
  });

  it('deshabilita Siguiente en la última página', () => {
    render(<AdminPagination page={2} totalPages={3} onPageChange={vi.fn()} />);

    const prevBtn = screen.getByRole('button', { name: /Anterior/i });
    const nextBtn = screen.getByRole('button', { name: /Siguiente/i });
    const page3Btn = screen.getByRole('button', { name: 'Página 3' });

    expect(prevBtn).toBeEnabled();
    expect(nextBtn).toBeDisabled();
    expect(page3Btn).toHaveAttribute('aria-current', 'page');
  });

  it('renderiza puntos suspensivos cuando hay muchas páginas', () => {
    render(<AdminPagination page={5} totalPages={12} onPageChange={vi.fn()} />);

    const ellipses = screen.getAllByText('...');
    expect(ellipses.length).toBeGreaterThan(0);

    expect(screen.getByRole('button', { name: 'Página 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Página 6' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Página 12' })).toBeInTheDocument();
  });

  it('invoca onPageChange con la página base 0 correspondiente al hacer clic', async () => {
    const user = userEvent.setup();
    const handlePageChange = vi.fn();

    render(<AdminPagination page={1} totalPages={5} onPageChange={handlePageChange} />);

    await user.click(screen.getByRole('button', { name: 'Página 3' }));
    expect(handlePageChange).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: /Anterior/i }));
    expect(handlePageChange).toHaveBeenCalledWith(0);

    await user.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(handlePageChange).toHaveBeenCalledWith(2);
  });
});
