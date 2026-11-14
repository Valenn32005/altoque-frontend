import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UrgentConditionsDialog } from './UrgentConditionsDialog';

describe('UrgentConditionsDialog', () => {
  it('reitera urgencia, tarifas diferenciadas y pago previo de la visita técnica', () => {
    render(<UrgentConditionsDialog isSubmitting={false} onCancel={vi.fn()} onConfirm={vi.fn()} />);

    const dialog = screen.getByRole('dialog', { name: 'Confirmá tu solicitud urgente' });
    expect(dialog).toHaveTextContent(/urgente/i);
    expect(dialog).toHaveTextContent(/tarifas diferenciadas/i);
    expect(dialog).toHaveTextContent(/visita técnica se paga por adelantado/i);
  });

  it('confirma y cancela con sus botones', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<UrgentConditionsDialog isSubmitting={false} onCancel={onCancel} onConfirm={onConfirm} />);

    await user.click(screen.getByRole('button', { name: 'Confirmar y publicar' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('enfoca el primer botón al abrirse', () => {
    render(<UrgentConditionsDialog isSubmitting={false} onCancel={vi.fn()} onConfirm={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('se cierra con Escape', () => {
    const onCancel = vi.fn();
    render(<UrgentConditionsDialog isSubmitting={false} onCancel={onCancel} onConfirm={vi.fn()} />);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('deshabilita los botones y no cierra con Escape durante el envío', () => {
    const onCancel = vi.fn();
    render(<UrgentConditionsDialog isSubmitting onCancel={onCancel} onConfirm={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Publicando/ })).toBeDisabled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).not.toHaveBeenCalled();
  });
});
