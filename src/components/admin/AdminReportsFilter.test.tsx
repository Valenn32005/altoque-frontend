import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AdminReportsFilter } from './AdminReportsFilter';

describe('AdminReportsFilter', () => {
  it('renderiza todas las opciones de filtro y marca la seleccionada con aria-pressed', () => {
    render(<AdminReportsFilter selectedStatus="PENDIENTE" onStatusChange={vi.fn()} />);

    const todosBtn = screen.getByRole('button', { name: 'Todos' });
    const pendienteBtn = screen.getByRole('button', { name: 'Pendiente' });
    const revisadoBtn = screen.getByRole('button', { name: 'Revisado' });
    const desestimadoBtn = screen.getByRole('button', { name: 'Desestimado' });

    expect(todosBtn).toHaveAttribute('aria-pressed', 'false');
    expect(pendienteBtn).toHaveAttribute('aria-pressed', 'true');
    expect(revisadoBtn).toHaveAttribute('aria-pressed', 'false');
    expect(desestimadoBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('notifica la nueva selección al hacer clic en un filtro', async () => {
    const user = userEvent.setup();
    const handleStatusChange = vi.fn();

    render(<AdminReportsFilter selectedStatus="TODOS" onStatusChange={handleStatusChange} />);

    await user.click(screen.getByRole('button', { name: 'Revisado' }));
    expect(handleStatusChange).toHaveBeenCalledWith('REVISADO');

    await user.click(screen.getByRole('button', { name: 'Desestimado' }));
    expect(handleStatusChange).toHaveBeenCalledWith('DESESTIMADO');

    await user.click(screen.getByRole('button', { name: 'Todos' }));
    expect(handleStatusChange).toHaveBeenCalledWith('TODOS');
  });

  it('deshabilita todos los botones cuando disabled es true', () => {
    render(
      <AdminReportsFilter selectedStatus="TODOS" onStatusChange={vi.fn()} disabled={true} />,
    );

    expect(screen.getByRole('button', { name: 'Todos' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Pendiente' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Revisado' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Desestimado' })).toBeDisabled();
  });
});
